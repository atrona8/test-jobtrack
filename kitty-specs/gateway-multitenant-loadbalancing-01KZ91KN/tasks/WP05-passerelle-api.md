---
work_package_id: WP05
title: Passerelle API — authentification, rate limiting, routage
dependencies:
- WP02
requirement_refs:
- FR-005
- FR-006
- FR-007
- FR-008
- NFR-003
- NFR-004
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T020
- T021
- T022
- T023
- T024
phase: Phase 2 - Passerelle
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
agent_profile: node-norris
authoritative_surface: gateway/
create_intent:
- gateway/config.ts
- gateway/auth-check.ts
- gateway/rate-limiter.ts
- gateway/server.ts
- tests/unit/gateway/auth-check.test.ts
- tests/unit/gateway/rate-limiter.test.ts
owned_files:
- gateway/config.ts
- gateway/auth-check.ts
- gateway/rate-limiter.ts
- gateway/server.ts
- tests/unit/gateway/auth-check.test.ts
- tests/unit/gateway/rate-limiter.test.ts
execution_mode: code_change
role: implementer
tags: []
shell_pid: "64941"
history:
- at: '2026-08-05T13:45:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
---

# Work Package Prompt: WP05 – Passerelle API — authentification, rate limiting, routage

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load node-norris
```

This applies the profile's identity, governance scope, et boundaries for
this work package before you touch any file.

## Branch Strategy

- **Planning/base branch at prompt creation**: `feat/jobtrack-candidatures`
- **Final merge target for completed work**: `feat/jobtrack-candidatures`
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch. Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

Construire le processus `gateway/` — un serveur HTTP Node.js **séparé** de
l'application Next.js, point d'entrée unique de tout le trafic externe
(FR-005). Ce WP couvre le routage, l'authentification, et le rate limiting ;
**pas** la répartition de charge entre instances ni le contrôle de santé
(c'est WP06, qui viendra brancher `load-balancer.ts` dans le `server.ts`
construit ici).

Success signifie, exactement conforme à `contracts/gateway-behavior.md` :
- Toute requête vers une route publique (`/api/auth/register`,
  `/api/auth/login`, `/inscription`, `/connexion`) est transmise sans
  vérification de session (FR-007).
- Toute requête vers une route protégée sans session valide reçoit `401`
  **avant** d'atteindre une instance applicative (FR-006).
- Toute requête au-delà du seuil de rate limiting reçoit `429` en moins
  d'1 seconde, sans jamais atteindre une instance (FR-008, SC-005).
- Une requête authentifiée transmise à une instance porte l'en-tête
  `X-Utilisateur-Id` (consommé par WP04).
- Latence ajoutée par la passerelle < 100ms (NFR-004) — pas d'opération
  bloquante inutile dans le chemin critique.
- Aucune nouvelle dépendance npm (module `http` natif de Node uniquement
  pour le serveur, `crypto` pour tout hachage/génération aléatoire déjà
  utilisé côté auth).

## Context & Constraints

- Lire `spec.md` (User Story 3, User Story 5, FR-005 à FR-008, NFR-003/004),
  `contracts/gateway-behavior.md` (**relisez-le en entier, c'est la
  spécification exacte du comportement attendu**), `research.md` (Décisions
  3, 4, 6, 7), et `data-model.md` (section "État en mémoire de la
  passerelle") avant d'écrire du code.
- **Dépendance dure sur WP02** : `validerSession` de `src/lib/auth.ts` doit
  déjà exister et fonctionner — la passerelle l'appelle directement (import
  Node normal, pas d'appel HTTP interne) pour vérifier chaque session.
- Ce WP construit `gateway/server.ts` avec un point d'extension clair pour
  la sélection d'instance (WP06 y branchera `load-balancer.ts`) — **pour ce
  WP, une implémentation temporaire triviale suffit** pour la sélection
  d'instance elle-même (ex. toujours la première instance configurée) ; ne
  construisez pas le round-robin ni le contrôle de santé ici, ce n'est pas
  le périmètre de ce WP.
- Le processus `gateway/` est **hors** de `src/app/` — ce n'est pas une
  route Next.js, c'est un exécutable Node autonome (voir `plan.md`,
  Structure Decision).
- Le rate limiter et le registre d'instances vivent en mémoire dans ce seul
  processus (pas de Postgres/Redis pour cet état — `research.md` Décision
  7) — un postulat qui suppose un seul processus passerelle, confirmé en
  discovery.

## Subtasks & Detailed Guidance

### Subtask T020 [P] – `gateway/config.ts`

- **Purpose**: Centraliser la configuration lue depuis l'environnement,
  pour que rien d'autre dans `gateway/` ne lise `process.env` directement.
- **Steps**:
  1. Lire et exporter : la liste des URLs d'instances applicatives (ex.
     `APP_INSTANCE_URLS`, séparées par virgule dans l'environnement), le
     port d'écoute de la passerelle (`GATEWAY_PORT`), le seuil de rate
     limiting (`RATE_LIMIT_MAX` et `RATE_LIMIT_WINDOW_MS`, avec des valeurs
     par défaut cohérentes avec NFR-003 si absentes : 120 requêtes / 60000ms).
  2. Lister explicitement les routes publiques (celles qui ne nécessitent
     pas de session) comme une constante exportée — `/api/auth/register`,
     `/api/auth/login`, `/inscription`, `/connexion` — pour que
     `server.ts` (T023) n'ait pas cette liste codée en dur ailleurs.
- **Files**: `gateway/config.ts`
- **Parallel?**: Yes — indépendant du reste, à faire en premier pour que les
  autres subtasks l'importent.

### Subtask T021 – `gateway/auth-check.ts`

- **Purpose**: Vérifier la session d'une requête entrante avant routage.
- **Steps**:
  1. Exporter une fonction qui extrait le token de session du header
     `Cookie` d'une requête HTTP entrante (parsing manuel simple du header
     `Cookie`, pas de dépendance de parsing de cookie tierce — le format est
     suffisamment simple pour un split/trim direct).
  2. Appeler `validerSession` (importé directement depuis
     `src/lib/auth.ts` — ce n'est pas un appel réseau, c'est un import Node
     normal, la passerelle et l'app partagent le même code source même si
     ce sont des processus séparés à l'exécution).
  3. Retourner soit l'`utilisateurId` (session valide), soit `null` (absente
     ou invalide) — à consommer par `server.ts` (T023).
- **Files**: `gateway/auth-check.ts`
- **Parallel?**: No — dépend de `src/lib/auth.ts` (WP02, déjà mergé).

### Subtask T022 [P] – `gateway/rate-limiter.ts`

- **Purpose**: Implémenter la fenêtre fixe en mémoire décrite dans
  `research.md` Décision 7 et `data-model.md`.
- **Steps**:
  1. Structure interne : `Map<string, { compte: number; fenetreDebutLe: number }>`
     (voir `CompteurFenetre` dans `data-model.md`).
  2. Exporter une fonction `verifierEtIncrementer(cle: string): boolean` —
     retourne `true` si la requête est autorisée (et incrémente le
     compteur), `false` si le seuil est dépassé (sans incrémenter au-delà).
  3. Réinitialiser automatiquement le compteur d'une clé quand la fenêtre
     courante est dépassée (comparer `Date.now()` à `fenetreDebutLe +
     RATE_LIMIT_WINDOW_MS`).
  4. Purger périodiquement (ou paresseusement, à l'accès) les entrées trop
     anciennes pour éviter une fuite mémoire non bornée sur un processus de
     longue durée.
- **Files**: `gateway/rate-limiter.ts`
- **Parallel?**: Yes — logique pure, indépendante du reste.

### Subtask T023 – `gateway/server.ts`

- **Purpose**: Le serveur HTTP lui-même, orchestrant routage, auth,
  rate limiting.
- **Steps**:
  1. Serveur HTTP natif (`http.createServer`), écoutant sur
     `GATEWAY_PORT` (T020).
  2. Pour chaque requête entrante : déterminer si la route est publique
     (liste de T020) ou protégée.
  3. Route protégée : appeler `auth-check` (T021) ; `null` → répondre `401`
     immédiatement, ne rien transmettre. Session valide → poursuivre avec
     l'`utilisateurId` obtenu.
  4. Dans tous les cas (public ou protégé validé) : appeler le rate limiter
     (T022) avec la clé appropriée (`utilisateurId` si authentifié, sinon
     l'IP source de la requête) ; dépassement → `429` immédiatement, ne rien
     transmettre.
  5. Sélectionner une instance cible — **implémentation temporaire pour ce
     WP** : toujours la première URL de `config.ts` (WP06 remplacera cette
     ligne par un appel à `load-balancer.ts`, laissez un commentaire clair
     à cet effet, ex. `// TODO(WP06): remplacer par load-balancer.selectionnerInstance()`).
  6. Transmettre la requête à l'instance sélectionnée (proxy HTTP simple via
     `http.request`/`fetch` natif), en ajoutant l'en-tête
     `X-Utilisateur-Id` si authentifié, et en relayant la réponse de
     l'instance telle quelle au client d'origine.
