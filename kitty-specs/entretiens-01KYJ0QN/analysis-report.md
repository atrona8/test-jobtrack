---
schema_version: 1
artifact_type: spec-kitty.analysis-report
command: /spec-kitty.analyze
mission_slug: entretiens-01KYJ0QN
mission_id: 01KYJ0QNDNQP6VJ4CSJJGX06YP
generated_at: '2026-07-27T15:12:26.404946+00:00'
analyzer_agent: unknown
input_artifacts:
  spec.md:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/kitty-specs/entretiens-01KYJ0QN/spec.md
    sha256: 50546503c2fcff1b588ae84c20c406cbae4dcef52375c5dbe0fdfbe9e125ad61
  plan.md:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/kitty-specs/entretiens-01KYJ0QN/plan.md
    sha256: ed75047ca781cabf2c2e87b18aeebb7c6d6e5f8f89d1569cf6f46447aac70042
  tasks.md:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/kitty-specs/entretiens-01KYJ0QN/tasks.md
    sha256: 9d6d8d687eaa9e2bc128ef3f5a3b9cd194fa656e17368721d93d29b105ca27aa
  charter:
    path: /Users/xaamga/Documents/omar_sylla_work/tests/test_speckit/test-jobtrack/.kittify/charter/charter.md
    sha256: d420654aa0575aed4cb247052bd1f87244a7e621db9c538225474ff757974842
verdict: blocked
issue_counts:
  high: 1
  medium: 1
  low: 0
  critical: 0
  info: 0
findings:
- id: I1
  severity: high
  category: underspecification
  summary: WP02/T006's modifierEntretien only re-validates the FR-002 XOR rule against the merged state but never instructs explicitly nulling the stale lien/adresse field on a mode switch, risking both fields ending up populated in the database after e.g. VISIO→PRESENTIEL.
- id: M1
  severity: medium
  category: underspecification
  summary: WP03/T013's manual verification doesn't explicitly call out counting/timing the '2 interactions max' constraint for NFR-002, unlike the established pattern from candidatures-01KY7EF3/WP03 T014 which explicitly timed each scenario.
---

## Specification Analysis Report

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Underspecification | HIGH | tasks/WP02-service-api-entretiens.md (Subtask T006); data-model.md (Entretien invariant) | `modifierEntretien(id, changes: Partial<...>)` is instructed to "re-validate the FR-002 XOR rule against the resulting merged state" before writing, but nothing tells the implementer to actually **clear** the field belonging to the previous mode when the mode itself changes. A naive `prisma.entretien.update({ where: { id }, data: changes })` with `changes = { mode: "PRESENTIEL", adresse: "..." }` (caller doesn't resend `lien: null`) would pass a merged-state XOR check that only inspects the *new* values it's given, yet leave the row's old `lien` column still populated alongside the new `adresse` — violating the entity's own invariant (`data-model.md`: "exactement un des deux, selon le mode") in the persisted row, even though the request itself looked valid. | Before implementation, add an explicit instruction to T006: when `changes.mode` differs from the entretien's current `mode` (or when validating the merged state generally), the write must set the now-irrelevant field (`lien` or `adresse`) to `null` explicitly — not merely omit it — so the persisted row never has both populated. Add a dedicated unit test case in T008 for exactly this mode-switch scenario (assert the stale field is `null` after the switch). |
| M1 | Underspecification | MEDIUM | tasks/WP03-interface-utilisateur.md (Subtask T013) | T013 asks for a general "manual verification... record concrete findings" pass over the 5 `quickstart.md` scenarios, but unlike `candidatures-01KY7EF3`/WP03's T014 (which explicitly timed each scenario against its NFR budget, e.g. "308ms... far under the 30s NFR-001 budget"), T013 never explicitly instructs counting or timing the "2 interactions maximum" constraint from NFR-002. Without that explicit instruction, the reviewer has no concrete evidence NFR-002 was actually checked rather than assumed. | Add an explicit bullet to T013: while running the quickstart scenarios, count and record the number of interactions needed to add an entretien from the candidature detail page (open form + submit, or fewer), and note the count in the Activity Log entry, mirroring the interaction-counting rigor already established for `candidatures-01KY7EF3`. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 (ajouter un entretien : date+heure) | Yes | T004, T007, T011 | Mapped in WP02 `requirement_refs`. |
| FR-002 (mode VISIO xor PRESENTIEL, champ associé obligatoire) | Yes | T004, T006, T007, T008 | Mapped in WP02; creation path covered, modification path has the I1 gap. |
| FR-003 (plusieurs entretiens par candidature) | Yes | T001 (schema), T004, T008 | Mapped in both WP01 and WP02 `requirement_refs` — schema enables it, service/tests confirm it. |
| FR-004 (passage auto au statut "Entretien planifié") | Yes | T004, T008, T009 | Mapped in WP02; reuses `changerStatut`, tested unit + integration. |
| FR-005 (page dédiée triée) | Yes | T005, T010 | Mapped in WP03. |
| FR-006 (chaque entretien affiche entreprise/poste/date/mode) | Yes | T005, T010 | Mapped in WP03. |
| FR-007 (historique entretiens depuis le détail candidature) | Yes | T005, T011 | Mapped in WP03. |
| FR-008 (pas d'entretien passé dans la liste à venir) | Yes | T005, T008, T009 | Mapped in WP03; filter logic tested at both unit and integration level. |
| FR-009 (modifier/supprimer un entretien) | Yes | T006, T007, T008, T011 | Mapped in WP02; see I1 for a gap in the modification path specifically. |
| NFR-001 (responsive 375/1440) | Yes | T012, T013 | Mapped in WP03. |
| NFR-002 (2 interactions max pour ajouter) | Yes (content only, see M1) | T011, T013 | Mapped in WP03 `requirement_refs`, but T013 doesn't explicitly instruct verifying the interaction count — see M1. |
| C-001..C-004 (constraints) | N/A | — | Constraints are guardrails, not deliverables — no dedicated task expected, consistent with prior missions' convention. |

**Charter Alignment Issues:** None. No MUST principle is violated — languages/frameworks stay within what the project already declares, no new quality gate beyond the existing `npx vitest run` / `npx tsc --noEmit` / `npm run build`, deployment stays within macOS/Linux dev with a single additional Prisma migration (same mechanism already used for `candidatures-01KY7EF3`).

**Unmapped Tasks:** None — all 13 subtasks (T001-T013) trace to at least one FR or NFR.

**Metrics:**

- Total Requirements: 9 FR + 2 NFR + 4 C = 15
- Total Tasks: 13 (T001-T013), rolled into 3 WPs
- Coverage % (requirements with ≥1 task and formally mapped in requirement_refs, FR+NFR only): 11/11 = 100%
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0
