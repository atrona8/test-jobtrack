---
work_package_id: WP02
title: "API et intégration tableau de bord"
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-004
- FR-007
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
phase: Phase 2 - API and integration
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "17910"
history:
- at: '2026-07-28T11:09:36Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/app/api/candidatures/
create_intent:
- src/app/api/candidatures/[[]id[]]/archive/route.ts
- tests/integration/candidatures-api.test.ts
execution_mode: code_change
owned_files:
- src/app/api/candidatures/route.ts
- src/app/api/candidatures/[[]id[]]/archive/route.ts
- src/lib/dashboard-service.ts
- tests/integration/candidatures-api.test.ts
- tests/unit/dashboard-service.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP02 – API et intégration tableau de bord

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
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch, built on top of WP01's completed work (this WP depends on WP01). Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

This work package exposes WP01's `archiverCandidature`/
`desarchiverCandidature`/`listerCandidatures` filter through HTTP, and
excludes archived candidatures from the dashboard's `candidaturesActives`
count (mission `tableau-de-bord-01KYJ716`, already merged).

Success means:
- `GET /api/candidatures?archivee=true|false` filters correctly; no
  parameter (or an absent one) defaults to `archivee: false` (active only)
  at the **route** level (FR-003).
- `POST /api/candidatures/:id/archive` with `{ archivee: boolean }` toggles
  the state and returns the updated candidature; works regardless of
  `statutActif`; 400 on a malformed body; 404 on a nonexistent id.
- `dashboard-service.ts`'s `compterCandidaturesActives` excludes archived
  candidatures, in addition to the already-excluded `REFUSE`/
  `SANS_REPONSE` — and **only** this function changes; no other dashboard
  calculation is touched (C-003 of spec.md).

## Context & Constraints

Read before writing any code:
- `kitty-specs/archivage-candidatures-01KYM5C6/plan.md` (IC-02)
- `kitty-specs/archivage-candidatures-01KYM5C6/contracts/archivage-api.yaml`
  (exact response shape and contract for both endpoints)
- `src/lib/candidature-service.ts` (WP01's output — read its exports
  before writing routes; do not reimplement any logic here)
- `src/app/api/candidatures/route.ts` (existing file you are extending)
- `src/app/api/candidatures/[id]/statut/route.ts` (existing action-route
  convention to mirror exactly for the new archive route — same error
  handling shape, same `RouteContext` pattern)
- `src/lib/dashboard-service.ts` (mission tableau-de-bord-01KYJ716, already
  merged — read `compterCandidaturesActives` before touching it)

**Critical scope boundary (C-003 of spec.md, confirmed explicitly with the
user during plan discovery)**: only `compterCandidaturesActives` changes in
`dashboard-service.ts`. Do **not** modify `calculerTauxReponse`,
`compterEntretiensCetteSemaine`, `obtenirVueAujourdhui`, or
`obtenirTableauDeBord`'s composition beyond what's needed to pass the
`archivee` exclusion through `compterCandidaturesActives`. An archived
candidature with an upcoming entretien **should still appear** in "cette
semaine" and in "Aujourd'hui" — this is intentional, not a bug.

**Path note**: the new route lives at
`src/app/api/candidatures/[id]/archive/route.ts` — a dynamic segment
literally named `[id]`, matching the existing `[id]/statut/route.ts`
sibling. The `owned_files` glob in this WP's frontmatter escapes the
brackets (`[[]id[]]`) because plain `[id]` is misinterpreted as a
character class by the underlying glob matcher — this is cosmetic to the
ownership tooling only; the actual directory you create is literally named
`[id]`, exactly like the existing `statut` route.

## Subtasks & Detailed Guidance

### Subtask T006 – Filtre `?archivee=` sur `GET /api/candidatures`

- **Purpose**: Expose WP01's list filter via the existing collection route,
  defaulting to active-only.
- **Steps**:
  1. In `src/app/api/candidatures/route.ts`, modify the `GET` handler:
     ```ts
     export async function GET(request: NextRequest) {
       const archiveeParam = request.nextUrl.searchParams.get("archivee");
       const archivee = archiveeParam === "true" ? true : archiveeParam === "false" ? false : undefined;

       const candidatures = await listerCandidatures(
         archivee === undefined ? { archivee: false } : { archivee }
       );
       return NextResponse.json(candidatures.map(serializeCandidatureDetail));
     }
     ```
  2. **Default behavior** (FR-003): when the `archivee` query param is
     absent, or is any value other than the literal strings `"true"`/
     `"false"`, treat it as `false` (active only) — this is the route's
     responsibility, distinct from WP01's `listerCandidatures()` which
     defaults to "everything" when called with no arguments.
  3. Do not add a new import for `NextRequest` if already present — check
     the existing imports in the file first.
