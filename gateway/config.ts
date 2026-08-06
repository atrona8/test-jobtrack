// Configuration de la passerelle — tout ce qui lit `process.env` dans
// `gateway/` passe par ce module ; rien d'autre ne doit lire `process.env`
// directement (voir WP05-passerelle-api.md, T020).

/**
 * URLs des instances applicatives en amont, dans l'ordre de configuration.
 * Lues depuis `APP_INSTANCE_URLS` (liste séparée par des virgules). À
 * défaut, une seule instance locale par défaut pour faciliter le
 * développement/test manuel de ce WP.
 */
export const APP_INSTANCE_URLS: readonly string[] = (
  process.env.APP_INSTANCE_URLS ?? "http://localhost:3000"
)
  .split(",")
  .map((url) => url.trim())
  .filter((url) => url.length > 0);

if (APP_INSTANCE_URLS.length === 0) {
  throw new Error(
    "APP_INSTANCE_URLS ne peut pas être vide — au moins une instance applicative est requise."
  );
}

/** Port d'écoute HTTP de la passerelle elle-même. */
export const GATEWAY_PORT: number = Number.parseInt(
  process.env.GATEWAY_PORT ?? "8080",
  10
);

/**
 * Seuil de rate limiting (NFR-003) : nombre maximum de requêtes autorisées
 * par fenêtre fixe, et durée de cette fenêtre en millisecondes. Valeurs par
 * défaut cohérentes avec NFR-003 (120 requêtes / 60000ms) si absentes de
 * l'environnement.
 */
export const RATE_LIMIT_MAX: number = Number.parseInt(
  process.env.RATE_LIMIT_MAX ?? "120",
  10
);
export const RATE_LIMIT_WINDOW_MS: number = Number.parseInt(
  process.env.RATE_LIMIT_WINDOW_MS ?? "60000",
  10
);

/**
 * Préfixes publics : tout chemin commençant par l'un de ces préfixes est
 * public, sans session valide (comparaison par préfixe, pas exacte — voir
 * `gateway/server.ts`).
 *
 * `/_next/` : assets statiques générés par Next.js (CSS, JS, fonts) —
 * nécessaires pour que /inscription et /connexion s'affichent correctement
 * pour un visiteur non authentifié (bug découvert manuellement le
 * 2026-08-06 : sans cette entrée, chaque asset de ces deux pages recevait
 * un 401, page rendue sans style). Ne contiennent aucune donnée utilisateur
 * — servir ce préfixe sans session ne constitue pas une fuite.
 */
export const PREFIXES_PUBLICS: readonly string[] = ["/_next/"];

/**
 * Routes publiques : accessibles sans session valide (FR-007). Liste
 * exhaustive et unique dans tout `gateway/` — `server.ts` ne doit jamais
 * coder cette liste en dur ailleurs.
 *
 * Comparaison exacte contre `req.url` (sans query string, voir
 * `gateway/server.ts`). Pour une comparaison par préfixe, voir
 * `PREFIXES_PUBLICS` ci-dessus.
 */
export const ROUTES_PUBLIQUES: readonly string[] = [
  "/api/auth/register",
  "/api/auth/login",
  "/inscription",
  "/connexion",
  "/api/health",
  "/favicon.ico",
];