- **Files**: `gateway/server.ts`
- **Parallel?**: No — dépend de T020, T021, T022.
- **Notes**: Mesurez informellement que le chemin critique (auth-check +
  rate-limiter + proxy) ne fait aucune opération bloquante superflue —
  NFR-004 (latence < 100ms ajoutés) en dépend directement.

### Subtask T024 [P] – Tests unitaires `auth-check.ts` et `rate-limiter.ts`

- **Purpose**: Couvrir la logique pure isolable de ce WP.
- **Steps**:
  1. `rate-limiter.ts` : sous le seuil → toujours autorisé ; au seuil exact
     → dernière requête autorisée, la suivante refusée ; après expiration de
     la fenêtre → compteur réinitialisé, à nouveau autorisé ; deux clés
     différentes ont des compteurs indépendants.
  2. `auth-check.ts` : cookie absent → `null` ; token invalide/inexistant →
     `null` ; session valide → `utilisateurId` correct retourné ; session
     expirée → `null` (réutilise la même base de test que
     `tests/unit/auth.test.ts` de WP02 si possible, pour cohérence).
- **Files**: `tests/unit/gateway/auth-check.test.ts`,
  `tests/unit/gateway/rate-limiter.test.ts`
- **Parallel?**: Yes — peut être écrit au fur et à mesure de T021/T022.

