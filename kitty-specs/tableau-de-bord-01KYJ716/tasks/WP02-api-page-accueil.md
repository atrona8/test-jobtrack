---
work_package_id: WP02
title: "API et page d'accueil"
dependencies:
- WP01
requirement_refs:
- FR-005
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
phase: Phase 2 - User Story delivery
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "8032"
history:
- at: '2026-07-28T09:18:38Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/app/
create_intent:
- src/app/api/tableau-de-bord/route.ts
- src/app/dashboard.module.css
- tests/integration/tableau-de-bord-api.test.ts
execution_mode: code_change
owned_files:
- src/app/api/tableau-de-bord/route.ts
- src/app/page.tsx
- src/app/dashboard.module.css
- tests/integration/tableau-de-bord-api.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP02 – API et page d'accueil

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
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch, built on top of WP01's completed work (this WP depends on WP01). Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

This work package exposes WP01's aggregation service through an HTTP API
and replaces the placeholder home page (`src/app/page.tsx`, currently just
a static "interface à venir" message) with the real dashboard: 3 headline
metrics, a period selector for the response rate, and the "Aujourd'hui"
view.

Success means:
- `GET /api/tableau-de-bord?periode=7|30|90` returns the exact JSON shape
  from `contracts/tableau-de-bord-api.yaml`, defaulting to 30 and rejecting
  invalid `periode` values with 400.
- Opening `/` shows candidaturesActives, tauxReponse (with working period
  selector), entretiensCetteSemaine, and the Aujourd'hui view — all
  populated from real data, no mock/placeholder content remaining.
- Changing the period re-fetches and re-renders without a full page
  navigation/reload (FR-005).
- Empty states show a clear message, never a silently empty section
  (spec.md Edge Cases).
- Responsive at 375px and 1440px, no horizontal scroll, no overlap
  (NFR-001).

## Context & Constraints

Read before writing any code:
- `kitty-specs/tableau-de-bord-01KYJ716/plan.md` (IC-02)
- `kitty-specs/tableau-de-bord-01KYJ716/contracts/tableau-de-bord-api.yaml`
  (exact response shape and query param contract)
- `kitty-specs/tableau-de-bord-01KYJ716/quickstart.md` (5 scenarios you must
  manually verify in T011)
- `src/lib/dashboard-service.ts` (WP01's output — read its exports before
  writing the route; do not reimplement any calculation here)

**Pattern to follow** (established by the two previous UI missions, do not
deviate): the page is a **Client Component** (`"use client"`) that
`fetch()`s a Next.js Route Handler on mount — see
`src/app/entretiens/page.tsx` for the exact shape of this pattern
(loading state, error banner, empty state, `cancelled` flag in the
`useEffect` cleanup). Do not switch to a Server Component; do not use
`getServerSideProps` (App Router, not Pages Router).

**Do not modify** `src/lib/dashboard-service.ts` in this WP — if you find a
genuine bug in it, fix it with a one-line rationale comment and mention it
explicitly in your completion notes, since it is outside this WP's
`owned_files`.

## Subtasks & Detailed Guidance

### Subtask T007 – Route API `GET /api/tableau-de-bord` (FR-005, FR-008, NFR-002)

- **Purpose**: Thin HTTP layer over `obtenirTableauDeBord` — parses and
  validates the `periode` query param, delegates everything else.
