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
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "18633"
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
- 2026-07-27T15:41:29Z – claude:sonnet:frontend-freddy:implementer – shell_pid=16329 – Assigned agent via action command
- 2026-07-27T16:05:00Z – claude:sonnet:frontend-freddy:implementer – T010/T011/T012 implemented. Confirmed `src/app/candidatures/page.tsx` and `[id]/page.tsx` are Client Components (`"use client"`, `useState`/`useEffect` fetch against `/api/candidatures*`) — unchanged from the `relances-candidatures-01KYHV1Q` finding, so `/entretiens` (T010) was built the same way (client-side fetch of `GET /api/entretiens`) rather than as a Server Component. Created `src/app/candidatures/_lib/entretien.ts` (mode labels, `formatDateHeureEntretien`, `datetime-local` conversions, shared DTOs) and imported it from both `src/app/entretiens/page.tsx` and `src/app/candidatures/[id]/page.tsx` — no duplicated mode-label/date-formatting logic. Added an "Entretiens" section to the candidature detail page: list (past+future) via `GET /api/entretiens?candidatureId=`, an always-visible add form with a radio-button mode toggle that renders only `lien` (VISIO) or `adresse` (PRESENTIEL), inline `Modifier`/`Enregistrer`/`Annuler` (PATCH) per row, and `Supprimer` (DELETE, behind a native `window.confirm`). After a successful add, both `loadEntretiens()` and `load()` (candidature) are awaited in parallel so the new entretien and the candidature's updated `statutActif` (`ENTRETIEN_PLANIFIE`) appear together without a manual reload. CSS: created `src/app/entretiens/entretiens.module.css` (list/cards for the dedicated page) and extended `src/app/candidatures/candidatures.module.css` with scoped `.entretienList/.entretienItem/.entretienMeta/.entretienActions/.modeToggle/.modeBadge/...` classes matching the existing spacing/type scale (same pattern as the `relances-candidatures-01KYHV1Q` badge extension).
- 2026-07-27T16:35:00Z – claude:sonnet:frontend-freddy:implementer – T013 manual verification (quickstart.md's 5 scenarios), performed against a running `npm run dev` instance (after `npx prisma migrate deploy` to sync the worktree's own `data/jobtrack.db`), using two independent ad hoc verification methods since no jsdom/testing-library/Playwright dependency exists in this project (consistent with `relances-candidatures-01KYHV1Q`'s finding I1): (a) direct `curl` calls against the API to seed and cross-check data, and (b) a headless-Chrome/Puppeteer session (`puppeteer-core`, installed only in the scratch/tmp verification directory via `npm install --no-save`, never added to the project's `package.json` — no new project dependency) driving the actual running app to click, type, and screenshot. Findings, per scenario:
  - **Scenario 1 (visio + statut change)**: created candidature "Acme Corp / Developpeur Frontend" (id 1), added a VISIO entretien (future date, lien filled) via the UI form. Verified via `GET /api/candidatures/1`: `statutActif` flipped from `CANDIDATURE_ENVOYEE` to `ENTRETIEN_PLANIFIE` immediately, with a new `historique` entry. `/entretiens` then listed the entretien with entreprise "Acme Corp", poste "Developpeur Frontend", formatted date/heure ("29/07/2026 15:49"), and a clickable "Rejoindre la visio" link (`<a href="https://meet.example.com/abc" target="_blank">`). PASS at both 375px and 1440px (screenshots taken via Puppeteer `page.screenshot`, confirmed `document.documentElement.scrollWidth === clientWidth` at both widths — no horizontal overflow).
  - **Scenario 2 (second entretien, différent mode)**: added a second, later-dated PRESENTIEL entretien (adresse "12 rue de la Paix, Paris") to the same candidature via the detail page's mode toggle (clicked "Présentiel" radio — confirmed via Puppeteer that this correctly swapped the visible field: `#new-adresse` appeared, `#new-lien` was removed from the DOM). Both entretiens coexisted with distinct info; `/entretiens` showed both, sorted ascending (29/07 before 01/08). PASS.
  - **Scenario 3 (entretien passé)**: created a second candidature "Beta SAS / Backend Engineer" (id 2) with a VISIO entretien dated 3 days in the past. Confirmed via `GET /api/entretiens` (transverse) that it does **not** appear (only the two Acme Corp entretiens listed); confirmed via `GET /api/entretiens?candidatureId=2` and the rendered detail page that it **does** appear in that candidature's own "Entretiens" section, with mode/date/lien all correctly shown. PASS at 375px (screenshot `candidature2-375.png`) and 1440px.
  - **Scenario 4 (modifier + supprimer)**: via Puppeteer, clicked "Modifier" on Acme Corp's first entretien, changed its date/heure via the inline edit form, clicked "Enregistrer" — `PATCH /api/entretiens/1` returned 200, and a subsequent fresh page load confirmed the persisted new date (`15/08/2026 11:00`, matching `GET /api/entretiens?candidatureId=1`). Then clicked "Supprimer" on the second Acme Corp entretien — a native `confirm("Supprimer cet entretien ?")` dialog appeared (accepted programmatically), `DELETE /api/entretiens/2` returned 204, the item disappeared from both the detail page and `/entretiens`, and the candidature's status badge remained "Entretien planifié" (unchanged by the deletion, per spec.md Assumptions). PASS.
  - **Scenario 5 (validation mode/lien/adresse)**: attempted to submit the add form with mode "Présentiel" and the `adresse` field left empty — the browser's native HTML5 `required` constraint blocked submission client-side with the message "Veuillez renseigner ce champ." (`el.validationMessage`), confirming the UI enforces the FR-002 XOR rule itself (mode toggle only exposes the relevant field, and that field is `required`) rather than relying solely on the API's 400 response. PASS.
  - **Empty state**: after deleting all upcoming entretiens via the API, reloaded `/entretiens` at 375px — rendered "Aucun entretien à venir pour l'instant." inside a dashed empty-state box with a "Voir mes candidatures" CTA, not a blank page (screenshot `entretiens-empty-375.png`). PASS.
  - **NFR-002 interaction count (explicit measurement)**: using Puppeteer against the candidature detail page (`/candidatures/2`), filled the add form's `dateHeure` (via a React-compatible native-setter `dispatchEvent("input")`, since typing does not count as a discrete interaction per the WP's own example "open form + submit = 2") and `lien` fields, then measured exactly **1 discrete click** — clicking "Ajouter l'entretien" — before the entretien appeared (`GET /api/entretiens?candidatureId=2` count went from 1 to 2, `POST /api/entretiens` returned 201). This is below the NFR-002 budget of ≤ 2 interactions because the add form is permanently visible on the page (no "open form" step is needed at all, unlike the "open form + submit" = 2 baseline example in the WP prompt) — verified count: **1 interaction**, PASS (budget: ≤ 2).
  - **Responsive check (NFR-001)**: at 375px, all of `/entretiens`, the candidature detail page's status/details/history/entretiens sections, the entretien list items, and both the add and inline-edit forms wrap correctly with no horizontal scroll (`document.documentElement.scrollWidth === document.documentElement.clientWidth === 375` measured via Puppeteer on every page checked: `/entretiens`, `/candidatures/1`, `/candidatures/2`). At 1440px, content stays within the existing `max-width: 48rem`/`repeat(auto-fill, minmax(...))` layout already used by the candidatures pages — the entretien cards on `/entretiens` form a 2-up grid, and the detail page's entretiens section remains a readable single column, consistent with the rest of that page (no awkward full-width stretch). Note: an initial pass using Chrome's classic `--headless --screenshot` CLI flag produced misleading screenshots that appeared to show horizontal overflow (text clipped at the image edge) on **both** the new `/entretiens` page and the pre-existing, previously-approved `/candidatures` list page — cross-checking with Puppeteer's `page.screenshot()` (CDP-synced, not the CLI flag) and `document.documentElement.scrollWidth` showed no actual overflow on either page, confirming this was a known artifact of the CLI screenshot flag's viewport handling, not a real regression; recorded here so a future check does not re-flag it.
  - Full regression: `npx vitest run` → 44/44 tests passed (8 files); `npx tsc --noEmit` → clean, no errors; `npm run build` → compiled successfully, `/entretiens` and `/candidatures/[id]` both listed as routes in the build output.
