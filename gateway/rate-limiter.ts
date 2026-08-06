// Rate limiting en mémoire — fenêtre fixe (T022).
//
// État process-local uniquement (pas de Postgres/Redis — research.md
// Décision 7), cohérent avec `data-model.md` / `CompteurFenetre` :
// une seule instance de passerelle est supposée.
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "./config";

interface CompteurFenetre {
  compte: number;
  fenetreDebutLe: number; // epoch ms, début de la fenêtre fixe courante
}

const compteurs = new Map<string, CompteurFenetre>();

// Purge périodique des entrées expirées pour éviter une fuite mémoire non
// bornée sur un processus de longue durée (T022, étape 4). La purge
// paresseuse (à l'accès, voir `verifierEtIncrementer`) couvre déjà les clés
// actives ; cet intervalle couvre les clés qui ne reviennent jamais.
const INTERVALLE_PURGE_MS = RATE_LIMIT_WINDOW_MS;

function purgerEntreesExpirees(maintenant: number): void {
  for (const [cle, compteur] of compteurs) {
    if (maintenant >= compteur.fenetreDebutLe + RATE_LIMIT_WINDOW_MS) {
      compteurs.delete(cle);
    }
  }
}

let intervallePurge: ReturnType<typeof setInterval> | undefined;

/**
 * Démarre la purge périodique en arrière-plan. Idempotent. Le timer est
 * `unref()`é pour ne jamais empêcher le processus de se terminer (utile en
 * tests). Appelé automatiquement au premier `verifierEtIncrementer`, mais
 * peut aussi être démarré explicitement par `gateway/server.ts` au boot.
 */
export function demarrerPurgePeriodique(): void {
  if (intervallePurge) {
    return;
  }
  intervallePurge = setInterval(
    () => purgerEntreesExpirees(Date.now()),
    INTERVALLE_PURGE_MS
  );
  intervallePurge.unref?.();
}

/** Arrête la purge périodique (utile pour un arrêt propre / les tests). */
export function arreterPurgePeriodique(): void {
  if (intervallePurge) {
    clearInterval(intervallePurge);
    intervallePurge = undefined;
  }
}

/**
 * Réinitialise entièrement l'état du rate limiter. Réservé aux tests — ne
 * doit jamais être appelé depuis `server.ts`.
 */
export function reinitialiserPourTests(): void {
  compteurs.clear();
}

/**
 * Vérifie si une requête pour `cle` (utilisateurId si authentifié, IP
 * source sinon) est autorisée sous le seuil de rate limiting, et incrémente
 * le compteur si c'est le cas.
 *
 * Fenêtre fixe : à la première requête pour une clé, ou une fois la fenêtre
 * courante dépassée, le compteur est réinitialisé à 1 et la fenêtre
 * redémarre à `Date.now()`. Opération synchrone, purement en mémoire — pas
 * de blocage sur le chemin critique (NFR-004).
 *
 * @returns `true` si la requête est autorisée (compteur incrémenté),
 *   `false` si le seuil est dépassé (compteur inchangé).
 */
export function verifierEtIncrementer(cle: string): boolean {
  demarrerPurgePeriodique();

  const maintenant = Date.now();
  const compteur = compteurs.get(cle);

  if (!compteur || maintenant >= compteur.fenetreDebutLe + RATE_LIMIT_WINDOW_MS) {
    compteurs.set(cle, { compte: 1, fenetreDebutLe: maintenant });
    return true;
  }

  if (compteur.compte >= RATE_LIMIT_MAX) {
    return false;
  }

  compteur.compte += 1;
  return true;
}
