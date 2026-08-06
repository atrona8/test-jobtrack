// Read-only dashboard aggregation service (FR-001, FR-002, FR-003, FR-004,
// FR-006, FR-007).
//
// This module creates no new table, no migration, no persisted value
// (C-003) — every value here is recalculated on each call (NFR-002). It
// reuses the calculation rules already delivered and reviewed by prior
// missions (candidatures, relances, entretiens) rather than reimplementing
// them — see kitty-specs/tableau-de-bord-01KYJ716/research.md.

import { prisma } from "@/lib/db";
import { Statut } from "@prisma/client";
import { estARelancer } from "@/app/candidatures/_lib/relance";

// ---------------------------------------------------------------------------
// T001 — candidaturesActives (FR-001)
// ---------------------------------------------------------------------------

// Decision already made (research.md): OFFRE_RECUE counts as active — only
// REFUSE and SANS_REPONSE are excluded.
const STATUTS_INACTIFS: Statut[] = ["REFUSE", "SANS_REPONSE"];

/**
 * Counts every candidature whose `statutActif` is neither REFUSE nor
 * SANS_REPONSE (FR-001, data-model.md rule 1), excluding archived
 * candidatures (archivage-candidatures-01KYM5C6, FR-007) — archiving
 * overrides the "OFFRE_RECUE counts as active" rule above. This is the
 * only dashboard-service.ts calculation this mission touches (C-003 of
 * archivage-candidatures-01KYM5C6/spec.md): an archived candidature can
 * still appear in "cette semaine" or "Aujourd'hui" — intentional, not a
 * gap to fix.
 */
export async function compterCandidaturesActives(utilisateurId: string): Promise<number> {
  return prisma.candidature.count({
    where: { utilisateurId, statutActif: { notIn: STATUTS_INACTIFS }, archivee: false },
  });
}

// ---------------------------------------------------------------------------
// T002 — tauxReponse paramétrable (FR-002, FR-003, FR-004, edge case)
// ---------------------------------------------------------------------------

export type PeriodeJours = 7 | 30 | 90;

export function estPeriodeValide(valeur: unknown): valeur is PeriodeJours {
  return valeur === 7 || valeur === 30 || valeur === 90;
}

function debutPeriode(periodeJours: PeriodeJours, maintenant: Date): Date {
  return new Date(maintenant.getTime() - periodeJours * 24 * 60 * 60 * 1000);
}

export interface TauxReponseResult {
  periodeJours: PeriodeJours;
  numerateur: number;
  denominateur: number;
  valeur: number | null;
}

/**
 * Computes the response-rate ratio for a caller-selected period (7/30/90
 * days), per data-model.md rules 2-4.
 *
 * The `maintenant` parameter defaults to `new Date()` so callers (and unit
 * tests) can pin a fixed reference date instead of depending on wall-clock
 * time — keep this parameter.
 */
export async function calculerTauxReponse(
  utilisateurId: string,
  periodeJours: PeriodeJours,
  maintenant: Date = new Date()
): Promise<TauxReponseResult> {
  const debut = debutPeriode(periodeJours, maintenant);

  const candidatures = await prisma.candidature.findMany({
    where: { utilisateurId },
    select: {
      dateCandidature: true,
      creeLe: true,
      historique: { select: { statut: true } },
    },
  });

  const surPeriode = candidatures.filter((c) => {
    const dateRef = c.dateCandidature ?? c.creeLe;
    return dateRef >= debut && dateRef <= maintenant;
  });

  const denominateur = surPeriode.length;
  const numerateur = surPeriode.filter((c) =>
    c.historique.some((h) => h.statut !== "CANDIDATURE_ENVOYEE")
  ).length;

  return {
    periodeJours,
    numerateur,
    denominateur,
    // Critical edge case (spec.md Edge Cases, data-model.md rule 4): never
    // divide by zero, never expose NaN/Infinity — return null instead.
    valeur: denominateur > 0 ? numerateur / denominateur : null,
  };
}

// ---------------------------------------------------------------------------
// T003 — entretiensCetteSemaine (FR-006, semaine ISO)
// ---------------------------------------------------------------------------

// ISO calendar week (Monday 00:00 to Sunday 23:59:59.999) — an explicit
// decision (research.md), not a rolling 7-day window.
function debutSemaineIso(maintenant: Date): Date {
  const jour = maintenant.getDay(); // 0=dimanche..6=samedi
  const decalageLundi = jour === 0 ? -6 : 1 - jour;
  const lundi = new Date(maintenant);
  lundi.setDate(maintenant.getDate() + decalageLundi);
  lundi.setHours(0, 0, 0, 0);
  return lundi;
}

function finSemaineIso(debut: Date): Date {
  const dimanche = new Date(debut);
  dimanche.setDate(debut.getDate() + 6);
  dimanche.setHours(23, 59, 59, 999);
  return dimanche;
}

