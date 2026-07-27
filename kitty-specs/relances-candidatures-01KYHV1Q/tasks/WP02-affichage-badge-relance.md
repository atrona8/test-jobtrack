---
work_package_id: WP02
title: Affichage du badge "à relancer" (liste + détail)
dependencies:
- WP01
requirement_refs:
- FR-004
- FR-005
- FR-006
- FR-007
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T003
- T004
- T005
- T006
phase: Phase 2 - UI integration
assignee: ''
agent: ''
history:
- at: '2026-07-27T13:25:26Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: ''
authoritative_surface: src/app/candidatures/
create_intent:
- src/app/candidatures/page.tsx
- src/app/candidatures/[[]id[]]/page.tsx
- src/app/candidatures/candidatures.module.css
- tests/integration/candidatures-relance.test.ts
execution_mode: code_change
owned_files:
- src/app/candidatures/page.tsx
- src/app/candidatures/[[]id[]]/page.tsx
- src/app/candidatures/candidatures.module.css
- tests/integration/candidatures-relance.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP02 – Affichage du badge "à relancer" (liste + détail)

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile
(see `agent_profile` in the frontmatter above; if empty, ask the orchestrator
which profile applies before starting):

```
/ad-hoc-profile-load <agent_profile>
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

This work package makes the "à relancer" signal visible to the user: a badge
on the candidatures list and on the candidature detail page, computed via the
`calculerRelanceInfo`/`estARelancer` function delivered by WP01
(`src/app/candidatures/_lib/relance.ts`). **Do not reimplement or duplicate
any part of the calculation here** — import and call WP01's function only.

Success means:
- Every candidature row in the list (`/candidatures`) that is "à relancer"
  shows a visible badge; every other row does not (FR-004).
- The candidature detail page (`/candidatures/[id]`) shows the same badge
  under the same rule (FR-005).
- The badge is purely derived at render time — no new database column, no
  background job, no extra network round-trip beyond the data the pages
  already fetch (NFR-002; this data — `statutActif` and `historique` — is
  already loaded by both pages from the `candidatures-01KY7EF3` mission).
- The badge renders correctly and without layout breakage at both 375px
  (mobile reference) and 1440px (desktop reference) viewport widths
  (NFR-001).

## Context & Constraints

- Read `kitty-specs/relances-candidatures-01KYHV1Q/spec.md` (User Stories 1
  and 2, Edge Cases), `plan.md` (IC-02), and `quickstart.md` (the 4 manual
  verification scenarios) before writing any code.
- **Hard dependency on WP01**: import `calculerRelanceInfo` or `estARelancer`
  from `src/app/candidatures/_lib/relance.ts`. If that file does not exist
  yet in your workspace, stop and confirm WP01 has actually landed on the
  branch/lane you are building on before proceeding.
- Follow the existing convention from `src/app/candidatures/_lib/statut.ts`
  (already used by these same two pages for status labels) for how a
  `_lib` helper is imported into a Server Component page — do the same for
  `relance.ts`.
- These are Next.js Server Components (App Router) — the badge computation
  runs server-side at request time, directly against the already-fetched
  `Candidature` record (including its `historique` relation); do not add a
  client-side fetch or a new API route for this (see `contracts/README.md` —
  no new API contract is introduced by this mission).
- Styling goes in the existing `src/app/candidatures/candidatures.module.css`
  (CSS Modules, already used by both pages) — do not introduce a new styling
  approach or library.
- No notification of any kind (push, email, or otherwise) belongs in this WP
  — the badge is the only signal (C-001, FR-007).

## Subtasks & Detailed Guidance

### Subtask T003 – Badge dans la page liste (FR-004, FR-006)

- **Purpose**: Make "à relancer" candidatures immediately visible when
  scanning the full list — the primary scenario of this mission (US1).
- **Steps**:
  1. In `src/app/candidatures/page.tsx`, for each candidature row already
     being rendered, call `estARelancer(candidature)` (or
     `calculerRelanceInfo` if you also want `joursEcoules` for a tooltip/
     title attribute — optional, not required by any FR).
  2. When `true`, render a small badge element next to (or near) the
     existing status label on that row — e.g. a short pill/tag reading
     "à relancer" — using a new CSS class added in T005.
  3. When `false`, render nothing extra for that row — no empty placeholder
     element, no reserved layout space that would shift other rows.
  4. Confirm the badge disappears automatically the next time the page is
     rendered after a status change elsewhere (FR-006) — since this is a
     pure server-side computation from `statutActif`/`historique` on every
     request, this should require no special-case code: verify it, don't
     add extra logic for it.
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: No — needs WP01's function to exist; sequenced before T006 (integration tests need this UI wired first).
- **Notes**: Do not add a distinct "count of candidatures à relancer"
  summary/counter here — that aggregation is explicitly out of scope (C-004
  in `spec.md`), reserved for the future Tableau de bord mission.

### Subtask T004 – Badge dans la page détail (FR-005, FR-006)

- **Purpose**: Keep the signal consistent for a user who opened a specific
  candidature directly (US2), without requiring a return to the list.
- **Steps**:
  1. In `src/app/candidatures/[id]/page.tsx`, call the same
     `estARelancer`/`calculerRelanceInfo` function against the candidature
     already fetched for this page.
  2. Render the same visual badge (reuse the CSS class from T005 — do not
     invent a second, differently-styled badge for this page).
  3. Same disappearance behavior as T003 (FR-006): after a status change on
     this same page (the existing status-change action from
     `candidatures-01KY7EF3`), the next render must no longer show the
     badge if the new status isn't "Candidature envoyée" — verify this
     follows naturally from the derived computation.
- **Files**: `src/app/candidatures/[id]/page.tsx`
- **Parallel?**: No — needs WP01's function; can be done in either order
  relative to T003 but both must land before T006.
- **Notes**: Place the badge somewhere clearly associated with the status
  display on this page (e.g. next to the current status), not buried below
  unrelated fields — this page already renders the status prominently per
  `candidatures-01KY7EF3`'s WP03.

### Subtask T005 [P] – Style CSS responsive du badge (NFR-001)

- **Purpose**: Make the badge legible and non-disruptive at both the mobile
  and desktop reference widths used throughout this project.
- **Steps**:
  1. Add a new class (e.g. `.badgeRelance`) to
     `src/app/candidatures/candidatures.module.css` — a small, clearly
     distinct visual treatment (e.g. a colored pill/tag with short text),
     consistent with the existing visual style of the status labels already
     styled in that file.
  2. Verify at 375px width: the badge does not cause the row/card to
     overflow horizontally, wrap awkwardly, or overlap the status label or
     action controls.
  3. Verify at 1440px width: the badge sits naturally alongside the other
     row/page content without looking like an afterthought (e.g. don't just
     let it float to a random corner).
- **Files**: `src/app/candidatures/candidatures.module.css`
- **Parallel?**: Yes — can be written alongside T003/T004 since it only adds
  a new CSS class; wire the `className` reference in T003/T004 once this
  class name is decided.
- **Notes**: Do not introduce a new CSS framework or inline styles for this
  — everything else in `candidatures.module.css` uses CSS Modules classes,
  stay consistent.

### Subtask T006 – Tests d'intégration (badge liste + détail)

- **Purpose**: Prove, at the page-rendering level (not just the WP01 unit
  tests), that the badge actually shows up and disappears correctly in the
  real UI — covering the scenarios in `quickstart.md`.
- **Steps**:
  1. Create `tests/integration/candidatures-relance.test.ts`, following the
     existing pattern from `tests/integration/candidatures-api.test.ts`
     (same throwaway-SQLite-per-test-run setup via `beforeAll`/`prisma db
     push --skip-generate`, as established in `candidatures-01KY7EF3`).
  2. Cover the 4 `quickstart.md` scenarios:
     - A candidature with `statutActif = "CANDIDATURE_ENVOYEE"` and a
       `StatutHistorique` entry 11+ days old → badge present in the
       rendered list and detail output.
     - A candidature with `statutActif = "CANDIDATURE_ENVOYEE"` and a recent
       (< 10 days) history entry → badge absent.
     - A candidature whose status changed away from
       `"CANDIDATURE_ENVOYEE"` → badge absent even if that prior
       `CANDIDATURE_ENVOYEE` entry is old (FR-003).
     - After simulating a status change on a previously-badged candidature
       (via the existing `changerStatut` service from
       `candidatures-01KY7EF3`), confirm the badge no longer appears
       (FR-006).
  3. If the existing pages are Server Components that are awkward to render
     directly in a Vitest environment, test at the level already used by
     `candidatures-api.test.ts` for this project (i.e., assert against the
     data/markup the page would produce, consistent with how WP03's tests
     were structured in `candidatures-01KY7EF3` — check that file for the
     established pattern before inventing a new one).
- **Files**: `tests/integration/candidatures-relance.test.ts` (new,
  ~120-160 lines)
- **Parallel?**: No — needs T003 and T004 implemented first (nothing to test
  otherwise).
- **Notes**: Do not re-test the threshold arithmetic itself here (that is
  WP01's `relance.test.ts` job) — these tests are about the badge actually
  appearing/disappearing in the pages, given already-verified calculation
  logic.

## Test Strategy

- Vitest for `tests/integration/candidatures-relance.test.ts` (see T006).
- Manual verification of NFR-001 (see T005) at 375px and 1440px — follow the
  same manual-check pattern used for `candidatures-01KY7EF3` WP03 (recorded
  in that mission's Activity Log).
- Command to run: `npx vitest run tests/integration/candidatures-relance.test.ts`
- Full regression before marking done: `npx vitest run && npx tsc --noEmit`

## Risks & Mitigations

- **Risk**: Duplicating the relance calculation logic directly in a page
  instead of importing WP01's function (e.g. because WP01 wasn't available
  yet in this lane).
  **Mitigation**: Treat this as a hard blocker — do not proceed with T003/T004
  until `src/app/candidatures/_lib/relance.ts` is confirmed present and
  importable.
- **Risk**: Badge breaks responsive layout on the list page, which already
  has several columns/fields per row at 375px (per `candidatures-01KY7EF3`
  NFR-002).
  **Mitigation**: T005's explicit 375px check; keep the badge small and let
  it wrap onto its own line if needed rather than forcing horizontal space.
- **Risk**: Silently reintroducing a persisted "à relancer" flag (e.g. for
  perceived performance) instead of the mandated derived-at-render approach.
  **Mitigation**: Review Guidance below explicitly checks for this.

## Review Guidance

- Confirm `page.tsx` and `[id]/page.tsx` both import from
  `src/app/candidatures/_lib/relance.ts` — no reimplementation of the
  threshold/status logic in either file.
- Confirm no new Prisma field, migration, or persisted "à relancer" value was
  added anywhere (C-003 — this must remain a pure derived value).
- Confirm no new API route, notification call, or background job was
  introduced (C-001, NFR-002, FR-007).
- Confirm the badge is verified absent for a non-"Candidature envoyée"
  status even when that status is old (this is the FR-003 case most likely
  to be missed).
- Manually check both 375px and 1440px viewport widths per NFR-001 before
  approving.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-27T13:25:26Z – system – Prompt created.
