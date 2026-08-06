import { Statut } from "@prisma/client";
import { prisma } from "@/lib/db";

// ---------------------------------------------------------------------------
// Typed errors
//
// The API routes (src/app/api/candidatures/**) translate these into HTTP
// status codes: ValidationError -> 400, NotFoundError -> 404.
// ---------------------------------------------------------------------------

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

// The 7 values from data-model.md / FR-004, taken directly from the Prisma
// enum so this list can never drift from the schema.
const STATUTS_VALIDES: readonly string[] = Object.values(Statut);

export function estStatutValide(valeur: unknown): valeur is Statut {
  return typeof valeur === "string" && STATUTS_VALIDES.includes(valeur);
}

/**
 * Parses a route `id` param (always a string) into the numeric primary key
 * used by the Candidature/StatutHistorique tables. Returns null for
 * anything that cannot be a valid id, letting callers treat it as "not
 * found" without a separate malformed-id code path.
 */
export function parseCandidatureId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

// ---------------------------------------------------------------------------
// Input shapes
// ---------------------------------------------------------------------------

export interface CreerCandidatureInput {
  entreprise: string;
  poste: string;
  dateCandidature?: Date | string | null;
  lienOffre?: string | null;
  salaireVise?: string | null;
  notes?: string | null;
}

export interface MettreAJourCandidatureInput {
  entreprise?: string;
  poste?: string;
  dateCandidature?: Date | string | null;
  lienOffre?: string | null;
  salaireVise?: string | null;
  notes?: string | null;
}

function toDate(value: Date | string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return value instanceof Date ? value : new Date(value);
}