/**
 * Counts entretiens whose `dateHeure` falls within the current ISO
 * calendar week (Monday 00:00 to Sunday 23:59:59.999), per data-model.md
 * rule 5.
 */
export async function compterEntretiensCetteSemaine(
  utilisateurId: string,
  maintenant: Date = new Date()
): Promise<number> {
  const debut = debutSemaineIso(maintenant);
  const fin = finSemaineIso(debut);
  return prisma.entretien.count({
    where: { dateHeure: { gte: debut, lte: fin }, candidature: { utilisateurId } },
  });
}

// ---------------------------------------------------------------------------
// T004 — obtenirVueAujourdhui (FR-007)
// ---------------------------------------------------------------------------

/**
 * Candidatures currently eligible for a relance (data-model.md rule 6).
 * Reuses `estARelancer` as-is — never reimplements the 10-day threshold
 * logic (research.md).
 */
export async function listerCandidaturesARelancer(utilisateurId: string): Promise<
  Array<{ id: number; entreprise: string; poste: string }>
> {
  const candidatures = await prisma.candidature.findMany({
    where: { utilisateurId },
    select: {
      id: true,
      entreprise: true,
      poste: true,
      statutActif: true,
      historique: { select: { statut: true, changeLe: true } },
    },
  });
  return candidatures
    .filter((c) => estARelancer(c))
    .map((c) => ({ id: c.id, entreprise: c.entreprise, poste: c.poste }));
}

function estMemeJour(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export interface EntretienDuJour {
  id: number;
  candidatureId: number;
  entreprise: string;
  poste: string;
  dateHeure: Date;
  mode: string;
}

/**
 * Entretiens whose date (not datetime) is today — date-only comparison,
 * independent of time already passed (spec.md Assumptions: "reste
 * informatif même après l'heure de l'entretien"), data-model.md rule 7.
 */
export async function listerEntretiensDuJour(
  utilisateurId: string,
  maintenant: Date = new Date()
): Promise<EntretienDuJour[]> {
  const entretiens = await prisma.entretien.findMany({
    where: { candidature: { utilisateurId } },
    include: { candidature: { select: { entreprise: true, poste: true } } },
  });
  return entretiens
    .filter((e) => estMemeJour(e.dateHeure, maintenant))
    .map((e) => ({
      id: e.id,
      candidatureId: e.candidatureId,
      entreprise: e.candidature.entreprise,
      poste: e.candidature.poste,
      dateHeure: e.dateHeure,
      mode: e.mode,
    }));
}

export interface VueAujourdhui {
  candidaturesARelancer: Array<{ id: number; entreprise: string; poste: string }>;
  entretiensDuJour: EntretienDuJour[];
}

/**
 * Builds the "Aujourd'hui" view: candidatures currently eligible for a
 * relance, plus entretiens whose date is today (FR-007, data-model.md
 * rules 6-7). This is a standalone exported function — `plan.md` documents
 * it as part of this module's public surface, so `obtenirTableauDeBord`
 * (T005) must call it rather than re-inline its logic.
 */
export async function obtenirVueAujourdhui(
  utilisateurId: string,
  maintenant: Date = new Date()
): Promise<VueAujourdhui> {
  const [candidaturesARelancer, entretiensDuJour] = await Promise.all([
    listerCandidaturesARelancer(utilisateurId),
    listerEntretiensDuJour(utilisateurId, maintenant),
  ]);
  return { candidaturesARelancer, entretiensDuJour };
}

// ---------------------------------------------------------------------------
// T005 — obtenirTableauDeBord(periodeJours) (composition)
// ---------------------------------------------------------------------------

export interface TableauDeBord {
  candidaturesActives: number;
  tauxReponse: TauxReponseResult;
  entretiensCetteSemaine: number;
  aujourdhui: VueAujourdhui;
}

/**
 * The single public entry point the API route (WP02) calls — composes
 * T001-T004 into the full `TableauDeBord` shape from data-model.md.
 *
 * Assumes `periodeJours` has already been validated with
 * `estPeriodeValide` at the call site (WP02's route) — this function is
 * typed as accepting only a valid `PeriodeJours`.
 */
export async function obtenirTableauDeBord(
  utilisateurId: string,
  periodeJours: PeriodeJours
): Promise<TableauDeBord> {
  const maintenant = new Date();
  const [candidaturesActives, tauxReponse, entretiensCetteSemaine, aujourdhui] =
    await Promise.all([
      compterCandidaturesActives(utilisateurId),
      calculerTauxReponse(utilisateurId, periodeJours, maintenant),
      compterEntretiensCetteSemaine(utilisateurId, maintenant),
      obtenirVueAujourdhui(utilisateurId, maintenant),
    ]);

  return {
    candidaturesActives,
    tauxReponse,
    entretiensCetteSemaine,
    aujourdhui,
  };
}
