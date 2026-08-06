// Vérification de session pour la passerelle (T021).
//
// Import direct de `validerSession` depuis `src/lib/auth.ts` : ce n'est PAS
// un appel réseau. La passerelle et l'application Next.js partagent le même
// code source (même dépôt), même si ce sont deux processus séparés à
// l'exécution — voir WP05-passerelle-api.md.
import type { IncomingMessage } from "node:http";
import { SESSION_COOKIE_NAME, validerSession } from "../src/lib/auth";

/**
 * Extrait la valeur du cookie de session (`SESSION_COOKIE_NAME`) du header
 * `Cookie` d'une requête entrante. Parsing manuel simple (split/trim), pas
 * de dépendance tierce (voir T021, étape 1) — le format `Cookie` est
 * suffisamment simple pour ne pas en justifier une.
 *
 * Retourne `null` si le header est absent ou si le cookie recherché n'y
 * figure pas.
 */
export function extraireTokenSession(
  cookieHeader: string | undefined
): string | null {
  if (!cookieHeader) {
    return null;
  }

  for (const paire of cookieHeader.split(";")) {
    const indexEgal = paire.indexOf("=");
    if (indexEgal === -1) {
      continue;
    }
    const nom = paire.slice(0, indexEgal).trim();
    if (nom === SESSION_COOKIE_NAME) {
      return paire.slice(indexEgal + 1).trim();
    }
  }

  return null;
}

/**
 * Vérifie la session d'une requête HTTP entrante : extrait le token du
 * cookie, puis le valide via `validerSession` (WP02).
 *
 * Retourne l'`utilisateurId` si la session est valide, `null` sinon
 * (cookie absent, token introuvable, ou session expirée) — à consommer par
 * `gateway/server.ts` (T023) pour décider entre laisser passer et répondre
 * `401` immédiatement.
 */
export async function verifierSessionRequete(
  req: Pick<IncomingMessage, "headers">
): Promise<string | null> {
  const token = extraireTokenSession(req.headers.cookie);
  if (!token) {
    return null;
  }

  const utilisateur = await validerSession(token);
  if (!utilisateur) {
    return null;
  }

  return utilisateur.id;
}
