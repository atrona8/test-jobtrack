---
work_package_id: WP01
title: Calcul de l'éligibilité "à relancer"
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
phase: Phase 1 - Domain logic
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "7524"
history:
- at: '2026-07-27T13:25:26Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/app/candidatures/_lib/
create_intent:
- src/app/candidatures/_lib/relance.ts
- tests/unit/relance.test.ts
execution_mode: code_change
owned_files:
- src/app/candidatures/_lib/relance.ts
- tests/unit/relance.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Calcul de l'éligibilité "à relancer"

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

This work package delivers the entire domain-logic core of the "Relances
automatiques" mission: a single, pure, well-tested function that decides
whether a candidature is "à relancer" (needs a follow-up). Work Package WP02
(badge display in the list and detail pages) imports this function directly —
it does not reimplement any part of the calculation.

Success means:
- A pure function exists that, given a candidature's active status and its
  `StatutHistorique` entries, returns whether it is "à relancer" (plus the
  supporting data: since-when, days-elapsed).
- The threshold and status-scoping rules from `spec.md` (FR-001, FR-002,
  FR-003) are enforced exactly, including the edge cases documented there.
- Unit tests cover the threshold boundary and the "status re-entered
  manually" edge case — these are the parts most likely to be gotten subtly
  wrong.

## Context & Constraints

- Read `kitty-specs/relances-candidatures-01KYHV1Q/spec.md` (Requirements,
  Edge Cases), `plan.md` (Technical Context, IC-01), `data-model.md`
  (`RelanceInfo` shape and calculation rule), and `research.md` (why the
  reference date is the last status-change, not the candidature's creation
  date) before writing any code.
- This mission extends the existing `candidatures-01KY7EF3` mission — reuse
  its Prisma schema (`Statut` enum, `Candidature.statutActif`,
  `StatutHistorique.statut`/`changeLe`) exactly as-is. **Do not** modify
  `prisma/schema.prisma` or create any migration — no new persisted field is
  needed (C-003).
- Follow the existing code convention from
  `src/app/candidatures/_lib/statut.ts` (a small, dependency-free TypeScript
  module, colocated with the pages that consume it) — `relance.ts` lives in
  the same directory.
- No notification logic of any kind belongs here (C-001, FR-007) — this WP
  produces a pure boolean/data calculation only, nothing that sends anything
  anywhere.

## Subtasks & Detailed Guidance

### Subtask T001 – `estARelancer` / `calculerRelanceInfo` (FR-001, FR-002, FR-003)

- **Purpose**: Implement the single source of truth for "is this candidature
  overdue for a follow-up", so WP02 never has to duplicate or reinterpret the
  rule.
- **Steps**:
  1. Create `src/app/candidatures/_lib/relance.ts`.
  2. Define and export a `RelanceInfo` type matching `data-model.md`:
     ```ts
     export interface RelanceInfo {
       aRelancer: boolean;
       depuisLe: Date | null;
       joursEcoules: number | null;
     }
     ```
  3. Implement `calculerRelanceInfo(candidature: { statutActif: string; historique: { statut: string; changeLe: Date }[] }): RelanceInfo`:
     - If `candidature.statutActif !== "CANDIDATURE_ENVOYEE"` → return
       `{ aRelancer: false, depuisLe: null, joursEcoules: null }` (FR-003 —
       no other status is ever eligible, regardless of age).
     - Otherwise, find the **most recent** entry in `historique` where
       `statut === "CANDIDATURE_ENVOYEE"` (there may be more than one if the
       user manually returned to this status — always take the latest, per
       the edge case in `spec.md` and the decision recorded in
       `research.md`). Use its `changeLe` as `depuisLe`.
     - Compute `joursEcoules` as the number of full calendar days elapsed
       between `depuisLe` and now (truncate, do not round up — "10 jours
       révolus" means the 10th day does not yet qualify, the 11th does; see
       FR-002 and the "seuil pile" edge case in `spec.md`).
     - `aRelancer` is `true` if and only if `joursEcoules > 10` (strictly).
  4. Also export a small convenience wrapper `estARelancer(candidature): boolean`
     that returns just `calculerRelanceInfo(candidature).aRelancer`, for
     callers in WP02 that only need the boolean (keeps call sites in the UI
     terse).
- **Files**: `src/app/candidatures/_lib/relance.ts` (new, ~50-70 lines)
- **Parallel?**: No — T002 tests this function, must exist first.
- **Notes**: Do not use `dateCandidature` or the candidature's creation
  timestamp anywhere in this calculation — the only valid reference is the
  `StatutHistorique` entry for `CANDIDATURE_ENVOYEE`, per the discovery
  decision recorded in `research.md`. If `historique` somehow contains no
  `CANDIDATURE_ENVOYEE` entry (should not happen given the mission-1
  invariant that every candidature starts in this status — see
  `candidatures-01KY7EF3` FR-003), return `aRelancer: false` rather than
  throwing — this function must never crash a page render.

### Subtask T002 – Tests unitaires du calcul

- **Purpose**: Lock in the threshold behavior and the two edge cases
  explicitly called out in `spec.md`, so a future refactor cannot silently
  break them.
