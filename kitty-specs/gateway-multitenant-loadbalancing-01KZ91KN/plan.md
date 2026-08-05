# Implementation Plan: Gateway, auth multi-tenant et load balancing

**Branch**: `feat/jobtrack-candidatures` | **Date**: 2026-08-05 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/spec.md`

## Summary

Faire passer JobTrack de mono-utilisateur/mono-instance/SQLite à un
déploiement multi-instance à haute disponibilité : (1) migrer le stockage
vers Postgres, seul changement capable de supporter des écritures
concurrentes sûres depuis plusieurs instances ; (2) introduire un modèle de
comptes multi-tenant (chaque candidature/entretien/historique rattaché à un
utilisateur, toutes les routes existantes scopées en conséquence) ; (3)
construire une passerelle API — un processus Node.js/TypeScript dédié,
utilisant uniquement les modules standard de Node (`http`, `crypto`), sans
nouvelle dépendance npm — qui authentifie chaque requête (session stockée
dans Postgres), applique un rate limiting en mémoire, puis répartit le
trafic entre N instances identiques de l'application via un contrôle de
santé périodique ; (4) valider l'ensemble (y compris le scénario de panne
d'instance) via une simulation locale docker-compose, exécutable sur macOS
et Linux (contrainte de charte).

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15.5.21 (App Router), React 19.1.0, Node.js (version déjà utilisée par le projet) pour le processus de passerelle
**Primary Dependencies**: Prisma (déjà utilisé, bascule du provider `sqlite` → `postgresql`) ; aucune nouvelle dépendance npm pour la passerelle (serveur HTTP via le module `http` natif de Node, hachage de mot de passe via `crypto.scrypt` natif) ; aucune librairie de session tierce (session stockée directement via Prisma/Postgres)
**Storage**: PostgreSQL (remplace SQLite) — nouveau modèle `Utilisateur`/session, `Candidature` gagne un rattachement `utilisateurId` obligatoire
**Testing**: Vitest (déjà utilisé) — tests unitaires pour la logique pure isolable (sélection d'instance du load balancer, décision du rate limiter, validation de session, scoping des requêtes par utilisateur) ; validation manuelle de la haute disponibilité et du multi-instance via la simulation docker-compose (non automatisable en Vitest — voir quickstart.md)
**Target Platform**: Node.js (Next.js) pour les instances applicatives + un processus Node.js dédié pour la passerelle, orchestrés localement via Docker Compose sur macOS/Linux (contrainte de charte, Deployment Constraints)
**Project Type**: web multi-process (passe de "single" à plusieurs processus coopérants : N instances Next.js identiques + 1 processus passerelle) — changement structurel par rapport aux missions précédentes de ce projet, toutes "single"
**Performance Goals**: Bascule de trafic hors d'une instance tombée en moins de 10s (NFR-002) ; latence ajoutée par la passerelle < 100ms (NFR-004) ; débit total mesurablement supérieur à N instances vs 1 (SC-003)
**Constraints**: Doit rester exécutable/validable sur machine de dev macOS/Linux via une seule commande d'orchestration locale (NFR-001, C-001) ; aucun fournisseur cloud managé requis pour valider la mission
**Scale/Scope**: Étend `prisma/schema.prisma`, tous les modules `src/lib/*-service.ts` et toutes les routes `src/app/api/**` existantes (scoping utilisateur) ; ajoute `src/lib/auth.ts` (ou équivalent), un nouveau processus `gateway/` (hors de `src/app/`, puisqu'il ne fait pas partie de l'application Next.js elle-même), et une orchestration `docker-compose.yml` + `Dockerfile`

## Charter Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Intent — changements prévisibles et revus** : spec.md avec FR/NFR/Constraints
  explicites, discovery complète (7 questions), portée large mais délimitée.
  ✅ PASS
- **Langages/Frameworks déclarés uniquement** : Postgres et Docker Compose
  sont de **nouveaux** outils, non déclarés par ce projet jusqu'ici (qui
  n'utilisait que SQLite, aucun conteneur). ❌ VIOLATION — justifiée en
  Complexity Tracking ci-dessous (structurellement nécessaire au multi-instance,
  pas un choix de confort).
- **Testing** : Vitest (déjà déclaré) suffit pour toute la logique pure
  (sélection d'instance, rate limiting, scoping utilisateur) ; la haute
  disponibilité elle-même (arrêt réel d'un processus, bascule de trafic) n'est
  pas automatisable en test unitaire et reste une vérification manuelle
  documentée dans `quickstart.md`, comme pour les NFR UI des missions
  précédentes de ce projet. ✅ PASS (avec vérification manuelle explicite pour
  les NFR non testables unitairement)
- **Quality Gates** : `npx vitest run`, `npx tsc --noEmit`, `npm run build`
  restent les gates de code ; s'y ajoute une vérification manuelle
  docker-compose (démarrage, bascule de trafic, arrêt d'instance) avant
  d'accepter la mission — mêmes gates que les missions précédentes, complétées
  par le scénario HA propre à cette mission. ✅ PASS
- **Review Policy** : au moins un reviewer focalisé avant merge (inchangé).
  ✅ PASS
- **Performance Targets** : NFR-002 (<10s bascule), NFR-004 (<100ms latence
  ajoutée) — atteignables par construction (health check périodique court,
  passerelle en mémoire sans I/O bloquant superflu). ✅ PASS
- **Deployment Constraints** : macOS/Linux dev — Docker Desktop/Docker Engine
  est un outil standard disponible sur les deux plateformes ; **nouvelle**
  exigence d'environnement de dev (Docker doit être installé), documentée
  explicitement pour l'utilisateur avant implémentation. ⚠️ PASS AVEC
  RÉSERVE — voir Complexity Tracking.

**Violations non justifiables trouvées** : aucune. Les deux violations
(Postgres, Docker) sont couvertes ci-dessous.

## Project Structure

### Documentation (this mission)

```
kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output — auth-api.yaml, gateway-behavior.md
└── tasks.md             # Phase 2 output (/spec-kitty.tasks — NOT created here)
```

### Source Code (repository root)

```
prisma/
└── schema.prisma                       # MODIFIÉ — provider sqlite → postgresql ;
                                           nouveau modèle Utilisateur + Session ;
                                           Candidature gagne utilisateurId (obligatoire)

src/
├── lib/
│   ├── auth.ts                          # NOUVEAU — inscription, connexion, hachage
│   │                                       (crypto.scrypt), création/validation de session
│   ├── candidature-service.ts           # MODIFIÉ — toute fonction de lecture/écriture
│   │                                       prend désormais un utilisateurId et filtre dessus
│   ├── dashboard-service.ts             # MODIFIÉ — idem, compteurs scopés par utilisateur
│   └── candidature-filters.ts           # INCHANGÉ — filtre en mémoire sur des données déjà scopées
└── app/
    ├── api/
    │   ├── auth/
    │   │   ├── register/route.ts        # NOUVEAU — POST inscription
    │   │   ├── login/route.ts           # NOUVEAU — POST connexion
    │   │   └── logout/route.ts          # NOUVEAU — POST déconnexion
    │   ├── health/route.ts              # NOUVEAU — contrôle de santé pour la passerelle
    │   └── candidatures/…, entretiens/…, dashboard/…  # MODIFIÉS — lisent l'utilisateur authentifié
    │                                       (transmis par la passerelle) plutôt que d'opérer sans portée
    └── (connexion)/…                    # NOUVEAU — pages inscription/connexion

gateway/                                  # NOUVEAU — processus Node.js séparé, hors de l'app Next.js
├── server.ts                             # Serveur HTTP natif (module `http`) : reçoit toute requête externe
├── auth-check.ts                         # Vérifie la session (lecture Postgres) avant de router
├── rate-limiter.ts                       # Fenêtre glissante en mémoire, par utilisateur/IP
├── load-balancer.ts                      # Sélection d'instance (round-robin) + contrôle de santé périodique
└── config.ts                             # Liste des instances, seuils, intervalles — lus depuis l'environnement

docker-compose.yml                        # NOUVEAU — orchestration locale : N instances app + gateway + Postgres
Dockerfile                                 # NOUVEAU — image de l'application Next.js (une image, N instances)

tests/
└── unit/
    ├── gateway/
    │   ├── load-balancer.test.ts         # NOUVEAU — sélection round-robin, exclusion d'instance non saine
    │   └── rate-limiter.test.ts          # NOUVEAU — seuil respecté/dépassé, fenêtre glissante
    └── auth.test.ts                      # NOUVEAU — hachage/vérification de mot de passe, création de session
```

**Structure Decision**: Passage d'une structure "single" (une seule
application Next.js) à une structure "web multi-process" : l'application
Next.js existante reste le code applicatif (exécuté en N exemplaires
identiques), et un nouveau processus `gateway/` — délibérément **hors** de
`src/app/`, car ce n'est pas une route Next.js mais un processus HTTP
autonome — se place devant. Cette séparation permet à `gateway/` de rester
testable unitairement (Vitest, logique pure) sans dépendre du cycle de build
Next.js, et à l'application elle-même de ne rien savoir de sa propre
réplication (elle continue de servir une requête normalement, qu'elle
provienne directement ou via la passerelle).

## Complexity Tracking

*Fill ONLY if Charter Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Nouveau datastore : PostgreSQL (remplace SQLite) | FR-014 exige que plusieurs instances écrivent simultanément sur la même base sans corruption — condition structurelle du multi-instance (US4, critère de succès SC-002) | SQLite reste mono-écrivain fiable ; le garder obligerait soit un seul processus d'écriture partagé (réintroduit un point unique de défaillance, contredit directement l'objectif de haute disponibilité de cette mission), soit un stockage sur volume partagé non garanti contre la corruption (déjà écarté explicitement en discovery) |
| Nouvel outil d'orchestration : Docker Compose | NFR-001 exige de démarrer et valider N instances + passerelle en une commande, reproductible sur macOS/Linux dev — condition nécessaire pour tester réellement le scénario de panne d'instance (US4) | Lancer N processus `next start` manuellement sur des ports différents évite Docker mais ne reproduit pas fidèlement l'isolation réseau/process d'un vrai déploiement multi-instance, rend le scénario "couper une instance" fragile à reproduire et à documenter, et complique la parité avec un futur déploiement réel |

## Implementation Concern Map

*Include this section when the mission has multiple distinct architectural areas that inform how tasks are decomposed.*

> **Note**: Implementation concerns are NOT work packages and are NOT executable units.
> `/spec-kitty.tasks` translates these into executable WPs — one concern may become
> multiple WPs; multiple small concerns may merge into one WP. Do not label concerns
> with WP-style IDs or sequencing language.

### IC-01 — Migration du stockage vers PostgreSQL

- **Purpose**: Remplacer SQLite par Postgres dans le schéma Prisma et fournir
  un chemin de migration qui ne perd aucune donnée existante.
- **Relevant requirements**: FR-013, FR-014, C-002
- **Affected surfaces**: `prisma/schema.prisma`, `prisma/migrations/`,
  script de migration des données existantes vers un compte de migration
  (voir Assumptions de spec.md)
- **Sequencing/depends-on**: none (fondation des autres concerns)
- **Risks**: Le schéma actuel n'a aucune notion d'utilisateur — la migration
  doit créer le compte de migration et rattacher l'intégralité des données
  existantes avant que la contrainte `utilisateurId` obligatoire ne soit
  activée, sous peine de migration bloquante.

### IC-02 — Comptes utilisateurs, authentification et sessions

- **Purpose**: Permettre l'inscription, la connexion, et la création/validation
  de sessions stockées dans Postgres.
- **Relevant requirements**: FR-001, FR-002, C-004
- **Affected surfaces**: `prisma/schema.prisma` (modèles `Utilisateur`,
  `Session`), `src/lib/auth.ts`, `src/app/api/auth/*`, pages
  inscription/connexion
- **Sequencing/depends-on**: IC-01
- **Risks**: Le hachage (`crypto.scrypt`) doit utiliser un sel unique par mot
  de passe et des paramètres de coût raisonnables ; une erreur ici est un
  risque de sécurité silencieux, pas juste un bug fonctionnel.

### IC-03 — Isolation multi-tenant des données existantes

- **Purpose**: Faire en sorte qu'aucune requête existante (candidatures,
  entretiens, tableau de bord) ne puisse lire ou écrire les données d'un
  autre utilisateur.
- **Relevant requirements**: FR-003, FR-004, C-003 (implique une mise à jour
  ultérieure de `docs/01-product-overview.md`, hors périmètre de
  l'implémentation elle-même)
- **Affected surfaces**: `src/lib/candidature-service.ts`,
  `src/lib/dashboard-service.ts`, tous les fichiers sous `src/app/api/`
  touchant candidatures/entretiens/dashboard
- **Sequencing/depends-on**: IC-01, IC-02
- **Risks**: C'est le concern le plus sensible en sécurité de toute la
  mission (SC-001 : 0% de fuite) — chaque fonction de service existante doit
  être auditée une par une, pas juste les nouvelles ; un oubli sur une seule
  route est une fuite de données entre comptes.

### IC-04 — Passerelle API (routage, auth, rate limiting)

- **Purpose**: Construire le processus `gateway/` qui reçoit tout le trafic
  externe, vérifie la session avant de router vers une route protégée,
  laisse passer les routes publiques, et applique un rate limiting.
- **Relevant requirements**: FR-005, FR-006, FR-007, FR-008, NFR-003, NFR-004
- **Affected surfaces**: `gateway/server.ts`, `gateway/auth-check.ts`,
  `gateway/rate-limiter.ts`, `gateway/config.ts`
- **Sequencing/depends-on**: IC-02 (pour la validation de session)
- **Risks**: Le rate limiter en mémoire suppose un seul processus passerelle
  (confirmé en discovery — la passerelle elle-même n'est pas répliquée dans
  cette mission) ; si ce postulat change plus tard, l'état en mémoire ne
  suffira plus.

### IC-05 — Répartiteur de charge, contrôle de santé et simulation docker-compose

- **Purpose**: Distribuer le trafic entre N instances, détecter les
  instances indisponibles, et fournir une simulation locale reproductible
  démontrant la haute disponibilité.
- **Relevant requirements**: FR-009, FR-010, FR-011, FR-012, NFR-001,
  NFR-002, SC-002, SC-003
- **Affected surfaces**: `gateway/load-balancer.ts`, `src/app/api/health/route.ts`,
  `docker-compose.yml`, `Dockerfile`
- **Sequencing/depends-on**: IC-04
- **Risks**: Le seuil/intervalle du contrôle de santé conditionne directement
  NFR-002 (bascule en moins de 10s) — un intervalle trop long viole le NFR,
  trop court génère un bruit de contrôle inutile ; à calibrer et vérifier
  explicitement dans `quickstart.md`.
