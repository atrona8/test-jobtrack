# Implementation Plan: Archivage des candidatures

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-07-28 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/archivage-candidatures-01KYM5C6/spec.md`

## Summary

Ajouter un indicateur booléen `archivee` sur `Candidature`, indépendant du
statut de workflow existant (`Statut`). Une candidature archivée disparaît de
la liste principale par défaut (filtrée côté API via `?archivee=true|false`
sur la route existante `GET /api/candidatures`), reste consultable via un
toggle "Archivées" sur la même page, et n'est plus comptée comme active dans
`dashboard-service.ts` (mission tableau-de-bord-01KYJ716). L'archivage et le
désarchivage sont des actions réversibles exposées via une nouvelle route
d'action dédiée, suivant la convention déjà établie par
`POST /api/candidatures/:id/statut`.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15.5.21 (App Router), React 19.1.0
**Primary Dependencies**: @prisma/client 6.19.3, Prisma 6.19.3 (une migration additive nécessaire : nouvelle colonne `archivee`)
**Storage**: SQLite via Prisma (fichier `data/*.db`) — extension additive de la table `Candidature` existante, aucune nouvelle table
**Testing**: Vitest 4 — tests unitaires (`tests/unit/`) et tests d'intégration API (`tests/integration/`), même convention que les missions précédentes
**Target Platform**: Serveur Node.js (Next.js), navigateurs desktop et mobile modernes
**Project Type**: single (application Next.js unique, inchangé)
**Performance Goals**: Aucune contrainte particulière — mêmes volumes personnels que les missions précédentes
**Constraints**: Aucune suppression de données (C-001 du spec) ; l'archivage est indépendant du statut actif (C-002) ; pas de refonte de `dashboard-service.ts` au-delà de l'exclusion des archivées (C-003)
**Scale/Scope**: Usage mono-utilisateur, étend `prisma/schema.prisma`, `candidature-service.ts`, la route `GET /api/candidatures`, ajoute une route d'action, étend 2 pages UI existantes et `dashboard-service.ts`

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Intent — changements prévisibles et revus** : spec.md avec FR/NFR/Constraints explicites ; aucune nouvelle dépendance ajoutée. ✅ PASS
- **Langages/Frameworks déclarés uniquement** : réutilise TypeScript/Next.js/Prisma/Vitest déjà déclarés. ✅ PASS
- **Testing** : approche de test déjà déclarée (Vitest unitaire + intégration), appliquée à l'identique. ✅ PASS
- **Quality Gates** : `npx vitest run`, `npx tsc --noEmit`, `npm run build` — mêmes gates que les missions précédentes. ✅ PASS
- **Review Policy** : au moins un reviewer focalisé avant merge (inchangé). ✅ PASS
- **Performance Targets** : N/A (fonctionnalité applicative, pas outil CLI).
- **Deployment Constraints** : macOS/Linux dev + hébergement simple — une migration additive (nouvelle colonne, valeur par défaut `false`), aucun nouveau service externe. ✅ PASS

Aucune violation — pas de Complexity Tracking nécessaire.

## Project Structure

### Documentation (this mission)

```
kitty-specs/archivage-candidatures-01KYM5C6/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md         # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/            # Phase 1 output
└── tasks.md             # Phase 2 output (/spec-kitty.tasks — NOT created here)
```

### Source Code (repository root)

```
prisma/
├── schema.prisma                      # MODIFIÉ — ajout du champ `archivee Boolean @default(false)` sur Candidature
└── migrations/
    └── <timestamp>_add_archivee/      # NOUVEAU — migration additive (colonne + défaut)

src/
├── lib/
│   ├── candidature-service.ts         # MODIFIÉ — `archiverCandidature(id)`, `desarchiverCandidature(id)` ;
│   │                                    # `listerCandidatures` accepte un filtre `archivee?: boolean`
│   └── dashboard-service.ts           # MODIFIÉ (mission tableau-de-bord-01KYJ716) — `compterCandidaturesActives`
│                                        # exclut aussi les candidatures archivées
├── app/
│   ├── api/
│   │   └── candidatures/
│   │       ├── route.ts                        # MODIFIÉ — GET accepte ?archivee=true|false (défaut : false)
│   │       └── [id]/
│   │           └── archive/
│   │               └── route.ts                # NOUVEAU — POST { archivee: boolean } (action dédiée, même
│   │                                              # convention que POST .../statut)
│   ├── candidatures/
│   │   ├── page.tsx                    # MODIFIÉ — toggle Actives/Archivées, bouton Archiver par ligne
│   │   └── [id]/
│   │       └── page.tsx                # MODIFIÉ — bouton Archiver/Désarchiver, badge "Archivée"

tests/
├── unit/
│   └── candidature-service.test.ts    # MODIFIÉ — archiverCandidature/desarchiverCandidature, filtre listerCandidatures
└── integration/
    └── candidatures-api.test.ts       # MODIFIÉ — contrat GET ?archivee=, POST .../archive
```

**Structure Decision**: Structure "single" existante inchangée. Réutilisation
de la route `GET /api/candidatures` existante avec un paramètre de requête
optionnel (décidé en discovery : pas de nouvelle route de liste dédiée),
suivant le pattern d'action dédiée déjà établi par
`POST /api/candidatures/:id/statut` pour l'archivage/désarchivage (plutôt
qu'un PATCH générique sur le champ, pour rester cohérent avec la convention
existante d'actions explicites nommées).

## Complexity Tracking

*Aucune violation du Charter Check — section non applicable.*

## Implementation Concern Map

### IC-01 — Modèle de données et service métier

- **Purpose**: Ajouter le champ `archivee` au schéma, la migration associée, et les fonctions de service (archiver, désarchiver, filtrer la liste par archivage).
- **Relevant requirements**: FR-001, FR-002, FR-003, FR-004, FR-006, NFR-002
- **Affected surfaces**: `prisma/schema.prisma`, `prisma/migrations/`, `src/lib/candidature-service.ts`
- **Sequencing/depends-on**: none
- **Risks**: La migration doit avoir une valeur par défaut (`false`) pour ne pas casser les candidatures existantes en base (aucune donnée à migrer manuellement). `archiverCandidature`/`desarchiverCandidature` ne doivent toucher que le champ `archivee` — ne jamais altérer `statutActif` ni l'historique (C-002, NFR-002).

### IC-02 — API et intégration tableau de bord

- **Purpose**: Exposer le filtre par archivage sur la liste, une route d'action pour archiver/désarchiver, et exclure les candidatures archivées du calcul `candidaturesActives`.
- **Relevant requirements**: FR-003, FR-004, FR-007
- **Affected surfaces**: `src/app/api/candidatures/route.ts`, `src/app/api/candidatures/[id]/archive/route.ts` (nouveau), `src/lib/dashboard-service.ts`
- **Sequencing/depends-on**: IC-01
- **Risks**: `dashboard-service.ts` appartient à la mission tableau-de-bord-01KYJ716 (déjà mergée) — modifier `compterCandidaturesActives` sans toucher aux autres calculs (taux de réponse, entretiens de la semaine, vue Aujourd'hui) qui n'ont pas de raison de changer ici (C-003 du spec).

### IC-03 — Interface utilisateur

- **Purpose**: Exposer les actions archiver/désarchiver et le toggle de visibilité sur la liste et le détail.
- **Relevant requirements**: FR-001, FR-003, FR-004, FR-005, FR-006, FR-008, NFR-001
- **Affected surfaces**: `src/app/candidatures/page.tsx`, `src/app/candidatures/[id]/page.tsx`
- **Sequencing/depends-on**: IC-02
- **Risks**: L'archivage/désarchivage doit se refléter immédiatement dans l'UI sans rechargement complet (FR-008) — re-fetch ciblé après l'action, pas de navigation. Cohérence responsive avec les pages déjà livrées (375px/1440px).