- 2026-07-27T16:01:22Z – claude:sonnet:frontend-freddy:implementer – shell_pid=16329 – Ready for review: /entretiens page + candidature detail entretiens section implemented, manual verification of all 5 quickstart scenarios done (NFR-002 = 1 interaction), tests/tsc/build all clean.
- 2026-07-27T16:04:52Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=18633 – Started review via action command
- 2026-07-27T16:08:03Z – user – shell_pid=18633 – Review passed: shared _lib/entretien.ts (mode labels, formatDateHeureEntretien, datetime-local converters) is imported by both src/app/entretiens/page.tsx and src/app/candidatures/[id]/page.tsx with zero duplicated logic (verified by grep, only these 2 call sites). Add-entretien form enforces exactly one of lien/adresse at the UI level: newMode==='VISIO' conditionally renders only the lien input (required) else only adresse (required), and the POST body sets the non-matching field to undefined - real defense-in-depth on top of the WP02 service-layer XOR check (validateModeCoherence), not reliance on the 400 alone. Scope: WP03 commit (57ba359) touches exactly the 5 expected files; package.json/package-lock.json diff against mission base is empty, confirming no stray puppeteer-core or other dependency was committed; no prisma/migration/API-route changes in this WP; no notification/calendar keywords found. NFR-002 interaction count: verified plausible - the add form has no show/hide state (grep of component state confirms no 'showAddForm' or similar toggle), it renders unconditionally under the 'Ajouter un entretien' heading, so the implementer's claim of 1 interaction (submit click only, typing not counted per the WP's own example) is consistent with the actual JSX, comfortably under the NFR-002 budget of <=2. Responsive/no-overflow claim: spot-checked CSS myself - .input/.textarea/.select use width:100%+box-sizing:border-box, .card/.entretienItem use min-width:0, long free-text (lien/adresse) uses overflow-wrap:anywhere, mode toggle and meta rows use flex-wrap, grid uses repeat(auto-fill,minmax(17rem,1fr)) for the >=640px case - this is a real, already-proven responsive pattern reused from the approved candidatures page, not an unverified assertion, so the 'CLI screenshot false alarm vs Puppeteer scrollWidth check' explanation is plausible and the underlying CSS supports the no-overflow claim. Independently ran npx vitest run (44/44 passed, 8 files), npx tsc --noEmit (clean), and npm run build (compiled successfully, /entretiens and /candidatures/[id] both listed as routes) myself - all green. All 3 WPs for this mission are now approved.
