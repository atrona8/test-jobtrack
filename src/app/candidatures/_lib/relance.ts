// Pure calculation of "à relancer" eligibility (FR-001, FR-002, FR-003).
//
// The only source of truth for "since when" a candidature has been in the
// CANDIDATURE_ENVOYEE status is its StatutHistorique, never the
// candidature's own creation date or the optional dateCandidature field —
// see research.md ("Décision: Date de référence pour le calcul des 10
// jours"). This keeps the manual-return-to-status edge case correct: the
// 10-day counter restarts from the most recent CANDIDATURE_ENVOYEE entry,
// not the first one.
//
// This module produces derived data only (NFR-002) — it never persists
// anything and never sends any notification (C-001, FR-007).

const SEUIL_JOURS = 10;
const MS_PAR_JOUR = 24 * 60 * 60 * 1000;

export interface RelanceInfo {
  aRelancer: boolean;
  depuisLe: Date | null;
  joursEcoules: number | null;
}

export interface CandidatureRelanceInput {
  statutActif: string;
  historique: { statut: string; changeLe: Date }[];
}

/**
 * Calcule l'éligibilité "à relancer" d'une candidature (FR-001, FR-002,
 * FR-003).
 *
 * - Ne renvoie `aRelancer: true` que si le statut actif est
 *   "CANDIDATURE_ENVOYEE" (FR-003) ET que plus de 10 jours calendaires
 *   pleins se sont écoulés depuis le dernier passage à ce statut (FR-002).
 * - La date de référence est celle de l'entrée `StatutHistorique` la plus
 *   récente pour "CANDIDATURE_ENVOYEE" — pas la création de la candidature.
 */
export function calculerRelanceInfo(candidature: CandidatureRelanceInput): RelanceInfo {
  if (candidature.statutActif !== "CANDIDATURE_ENVOYEE") {
    return { aRelancer: false, depuisLe: null, joursEcoules: null };
  }

  const entreesEnvoyee = candidature.historique.filter(
    (entree) => entree.statut === "CANDIDATURE_ENVOYEE"
  );

  if (entreesEnvoyee.length === 0) {
    // Ne devrait pas arriver (invariant mission Candidatures FR-003 : toute
    // candidature démarre au statut CANDIDATURE_ENVOYEE) — mais cette
    // fonction ne doit jamais faire planter un rendu de page.
    return { aRelancer: false, depuisLe: null, joursEcoules: null };
  }

  const plusRecente = entreesEnvoyee.reduce((latest, entree) =>
    entree.changeLe.getTime() > latest.changeLe.getTime() ? entree : latest
  );

  const depuisLe = plusRecente.changeLe;
  const joursEcoules = Math.floor((Date.now() - depuisLe.getTime()) / MS_PAR_JOUR);

  return {
    aRelancer: joursEcoules > SEUIL_JOURS,
    depuisLe,
    joursEcoules,
  };
}

/** Convenience wrapper for callers that only need the boolean signal. */
export function estARelancer(candidature: CandidatureRelanceInput): boolean {
  return calculerRelanceInfo(candidature).aRelancer;
}
