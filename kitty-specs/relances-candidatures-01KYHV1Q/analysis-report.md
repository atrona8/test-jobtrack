---
schema_version: 1
artifact_type: spec-kitty.analysis-report
command: /spec-kitty.analyze
mission_slug: relances-candidatures-01KYHV1Q
mission_id: 01KYHV1Q94T29V70NMG0G3TQ4D
generated_at: '2026-07-27T13:34:46.665950+00:00'
analyzer_agent: unknown
input_artifacts:
  spec.md:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/kitty-specs/relances-candidatures-01KYHV1Q/spec.md
    sha256: 9fca9803e228ca4438d672efb29e00a87d501192cc3f6c6677cd8c8871d2191a
  plan.md:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/kitty-specs/relances-candidatures-01KYHV1Q/plan.md
    sha256: 130d9d607604207a27c9f6b48f37b1449952c3a8f7b4c4fd9dc8185543340d18
  tasks.md:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/kitty-specs/relances-candidatures-01KYHV1Q/tasks.md
    sha256: 942e7144f0b10efeea479378acb0d49be6aa091034c766383e041c4da3a76b79
  charter:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/.kittify/charter/charter.md
    sha256: d420654aa0575aed4cb247052bd1f87244a7e621db9c538225474ff757974842
verdict: blocked
issue_counts:
  low: 0
  medium: 1
  critical: 0
  high: 1
  info: 0
findings:
- id: I1
  severity: high
  category: inconsistency
  summary: WP02/T006 asks for automated 'integration tests' that assert a badge appears in rendered Server Component output, but plan.md's declared testing approach (Vitest, unit + API-contract integration) and this codebase's existing convention (tests/integration/candidatures-api.test.ts drives route handlers only, vitest environment is "node", no jsdom/@testing-library/playwright dependency) have no established way to assert on rendered page markup.
- id: C1
  severity: medium
  category: coverage
  summary: NFR-001 and NFR-002 have no requirement_refs entry in any WP frontmatter, unlike candidatures-01KY7EF3/WP03 which explicitly mapped all 3 of its NFRs — the requirements are addressed in task prose (T005, overall design) but not formally tracked.
---

## Specification Analysis Report

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | plan.md (Technical Context → Testing); tasks.md WP02 T006; tasks/WP02-affichage-badge-relance.md | T006 requires proving the badge renders in the list/detail pages, but the only testing approach this project has declared and established is Vitest with `environment: "node"` plus black-box route-handler tests (`tests/integration/candidatures-api.test.ts` — no jsdom, no `@testing-library/react`, no Playwright as a dependency; mission `candidatures-01KY7EF3`'s only UI-level check was a manual, non-committed Playwright session). This mission introduces no new API route (`contracts/README.md` confirms), so there is nothing at the route-handler level to assert the badge against — `page.tsx`/`[id]/page.tsx` are async Server Components fetching Prisma directly, and rendering them to inspect output is not something the current stack does anywhere else. | Before implementation, decide and record one approach: (a) narrow T006 to assert `calculerRelanceInfo`/page-level data-shaping logic only (e.g., a small exported "row view-model" function returning `{ ...candidature, aRelancer }`) plus a manual visual check of the 4 `quickstart.md` scenarios (mirroring how `candidatures-01KY7EF3`/WP03 handled UI verification — ad hoc Playwright, not a committed dependency), or (b) explicitly add a rendering-test dependency (e.g. `@testing-library/react` + `jsdom` environment) as a deliberate stack addition, updating `plan.md`'s Testing line and Charter Check accordingly. Either is fine; leaving it unresolved risks WP02 stalling on an untestable acceptance criterion. |
| C1 | Coverage | MEDIUM | kitty-specs/relances-candidatures-01KYHV1Q/tasks/WP02-affichage-badge-relance.md (frontmatter `requirement_refs`) | `requirement_refs` on WP01/WP02 cover FR-001 through FR-007 completely, but NFR-001 (responsive) and NFR-002 (no scheduled job) have no WP frontmatter mapping at all, even though T005 explicitly implements NFR-001 and the whole IC-01/IC-02 design exists to satisfy NFR-002. `candidatures-01KY7EF3`'s WP03 set a precedent by mapping NFR-001/002/003 explicitly. | Run `spec-kitty agent tasks map-requirements --wp WP02 --refs NFR-001,NFR-002 --mission relances-candidatures-01KYHV1Q` (union mode, keeps the existing FR-004..007 refs) so NFR coverage is tracked the same way FR coverage is. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 (calcul de la durée depuis dernier passage à statut envoyé) | Yes | T001, T002 | Mapped in WP01 `requirement_refs`. |
| FR-002 (seuil de 10 jours révolus) | Yes | T001, T002 | Mapped in WP01 `requirement_refs`; T002 has a dedicated boundary test case. |
| FR-003 (seul le statut "Candidature envoyée" est éligible) | Yes | T001, T002 | Mapped in WP01 `requirement_refs`; T002 has a dedicated non-eligible-status test case. |
| FR-004 (badge dans la liste) | Yes | T003 | Mapped in WP02 `requirement_refs`. |
| FR-005 (badge dans le détail) | Yes | T004 | Mapped in WP02 `requirement_refs`. |
| FR-006 (le badge disparaît au changement de statut) | Yes | T003, T004 | Mapped in WP02 `requirement_refs`; relies on the derived-computation design rather than dedicated disappearance code. |
| FR-007 (aucune notification) | Yes | T003, T004 (Context & Constraints, Review Guidance) | Mapped in WP02 `requirement_refs`; enforced as a negative constraint, not a positive build step — reasonable for a MUST-NOT requirement. |
| NFR-001 (responsive 375px/1440px) | Yes (content only) | T005 | **Not** in any WP's `requirement_refs` — see C1. |
| NFR-002 (calcul dérivé, pas de job planifié) | Yes (content only) | Whole IC-01/IC-02 design | **Not** in any WP's `requirement_refs` — see C1. |
| C-001..C-004 (constraints) | N/A | — | Constraints are guardrails, not deliverables — no dedicated task expected, consistent with `candidatures-01KY7EF3`'s own tasks.md convention. |

**Charter Alignment Issues:** None. No MUST principle is violated: languages/frameworks stay within what the project already declares (TypeScript/Next.js/Prisma/Vitest via `package.json`), no new quality gate is invoked beyond the existing `npx vitest run` / `npx tsc --noEmit` / `npm run build`, and deployment stays within macOS/Linux dev environments with no new infrastructure.

**Unmapped Tasks:** None — all 6 subtasks (T001-T006) trace to at least one FR.

**Metrics:**

- Total Requirements: 7 FR + 2 NFR + 4 C = 13
- Total Tasks: 6 (T001-T006), rolled into 2 WPs
- Coverage % (requirements with ≥1 task, FR+NFR only): 9/9 = 100% in task content; 7/9 = 78% formally tracked in WP `requirement_refs` (the gap is C1)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0
