---
work_package_id: WP01
title: "Modèle de données et service métier d'archivage"
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-006
- NFR-002
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
phase: Phase 1 - Foundations
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "15139"
history:
- at: '2026-07-28T11:09:36Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: prisma/
create_intent:
- prisma/schema.prisma
- tests/unit/candidature-service.test.ts
execution_mode: code_change
owned_files:
- prisma/schema.prisma
- prisma/migrations/**
- src/lib/candidature-service.ts
- tests/unit/candidature-service.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Modèle de données et service métier d'archivage

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load node-norris
```

This applies the profile's identity, governance scope, and boundaries for
this work package before you touch any file.

## Branch Strategy

- **Planning/base branch at prompt creation**: `feat/jobtrack-candidatures`
- **Final merge target for completed work**: `feat/jobtrack-candidatures`
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch. Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

This work package lays the foundation for the "Archivage des candidatures"
mission: a new `archivee` boolean field on the existing `Candidature` model
(mission `candidatures-01KY7EF3`, merged), plus the service-layer functions
that toggle it and the list-filtering capability that WP02 (API) and WP03
(UI) both depend on.

Success means:
- `npx prisma migrate dev` runs cleanly and adds the `archivee` column with
  a `false` default — no existing candidature is affected.
- `archiverCandidature(id)` / `desarchiverCandidature(id)` toggle **only**
  the `archivee` field — `statutActif`, `historique`, and `entretiens` are
  never touched.
- Archiving works regardless of the candidature's current `statutActif`
  (no status-based restriction).
- `listerCandidatures` accepts an optional `archivee` filter without
  changing its existing default behavior for callers that don't pass one.

## Context & Constraints

Read before writing any code:
- `kitty-specs/archivage-candidatures-01KYM5C6/plan.md` (Technical Context, IC-01)
- `kitty-specs/archivage-candidatures-01KYM5C6/data-model.md` (authoritative
  field definition and service function signatures)
- `kitty-specs/archivage-candidatures-01KYM5C6/research.md` (why `archivee`
  is a boolean independent of `Statut`, not a new enum value)
- `src/lib/candidature-service.ts` (existing file you are extending — read
  it fully before adding anything, to match its existing conventions:
  typed errors `ValidationError`/`NotFoundError`, the `parseCandidatureId`
  helper, the transaction pattern used by `changerStatut`)

**Do not modify** `changerStatut`, `mettreAJourCandidature`, or any other
existing exported function beyond what's needed to add the new ones — this
mission is additive.

**Critical invariant (C-002 of spec.md)**: `archivee` is completely
independent of `statutActif`. Archiving a candidature at
`CANDIDATURE_ENVOYEE`, `ENTRETIEN_PLANIFIE`, or any other status must
succeed — do not add any status-based validation to
`archiverCandidature`/`desarchiverCandidature`.

## Subtasks & Detailed Guidance

### Subtask T001 – Schéma Prisma : champ `archivee`

- **Purpose**: Add the new field to the existing `Candidature` model.
- **Steps**:
  1. In `prisma/schema.prisma`, add to the existing `model Candidature`
     block (do not reorder or touch other fields):
     ```prisma
     model Candidature {
       id              Int                @id @default(autoincrement())
       entreprise      String
       poste           String
       dateCandidature DateTime?
       lienOffre       String?
       salaireVise     String?
       notes           String?
       statutActif     Statut             @default(CANDIDATURE_ENVOYEE)
       archivee        Boolean            @default(false)
       creeLe          DateTime           @default(now())
       historique      StatutHistorique[]
       entretiens      Entretien[]
     }
     ```
  2. Field name and position: add `archivee` right after `statutActif` for
     readability (order in the schema file has no functional effect, but
     keep it grouped with the other candidature-state fields).
- **Files**: `prisma/schema.prisma`
- **Validation**: schema is syntactically valid (`npx prisma validate`
  passes).

### Subtask T002 – Migration Prisma additive

- **Purpose**: Generate and apply the migration for the new column.
- **Steps**:
  1. Run `npx prisma migrate dev --name add_archivee` (against your local
     dev database — this creates `prisma/migrations/<timestamp>_add_archivee/migration.sql`).
  2. Confirm the generated SQL only `ALTER TABLE`s to add the column with
     `DEFAULT false` — no data migration needed since every existing row
     gets the default.
  3. Do **not** hand-edit the generated migration SQL unless it's
     incorrect — let Prisma generate it from the schema diff.
- **Files**: `prisma/migrations/<timestamp>_add_archivee/migration.sql` (new)
- **Validation**: `npx prisma migrate status` reports no pending
  migrations; an existing candidature (created before this migration) reads
  back with `archivee: false` after the migration runs.

### Subtask T003 – `archiverCandidature` / `desarchiverCandidature`

- **Purpose**: The two symmetric functions that toggle `archivee`.
- **Steps**:
  1. In `src/lib/candidature-service.ts`, add:
     ```ts
     /**
      * Archives a candidature (FR-001, FR-002) — sets archivee: true.
      * Works regardless of statutActif; never touches statutActif,
      * historique, or entretiens (C-002, NFR-002).
      */
     export async function archiverCandidature(id: number) {
       const existing = await prisma.candidature.findUnique({ where: { id } });
       if (!existing) {
         throw new NotFoundError(`Candidature ${id} introuvable.`);
       }
       return prisma.candidature.update({
         where: { id },
         data: { archivee: true },
       });
     }

     /**
      * Reverses archiverCandidature (FR-006). Symmetric operation.
      */
     export async function desarchiverCandidature(id: number) {
       const existing = await prisma.candidature.findUnique({ where: { id } });
       if (!existing) {
         throw new NotFoundError(`Candidature ${id} introuvable.`);
       }
       return prisma.candidature.update({
         where: { id },
         data: { archivee: false },
       });
     }
     ```
  2. Both functions must use the existing `NotFoundError` class (already
     imported at the top of the file) — do not create a new error type.
  3. Neither function should accept a `statutActif` parameter or validate
     against it — this is a deliberate simplification per the mission's
     scope.
- **Files**: `src/lib/candidature-service.ts`
- **Validation**: calling `archiverCandidature` on a candidature at any of
  the 7 `Statut` values succeeds; calling it twice in a row is idempotent
  (still `archivee: true`); `desarchiverCandidature` on a non-archived
  candidature is also idempotent (no error).

### Subtask T004 – Filtre `archivee` sur `listerCandidatures`

- **Purpose**: Let callers (the API route in WP02) filter the list by
  archive state without duplicating the query logic.
- **Steps**:
  1. Extend the existing `listerCandidatures` signature:
     ```ts
     export interface ListerCandidaturesOptions {
       archivee?: boolean;
     }

     export async function listerCandidatures(options?: ListerCandidaturesOptions) {
       return prisma.candidature.findMany({
         where: options?.archivee !== undefined ? { archivee: options.archivee } : undefined,
         orderBy: { creeLe: "desc" },
         include: {
           historique: { orderBy: [{ changeLe: "asc" }, { id: "asc" }] },
         },
       });
     }
     ```
  2. **Backward compatibility**: calling `listerCandidatures()` with no
     arguments (or `{}`) must behave exactly as before this change — return
     ALL candidatures (archived and active), not just active ones. The
     default-to-active-only behavior belongs to the API route layer (WP02),
     not this service function — do not bake a default of `false` into this
     function itself.
  3. Do not change the `orderBy` or `include` clauses — only add the
     optional `where` filter.
  4. **Serialization** (needed by WP02's API responses and WP03's UI):
     add `archivee` to both `serializeCandidature` and
     `serializeCandidatureDetail` (the latter spreads the former, so
     adding it once to `serializeCandidature`'s returned object and to the
     `CandidatureRecord` interface covers both):
     ```ts
     // In the CandidatureRecord interface, add:
     archivee: boolean;

     // In serializeCandidature's returned object, add:
     archivee: candidature.archivee,
     ```
- **Files**: `src/lib/candidature-service.ts`
- **Validation**: `listerCandidatures()` returns both archived and active
  candidatures (unchanged behavior); `listerCandidatures({ archivee: true })`
  returns only archived ones; `listerCandidatures({ archivee: false })`
  returns only active ones; `serializeCandidature`/
  `serializeCandidatureDetail` include `archivee` in their output.

### Subtask T005 – [P] Tests unitaires

- **Purpose**: Verify every rule directly against Prisma data — same
  throwaway-database convention as the existing
  `tests/unit/candidature-service.test.ts`.
- **Steps**:
  1. Extend `tests/unit/candidature-service.test.ts` (read it first for the
     existing throwaway-db scaffolding pattern — dedicated test db file,
     `prisma db push --skip-generate` in `beforeAll`, cleanup in `afterAll`).
  2. Cover, at minimum:
     - `archiverCandidature`/`desarchiverCandidature` on a candidature at
       each of a few representative statuses (e.g., `CANDIDATURE_ENVOYEE`,
       `ENTRETIEN_PLANIFIE`, `REFUSE`) — assert success in all cases, and
       assert `statutActif` is unchanged after archiving.
     - Archiving does not add a `StatutHistorique` entry (query the
       `historique` relation before/after and assert the array is
       unchanged in length and content).
     - `archiverCandidature` on a nonexistent id throws `NotFoundError`.
     - `listerCandidatures()` with no options returns both archived and
       active candidatures.
     - `listerCandidatures({ archivee: true })` and
       `listerCandidatures({ archivee: false })` return the correct subsets.
     - Idempotency: archiving an already-archived candidature succeeds
       without error.
  3. Import functions directly from `@/lib/candidature-service` — no HTTP,
     no `fetch`.
- **Files**: `tests/unit/candidature-service.test.ts` (extended)
- **Validation**: `npx vitest run tests/unit/candidature-service.test.ts`
  passes; `npx tsc --noEmit` reports no new errors.

## Definition of Done

- [ ] `prisma/schema.prisma` has the new `archivee Boolean @default(false)`
      field on `Candidature`, no other model changed.
- [ ] Migration created and applies cleanly against an existing database
      with pre-existing candidatures.
- [ ] `archiverCandidature`/`desarchiverCandidature` never touch
      `statutActif`, `historique`, or `entretiens` — verified by a test.
- [ ] Archiving succeeds regardless of `statutActif` — verified across
      multiple statuses in tests.
- [ ] `listerCandidatures()` with no arguments is behaviorally unchanged
      (returns all candidatures, archived and active).
- [ ] `serializeCandidature`/`serializeCandidatureDetail` include `archivee`
      in their output (needed by WP02's routes and WP03's UI).
- [ ] `npx vitest run`, `npx tsc --noEmit` pass with no new failures.
- [ ] No changes outside `owned_files` (a small, justified deviation is
      acceptable if recorded with a one-line rationale).

## Risks & Reviewer Guidance

- **Risk**: Adding a status-based restriction to `archiverCandidature`
  (e.g., only allowing `REFUSE`/`SANS_REPONSE`) — this would directly
  contradict FR-002 and C-002. Reviewer should confirm no status check
  exists in either function.
- **Risk**: `listerCandidatures()` silently changing its default behavior
  (e.g., defaulting to `archivee: false` inside the service function
  itself) — this belongs to the API route (WP02), not here. Reviewer
  should confirm calling the function with no arguments still returns
  everything.
- **Risk**: The migration accidentally including a data backfill or
  altering an existing column — reviewer should read the generated SQL
  and confirm it's a single additive `ALTER TABLE ADD COLUMN` with a
  default.
- **Reviewer should also verify**: archiving does not create a
  `StatutHistorique` row — this is a common mistake when copy-adapting
  from `changerStatut`'s transactional pattern.

## Activity Log

- 2026-07-28T11:34:10Z – claude:sonnet:node-norris:implementer – shell_pid=12068 – Assigned agent via action command
- 2026-07-28T11:38:26Z – claude:sonnet:node-norris:implementer – shell_pid=12068 – Ready for review
- 2026-07-28T11:38:58Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=13217 – Started review via action command
- 2026-07-28T11:43:39Z – user – shell_pid=13217 – Moved to planned
- 2026-07-28T11:44:38Z – claude:sonnet:node-norris:implementer – shell_pid=14200 – Started implementation via action command
- 2026-07-28T11:46:45Z – claude:sonnet:node-norris:implementer – shell_pid=14200 – Addressed cycle 1 feedback: added serialization test for archivee
- 2026-07-28T11:48:55Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=15139 – Started review via action command
- 2026-07-28T11:56:16Z – user – shell_pid=15139 – Review passed (cycle 2): cycle-1 serialization test gap closed, all criteria met
