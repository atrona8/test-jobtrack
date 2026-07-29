# Implementation Plan: Recherche et filtre des candidatures

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-07-29 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/spec.md`

## Summary

Ajouter un filtrage combinable (entreprise, statut multi-sélection, plage de
dates) sur la page liste des candidatures (`src/app/candidatures/page.tsx`),
entièrement **côté client** : les filtres s'appliquent aux données déjà
chargées par la vue actuellement affichée (actives ou archivées, toggle de la
mission archivage-candidatures-01KYM5C6), sans nouvelle route ni nouveau
paramètre d'API. La logique de filtrage est extraite dans une fonction pure
et testable (`src/lib/candidature-filters.ts`), séparée du composant React
qui l'appelle.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15.5.21 (App Router), React 19.1.0
**Primary Dependencies**: Aucune nouvelle dépendance — réutilise React (état local du composant) ; pas de librairie de sélecteur de dates tierce (champs HTML natifs `<input type="date">`)
**Storage**: SQLite via Prisma — aucune modification de schéma, aucune migration (filtrage entièrement côté client sur des données déjà lues)
**Testing**: Vitest 4 — tests unitaires (`tests/unit/`) pour la fonction de filtrage pure, même convention que les missions précédentes ; pas de nouveau test d'intégration API (aucune route modifiée)
**Target Platform**: Serveur Node.js (Next.js), navigateurs desktop et mobile modernes
**Project Type**: single (application Next.js unique, inchangé)
**Performance Goals**: Résultat filtré perçu en moins d'une seconde (NFR-002) pour un volume mono-utilisateur (jusqu'à quelques centaines d'entrées) — atteint par construction en filtrant en mémoire côté client, sans round-trip réseau
**Constraints**: Aucune modification de `dashboard-service.ts` ni du calcul du tableau de bord (C-002 du spec) ; le filtre s'applique à l'intérieur de la vue actives/archivées existante sans la fusionner (C-003)
**Scale/Scope**: Usage mono-utilisateur, étend uniquement `src/app/candidatures/page.tsx` et son CSS module ; ajoute un module pur `src/lib/candidature-filters.ts`

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Intent — changements prévisibles et revus** : spec.md avec FR/NFR/Constraints explicites ; aucune nouvelle dépendance ajoutée. ✅ PASS
- **Langages/Frameworks déclarés uniquement** : réutilise TypeScript/Next.js/React déjà déclarés, aucune librairie tierce ajoutée. ✅ PASS
- **Testing** : approche de test déjà déclarée (Vitest unitaire), appliquée à la nouvelle fonction de filtrage pure. ✅ PASS
- **Quality Gates** : `npx vitest run`, `npx tsc --noEmit`, `npm run build` — mêmes gates que les missions précédentes. ✅ PASS
- **Review Policy** : au moins un reviewer focalisé avant merge (inchangé). ✅ PASS
- **Performance Targets** : NFR-002 (< 1s perçue) — atteint par le choix architectural côté client (Décision de plan, voir research.md). ✅ PASS
- **Deployment Constraints** : macOS/Linux dev + hébergement simple — aucun changement de schéma, aucune nouvelle dépendance de déploiement. ✅ PASS

Aucune violation — pas de Complexity Tracking nécessaire.

## Project Structure

### Documentation (this mission)

```
kitty-specs/recherche-filtre-candidatures-01KYQ1HX/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
└── tasks.md             # Phase 2 output (/spec-kitty.tasks — NOT created here)
```

Pas de dossier `contracts/` : aucune route API n'est ajoutée ni modifiée par
cette mission (filtrage entièrement côté client) — voir data-model.md pour le
contrat interne (signature de la fonction de filtrage pure).

### Source Code (repository root)

```
src/
├── lib/
│   └── candidature-filters.ts         # NOUVEAU — fonction pure filtrerCandidatures(candidatures, filtres)
└── app/
    └── candidatures/
        ├── page.tsx                    # MODIFIÉ — état local des filtres (recherche, statuts cochés, plage de
        │                                  dates), contrôles UI, application de filtrerCandidatures() sur la liste
        │                                  déjà chargée par la vue actuelle, action de réinitialisation
        └── candidatures.module.css     # MODIFIÉ — styles des nouveaux contrôles de filtre

tests/
└── unit/
    └── candidature-filters.test.ts    # NOUVEAU — couverture de FR-001 à FR-004, FR-006, edge cases (dates
                                          # absentes, intervalle inversé, recherche vide/espaces)
```

**Structure Decision**: Structure "single" existante inchangée. Aucune
nouvelle route ni modification d'API — le filtrage est réalisé entièrement
côté client sur les données déjà chargées par `GET /api/candidatures`
(décision de plan explicitement confirmée par l'utilisateur, voir
research.md). La logique de filtrage est isolée dans un module pur
(`src/lib/candidature-filters.ts`), séparé du composant de page, pour rester
testable indépendamment de React et respecter la séparation des
responsabilités (DIRECTIVE_001).

## Complexity Tracking

*Aucune violation du Charter Check — section non applicable.*

## Implementation Concern Map

### IC-01 — Logique de filtrage (fonction pure)

- **Purpose**: Implémenter et tester une fonction pure combinant les trois critères de filtre (entreprise, statut multi-sélection, plage de dates) selon une logique ET, indépendante de React.
- **Relevant requirements**: FR-001, FR-002, FR-003, FR-004, FR-006
- **Affected surfaces**: `src/lib/candidature-filters.ts`, `tests/unit/candidature-filters.test.ts`
- **Sequencing/depends-on**: none
- **Risks**: Les edge cases doivent être couverts explicitement par des tests : candidature sans `dateCandidature` avec un filtre de date actif (exclue), plage de dates inversée (résultat vide, pas d'erreur), texte de recherche composé uniquement d'espaces (traité comme vide après `trim`), aucun statut coché (aucune restriction par statut).

### IC-02 — Interface utilisateur (contrôles de filtre)

- **Purpose**: Exposer les contrôles de filtre (champ de recherche, cases à cocher de statut, plage de dates, action de réinitialisation) sur la page liste, et appliquer `filtrerCandidatures()` sur les données déjà chargées de la vue actuellement sélectionnée.
- **Relevant requirements**: FR-001 à FR-008, NFR-001, NFR-002
- **Affected surfaces**: `src/app/candidatures/page.tsx`, `src/app/candidatures/candidatures.module.css`
- **Sequencing/depends-on**: IC-01
- **Risks**: Ne pas interférer avec le toggle actives/archivées déjà en place (mission archivage) — les filtres et le toggle doivent rester deux états indépendants qui se combinent (FR-005, Edge Cases du spec). L'état vide "aucun résultat filtré" doit être visuellement distinct de l'état vide "aucune candidature du tout" (FR-007). Disposition responsive des nouveaux contrôles à 375px et 1440px (NFR-001), cohérente avec les contrôles existants (toggle, bouton Archiver).
