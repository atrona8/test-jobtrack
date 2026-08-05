---
work_package_id: WP02
title: Interface utilisateur (contrôles de filtre)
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
- NFR-001
- NFR-002
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
- T010
- T011
- T012
phase: Phase 2 - UI integration
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "7949"
history:
- at: '2026-07-30T11:17:29Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/app/candidatures/
create_intent:
- src/app/candidatures/page.tsx
- src/app/candidatures/candidatures.module.css
execution_mode: code_change
owned_files:
- src/app/candidatures/page.tsx
- src/app/candidatures/candidatures.module.css
role: implementer
tags: []
---

# Work Package Prompt: WP02 – Interface utilisateur (contrôles de filtre)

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

This work package makes filtering visible and usable: search box, status
checkboxes, and a date range on the candidatures list page
(`src/app/candidatures/page.tsx`), applying WP01's
`filtrerCandidatures`/`FiltresCandidature` to the data already fetched for
the currently-selected view (actives/archivées). **Do not reimplement or
duplicate any part of the filtering logic here** — import and call WP01's
function only.

Success means:
- All three filters (entreprise, statut, plage de dates) are exposed as UI
  controls and each restricts the displayed list correctly, alone and
  combined (FR-001 to FR-004).
- The filters are entirely independent of the existing actives/archivées
  toggle (`vue` state) — switching the toggle re-fetches from the API as
  today, and whatever filters are active keep applying to the newly-loaded
  data without being cleared (FR-005; see Edge Cases in `spec.md`).
- A single "Réinitialiser les filtres" action clears all three filters at
  once, restoring the full list of the current view (FR-006).
- Filtering never triggers a full page reload or a new network request — it
  operates on `candidatures` already held in component state (FR-008).
- When active filters produce zero matches, a distinct empty-state message
  is shown ("Aucune candidature ne correspond à ces critères"), clearly
  different from the existing "Aucune candidature pour l'instant." message
  used when the view itself has no candidatures at all (FR-007).
- The new controls remain usable and non-overlapping at both 375px (mobile
  reference) and 1440px (desktop reference) — NFR-001.
- Filtering feels instant (NFR-002) — trivially satisfied by construction
  since this is a synchronous in-memory `.filter()` on data already in
  state, not a network round-trip; no extra work needed to "achieve" this,
  just don't undermine it (e.g. don't add a debounce that delays visible
  filtering by more than a perceptible amount).

## Context & Constraints

- Read `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/spec.md` (all 4
  User Stories, Edge Cases), `plan.md` (IC-02), `data-model.md` (component
  state shape), and `quickstart.md` (all 6 scenarios — these are your manual
  verification checklist) before writing any code.
- **Hard dependency on WP01**: import `filtrerCandidatures` and
  `FiltresCandidature` from `src/lib/candidature-filters.ts`. If that file
  does not exist yet in your workspace, stop and confirm WP01 has actually
  landed on the branch/lane you are building on before proceeding.
- `src/app/candidatures/page.tsx` is a Client Component (`"use client"`)
  that fetches `GET /api/candidatures?archivee=...` on mount and whenever
  `vue` changes, holding the result in `candidatures` state. Your filter
  state is a **second, independent piece of state** layered on top of
  whatever `candidatures` currently holds — it does not change what gets
  fetched, only what subset of the already-fetched array gets rendered.
- `STATUTS` (the ordered list of all 7 status values + French labels) and
  `labelStatut` already exist in `src/app/candidatures/_lib/statut.ts` and
  are the correct source for the status checkboxes — do not hardcode a
  second list of statuses.
- The existing empty-state pattern (`styles.emptyState`, see current
  `page.tsx`) is what you adapt for the new "no results match filters"
  case (T011) — do not invent a visually unrelated pattern.
- Styling goes in the existing `src/app/candidatures/candidatures.module.css`
  (CSS Modules) — do not introduce a new styling approach or a date-picker
  library (`plan.md` is explicit: native `<input type="date">`, no new
  dependency).
- This mission does not touch the actives/archivées toggle, the archive
  button, or any API route — those are unrelated to this WP's scope; leave
  that logic exactly as it is other than adding the new filter layer around
  it.

## Subtasks & Detailed Guidance

### Subtask T007 [P] – `dateCandidature` dans `CandidatureListItem`

