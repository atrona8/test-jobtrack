# Tasks: Entretiens à venir

**Feature dir**: `kitty-specs/entretiens-01KYJ0QN/`
**Branch**: `feat/jobtrack-candidatures` (planning base = merge target)
**Input**: plan.md, spec.md, data-model.md, contracts/entretiens-api.yaml, research.md, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Schéma Prisma : `model Entretien` + `enum ModeEntretien` + relation `Candidature.entretiens` | WP01 | |
| T002 | Migration Prisma pour la table `Entretien` | WP01 | |
| T003 | Test unitaire fondation : un `Entretien` peut être créé et relié à une `Candidature` | WP01 | |
| T004 | `entretien-service.ts::creerEntretien` — validation mode/lien/adresse + appel à `changerStatut` (FR-001 à FR-004) | WP02 | |
| T005 | `entretien-service.ts::listerEntretiensAVenir` + `listerEntretiensPourCandidature` (FR-005 à FR-008) | WP02 | |
| T006 | `entretien-service.ts::modifierEntretien` + `supprimerEntretien` (FR-009) | WP02 | |
| T007 | Routes API : `POST/GET /api/entretiens`, `PATCH/DELETE /api/entretiens/[id]` | WP02 | |
| T008 | [P] Tests unitaires du service (validation XOR, tri, filtre "à venir", suppression sans effet de statut) | WP02 | [P] |
| T009 | [P] Tests d'intégration API (contrat des routes, effet de bord FR-004 bout en bout) | WP02 | [P] |
| T010 | Page dédiée `/entretiens` (liste triée, entreprise/poste/date/mode) | WP03 | |
| T011 | Section entretiens dans le détail candidature (ajout, liste passés/à venir, édition/suppression) | WP03 | |
| T012 | Styles CSS responsive (`entretiens.module.css`) | WP03 | |
| T013 | Vérification manuelle des 5 scénarios `quickstart.md` (mobile + desktop) | WP03 | |

## Work Packages

### WP01 — Fondations : modèle de données Entretien

- **Goal**: Poser le schéma de données (table `Entretien`, enum `ModeEntretien`) sur lequel WP02 et WP03 s'appuient.
- **Priority**: P1 (bloquant pour WP02 et WP03)
- **Independent test**: `npx prisma migrate dev` s'exécute sans erreur et crée la table `Entretien` ; un `Entretien` créé directement via Prisma Client est bien relié à sa `Candidature` et consultable via `candidature.entretiens`.
- **Included subtasks**:
  - [ ] T001 Schéma Prisma : `model Entretien` + `enum ModeEntretien`
  - [ ] T002 Migration Prisma
  - [ ] T003 Test unitaire fondation
- **Dependencies**: none
- **Estimated prompt size**: ~230 lines

### WP02 — Service métier et API entretiens

- **Goal**: Implémenter la création (avec effet de bord sur le statut), la consultation (liste à venir + par candidature), la modification et la suppression d'entretiens, exposées via l'API REST définie dans `contracts/entretiens-api.yaml`.
- **Priority**: P1
- **Independent test**: un client HTTP peut créer un entretien (visio ou présentiel) pour une candidature existante, voir le statut de cette candidature passer à "Entretien planifié", lister les entretiens à venir triés chronologiquement, et modifier/supprimer un entretien sans effet sur le statut.
- **Included subtasks**:
  - [ ] T004 `creerEntretien` (validation + effet de bord `changerStatut`)
  - [ ] T005 `listerEntretiensAVenir` + `listerEntretiensPourCandidature`
  - [ ] T006 `modifierEntretien` + `supprimerEntretien`
  - [ ] T007 Routes API (création/liste, modification/suppression)
  - [ ] T008 [P] Tests unitaires du service
  - [ ] T009 [P] Tests d'intégration API
- **Dependencies**: WP01
- **Estimated prompt size**: ~480 lines

### WP03 — Interface utilisateur : page dédiée et intégration détail candidature

- **Goal**: Rendre les entretiens visibles et gérables : page transverse `/entretiens`, et section dédiée dans le détail de chaque candidature.
- **Priority**: P1
- **Independent test**: en suivant `quickstart.md`, un utilisateur peut ajouter un entretien depuis une candidature (2 interactions max), le retrouver sur `/entretiens` trié chronologiquement, et le modifier/supprimer — sur mobile et desktop.
- **Included subtasks**:
  - [ ] T010 Page `/entretiens`
  - [ ] T011 Section entretiens du détail candidature
  - [ ] T012 Styles CSS responsive
  - [ ] T013 Vérification manuelle des scénarios `quickstart.md`
- **Dependencies**: WP02
- **Estimated prompt size**: ~360 lines

## Parallelization Notes

- WP01 doit être fait en premier (fondation du schéma).
- WP02 dépend de WP01 (même schéma de données).
- WP03 dépend de WP02 (consomme les routes API entretiens).
- À l'intérieur de WP02, T008 et T009 (tests) peuvent être écrits en parallèle des routes une fois le service en place, mais restent dans la même WP car ils partagent les mêmes fichiers de service/route.
- Mission essentiellement séquentielle (WP01 → WP02 → WP03), comme la mission Candidatures : le modèle de données conditionne le service, qui conditionne l'UI.

## MVP Scope Recommendation

WP01 + WP02 constituent le MVP fonctionnel minimal (API complète, testable via tests d'intégration, sans interface). WP03 est nécessaire pour l'usage réel par l'utilisateur final.
