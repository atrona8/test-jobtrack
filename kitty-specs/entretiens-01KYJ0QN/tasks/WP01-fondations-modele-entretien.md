---
work_package_id: WP01
title: 'Fondations : modèle de données Entretien'
dependencies: []
requirement_refs:
- FR-003
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
phase: Phase 1 - Foundations
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "13874"
history:
- at: '2026-07-27T15:01:58Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: prisma/
create_intent:
- prisma/schema.prisma
- tests/unit/entretien-foundation.test.ts
execution_mode: code_change
owned_files:
- prisma/schema.prisma
- prisma/migrations/**
- tests/unit/entretien-foundation.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Fondations : modèle de données Entretien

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

This work package lays the data-model foundation for the "Entretiens à
venir" mission: a new `Entretien` table and `ModeEntretien` enum, related to
the existing `Candidature` model from mission `candidatures-01KY7EF3`. Every
later work package (WP02, WP03) depends on the files created here.

Success means:
- `npx prisma migrate dev` runs cleanly and creates the `Entretien` table.
- An `Entretien` created directly via Prisma Client, linked to an existing
  `Candidature`, is retrievable via `candidature.entretiens`.
- The schema matches `data-model.md` exactly (field names, enum values,
  optionality).

## Context & Constraints

- Read `kitty-specs/entretiens-01KYJ0QN/plan.md` (Technical Context, IC-01)
  and `kitty-specs/entretiens-01KYJ0QN/data-model.md` before writing any
  code — the schema below must match `data-model.md` exactly.
- This mission extends the existing `candidatures-01KY7EF3` schema — **do
  not** modify the existing `Candidature`, `StatutHistorique`, or `Statut`
  definitions beyond adding the new `entretiens Entretien[]` relation field
  on `Candidature`.
- Stack decided during planning (do not deviate): Prisma ORM, SQLite file
  storage (`data/jobtrack.db`), same as the rest of the project.
- The XOR constraint between `lien`/`adresse` per `mode` (FR-002) is
  **explicitly out of scope for this WP** — it is validated at the service
  layer in WP02 (see `research.md`), not at the schema/migration level. Do
  not add a CHECK constraint or database-level validation for it here.

## Subtasks & Detailed Guidance

### Subtask T001 – Schéma Prisma : `model Entretien` + `enum ModeEntretien`

- **Purpose**: Encode the data model from `data-model.md` as the Prisma
  schema that both the service layer (WP02) and the UI (WP03) rely on.
- **Steps**:
  1. In `prisma/schema.prisma`, add:
     ```prisma
     enum ModeEntretien {
       VISIO
       PRESENTIEL
     }

     model Entretien {
       id            Int            @id @default(autoincrement())
       candidatureId Int
       candidature   Candidature    @relation(fields: [candidatureId], references: [id])
       dateHeure     DateTime
       mode          ModeEntretien
       lien          String?
       adresse       String?
       creeLe        DateTime       @default(now())
     }
     ```
  2. Add the inverse relation field on the existing `Candidature` model:
     `entretiens Entretien[]` (do not touch any other existing field on
     `Candidature`).
  3. Do **not** add any field not listed in `data-model.md` — no
     over-engineering beyond what FR-001 through FR-009 require.
- **Files**: `prisma/schema.prisma`
- **Parallel?**: No — T002 depends on this schema existing.
- **Notes**: `lien` and `adresse` are both plain optional `String?` columns
  at the schema level — the "exactly one of the two depending on mode"
  invariant (FR-002) is a service-layer concern (WP02), not expressible as a
  Prisma column constraint. Do not attempt to encode it here.

### Subtask T002 – Migration Prisma

- **Purpose**: Materialize the schema into an actual migration so the
  `Entretien` table exists in the SQLite database.
- **Steps**:
  1. Generate a new Prisma migration matching the T001 schema change
     (equivalent of `npx prisma migrate dev --name add_entretien`).
  2. Confirm `prisma/migrations/` contains the new migration alongside the
     existing `candidatures-01KY7EF3` migration(s) — do not modify or
     squash the prior migration.
  3. Confirm `npx prisma migrate dev` (or `prisma migrate deploy` against a
     fresh throwaway DB) applies cleanly from the current migration history.
- **Files**: `prisma/migrations/**`
- **Parallel?**: No — depends on T001 (schema must exist to generate a
  migration).
- **Notes**: Do not commit `data/jobtrack.db` itself — only the migration
  files, consistent with `.gitignore` already in place from
  `candidatures-01KY7EF3`.

### Subtask T003 – Test unitaire fondation

- **Purpose**: Prove, at the foundation level, that an `Entretien` can be
  created and correctly related to a `Candidature`, before any business
  logic (WP02) is written on top.
- **Steps**:
  1. Create `tests/unit/entretien-foundation.test.ts` using Vitest, follow
     the same throwaway-SQLite-per-test-run pattern as
     `tests/unit/foundation.test.ts` from `candidatures-01KY7EF3`.
  2. Write a test that creates a `Candidature` (minimal fields) then an
     `Entretien` linked to it directly via Prisma Client (mode `VISIO` with
     a `lien`, for example), and asserts the `Entretien` is retrievable via
     `candidature.entretiens` (using `include: { entretiens: true }`) with
     the correct `mode`/`dateHeure`/`lien` values.
  3. Use a throwaway/test SQLite database (separate file), never
     `data/jobtrack.db`.
- **Files**: `tests/unit/entretien-foundation.test.ts`
- **Parallel?**: No — depends on T002 (migration must exist).
- **Notes**: Keep this test minimal — deeper business-logic testing
  (validation, status side-effect, filtering) belongs to WP02, not here.

## Test Strategy

- Vitest for `tests/unit/entretien-foundation.test.ts` (see T003).
- No integration or UI tests belong in this work package — those are WP02
  and WP03's responsibility respectively.
- Command to run: `npx vitest run tests/unit/entretien-foundation.test.ts`

## Risks & Mitigations

- **Risk**: Schema field names diverging from `data-model.md`, causing WP02
  to build against a mismatched contract.
  **Mitigation**: Cross-check every field name against `data-model.md`
  before finishing this WP; do not rename anything without updating
  `data-model.md` too.
- **Risk**: Accidentally modifying the existing `Candidature`/
  `StatutHistorique` models beyond adding the new relation field, breaking
  `candidatures-01KY7EF3`'s own tests.
  **Mitigation**: Run the full existing test suite (`npx vitest run`), not
  just the new test file, before marking this WP ready for review.

## Review Guidance

- Confirm `prisma/schema.prisma` matches `data-model.md` field-for-field.
- Confirm the migration applies cleanly from scratch and alongside the
  existing `candidatures-01KY7EF3` migration.
- Confirm the full existing test suite (`candidatures-01KY7EF3`'s tests)
  still passes unmodified — this WP must be purely additive.
- Confirm no XOR/validation logic for mode/lien/adresse was added at the
  schema level (that belongs to WP02).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-27T15:01:58Z – system – Prompt created.
- 2026-07-27T15:23:55Z – claude:sonnet:node-norris:implementer – shell_pid=13070 – Assigned agent via action command
- 2026-07-27T15:26:29Z – claude:sonnet:node-norris:implementer – shell_pid=13070 – Ready for review
- 2026-07-27T15:27:04Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=13874 – Started review via action command
- 2026-07-27T15:29:42Z – user – shell_pid=13874 – Review passed: schema matches data-model.md field-for-field (Entretien model + ModeEntretien enum), only additive entretiens[] relation added to Candidature (no other field touched), no XOR validation at schema level, migration 20260727152459_add_entretien applies cleanly alongside prior 20260723164036_init (verified via migrate deploy on fresh DB), full vitest suite passes (6 files / 26 tests incl. new entretien-foundation test which does a real Prisma create+include round-trip, not a synthetic fixture), tsc --noEmit clean, scope limited to the 3 owned files.