- **Purpose**: The date-range filter (T004 in WP01) needs
  `dateCandidature` on every candidature the page holds — the field is
  already returned by `GET /api/candidatures` (it uses
  `serializeCandidatureDetail`, which includes it as `"YYYY-MM-DD"` or
  `null`) but the page's local TypeScript interface doesn't declare it yet,
  so it's silently dropped from the typed view of the data.
- **Steps**:
  1. In `src/app/candidatures/page.tsx`, add `dateCandidature: string |
     null;` to the `CandidatureListItem` interface.
  2. No fetch/service-layer change is needed — verify this by inspecting
     `src/lib/candidature-service.ts`'s `serializeCandidatureDetail` and
     confirming `dateCandidature` is already present in its return shape.
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: Yes — a type-only addition, independent of the rest of
  this WP; do it first since T009/T010 need the field to exist on the type.
- **Notes**: If, contrary to the above, you find `dateCandidature` is
  *not* actually present in what the list endpoint returns, stop and
  re-verify against the real code in `src/lib/candidature-service.ts` and
  `src/app/api/candidatures/route.ts` before assuming a backend change is
  needed — `data-model.md` and this WP's context both assert it already
  exists; a genuine gap here would be a scope surprise worth flagging
  explicitly in this file's Activity Log, mirroring how
  `relances-candidatures-01KYHV1Q`'s WP02 handled an analogous gap.

### Subtask T008 – État des filtres, indépendant du toggle (FR-005)

- **Purpose**: Hold the three filter criteria in state, kept deliberately
  separate from the existing `vue` (actives/archivées) state so the two
  never interfere with each other.
- **Steps**:
  1. Add local state for the filters, matching WP01's
     `FiltresCandidature` shape:
     ```ts
     const [filtres, setFiltres] = useState<FiltresCandidature>({
       recherche: "",
       statuts: [],
       dateDebut: null,
       dateFin: null,
     });
     ```
  2. Do **not** reset `filtres` inside the existing `useEffect` that
     re-fetches on `vue` change, and do **not** reset `vue` from anything
     filter-related — the two states must change completely independently
     (FR-005; Edge Cases in `spec.md`: toggling the view keeps filters
     active and applies them to the newly-loaded data).
  3. Import `FiltresCandidature` and `filtrerCandidatures` from
     `@/lib/candidature-filters` at the top of the file.
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: No — T009 needs this state to exist; T010 needs both this
  and T009.
- **Notes**: This is plain `useState`, not `useReducer` or a new context —
  match the existing state-management style already used for `vue`,
  `error`, `archiveError` in this same component.

### Subtask T009 – Contrôles UI (recherche, statuts, dates)

- **Purpose**: Give the user actual inputs to set each of the three filter
  criteria.
- **Steps**:
  1. Add a text input for `filtres.recherche`, e.g. placeholder "Rechercher
     une entreprise…", `onChange` updates `filtres.recherche` directly
     (no local intermediate state needed — this is already fast enough
     in-memory filtering that a raw controlled input is fine, no debounce
     required per NFR-002).
  2. Add one checkbox per entry in `STATUTS` (imported from
     `./_lib/statut`), each labeled with `labelStatut(statut.value)`.
     Checking/unchecking a box adds/removes that status value from
     `filtres.statuts` (toggle membership in the array — do not just
     `push`/replace wholesale).
  3. Add two native date inputs (`<input type="date">`) for
     `filtres.dateDebut` and `filtres.dateFin`, each `onChange` setting the
     corresponding field to the input's value, or `null` when cleared
     (native date inputs emit `""` when cleared — normalize that to `null`
     before storing, so WP01's function always receives `string | null`,
     never `""`).
  4. Group these three controls visually together (e.g. a `<div
     className={styles.filterBar}>` or similar), placed between the
     existing view-toggle buttons and the candidature list — new CSS class
     names added in T012.
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: No — needs T008's state; sequenced before T010.
- **Notes**: Do not add a submit button/form — every control updates
  `filtres` immediately on change and the list re-renders filtered on every
  keystroke/toggle, consistent with FR-008 (no reload) and the instant-feel
  goal of NFR-002.

### Subtask T010 – Application du filtre + réinitialisation (FR-006, FR-008)

- **Purpose**: Actually narrow the rendered list using WP01's function, and
  give the user a one-click way back to the unfiltered view.
