// Serveur HTTP de la passerelle (T023) — point d'entrée unique de tout le
// trafic externe (FR-005). Orchestre routage, authentification, rate
// limiting, et proxy vers une instance applicative.
//
// Processus Node autonome, hors de `src/app/`. Aucune dépendance npm
// supplémentaire (module `http` natif uniquement). Le mécanisme exact
// d'exécution en production (build/loader résolvant l'alias `@/*` utilisé
// transitivement par `src/lib/auth.ts`, cf. `tsconfig.json`) est du ressort
// de `Dockerfile` (WP06) ; ce module lui-même reste un point d'entrée Node
// standard, testable indépendamment via Vitest (voir `tests/unit/gateway/`).
import http from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import {
  APP_INSTANCE_URLS,
  GATEWAY_PORT,
  PREFIXES_PUBLICS,
  ROUTES_PUBLIQUES,
} from "./config";
import { verifierSessionRequete } from "./auth-check";
import { verifierEtIncrementer } from "./rate-limiter";
import {
  demarrerControleDeSante,
  marquerIndisponible,
  selectionnerInstance,
} from "./load-balancer";

const EN_TETE_UTILISATEUR = "X-Utilisateur-Id";

// Timeout explicite de la requête sortante vers une instance applicative
// (fix review WP06 cycle 1) : sans cela, une instance qui ne répond plus
// mais ne renvoie pas non plus d'erreur socket immédiate (ex. SYN TCP
// silencieusement perdu sur le réseau du conteneur arrêté) laisse le filet
// de sécurité passif dépendre des seuls délais de retry TCP du noyau —
// observés à 5-6s en conditions réelles, contre une intention de "timeout"
// documentée dans `contracts/gateway-behavior.md` § "Répartition de charge
// et contrôle de santé", point 3. Même valeur et même mécanisme
// (`AbortSignal.timeout`) que la sonde de santé active de
// `load-balancer.ts` (`TIMEOUT_SONDE_MS`), pour rester cohérent : assez
// court pour garder l'ensemble du failover largement sous les 10s de
// NFR-002 même sur un réseau dégradé, assez long pour ne pas déclencher de
// faux failover sur une instance simplement lente mais saine.
const TIMEOUT_PROXY_MS = 2_000;

/** Extrait le chemin d'une URL de requête, sans la query string. */
function extrairePathname(url: string | undefined): string {
  if (!url) {
    return "/";
  }
  const indexQuery = url.indexOf("?");
  return indexQuery === -1 ? url : url.slice(0, indexQuery);
}

function estRoutePublique(pathname: string): boolean {
  return (
    ROUTES_PUBLIQUES.includes(pathname) ||
    PREFIXES_PUBLICS.some((prefixe) => pathname.startsWith(prefixe))
  );
}

/**
 * Une requête de navigation de page (pas un appel API) : le navigateur
 * attend du HTML/une redirection, pas un corps texte brut. `/api/` reste
 * exclu pour ne jamais changer le contrat des appels programmatiques
 * (toujours un code de statut, jamais une redirection surprise).
 */
function estRequetePage(pathname: string): boolean {
  return !pathname.startsWith("/api/");
}

function repondre(res: ServerResponse, statut: number, corps: string): void {
  if (res.headersSent) {
    return;
  }
  res.writeHead(statut, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(corps),
  });
  res.end(corps);
}

/**
 * Un visiteur non authentifié qui navigue vers une page protégée (y
 * compris `/`, qui n'a pas de page d'accueil publique dédiée) est redirigé
 * vers `/connexion` plutôt que de recevoir un `401` en texte brut — celle-ci
 * fait office de page d'accueil de fait pour un visiteur anonyme (avec un
 * lien vers `/inscription`).
 */
function rediriger(res: ServerResponse, emplacement: string): void {
  if (res.headersSent) {
    return;
  }
  res.writeHead(302, { Location: emplacement });
  res.end();
}

function adresseIp(req: IncomingMessage): string {
  return req.socket.remoteAddress ?? "inconnu";
}

/**
 * Transmet la requête entrante à `instanceUrl` en streaming (aucun
 * buffering intégral du corps de requête/réponse — NFR-004), en ajoutant
 * l'en-tête `X-Utilisateur-Id` si la requête est authentifiée, puis relaie
 * la réponse de l'instance telle quelle au client d'origine.
 *
 * Filet de sécurité passif (WP06, `contracts/gateway-behavior.md` §
 * "Répartition de charge", point 3) : si la connexion vers `instanceUrl`
 * échoue réellement (refusée/timeout), l'instance est immédiatement
 * retirée de la rotation puis, si le corps de la requête d'origine a déjà
 * été intégralement lu (`req.readableEnded` — le cas normal pour une
 * requête sans corps, ex. GET), on retente une seule fois sur une nouvelle
 * instance via `selectionnerInstance()`. Si le corps était encore en cours
 * de streaming au moment de l'échec, on ne retente PAS : le rejouer
 * exigerait de le bufferiser intégralement, ce qui contredirait la garantie
 * de streaming ci-dessus — la requête échoue proprement à la place.
 */