- **Steps**:
  1. Create `tests/unit/relance.test.ts` using Vitest (pure unit tests, no
     Prisma/database needed — construct plain objects matching the shape
     `calculerRelanceInfo` expects).
  2. Cover at minimum these cases (mirroring the Acceptance Scenarios in
     `spec.md` User Story 1 and the Edge Cases section):
     - Statut "Candidature envoyée" with `changeLe` 11 days ago →
       `aRelancer: true`.
     - Statut "Candidature envoyée" with `changeLe` 5 days ago →
       `aRelancer: false`.
     - Statut "Candidature envoyée" with `changeLe` exactly 10 days ago
       (to the same time of day) → `aRelancer: false` (10 days is not yet
       "plus de 10 jours" — strictly greater than, per FR-002).
     - Statut actif `"ENTRETIEN_PLANIFIE"` (or any non-`CANDIDATURE_ENVOYEE`
       status) with an old `CANDIDATURE_ENVOYEE` history entry (e.g. 30 days
       ago) → `aRelancer: false` (FR-003 — only the active status matters).
     - History with **two** `CANDIDATURE_ENVOYEE` entries (e.g. day 0 and
       day 15 — simulating a manual return to this status) and
       `statutActif === "CANDIDATURE_ENVOYEE"` → the calculation must use
       the **most recent** entry (day 15), not the first one, so a
       candidature that just re-entered this status is *not* immediately
       flagged as "à relancer" even though its oldest history entry is old.
  3. Assert on both `aRelancer` and, where relevant, `joursEcoules` /
     `depuisLe` (not just the boolean) to make regressions easier to
     diagnose.
- **Files**: `tests/unit/relance.test.ts` (new, ~90-120 lines)
- **Parallel?**: No — depends on T001 existing.
- **Notes**: Do not import Prisma or touch the SQLite test database in this
  file — `calculerRelanceInfo` takes plain data, keep these tests fast and
  dependency-free. Use fixed reference dates (e.g. construct `changeLe` as
  `new Date(Date.now() - N * 24 * 60 * 60 * 1000)`) rather than hardcoded
  calendar dates, so the tests stay valid regardless of when they run.

## Test Strategy

- Vitest for `tests/unit/relance.test.ts` (see T002) — pure unit tests, no
  database fixture needed.
- Command to run: `npx vitest run tests/unit/relance.test.ts`
- No integration or UI tests belong in this work package — those are WP02's
  responsibility.

## Risks & Mitigations

- **Risk**: Off-by-one error at the 10-day threshold (using `>=` instead of
  `>`, or rounding instead of truncating elapsed days).
  **Mitigation**: T002's "exactly 10 days ago" test case exists specifically
  to catch this — do not skip or weaken it.
- **Risk**: Using the wrong reference date (candidature creation instead of
  last status-change), which would silently misbehave for the manual-return
  edge case.
  **Mitigation**: T002's two-history-entries test case exists specifically to
  catch this.

## Review Guidance

- Confirm `calculerRelanceInfo` never reads `dateCandidature` or
  `Candidature.creeLe` — only `statutActif` and `historique`.
- Confirm the threshold comparison is strictly `> 10`, not `>= 10`.
- Confirm the "most recent CANDIDATURE_ENVOYEE entry" logic is actually
  exercised by a test with more than one such entry (not just a
  single-entry happy path).
- Confirm no notification/side-effect code was introduced (this WP must stay
  a pure calculation, per C-001/FR-007).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-27T13:25:26Z – system – Prompt created.
- 2026-07-27T13:52:27Z – claude:sonnet:node-norris:implementer – shell_pid=6960 – Assigned agent via action command
- 2026-07-27T13:55:16Z – claude:sonnet:node-norris:implementer – shell_pid=6960 – Ready for review
- 2026-07-27T13:55:55Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=7524 – Started review via action command
- 2026-07-27T13:57:36Z – user – shell_pid=7524 – Review passed: calculerRelanceInfo/estARelancer implemented exactly per data-model.md and spec.md FR-001/002/003. Verified: (1) only statutActif/historique read, no dateCandidature/creeLe reference; (2) strict > 10 threshold (day-10 test asserts false); (3) most-recent-entry logic genuinely exercised by a 2-entry (day15/day0) test that would fail if the first entry were used instead; (4) non-CANDIDATURE_ENVOYEE active status returns aRelancer:false regardless of a 30-day-old history entry (FR-003); (5) no notification/side-effect code, pure calculation only; (6) only relance.ts and relance.test.ts touched, prisma/schema.prisma untouched (git log empty). Independently ran npx vitest run tests/unit/relance.test.ts (6/6 pass) and npx tsc --noEmit (clean). Anti-pattern checklist: dead code N/A (WP02, the intended consumer, is next in the dependency chain and not yet implemented — expected per WP prompt); synthetic-fixture N/A (tests exercise real calculation logic, deleting impl would fail assertions); silent-empty-return: one documented case (empty historique -> aRelancer:false with inline comment citing invariant); FR coverage: PASS all three FRs asserted; frozen surface: PASS; locked decision: PASS; shared-file ownership: N/A; production fragility: PASS (no raise/throw).