- **Steps**:
  1. Create `src/app/api/tableau-de-bord/route.ts`:
     ```ts
     import { NextRequest, NextResponse } from "next/server";
     import {
       estPeriodeValide,
       obtenirTableauDeBord,
       type PeriodeJours,
     } from "@/lib/dashboard-service";

     // NFR-002 — every metric MUST be recomputed on each request, never
     // served from a cached/stale response. Next.js Route Handlers can be
     // statically cached at build time if nothing in the handler is
     // detected as dynamic; this explicit export removes any ambiguity
     // regardless of how the handler body evolves later.
     export const dynamic = "force-dynamic";

     const PERIODE_DEFAUT: PeriodeJours = 30;

     export async function GET(request: NextRequest) {
       const periodeParam = request.nextUrl.searchParams.get("periode");

       let periode: PeriodeJours = PERIODE_DEFAUT;
       if (periodeParam !== null) {
         const parsed = Number(periodeParam);
         if (!estPeriodeValide(parsed)) {
           return NextResponse.json(
             { error: "Paramètre 'periode' invalide. Valeurs acceptées : 7, 30, 90." },
             { status: 400 }
           );
         }
         periode = parsed;
       }

       const tableauDeBord = await obtenirTableauDeBord(periode);
       return NextResponse.json(tableauDeBord);
     }
     ```
  2. Follow the same error-response shape (`{ error: string }`) used by
     `src/app/api/entretiens/route.ts` and
     `src/app/api/candidatures/route.ts` for consistency.
  3. Dates in the response (`aujourdhui.entretiensDuJour[].dateHeure`) will
     be serialized to ISO strings automatically by `NextResponse.json`
     (via `JSON.stringify` on `Date` objects) — no manual serialization
     needed, but confirm this in your integration test (T010).
- **Files**: `src/app/api/tableau-de-bord/route.ts` (new)
- **Validation**: `?periode=7`, `?periode=30`, `?periode=90` all return 200
  with the right `tauxReponse.periodeJours`; no `periode` param defaults to
  30; `?periode=15` (or any other value) returns 400; `export const dynamic
  = "force-dynamic"` is present (NFR-002 — verified explicitly in T010).

### Subtask T008 – Page d'accueil (FR-005, FR-007, FR-008)

- **Purpose**: Replace the entire content of `src/app/page.tsx` with the
  real dashboard UI.
