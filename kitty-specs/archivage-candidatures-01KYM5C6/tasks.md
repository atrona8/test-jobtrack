# Tasks: Archivage des candidatures

**Feature dir**: `kitty-specs/archivage-candidatures-01KYM5C6/`
**Branch**: `feat/jobtrack-candidatures` (planning base = merge target)
**Input**: plan.md, spec.md, data-model.md, contracts/archivage-api.yaml, research.md, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Schéma Prisma : champ `archivee Boolean @default(false)` sur `Candidature` | WP01 | |
| T002 | Migration Prisma additive pour `archivee` | WP01 | |
| T003 | `candidature-service.ts` — `archiverCandidature`/`desarchiverCandidature` (FR-001, FR-002, FR-006) | WP01 | |
| T004 | `candidature-service.ts` — `listerCandidatures` accepte un filtre `archivee?: boolean` (FR-003, FR-004) | WP01 | |
| T005 | [P] Tests unitaires du service (archivage, filtre, indépendance du statut) | WP01 | [P] |
| T006 | Route `GET /api/candidatures` — paramètre `?archivee=true\|false` (FR-003, FR-004) | WP02 | |
| T007 | Nouvelle route `POST /api/candidatures/:id/archive` (FR-001, FR-002, FR-006) | WP02 | |
| T008 | `dashboard-service.ts` — `compterCandidaturesActives` exclut aussi `archivee: true` (FR-007) | WP02 | |
| T009 | [P] Tests d'intégration API + tests unitaires dashboard-service (contrat, exclusion tableau de bord) | WP02 | [P] |
| T010 | Page liste `/candidatures` — toggle Actives/Archivées + bouton Archiver, rendu inconditionnel quel que soit le statut (FR-001, FR-002, FR-003, FR-004, FR-008) | WP03 | |
| T011 | Page détail candidature — bouton Archiver/Désarchiver + badge "Archivée", rendu inconditionnel quel que soit le statut (FR-001, FR-002, FR-005, FR-006, FR-008) | WP03 | |
| T012 | Styles CSS (extension `candidatures.module.css`, NFR-001) | WP03 | |
| T013 | Vérification manuelle des 5 scénarios `quickstart.md` (mobile + desktop) | WP03 | |

## Work Packages

### WP01 — Modèle de données et service métier

- **Goal**: Ajouter le champ `archivee` au schéma, la migration associée, et les fonctions de service (archiver, désarchiver, filtrer la liste), indépendamment du statut de workflow existant.
- **Priority**: P1 (bloquant pour WP02)
- **Independent test**: en appelant directement `archiverCandidature`/`desarchiverCandidature`/`listerCandidatures({archivee})` sur des données Prisma réelles, le champ `archivee` bascule correctement sans jamais toucher `statutActif`, l'historique, ou les entretiens ; une candidature à n'importe quel statut peut être archivée.
- **Included subtasks**:
  - [x] T001 Schéma Prisma
  - [x] T002 Migration
  - [x] T003 `archiverCandidature`/`desarchiverCandidature`
  - [x] T004 Filtre `listerCandidatures`
  - [x] T005 [P] Tests unitaires
- **Dependencies**: none
- **Estimated prompt size**: ~330 lines

### WP02 — API et intégration tableau de bord

- **Goal**: Exposer le filtre d'archivage sur la liste, une route d'action pour archiver/désarchiver, et exclure les candidatures archivées du calcul `candidaturesActives` du tableau de bord.
- **Priority**: P1
- **Independent test**: `GET /api/candidatures?archivee=true` ne retourne que les archivées (et `?archivee=false`/absent que les actives) ; `POST /api/candidatures/:id/archive` bascule l'état et est réversible ; le nombre de candidatures actives affiché par `GET /api/tableau-de-bord` diminue de 1 après archivage d'une candidature auparavant active.
- **Included subtasks**:
  - [x] T006 Filtre `GET /api/candidatures`
  - [x] T007 Route `POST /api/candidatures/:id/archive`
  - [x] T008 Exclusion dans `dashboard-service.ts`
  - [x] T009 [P] Tests d'intégration + unitaires
- **Dependencies**: WP01
- **Estimated prompt size**: ~350 lines

### WP03 — Interface utilisateur

- **Goal**: Exposer les actions archiver/désarchiver et le toggle de visibilité sur la liste et le détail, avec mise à jour immédiate sans rechargement complet.
- **Priority**: P1
- **Independent test**: en suivant `quickstart.md`, un utilisateur peut archiver depuis la liste ou le détail (n'importe quel statut), la candidature disparaît immédiatement de la liste principale, réapparaît via le toggle "Archivées" avec toutes ses données intactes, et peut être désarchivée — sur mobile et desktop.
- **Included subtasks**:
  - [ ] T010 Page liste : toggle + bouton Archiver
  - [ ] T011 Page détail : bouton Archiver/Désarchiver + badge
  - [ ] T012 Styles CSS responsive
  - [ ] T013 Vérification manuelle des scénarios `quickstart.md`
- **Dependencies**: WP02
- **Estimated prompt size**: ~340 lines

## Parallelization Notes

- WP01 doit être fait en premier (fondation du champ `archivee`).
- WP02 dépend de WP01 (service) ; WP03 dépend de WP02 (routes API).
- Mission essentiellement séquentielle (WP01 → WP02 → WP03), comme les missions précédentes : le modèle de données conditionne le service, qui conditionne l'API, qui conditionne l'UI.
- À l'intérieur de chaque WP, les tests (T005, T009) peuvent être écrits en parallèle du reste une fois les fonctions/routes en place, mais restent dans la même WP car ils partagent les mêmes fichiers.

## MVP Scope Recommendation

WP01 + WP02 constituent le MVP fonctionnel minimal (API complète, testable via tests d'intégration, sans interface). WP03 est nécessaire pour l'usage réel par l'utilisateur final.
