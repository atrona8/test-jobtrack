# Implementation Plan: Entretiens à venir

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-07-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/entretiens-01KYJ0QN/spec.md`

## Summary

Ajouter un modèle `Entretien` rattaché à une `Candidature` existante (date/heure,
mode VISIO/PRESENTIEL, lien ou adresse selon le mode). L'ajout d'un entretien
déclenche automatiquement le changement de statut de la candidature vers
"Entretien planifié" en réutilisant le service transactionnel `changerStatut`
déjà livré par la mission Candidatures (aucune logique de statut dupliquée).
Une nouvelle page dédiée `/entretiens` liste tous les entretiens à venir, tous
candidatures confondues, triés chronologiquement ; le détail de chaque
candidature affiche et permet de gérer (ajouter/modifier/supprimer) ses propres
entretiens, passés et à venir.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15.5.21 (App Router), React 19.1.0
**Primary Dependencies**: @prisma/client 6.19.3, Prisma 6.19.3 (migrations)
**Storage**: SQLite via Prisma (fichier `data/*.db`, cf. mission Candidatures) — nouvelle table `Entretien`, une migration Prisma requise
**Testing**: Vitest 4 — tests unitaires (`tests/unit/`) et tests d'intégration API (`tests/integration/`), même convention que les missions précédentes
**Target Platform**: Serveur Node.js (Next.js), navigateurs desktop et mobile modernes
**Project Type**: single (application Next.js unique, inchangé)
**Performance Goals**: Requêtes de liste (page `/entretiens`) en O(n) sur le nombre d'entretiens à venir — volumes personnels, aucune contrainte de scalabilité particulière
**Constraints**: Aucune notification/rappel (C-001), aucune synchronisation calendrier externe (C-002) — pas de dépendance externe à ajouter
**Scale/Scope**: Usage mono-utilisateur, quelques entretiens par candidature au maximum — aucune contrainte de volumétrie particulière

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Intent — changements prévisibles et revus** : spec.md avec FR/NFR/Constraints explicites ; aucune nouvelle dépendance ajoutée. ✅ PASS
- **Langages/Frameworks déclarés uniquement** : réutilise TypeScript/Next.js/Prisma/Vitest déjà déclarés — aucune techno nouvelle. ✅ PASS
- **Testing** : approche de test déjà déclarée (Vitest unitaire + intégration), appliquée à l'identique. ✅ PASS
- **Quality Gates** : `npx vitest run`, `npx tsc --noEmit`, `npm run build` — mêmes gates que les missions précédentes. ✅ PASS
- **Review Policy** : au moins un reviewer focalisé avant merge (inchangé). ✅ PASS
- **Performance Targets** : N/A (fonctionnalité applicative, pas outil CLI).
- **Deployment Constraints** : macOS/Linux dev + hébergement simple — une migration Prisma supplémentaire reste compatible avec un déploiement simple (même mécanisme que la mission Candidatures). ✅ PASS

Aucune violation — pas de Complexity Tracking nécessaire.

## Project Structure

### Documentation (this mission)

```
kitty-specs/entretiens-01KYJ0QN/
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
├── schema.prisma                     # Étendu : model Entretien + enum ModeEntretien
└── migrations/                        # Nouvelle migration pour la table Entretien

src/
├── lib/
│   └── entretien-service.ts          # NOUVEAU — creerEntretien (appelle changerStatut existant),
│                                       # listerEntretiensAVenir, listerEntretiensPourCandidature,
│                                       # modifierEntretien, supprimerEntretien
├── app/
│   ├── api/
│   │   └── entretiens/
│   │       ├── route.ts              # NOUVEAU — GET (liste à venir), POST (créer)
│   │       └── [id]/route.ts         # NOUVEAU — PATCH (modifier), DELETE (supprimer)
│   ├── entretiens/
│   │   ├── page.tsx                  # NOUVEAU — page dédiée "entretiens à venir" (FR-005, FR-006, FR-008)
│   │   └── entretiens.module.css     # NOUVEAU — styles de la page dédiée
│   └── candidatures/
│       ├── [id]/page.tsx             # Étendu — section entretiens (ajout, liste passés+à venir, édition/suppression) (FR-001..003, FR-007, FR-009)
│       └── _lib/
│           └── entretien.ts           # NOUVEAU — labels/format d'affichage partagés (mode, date/heure)

tests/
├── unit/
│   └── entretien-service.test.ts     # NOUVEAU — tri chronologique, filtre "à venir" (FR-008), validation mode/lien/adresse (FR-002)
└── integration/
    └── entretiens-api.test.ts        # NOUVEAU — contrat des routes /api/entretiens, effet de bord sur le statut (FR-004)
```

**Structure Decision**: Structure "single" existante inchangée. Nouveau module
de service dédié (`entretien-service.ts`) plutôt que d'étendre
`candidature-service.ts` — garde une frontière claire par entité et évite de
faire grossir un fichier déjà substantiel ; `entretien-service.ts` importe et
réutilise `changerStatut` de `candidature-service.ts` pour l'effet de bord
FR-004, sans dupliquer sa logique transactionnelle.

## Complexity Tracking

*Aucune violation du Charter Check — section non applicable.*

## Implementation Concern Map

### IC-01 — Modèle de données et migration

- **Purpose**: Introduire la table `Entretien` et son enum de mode, rattachée à `Candidature`.
- **Relevant requirements**: FR-001, FR-002, FR-003, C-003, C-004
- **Affected surfaces**: `prisma/schema.prisma`, `prisma/migrations/**`
- **Sequencing/depends-on**: none
- **Risks**: Le mode (VISIO/PRESENTIEL) et son champ associé (lien/adresse) doivent être mutuellement exclusifs — à contraindre au niveau applicatif (Prisma ne peut pas exprimer un XOR nativement), pas seulement dans l'UI.

### IC-02 — Service métier et API entretiens

- **Purpose**: CRUD des entretiens, filtre "à venir" (FR-008), et effet de bord automatique sur le statut de la candidature (FR-004) en réutilisant `changerStatut`.
- **Relevant requirements**: FR-001, FR-002, FR-004, FR-005, FR-006, FR-007, FR-008, FR-009
- **Affected surfaces**: `src/lib/entretien-service.ts`, `src/app/api/entretiens/**`
- **Sequencing/depends-on**: IC-01
- **Risks**: Ne pas dupliquer la logique de `changerStatut` (historique, transaction) — l'appeler directement ; la suppression d'un entretien ne doit pas déclencher de changement de statut (voir Assumptions du spec).

### IC-03 — Interface utilisateur (page dédiée + intégration détail candidature)

- **Purpose**: Rendre les entretiens visibles et gérables : page `/entretiens` transverse, section dédiée dans le détail de chaque candidature.
- **Relevant requirements**: FR-005, FR-006, FR-007, FR-009, NFR-001, NFR-002
- **Affected surfaces**: `src/app/entretiens/**`, `src/app/candidatures/[id]/page.tsx`, `src/app/candidatures/_lib/entretien.ts`
- **Sequencing/depends-on**: IC-02
- **Risks**: Le formulaire doit imposer exactement un des deux modes avec son champ associé (pas de confusion visuelle entre lien et adresse) ; respecter NFR-002 (2 interactions max) sans complexifier le formulaire.
