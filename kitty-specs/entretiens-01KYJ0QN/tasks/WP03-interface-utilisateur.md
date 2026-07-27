---
work_package_id: WP03
title: 'Interface utilisateur : page dédiée et intégration détail candidature'
dependencies:
- WP02
requirement_refs:
- FR-005
- FR-006
- FR-007
- FR-008
- NFR-001
- NFR-002
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
phase: Phase 3 - User interface
assignee: ''
agent: claude
history:
- at: '2026-07-27T15:01:58Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/app/entretiens/
create_intent:
- src/app/entretiens/page.tsx
- src/app/entretiens/entretiens.module.css
- src/app/candidatures/[[]id[]]/page.tsx
- src/app/candidatures/_lib/entretien.ts
execution_mode: code_change
owned_files:
- src/app/entretiens/page.tsx
- src/app/entretiens/entretiens.module.css
- src/app/candidatures/[[]id[]]/page.tsx
- src/app/candidatures/_lib/entretien.ts
role: implementer
tags: []
---

# Work Package Prompt: WP03 – Interface utilisateur : page dédiée et intégration détail candidature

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

This work package makes entretiens usable end-to-end: a new transverse page
`/entretiens` listing all upcoming entretiens across every candidature, and
a new section on the existing candidature detail page for adding, viewing,
editing, and deleting that candidature's own entretiens (past and future).

Success means:
- `/entretiens` lists every upcoming entretien, sorted soonest-first, each
  showing the associated candidature's entreprise/poste, date/heure, and
  mode (visio + clickable link, or présentiel + address) (FR-005, FR-006).
- The candidature detail page shows all of that candidature's entretiens
  (past and future) and lets the user add a new one, edit, or delete an
  existing one, all without leaving the page (FR-001, FR-003, FR-007,
  FR-009).
- Adding an entretien is achievable in 2 interactions or fewer from the
  candidature detail page (NFR-002).
- Everything works correctly at 375px and 1440px (NFR-001).

## Context & Constraints

- Read `kitty-specs/entretiens-01KYJ0QN/spec.md` (all 4 User Stories, Edge
  Cases), `plan.md` (IC-03), `quickstart.md` (the 5 manual verification
  scenarios), and `contracts/entretiens-api.yaml` before writing any code.
- **Hard dependency on WP02**: consume `GET /api/entretiens`,
  `GET /api/entretiens?candidatureId=X`, `POST /api/entretiens`,
  `PATCH /api/entretiens/:id`, `DELETE /api/entretiens/:id`. If these routes
  are not yet present in your workspace, stop and confirm WP02 has landed
  before proceeding.
- Follow the existing conventions from `candidatures-01KY7EF3` (and
  `relances-candidatures-01KYHV1Q`): CSS Modules per page/section,
  `_lib/*.ts` helpers colocated for shared display logic (mirror
  `src/app/candidatures/_lib/statut.ts`'s pattern for a new
  `src/app/candidatures/_lib/entretien.ts` holding mode labels and
  date/time formatting).