function estChaineNonVide(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// ---------------------------------------------------------------------------
// T005 — creerCandidature (FR-001, FR-002, FR-003)
// ---------------------------------------------------------------------------

/**
 * Creates a Candidature. Only `entreprise` and `poste` are required
 * (FR-001); every other field is optional and completable later (FR-002).
 * The initial CANDIDATURE_ENVOYEE status (FR-003, schema default) and its
 * first StatutHistorique row are written in the same transaction so a
 * candidature's history is never empty (keeps FR-010 consistent from the
 * very first record).
 */
export async function creerCandidature(
  utilisateurId: string,
  input: CreerCandidatureInput
) {
  if (!estChaineNonVide(input?.entreprise) || !estChaineNonVide(input?.poste)) {
    throw new ValidationError(
      "Les champs 'entreprise' et 'poste' sont obligatoires."
    );
  }

  return prisma.$transaction(async (tx) => {
    const candidature = await tx.candidature.create({
      data: {
        utilisateurId,
        entreprise: input.entreprise.trim(),
        poste: input.poste.trim(),
        dateCandidature: toDate(input.dateCandidature) ?? null,
        lienOffre: input.lienOffre ?? null,
        salaireVise: input.salaireVise ?? null,
        notes: input.notes ?? null,
      },
    });

    await tx.statutHistorique.create({
      data: {
        candidatureId: candidature.id,
        statut: candidature.statutActif,
        changeLe: candidature.creeLe,
      },
    });

    return candidature;
  });
}

// ---------------------------------------------------------------------------
// T006 — mettreAJourCandidature (FR-011) and changerStatut (FR-006 to FR-009)
// ---------------------------------------------------------------------------

/**
 * Partial update of a candidature's fields (FR-011). Never touches
 * statutActif — that is exclusively the job of changerStatut.
 */
export async function mettreAJourCandidature(
  utilisateurId: string,
  id: number,
  updates: MettreAJourCandidatureInput
) {
  const existing = await prisma.candidature.findUnique({ where: { id, utilisateurId } });
  if (!existing) {
    throw new NotFoundError(`Candidature ${id} introuvable.`);
  }

  if (updates.entreprise !== undefined && !estChaineNonVide(updates.entreprise)) {
    throw new ValidationError("Le champ 'entreprise' ne peut pas être vide.");
  }
  if (updates.poste !== undefined && !estChaineNonVide(updates.poste)) {
    throw new ValidationError("Le champ 'poste' ne peut pas être vide.");
  }

  return prisma.candidature.update({
    where: { id, utilisateurId },
    data: {
      ...(updates.entreprise !== undefined && { entreprise: updates.entreprise.trim() }),
      ...(updates.poste !== undefined && { poste: updates.poste.trim() }),
      ...(updates.dateCandidature !== undefined && {
        dateCandidature: toDate(updates.dateCandidature),
      }),
      ...(updates.lienOffre !== undefined && { lienOffre: updates.lienOffre }),
      ...(updates.salaireVise !== undefined && { salaireVise: updates.salaireVise }),
      ...(updates.notes !== undefined && { notes: updates.notes }),
    },
  });
}

/**
 * Changes the active status of a candidature (FR-006). Any status may
 * transition to any other status, including terminal -> non-terminal and
 * repeats of an already-visited status (FR-007, Assumptions in spec.md) —
 * do NOT add transition-order validation here. The only rejected inputs are
 * enum values that don't exist and candidature ids that don't exist.
 *
 * The statutActif update and the new StatutHistorique row are written in a
 * single Prisma transaction (research.md — atomicité): either both writes
 * land or neither does, so statutActif and the history can never diverge.
 */
export async function changerStatut(
  utilisateurId: string,
  id: number,
  nouveauStatut: unknown
) {
  if (!estStatutValide(nouveauStatut)) {
    throw new ValidationError(`Statut invalide: ${String(nouveauStatut)}`);
  }

  const existing = await prisma.candidature.findUnique({ where: { id, utilisateurId } });
  if (!existing) {
    throw new NotFoundError(`Candidature ${id} introuvable.`);
  }

  const changeLe = new Date();

  const [candidature] = await prisma.$transaction([
    prisma.candidature.update({
      where: { id, utilisateurId },
      data: { statutActif: nouveauStatut },
    }),
    prisma.statutHistorique.create({
      data: { candidatureId: id, statut: nouveauStatut, changeLe },
    }),
  ]);

  return candidature;
}

// ---------------------------------------------------------------------------
// Archivage (FR-001, FR-002, FR-006) — see data-model.md / research.md.
//
// `archivee` is completely independent of `statutActif` (C-002): neither
// function below validates against status, and neither touches
// `statutActif`, `historique`, or `entretiens`.
// ---------------------------------------------------------------------------

/**
 * Archives a candidature (FR-001, FR-002) — sets archivee: true.
 * Works regardless of statutActif; never touches statutActif,
 * historique, or entretiens (C-002, NFR-002).
 */
export async function archiverCandidature(utilisateurId: string, id: number) {
  const existing = await prisma.candidature.findUnique({ where: { id, utilisateurId } });
  if (!existing) {
    throw new NotFoundError(`Candidature ${id} introuvable.`);
  }
  return prisma.candidature.update({
    where: { id, utilisateurId },
    data: { archivee: true },
  });
}

/**
 * Reverses archiverCandidature (FR-006). Symmetric operation.
 */
export async function desarchiverCandidature(utilisateurId: string, id: number) {
  const existing = await prisma.candidature.findUnique({ where: { id, utilisateurId } });
  if (!existing) {
    throw new NotFoundError(`Candidature ${id} introuvable.`);
  }
  return prisma.candidature.update({
    where: { id, utilisateurId },
    data: { archivee: false },
  });
}

// ---------------------------------------------------------------------------
// T007 — read access backing the API routes
// ---------------------------------------------------------------------------

export interface ListerCandidaturesOptions {
  archivee?: boolean;
}

// Includes `historique` (existing relation, no new migration) so the list
// page can derive the "à relancer" badge (relances-candidatures-01KYHV1Q,
// FR-004) purely at render time, without a per-row follow-up request
// (NFR-002) — mirrors the same include already used by
// `obtenirCandidatureDetail` below.
//
// `options.archivee` is an optional filter (WP02's API route layer decides
// the default; calling this with no arguments must keep returning both
// archived and active candidatures — see research.md).
export async function listerCandidatures(
  utilisateurId: string,
  options?: ListerCandidaturesOptions
) {
  return prisma.candidature.findMany({
    where: {
      utilisateurId,
      ...(options?.archivee !== undefined ? { archivee: options.archivee } : {}),
    },
    orderBy: { creeLe: "desc" },
    include: {
      historique: { orderBy: [{ changeLe: "asc" }, { id: "asc" }] },
    },
  });
}

/** Candidature + full chronological historique (FR-010). */
export async function obtenirCandidatureDetail(utilisateurId: string, id: number) {
  const candidature = await prisma.candidature.findUnique({
    where: { id, utilisateurId },
    include: {
      historique: { orderBy: [{ changeLe: "asc" }, { id: "asc" }] },
    },
  });

  if (!candidature) {
    throw new NotFoundError(`Candidature ${id} introuvable.`);
  }

  return candidature;
}

// ---------------------------------------------------------------------------
// Serialization to the shapes documented in contracts/candidatures-api.yaml
// ---------------------------------------------------------------------------

interface CandidatureRecord {
  id: number;
  entreprise: string;
  poste: string;
  dateCandidature: Date | null;
  lienOffre: string | null;
  salaireVise: string | null;
  notes: string | null;
  statutActif: Statut;
  archivee: boolean;
  creeLe: Date;
}

interface StatutHistoriqueRecord {
  statut: Statut;
  changeLe: Date;
}

export function serializeCandidature(candidature: CandidatureRecord) {
  return {
    id: String(candidature.id),
    entreprise: candidature.entreprise,
    poste: candidature.poste,
    dateCandidature: candidature.dateCandidature
      ? candidature.dateCandidature.toISOString().slice(0, 10)
      : null,
    lienOffre: candidature.lienOffre,
    salaireVise: candidature.salaireVise,
    notes: candidature.notes,
    statutActif: candidature.statutActif,
    archivee: candidature.archivee,
    creeLe: candidature.creeLe.toISOString(),
  };
}

export function serializeCandidatureDetail(
  candidature: CandidatureRecord & { historique: StatutHistoriqueRecord[] }
) {
  return {
    ...serializeCandidature(candidature),
    historique: candidature.historique.map((entree) => ({
      statut: entree.statut,
      changeLe: entree.changeLe.toISOString(),
    })),
  };
}
