---
work_package_id: WP01
title: "Service d'agrégation du tableau de bord"
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-006
- FR-007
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
phase: Phase 1 - Foundations
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "5321"
history:
- at: '2026-07-28T09:18:38Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/lib/dashboard-service.ts
create_intent:
- src/lib/dashboard-service.ts
- tests/unit/dashboard-service.test.ts
execution_mode: code_change
owned_files:
- src/lib/dashboard-service.ts
- tests/unit/dashboard-service.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Service d'agrégation du tableau de bord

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

This work package builds the single new module of the mission: a
read-only aggregation service, `src/lib/dashboard-service.ts`, that computes
the 4 dashboard metrics/views entirely from data already produced by the
`candidatures-01KY7EF3`, `relances-candidatures-01KYHV1Q`, and
`entretiens-01KYJ0QN` missions (all merged). It creates **no new table, no
migration, no persisted value** (C-003) — every value is recalculated on
each call (NFR-002).

Success means:
- `obtenirTableauDeBord(periodeJours)` returns a `TableauDeBord` object
  matching `data-model.md` exactly, computed purely from Prisma reads.
- `estARelancer` from `src/app/candidatures/_lib/relance.ts` is imported and
  reused as-is for the "à relancer" list — never reimplemented.
- The response-rate division-by-zero edge case never throws and never
  returns `NaN`/`Infinity` — it returns `valeur: null`.
- Unit tests cover every calculation rule against direct Prisma data (no
  HTTP, no rendered page).

## Context & Constraints

Read before writing any code:
- `kitty-specs/tableau-de-bord-01KYJ716/plan.md` (Technical Context, IC-01)
- `kitty-specs/tableau-de-bord-01KYJ716/data-model.md` (the `TableauDeBord`
  type and its 7 calculation rules — this is the authoritative contract for
  this WP)
- `kitty-specs/tableau-de-bord-01KYJ716/research.md` (why each rule was
  chosen — useful if a rule seems surprising)

**Do not modify** `prisma/schema.prisma` — this mission adds no migration
(C-003). Only read from the existing `Candidature`, `StatutHistorique`, and
`Entretien` models.

**Reuse, do not duplicate**:
- `estARelancer(candidature)` from
  `src/app/candidatures/_lib/relance.ts` — import it directly for
  `aujourdhui.candidaturesARelancer`. Its input shape is
  `{ statutActif: string; historique: { statut: string; changeLe: Date }[] }`
  — a Prisma `Candidature` with its `historique` relation included matches
  this shape.
- Do not reimplement the "à relancer" 10-day threshold logic here.

**Enum values** (from `prisma/schema.prisma`, `enum Statut`):
`CANDIDATURE_ENVOYEE`, `REPONSE_RECUE`, `ENTRETIEN_PLANIFIE`,
`ENTRETIEN_PASSE`, `OFFRE_RECUE`, `REFUSE`, `SANS_REPONSE`.

**Decision already made (do not re-litigate)**: `OFFRE_RECUE` counts as
*active* — only `REFUSE` and `SANS_REPONSE` are excluded from
`candidaturesActives` (FR-001, confirmed in discovery — see research.md).

## Subtasks & Detailed Guidance

### Subtask T001 – `candidaturesActives` (FR-001)

- **Purpose**: Count every candidature whose `statutActif` is neither
  `REFUSE` nor `SANS_REPONSE`.
- **Steps**:
  1. In `src/lib/dashboard-service.ts`, add:
     ```ts
     import { prisma } from "@/lib/db";
     import { Statut } from "@prisma/client";
     import { estARelancer } from "@/app/candidatures/_lib/relance";

     const STATUTS_INACTIFS: Statut[] = ["REFUSE", "SANS_REPONSE"];

     export async function compterCandidaturesActives(): Promise<number> {
       return prisma.candidature.count({
         where: { statutActif: { notIn: STATUTS_INACTIFS } },
       });
     }
     ```
  2. Use `prisma.candidature.count` (not `findMany().length`) — cheaper and
     avoids loading rows you don't need for this metric.
- **Files**: `src/lib/dashboard-service.ts`
- **Validation**: a candidature at `OFFRE_RECUE` is counted; ones at
  `REFUSE`/`SANS_REPONSE` are not; all other statuses are counted.

### Subtask T002 – `tauxReponse` paramétrable (FR-002, FR-003, FR-004, edge case)

- **Purpose**: Compute the response-rate ratio for a caller-selected period
  (7/30/90 days), per the exact rules in `data-model.md` rules 2-4.