- **Check before assuming**: confirm whether `src/app/candidatures/page.tsx`
  and `[id]/page.tsx` are Server or Client Components in the current state
  of the codebase (this changed during `relances-candidatures-01KYHV1Q` —
  see that mission's WP02 Activity Log) before deciding how this WP fetches
  data; do not assume the plan's architecture notes are still accurate
  without checking the actual current file.
- The form must enforce exactly one of visio/lien or présentiel/adresse at
  the UI level too (not just rely on the API's 400 response) — a mode
  toggle that shows only the relevant field is the expected pattern.
- No new dependency, no notification/calendar integration (C-001, C-002).

## Subtasks & Detailed Guidance

### Subtask T010 – Page `/entretiens` (FR-005, FR-006)

- **Purpose**: The primary "never miss one" transverse view (US2).
- **Steps**:
  1. Create `src/app/entretiens/page.tsx`, fetching from
     `GET /api/entretiens` (no `candidatureId` param → upcoming only,
     already sorted by the API).
  2. Render each entretien with: candidature's entreprise + poste,
     date/heure (formatted for readability), and mode — for `VISIO` render
     the `lien` as a clickable link; for `PRESENTIEL` render the `adresse`
     as plain text.
  3. Handle the empty state (no upcoming entretiens) with a clear, simple
     message — not a blank page.
- **Files**: `src/app/entretiens/page.tsx`
- **Parallel?**: No — needs WP02's `GET /api/entretiens` to exist;
  independent of T011 in terms of file overlap, but keep after T012 for
  shared styling decisions to be settled once.
- **Notes**: Do not add any aggregation/counter beyond the plain list — no
  "X entretiens cette semaine" summary here (that belongs to the future
  Tableau de bord mission).

### Subtask T011 – Section entretiens du détail candidature (FR-001, FR-003, FR-007, FR-009)

- **Purpose**: Let the user manage a candidature's entretiens without
  leaving its detail page (US1, US3, US4).
- **Steps**:
  1. In `src/app/candidatures/[id]/page.tsx`, add a new "Entretiens"
     section that:
     - Lists all entretiens for this candidature (past and future),
       fetched via `GET /api/entretiens?candidatureId={id}`, each showing
       date/heure, mode, and lien/adresse.
     - Provides a form to add a new entretien: date/heure, a mode toggle
       (visio/présentiel) that reveals only the relevant field (lien or
       adresse), and a submit action calling `POST /api/entretiens`.
     - After a successful add, refresh the page's data so the new
       entretien appears immediately and the candidature's status (already
       displayed elsewhere on this page per `candidatures-01KY7EF3`) shows
       the updated `ENTRETIEN_PLANIFIE` value.
     - Lets the user edit (`PATCH`) or delete (`DELETE`) an existing
       entretien inline.
  2. Use `src/app/candidatures/_lib/entretien.ts` (new, see T012's sibling
     note below — actually create it here since T011 is its first
     consumer) for shared mode labels ("Visio" / "Présentiel") and
     date/time formatting, so `page.tsx` here and `/entretiens/page.tsx`
     (T010) never drift on how a mode or date is displayed.
- **Files**: `src/app/candidatures/[id]/page.tsx`, `src/app/candidatures/_lib/entretien.ts` (new)
- **Parallel?**: No — needs WP02's per-candidature GET/POST/PATCH/DELETE
  routes.
- **Notes**: Do not duplicate the mode-label/date-formatting logic between
  this page and `/entretiens/page.tsx` — both must import from
  `_lib/entretien.ts`.

### Subtask T012 – Styles CSS responsive (NFR-001)

- **Purpose**: Make both the dedicated page and the detail-page section
  legible and usable at mobile and desktop reference widths.
- **Steps**:
  1. Create `src/app/entretiens/entretiens.module.css` for the dedicated
     page's list styling.
  2. Extend the existing `src/app/candidatures/candidatures.module.css` (or
     add scoped classes there) for the new entretiens section on the
     detail page — follow the existing visual language (same spacing/type
     scale as the status/history sections already there).
  3. Verify at 375px: the entretien list (both places) and the add/edit
     form do not overflow horizontally or overlap other page content.
  4. Verify at 1440px: layout uses the available width sensibly, no
     awkwardly stretched single-column content.
- **Files**: `src/app/entretiens/entretiens.module.css`, `src/app/candidatures/candidatures.module.css`
- **Parallel?**: Can be iterated alongside T010/T011 since it only adds
  CSS classes; final responsive check happens together with T013.
- **Notes**: `src/app/candidatures/candidatures.module.css` is technically
  outside this WP's primary `owned_files` list in the narrow sense but is
  the natural place for detail-page-scoped entretien styles, consistent
  with how `relances-candidatures-01KYHV1Q`/WP02 extended it for its badge
  — a small, justified, in-family extension, not a new file elsewhere.

### Subtask T013 – Vérification manuelle des scénarios `quickstart.md`

- **Purpose**: Confirm the full mission works end-to-end from a user's
  perspective, at both reference viewport widths — this project has no
  jsdom/testing-library/Playwright dependency (see
  `relances-candidatures-01KYHV1Q`'s analysis-report.md finding I1), so
  this remains a manual, ad hoc check, not an automated one.
- **Steps**:
  1. Run through all 5 scenarios in `kitty-specs/entretiens-01KYJ0QN/quickstart.md`
     using `npm run dev` and any ad hoc visual verification method (browser
     or headless-screenshot tool already available on the system, not a
     new project dependency).
  2. At each of 375px and 1440px, confirm: adding a visio entretien (link
     clickable), adding a présentiel entretien (address shown), the
     multi-entretien case, the "past entretien not in /entretiens but
     visible in candidature detail" case, edit and delete, and the
     mode/lien/adresse validation rejection messages.
  3. **NFR-002 check (explicit, do not skip)**: while adding an entretien
     from the candidature detail page, count the actual number of discrete
     user interactions required (e.g. "open form" + "submit" = 2), and
     record that count — this must be ≤ 2. Mirror the rigor
     `candidatures-01KY7EF3`'s WP03 T014 applied to its own NFR-001/NFR-003
     checks (it recorded concrete timings/interaction counts, not just a
     pass/fail claim) — this is the regression check for the M1 finding in
     `analysis-report.md`.
  4. Record concrete findings (what was seen, at which width, pass/fail
     per scenario, plus the NFR-002 interaction count from step 3) in this
     file's Activity Log — same level of detail as `candidatures-01KY7EF3`'s
     WP03 T014 or `relances-candidatures-01KYHV1Q`'s WP02 T006
     manual-verification entries.
- **Files**: none (verification only; Activity Log entry in this file)
- **Parallel?**: No — needs T010/T011/T012 all in place.
- **Notes**: Do not skip this — it is the only verification of FR-005/006
  and NFR-001/002 actually being usable, not just theoretically correct.

## Test Strategy

- No new automated UI tests in this WP (consistent with the established
  project convention — see Notes on T013).
- Full regression before marking done: `npx vitest run && npx tsc --noEmit && npm run build`

## Risks & Mitigations

- **Risk**: Duplicating mode-label/date-formatting logic between the
  dedicated page and the detail-page section.
  **Mitigation**: Both must import from the single shared
  `src/app/candidatures/_lib/entretien.ts`.
- **Risk**: The add-entretien form allowing an inconsistent mode/lien/
  adresse combination to reach the API (relying solely on the 400 response
  for a confusing UX).
  **Mitigation**: T011 requires a mode toggle that only exposes the
  relevant field, preventing the invalid combination from being
  constructible in the UI in the first place.
- **Risk**: Assuming `page.tsx`/`[id]/page.tsx` are Server Components when
  they may now be Client Components (per the `relances-candidatures-01KYHV1Q`
  finding) — leading to broken data fetching.
  **Mitigation**: Explicit instruction in Context & Constraints to check the
  actual current file before writing fetch logic.

## Review Guidance

- Confirm `/entretiens` and the detail-page section both import shared
  labels/formatting from `_lib/entretien.ts` — no duplicated logic.
- Confirm the add-entretien form's mode toggle only ever allows one of
  lien/adresse to be filled at a time.
- Confirm the Activity Log contains a real, detailed manual verification
  entry for T013 covering both 375px and 1440px — not a placeholder claim.
- Manually re-check at least one scenario yourself before approving.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-27T15:01:58Z – system – Prompt created.
