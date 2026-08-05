---
work_package_id: WP01
title: Logique de filtrage (fonction pure)
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-006
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
phase: Phase 1 - Domain logic
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "10878"
history:
- at: '2026-07-30T11:17:29Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/lib/
create_intent:
- src/lib/candidature-filters.ts
- tests/unit/candidature-filters.test.ts
execution_mode: code_change
owned_files:
- src/lib/candidature-filters.ts
- tests/unit/candidature-filters.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Logique de filtrage (fonction pure)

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

This work package delivers the entire domain-logic core of the "Recherche et
filtre des candidatures" mission: a single, pure, well-tested function that
combines three filter criteria (entreprise, statut multi-sélection, plage de
dates) with AND semantics. Work Package WP02 (filter UI on the candidatures
list page) imports this function directly — it does not reimplement or
duplicate any part of the filtering logic.

Success means:
- `filtrerCandidatures(candidatures, filtres)` exists, matches the exact
  signature in `data-model.md`, and is a pure function (no side effects, no
  network/Prisma access, never mutates its input array).
- Each of the three filter criteria behaves exactly per `data-model.md`'s
  rules (FR-001, FR-002, FR-003), including the documented edge cases.
- The three criteria combine with AND/intersection semantics (FR-004): a
  candidature must satisfy every *active* criterion to appear in the result.
  An inactive criterion (empty search, empty status set, both dates unset)
  imposes no restriction on its own.
- Calling with no active filters returns the input list unchanged (FR-006's
  "reset" semantics reduce to this at the pure-function level — WP02 is
  responsible for actually clearing its filter state).
- Unit tests lock in every rule above plus the edge cases from `spec.md`'s
  Edge Cases section.

## Context & Constraints

- Read `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/spec.md`
  (Requirements, Edge Cases), `plan.md` (IC-01), and `data-model.md` (the
  exact `FiltresCandidature` interface and `filtrerCandidatures` signature —
  **use it verbatim, do not invent a different shape**) before writing any
  code.
- This mission extends the existing `candidatures-01KY7EF3` mission — reuse
  its `Statut` type and existing candidature shape as-is. **Do not** modify
  `prisma/schema.prisma` or create any migration — this is a pure,
  entirely-client-side, in-memory filter over data already fetched by the
  existing `GET /api/candidatures` (C-002, C-003 in `spec.md`).
- Follow the existing code convention from
  `src/app/candidatures/_lib/relance.ts` and
  `src/app/candidatures/_lib/statut.ts` (small, dependency-free TypeScript
  modules) — but place this new module at `src/lib/candidature-filters.ts`
  (repository-level `src/lib/`, matching `src/lib/candidature-service.ts`
  and `src/lib/dashboard-service.ts`), per `plan.md`'s Project Structure —
  **not** under `src/app/candidatures/_lib/`.
- The candidature type this function operates on needs `dateCandidature`
  (string in `"YYYY-MM-DD"` format, or `null`) in addition to the fields
  already used elsewhere (`id`, `entreprise`, `statutActif`, `historique`).
  Define a local type/interface for this in `candidature-filters.ts` (e.g.
  `CandidatureFiltrable`) with just the fields this function actually reads
  (`entreprise`, `statutActif`, `dateCandidature`) — do not import or depend
  on WP02's `CandidatureListItem` (that would create a circular/backwards
  dependency; WP02 depends on WP01, never the reverse).

## Subtasks & Detailed Guidance

### Subtask T001 – `FiltresCandidature` interface + squelette de `filtrerCandidatures`

- **Purpose**: Establish the exact contract WP02 will import against, before
  filling in the filtering rules.
