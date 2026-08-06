# Tasks: Gateway, auth multi-tenant et load balancing

**Input**: Design documents from `kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

## Subtask Index (reference only — not a tracking surface)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Basculer `prisma/schema.prisma` vers `postgresql` + modèles `Utilisateur`/`Session` + `Candidature.utilisateurId` | WP01 | | [D] |
| T002 | Générer la migration Prisma | WP01 | | [D] |
| T003 | Script de migration des données existantes (compte de migration) | WP01 | | [D] |
| T004 | Config d'environnement Postgres (`.env.example`, `DATABASE_URL`) | WP01 | [D] |
| T005 | Vérification manuelle : aucune perte de donnée post-migration (quickstart Scénario 7) | WP01 | | [D] |
| T006 | `src/lib/auth.ts` — hachage, création de compte, vérification, sessions | WP02 | | [D] |
| T007 | Route `POST /api/auth/register` | WP02 | | [D] |
| T008 | Route `POST /api/auth/login` | WP02 | | [D] |
| T009 | Route `POST /api/auth/logout` | WP02 | | [D] |
| T010 | Tests unitaires `auth.ts` | WP02 | [D] |
| T011 | Page d'inscription | WP03 | | [D] |
| T012 | Page de connexion | WP03 | | [D] |
| T013 | Lien déconnexion + état connecté dans la NavBar existante | WP03 | | [D] |
| T014 | Styles CSS des pages auth | WP03 | [D] |
| T015 | Scoper `candidature-service.ts` par `utilisateurId` | WP04 | | [D] |
| T016 | Scoper `dashboard-service.ts` par `utilisateurId` | WP04 | | [D] |
| T017 | Mettre à jour les routes API candidatures/entretiens pour lire l'en-tête `X-Utilisateur-Id` | WP04 | | [D] |
| T018 | Audit du contrat de scoping (data-model.md) sur chaque fonction modifiée | WP04 | | [D] |
| T019 | Tests unitaires d'isolation multi-tenant (SC-001) | WP04 | [D] |
| T020 | `gateway/config.ts` | WP05 | [D] |
| T021 | `gateway/auth-check.ts` | WP05 | | [D] |
| T022 | `gateway/rate-limiter.ts` | WP05 | [D] |
| T023 | `gateway/server.ts` (routage public/protégé, orchestration) | WP05 | | [D] |
| T024 | Tests unitaires `auth-check.ts` + `rate-limiter.ts` | WP05 | [D] |
| T025 | `gateway/load-balancer.ts` (round-robin, registre de santé) | WP06 | | [D] |
| T026 | Contrôle de santé périodique + filet de sécurité passif | WP06 | | [D] |
| T027 | Route `GET /api/health` (application) | WP06 | [D] |
| T028 | `Dockerfile` | WP06 | [D] |
| T029 | `docker-compose.yml` (N instances + gateway + postgres) | WP06 | | [D] |
| T030 | Tests unitaires `load-balancer.ts` | WP06 | [D] |
| T031 | Vérification manuelle complète — quickstart.md Scénarios 1 à 6 | WP06 | | [D] |

## Work Packages

### WP01 — Fondation : migration du stockage vers PostgreSQL

**Goal**: Basculer le schéma et les données vers Postgres, sans rien perdre.
**Priority**: P1 (bloquant pour tout le reste)
**Independent test**: Après migration, comparer le contenu de la base
Postgres à un export de l'ancienne base SQLite — 0 écart.
**Estimated size**: 5 subtasks, ~300 lignes
**Dependencies**: none
**Included subtasks**: T001, T002, T003, T004, T005

### WP02 — Comptes et authentification (backend)

**Goal**: Permettre la création de compte, la connexion, la déconnexion, et
la gestion de session côté serveur.
**Priority**: P1
**Independent test**: Appeler directement les 3 routes API (sans UI) avec
`curl`/tests, vérifier création de compte, session valide, refus sur mauvais
mot de passe.
**Estimated size**: 5 subtasks, ~350 lignes
**Dependencies**: WP01
**Included subtasks**: T006, T007, T008, T009, T010

### WP03 — Interface d'inscription et de connexion

**Goal**: Donner à l'utilisateur des pages réelles pour s'inscrire/se
connecter/se déconnecter, au-dessus des routes de WP02.
**Priority**: P1
**Independent test**: Parcours complet dans le navigateur : inscription →
déconnexion → reconnexion → déconnexion visible dans la nav.
**Estimated size**: 4 subtasks, ~250 lignes
**Dependencies**: WP02
**Included subtasks**: T011, T012, T013, T014

### WP04 — Isolation multi-tenant des données existantes

**Goal**: Garantir qu'aucune requête existante ne peut lire/écrire les
données d'un autre compte.
**Priority**: P1 (propriété de sécurité centrale, SC-001)
**Independent test**: Deux comptes, données distinctes, vérifier
qu'aucun croisement n'est possible via l'API (voir tests T019 et
quickstart.md Scénario 2).
**Estimated size**: 5 subtasks, ~350 lignes
**Dependencies**: WP01, WP02
**Included subtasks**: T015, T016, T017, T018, T019

### WP05 — Passerelle API : authentification, rate limiting, routage

**Goal**: Construire le processus `gateway/` qui vérifie chaque requête
avant de la transmettre à une instance.
**Priority**: P1
**Independent test**: Requête sans session vers une route protégée → 401
sans jamais atteindre une instance ; requête au-delà du seuil → 429 (voir
contracts/gateway-behavior.md).
**Estimated size**: 5 subtasks, ~350 lignes
**Dependencies**: WP02
**Included subtasks**: T020, T021, T022, T023, T024

### WP06 — Répartition de charge, haute disponibilité et simulation docker-compose

**Goal**: Distribuer le trafic entre N instances, détecter les pannes,
fournir une simulation locale complète et vérifier la haute disponibilité de
bout en bout.
**Priority**: P1 (SC-002, critère de succès principal de la mission)
**Independent test**: `docker compose up`, couper une instance, vérifier
qu'aucune requête n'échoue au-delà de 10s (quickstart.md Scénario 4).
**Estimated size**: 7 subtasks, ~450 lignes
**Dependencies**: WP01, WP03, WP04, WP05
**Included subtasks**: T025, T026, T027, T028, T029, T030, T031

## Parallelization Notes

Une fois WP02 terminé : WP03 (UI), WP04 (isolation, nécessite aussi WP01) et
WP05 (passerelle) peuvent progresser en parallèle — trois surfaces
distinctes (pages UI, services de données existants, nouveau processus
`gateway/`), aucun fichier partagé entre elles. WP06 est le point de
convergence final et ne peut démarrer qu'une fois WP01, WP03, WP04 et WP05
tous terminés.

## MVP Scope Recommendation

WP01 + WP02 + WP04 constituent le socle fonctionnel minimal démontrable
(comptes + isolation des données, sans encore la passerelle/LB) — mais cette
mission n'a de valeur démontrée qu'une fois WP05 et WP06 également livrés,
puisque le critère de succès principal (haute disponibilité, SC-002) dépend
entièrement de la passerelle et du répartiteur de charge.
