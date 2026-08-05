# Tasks: Recherche et filtre des candidatures

**Feature dir**: `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/`
**Branch**: `feat/jobtrack-candidatures` (planning base = merge target)
**Input**: plan.md, spec.md, data-model.md, research.md, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | `FiltresCandidature` interface + `filtrerCandidatures` skeleton (`src/lib/candidature-filters.ts`) | WP01 | |
| T002 | Filtre entreprise — recherche partielle insensible à la casse (FR-001) | WP01 | |
| T003 | Filtre statut — multi-sélection, union (FR-002) | WP01 | |
| T004 | Filtre plage de dates — bornes incluses, exclusion des dates absentes (FR-003) | WP01 | |
| T005 | Combinaison ET des trois filtres + identité si aucun filtre actif (FR-004, FR-006) | WP01 | |
| T006 | Tests unitaires (FR-001 à FR-004, FR-006, edge cases) | WP01 | |
| T007 | Ajouter `dateCandidature` à `CandidatureListItem` (déjà renvoyé par l'API) | WP02 | [P] |
| T008 | État des filtres dans `page.tsx`, indépendant du toggle actives/archivées (FR-005) | WP02 | |
| T009 | Contrôles UI — recherche, cases à cocher statut, plage de dates (FR-001 à FR-003) | WP02 | |
| T010 | Application de `filtrerCandidatures()` + action "Réinitialiser les filtres" (FR-006, FR-008) | WP02 | |
| T011 | État vide dédié "aucun résultat filtré", distinct de la liste vide (FR-007) | WP02 | |
| T012 | Styles responsives des contrôles (375px / 1440px) — NFR-001 | WP02 | [P] |

## Work Packages

### WP01 — Logique de filtrage (fonction pure)

- **Goal**: Fournir une fonction pure et testée, indépendante de React, qui combine les trois critères de filtre (entreprise, statut multi-sélection, plage de dates) selon une logique ET.
- **Priority**: P1 (bloquant pour WP02)
- **Independent test**: des appels directs à `filtrerCandidatures()` avec des tableaux construits à la main (entreprises variées, statuts variés, dates variées y compris absentes) retournent le bon sous-ensemble dans chaque cas, sans toucher à l'UI.
- **Included subtasks**:
  - [x] T001 `FiltresCandidature` interface + squelette de `filtrerCandidatures`
  - [x] T002 Filtre entreprise (FR-001)
  - [x] T003 Filtre statut multi-sélection (FR-002)
  - [x] T004 Filtre plage de dates (FR-003)
  - [x] T005 Combinaison ET + identité si aucun filtre (FR-004, FR-006)
  - [x] T006 Tests unitaires (FR-001 à FR-004, FR-006, edge cases)
- **Dependencies**: none
- **Estimated prompt size**: ~380 lines

### WP02 — Interface utilisateur (contrôles de filtre)

- **Goal**: Exposer les contrôles de filtre sur la page liste des candidatures et appliquer `filtrerCandidatures()` sur les données déjà chargées de la vue actuellement sélectionnée (actives ou archivées), sans nouvelle route ni rechargement de page.
- **Priority**: P1
- **Independent test**: en suivant `quickstart.md` (scénarios 1 à 6), chaque filtre — seul et combiné — restreint la liste au bon sous-ensemble, "Réinitialiser les filtres" restaure la vue complète, le toggle actives/archivées reste indépendant des filtres, et l'état vide filtré est visuellement distinct de l'état vide "aucune candidature".
- **Included subtasks**:
  - [ ] T007 [P] `dateCandidature` dans `CandidatureListItem`
  - [ ] T008 État des filtres, indépendant du toggle (FR-005)
  - [ ] T009 Contrôles UI (recherche, statuts, dates)
  - [ ] T010 Application du filtre + réinitialisation (FR-006, FR-008)
  - [ ] T011 État vide filtré dédié (FR-007)
  - [ ] T012 [P] Styles responsives (NFR-001)
- **Dependencies**: WP01
- **Estimated prompt size**: ~450 lines

## Parallelization Notes

- WP01 doit être fait en premier (WP02 importe directement `filtrerCandidatures` et `FiltresCandidature`).
- À l'intérieur de WP02, T007 (typage) et T012 (CSS) peuvent être faits en parallèle du reste (fichiers/préoccupations indépendants) ; T009/T010/T011 sont séquentiels (les contrôles doivent exister avant de les brancher sur le filtrage, qui doit exister avant l'état vide dédié).
- Mission volontairement séquentielle (WP01 → WP02), comme `relances-candidatures-01KYHV1Q` : extension ciblée d'une seule page existante, pas un sous-système justifiant des lanes parallèles.

## MVP Scope Recommendation

WP01 seul est déjà testable et démontre les règles métier (via les tests unitaires), mais n'apporte aucune valeur utilisateur visible sans WP02. Les deux WPs constituent ensemble le scope minimal livrable de cette mission.