function proxyRequete(
  req: IncomingMessage,
  res: ServerResponse,
  instanceUrl: string,
  utilisateurId: string | null,
  estRetente = false
): void {
  const cible = new URL(req.url ?? "/", instanceUrl);

  const entetes: http.OutgoingHttpHeaders = { ...req.headers };
  delete entetes.host;
  if (utilisateurId) {
    entetes[EN_TETE_UTILISATEUR] = utilisateurId;
  }

  const requeteProxy = http.request(
    cible,
    {
      method: req.method,
      headers: entetes,
      signal: AbortSignal.timeout(TIMEOUT_PROXY_MS),
    },
    (reponseProxy) => {
      res.writeHead(reponseProxy.statusCode ?? 502, reponseProxy.headers);
      reponseProxy.pipe(res);
    }
  );

  requeteProxy.on("error", () => {
    marquerIndisponible(instanceUrl);

    if (!estRetente && req.readableEnded) {
      const instanceSuivante = selectionnerInstance();
      if (instanceSuivante) {
        proxyRequete(req, res, instanceSuivante, utilisateurId, true);
        return;
      }
    }

    repondre(res, 502, "Instance applicative injoignable.");
  });

  if (req.readableEnded) {
    // Corps déjà intégralement consommé (requête sans corps, ex. GET, ou
    // corps déjà entièrement arrivé) : `req.pipe()` ne redéclencherait pas
    // l'événement `end` déjà émis lors d'un premier essai, ce qui
    // laisserait `requeteProxy` ouverte indéfiniment. On termine
    // explicitement à la place — comportement correct aussi bien pour le
    // tout premier essai que pour la tentative de retry ci-dessus.
    requeteProxy.end();
  } else {
    req.pipe(requeteProxy);
  }
}

async function traiterRequete(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const pathname = extrairePathname(req.url);
  const publique = estRoutePublique(pathname);

  let utilisateurId: string | null = null;

  if (!publique) {
    // Route protégée : la session est vérifiée AVANT toute autre étape.
    // Échec → 401 immédiat, la requête n'est jamais transmise à une
    // instance (FR-006). Pour un appel API (`/api/...`), le contrat reste
    // un `401` (FR-006 au sens strict — les appelants programmatiques
    // attendent un code de statut, jamais une redirection surprise). Pour
    // une navigation de page (ex: `/`, qui n'a pas de page d'accueil
    // publique dédiée), on redirige vers `/connexion` plutôt que d'afficher
    // un `401` en texte brut au visiteur — la requête n'atteint toujours
    // aucune instance dans les deux cas.
    utilisateurId = await verifierSessionRequete(req);
    if (!utilisateurId) {
      if (estRequetePage(pathname)) {
        rediriger(res, "/connexion");
      } else {
        repondre(res, 401, "Non authentifié.");
      }
      return;
    }
  }

  // Dans tous les cas (route publique ou protégée déjà validée) : rate
  // limiting avant transmission (FR-008). Clé = utilisateurId si
  // authentifié, IP source sinon.
  const cleRateLimit = utilisateurId ?? adresseIp(req);
  const autorise = verifierEtIncrementer(cleRateLimit);
  if (!autorise) {
    repondre(res, 429, "Trop de requêtes.");
    return;
  }

  const instance = selectionnerInstance();
  if (!instance) {
    // Aucune instance saine — refus explicite, jamais un blocage silencieux
    // ni un timeout indéfini (Edge Cases de spec.md, contracts/gateway-
    // behavior.md § "Répartition de charge", point 5).
    repondre(res, 503, "Aucune instance applicative disponible.");
    return;
  }
  proxyRequete(req, res, instance, utilisateurId);
}

export function creerServeur(): http.Server {
  return http.createServer((req, res) => {
    traiterRequete(req, res).catch((erreur: unknown) => {
      console.error("Erreur non gérée dans la passerelle:", erreur);
      repondre(res, 500, "Erreur interne de la passerelle.");
    });
  });
}

// N'écoute réellement que lorsque ce fichier est exécuté directement (et
// non lorsqu'il est importé, par ex. par un futur test d'intégration).
const estPointEntree =
  typeof process.argv[1] === "string" &&
  import.meta.url === new URL(process.argv[1], "file://").href;

if (estPointEntree) {
  // Démarre le contrôle de santé périodique (T026) uniquement quand ce
  // fichier tourne comme vrai process passerelle — jamais quand il est
  // importé par les tests unitaires (aucun appel réseau en arrière-plan
  // pendant `npx vitest run`).
  demarrerControleDeSante();

  const serveur = creerServeur();
  serveur.listen(GATEWAY_PORT, () => {
    console.log(
      `Passerelle en écoute sur le port ${GATEWAY_PORT} (instances: ${APP_INSTANCE_URLS.join(", ")})`
    );
  });
}