- **Steps**:
  1. Create `src/lib/candidature-filters.ts`.
  2. Define and export the type this function filters over:
     ```ts
     export interface CandidatureFiltrable {
       entreprise: string;
       statutActif: string;
       dateCandidature: string | null; // "YYYY-MM-DD" ou null
     }
     ```
  3. Define and export `FiltresCandidature` **exactly** as specified in
     `data-model.md`:
     ```ts
     export interface FiltresCandidature {
       recherche: string;
       statuts: string[];
       dateDebut: string | null;
       dateFin: string | null;
     }
     ```
  4. Declare the exported function signature:
     ```ts
     export function filtrerCandidatures<T extends CandidatureFiltrable>(
       candidatures: T[],
       filtres: FiltresCandidature
     ): T[]
     ```
     Using a generic `T extends CandidatureFiltrable` (rather than the bare
     interface) lets WP02 pass its richer `CandidatureListItem[]` straight
     through and get back the same richer type filtered — no mapping/casting
     needed at the call site.
  5. Leave the body as `return candidatures;` for now — T002-T005 fill in the
     real logic incrementally.
- **Files**: `src/lib/candidature-filters.ts` (new, ~20 lines at this stage)
- **Parallel?**: No — everything else in this WP builds on this shape.
- **Notes**: Do not add a `default` export — match the named-export
  convention already used by `candidature-service.ts` and `relance.ts`.

### Subtask T002 – Filtre entreprise (FR-001)

- **Purpose**: Let the user find a candidature by partial, case-insensitive
  company name match.
- **Steps**:
  1. In `filtrerCandidatures`, compute `const recherche = filtres.recherche.trim().toLowerCase();`
     once, before filtering.
  2. If `recherche === ""` (covers both a genuinely empty string and a
     whitespace-only string, per the Edge Cases in `spec.md`), this
     criterion imposes no restriction — every candidature passes it.
  3. Otherwise, a candidature passes this criterion iff
     `candidature.entreprise.toLowerCase().includes(recherche)`.
- **Files**: `src/lib/candidature-filters.ts`
- **Parallel?**: No — builds on T001's skeleton; independent in content from
  T003/T004 (different field), but keep them in one incremental sequence in
  this same file for a single coherent function body.
