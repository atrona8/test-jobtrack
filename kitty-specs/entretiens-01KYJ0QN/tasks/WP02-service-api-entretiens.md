---
work_package_id: WP02
title: Service métier et API entretiens
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-009
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
- T007
- T008
- T009
phase: Phase 2 - Business logic and API
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "15609"
history:
- at: '2026-07-27T15:01:58Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/lib/entretien-service.ts
create_intent:
- src/lib/entretien-service.ts
- src/app/api/entretiens/route.ts
- src/app/api/entretiens/[[]id[]]/route.ts
- tests/unit/entretien-service.test.ts
- tests/integration/entretiens-api.test.ts
execution_mode: code_change
owned_files:
- src/lib/entretien-service.ts
- src/app/api/entretiens/route.ts
- src/app/api/entretiens/[[]id[]]/route.ts
- tests/unit/entretien-service.test.ts
- tests/integration/entretiens-api.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP02 – Service métier et API entretiens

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

This work package implements the entire business logic and API surface for
entretiens: creation (with the automatic status side-effect), listing
(upcoming, transverse; and per-candidature, including past), modification,
and deletion — exposed via the REST contract in
`contracts/entretiens-api.yaml`.

Success means:
- Creating an entretien validates the mode/lien/adresse XOR rule (FR-002)
  and, on success, automatically transitions the associated candidature's
  status to `ENTRETIEN_PLANIFIE` by calling the **existing**
  `changerStatut` from `src/lib/candidature-service.ts` — no duplicated
  status/history logic (FR-004).
- The "upcoming" list only returns entretiens with `dateHeure` in the future,
  sorted ascending (FR-005, FR-006, FR-008).
- A per-candidature list returns all entretiens (past and future) for that
  candidature (FR-007).
- Modifying or deleting an entretien works, and deletion never touches the
  candidature's status (see spec.md Assumptions).

## Context & Constraints

- Read `kitty-specs/entretiens-01KYJ0QN/spec.md` (Requirements, Edge Cases),
  `plan.md` (IC-02), `data-model.md`, `contracts/entretiens-api.yaml`, and
  `research.md` (why `changerStatut` is reused, why the XOR check lives here
  and not in the schema) before writing any code.
- **Hard dependency on WP01**: the `Entretien` model and `ModeEntretien` enum
  must already exist in `prisma/schema.prisma` in your workspace. If they do
  not, stop and confirm WP01 has actually landed before proceeding.
- **Reuse, do not duplicate**: import and call `changerStatut` from
  `src/lib/candidature-service.ts` (already implemented, tested, and
  transactional in `candidatures-01KY7EF3`) for the FR-004 side-effect. Do
  not write a new function that updates `statutActif`/`StatutHistorique`
  directly.
- Follow the existing project conventions: Next.js Route Handlers
  (`src/app/api/candidatures/**` as the pattern to mirror), Prisma Client
  from `src/lib/db.ts`.
- No new dependency, no notification/reminder logic (C-001), no external
  calendar integration (C-002).

## Subtasks & Detailed Guidance

### Subtask T004 – `creerEntretien` (FR-001 à FR-004)

- **Purpose**: The single entry point for adding an entretien, including its
  validation and status side-effect.
- **Steps**:
  1. In `src/lib/entretien-service.ts`, implement
     `creerEntretien(input: { candidatureId: number; dateHeure: Date; mode: "VISIO" | "PRESENTIEL"; lien?: string; adresse?: string })`.
  2. Validate the FR-002 XOR rule before any write:
     - `mode === "VISIO"` → `lien` must be a non-empty string, `adresse`
       must be absent/undefined.
     - `mode === "PRESENTIEL"` → `adresse` must be a non-empty string,
       `lien` must be absent/undefined.
     - Any violation throws/returns a validation error (caller — T007 —
       turns this into a 400 response).
  3. Insert the `Entretien` row via Prisma.
  4. Call `changerStatut(candidatureId, "ENTRETIEN_PLANIFIE")` from
     `src/lib/candidature-service.ts` **unconditionally** — per
     spec.md Assumptions, this applies regardless of the candidature's
     current status, including terminal statuses (mirrors the free-status-
     correction philosophy already established in `candidatures-01KY7EF3`).
  5. Return the created `Entretien`.