- **Steps**:
  1. Add a period validator and boundary date helper:
     ```ts
     export type PeriodeJours = 7 | 30 | 90;

     export function estPeriodeValide(valeur: unknown): valeur is PeriodeJours {
       return valeur === 7 || valeur === 30 || valeur === 90;
     }

     function debutPeriode(periodeJours: PeriodeJours, maintenant: Date): Date {
       return new Date(maintenant.getTime() - periodeJours * 24 * 60 * 60 * 1000);
     }
     ```
  2. Denominator (data-model.md rule 2): candidatures whose
     `dateCandidature ?? creeLe` falls within `[maintenant - periodeJours,
     maintenant]`. Fetch with Prisma using an OR across both fields is
     awkward for a "coalesce" semantic — instead fetch the minimal fields
     needed and filter in application code for clarity and correctness:
     ```ts
     interface TauxReponseResult {
       periodeJours: PeriodeJours;
       numerateur: number;
       denominateur: number;
       valeur: number | null;
     }

     export async function calculerTauxReponse(
       periodeJours: PeriodeJours,
       maintenant: Date = new Date()
     ): Promise<TauxReponseResult> {
       const debut = debutPeriode(periodeJours, maintenant);

       const candidatures = await prisma.candidature.findMany({
         select: {
           dateCandidature: true,
           creeLe: true,
           historique: { select: { statut: true } },
         },
       });

       const surPeriode = candidatures.filter((c) => {
         const dateRef = c.dateCandidature ?? c.creeLe;
         return dateRef >= debut && dateRef <= maintenant;
       });

       const denominateur = surPeriode.length;
       const numerateur = surPeriode.filter((c) =>
         c.historique.some((h) => h.statut !== "CANDIDATURE_ENVOYEE")
       ).length;

       return {
         periodeJours,
         numerateur,
         denominateur,
         valeur: denominateur > 0 ? numerateur / denominateur : null,
       };
     }
     ```
  3. **Critical edge case (spec.md Edge Cases, data-model.md rule 4)**: when
     `denominateur === 0`, `valeur` MUST be `null` — never divide, never
     return `NaN`/`Infinity`.
  4. The `maintenant` parameter with a default of `new Date()` exists
     specifically so the unit tests can pass a fixed reference date instead
     of depending on wall-clock time — keep this parameter, do not remove it
     as "unnecessary".
- **Files**: `src/lib/dashboard-service.ts`
- **Validation**: a candidature dated exactly at the period boundary is
  included (`>=`/`<=`, inclusive); a candidature with no history entry
  beyond the initial `CANDIDATURE_ENVOYEE` is excluded from the numerator;
  zero candidatures in the period yields `valeur: null`, not an error.

### Subtask T003 – `entretiensCetteSemaine` (FR-006, semaine ISO)

- **Purpose**: Count entretiens whose `dateHeure` falls within the current
  ISO calendar week (Monday 00:00 to Sunday 23:59:59.999), per
  research.md's explicit decision (not a rolling 7-day window).
- **Steps**:
  1. Compute Monday 00:00 and Sunday 23:59:59.999 of the week containing
     `maintenant`:
     ```ts
     function debutSemaineIso(maintenant: Date): Date {
       const jour = maintenant.getDay(); // 0=dimanche..6=samedi
       const decalageLundi = jour === 0 ? -6 : 1 - jour;
       const lundi = new Date(maintenant);
       lundi.setDate(maintenant.getDate() + decalageLundi);
       lundi.setHours(0, 0, 0, 0);
       return lundi;
     }

     function finSemaineIso(debut: Date): Date {
       const dimanche = new Date(debut);
       dimanche.setDate(debut.getDate() + 6);
       dimanche.setHours(23, 59, 59, 999);
       return dimanche;
     }

     export async function compterEntretiensCetteSemaine(
       maintenant: Date = new Date()
     ): Promise<number> {
       const debut = debutSemaineIso(maintenant);
       const fin = finSemaineIso(debut);
       return prisma.entretien.count({
         where: { dateHeure: { gte: debut, lte: fin } },
       });
     }
     ```
  2. Double-check the `getDay()` Sunday=0 handling — this is the classic
     off-by-one bug for ISO-week math. Test explicitly with a reference
     date that IS a Sunday and one that IS a Monday.
- **Files**: `src/lib/dashboard-service.ts`
- **Validation**: an entretien on Monday 00:00:00 of the current week is
  included; one on Sunday 23:59:59 of the current week is included; one on
  the following Monday is excluded; one on the previous Sunday is excluded.

### Subtask T004 – `obtenirVueAujourdhui` (FR-007)

- **Purpose**: Build the "Aujourd'hui" view — candidatures currently
  eligible for a relance, plus entretiens whose date (not datetime) is
  today, per data-model.md rules 6-7.
