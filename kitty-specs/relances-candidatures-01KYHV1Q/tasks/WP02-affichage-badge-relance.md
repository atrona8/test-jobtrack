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
- NFR-001
- NFR-002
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
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "9794"
history:
- at: '2026-07-27T13:25:26Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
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

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load frontend-freddy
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

### Subtask T006 – Tests d'intégration (données réelles) + vérification manuelle du rendu

- **Purpose**: Prove, against **real Prisma-backed data** (not the plain
  objects WP01's unit tests use), that the badge decision is correct for
  candidatures fetched exactly the way the list/detail pages fetch them —
  without requiring a rendering/DOM-testing capability this project does not
  have. This codebase's only established "integration" pattern
  (`tests/integration/candidatures-api.test.ts`) drives route handlers, not
  rendered Server Component markup; Vitest here runs with `environment:
  "node"` and no `jsdom`/`@testing-library/react`/Playwright dependency is
  installed. Do **not** attempt to render `page.tsx`/`[id]/page.tsx` and
  assert on HTML/JSX output — there is no supported way to do that in this
  stack today (see `analysis-report.md`, finding I1). If genuine DOM-level
  rendering tests are wanted later, that is a deliberate stack decision
  (new dependency + `plan.md` update) for a future mission, not something to
  improvise here.
- **Steps**:
  1. Create `tests/integration/candidatures-relance.test.ts` using the same
     throwaway-SQLite-per-test-run setup as
     `tests/integration/candidatures-api.test.ts` (`beforeAll`/`prisma db
     push --skip-generate`, never `data/jobtrack.db`).
  2. For each of the 4 `quickstart.md` scenarios, create the candidature
     (and its `StatutHistorique` entries) directly via Prisma Client — the
     same way `tests/unit/foundation.test.ts` and
     `candidatures-api.test.ts` seed data — then fetch it back through the
     existing read path used by the pages (`candidature-service.ts`'s
     existing query function(s), including the `historique` relation) and
     assert `estARelancer(...)` / `calculerRelanceInfo(...)` on that
     **real, DB-round-tripped** record:
     - `statutActif = "CANDIDATURE_ENVOYEE"`, `StatutHistorique` entry 11+
       days old → `aRelancer === true`.
     - `statutActif = "CANDIDATURE_ENVOYEE"`, recent (< 10 days) entry →
       `aRelancer === false`.
     - `statutActif` changed away from `"CANDIDATURE_ENVOYEE"`, with an old
       prior `CANDIDATURE_ENVOYEE` entry → `aRelancer === false` (FR-003).
     - After calling the existing `changerStatut` service on a
       previously-eligible candidature, re-fetch and confirm
       `aRelancer === false` (FR-006).
  3. This closes the gap between WP01's pure-object unit tests and the real
     Prisma shape (e.g. date serialization, relation loading) without
     needing to touch `page.tsx` itself.
  4. **Separately, manually verify** (not automated — same pattern as
     `candidatures-01KY7EF3`'s WP03 T014) that the badge actually appears
     and disappears in the rendered UI for the same 4 scenarios, at both
     375px and 1440px, and record the check in this file's Activity Log
     (timings/viewport/what was seen — see that mission's WP03 for the
     expected level of detail).
- **Files**: `tests/integration/candidatures-relance.test.ts` (new,
  ~100-140 lines)
- **Parallel?**: No — needs T003 and T004 implemented first (the manual
  visual check needs the pages wired; the automated part only needs WP01 +
  the existing service layer, so it could technically start earlier, but
  keep it after T003/T004 to review everything together).
- **Notes**: Do not re-test the threshold arithmetic itself here (that is
  WP01's `relance.test.ts` job) — these tests are about real data flowing
  correctly from Prisma into the calculation, plus a manual confirmation
  that the pages actually render the badge. Do not skip the manual check —
  it is the only verification of FR-004/FR-005/NFR-001 actually being
  visible to a user.

## Test Strategy

- Vitest for `tests/integration/candidatures-relance.test.ts` (see T006) —
  asserts the relance calculation against real Prisma-backed candidatures,
  not rendered markup (this project has no jsdom/testing-library/Playwright
  dependency to assert on rendered output — see `analysis-report.md` finding
  I1).
- Manual, non-automated verification that the badge is actually visible in
  the rendered list and detail pages for all 4 `quickstart.md` scenarios, at
  both 375px and 1440px — follow the same manual-check pattern used for
  `candidatures-01KY7EF3` WP03 T014 (recorded in that mission's Activity
  Log), and record the equivalent entry in this file's Activity Log.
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
- 2026-07-27T13:58:40Z – claude:sonnet:frontend-freddy:implementer – shell_pid=7911 – Assigned agent via action command
- 2026-07-27T14:27:00Z – claude:sonnet:frontend-freddy:implementer – shell_pid=7911 – Scope finding (T003): contracts/README.md/plan.md assert both GET /api/candidatures and GET /api/candidatures/[id] already expose historique. Verified against the actual code: only the detail route does -- listerCandidatures() (src/lib/candidature-service.ts) had no include, and the list route serialized with serializeCandidature (no historique). The list page is also a Client Component fetching this route (not a Server Component reading Prisma directly, as the WP context assumed) -- WP01's diff confirms it never touched these files, so the gap was real. Without historique reaching the list page, FR-004 could not be satisfied within the 4 owned_files, and the WP's own Context & Constraints explicitly forbids the only in-file workaround (a new client-side/per-row fetch). Decision: extended listerCandidatures() to include the existing historique relation (mirrors obtenirCandidatureDetail's own include) and switched the list GET route to serialize with the already-exported serializeCandidatureDetail instead of serializeCandidature. Additive only: same route, no new endpoint, no migration, no persisted field -- consistent with C-001..C-004. Touches src/lib/candidature-service.ts and src/app/api/candidatures/route.ts in addition to the 4 declared owned_files; flagged explicitly for reviewer/orchestrator visibility since backend/API contract changes are normally Node Norris's territory, not frontend-freddy's.
- 2026-07-27T14:27:14Z – claude:sonnet:frontend-freddy:implementer – shell_pid=7911 – T003/T004/T005 implemented: badge wired into src/app/candidatures/page.tsx (list, inside new .cardStatusRow flex wrapper next to the status pill) and src/app/candidatures/[id]/page.tsx (detail, inside the existing .statutRow), both calling estARelancer from WP01's _lib/relance.ts against real fetched data (dates converted from JSON strings to Date). New .badgeRelance class added to candidatures.module.css (composes: badge, distinct amber color, dark-mode variant). npx tsc --noEmit clean, npm run build clean (7 routes, no errors).
- 2026-07-27T14:27:29Z – claude:sonnet:frontend-freddy:implementer – shell_pid=7911 – T006 manual verification: no jsdom/testing-library/Playwright dependency exists in this project (confirmed) and no browser-automation tool was available in this session, so verification used the system's already-installed Google Chrome in headless screenshot mode (google chrome --headless=new --screenshot --window-size=W,H <url>, ad hoc CLI use only, not a project dependency) against a real npm run dev server on a throwaway dev SQLite db seeded with the 4 quickstart.md scenarios via a temporary script deleted after use (not committed). Results: Scenario 1 (Entreprise Test, CANDIDATURE_ENVOYEE 11j) -- badge a relancer visible on both the list row and the detail page's Statut actif row, at 375px and 1440px, no overlap/wrap issues, no horizontal scroll. Scenario 3 (RecentCo, CANDIDATURE_ENVOYEE 2j) -- no badge, both widths. Scenario 4 (AutreStatutCo, ENTRETIEN_PLANIFIE with an old backdated 30j history entry) -- no badge on list or detail despite the age, confirming FR-003, both widths. Scenario 2 (DisparitionCo, started CANDIDATURE_ENVOYEE 15j with badge visible) -- called the real POST /api/candidatures/{id}/statut endpoint (same one the detail page's status select calls) with REPONSE_RECUE; re-screenshotted immediately after: badge gone from both list and detail, status pill updated to Reponse recue, historique grew to 2 entries -- confirms FR-006 with no extra manual step. Cleaned up afterward: dev server killed, temporary seed script and dev-only data/jobtrack.db removed, git status verified clean before staging.
- 2026-07-27T14:27:57Z – claude:sonnet:frontend-freddy:implementer – shell_pid=7911 – Ready for review: T003-T006 implemented. Full vitest suite 25/25 pass, tsc --noEmit clean, npm run build clean. Manual visual verification of all 4 quickstart.md scenarios done via headless Chrome screenshots at 375px/1440px (see Activity Log). IMPORTANT for reviewer: to make T003 (list badge) actually functional, this WP touches src/lib/candidature-service.ts and src/app/api/candidatures/route.ts in addition to the 4 declared owned_files -- the list API never included historique (only the detail API did), so FR-004 was structurally unsatisfiable without this additive, non-breaking fix. Full reasoning in the Activity Log; please confirm this is acceptable or direct a different resolution.
- 2026-07-27T14:29:04Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=9794 – Started review via action command
- 2026-07-27T14:34:08Z – user – shell_pid=9794 – Review passed. Independently verified the out-of-scope deviation (src/lib/candidature-service.ts, src/app/api/candidatures/route.ts): (1) claim confirmed true via git show 6eeda91~1 -- listerCandidatures() had no historique include and the list GET route used serializeCandidature (no historique); both page.tsx and [id]/page.tsx are 'use client' Client Components fetching the route, contradicting plan.md's Server Component assumption. (2) fix is additive-only -- diff shows only a new include block (mirrors obtenirCandidatureDetail's existing include) and a serializer swap to the already-exported serializeCandidatureDetail; no new route, no schema/migration change (empty prisma/ diff), no other field altered. (3) full vitest run (25/25) passes unmodified, including tests/integration/candidatures-api.test.ts's GET /api/candidatures test, which only asserts status 200 + array + one field value -- no strict-shape assertion to break. (4) genuinely necessary: WP02's owned_files (page.tsx, [id]/page.tsx, css, test) could not fix a missing upstream field, and the WP's own constraints forbid the only in-scope workaround (new client fetch/route); no other WP in this mission touches these two files (WP01 owns only _lib/relance.ts + its unit test), so no lane conflict. (5) Activity Log documents the finding, the decision, and explicitly flags it for reviewer confirmation. Also verified: both pages import estARelancer from WP01's _lib/relance.ts with no reimplementation; no Prisma field/migration added; no new API route/notification/background job (grepped diff, clean); FR-003 case (old non-envoyee status) explicitly tested and passing; candidatures-relance.test.ts drives real Prisma-backed data through the actual service functions (not synthetic fixtures); manual 375px/1440px verification for all 4 quickstart scenarios recorded with concrete detail. npx vitest run (25/25), npx tsc --noEmit, and npm run build all clean when run independently. Anti-pattern checklist: 1 dead code PASS, 2 synthetic-fixture PASS, 3 silent empty return PASS, 4 FR coverage PASS, 5 frozen surface PASS (no file marked frozen), 6 locked decision PASS, 7 shared-file ownership PASS (no other WP touches these files), 8 production fragility PASS (no new raise added).