- **Files**: `src/app/api/candidatures/route.ts`
- **Validation**: `GET /api/candidatures` (no param) and
  `GET /api/candidatures?archivee=false` both return only active
  candidatures; `GET /api/candidatures?archivee=true` returns only archived
  ones.

### Subtask T007 – Route `POST /api/candidatures/:id/archive`

- **Purpose**: The action endpoint that toggles archive state, mirroring
  the existing `POST /api/candidatures/:id/statut` convention exactly.
- **Steps**:
  1. Create `src/app/api/candidatures/[id]/archive/route.ts` (note: literal
     directory named `[id]`, same as the sibling `statut` route):
     ```ts
     import { NextRequest, NextResponse } from "next/server";
     import {
       NotFoundError,
       archiverCandidature,
       desarchiverCandidature,
       obtenirCandidatureDetail,
       parseCandidatureId,
       serializeCandidatureDetail,
     } from "@/lib/candidature-service";

     interface RouteContext {
       params: Promise<{ id: string }>;
     }

     // POST /api/candidatures/{id}/archive — toggle archive state (FR-001,
     // FR-002, FR-006). Returns CandidatureDetail (with historique) so the
     // UI needs no extra round-trip, same as the .../statut route.
     export async function POST(request: NextRequest, { params }: RouteContext) {
       const { id: rawId } = await params;
       const id = parseCandidatureId(rawId);
       if (id === null) {
         return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });
       }

       let body: unknown;
       try {
         body = await request.json();
       } catch {
         return NextResponse.json(
           { error: "Corps de requête JSON invalide." },
           { status: 400 }
         );
       }

       const archivee = (body as { archivee?: unknown } | null)?.archivee;
       if (typeof archivee !== "boolean") {
         return NextResponse.json(
           { error: "Le champ 'archivee' est obligatoire et doit être un booléen." },
           { status: 400 }
         );
       }

       try {
         if (archivee) {
           await archiverCandidature(id);
         } else {
           await desarchiverCandidature(id);
         }
         const candidature = await obtenirCandidatureDetail(id);
         return NextResponse.json(serializeCandidatureDetail(candidature));
       } catch (error) {
         if (error instanceof NotFoundError) {
           return NextResponse.json({ error: error.message }, { status: 404 });
         }
         throw error;
       }
     }
     ```
  2. Follow the exact same error-response shape (`{ error: string }`) as
     the `statut` route for consistency.
  3. WP01 already added `archivee` to `serializeCandidatureDetail`/
     `serializeCandidature` — confirm this is present when you test the
     response body; you should not need to touch
     `src/lib/candidature-service.ts` for this.
- **Files**: `src/app/api/candidatures/[id]/archive/route.ts` (new)
- **Validation**: `POST .../archive` with `{ archivee: true }` on a
  candidature at any status succeeds and returns `archivee: true` in the
  body; `{ archivee: false }` reverses it; a missing/non-boolean `archivee`
  returns 400; a nonexistent id returns 404.

### Subtask T008 – Exclusion des archivées dans `dashboard-service.ts`

- **Purpose**: `candidaturesActives` (mission tableau-de-bord-01KYJ716)
  must exclude archived candidatures too.
- **Steps**:
  1. In `src/lib/dashboard-service.ts`, locate `compterCandidaturesActives`
     (currently something like):
     ```ts
     export async function compterCandidaturesActives(): Promise<number> {
       return prisma.candidature.count({
         where: { statutActif: { notIn: STATUTS_INACTIFS } },
       });
     }
     ```
  2. Add the `archivee: false` condition:
     ```ts
     export async function compterCandidaturesActives(): Promise<number> {
       return prisma.candidature.count({
         where: { statutActif: { notIn: STATUTS_INACTIFS }, archivee: false },
       });
     }
     ```
  3. **Do not touch** `calculerTauxReponse`, `compterEntretiensCetteSemaine`,
     `obtenirVueAujourdhui`, `listerCandidaturesARelancer`, or
     `listerEntretiensDuJour` — these are explicitly out of scope (C-003 of
     spec.md, confirmed with the user). An archived candidature can still
     appear in "Aujourd'hui" or in "entretiens cette semaine" — that is
     correct behavior for this mission, not a gap to fix.
- **Files**: `src/lib/dashboard-service.ts`
- **Validation**: a candidature at `CANDIDATURE_ENVOYEE` (previously
  counted as active) that gets archived is no longer counted in
  `candidaturesActives`; a candidature at `OFFRE_RECUE` that is archived is
  also excluded (archiving overrides the "Offre reçue counts as active"
  rule from the tableau-de-bord mission).

### Subtask T009 – [P] Tests d'intégration + unitaires

- **Purpose**: Contract-level verification of both routes, plus a unit
  test proving `compterCandidaturesActives`'s new exclusion.