- **Files**: `src/lib/entretien-service.ts`
- **Parallel?**: No — foundational function other subtasks build on.
- **Notes**: Do **not** wrap steps 3-4 in your own new transaction that
  bypasses `changerStatut`'s own transactional guarantee — call it as-is and
  let it manage its own atomicity for the status+history write; your insert
  of the `Entretien` row itself does not need to be in the same DB
  transaction as the status change (they are two independent writes:
  "an entretien exists" and "the candidature's status reflects it").

### Subtask T005 – `listerEntretiensAVenir` + `listerEntretiensPourCandidature` (FR-005 à FR-008)

- **Purpose**: The two read paths this mission needs — the transverse
  "upcoming" view and the per-candidature history view.
- **Steps**:
  1. `listerEntretiensAVenir(): Promise<EntretienAvecCandidature[]>` —
     query `Entretien` where `dateHeure > new Date()`, `orderBy: { dateHeure: "asc" }`,
     including the related `candidature`'s `entreprise`/`poste` fields
     (FR-005, FR-006, FR-008).
  2. `listerEntretiensPourCandidature(candidatureId: number): Promise<Entretien[]>` —
     query all `Entretien` rows (no date filter) for that candidature,
     `orderBy: { dateHeure: "asc" }` (FR-007).
- **Files**: `src/lib/entretien-service.ts`
- **Parallel?**: No — depends on T004 existing in the same file (shared
  module), but no functional dependency on T004's logic itself.
- **Notes**: The "upcoming" filter must use a real-time comparison
  (`dateHeure > now`) computed at query time — no persisted "is upcoming"
  flag (consistent with the derived-value approach from
  `relances-candidatures-01KYHV1Q`).

### Subtask T006 – `modifierEntretien` + `supprimerEntretien` (FR-009)

- **Purpose**: Allow correcting mistakes (wrong time, cancelled interview)
  without side effects on the candidature's status.
