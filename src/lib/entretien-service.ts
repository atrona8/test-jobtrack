import { ModeEntretien } from "@prisma/client";
import { prisma } from "@/lib/db";
import { changerStatut, NotFoundError, ValidationError } from "@/lib/candidature-service";

// Re-export the shared typed errors so callers (routes, tests) only need to
// import from this module for entretien-specific error handling, while still
// getting `instanceof` checks that work against the same classes used by
// candidature-service.ts.
export { ValidationError, NotFoundError };

/**
 * Parses a route `id` param (always a string) into the numeric primary key
 * used by the Entretien table. Mirrors `parseCandidatureId` in
 * candidature-service.ts: invalid input becomes `null`, letting callers
 * treat it as "not found" without a separate malformed-id code path.
 */
export function parseEntretienId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

// ---------------------------------------------------------------------------
// Input shapes
// ---------------------------------------------------------------------------

export interface CreerEntretienInput {
  candidatureId: number;
  dateHeure: Date | string;
  mode: ModeEntretien;
  lien?: string | null;
  adresse?: string | null;
}

export interface ModifierEntretienInput {
  dateHeure?: Date | string;
  mode?: ModeEntretien;
  lien?: string | null;
  adresse?: string | null;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function estChaineNonVide(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function estModeValide(value: unknown): value is ModeEntretien {
  return value === "VISIO" || value === "PRESENTIEL";
}

/**
 * Validates the FR-002 XOR rule against a resulting (already-merged) state:
 * exactly one of `lien`/`adresse` may be populated, and it must be the one
 * matching `mode`. Used both by creation (against the full input) and by
 * modification (against the merged existing+changes state) so the same rule
 * is enforced identically in both places.
 */
function validerCoherenceModeLieu(
  mode: ModeEntretien,
  lien: string | null | undefined,
  adresse: string | null | undefined
): void {
  if (mode === "VISIO") {
    if (!estChaineNonVide(lien)) {
      throw new ValidationError(
        "Un entretien en visio doit avoir un lien renseigné."
      );
    }
    if (adresse !== null && adresse !== undefined && adresse !== "") {
      throw new ValidationError(
        "Un entretien en visio ne doit pas avoir d'adresse."
      );
    }
  } else if (mode === "PRESENTIEL") {
    if (!estChaineNonVide(adresse)) {
      throw new ValidationError(
        "Un entretien en présentiel doit avoir une adresse renseignée."
      );
    }
    if (lien !== null && lien !== undefined && lien !== "") {
      throw new ValidationError(
        "Un entretien en présentiel ne doit pas avoir de lien."
      );
    }
  } else {
    throw new ValidationError(`Mode d'entretien invalide: ${String(mode)}`);
  }
}

// ---------------------------------------------------------------------------
// T004 — creerEntretien (FR-001 à FR-004)
// ---------------------------------------------------------------------------

/**
 * Creates an Entretien for an existing candidature (FR-001, FR-003), after
 * validating the mode/lien/adresse XOR rule (FR-002). On success,
 * unconditionally transitions the candidature's active status to
 * ENTRETIEN_PLANIFIE (FR-004) by calling the existing, already-transactional
 * `changerStatut` from candidature-service.ts — no status/history logic is
 * duplicated here. This applies regardless of the candidature's current
 * status, including terminal statuses (spec.md Assumptions).
 *
 * The Entretien insert and the changerStatut call are two independent
 * writes ("an entretien exists" / "the candidature's status reflects it")
 * and are intentionally not wrapped in a shared transaction — changerStatut
 * manages its own atomicity for the status+history write.
 */
// utilisateurId scoping (gateway-multitenant-loadbalancing-01KZ91KN, WP04):
// entretien-service.ts is not in WP04's exact T015/T016 function list (only
// candidature-service.ts and dashboard-service.ts are), but FR-003/FR-004 of
// that mission explicitly require entretiens to be isolated by compte, and
// data-model.md's "Contrat interne" section is explicit that Entretien must
// be filtered via the `candidature: { utilisateurId }` relation. WP04 also
// owns src/app/api/entretiens/** and must not read X-Utilisateur-Id only to
// discard it. No other work package in this mission owns this file, so this
// scoping was added here as part of WP04 — see WP04's Activity Log (T018
// audit) for the full rationale.
export async function creerEntretien(utilisateurId: string, input: CreerEntretienInput) {
  if (!estModeValide(input?.mode)) {
    throw new ValidationError(`Mode d'entretien invalide: ${String(input?.mode)}`);
  }
  if (!input?.dateHeure) {
    throw new ValidationError("Le champ 'dateHeure' est obligatoire.");
  }
  if (typeof input?.candidatureId !== "number" || !Number.isSafeInteger(input.candidatureId)) {
    throw new ValidationError("Le champ 'candidatureId' est obligatoire et doit être un entier.");
  }

  validerCoherenceModeLieu(input.mode, input.lien, input.adresse);

  // Verify, in this same query, that the target candidature belongs to
  // utilisateurId before creating an entretien attached to it — never trust
  // a candidatureId supplied by the caller without a scoped ownership check.
  const candidature = await prisma.candidature.findUnique({
    where: { id: input.candidatureId, utilisateurId },
  });
  if (!candidature) {
    throw new NotFoundError(`Candidature ${input.candidatureId} introuvable.`);
  }

  const entretien = await prisma.entretien.create({
    data: {
      candidatureId: input.candidatureId,
      dateHeure: toDate(input.dateHeure),
      mode: input.mode,
      lien: input.mode === "VISIO" ? input.lien!.trim() : null,
      adresse: input.mode === "PRESENTIEL" ? input.adresse!.trim() : null,
    },
  });

  // FR-004 side-effect — unconditional, including from terminal statuses.
  await changerStatut(utilisateurId, input.candidatureId, "ENTRETIEN_PLANIFIE");

  return entretien;
}

// ---------------------------------------------------------------------------
// T005 — listerEntretiensAVenir + listerEntretiensPourCandidature (FR-005 à FR-008)
// ---------------------------------------------------------------------------

/**
 * Transverse "upcoming" view (FR-005, FR-006, FR-008): only entretiens whose
 * `dateHeure` is strictly in the future, sorted ascending, each including
 * its candidature's `entreprise`/`poste` for display. The "upcoming" filter
 * is computed against `new Date()` at query time — no persisted flag —
 * consistent with the derived-value approach from relances-candidatures.
 */
export async function listerEntretiensAVenir(utilisateurId: string) {
  return prisma.entretien.findMany({
    where: { dateHeure: { gt: new Date() }, candidature: { utilisateurId } },
    orderBy: { dateHeure: "asc" },
    include: {
      candidature: {
        select: { entreprise: true, poste: true },
      },
    },
  });
}

/**
 * All entretiens (past and future) for a single candidature (FR-007), sorted
 * ascending by dateHeure — backs the candidature detail's entretien history.
 */
export async function listerEntretiensPourCandidature(
  utilisateurId: string,
  candidatureId: number
) {
  return prisma.entretien.findMany({
    where: { candidatureId, candidature: { utilisateurId } },
    orderBy: { dateHeure: "asc" },
  });
}

// ---------------------------------------------------------------------------
// T006 — modifierEntretien + supprimerEntretien (FR-009)
// ---------------------------------------------------------------------------

/**
 * Updates an existing entretien (FR-009), re-validating the FR-002 XOR rule
 * against the *resulting merged state* (existing row + incoming changes),
 * not just the fields being changed in isolation.
 *
 * Critically, when `changes.mode` differs from the entretien's current mode
 * (a mode switch), the write explicitly sets the now-irrelevant field to
 * `null` (`lien: null` when switching to PRESENTIEL, `adresse: null` when
 * switching to VISIO) rather than merely omitting it — otherwise a bare
 * `{ mode: "PRESENTIEL", adresse: "..." }` update would leave a stale `lien`
 * value persisted alongside the new `adresse`, silently violating the XOR
 * invariant in the database (analysis-report.md finding I1).
 */
export async function modifierEntretien(
  utilisateurId: string,
  id: number,
  changes: ModifierEntretienInput
) {
  const existing = await prisma.entretien.findFirst({
    where: { id, candidature: { utilisateurId } },
  });
  if (!existing) {
    throw new NotFoundError(`Entretien ${id} introuvable.`);
  }

  const modeResultant: ModeEntretien = changes.mode ?? existing.mode;
  const modeChange = changes.mode !== undefined && changes.mode !== existing.mode;

  // Resulting lien/adresse after merge, honoring an explicit mode switch by
  // clearing the now-irrelevant field instead of carrying over the old one.
  const lienResultant = modeChange
    ? modeResultant === "VISIO"
      ? (changes.lien ?? null)
      : null
    : changes.lien !== undefined
      ? changes.lien
      : existing.lien;

  const adresseResultant = modeChange
    ? modeResultant === "PRESENTIEL"
      ? (changes.adresse ?? null)
      : null
    : changes.adresse !== undefined
      ? changes.adresse
      : existing.adresse;

  validerCoherenceModeLieu(modeResultant, lienResultant, adresseResultant);

  return prisma.entretien.update({
    where: { id, candidature: { utilisateurId } },
    data: {
      ...(changes.dateHeure !== undefined && { dateHeure: toDate(changes.dateHeure) }),
      mode: modeResultant,
      lien:
        modeResultant === "VISIO"
          ? typeof lienResultant === "string"
            ? lienResultant.trim()
            : lienResultant
          : null,
      adresse:
        modeResultant === "PRESENTIEL"
          ? typeof adresseResultant === "string"
            ? adresseResultant.trim()
            : adresseResultant
          : null,
    },
  });
}

/**
 * Deletes an entretien (FR-009). Must NOT call changerStatut or otherwise
 * touch the candidature's status in any way — per spec.md Assumptions,
 * deletion never automatically reverts the candidature's status.
 */
export async function supprimerEntretien(utilisateurId: string, id: number) {
  const existing = await prisma.entretien.findFirst({
    where: { id, candidature: { utilisateurId } },
  });
  if (!existing) {
    throw new NotFoundError(`Entretien ${id} introuvable.`);
  }

  await prisma.entretien.delete({ where: { id, candidature: { utilisateurId } } });
}

// ---------------------------------------------------------------------------
// Serialization to the shapes documented in contracts/entretiens-api.yaml
// ---------------------------------------------------------------------------

interface EntretienRecord {
  id: number;
  candidatureId: number;
  dateHeure: Date;
  mode: ModeEntretien;
  lien: string | null;
  adresse: string | null;
}

export function serializeEntretien(entretien: EntretienRecord) {
  return {
    id: entretien.id,
    candidatureId: entretien.candidatureId,
    dateHeure: entretien.dateHeure.toISOString(),
    mode: entretien.mode,
    lien: entretien.lien,
    adresse: entretien.adresse,
  };
}

export function serializeEntretienAvecCandidature(
  entretien: EntretienRecord & { candidature: { entreprise: string; poste: string } }
) {
  return {
    ...serializeEntretien(entretien),
    candidature: {
      entreprise: entretien.candidature.entreprise,
      poste: entretien.candidature.poste,
    },
  };
}