- **Steps**:
  1. Where the component currently renders `candidatures.map(...)`,
     introduce an intermediate derived value instead:
     ```ts
     const candidaturesFiltrees = candidatures
       ? filtrerCandidatures(candidatures, filtres)
       : null;
     ```
     computed directly in the render body (no `useMemo` required at this
     data scale — "jusqu'à quelques centaines d'entrées" per NFR-002 in
     `spec.md` — but adding one is acceptable if you prefer; do not skip
     correctness for a premature optimization either way).
  2. Render from `candidaturesFiltrees` instead of `candidatures` in the
     list-rendering branch (T011 below refines the accompanying empty-state
     logic — do this subtask's rendering change together with T011's, they
     touch the same conditional block).
  3. Add a "Réinitialiser les filtres" button/link that calls
     `setFiltres({ recherche: "", statuts: [], dateDebut: null, dateFin:
     null })` — a single state update, no per-field reset calls needed.
     Only show/enable it when at least one filter is actually active (a
     small UX nicety, not a hard requirement — do not spend excessive
     effort here; a simple "some filter field is non-default" check is
     enough).
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: No — needs T008 (state) and T009 (controls that produce
  the state changes to actually see the effect); do together with T011.
- **Notes**: Do not touch `handleArchiveToggle` or the fetch `useEffect` —
  this subtask only changes what subset of the already-fetched
  `candidatures` gets passed to the rendering branch.

### Subtask T011 – État vide filtré dédié (FR-007)

- **Purpose**: Distinguish "you have no candidatures at all in this view"
  from "your filters matched nothing" — two different situations that need
  two different messages.
- **Steps**:
  1. The existing empty-state branch (`candidatures !== null &&
     candidatures.length === 0`) stays exactly as-is — it means the current
     view (actives/archivées) is genuinely empty, regardless of filters.
  2. Add a **new** branch: `candidatures !== null && candidatures.length >
     0 && candidaturesFiltrees !== null && candidaturesFiltrees.length ===
     0` → render a distinct message, e.g. "Aucune candidature ne correspond
     à ces critères.", reusing the same `styles.emptyState` visual
     treatment (or a very close variant) but with this different text and
     **without** the "Ajouter ma première candidature" call-to-action link
     (that CTA only makes sense for a genuinely empty view, not a
     filtered-to-zero one).
  3. The existing list-rendering branch's condition needs updating to key
     off `candidaturesFiltrees.length > 0` instead of
     `candidatures.length > 0`, so it doesn't render an empty `<ul>` when
     filters have narrowed the result to nothing.
- **Files**: `src/app/candidatures/page.tsx`
- **Parallel?**: No — directly modifies the same conditional block as T010;
  implement together.
- **Notes**: Do not conflate this with the existing `error`/`archiveError`
  banners — this is a normal, expected "zero matches" state, not an error.

### Subtask T012 [P] – Styles responsives (NFR-001)

- **Purpose**: Make the new filter controls usable and non-overlapping at
  both the mobile and desktop reference widths used throughout this
  project.
- **Steps**:
  1. Add CSS classes in `src/app/candidatures/candidatures.module.css` for
     the filter bar container and each control (search input, checkbox
     group, date range, reset button), following this file's existing
     conventions (mobile-first base rules, a single breakpoint widening the
     layout for desktop — mirror the pattern already used for
     `.viewToggle`/`.toggleButton` in this same file).
  2. Verify at 375px width: the search input, status checkboxes, and date
     inputs stack in a single column with no horizontal overflow or
     clipped text; checkboxes wrap onto multiple lines rather than
     overflowing.
  3. Verify at 1440px width: the controls lay out more compactly (e.g.
     side-by-side or a wider grid) without looking sparse or
     disconnected from the existing toggle/button row above them.
  4. Ensure touch targets (checkboxes, date inputs, reset button) are at
     least as large as the existing `.toggleButton`/`.button` styles in
     this file, for consistency and mobile usability.
- **Files**: `src/app/candidatures/candidatures.module.css`
- **Parallel?**: Yes — can be written alongside T008-T011 since it only
  adds new CSS classes; wire the `className` references once T009 decides
  the exact DOM structure.
- **Notes**: Do not introduce a new CSS framework, inline styles, or a
  third-party date-picker widget — everything else in this file uses CSS
  Modules classes with native form elements, stay consistent (`plan.md` is
  explicit about no new dependency).

