# Implementation Plan: Tableau de bord et vue Aujourd'hui

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-07-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/tableau-de-bord-01KYJ716/spec.md`

## Summary

Remplacer la page d'accueil placeholder (`src/app/page.tsx`) par un tableau
de bord agrégeant les données déjà produites par les missions Candidatures,
Relances et Entretiens : nombre de candidatures actives, taux de réponse sur
une période sélectionnable (7/30/90 jours), nombre d'entretiens de la semaine
calendaire en cours, et une vue "Aujourd'hui" (candidatures à relancer +
entretiens du jour). Aucune nouvelle donnée persistée : un nouveau service
d'agrégation lit exclusivement les données existantes via Prisma et réutilise
les fonctions déjà livrées (`estARelancer` de la mission Relances) sans les
dupliquer.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15.5.21 (App Router), React 19.1.0
**Primary Dependencies**: @prisma/client 6.19.3, Prisma 6.19.3 (aucune migration nécessaire pour cette mission — lecture seule)
**Storage**: SQLite via Prisma (fichier `data/*.db`) — lecture seule des tables `Candidature`, `StatutHistorique`, `Entretien` existantes
**Testing**: Vitest 4 — tests unitaires (`tests/unit/`) et tests d'intégration API (`tests/integration/`), même convention que les missions précédentes
**Target Platform**: Serveur Node.js (Next.js), navigateurs desktop et mobile modernes
**Project Type**: single (application Next.js unique, inchangé)
**Performance Goals**: Agrégation calculée en O(n) sur le nombre de candidatures/entretiens — volumes personnels, aucune contrainte de scalabilité particulière
**Constraints**: Aucune nouvelle table/migration (C-003 du spec) ; aucun graphique/export (C-002)
**Scale/Scope**: Usage mono-utilisateur, remplace un seul fichier (`src/app/page.tsx`) et ajoute un service + une route API

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Intent — changements prévisibles et revus** : spec.md avec FR/NFR/Constraints explicites ; aucune nouvelle dépendance ajoutée. ✅ PASS
- **Langages/Frameworks déclarés uniquement** : réutilise TypeScript/Next.js/Prisma/Vitest déjà déclarés. ✅ PASS
- **Testing** : approche de test déjà déclarée (Vitest unitaire + intégration), appliquée à l'identique. ✅ PASS
- **Quality Gates** : `npx vitest run`, `npx tsc --noEmit`, `npm run build` — mêmes gates que les missions précédentes. ✅ PASS
- **Review Policy** : au moins un reviewer focalisé avant merge (inchangé). ✅ PASS
- **Performance Targets** : N/A (fonctionnalité applicative, pas outil CLI).
- **Deployment Constraints** : macOS/Linux dev + hébergement simple — aucune migration, aucun nouveau service externe. ✅ PASS

Aucune violation — pas de Complexity Tracking nécessaire.

## Project Structure

### Documentation (this mission)

```
kitty-specs/tableau-de-bord-01KYJ716/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md         # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/            # Phase 1 output
└── tasks.md             # Phase 2 output (/spec-kitty.tasks — NOT created here)
```

### Source Code (repository root)

```
src/
├── lib/
│   └── dashboard-service.ts          # NOUVEAU — obtenirTableauDeBord(periodeJours),
│                                       # obtenirVueAujourdhui() ; lecture seule,
│                                       # réutilise estARelancer (relance.ts) et
│                                       # les fonctions de lecture de entretien-service.ts
├── app/
│   ├── api/
│   │   └── tableau-de-bord/
│   │       └── route.ts              # NOUVEAU — GET ?periode=7|30|90 (défaut 30)
│   ├── page.tsx                      # REMPLACÉ — tableau de bord (était un placeholder)
│   └── dashboard.module.css          # NOUVEAU — styles du tableau de bord

tests/
├── unit/
│   └── dashboard-service.test.ts     # NOUVEAU — calcul actives/taux/entretiens semaine/aujourd'hui
└── integration/
    └── tableau-de-bord-api.test.ts   # NOUVEAU — contrat de GET /api/tableau-de-bord
```

**Structure Decision**: Structure "single" existante inchangée. Nouveau
service dédié (`dashboard-service.ts`) plutôt que d'étendre un service
existant — cette mission est purement une couche d'agrégation en lecture
seule au-dessus de 3 domaines déjà établis (candidatures, relances,
entretiens), donc un module séparé évite de coupler ces domaines entre eux
artificiellement. La page d'accueil suit le même pattern Client Component +
route API déjà établi par les pages candidatures et entretiens (confirmé
lors des missions précédentes), pas un Server Component direct.

## Complexity Tracking

*Aucune violation du Charter Check — section non applicable.*

## Implementation Concern Map

### IC-01 — Service d'agrégation du tableau de bord

- **Purpose**: Calculer les 4 métriques/vues du tableau de bord (candidatures actives, taux de réponse paramétrable, entretiens de la semaine, vue Aujourd'hui) à partir des données existantes, sans dupliquer la logique métier des missions précédentes.
- **Relevant requirements**: FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007
- **Affected surfaces**: `src/lib/dashboard-service.ts`
- **Sequencing/depends-on**: none
- **Risks**: Ne pas réimplémenter `estARelancer` (mission Relances) ni la logique de filtre "à venir" des entretiens — les importer directement. Le calcul du taux de réponse doit gérer explicitement le cas 0 candidature envoyée sur la période (éviter une division par zéro — voir Edge Cases du spec).

### IC-02 — Exposition API et page d'accueil

- **Purpose**: Exposer le service d'agrégation via une route API et remplacer la page d'accueil placeholder par le rendu du tableau de bord, avec le sélecteur de période.
- **Relevant requirements**: FR-005, FR-008, NFR-001, NFR-002
- **Affected surfaces**: `src/app/api/tableau-de-bord/route.ts`, `src/app/page.tsx`, `src/app/dashboard.module.css`
- **Sequencing/depends-on**: IC-01
- **Risks**: Le changement de période (FR-005) doit se faire sans rechargement complet de la page — nécessite un re-fetch côté client, pas une navigation. Vérifier la cohérence responsive avec les autres pages déjà livrées (375px/1440px).