## Test Strategy

- `npx vitest run` doit inclure et faire passer les deux fichiers de T024.
- `npx tsc --noEmit` doit couvrir `gateway/` (vérifiez que la configuration
  TypeScript du projet inclut bien ce nouveau dossier, hors de `src/` —
  ajustez `tsconfig.json`/scripts si nécessaire, sans changer la
  configuration de build de l'application Next.js elle-même).
- Vérification manuelle complémentaire (`curl`, sans docker-compose complet
  — une seule instance suffit pour ce WP) : requête protégée sans cookie →
  `401` ; requête publique sans cookie → transmise normalement ; rafale de
  requêtes → `429` au-delà du seuil.

## Risks & Mitigations

- **Risk**: Oublier une route publique dans la liste de T020 bloquerait
  l'inscription/connexion elles-mêmes (personne ne pourrait jamais obtenir
  de session).
  **Mitigation**: Vérifiez explicitement, avant de clore ce WP, que
  `/api/auth/register` et `/api/auth/login` sont bien accessibles sans
  cookie via un test manuel `curl`.
- **Risk**: Une opération bloquante (I/O synchrone, attente non nécessaire)
  dans le chemin critique violerait NFR-004.
  **Mitigation**: Le rate limiter et l'auth-check restent des opérations en
  mémoire/DB rapides (une seule requête Prisma pour la session) — pas
  d'agrégation ni de calcul lourd dans ce chemin.
- **Risk**: Le TODO laissé en T023 (sélection d'instance triviale) est
  oublié et n'est jamais remplacé par WP06.
  **Mitigation**: Le commentaire explicite `// TODO(WP06): ...` sert de
  point d'ancrage — la Review Guidance de WP06 doit vérifier qu'il a
  disparu.

## Review Guidance

- Confirmer que toute requête protégée sans session valide reçoit `401`
  **sans** qu'aucune trace de cette requête n'apparaisse dans les logs d'une
  instance applicative (elle n'a jamais dû être transmise).
- Confirmer que le rate limiting bloque bien avant transmission (même
  vérification : aucune trace côté instance pour une requête `429`).
- Confirmer qu'aucune nouvelle dépendance npm n'a été ajoutée.
- Confirmer que le TODO de sélection d'instance est bien présent et
  clairement marqué pour WP06.
- Confirmer qu'aucun fichier hors `owned_files` n'a été modifié.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-08-05T13:45:00Z – system – Prompt created.
- 2026-08-05T15:12:11Z – claude:sonnet:node-norris:implementer – shell_pid=59561 – Assigned agent via action command
- 2026-08-05T15:29:36Z – claude:sonnet:node-norris:implementer – shell_pid=59561 – Ready for review: gateway/ built (config, auth-check, rate-limiter, server) with instance-selection TODO(WP06). 12 new unit tests passing (auth-check + rate-limiter against dedicated jobtrack_test_lane_e Postgres DB). tsc --noEmit clean for gateway/ (pre-existing unrelated errors elsewhere from other in-progress WPs). Manual curl verification against a running Next instance (DB=lane_e) + gateway confirmed: protected route w/o cookie -> 401 with zero trace in app log; public route (/connexion) passed through untouched; burst beyond RATE_LIMIT_MAX -> fast 429. No new npm dependency. Only gateway/ and tests/unit/gateway/ committed.
- 2026-08-05T15:30:24Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=64941 – Started review via action command
- 2026-08-05T15:40:47Z – user – shell_pid=64941 – Review passed: auth-check runs before rate-limit before proxy (both can reject pre-proxy, per contract), public-route list lives only in config.ts, zero new npm deps, TODO(WP06) clearly marked twice, 12/12 tests genuinely pass against Postgres, tsc clean for gateway/; @/ alias in src/lib/auth.ts is a reasonable WP06/build-tooling concern, not a WP05 gap.
