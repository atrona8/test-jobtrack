# Implementation Plan: Relances automatiques

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-07-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/relances-candidatures-01KYHV1Q/spec.md`

## Summary

Ajouter un badge "à relancer" calculé à l'affichage pour toute candidature au
statut actif "Candidature envoyée" depuis plus de 10 jours (basé sur la date
du dernier changement de statut dans `StatutHistorique`), visible à la fois
dans la liste et le détail. Approche purement dérivée : aucune nouvelle
colonne persistante, aucun job planifié — un utilitaire pur partagé calcule
l'éligibilité à chaque requête serveur (Server Components Next.js), consommé
par la page liste et la page détail existantes.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15.5.21 (App Router), React 19.1.0
**Primary Dependencies**: @prisma/client 6.19.3 (ORM), Prisma 6.19.3 (schema/migrations)
**Storage**: SQLite via Prisma (fichier `data/*.db`, cf. mission Candidatures)
**Testing**: Vitest 4 — tests unitaires (`tests/unit/`) et d'intégration API (`tests/integration/`)
**Target Platform**: Serveur Node.js (Next.js), navigateurs desktop et mobile modernes
**Project Type**: single (application Next.js unique, pas de séparation frontend/backend)
**Performance Goals**: Calcul de l'éligibilité "à relancer" en O(1) par candidature à l'affichage — aucun impact mesurable sur le temps de chargement de la liste (cohérent avec NFR-002 : pas de tâche planifiée)
**Constraints**: Pas de nouvelle colonne persistante ni de migration Prisma nécessaire — la donnée source (`StatutHistorique`) existe déjà depuis la mission Candidatures
**Scale/Scope**: Usage mono-utilisateur, volumes de candidatures personnels (dizaines à quelques centaines) — aucune contrainte de scalabilité particulière

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Intent — changements prévisibles et revus** : mission cadrée par un spec.md avec FR/NFR/Constraints explicites ; pas de nouvelle dépendance ajoutée. ✅ PASS
- **Langages/Frameworks déclarés uniquement** : réutilise TypeScript/Next.js/Prisma/Vitest déjà déclarés (mission Candidatures) — aucune techno nouvelle introduite. ✅ PASS
- **Testing** : approche de test déjà déclarée (Vitest unitaire + intégration) — appliquée à l'identique. ✅ PASS
- **Quality Gates** : `npx vitest run`, `npx tsc --noEmit`, `npm run build` — mêmes gates que la mission précédente, aucun gate supplémentaire requis par le charter. ✅ PASS
- **Review Policy** : au moins un reviewer focalisé avant merge (inchangé). ✅ PASS
- **Performance Targets** : opérations CLI hors périmètre (fonctionnalité applicative, pas outil CLI) — N/A.
- **Deployment Constraints** : doit tourner sur macOS/Linux dev + hébergement simple — aucun changement d'infrastructure requis (calcul en mémoire, pas de nouveau service). ✅ PASS

Aucune violation — pas de Complexity Tracking nécessaire.

## Project Structure

### Documentation (this mission)

```
kitty-specs/relances-candidatures-01KYHV1Q/
├── plan.md              # This file (/spec-kitty.plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/spec-kitty.tasks command - NOT created here)
```

### Source Code (repository root)

```
src/
├── app/
│   ├── candidatures/
│   │   ├── page.tsx                  # Liste — ajoute le badge par ligne (FR-004)
│   │   ├── [id]/page.tsx             # Détail — ajoute le badge (FR-005)
│   │   ├── _lib/
│   │   │   ├── statut.ts             # Existant (mission Candidatures)
│   │   │   └── relance.ts            # NOUVEAU — utilitaire pur estARelancer()/joursDepuisEnvoi() (FR-001, FR-002, FR-003)
│   │   └── candidatures.module.css   # Étendu avec le style du badge "à relancer" (NFR-001)
│   └── api/
│       └── candidatures/             # Inchangé — pas de nouvel endpoint, le calcul reste côté page (Server Components)
├── lib/
│   └── candidature-service.ts        # Inchangé — expose déjà l'historique nécessaire au calcul
tests/
├── unit/
│   └── relance.test.ts               # NOUVEAU — tests purs du seuil des 10 jours (FR-002), edge cases (retour de statut, seuil pile)
└── integration/
    └── candidatures-relance.test.ts  # NOUVEAU — vérifie le badge sur la liste/détail rendus
```

**Structure Decision**: Structure "single" existante (application Next.js
unique) inchangée. Un seul fichier utilitaire nouveau (`src/app/candidatures/_lib/relance.ts`)
porte toute la logique métier de détection, réutilisé par les deux pages
concernées — évite la duplication entre liste et détail (FR-006 : le badge
doit disparaître de manière cohérente aux deux endroits dès que le statut
change, ce qui est garanti par un calcul dérivé unique, jamais stocké).

## Complexity Tracking

*Aucune violation du Charter Check — section non applicable.*

## Implementation Concern Map

### IC-01 — Calcul de l'éligibilité "à relancer"

- **Purpose**: Fournir une fonction pure et testée qui détermine, à partir du statut actif et de l'historique d'une candidature, si elle est "à relancer" (plus de 10 jours révolus depuis le dernier passage à "Candidature envoyée").
- **Relevant requirements**: FR-001, FR-002, FR-003, C-002, C-003
- **Affected surfaces**: `src/app/candidatures/_lib/relance.ts` (nouveau), `tests/unit/relance.test.ts` (nouveau)
- **Sequencing/depends-on**: none
- **Risks**: Bien distinguer "dernier changement vers CANDIDATURE_ENVOYEE" (pas la création de la candidature) — couvert par l'edge case du retour manuel de statut dans spec.md.

### IC-02 — Affichage du badge dans la liste et le détail

- **Purpose**: Intégrer visuellement le badge "à relancer" sur la liste des candidatures et sur la page de détail, en respectant le responsive existant.
- **Relevant requirements**: FR-004, FR-005, FR-006, FR-007, NFR-001, NFR-002
- **Affected surfaces**: `src/app/candidatures/page.tsx`, `src/app/candidatures/[id]/page.tsx`, `src/app/candidatures/candidatures.module.css`, `tests/integration/candidatures-relance.test.ts` (nouveau)
- **Sequencing/depends-on**: IC-01 (consomme l'utilitaire de calcul)
- **Risks**: Aucun nouvel appel réseau ni notification à introduire (C-001, FR-007) — le badge doit rester un rendu purement visuel côté Server Component.
