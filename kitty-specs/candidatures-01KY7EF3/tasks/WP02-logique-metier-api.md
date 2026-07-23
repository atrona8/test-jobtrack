---
work_package_id: WP02
title: Logique métier et API candidatures
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-005
- FR-006
- FR-007
- FR-008
- FR-009
- FR-010
- FR-011
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
- T010
phase: Phase 2 - Business logic and API
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "31117"
history:
- at: '2026-07-23T16:08:21Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/lib/candidature-service.ts
create_intent:
- src/lib/candidature-service.ts
- tests/unit/candidature-service.test.ts
- tests/integration/candidatures-api.test.ts
execution_mode: code_change
owned_files:
- src/lib/candidature-service.ts
- src/app/api/candidatures/**
- tests/unit/candidature-service.test.ts
- tests/integration/candidatures-api.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP02 – Logique métier et API candidatures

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

This work package implements the entire backend behavior of the mission:
creating a candidature, editing its optional fields, and evolving its status
while permanently preserving history. It is the direct implementation of the
mission's two most important requirements: FR-001 (fast creation) and
FR-005/FR-007/FR-009 (single active status, free transitions to terminal
statuses, history never lost).

Success means: every endpoint in
`kitty-specs/candidatures-01KY7EF3/contracts/candidatures-api.yaml` is
implemented and behaves exactly as documented there, backed by the schema
from WP01.

## Context & Constraints

- Depends on WP01 — the Prisma schema and `src/lib/db.ts` must already
  exist. Do not redefine or duplicate the Prisma Client instance; import the
  one from `src/lib/db.ts`.
- Read before implementing:
  - `kitty-specs/candidatures-01KY7EF3/spec.md` (FR-001 through FR-011,
    NFR-001 through NFR-003, the Edge Cases section, and Assumptions —
    especially the note that free status correction in any direction is
    allowed).
  - `kitty-specs/candidatures-01KY7EF3/data-model.md` (state machine rules).
  - `kitty-specs/candidatures-01KY7EF3/contracts/candidatures-api.yaml` (the
    exact request/response shapes and status codes to implement).
  - `kitty-specs/candidatures-01KY7EF3/research.md` (why status update +
    history insert must be one atomic transaction).
- **Critical invariant (FR-005, FR-009)**: every status change MUST update
  `Candidature.statutActif` AND insert a new `StatutHistorique` row in the
  same Prisma transaction (`prisma.$transaction([...])` or an interactive
  transaction). Never do these as two separate, non-atomic writes.
- **Critical rule (FR-007)**: do NOT implement any validation that blocks a
  transition from a non-terminal status to a terminal one, or between any
  two statuses at all — per the confirmed decision, transitions are
  unrestricted (see `spec.md` Assumptions). The only thing that must always
  hold is "exactly one active status at a time" and "history never deleted
  or mutated."

## Subtasks & Detailed Guidance

### Subtask T005 – `creerCandidature` (FR-001, FR-002, FR-003)

- **Purpose**: Core creation logic — the entry point for the mission's most
  critical flow (create a candidature in under 30 seconds).
- **Steps**:
  1. In `src/lib/candidature-service.ts`, implement
     `creerCandidature(input: { entreprise: string; poste: string; dateCandidature?: Date; lienOffre?: string; salaireVise?: string; notes?: string })`.
  2. Validate that `entreprise` and `poste` are non-empty strings; throw a
     typed error (e.g., a custom `ValidationError`) if either is missing —
     this is what the API layer (T007) will translate into a 400 response.
  3. Create the `Candidature` row via Prisma. Do **not** manually set
     `statutActif` — rely on the schema default from WP01 (FR-003).
  4. Also insert the first `StatutHistorique` row (`CANDIDATURE_ENVOYEE`,
     timestamp = creation time) in the same transaction as the creation, so
     the history is never empty for an existing candidature (this keeps
     FR-010's "consult full chronological history" consistent from the very
     first record).
- **Files**: `src/lib/candidature-service.ts`
- **Parallel?**: No — foundational function other subtasks in this WP build on.
- **Notes**: Keep the function signature narrow — only entreprise/poste
  required, everything else optional, matching FR-001/FR-002 exactly.

### Subtask T006 – `mettreAJourCandidature` + `changerStatut` transactionnel (FR-006 à FR-009, FR-011)

- **Purpose**: Implement the two remaining core mutations: editing optional
  fields after creation, and the status state machine itself.
- **Steps**:
  1. Implement `mettreAJourCandidature(id: string, updates: Partial<{...optional fields...}>)` — a partial update touching only
     `dateCandidature`, `lienOffre`, `salaireVise`, `notes`, `entreprise`,
     `poste`. This satisfies FR-011.
  2. Implement `changerStatut(id: string, nouveauStatut: Statut)`:
     - Validate `nouveauStatut` is one of the 7 enum values (reject anything
       else — this is what T008 turns into a 400 response).
     - In a single Prisma transaction: update `Candidature.statutActif` to
       `nouveauStatut`, and insert a new `StatutHistorique` row with that
       status and the current timestamp.
     - Do not add any transition-order validation (see Context & Constraints
       — FR-007 explicitly allows any-to-any transitions).
  3. Both functions should throw a typed "not found" error when the
     candidature id does not exist — T008 turns this into a 404.
- **Files**: `src/lib/candidature-service.ts`
- **Parallel?**: No — depends on T005 (same file, same service module).
- **Notes**: This is the highest-risk subtask in the mission — re-read
  `research.md`'s "atomicité" rationale before writing the transaction code.

### Subtask T007 – Routes de création/lecture

- **Purpose**: Expose creation and read access per
  `contracts/candidatures-api.yaml`.
- **Steps**:
  1. `src/app/api/candidatures/route.ts`:
     - `POST`: parse the JSON body, call `creerCandidature`, return 201 with
       the created candidature on success, 400 with a clear message if
       `entreprise`/`poste` validation fails.
     - `GET`: return the full list of candidatures (each including
       `statutActif`), matching the `Candidature` schema in the contract.
  2. `src/app/api/candidatures/[id]/route.ts`:
     - `GET`: return the candidature plus its full chronological
       `historique` array (FR-010), matching the `CandidatureDetail` schema
       in the contract. Return 404 if not found.
- **Files**: `src/app/api/candidatures/route.ts`, `src/app/api/candidatures/[id]/route.ts`
- **Parallel?**: No — depends on T005/T006 existing.
- **Notes**: Match the contract's field names and status codes exactly —
  WP03's UI will be built against this contract, not against whatever you
  happen to return.

### Subtask T008 – Routes de mise à jour

- **Purpose**: Expose the update and status-change mutations.
- **Steps**:
  1. `src/app/api/candidatures/[id]/route.ts`: add `PATCH` — parse the
     partial body, call `mettreAJourCandidature`, return 200 with the
     updated candidature, 404 if not found.
  2. `src/app/api/candidatures/[id]/statut/route.ts`: `POST` — parse
     `{ statut: Statut }` from the body, call `changerStatut`, return 200
     with the `CandidatureDetail` (including refreshed `historique`) on
     success, 400 if `statut` is not one of the 7 valid values, 404 if the
     candidature does not exist.
- **Files**: `src/app/api/candidatures/[id]/route.ts`, `src/app/api/candidatures/[id]/statut/route.ts`
- **Parallel?**: No — depends on T006.
- **Notes**: This route is what makes NFR-003 ("2 interactions maximum")
  achievable from the UI — keep the request/response payload minimal so the
  UI (WP03) doesn't need multiple round-trips to reflect a status change.

### Subtask T009 [P] – Tests unitaires de la machine à états

- **Purpose**: Directly verify the riskiest business rules from
  `candidature-service.ts`, independent of the HTTP layer.
- **Steps**:
  1. Create `tests/unit/candidature-service.test.ts` (Vitest).
  2. Test: creating a candidature with only entreprise+poste succeeds and
     defaults to `CANDIDATURE_ENVOYEE` with one history entry.
  3. Test: `changerStatut` from `CANDIDATURE_ENVOYEE` directly to `REFUSE`
     succeeds (FR-007 — no forced intermediate steps).
  4. Test: after two sequential `changerStatut` calls, the history contains
     both entries in chronological order and neither was overwritten
     (FR-009).
  5. Test: two status changes on the same day both produce distinct,
     separately timestamped history entries (Edge Case from spec.md — no
     deduplication by day).
  6. Test: `changerStatut` with an invalid status string throws a validation
     error.
- **Files**: `tests/unit/candidature-service.test.ts`
- **Parallel?**: Yes, relative to T010 (different test file) — but both
  still depend on T005/T006 being implemented first.
- **Notes**: These tests exercise the service layer directly (not via HTTP)
  — keep them fast and independent of the API routes.

### Subtask T010 [P] – Tests d'intégration boîte noire sur toutes les routes

- **Purpose**: Validate the external HTTP contract exactly as a real client
  would consume it (DIRECTIVE_036 — black-box integration testing).
- **Steps**:
  1. Create `tests/integration/candidatures-api.test.ts`.
  2. For each endpoint in `contracts/candidatures-api.yaml`, write a test
     that calls it over HTTP (or the Next.js route handler test harness) and
     asserts on the response shape/status code only — no reaching into
     `candidature-service.ts` internals or the database directly.
  3. Cover at minimum: successful creation (minimal fields), 400 on missing
     entreprise/poste, successful direct intermediate→terminal status
     transition via the API, 404 on a non-existent candidature id, 400 on an
     invalid status value.
- **Files**: `tests/integration/candidatures-api.test.ts`
- **Parallel?**: Yes, relative to T009 (different test file).
- **Notes**: Treat `contracts/candidatures-api.yaml` as the spec under test
  — if a test would require knowledge of internal implementation, it
  belongs in T009 instead, not here.

## Test Strategy

- Vitest for both `tests/unit/candidature-service.test.ts` and
  `tests/integration/candidatures-api.test.ts`.
- Run: `npx vitest run tests/unit/candidature-service.test.ts tests/integration/candidatures-api.test.ts`
- Use a dedicated test SQLite database (do not run tests against the
  development `data/jobtrack.db`).

## Risks & Mitigations

- **Risk**: Non-atomic status update (two separate writes instead of one
  transaction) could leave `statutActif` and `StatutHistorique` out of sync
  if a write fails partway.
  **Mitigation**: Use a single Prisma transaction for every status change —
  covered explicitly in T006 and verified by T009.
- **Risk**: Accidentally reintroducing strict-order validation on status
  transitions (a very natural-seeming "safety" check to add).
  **Mitigation**: The confirmed decision (FR-007) explicitly forbids this —
  T009 includes a test asserting the direct-to-terminal transition succeeds,
  which will fail if this risk materializes.

## Review Guidance

- Verify every status-changing code path uses a single transaction (search
  for any `await prisma.candidature.update` not paired with a
  `statutHistorique.create` in the same `$transaction`).
- Verify no code path rejects a status transition based on the *current*
  status (only invalid enum *values* should ever be rejected).
- Verify the API responses match `contracts/candidatures-api.yaml` exactly
  (field names, status codes).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-23T16:08:21Z – system – Prompt created.
- 2026-07-23T16:54:25Z – claude:sonnet:node-norris:implementer – shell_pid=16653 – Assigned agent via action command
- 2026-07-23T17:00:54Z – claude:sonnet:node-norris:implementer – shell_pid=16653 – Ready for review
- 2026-07-23T17:02:16Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=31117 – Started review via action command
- 2026-07-23T17:04:48Z – user – shell_pid=31117 – Review passed: atomic $transaction([...]) confirmed for both creerCandidature and changerStatut (statutActif + StatutHistorique written together, no separate writes), no transition-restriction code found (grep clean), API matches contracts/candidatures-api.yaml exactly (201/200/400/404, CandidatureDetail incl. historique), 14/14 vitest tests pass, tsc --noEmit clean, no dead code, no scope creep outside owned_files.
