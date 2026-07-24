---
work_package_id: WP03
title: 'Interface utilisateur : liste, création rapide, détail'
dependencies:
- WP02
requirement_refs:
- NFR-001
- NFR-002
- NFR-003
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T011
- T012
- T013
- T014
phase: Phase 3 - User interface
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "73533"
history:
- at: '2026-07-23T16:08:21Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/app/candidatures/
create_intent: []
execution_mode: code_change
owned_files:
- src/app/candidatures/**
role: implementer
tags: []
---

# Work Package Prompt: WP03 – Interface utilisateur : liste, création rapide, détail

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

This work package delivers the actual user-facing product: the interface a
real, non-technical job seeker uses to create and track candidatures. It is
the direct realization of the PRD's two critical flows: creating a
candidature in under 30 seconds, and evolving its status with minimal
friction (NFR-001, NFR-002, NFR-003).

Success means: every scenario in
`kitty-specs/candidatures-01KY7EF3/quickstart.md` can be executed manually,
end-to-end, on both a mobile-width and a desktop-width viewport.

## Context & Constraints

- Depends on WP02 — every page in this WP calls the API routes implemented
  there (`/api/candidatures`, `/api/candidatures/[id]`,
  `/api/candidatures/[id]/statut`). Do not reimplement business logic in the
  UI layer — call the API.
- Read before implementing:
  - `kitty-specs/candidatures-01KY7EF3/spec.md` (User Stories 1–3, Edge
    Cases, NFR-001 through NFR-003).
  - `kitty-specs/candidatures-01KY7EF3/quickstart.md` (the exact manual
    scenarios this WP must satisfy).
  - `kitty-specs/candidatures-01KY7EF3/contracts/candidatures-api.yaml` (the
    API shapes to call).
- **NFR-002**: every page must render and remain usable at both **375px**
  (mobile reference width) and **1440px** (desktop reference width) — test
  with the browser's responsive/device mode at these two widths specifically,
  not just an arbitrary desktop window. No overlapping elements, no
  horizontal scroll at either width.
- **NFR-003**: changing a candidature's status from the list must take no
  more than 2 interactions (e.g., open the candidature detail + pick the new
  status). Do not design a flow that requires more steps (e.g., a separate
  confirmation dialog would likely violate this).

## Subtasks & Detailed Guidance

### Subtask T011 – Page `/candidatures/nouvelle`

- **Purpose**: Implement the mission's single most important interaction —
  creating a candidature in under 30 seconds (NFR-001).
- **Steps**:
  1. Create `src/app/candidatures/nouvelle/page.tsx` with a form containing:
     - `entreprise` and `poste` as the only required inputs, visually
       prioritized (e.g., first, larger, focused on load).
     - `dateCandidature`, `lienOffre`, `salaireVise`, `notes` as clearly
       optional inputs (e.g., under a "plus d'options" disclosure, or simply
       visually de-emphasized) — do not force the user to scroll past
       required-looking fields to reach the submit button.
  2. On submit, `POST` to `/api/candidatures`; on success, redirect to
     `/candidatures` (or the new candidature's detail page) so the user sees
     it appear immediately.
  3. On a 400 response (missing entreprise/poste), show an inline error
     without losing whatever the user already typed.
- **Files**: `src/app/candidatures/nouvelle/page.tsx`
- **Parallel?**: No — first page to validate the end-to-end flow works.
- **Notes**: Re-read User Story 1 in `spec.md` — the "why this priority"
  note explicitly warns that without near-instant creation, the user falls
  back to a spreadsheet. Do not add any required field beyond
  entreprise/poste, even ones that might feel natural (e.g., forcing a
  status pick) — the status defaults automatically per FR-003.

### Subtask T012 – Page `/candidatures` (liste)

- **Purpose**: Give the user the "at a glance" overview of all candidatures
  and their current status, and the entry point to both creation and detail.
- **Steps**:
  1. Create `src/app/candidatures/page.tsx`, fetching the list from `GET
     /api/candidatures`.
  2. Render each candidature with at least: entreprise, poste, statutActif
     (visually distinguishable, e.g., a colored badge per status), and a
     link to its detail page.
  3. Add a clearly visible link/button to `/candidatures/nouvelle`.
  4. Ensure the layout reflows sensibly on a narrow (mobile) viewport — e.g.,
     a card-per-candidature layout rather than a wide table that requires
     horizontal scrolling.
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: Can be built alongside T011 once T011's API contract usage
  pattern is established, but both are simple enough to do sequentially.
- **Notes**: This is also where NFR-003 partially lives — from this list,
  the path to changing a status must be short (see T013's status selector,
  reachable from here in one click).

### Subtask T013 – Page `/candidatures/[id]` (détail + historique + changement de statut)

- **Purpose**: Implement User Stories 2 and 3 — evolving a candidature's
  status with minimal friction, and consulting its full status history.
- **Steps**:
  1. Create `src/app/candidatures/[id]/page.tsx`, fetching from `GET
     /api/candidatures/[id]` (which returns the candidature plus its
     `historique`).
  2. Render the optional fields (`dateCandidature`, `lienOffre`,
     `salaireVise`, `notes`) as editable, saving via `PATCH
     /api/candidatures/[id]` (FR-011).
  3. Render a status selector offering all 7 statuses (not just
     "next-in-sequence" ones — any status must be selectable per FR-007),
     submitting via `POST /api/candidatures/[id]/statut`. Selecting a new
     status must take exactly 1 interaction from this page (so combined with
     "open the candidature" from the list, this satisfies NFR-003's "2
     interactions maximum").
  4. Render the `historique` array in chronological order, each entry
     showing the status reached and its date/time (FR-010) — this list must
     never be editable or removable from the UI, reflecting FR-009's
     append-only guarantee.
- **Files**: `src/app/candidatures/[id]/page.tsx`
- **Parallel?**: No — depends on the API contract being stable (WP02) and
  benefits from T012's list existing first (for the "back to list" link).
- **Notes**: Do not hide any of the 3 terminal statuses behind the
  intermediate ones in the selector's UI ordering in a way that implies a
  required sequence — the underlying rule (FR-007) explicitly allows direct
  jumps, and the UI should not visually contradict that.

### Subtask T014 – Vérification manuelle des scénarios `quickstart.md`

- **Purpose**: Confirm the whole feature works end-to-end as a real user
  would experience it, on both mobile and desktop.
- **Steps**:
  1. Run the app locally (`npm run dev`).
  2. Walk through all 5 scenarios in
     `kitty-specs/candidatures-01KY7EF3/quickstart.md`, once at **1440px**
     (desktop reference) and once at **375px** (mobile reference) — browser
     responsive/device mode set to these exact widths.
  3. For Scenario 1 specifically, actually time the creation flow with a
     stopwatch (open the form → candidature visible in the list) and record
     the measured duration — it must be under 30 seconds (NFR-001). A
     qualitative "it worked" is not sufficient for this scenario.
  4. Record the outcome of each scenario (pass/fail, plus the timed duration
     for Scenario 1) in this WP's Activity Log before marking the work
     package done. If any scenario fails, fix the underlying page/route
     before proceeding — do not report this WP as complete with a failing
     quickstart scenario.
- **Files**: none (manual verification of T011–T013's output)
- **Parallel?**: No — final verification step, must run after T011–T013.
- **Notes**: This subtask is what actually proves NFR-001/NFR-002/NFR-003
  are met — treat it as a real acceptance gate, not a formality.

## Test Strategy

- No automated UI test framework is required for this mission (out of scope
  per `research.md`'s "approche de test" decision — end-to-end browser tests
  are deferred to a later mission if needed).
- T014's manual walkthrough is the acceptance mechanism for this WP.

## Risks & Mitigations

- **Risk**: A responsive layout that works on desktop but breaks (overflow,
  unreachable buttons) on mobile.
  **Mitigation**: T014 explicitly requires testing both viewport sizes
  before declaring the WP done — do not skip the mobile pass.
- **Risk**: Building a creation form that "feels" more complete by making
  optional fields look required, reintroducing the friction the PRD
  explicitly wants removed.
  **Mitigation**: Re-read User Story 1's acceptance scenarios in `spec.md`
  before finalizing the form's visual hierarchy.

## Review Guidance

- Verify the creation form truly only requires entreprise + poste (try
  submitting with only those two fields).
- Verify a status change from the detail page takes exactly 1 interaction
  there (2 total from the list), and that all 7 statuses are selectable
  regardless of the current one.
- Verify the history list on the detail page never offers an edit/delete
  action on past entries.
- Confirm T014's manual scenario results are recorded in the Activity Log.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-23T16:08:21Z – system – Prompt created.
- 2026-07-23T17:05:41Z – claude:sonnet:frontend-freddy:implementer – shell_pid=35960 – Assigned agent via action command
- 2026-07-23T17:18:55Z – claude:sonnet:frontend-freddy:implementer – shell_pid=35960 – T014 manual verification (quickstart.md), via real Chromium/Playwright session used only as an ad hoc verification tool (not a project dependency): Scenario 1 (create with only entreprise+poste, timed) PASS at 375px (308ms) and 1440px (232ms), both far under the 30s NFR-001 budget. Scenario 2 (complete optional fields after creation, PATCH) PASS at both widths, no data loss. Scenario 3 (status change from list in 2 interactions max, historique grows to 2 entries) PASS at both widths. Scenario 4 (direct jump non-terminal -> terminal REFUSE) PASS at both widths. Scenario 5 (historique never lost across further changes, 4 entries retained) PASS at both widths. NFR-002 checked via document.documentElement.scrollWidth <= clientWidth (no horizontal scroll) on /candidatures, /candidatures/nouvelle and /candidatures/[id] at 375px and 1440px, plus full-page screenshots visually reviewed for overlap - all clean.
- 2026-07-23T17:19:32Z – claude:sonnet:frontend-freddy:implementer – shell_pid=35960 – Ready for review: 3 pages implemented (nouvelle/liste/detail), consuming WP02 API only. tsc --noEmit and npm run build clean. T014 quickstart verified via real Chromium at 375px/1440px, Scenario 1 timed well under 30s.
- 2026-07-24T13:06:16Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=73533 – Started review via action command
- 2026-07-24T13:08:39Z – user – shell_pid=73533 – Review passed: creation form requires only entreprise+poste (noValidate + server-side 400 check, optional fields under <details> disclosure); status selector renders all 7 statuses flatly with no sequence-implying order and fires POST /statut on single onChange (1 interaction, 2 total from list per NFR-003); history list is read-only (no edit/delete affordance/handlers); UI calls only /api/candidatures* via fetch, zero prisma/candidature-service imports in src/app/candidatures/**; CSS is mobile-first with %/1fr/flex-wrap layout and one 640px breakpoint, no fixed-width tables; WP03 commit a4812c8d touches only owned_files scope (src/app/candidatures/**); tsc --noEmit clean; T014 Activity Log entries consistent with code (scenario 4's 'REFUSE' refers to the Refusé terminal status per quickstart.md, not a rejected transition).
