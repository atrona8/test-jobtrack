// Répartition de charge round-robin + registre de santé des instances
// applicatives (T025, T026) — voir `data-model.md` / `EtatInstance` et
// `contracts/gateway-behavior.md`, section "Répartition de charge et
// contrôle de santé".
//
// État process-local uniquement (même hypothèse qu'un unique processus
// passerelle, cf. `rate-limiter.ts` / research.md Décision 7) : le registre
// vit en mémoire, initialisé une fois depuis `APP_INSTANCE_URLS`
// (`gateway/config.ts`) au chargement du module.
import { APP_INSTANCE_URLS } from "./config";

/** Voir `data-model.md`, section "Registre d'instances (load balancer)". */
interface EtatInstance {
  url: string;
  saine: boolean;
  echecsConsecutifs: number;
  dernierControleLe: number; // epoch ms
}

/**
 * Nombre d'échecs consécutifs du contrôle de santé actif avant de retirer
 * une instance de la rotation (research.md Décision 6, calibré pour
 * NFR-002). Un succès isolé après des échecs remet immédiatement
 * `echecsConsecutifs` à 0 (pas de logique de "sortie" à demi-chemin) —
 * FR-012 n'exige que le contraire (2 succès consécutifs ne sont PAS requis
 * pour réintégrer, un seul suffit, voir `marquerSaine`).
 *
 * Ne pas modifier ce seuil (ni l'intervalle de `demarrerControleDeSante`,
 * ci-dessous) sans revalider explicitement le calcul de bascule <10s dans
 * l'Activity Log de WP06-loadbalancing-docker-compose.md : 3s d'intervalle
 * × 2 échecs = détection en 3-6s dans le pire cas (+ un aller-retour réseau
 * par sonde, timeout 2s max), marge confortable sous les 10s de NFR-002.
 */
const SEUIL_ECHECS_CONSECUTIFS = 2;

/** Intervalle entre deux cycles de contrôle de santé actif (research.md Décision 6). */
const INTERVALLE_CONTROLE_MS = 3_000;

/** Timeout d'une sonde individuelle — court pour ne jamais bloquer un cycle sur une instance qui ne répond pas. */
const TIMEOUT_SONDE_MS = 2_000;

const registre: EtatInstance[] = APP_INSTANCE_URLS.map((url) => ({
  url,
  saine: true,
  echecsConsecutifs: 0,
  dernierControleLe: Date.now(),
}));

/** Curseur de rotation round-robin, partagé entre tous les appels (état du module). */
let curseur = 0;

function trouverInstance(url: string): EtatInstance | undefined {
  return registre.find((instance) => instance.url === url);
}

/**
 * Sélectionne la prochaine instance saine en round-robin strict.
 *
 * Le curseur avance sur la liste complète (dans l'ordre de configuration),
 * mais ne retourne que des instances actuellement `saine: true` — une
 * instance indisponible est simplement sautée, sans faire avancer le
 * round-robin "pour elle" (elle réintègre exactement sa place dans le cycle
 * dès qu'elle redevient saine).
 *
 * @returns L'URL de l'instance sélectionnée, ou `null` si aucune instance
 *   n'est actuellement saine (le serveur, `gateway/server.ts`, traduit ça
 *   en `503` explicite — jamais un blocage silencieux, cf. Edge Cases de
 *   spec.md).
 */
export function selectionnerInstance(): string | null {
  const total = registre.length;
  for (let tentative = 0; tentative < total; tentative += 1) {
    const index = (curseur + tentative) % total;
    const instance = registre[index];
    if (instance.saine) {
      curseur = (index + 1) % total;
      return instance.url;
    }
  }
  return null;
}

/**
 * Retire `url` de la rotation round-robin. Utilisée par le contrôle de
 * santé actif (après `SEUIL_ECHECS_CONSECUTIFS` échecs) et par le filet de
 * sécurité passif de `gateway/server.ts` sur échec de requête réelle.
 * No-op si `url` n'est pas dans le registre.
 */
export function marquerIndisponible(url: string): void {
  const instance = trouverInstance(url);
  if (!instance) {
    return;
  }
  instance.saine = false;
}

/**
 * Réintègre `url` dans la rotation round-robin et réinitialise son compteur
 * d'échecs consécutifs. Un seul succès de contrôle de santé suffit à
 * réintégrer une instance (FR-012) — pas besoin de plusieurs succès
 * consécutifs, contrairement à la sortie de rotation.
 */
export function marquerSaine(url: string): void {
  const instance = trouverInstance(url);
  if (!instance) {
    return;
  }
  instance.saine = true;
  instance.echecsConsecutifs = 0;
}

/**
 * Interroge `GET {url}/api/health` avec un timeout court.
 *
 * @returns `true` si l'instance répond avec un statut 2xx dans le délai
 *   imparti, `false` pour tout timeout, erreur réseau, ou statut non-2xx.
 *   Ne lève jamais — un échec de sonde ne doit jamais faire planter le
 *   cycle de contrôle de santé.
 */
async function sonderSante(url: string): Promise<boolean> {
  try {
    const reponse = await fetch(`${url}/api/health`, {
      signal: AbortSignal.timeout(TIMEOUT_SONDE_MS),
    });
    return reponse.ok;
  } catch {
    return false;
  }
}

async function executerCycleControle(): Promise<void> {
  await Promise.all(
    registre.map(async (instance) => {
      const succes = await sonderSante(instance.url);
      instance.dernierControleLe = Date.now();

      if (succes) {
        if (!instance.saine) {
          marquerSaine(instance.url);
        } else {
          instance.echecsConsecutifs = 0;
        }
        return;
      }

      instance.echecsConsecutifs += 1;
      if (instance.echecsConsecutifs >= SEUIL_ECHECS_CONSECUTIFS) {
        marquerIndisponible(instance.url);
      }
    })
  );
}

let intervalleControle: ReturnType<typeof setInterval> | undefined;

/**
 * Démarre le contrôle de santé périodique en arrière-plan (idempotent,
 * même pattern que `rate-limiter.ts` / `demarrerPurgePeriodique`). Le timer
 * est `unref()`é pour ne jamais empêcher le processus de se terminer.
 *
 * Volontairement PAS auto-démarré au chargement du module : les tests
 * unitaires de ce fichier (`tests/unit/gateway/load-balancer.test.ts`)
 * exercent le registre/round-robin en isolation, sans jamais déclencher de
 * vrais appels réseau. Seul `gateway/server.ts`, à son démarrage réel en
 * tant que point d'entrée process, appelle cette fonction.
 */
export function demarrerControleDeSante(): void {
  if (intervalleControle) {
    return;
  }
  intervalleControle = setInterval(() => {
    void executerCycleControle();
  }, INTERVALLE_CONTROLE_MS);
  intervalleControle.unref?.();
}

/** Arrête le contrôle de santé périodique (arrêt propre / tests). */
export function arreterControleDeSante(): void {
  if (intervalleControle) {
    clearInterval(intervalleControle);
    intervalleControle = undefined;
  }
}