- **Notes**: Do not use a regex or fuzzy-match library — `String.includes`
  after lower-casing both sides is the entire requirement (see
  `spec.md` Assumptions: "pas de recherche floue/tolérante aux fautes de
  frappe").

### Subtask T003 – Filtre statut multi-sélection (FR-002)

- **Purpose**: Let the user restrict the list to one or more statuses at
  once (union between checked statuses).
- **Steps**:
  1. If `filtres.statuts.length === 0`, this criterion imposes no
     restriction — every candidature passes it (an empty selection means
     "all statuses", per `data-model.md` and the Acceptance Scenarios in
     `spec.md` User Story 2).
  2. Otherwise, a candidature passes this criterion iff
     `filtres.statuts.includes(candidature.statutActif)`.
- **Files**: `src/lib/candidature-filters.ts`
- **Parallel?**: No — same function body as T002/T004.
- **Notes**: This is a union across the *checked* statuses (a candidature
  needs only one of them to match), not an intersection — do not confuse
  this with the AND combination *between* the three different criteria
  (recherche/statuts/dates), which is T005's job.

### Subtask T004 – Filtre plage de dates (FR-003)

- **Purpose**: Let the user restrict the list to candidatures applied for
  within a date range, with independently-optional start/end bounds.
- **Steps**:
  1. This criterion is only active if `filtres.dateDebut !== null ||
     filtres.dateFin !== null`. If both are `null`, it imposes no
     restriction — every candidature passes it.
  2. If the criterion is active and `candidature.dateCandidature === null`,
     the candidature **fails** this criterion (excluded) — per `spec.md`
     Edge Cases and `data-model.md`: a candidature with no application date
     can never be evaluated as belonging to a range.
  3. Otherwise, compare `candidature.dateCandidature` (already a
     `"YYYY-MM-DD"` string) directly as a string against `filtres.dateDebut`
     and/or `filtres.dateFin` (also `"YYYY-MM-DD"` or absent) — ISO-8601
     date-only strings of the same fixed format compare correctly with plain
     string `>=`/`<=`, no `Date` parsing needed:
     - Passes the start bound iff `filtres.dateDebut === null ||
       candidature.dateCandidature >= filtres.dateDebut`.
     - Passes the end bound iff `filtres.dateFin === null ||
       candidature.dateCandidature <= filtres.dateFin`.
     - Passes the criterion overall iff both bounds pass (bornes incluses).
  4. An inverted range (`dateFin < dateDebut`) needs **no special-case
     code** — it falls out naturally: no `dateCandidature` value can be both
     `>= dateDebut` and `<= dateFin` when `dateFin < dateDebut`, so the
     result is an empty set with no error thrown. Do not add an explicit
     "if inverted, return []" branch; verify the natural behavior with a
     test instead (T006).
- **Files**: `src/lib/candidature-filters.ts`
- **Parallel?**: No — same function body as T002/T003.
- **Notes**: Do not convert to `Date` objects for this comparison — string
  comparison on `"YYYY-MM-DD"` is simpler, avoids timezone pitfalls, and is
  exactly what `data-model.md` implies by keeping the field as a plain
  string end-to-end.

### Subtask T005 – Combinaison ET + identité si aucun filtre (FR-004, FR-006)

- **Purpose**: Make the three criteria composable — a candidature must
  satisfy all *active* criteria simultaneously — and guarantee a no-op when
  nothing is filtered.
- **Steps**:
  1. Implement `filtrerCandidatures` as a single `.filter(...)` over the
     input array, where the predicate is the logical AND of the three
     per-item checks from T002/T003/T004.
  2. This naturally satisfies FR-006's "no active filter = full list": if
     all three criteria are inactive, every candidature passes all three
     checks, so `.filter` returns a new array containing every element (not
     the same array reference, but an equivalent one) — do not special-case
     "no filters" to `return candidatures` directly, since that would
     diverge from the generic-array-copy behavior and is unnecessary; the
     natural `.filter` result already satisfies the identity requirement in
     content, which is what the tests (T006) will assert.
  3. Confirm the input array itself is never mutated (only `.filter`,
     `.includes`, `.toLowerCase`, `.trim` are used — none of these mutate).
- **Files**: `src/lib/candidature-filters.ts` (final size ~50-70 lines
  including T001-T005)
- **Parallel?**: No — this is the integration point of T002-T004.
- **Notes**: Keep the function a single readable `.filter` call with one
  boolean expression (or three short named helper predicates called from
  it) — do not build three separate intermediate arrays and intersect them,
  which would be needlessly less efficient and harder to read.

### Subtask T006 – Tests unitaires (FR-001 à FR-004, FR-006, edge cases)

- **Purpose**: Lock in every filtering rule and the edge cases explicitly
  called out in `spec.md`, so a future change cannot silently break them.
- **Steps**:
  1. Create `tests/unit/candidature-filters.test.ts` using Vitest — pure
     unit tests, no Prisma/database needed (construct plain
     `CandidatureFiltrable`-shaped objects by hand, mirroring the style of
     `tests/unit/relance.test.ts`).
  2. Cover at minimum these cases (mirroring the Acceptance Scenarios in
     `spec.md`):
     - **Entreprise** (US1): "Acme Corp", "Beta Inc", "Acme Software" with
       `recherche: "acme"` → only the two Acme entries pass, case-insensitive
       (try `"ACME"` too). Empty `recherche` and whitespace-only `recherche:
       "   "` → all pass (both must behave identically).
     - **Statut** (US2): mixed statuses, `statuts: ["REFUSE"]` → only
       `REFUSE` entries pass. `statuts: ["ENTRETIEN_PLANIFIE",
       "ENTRETIEN_PASSE"]` → union of both, not intersection (at least one
       candidature of each status must be present in the fixture to prove
       this isn't accidentally an AND). `statuts: []` → all pass.
     - **Plage de dates** (US3): candidatures with varied
       `dateCandidature` values plus one with `dateCandidature: null`. Only
       `dateDebut` set → excludes earlier dates and the `null` one. Both
       `dateDebut`/`dateFin` set → only the in-range dates, `null` excluded.
       Inverted range (`dateFin` before `dateDebut`) → empty result, no
       thrown error. Both `null` → all pass (including the `null`-date
       candidature — the date criterion is inactive, so it shouldn't be
       excluded on that basis).
     - **Combinaison** (US4, FR-004): `recherche` + `statuts` both active
       simultaneously → intersection of the two (a candidature matching only
       one of the two criteria must be excluded).
     - **Aucun filtre** (FR-006): all four filter fields at their
       inactive/empty defaults → result has the same length and same items
       as the input (assert on content, e.g. via `toEqual`, not just length).
  3. Also assert the function does not mutate its input: capture a
     reference/copy of the input array before calling, call
     `filtrerCandidatures`, then confirm the original array/objects are
     unchanged.
- **Files**: `tests/unit/candidature-filters.test.ts` (new, ~150-200 lines)
- **Parallel?**: No — depends on T001-T005 existing.
- **Notes**: Do not reach for Prisma or the test database here — this
  mirrors `relance.test.ts`'s pure-object approach exactly. Run
  `npx vitest run tests/unit/candidature-filters.test.ts` before marking
  this subtask done.

## Test Strategy

- Vitest for `tests/unit/candidature-filters.test.ts` (see T006) — pure unit
  tests, no database fixture needed.
- Command to run: `npx vitest run tests/unit/candidature-filters.test.ts`
- No integration or UI tests belong in this work package — those are WP02's
  responsibility (this mission has no new API route to integration-test —
  see `plan.md`, "Pas de dossier `contracts/`").

## Risks & Mitigations

- **Risk**: Confusing the union-within-statuts semantics (T003) with the
  AND-across-criteria semantics (T005), e.g. accidentally requiring a
  candidature to match *every* checked status instead of *any* of them.
  **Mitigation**: T006's multi-status test case exists specifically to catch
  this — do not skip or weaken it.
- **Risk**: Treating a whitespace-only search string as a non-empty search
  (would incorrectly exclude every candidature whose name doesn't literally
  contain spaces).
  **Mitigation**: T006's whitespace-only test case exists specifically to
  catch this; always `.trim()` before checking emptiness.
- **Risk**: Throwing or special-casing an inverted date range instead of
  letting it naturally resolve to an empty result.
  **Mitigation**: T006's inverted-range test asserts an empty array, not a
  thrown error.
- **Risk**: Excluding a `dateCandidature: null` candidature even when the
  date criterion is entirely inactive (both bounds `null`).
  **Mitigation**: T006's "both null" test case includes a `null`-date
  candidature in the expected passing set.

## Review Guidance

- Confirm `filtrerCandidatures` never mutates its input array or the
  candidature objects within it.
- Confirm the three criteria combine with AND/intersection semantics, while
  the status list itself is a union (re-read T003 vs T005 if unclear — this
  is the single most likely point of confusion for this WP).
- Confirm the whitespace-only search and the whitespace-`trim` edge case are
  both actually exercised by a test, not just implemented and assumed
  correct.
- Confirm the inverted date range is exercised by a test expecting an empty
  array with no thrown error, not just implemented.
- Confirm no Prisma import, no `prisma/schema.prisma` change, and no
  database access anywhere in `candidature-filters.ts` or its test file.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-30T11:17:29Z – system – Prompt created.
- 2026-07-30T12:01:51Z – claude:sonnet:node-norris:implementer – shell_pid=9851 – Assigned agent via action command
- 2026-07-30T12:05:01Z – claude:sonnet:node-norris:implementer – shell_pid=9851 – Ready for review
- 2026-07-30T12:05:52Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=10878 – Started review via action command
- 2026-07-30T12:08:35Z – user – shell_pid=10878 – Verified: filtrerCandidatures<T> and FiltresCandidature/CandidatureFiltrable match data-model.md exactly. All 3 criteria (entreprise substring/case-insensitive with trim, statut union, date range inclusive with null-exclusion) implemented via single .filter with AND combination; no mutation (only filter/includes/toLowerCase/trim used). 14/14 new tests pass, 95/95 full suite pass, tsc --noEmit clean. Only src/lib/candidature-filters.ts and tests/unit/candidature-filters.test.ts touched; no prisma/schema.prisma or package.json changes. Confirmed real tests (not synthetic) for: union-vs-intersection multi-status (distinct fixtures per status), whitespace-only search (explicit '   ' case), inverted date range (explicit not.toThrow + empty array assertion), and no-mutation (deep-copy comparison before/after). No Prisma import found. Anti-pattern checklist: PASS on all items; dead-code item is N/A at this phase since WP02 (which imports this function) is a separate not-yet-done dependent WP by design.
