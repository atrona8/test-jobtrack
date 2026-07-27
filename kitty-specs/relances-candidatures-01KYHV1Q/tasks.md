# Tasks: Relances automatiques

**Feature dir**: `kitty-specs/relances-candidatures-01KYHV1Q/`
**Branch**: `feat/jobtrack-candidatures` (planning base = merge target)
**Input**: plan.md, spec.md, data-model.md, contracts/README.md, research.md, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Utilitaire pur `estARelancer`/`calculerRelanceInfo` (`src/app/candidatures/_lib/relance.ts`) — FR-001, FR-002, FR-003 | WP01 | |
| T002 | Tests unitaires du calcul (seuil, retour de statut, autre statut actif) | WP01 | |
| T003 | Badge "à relancer" sur la page liste `src/app/candidatures/page.tsx` — FR-004, FR-006 | WP02 | |
| T004 | Badge "à relancer" sur la page détail `src/app/candidatures/[id]/page.tsx` — FR-005, FR-006 | WP02 | |
| T005 | Style CSS du badge, responsive mobile/desktop — NFR-001 | WP02 | [P] |
| T006 | Tests d'intégration (données réelles Prisma) + vérification manuelle du rendu du badge (liste + détail) | WP02 | |

## Work Packages

### WP01 — Calcul de l'éligibilité "à relancer"

- **Goal**: Fournir une fonction pure et testée, réutilisable par la liste et le détail, qui détermine si une candidature est "à relancer" à partir de son statut actif et de son historique.
- **Priority**: P1 (bloquant pour WP02)
- **Independent test**: des appels directs à la fonction avec des historiques construits à la main (statut envoyé depuis 5/10/11 jours, autre statut actif, retour manuel à "Candidature envoyée") retournent le bon booléen dans chaque cas, sans toucher à l'UI.
- **Included subtasks**:
  - [x] T001 `estARelancer` / `calculerRelanceInfo` (FR-001, FR-002, FR-003)
  - [x] T002 Tests unitaires du calcul (seuil pile, retour de statut, autre statut)
- **Dependencies**: none
- **Estimated prompt size**: ~230 lines

### WP02 — Affichage du badge (liste + détail)

- **Goal**: Rendre le badge "à relancer" visible et cohérent sur la liste des candidatures et sur la page de détail, en réutilisant exclusivement l'utilitaire de WP01, responsive sur mobile et desktop.
- **Priority**: P1
- **Independent test**: en suivant `quickstart.md`, une candidature au statut "Candidature envoyée" depuis plus de 10 jours affiche le badge à la fois dans la liste et le détail ; il disparaît des deux dès que le statut change ; une candidature à un autre statut, même ancien, n'affiche jamais le badge.
- **Included subtasks**:
  - [ ] T003 Intégration du badge dans la page liste (FR-004, FR-006)
  - [ ] T004 Intégration du badge dans la page détail (FR-005, FR-006)
  - [ ] T005 [P] Style CSS responsive du badge (NFR-001)
  - [ ] T006 Tests d'intégration (données réelles Prisma, tous les cas de `quickstart.md`) + vérification manuelle du rendu
- **Dependencies**: WP01
- **Estimated prompt size**: ~380 lines

## Parallelization Notes

- WP01 doit être fait en premier (WP02 importe directement sa fonction de calcul).
- À l'intérieur de WP02, T005 (CSS) peut être écrit en parallèle de T003/T004 (même fichiers de page, mais classes CSS indépendantes de la logique de rendu) ; T006 (tests d'intégration) doit suivre T003+T004 pour avoir quelque chose à tester.
- Mission volontairement séquentielle (WP01 → WP02) : c'est une extension ciblée d'une seule mission précédente (candidatures-01KY7EF3), pas un sous-système qui bénéficierait d'un découpage en lanes parallèles.

## MVP Scope Recommendation

WP01 seul est déjà testable et démontre la règle métier (via les tests unitaires), mais n'apporte aucune valeur utilisateur visible sans WP02. Les deux WPs constituent ensemble le scope minimal de cette mission (pas de sous-ensemble livrable seul côté utilisateur).