- **Steps**:
  1. Rewrite `src/app/page.tsx` as a Client Component:
     ```tsx
     "use client";

     import { useEffect, useState } from "react";
     import styles from "./dashboard.module.css";

     type PeriodeJours = 7 | 30 | 90;

     interface TableauDeBordDTO {
       candidaturesActives: number;
       tauxReponse: {
         periodeJours: PeriodeJours;
         numerateur: number;
         denominateur: number;
         valeur: number | null;
       };
       entretiensCetteSemaine: number;
       aujourdhui: {
         candidaturesARelancer: Array<{ id: number; entreprise: string; poste: string }>;
         entretiensDuJour: Array<{
           id: number;
           candidatureId: number;
           entreprise: string;
           poste: string;
           dateHeure: string;
           mode: string;
         }>;
       };
     }

     const PERIODES: PeriodeJours[] = [7, 30, 90];

     export default function Home() {
       const [periode, setPeriode] = useState<PeriodeJours>(30);
       const [data, setData] = useState<TableauDeBordDTO | null>(null);
       const [error, setError] = useState<string | null>(null);

       useEffect(() => {
         let cancelled = false;

         async function load() {
           setError(null);
           try {
             const res = await fetch(`/api/tableau-de-bord?periode=${periode}`, {
               cache: "no-store",
             });
             if (!res.ok) {
               throw new Error("Impossible de charger le tableau de bord.");
             }
             const json = (await res.json()) as TableauDeBordDTO;
             if (!cancelled) {
               setData(json);
             }
           } catch {
             if (!cancelled) {
               setError("Impossible de charger le tableau de bord. Réessayez plus tard.");
             }
           }
         }

         load();
         return () => {
           cancelled = true;
         };
       }, [periode]);

       return (
         <main className={styles.page}>
           <h1 className={styles.title}>Tableau de bord</h1>

           {error && <div className={styles.errorBanner}>{error}</div>}
           {!error && data === null && <p>Chargement…</p>}

           {!error && data !== null && (
             <>
               <section className={styles.metrics}>
                 <div className={styles.metricCard}>
                   <p className={styles.metricValue}>{data.candidaturesActives}</p>
                   <p className={styles.metricLabel}>Candidatures actives</p>
                 </div>

                 <div className={styles.metricCard}>
                   <p className={styles.metricValue}>
                     {data.tauxReponse.valeur === null
                       ? "—"
                       : `${Math.round(data.tauxReponse.valeur * 100)}%`}
                   </p>
                   <p className={styles.metricLabel}>Taux de réponse</p>
                   <div className={styles.periodeSelector}>
                     {PERIODES.map((p) => (
                       <button
                         key={p}
                         type="button"
                         className={
                           p === periode
                             ? `${styles.periodeButton} ${styles.periodeButtonActive}`
                             : styles.periodeButton
                         }
                         onClick={() => setPeriode(p)}
                       >
                         {p}j
                       </button>
                     ))}
                   </div>
                 </div>

                 <div className={styles.metricCard}>
                   <p className={styles.metricValue}>{data.entretiensCetteSemaine}</p>
                   <p className={styles.metricLabel}>Entretiens cette semaine</p>
                 </div>
               </section>

               <section className={styles.aujourdhui}>
                 <h2 className={styles.sectionTitle}>Aujourd&apos;hui</h2>

                 {data.aujourdhui.candidaturesARelancer.length === 0 &&
                   data.aujourdhui.entretiensDuJour.length === 0 && (
                     <p className={styles.emptyState}>Rien à faire aujourd&apos;hui.</p>
                   )}

                 {data.aujourdhui.candidaturesARelancer.length > 0 && (
                   <div className={styles.aujourdhuiGroup}>
                     <h3 className={styles.groupTitle}>À relancer</h3>
                     <ul className={styles.list}>
                       {data.aujourdhui.candidaturesARelancer.map((c) => (
                         <li key={c.id} className={styles.card}>
                           <p className={styles.cardTitle}>{c.entreprise}</p>
                           <p className={styles.cardSubtitle}>{c.poste}</p>
                         </li>
                       ))}
                     </ul>
                   </div>
                 )}

                 {data.aujourdhui.entretiensDuJour.length > 0 && (
                   <div className={styles.aujourdhuiGroup}>
                     <h3 className={styles.groupTitle}>Entretiens du jour</h3>
                     <ul className={styles.list}>
                       {data.aujourdhui.entretiensDuJour.map((e) => (
                         <li key={e.id} className={styles.card}>
                           <p className={styles.cardTitle}>{e.entreprise}</p>
                           <p className={styles.cardSubtitle}>{e.poste}</p>
                           <p className={styles.dateHeure}>
                             {new Date(e.dateHeure).toLocaleString("fr-FR")}
                           </p>
                         </li>
                       ))}
                     </ul>
                   </div>
                 )}
               </section>
             </>
           )}
         </main>
       );
     }
     ```
  2. **Empty state is mandatory** (spec.md Edge Cases, SC-004): when both
     `candidaturesARelancer` and `entretiensDuJour` are empty, render the
     explicit "Rien à faire aujourd'hui." message — never an empty
     `<section>` with nothing in it.
  3. **Division-by-zero display** (spec.md Edge Cases): when
     `tauxReponse.valeur === null`, render `"—"`, never `"NaN%"` or
     `"Infinity%"`.
  4. **Period change must not reload the page** (FR-005): the `useEffect`
     dependency on `periode` triggers a re-fetch, not a navigation — do not
     wrap the selector in a `<form>` with a real submit, and do not use
     `router.push`/`router.refresh`.
- **Files**: `src/app/page.tsx` (replaced)
- **Validation**: matches `quickstart.md` scenarios 1, 2, 3, 5 manually
  (T011 does the full pass); `npx tsc --noEmit` passes.

### Subtask T009 – Styles CSS responsive `dashboard.module.css` (NFR-001)

- **Purpose**: Responsive layout for the dashboard, consistent with the
  visual language already established by `entretiens.module.css` and
  `candidatures.module.css` (card-based lists, consistent spacing/typography
  — check those files for existing tokens/patterns before inventing new
  ones).
