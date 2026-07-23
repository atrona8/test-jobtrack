# Tasks: Candidatures — ajout et suivi de statut

**Feature dir**: `kitty-specs/candidatures-01KY7EF3/`
**Branch**: `feat/jobtrack-candidatures` (planning base = merge target)
**Input**: plan.md, spec.md, data-model.md, contracts/candidatures-api.yaml, research.md, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Initialiser le projet Next.js (App Router, TypeScript) | WP01 | |
| T002 | Schéma Prisma : Candidature + StatutHistorique + enum Statut (7 valeurs) | WP01 | |
| T003 | Migration initiale + client Prisma (`src/lib/db.ts`) | WP01 | |
| T004 | Test unitaire : statut par défaut = CANDIDATURE_ENVOYEE à la création | WP01 | |
| T005 | `candidature-service.ts` : `creerCandidature` (FR-001, FR-002, FR-003) | WP02 | |
| T006 | `candidature-service.ts` : `mettreAJourCandidature` (FR-011) + `changerStatut` transactionnel (FR-006 à FR-009) | WP02 | |
| T007 | Routes API : `POST /api/candidatures`, `GET /api/candidatures`, `GET /api/candidatures/[id]` | WP02 | |
| T008 | Routes API : `PATCH /api/candidatures/[id]`, `POST /api/candidatures/[id]/statut` | WP02 | |
| T009 | Tests unitaires de la machine à états (transitions directes, historique jamais perdu) | WP02 | [P] |
| T010 | Tests d'intégration boîte noire sur toutes les routes (contrat `contracts/candidatures-api.yaml`) | WP02 | [P] |
| T011 | Page `/candidatures/nouvelle` : formulaire minimal (entreprise + poste requis) | WP03 | |
| T012 | Page `/candidatures` : liste responsive avec statut actif | WP03 | |
| T013 | Page `/candidatures/[id]` : détail, édition champs optionnels, changement de statut, historique | WP03 | |
| T014 | Vérification manuelle des 5 scénarios de `quickstart.md` (mobile + desktop) | WP03 | |

## Work Packages

### WP01 — Fondations : projet Next.js et schéma de données

- **Goal**: Poser la base technique (scaffold Next.js/TypeScript, schéma Prisma) sur laquelle toutes les autres WPs s'appuient.
- **Priority**: P1 (bloquant pour WP02 et WP03)
- **Independent test**: `npx prisma migrate dev` s'exécute sans erreur et crée les tables `Candidature`/`StatutHistorique` ; une candidature créée directement via Prisma Client a bien `statutActif = CANDIDATURE_ENVOYEE` par défaut.
- **Included subtasks**:
  - [ ] T001 Initialiser le projet Next.js (App Router, TypeScript)
  - [ ] T002 Schéma Prisma : Candidature + StatutHistorique + enum Statut
  - [ ] T003 Migration initiale + client Prisma (`src/lib/db.ts`)
  - [ ] T004 Test unitaire : statut par défaut à la création
- **Dependencies**: none
- **Estimated prompt size**: ~250 lines

### WP02 — Logique métier et API candidatures

- **Goal**: Implémenter la création, la consultation, la mise à jour et la machine à états de statut (avec historique jamais perdu) exposées via l'API REST définie dans `contracts/candidatures-api.yaml`.
- **Priority**: P1 (couvre le flux critique n°1 du PRD)
- **Independent test**: un client HTTP peut créer une candidature avec seulement entreprise+poste, la faire évoluer vers n'importe quel statut (y compris un saut direct intermédiaire→terminal), et relire un historique complet et jamais tronqué.
- **Included subtasks**:
  - [ ] T005 `creerCandidature` (FR-001, FR-002, FR-003)
  - [ ] T006 `mettreAJourCandidature` + `changerStatut` transactionnel (FR-006 à FR-009, FR-011)
  - [ ] T007 Routes de création/lecture (`POST /api/candidatures`, `GET /api/candidatures`, `GET /api/candidatures/[id]`)
  - [ ] T008 Routes de mise à jour (`PATCH /api/candidatures/[id]`, `POST /api/candidatures/[id]/statut`)
  - [ ] T009 [P] Tests unitaires de la machine à états
  - [ ] T010 [P] Tests d'intégration boîte noire sur toutes les routes
- **Dependencies**: WP01
- **Estimated prompt size**: ~480 lines

### WP03 — Interface utilisateur : liste, création rapide, détail

- **Goal**: Offrir une interface responsive permettant d'exécuter les deux flux critiques du PRD (création en moins de 30s, changement de statut en 2 interactions max) sur mobile et desktop.
- **Priority**: P1
- **Independent test**: en suivant `quickstart.md`, un utilisateur peut créer une candidature (entreprise+poste), la retrouver dans la liste, et changer son statut en 2 clics/taps, sur un viewport mobile et desktop.
- **Included subtasks**:
  - [ ] T011 Page `/candidatures/nouvelle`
  - [ ] T012 Page `/candidatures` (liste)
  - [ ] T013 Page `/candidatures/[id]` (détail + historique + changement de statut)
  - [ ] T014 Vérification manuelle des scénarios `quickstart.md`
- **Dependencies**: WP02
- **Estimated prompt size**: ~320 lines

## Parallelization Notes

- WP01 doit être fait en premier (fondation).
- WP02 dépend de WP01 (même schéma de données).
- WP03 dépend de WP02 (consomme les routes API).
- À l'intérieur de WP02, T009 et T010 (tests) peuvent être écrits en parallèle des routes une fois le service en place, mais restent dans la même WP car ils partagent les mêmes fichiers de service/route.
- Cette mission est essentiellement séquentielle (WP01 → WP02 → WP03) : le flux critique n°1 (création + suivi de statut) ne peut pas être découpé en travaux véritablement parallèles sans dupliquer le fichier `candidature-service.ts` entre WPs.

## MVP Scope Recommendation

WP01 + WP02 constituent le MVP fonctionnel minimal (API complète, testable via `curl`/tests d'intégration, sans interface). WP03 est nécessaire pour l'usage réel par l'utilisateur final (interface web).