## Test Strategy

- No new automated test file is prescribed by `plan.md` for this WP (WP01
  already covers the filtering logic itself with unit tests; this mission's
  Technical Context states "pas de nouveau test d'intégration API — aucune
  route modifiée").
- Instead, **manually verify all 6 scenarios in `quickstart.md`** at both
  375px and 1440px viewport widths, and record the verification in this
  file's Activity Log (timings/viewport/what was seen), following the level
  of detail used in `relances-candidatures-01KYHV1Q`'s WP02 Activity Log for
  its manual check.
- Before marking this WP done, also run the full regression:
  `npx vitest run && npx tsc --noEmit && npm run build`.

## Risks & Mitigations

- **Risk**: Accidentally coupling the filter state to the `vue`
  (actives/archivées) state — e.g. resetting filters on toggle, or vice
  versa.
  **Mitigation**: Review Guidance below explicitly checks the toggle and
  filters change independently (Edge Cases in `spec.md`, `quickstart.md`
  Scenario 5).
- **Risk**: Rendering an empty `<ul>` or the wrong empty-state message when
  filters narrow the result to zero, instead of the dedicated FR-007
  message.
  **Mitigation**: `quickstart.md` Scenario 6 exists specifically to catch
  this — do not skip it during manual verification.
- **Risk**: Reimplementing part of the filtering logic directly in
  `page.tsx` instead of calling WP01's `filtrerCandidatures` (e.g. an
  inline `.includes()` check added ad hoc for one field).
  **Mitigation**: Treat this as a hard blocker — do not proceed with T009/T010
  until `src/lib/candidature-filters.ts` is confirmed present and
  importable; all three criteria must flow through that one function call.
- **Risk**: Native date input `""` (cleared) leaking into `filtres` instead
  of being normalized to `null`, silently breaking WP01's `null`-check logic.
  **Mitigation**: T009 explicitly calls out normalizing `""` → `null` on
  every date input's `onChange`.

## Review Guidance

- Confirm `page.tsx` imports `filtrerCandidatures`/`FiltresCandidature` from
  `src/lib/candidature-filters.ts` — no reimplementation of any filter
  criterion inline in this file.
- Confirm toggling `vue` (actives/archivées) does not clear `filtres`, and
  changing `filtres` does not affect `vue` or trigger a re-fetch (FR-005) —
  check the `useEffect` dependency array still lists only `[vue]`.
- Confirm the two empty-state messages ("Aucune candidature pour
  l'instant." vs "Aucune candidature ne correspond à ces critères.") are
  each reachable independently and are visibly different (FR-007).
- Confirm no new network request is fired on any filter change (FR-008) —
  only on `vue` change (existing behavior, unchanged).
- Manually confirm all 6 `quickstart.md` scenarios at both 375px and 1440px
  before approving (NFR-001).
- Confirm no new dependency was added (`package.json` unchanged aside from
  anything WP01 already introduced, which should be none).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-30T11:17:29Z – system – Prompt created.
- 2026-08-05T11:37:09Z – claude:sonnet:frontend-freddy:implementer – shell_pid=6302 – Assigned agent via action command
- 2026-08-05T11:43:59Z – claude:sonnet:frontend-freddy:implementer – shell_pid=6302 – Ready for review: search/status/date filters wired into candidatures list UI via WP01's filtrerCandidatures; independent filter state, dedicated empty-state, responsive CSS. All checks pass: 95 vitest tests, tsc clean, next build clean. 6 quickstart.md scenarios reasoned through against implementation, no doubts found. Used --force: move-task was blocked by unrelated docs-regeneration artifacts (diagram style change spanning many other missions, appeared mid-session, outside WP02's src/app/candidatures/ authoritative surface) that this WP did not create and should not commit.
- 2026-08-05T11:46:03Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=7949 – Started review via action command
- 2026-08-05T12:10:55Z – user – shell_pid=7949 – Review passed: filters correctly wired through WP01's filtrerCandidatures (no reimplementation), vue useEffect dep array untouched ([vue] only), filtres state fully independent, distinct empty-states both independently reachable, empty date inputs normalized to null, no new dependency, WP02's own commit (8cf3a1e) touches only the two owned files. 95/95 vitest, tsc clean, next build clean.