- **Steps**:
  1. Create `src/app/dashboard.module.css` with classes matching every
     `styles.*` reference used in T008: `page`, `title`, `errorBanner`,
     `metrics`, `metricCard`, `metricValue`, `metricLabel`,
     `periodeSelector`, `periodeButton`, `periodeButtonActive`,
     `aujourdhui`, `sectionTitle`, `emptyState`, `aujourdhuiGroup`,
     `groupTitle`, `list`, `card`, `cardTitle`, `cardSubtitle`, `dateHeure`.
  2. `.metrics` should lay the 3 metric cards out in a responsive grid/flex
     that stacks to a single column below ~480px and shows 3 columns at
     desktop width (1440px reference) — reuse the same `grid-template-columns:
     repeat(auto-fit, minmax(...))` or flex-wrap approach already used
     elsewhere in the project if one exists; check
     `src/app/candidatures/candidatures.module.css` first for an existing
     pattern to stay consistent rather than inventing a new one.
  3. No fixed pixel widths that could force horizontal scroll at 375px —
     use `max-width: 100%`, relative units, and `flex-wrap`/grid.
  4. `.periodeButtonActive` should be visually distinct (different
     background/border) from the inactive `.periodeButton` state so the
     current selection is unambiguous.
- **Files**: `src/app/dashboard.module.css` (new)
- **Validation**: manually resize the browser to 375px and 1440px (T011) —
  no horizontal scrollbar, no overlapping text, the period buttons remain
  tappable (adequate touch target) at mobile width.

### Subtask T010 – [P] Tests d'intégration `tableau-de-bord-api.test.ts`