- **Steps**:
  1. `modifierEntretien(id: number, changes: Partial<{ dateHeure: Date; mode: "VISIO" | "PRESENTIEL"; lien?: string; adresse?: string }>)` —
     re-validate the FR-002 XOR rule against the **resulting** merged state
     (not just the fields being changed) before writing. **Critically**: if
     `changes.mode` differs from the entretien's current `mode` (a mode
     switch), the write must **explicitly set the now-irrelevant field to
     `null`** (`lien: null` when switching to `PRESENTIEL`, `adresse: null`
     when switching to `VISIO`) — do not just merge in the new field and
     leave the old one untouched. A `prisma.entretien.update({ data: changes })`
     that only receives the new field (e.g. `{ mode: "PRESENTIEL", adresse: "..." }`)
     without an explicit `lien: null` would otherwise leave the stale `lien`
     value persisted alongside the new `adresse`, silently violating the
     entity's own XOR invariant in the database even though the incoming
     request looked valid (see `analysis-report.md` finding I1).
  2. `supprimerEntretien(id: number)` — deletes the `Entretien` row.
     **Must not** call `changerStatut` or otherwise touch the candidature's
     status (per spec.md Assumptions: "la suppression d'un entretien ne
     modifie jamais automatiquement le statut de la candidature").
- **Files**: `src/lib/entretien-service.ts`
- **Parallel?**: No — same file as T004/T005.
- **Notes**: This is the one place a reviewer should specifically check for
  an accidental `changerStatut` call creeping in — it must be absent.

### Subtask T007 – Routes API

- **Purpose**: Expose the service functions per `contracts/entretiens-api.yaml`.
- **Steps**:
  1. `src/app/api/entretiens/route.ts`:
     - `GET` — optional `candidatureId` query param: if present, call
       `listerEntretiensPourCandidature`; otherwise call
       `listerEntretiensAVenir`.
     - `POST` — call `creerEntretien`; return 201 on success, 400 with a
       clear message on validation failure (missing/invalid
       `candidatureId`, `dateHeure`, or the mode/lien/adresse XOR
       violation).
  2. `src/app/api/entretiens/[id]/route.ts`:
     - `PATCH` — call `modifierEntretien`; 200 on success, 400 on
       validation failure, 404 if the entretien doesn't exist.
     - `DELETE` — call `supprimerEntretien`; 204 on success, 404 if not
       found.
  3. Follow the exact response shapes documented in
     `contracts/entretiens-api.yaml` (`Entretien`,
     `EntretienAvecCandidature` schemas).
- **Files**: `src/app/api/entretiens/route.ts`, `src/app/api/entretiens/[id]/route.ts`
- **Parallel?**: No — depends on T004-T006 existing.
- **Notes**: Mirror the existing error-handling conventions from
  `src/app/api/candidatures/route.ts` (same project, same style) rather
  than inventing a new error response shape.

### Subtask T008 [P] – Tests unitaires du service

- **Purpose**: Lock in the FR-002 XOR validation, the sorting/filtering
  logic, and the "delete never touches status" invariant.
- **Steps**:
  1. Create `tests/unit/entretien-service.test.ts` using Vitest, same
     throwaway-SQLite pattern as the rest of the project.
  2. Cover at minimum:
     - `creerEntretien` with `mode: VISIO` + `lien` → succeeds, candidature
       status becomes `ENTRETIEN_PLANIFIE`.
     - `creerEntretien` with `mode: VISIO` and no `lien` → rejected.
     - `creerEntretien` with `mode: PRESENTIEL` and no `adresse` → rejected.
     - `creerEntretien` on a candidature already at a terminal status (e.g.
       `REFUSE`) → still transitions to `ENTRETIEN_PLANIFIE` (per
       Assumptions).
     - `listerEntretiensAVenir` excludes a past-dated entretien and includes
       a future one, sorted ascending across multiple candidatures.
     - `listerEntretiensPourCandidature` includes both a past and a future
       entretien for the same candidature.
     - `supprimerEntretien` removes the row and leaves the candidature's
       `statutActif` unchanged.
     - `modifierEntretien` switching an entretien from `mode: VISIO`
       (with a `lien`) to `mode: PRESENTIEL` (with an `adresse`) results in
       the stored row having `adresse` set and **`lien` explicitly `null`**
       (not still holding the old value) — this is the regression test for
       the I1 finding in `analysis-report.md`.
- **Files**: `tests/unit/entretien-service.test.ts` (new, ~130-170 lines)
- **Parallel?**: Yes relative to T007 (routes) — both consume the same
  service functions from T004-T006, which must exist first.
- **Notes**: Do not test the HTTP layer here — that's T009's job.

### Subtask T009 [P] – Tests d'intégration API

- **Purpose**: Prove the routes match the contract end-to-end, including
  the FR-004 side-effect observed through the real HTTP-shaped request/
  response cycle (not just the service function directly).
- **Steps**:
  1. Create `tests/integration/entretiens-api.test.ts`, following the
     black-box pattern from `tests/integration/candidatures-api.test.ts`
     (drives the actual route handlers, no direct service import, per that
     file's own `DIRECTIVE_036` convention).
  2. Cover: `POST /api/entretiens` success (201) + validation failures
     (400); `GET /api/entretiens` returns only upcoming, sorted; `GET
     /api/entretiens?candidatureId=X` returns all for that candidature;
     `PATCH`/`DELETE /api/entretiens/:id` (200/204, 404 for unknown id);
     and specifically: after a successful `POST`, `GET
     /api/candidatures/:id` (existing route) shows `statutActif ===
     "ENTRETIEN_PLANIFIE"`.
- **Files**: `tests/integration/entretiens-api.test.ts` (new, ~150-200 lines)
- **Parallel?**: Yes relative to T008 — different files, both need T004-T007
  done first.
- **Notes**: Reuse a throwaway SQLite DB exactly as
  `candidatures-api.test.ts` does — never touch `data/jobtrack.db`.

## Test Strategy

- Vitest for `tests/unit/entretien-service.test.ts` and
  `tests/integration/entretiens-api.test.ts`.
- Command to run: `npx vitest run tests/unit/entretien-service.test.ts tests/integration/entretiens-api.test.ts`
- Full regression before marking done: `npx vitest run && npx tsc --noEmit`

## Risks & Mitigations

- **Risk**: Duplicating `changerStatut`'s logic instead of calling it.
  **Mitigation**: Review Guidance explicitly checks the import.
- **Risk**: `supprimerEntretien` accidentally reverting or touching the
  candidature's status.
  **Mitigation**: Dedicated test case (T008) and explicit Review Guidance
  check.
- **Risk**: XOR validation only checked on creation, not on modification
  (a `PATCH` could smuggle in an invalid mode/lien/adresse combination).
  **Mitigation**: T006 explicitly requires re-validating the merged
  resulting state on `modifierEntretien`.

## Review Guidance

- Confirm `creerEntretien` imports and calls `changerStatut` from
  `candidature-service.ts` — no reimplementation of status/history logic.
- Confirm `supprimerEntretien` contains no call to `changerStatut` or any
  other status-mutating code.
- Confirm `modifierEntretien` re-validates the XOR rule against the
  post-merge state, not just the changed fields in isolation.
- Confirm `listerEntretiensAVenir`'s "upcoming" filter is computed against
  the current time at query time, not a stored flag.
- Run the full test suite (`npx vitest run`) independently, including
  `candidatures-01KY7EF3`'s own tests, to confirm no regression.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-27T15:01:58Z – system – Prompt created.
- 2026-07-27T15:32:09Z – claude:sonnet:node-norris:implementer – shell_pid=14583 – Assigned agent via action command
- 2026-07-27T15:36:52Z – claude:sonnet:node-norris:implementer – shell_pid=14583 – Ready for review
- 2026-07-27T15:37:32Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=15609 – Started review via action command
- 2026-07-27T15:40:33Z – user – shell_pid=15609 – Review passed. Anti-pattern checklist: (1) Dead code PASS - only src/app/api/entretiens/route.ts and [id]/route.ts import entretien-service.ts, both production routes. (2) Synthetic-fixture PASS - unit tests call creerEntretien/modifierEntretien/etc. against a real throwaway SQLite DB via Prisma, integration tests invoke the actual route handlers (entretiensCollectionRoute.POST/GET, candidaturesItemRoute.GET), not literal fixtures. (3) Silent empty return PASS - the only 'return null' is parseEntretienId's documented sentinel (mirrors parseCandidatureId), consumed by callers to produce 404, not a swallowed error. (4) FR coverage PASS - FR-001/002/003/004/005/006/007/008/009 each have direct test assertions. (5) Frozen surface PASS - candidature-service.ts untouched by WP02's commit (verified via git show --stat). (6) Locked decision PASS - no reimplementation of status/history logic; changerStatut imported and called, not duplicated. (7) Shared-file ownership N/A - WP02's own commit touches only its 5 owned files. (8) Production fragility PASS - errors are typed (ValidationError/NotFoundError) and mapped to 400/404 in routes, no bare raises on transient races. Mode-switch null-clearing (T006, most critical check): modifierEntretien always explicitly computes lienResultant/adresseResultant and writes them in the Prisma data object keyed off modeResultant, so lien is unconditionally written null when the resulting mode is PRESENTIEL and adresse unconditionally null when VISIO - not merely omitted. The regression test (tests/unit/entretien-service.test.ts:223-246, referencing analysis-report.md I1) asserts both the in-memory return (modifie.lien toBeNull()) AND a fresh, independent prisma.entretien.findUniqueOrThrow read after the update, confirming the persisted row - not just the return value - has lien null and the new adresse. Terminal-status unconditional transition test present (REFUSE -> ENTRETIEN_PLANIFIE). supprimerEntretien greps clean for changerStatut (only occurrence is the doc comment stating it must NOT be called). Routes match contracts/entretiens-api.yaml (201/400 on POST, 200/400/404 on PATCH, 204/404 on DELETE, candidatureId query param switches to per-candidature list). Full suite: npx vitest run - 44/44 passed across 8 files; npx tsc --noEmit - clean, no errors.