- **Steps**:
  1. Extend `tests/integration/candidatures-api.test.ts` (read it first for
     the existing black-box route-handler-testing convention — no direct
     Prisma access, only `route.ts` module imports and `NextRequest`
     construction). Cover:
     - `GET /api/candidatures` (no param) returns only active candidatures
       when a mix of archived/active exist.
     - `GET /api/candidatures?archivee=true` returns only archived ones.
     - `POST /api/candidatures/:id/archive` with `{archivee: true}` then
       `{archivee: false}` round-trips correctly, verified by a subsequent
       `GET /api/candidatures/:id`.
     - `POST .../archive` with a missing `archivee` field returns 400;
       with a nonexistent id returns 404.
     - Archiving a candidature at a non-terminal status (e.g.,
       `ENTRETIEN_PLANIFIE`) succeeds — no status restriction.
  2. Extend `tests/unit/dashboard-service.test.ts` (read WP01's — actually
     the tableau-de-bord mission's — existing scaffolding pattern in that
     file). Add a test: seed a candidature at `CANDIDATURE_ENVOYEE`
     (counted as active), archive it, call `compterCandidaturesActives()`
     again, assert the count decreased by 1. Add a second test proving an
     archived candidature with an entretien this week still counts in
     `compterEntretiensCetteSemaine()` (documents the intentional scope
     boundary from T008, prevents a future regression from "fixing" this
     as a perceived bug).
- **Files**: `tests/integration/candidatures-api.test.ts` (extended),
  `tests/unit/dashboard-service.test.ts` (extended)
- **Validation**: `npx vitest run` passes with no new failures, against
  throwaway databases only, never `data/jobtrack.db`.

## Definition of Done

- [ ] `GET /api/candidatures` defaults to active-only; `?archivee=true`
      returns archived-only.
- [ ] `POST /api/candidatures/:id/archive` implemented, matching
      `contracts/archivage-api.yaml` (200 on success, 400 on malformed
      body, 404 on unknown id).
- [ ] Response bodies from both routes include the `archivee` field
      (already added to serialization by WP01 — verified, not re-added).
- [ ] `compterCandidaturesActives` excludes `archivee: true`; no other
      `dashboard-service.ts` function modified.
- [ ] `npx vitest run`, `npx tsc --noEmit`, `npm run build` all pass.
- [ ] No changes to `src/lib/candidature-service.ts`'s
      `archiverCandidature`/`desarchiverCandidature`/`listerCandidatures`
      logic (WP01's ownership) beyond the justified serialization addition.

## Risks & Reviewer Guidance

- **Risk**: Extending the exclusion to `obtenirVueAujourdhui` or
  `compterEntretiensCetteSemaine` "for consistency" — this directly
  contradicts C-003 and the explicit user decision recorded in
  `research.md`. Reviewer should confirm the diff on `dashboard-service.ts`
  touches only `compterCandidaturesActives`.
- **Risk**: The archive route accepting a request without validating
  `archivee` is a boolean (e.g., accepting a truthy string) — reviewer
  should check the `typeof archivee !== "boolean"` guard exists and is
  tested.
- **Risk**: Response bodies missing the `archivee` field would block WP03
  (the UI needs it to render badges/toggles) — reviewer should grep for
  `archivee` in an actual test response assertion, not just assume WP01's
  serialization change is present.
- **Reviewer should also verify**: the new route's error-response format
  (`{ error: string }`, status codes) exactly matches the sibling `statut`
  route for consistency with the rest of the API surface.

## Activity Log

- 2026-07-28T12:00:41Z – claude:sonnet:node-norris:implementer – shell_pid=16661 – Assigned agent via action command
- 2026-07-28T12:05:58Z – claude:sonnet:node-norris:implementer – shell_pid=16661 – Ready for review
- 2026-07-28T12:07:40Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=17910 – Started review via action command
- 2026-07-28T14:18:32Z – user – shell_pid=17910 – Review passed: independently verified 81/81 vitest, clean tsc --noEmit, successful npm run build (route ƒ /api/candidatures/[id]/archive confirmed). GET /api/candidatures explicitly defaults to {archivee:false} at route level (FR-003). New [id]/archive/route.ts mirrors [id]/statut/route.ts exactly (RouteContext, JSON-parse handling, {error} shape); 400 on missing/non-boolean archivee, 404 on unknown id; archiving tested at non-terminal status ENTRETIEN_PLANIFIE. dashboard-service.ts diff (commit 7c94312) touches only compterCandidaturesActives; test proves archived candidature's entretien still counts in compterEntretiensCetteSemaine (C-003 guard). candidature-service.ts has zero diff in WP02's own commit. New route dir literally named [id]. Scope exactly the 5 owned files.