- **Purpose**: Black-box contract test over the actual route handler, per
  `contracts/tableau-de-bord-api.yaml` — same convention as
  `tests/integration/entretiens-api.test.ts` (throwaway SQLite db, no
  direct import of `dashboard-service.ts` internals, only the route
  handler's request/response contract).
- **Steps**:
  1. Create `tests/integration/tableau-de-bord-api.test.ts` following the
     exact scaffolding pattern in
     `tests/integration/entretiens-api.test.ts` (dedicated test db path
     under `data/test-tableau-de-bord-api.db`, `prisma db push
     --skip-generate` in `beforeAll` against that db, dynamic `import()` of
     the route module *after* `DATABASE_URL` is set, cleanup in
     `afterAll`).
  2. Cover, at minimum:
     - `GET` with no `periode` param defaults to 30 (assert
       `body.tauxReponse.periodeJours === 30`).
     - `GET ?periode=7` and `?periode=90` return 200 with the matching
       `periodeJours`.
     - `GET ?periode=15` (or any invalid value) returns 400 with an
       `error` field.
     - A seeded scenario (a few candidatures at different statuses, one
       entretien today, one "à relancer" candidature) produces a response
       whose `candidaturesActives`, `aujourdhui.candidaturesARelancer`, and
       `aujourdhui.entretiensDuJour` match the seeded data exactly.
     - The response is valid JSON and `dateHeure` fields serialize as ISO
       date-time strings (per the contract's `format: date-time`).
     - **NFR-002 (no caching)**: call `GET` once, then mutate the seeded
       data directly via Prisma (e.g., change a candidature's `statutActif`
       to `REFUSE`, which changes `candidaturesActives`), then call `GET`
       again with the same parameters — assert the second response reflects
       the change. A cached/stale response would return the same
       `candidaturesActives` both times; this test fails loudly if that
       happens.
- **Files**: `tests/integration/tableau-de-bord-api.test.ts` (new)
- **Validation**: `npx vitest run tests/integration/tableau-de-bord-api.test.ts`
  passes against a throwaway db, never `data/jobtrack.db`; the no-caching
  assertion above passes (proves NFR-002, not just incidentally satisfied).

### Subtask T011 – Vérification manuelle des scénarios `quickstart.md` (NFR-001)

- **Purpose**: Manual QA pass proving the feature works end-to-end in a
  real browser, not just in tests — required because NFR-001 (responsive
  layout) cannot be fully verified by Vitest alone.
- **Steps**:
  1. Run `npm run dev`, seed a few candidatures/entretiens covering the 5
     `quickstart.md` scenarios (varied statuses including `OFFRE_RECUE`,
     varied `dateCandidature` values across the 7/30/90-day boundaries, an
     entretien today, an entretien this week vs. next/last week).
  2. Walk through all 5 scenarios in `quickstart.md` in the browser at both
     375px and 1440px viewport widths (use devtools device toolbar or
     resize the window).
  3. Record the outcome of each scenario (pass/fail + any notes) in your
     work-package completion notes — this is the evidence the reviewer and
     `spec-kitty accept` will expect for NFR-001 (manual_qa proof type).
- **Files**: none (manual verification, no code change)
- **Validation**: all 5 scenarios pass at both viewport widths; no
  horizontal scroll; no overlapping text; period selector recalculates
  without a full page reload (visually confirm no flash/blank state
  suggesting a navigation happened).

## Definition of Done

- [ ] `GET /api/tableau-de-bord` implemented, matching
      `contracts/tableau-de-bord-api.yaml` exactly (default period, 400 on
      invalid period).
- [ ] `src/app/page.tsx` fully replaced — no trace of the old placeholder
      text remains.
- [ ] Empty "Aujourd'hui" state and null response-rate state both render
      explicit messages, never blank/NaN.
- [ ] Period change re-fetches without a full page reload.
- [ ] `dashboard.module.css` responsive at 375px and 1440px (verified in
      T011, no code test can fully cover this).
- [ ] `npx vitest run`, `npx tsc --noEmit`, `npm run build` all pass.
- [ ] `export const dynamic = "force-dynamic"` present on the route, and
      T010's no-caching test (two calls, data mutated in between, second
      response reflects the change) passes (NFR-002).
- [ ] No changes to `src/lib/dashboard-service.ts` (WP01's ownership) unless
      a genuine bug was found, recorded with a one-line rationale.

## Risks & Reviewer Guidance

- **Risk**: Using a Server Component or `router.refresh()` instead of a
  client-side re-fetch for the period selector — would violate FR-005's "no
  full page reload" requirement. Reviewer should confirm `"use client"` is
  present and the period change only triggers the `useEffect`'s `fetch`.
- **Risk**: Missing empty-state handling — reviewer should manually test
  with an empty "Aujourd'hui" (per T011) and confirm the message appears
  rather than a blank section.
- **Risk**: `periode=15` or other invalid values not rejected with 400 —
  reviewer should check T010's negative-case test exists and passes.
- **Reviewer should also verify**: NFR-001 manual QA notes from T011 are
  present and specific (not just "looks fine") before marking this
  requirement's acceptance-matrix criterion as passing.

## Activity Log

- 2026-07-28T09:47:29Z – claude:sonnet:frontend-freddy:implementer – shell_pid=6159 – Assigned agent via action command
- 2026-07-28T09:57:00Z – claude:sonnet:frontend-freddy:implementer – shell_pid=6159 – Ready for review
- 2026-07-28T09:57:48Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=8032 – Started review via action command
- 2026-07-28T10:00:46Z – user – shell_pid=8032 – Review passed: route.ts has export const dynamic=force-dynamic (build confirms ƒ marker on /api/tableau-de-bord); periode 7/30/90 validated, defaults to 30, 400 on invalid (verified in route + 7/7 passing integration tests incl. explicit NFR-002 no-cache test asserting candidaturesActives changed 3->2 after direct Prisma mutation); page.tsx is a Client Component using useEffect/state re-fetch on period change, no router.refresh/form submit, no placeholder text remains; empty Aujourd'hui state renders explicit message; tauxReponse.valeur===null renders em-dash; dashboard-service.ts untouched by this WP (verified via git show --stat on the WP02 commit); scope limited to the 4 owned files; CSS uses rem units, grid/flex-wrap, media query at 640px, no fixed widths that would force horizontal scroll at 375px. Independently reran: 7/7 new tests pass, 60/60 full suite pass, tsc --noEmit clean, npm run build succeeds with /api/tableau-de-bord marked dynamic (ƒ).
