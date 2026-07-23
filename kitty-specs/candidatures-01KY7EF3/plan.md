# Implementation Plan: Candidatures — ajout et suivi de statut

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-07-23 | **Spec**: `kitty-specs/candidatures-01KY7EF3/spec.md`
**Input**: Feature specification from `kitty-specs/candidatures-01KY7EF3/spec.md`

**Note**: This template is filled in by the `/spec-kitty.plan` command. See `src/doctrine/missions/software-dev/command-templates/plan.md` for the execution workflow.

## Summary

Créer le cœur du produit JobTrack : ajout d'une candidature en moins de 30
secondes (entreprise + poste obligatoires, reste optionnel/complétable après
coup), et une machine à états de statut à statut unique avec historique
horodaté jamais perdu, où n'importe quel statut intermédiaire peut basculer
directement vers un statut terminal. Approche technique : application web
full-stack unique (Next.js), persistance dans un fichier SQLite via Prisma,
déployée en un seul conteneur Node.js sur un hébergement simple avec disque
persistant.

## Technical Context

**Language/Version**: TypeScript 5.x sur Node.js 22 LTS
**Primary Dependencies**: Next.js 15 (App Router), React 19, Prisma ORM (client + migrations)
**Storage**: SQLite (fichier unique `data/jobtrack.db`), accédé via Prisma
**Testing**: Vitest pour les tests unitaires (logique de transition de statut), tests d'intégration boîte noire sur les routes API (`app/api/**`) sans dépendre de l'implémentation interne
**Target Platform**: Serveur Node.js (conteneur unique), accessible via navigateur — responsive mobile et desktop
**Project Type**: single (application Next.js monolithique, pas de séparation frontend/backend séparée)
**Performance Goals**: Aucune exigence de charge élevée (mono-utilisateur) — le seul objectif mesurable est NFR-001 (création en moins de 30 secondes, perçu utilisateur) et NFR-003 (changement de statut en 2 interactions maximum)
**Constraints**: Mono-utilisateur (pas d'authentification multi-tenant en v1), pas de fonctionnement hors-ligne requis, déployable sur un hébergement simple (conteneur Node.js unique + volume persistant pour le fichier SQLite — pas de plateforme serverless de type Vercel, car le fichier SQLite a besoin d'un disque persistant)
**Scale/Scope**: Usage personnel — quelques dizaines à quelques centaines de candidatures, un seul utilisateur concurrent

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Aucune charte de projet n'existe encore pour JobTrack (`.kittify/charter/charter.md`
absent) — section ignorée pour cette mission, conformément à l'instruction du
workflow lorsque la charte est manquante.

## Project Structure

### Documentation (this mission)

```
kitty-specs/candidatures-01KY7EF3/
├── plan.md              # This file (/spec-kitty.plan command output)
├── research.md          # Phase 0 output (/spec-kitty.plan command)
├── data-model.md        # Phase 1 output (/spec-kitty.plan command)
├── quickstart.md        # Phase 1 output (/spec-kitty.plan command)
├── contracts/           # Phase 1 output (/spec-kitty.plan command)
└── tasks/                # Phase 2 output (/spec-kitty.tasks command - NOT created by /spec-kitty.plan)
```

### Source Code (repository root)

```
src/
├── app/
│   ├── candidatures/
│   │   ├── page.tsx              # Liste des candidatures
│   │   ├── nouvelle/page.tsx     # Formulaire de création rapide (entreprise + poste obligatoires)
│   │   └── [id]/page.tsx         # Détail d'une candidature : champs optionnels, statut, historique
│   └── api/
│       └── candidatures/
│           ├── route.ts          # POST création
│           └── [id]/
│               ├── route.ts      # GET détail / PATCH champs optionnels
│               └── statut/route.ts  # POST changement de statut (écrit l'historique)
├── lib/
│   ├── db.ts                     # Client Prisma singleton
│   └── candidature-service.ts    # Logique métier : création, transitions de statut, historique
prisma/
├── schema.prisma                 # Modèles Candidature + StatutHistorique
└── migrations/

tests/
├── unit/
│   └── candidature-service.test.ts   # Règles de transition (FR-005, FR-007, FR-009)
└── integration/
    └── candidatures-api.test.ts      # Boîte noire sur app/api/candidatures/**
```

