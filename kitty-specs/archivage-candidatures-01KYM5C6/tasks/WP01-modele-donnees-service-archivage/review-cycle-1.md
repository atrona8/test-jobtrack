---
cycle_number: 1
wp_id: WP01
mission_slug: archivage-candidatures-01KYM5C6
reviewer_agent: "claude:sonnet:reviewer-renata:reviewer"
verdict: rejected
reviewed_at: "2026-07-28T11:47:00Z"
affected_files: []
---

**Review verdict**: Changes requested — one gap, otherwise strong implementation.

**What was verified and passes:**
- Scope: only `prisma/schema.prisma`, `prisma/migrations/20260728113619_add_archivee/migration.sql`,
  `src/lib/candidature-service.ts`, `tests/unit/candidature-service.test.ts` touched. No other file
  in the diff.
- FR-002 / C-002: neither `archiverCandidature` nor `desarchiverCandidature` contains any
  `statutActif`-based check. Confirmed by direct code read of both functions
  (`src/lib/candidature-service.ts`), and tests exercise 3 distinct statuses
  (`CANDIDATURE_ENVOYEE`, `ENTRETIEN_PLANIFIE`, `REFUSE` via `it.each`), plus `OFFRE_RECUE` in the
  desarchive test.
- NFR-002: neither function sets `data:` fields other than `archivee`; no `StatutHistorique`
  create call anywhere in either function; `entretiens` is never referenced. Test
  `"does not add a StatutHistorique entry when archiving or unarchiving"` confirms historique
  length/content unchanged via a real before/after DB read.
- Migration: pure additive SQLite redefine-table pattern. All 8 pre-existing columns are copied
  in the `INSERT INTO new_Candidature (...) SELECT ...`, defaults preserved, no dropped/altered
  column semantics, no data-loss step.
- `listerCandidatures()` with no arguments: confirmed unchanged — `where` stays `undefined` when
  `options?.archivee` is `undefined`, and a dedicated test confirms both an archived and an active
  candidature are returned.
- Idempotency: both directions tested explicitly (archiving an already-archived candidature,
  desarchiving a never-archived one).
- Independent tool runs: `npx prisma validate` clean, `npx prisma migrate status` clean,
  `npx vitest run tests/unit/candidature-service.test.ts` → 19/19 pass, `npx vitest run` (full
  suite) → 72/72 pass, `npx tsc --noEmit` → no output/no errors.
- Anti-pattern checklist: dead code (N/A — WP01 is the declared foundation WP; WP02/WP03 are the
  intended production callers and haven't landed yet, per the mission's own dependency graph, not
  an oversight), synthetic-fixture test (PASS — tests hit the real Prisma-backed functions against
  a throwaway DB), silent empty return (PASS — none found), frozen surface (PASS —
  `changerStatut`/`mettreAJourCandidature` untouched), locked decision C-002 (PASS), shared-file
  ownership (N/A — no overlap with WP02/WP03 `owned_files`), production fragility (PASS — the only
  `raise`s are pre-existing-pattern `NotFoundError`s on a missing id, consistent with
  `obtenirCandidatureDetail`).

**Issue 1 (blocking)**: `archivee` is added to `serializeCandidature`'s returned object and to the
`CandidatureRecord` interface (`src/lib/candidature-service.ts` lines ~291, ~312) exactly as
specified, and I confirmed by reading the code that it's correct. However, **no test in
`tests/unit/candidature-service.test.ts` (or anywhere in `tests/`) actually calls
`serializeCandidature` or `serializeCandidatureDetail`** and asserts `archivee` is present in the
output. The existing tests that touch `archivee` all read it off the raw Prisma record (via
`archiverCandidature`'s/`desarchiverCandidature`'s return value, or via `obtenirCandidatureDetail`,
which returns the raw Prisma record — it does not call `serializeCandidatureDetail` internally).
So the serialization contract that WP02's routes and WP03's UI will depend on is currently
guarded only by the TS interface, not by a runtime assertion — if a future edit dropped the
`archivee: candidature.archivee,` line from `serializeCandidature`'s return object, no test would
catch it (TS wouldn't either, since the function has no explicit return-type annotation).

**Fix**: add a small test to the `listerCandidatures` or a new `describe("serializeCandidature")`
block, e.g.:
```ts
import { serializeCandidature } from "../../src/lib/candidature-service";
// ...
it("includes archivee in its serialized output", async () => {
  const candidature = await creerCandidature({ entreprise: "Omicron LLC", poste: "SRE" });
  await archiverCandidature(candidature.id);
  const detail = await obtenirCandidatureDetail(candidature.id);
  expect(serializeCandidature(detail).archivee).toBe(true);
});
```
(Adjust to whatever `serializeCandidature`'s parameter type actually accepts given
`obtenirCandidatureDetail`'s return shape — it should type-check without casts since
`CandidatureRecord` is a subset of the detail record.)

This is a small, contained addition — no other part of the WP needs to change.