- **Steps**:
  1. Candidatures à relancer — reuse `estARelancer` directly, do not
     reimplement:
     ```ts
     export async function listerCandidaturesARelancer() {
       const candidatures = await prisma.candidature.findMany({
         select: {
           id: true,
           entreprise: true,
           poste: true,
           statutActif: true,
           historique: { select: { statut: true, changeLe: true } },
         },
       });
       return candidatures
         .filter((c) => estARelancer(c))
         .map((c) => ({ id: c.id, entreprise: c.entreprise, poste: c.poste }));
     }
     ```
  2. Entretiens du jour — date-only comparison, independent of time already
     passed (spec.md Assumptions: "reste informatif même après l'heure de
     l'entretien"):
     ```ts
     function estMemeJour(a: Date, b: Date): boolean {
       return (
         a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate()
       );
     }

     export async function listerEntretiensDuJour(maintenant: Date = new Date()) {
       const entretiens = await prisma.entretien.findMany({
         include: { candidature: { select: { entreprise: true, poste: true } } },
       });
       return entretiens
         .filter((e) => estMemeJour(e.dateHeure, maintenant))
         .map((e) => ({
           id: e.id,
           candidatureId: e.candidatureId,
           entreprise: e.candidature.entreprise,
           poste: e.candidature.poste,
           dateHeure: e.dateHeure,
           mode: e.mode,
         }));
     }
     ```
  3. Compose both into a single, standalone exported function named
     **exactly** `obtenirVueAujourdhui` — this is the name `plan.md`'s
     Project Structure section documents as part of this module's public
     surface, so it must exist as a real export, not be inlined later
     inside `obtenirTableauDeBord` (T005):
     ```ts
     export interface VueAujourdhui {
       candidaturesARelancer: Array<{ id: number; entreprise: string; poste: string }>;
       entretiensDuJour: Array<{
         id: number;
         candidatureId: number;
         entreprise: string;
         poste: string;
         dateHeure: Date;
         mode: string;
       }>;
     }

     export async function obtenirVueAujourdhui(
       maintenant: Date = new Date()
     ): Promise<VueAujourdhui> {
       const [candidaturesARelancer, entretiensDuJour] = await Promise.all([
         listerCandidaturesARelancer(),
         listerEntretiensDuJour(maintenant),
       ]);
       return { candidaturesARelancer, entretiensDuJour };
     }
     ```
- **Files**: `src/lib/dashboard-service.ts`
- **Validation**: an entretien at 23:00 today with `maintenant` at 08:00
  today is still included (date-only comparison); an entretien at 00:30
  tomorrow is excluded; a candidature at `ENTRETIEN_PLANIFIE` never appears
  in `candidaturesARelancer` (matches `estARelancer`'s existing behavior);
  `obtenirVueAujourdhui` exists as a standalone exported function (not just
  inlined inside T005's `obtenirTableauDeBord`) — this is the exact export
  name `plan.md` documents for this module.

### Subtask T005 – `obtenirTableauDeBord(periodeJours)` (composition)

- **Purpose**: The single public entry point the API route (WP02) calls —
  composes T001-T004 into the full `TableauDeBord` shape from
  `data-model.md`.
- **Steps**:
  1. Export the composed function:
     ```ts
     export interface TableauDeBord {
       candidaturesActives: number;
       tauxReponse: TauxReponseResult;
       entretiensCetteSemaine: number;
       aujourdhui: VueAujourdhui;
     }

     export async function obtenirTableauDeBord(
       periodeJours: PeriodeJours
     ): Promise<TableauDeBord> {
       const maintenant = new Date();
       const [candidaturesActives, tauxReponse, entretiensCetteSemaine, aujourdhui] =
         await Promise.all([
           compterCandidaturesActives(),
           calculerTauxReponse(periodeJours, maintenant),
           compterEntretiensCetteSemaine(maintenant),
           obtenirVueAujourdhui(maintenant),
         ]);

       return {
         candidaturesActives,
         tauxReponse,
         entretiensCetteSemaine,
         aujourdhui,
       };
     }
     ```
  2. `obtenirTableauDeBord` MUST call `obtenirVueAujourdhui` (T004) — do not
     re-inline `listerCandidaturesARelancer`/`listerEntretiensDuJour` here a
     second time. The `aujourdhui` field's type is `VueAujourdhui`,
     re-exported as-is from T004 — no separate shape is redefined here.
         entretiensCetteSemaine,
         aujourdhui: { candidaturesARelancer, entretiensDuJour },
       };
     }
     ```
  2. This is the **only** function WP02's API route should import from this
     module — keep it as the stable public surface. The individual
     `compterX`/`listerX`/`calculerX` helpers may also be exported (useful
     for unit testing in isolation) but `obtenirTableauDeBord` is the
     contract WP02 depends on.
  3. Validate `periodeJours` with `estPeriodeValide` at the call site
     (WP02's route, not here) — this function assumes a valid
     `PeriodeJours` is already passed in, since it's typed as such.
- **Files**: `src/lib/dashboard-service.ts`
- **Validation**: calling `obtenirTableauDeBord(30)` on a small seeded
  dataset returns an object matching `data-model.md`'s shape exactly, field
  for field.

### Subtask T006 – [P] Tests unitaires `dashboard-service.test.ts`

- **Purpose**: Verify every calculation rule directly against Prisma data
  (not a rendered page, not HTTP) — mirrors the existing convention from
  `tests/unit/relance.test.ts` and `tests/unit/entretien-service.test.ts`.
- **Steps**:
  1. Create `tests/unit/dashboard-service.test.ts` following the same
     throwaway-SQLite-database pattern as
     `tests/unit/entretien-service.test.ts` (a dedicated test db file under
     `data/test-*.db`, `prisma db push --skip-generate` in `beforeAll`,
     cleanup in `afterAll`).
  2. Cover, at minimum:
     - `candidaturesActives`: a candidature at each of the 7 statuses;
       assert the count excludes only `REFUSE`/`SANS_REPONSE`.
     - `tauxReponse`: candidatures inside/outside the period boundary
       (test the inclusive boundary explicitly), with/without a
       non-`CANDIDATURE_ENVOYEE` history entry; assert `valeur: null` when
       zero candidatures fall in the period.
     - `entretiensCetteSemaine`: entretiens on Monday 00:00, Sunday
       23:59:59, the following Monday, and the previous Sunday of a fixed
       reference date — assert only the current-week ones are counted.
       Test with a reference date that falls on a Sunday AND one that falls
       on a Monday (the `getDay()` edge case from T003).
     - `obtenirVueAujourdhui`: a candidature eligible for relance, an
       entretien today (with a time already past `maintenant`), and one
       tomorrow — assert only the relevant items appear.
     - `obtenirTableauDeBord`: one integration-style test composing all of
       the above into a single scenario, asserting the full returned shape.
  3. Import functions directly from `@/lib/dashboard-service` — no HTTP, no
     `fetch`.
- **Files**: `tests/unit/dashboard-service.test.ts` (new)
- **Validation**: `npx vitest run tests/unit/dashboard-service.test.ts`
  passes; `npx tsc --noEmit` reports no new errors.

## Definition of Done

- [ ] `src/lib/dashboard-service.ts` exports `obtenirTableauDeBord`,
      `estPeriodeValide`, and the underlying calculation functions.
- [ ] No modification to `prisma/schema.prisma` (C-003).
- [ ] `estARelancer` is imported from
      `src/app/candidatures/_lib/relance.ts`, never reimplemented.
- [ ] Division-by-zero edge case returns `valeur: null`, verified by a test.
- [ ] ISO-week boundary (Monday 00:00 / Sunday 23:59:59) verified with both
      a Sunday and a Monday reference date in tests.
- [ ] `npx vitest run`, `npx tsc --noEmit` pass with no new failures.
- [ ] No changes outside `owned_files` (a small, justified deviation is
      acceptable if recorded with a one-line rationale in the PR/commit).

## Risks & Reviewer Guidance

- **Risk**: Reimplementing the relance/entretien logic instead of importing
  it — reviewer should confirm `estARelancer` is imported, not copy-pasted
  or re-derived.
- **Risk**: Off-by-one in the ISO week calculation around Sunday/Monday
  boundaries — reviewer should specifically check the `getDay()` handling
  and the test coverage for both a Sunday and Monday reference date.
- **Risk**: Division by zero silently producing `NaN` or `Infinity` instead
  of `null` — reviewer should grep for a direct division without the
  `denominateur > 0` guard.
- **Reviewer should also verify**: the date-only comparison for
  "entretiens du jour" does not accidentally filter by time-of-day (an
  entretien earlier today, already past, must still appear).

## Activity Log

- 2026-07-28T09:38:51Z – claude:sonnet:node-norris:implementer – shell_pid=4190 – Assigned agent via action command
- 2026-07-28T09:43:38Z – claude:sonnet:node-norris:implementer – shell_pid=4190 – Ready for review
- 2026-07-28T09:44:10Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=5321 – Started review via action command
- 2026-07-28T09:46:43Z – user – shell_pid=5321 – Review passed: dashboard-service.ts correctly implements all 7 data-model.md rules; estARelancer imported (not reimplemented, no SEUIL_JOURS duplication); obtenirVueAujourdhui exists as standalone export and is called by obtenirTableauDeBord (no re-inlining); division-by-zero returns valeur:null (verified by test); ISO week boundary tested with both Sunday and Monday reference dates, getDay() Sunday=0 handled correctly; date-only comparison for entretiens du jour verified with a past-time-today entretien still included; prisma/schema.prisma untouched; only owned files changed (dashboard-service.ts + test file). Independently reran: 9/9 new tests pass, 53/53 full suite pass, tsc --noEmit clean.