**Structure Decision**: Application Next.js monolithique unique (pas de
séparation frontend/backend distincte) — cohérent avec un projet perso
mono-utilisateur à héberger simplement. La logique métier de la machine à
états vit dans `src/lib/candidature-service.ts`, consommée à la fois par les
routes API et, potentiellement plus tard, par un script d'export (mission 7).

## Complexity Tracking

*Fill ONLY if Charter Check has violations that must be justified*

Aucune violation — pas de charte à respecter, structure la plus simple
possible retenue (un seul projet, pas de séparation de services).

## Implementation Concern Map

> **Note**: Implementation concerns are NOT work packages and are NOT executable units.
> `/spec-kitty.tasks` translates these into executable WPs — one concern may become
> multiple WPs; multiple small concerns may merge into one WP. Do not label concerns
> with WP-style IDs or sequencing language.

### IC-01 — Modèle de données : candidature et historique de statuts

- **Purpose**: Définir le schéma Prisma (modèles `Candidature` et
  `StatutHistorique`) et les migrations, avec les 7 statuts et la relation
  1-N candidature → entrées d'historique, jamais purgée.
- **Relevant requirements**: FR-001 à FR-005, FR-008, FR-009, Key Entities
- **Affected surfaces**: `prisma/schema.prisma`, `prisma/migrations/`, `src/lib/db.ts`
- **Sequencing/depends-on**: none
- **Risks**: Modéliser l'invariant "un seul statut actif à la fois" au niveau
  du modèle (colonne `statutActif` sur `Candidature`, distincte de la table
  d'historique en append-only) plutôt que de le déduire de l'historique à
  chaque lecture.

### IC-02 — Création rapide d'une candidature

- **Purpose**: Permettre la création d'une candidature avec uniquement
  entreprise + poste, en moins de 30 secondes, avec les champs optionnels
  complétables après coup.
- **Relevant requirements**: FR-001, FR-002, FR-003, FR-011, NFR-001, NFR-002
- **Affected surfaces**: `src/app/candidatures/nouvelle/page.tsx`,
  `src/app/api/candidatures/route.ts`, `src/app/api/candidatures/[id]/route.ts`,
  `src/lib/candidature-service.ts`
- **Sequencing/depends-on**: IC-01
- **Risks**: Le formulaire doit rester utilisable au clavier/tactile sans
  friction sur mobile pour respecter NFR-001 et NFR-002.

### IC-03 — Machine à états des statuts et historique

- **Purpose**: Implémenter les transitions de statut (y compris le passage
  direct d'un statut intermédiaire à un statut terminal) et l'écriture
  systématique, jamais destructive, de l'historique.
- **Relevant requirements**: FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FR-010, NFR-003
- **Affected surfaces**: `src/lib/candidature-service.ts`,
  `src/app/api/candidatures/[id]/statut/route.ts`,
  `src/app/candidatures/[id]/page.tsx` (sélecteur de statut + affichage historique)
- **Sequencing/depends-on**: IC-01
- **Risks**: Garantir l'atomicité de "mettre à jour le statut actif" +
  "ajouter une entrée d'historique" (transaction Prisma) pour ne jamais
  désynchroniser les deux.

### IC-04 — Liste des candidatures (vue d'ensemble responsive)

- **Purpose**: Afficher la liste des candidatures existantes avec leur statut
  actif, point d'entrée vers la création rapide et vers le détail de chaque
  candidature.
- **Relevant requirements**: NFR-002, NFR-003 (accès en 2 interactions max au changement de statut depuis la liste)
- **Affected surfaces**: `src/app/candidatures/page.tsx`
- **Sequencing/depends-on**: IC-01, IC-02, IC-03
- **Risks**: Aucun — vue de lecture simple, le risque principal est de garder
  le rendu correct sur petit écran (responsive).
