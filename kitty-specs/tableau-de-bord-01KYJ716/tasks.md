# Tasks: Tableau de bord et vue Aujourd'hui

**Feature dir**: `kitty-specs/tableau-de-bord-01KYJ716/`
**Branch**: `feat/jobtrack-candidatures` (planning base = merge target)
**Input**: plan.md, spec.md, data-model.md, contracts/tableau-de-bord-api.yaml, research.md, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | `dashboard-service.ts` — `candidaturesActives` (FR-001) | WP01 | |
| T002 | `dashboard-service.ts` — `tauxReponse` paramétrable (FR-002, FR-003, FR-004, edge case division par zéro) | WP01 | |
| T003 | `dashboard-service.ts` — `entretiensCetteSemaine` (FR-006, semaine ISO) | WP01 | |
| T004 | `dashboard-service.ts` — `obtenirVueAujourdhui` exportée (FR-007, réutilise `estARelancer`) | WP01 | |
| T005 | `dashboard-service.ts` — `obtenirTableauDeBord(periodeJours)` (composition + validation période) | WP01 | |
| T006 | [P] Tests unitaires `dashboard-service.test.ts` | WP01 | [P] |
| T007 | Route API `GET /api/tableau-de-bord` (FR-005, FR-008, NFR-002 : `dynamic = "force-dynamic"`) | WP02 | |
| T008 | Page d'accueil : remplacement du placeholder par le tableau de bord + sélecteur de période (FR-005, FR-007, FR-008) | WP02 | |
| T009 | Styles CSS responsive `dashboard.module.css` (NFR-001) | WP02 | |
| T010 | [P] Tests d'intégration `tableau-de-bord-api.test.ts` (incl. vérification explicite NFR-002) | WP02 | [P] |
| T011 | Vérification manuelle des 5 scénarios `quickstart.md` (mobile + desktop) | WP02 | |

## Work Packages

### WP01 — Service d'agrégation du tableau de bord

- **Goal**: Calculer les 4 métriques/vues du tableau de bord (candidatures actives, taux de réponse paramétrable, entretiens de la semaine, vue Aujourd'hui) à partir des données existantes, sans dupliquer la logique métier des missions Relances/Entretiens.
- **Priority**: P1 (bloquant pour WP02)
- **Independent test**: en appelant directement `obtenirTableauDeBord(periodeJours)` sur des données Prisma réelles (candidatures à statuts variés, entretiens à diverses dates), chacune des 4 valeurs retournées correspond exactement au calcul attendu, y compris le cas `denominateur === 0` → `valeur: null`.
- **Included subtasks**:
  - [ ] T001 `candidaturesActives`
  - [ ] T002 `tauxReponse`
  - [ ] T003 `entretiensCetteSemaine`
  - [ ] T004 `obtenirVueAujourdhui`
  - [ ] T005 `obtenirTableauDeBord(periodeJours)`
  - [ ] T006 [P] Tests unitaires
- **Dependencies**: none
- **Estimated prompt size**: ~430 lines

### WP02 — API et page d'accueil

- **Goal**: Exposer le service d'agrégation via `GET /api/tableau-de-bord` et remplacer la page d'accueil placeholder par le rendu du tableau de bord avec sélecteur de période, responsive mobile/desktop.
- **Priority**: P1
- **Independent test**: en suivant `quickstart.md`, ouvrir `/` affiche les 3 métriques et la vue Aujourd'hui conformes aux données réelles ; changer la période (7/30/90) recalcule le taux de réponse sans rechargement complet de la page ; sur 375px et 1440px, aucun chevauchement ni scroll horizontal.
- **Included subtasks**:
  - [ ] T007 Route API `GET /api/tableau-de-bord`
  - [ ] T008 Page d'accueil (remplacement + sélecteur de période)
  - [ ] T009 Styles CSS responsive
  - [ ] T010 [P] Tests d'intégration API
  - [ ] T011 Vérification manuelle des scénarios `quickstart.md`
- **Dependencies**: WP01
- **Estimated prompt size**: ~400 lines

## Parallelization Notes

- WP01 doit être fait en premier (WP02 consomme `obtenirTableauDeBord` par import direct).
- Mission essentiellement séquentielle (WP01 → WP02), comme les 3 missions précédentes : le service d'agrégation conditionne l'API et l'UI.
- À l'intérieur de chaque WP, les tests (T006, T010) peuvent être écrits en parallèle du reste une fois les fonctions/routes en place, mais restent dans la même WP car ils partagent les mêmes fichiers.

## MVP Scope Recommendation

WP01 seul est déjà un livrable testable (service pur, testé unitairement) mais sans valeur utilisateur visible. WP01 + WP02 ensemble constituent le MVP complet et utilisable de cette mission — les deux WP sont nécessaires pour tout usage réel.
