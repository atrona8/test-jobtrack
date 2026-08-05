---
work_package_id: WP02
title: Comptes et authentification (backend)
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- C-004
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
- T010
phase: Phase 1 - Fondation
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
agent_profile: node-norris
authoritative_surface: src/lib/auth.ts
create_intent:
- src/lib/auth.ts
- src/app/api/auth/register/route.ts
- src/app/api/auth/login/route.ts
- src/app/api/auth/logout/route.ts
- tests/unit/auth.test.ts
owned_files:
- src/lib/auth.ts
- src/app/api/auth/register/route.ts
- src/app/api/auth/login/route.ts
- src/app/api/auth/logout/route.ts
- tests/unit/auth.test.ts
execution_mode: code_change
role: implementer
tags: []
shell_pid: "58315"
history:
- at: '2026-08-05T13:45:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
---

# Work Package Prompt: WP02 – Comptes et authentification (backend)

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load node-norris
```

This applies the profile's identity, governance scope, and boundaries for
this work package before you touch any file.

## Branch Strategy

- **Planning/base branch at prompt creation**: `feat/jobtrack-candidatures`
- **Final merge target for completed work**: `feat/jobtrack-candidatures`
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch. Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

Ce WP construit la logique serveur d'authentification : hachage de mot de
passe, création de compte, connexion, déconnexion, et sessions stockées dans
Postgres (voir `research.md` Décisions 3 et 4). C'est le socle que la
passerelle (WP05) consultera pour valider chaque requête, et que WP03 (UI)
appellera depuis des formulaires.

Success signifie :
- `src/lib/auth.ts` expose des fonctions pures/testables pour : hacher un
  mot de passe (`crypto.scrypt`, sel aléatoire unique par mot de passe),
  vérifier un mot de passe contre son hash, créer un compte, authentifier un
  couple identifiant/mot de passe, créer une session, et valider un token de
  session (session existante, non expirée).
- Les 3 routes API (`register`, `login`, `logout`) suivent exactement
  `contracts/auth-api.yaml` (codes de retour, formes de requête/réponse).
- Un identifiant déjà utilisé est refusé avec un message générique (FR-001,
  Acceptance Scenario du spec).
- Un mauvais mot de passe est refusé sans jamais préciser si c'est
  l'identifiant ou le mot de passe qui est en cause (Acceptance Scenario 3,
  User Story 1 de `spec.md`).
- Aucun champ sensible (`motDePasseHash`, `motDePasseSel`) n'apparaît jamais
  dans une réponse HTTP.

## Context & Constraints

- Lire `spec.md` (User Story 1, FR-001/FR-002, C-004),
  `contracts/auth-api.yaml`, `data-model.md` (modèles `Utilisateur`/`Session`,
  déjà créés par WP01) avant d'écrire du code.
- **Dépendance dure sur WP01** : les modèles Prisma `Utilisateur` et
  `Session` doivent déjà exister dans `prisma/schema.prisma`. Si absents,
  arrêtez-vous et confirmez que WP01 a bien atterri sur la lane/branche sur
  laquelle vous travaillez avant de continuer.
- **`crypto.scrypt` natif Node uniquement** — aucune dépendance npm ajoutée
  pour le hachage (bcrypt/argon2 explicitement écartés en discovery, voir
  `research.md` Décision 4).
- Pas de fournisseur OAuth/SSO externe (C-004) — identifiant/mot de passe
  uniquement.
- Le cookie de session doit être `httpOnly` (jamais lisible par du
  JavaScript côté client) et porter le `token` de la table `Session` — pas
  l'`id` de l'utilisateur, pas de données en clair.
- Ce WP **ne construit aucune page/formulaire UI** — c'est WP03. Restez
  concentré sur `src/lib/auth.ts` et les 3 routes API.
- Ce WP ne touche à aucune route candidatures/entretiens/dashboard — c'est
  WP04.

## Subtasks & Detailed Guidance

### Subtask T006 – `src/lib/auth.ts`

- **Purpose**: Isoler toute la logique d'authentification dans un module
  pur, testable sans monter de route Next.js.
- **Steps**:
  1. `hacherMotDePasse(motDePasse: string): Promise<{ hash: string; sel: string }>`
     — génère un sel aléatoire (`crypto.randomBytes`), dérive le hash via
     `crypto.scrypt` (paramètres de coût raisonnables, ex. `N=16384` par
     défaut de Node, ne pas les affaiblir), retourne les deux valeurs en
     hexadécimal.
  2. `verifierMotDePasse(motDePasse: string, hash: string, sel: string): Promise<boolean>`
     — recalcule le hash avec le même sel et compare en temps constant
     (`crypto.timingSafeEqual`, pas `===` sur les buffers, pour éviter une
     fuite d'information par timing).
  3. `creerCompte(identifiant: string, motDePasse: string): Promise<Utilisateur>`
     — normalise l'identifiant (trim + minuscule) avant de vérifier
     l'unicité, hache le mot de passe via (1), crée la ligne `Utilisateur`.
     Lève une erreur typée distincte (ex. `IdentifiantDejaUtiliseError`) si
     l'identifiant existe déjà — la route (T007) la traduira en `409`.
  4. `authentifier(identifiant: string, motDePasse: string): Promise<Utilisateur | null>`
     — cherche le compte par identifiant normalisé, retourne `null` si
     introuvable OU si le mot de passe ne correspond pas (même chemin de
     retour dans les deux cas, pour ne jamais révéler lequel des deux est en
     cause).
  5. `creerSession(utilisateurId: string): Promise<{ token: string; expireLe: Date }>`
     — génère un token opaque aléatoire (`crypto.randomBytes(32).toString("hex")`
     ou équivalent, jamais dérivé de données prévisibles comme l'id ou
     l'horodatage seuls), crée la ligne `Session` avec une expiration
     raisonnable (ex. 7 jours).
  6. `validerSession(token: string): Promise<Utilisateur | null>` — cherche
     la session par token, retourne `null` si introuvable ou expirée (même
     si la ligne existe encore), sinon retourne l'utilisateur associé.
  7. `invaliderSession(token: string): Promise<void>` — supprime la ligne
     `Session` correspondante (déconnexion).
- **Files**: `src/lib/auth.ts`
- **Parallel?**: No — tout le reste de ce WP en dépend.
- **Notes**: Aucune de ces fonctions ne doit jamais retourner ou logger
  `motDePasse`, `motDePasseHash`, ou `motDePasseSel` en clair dans un
  message d'erreur ou un log — traitez ces valeurs comme des secrets de bout
  en bout.

### Subtask T007 – Route `POST /api/auth/register`

- **Purpose**: Exposer la création de compte en HTTP, conforme à
  `contracts/auth-api.yaml`.
- **Steps**:
  1. Valider le corps de requête (`identifiant`, `motDePasse` présents et de
     type string non vide) → `400` sinon.
  2. Appeler `creerCompte` (T006) ; capturer `IdentifiantDejaUtiliseError` →
     `409` avec un message générique ("Cet identifiant est déjà utilisé.").
  3. Sur succès : appeler `creerSession`, poser le cookie de session
     (`httpOnly`, `sameSite: "lax"` au minimum), répondre `201` avec
     `{ id, identifiant }` uniquement (jamais le hash/sel).
- **Files**: `src/app/api/auth/register/route.ts`
- **Parallel?**: No — dépend de T006.
- **Notes**: Suivez exactement la forme de `UtilisateurPublic` dans
  `contracts/auth-api.yaml`.

### Subtask T008 – Route `POST /api/auth/login`

- **Purpose**: Exposer la connexion en HTTP.
- **Steps**:
  1. Valider le corps de requête (mêmes règles que T007) → `400` sinon.
  2. Appeler `authentifier` (T006) ; `null` → `401` avec message générique
     ("Identifiant ou mot de passe incorrect.") — ne précisez jamais lequel.
  3. Sur succès : `creerSession`, poser le cookie, répondre `200` avec
     `{ id, identifiant }`.
- **Files**: `src/app/api/auth/login/route.ts`
- **Parallel?**: No — dépend de T006.
- **Notes**: Le message d'erreur `401` doit être identique, mot pour mot,
  que ce soit l'identifiant qui n'existe pas ou le mot de passe qui est
  faux — testez explicitement les deux cas en T010 pour confirmer qu'ils
  produisent la même réponse.

### Subtask T009 – Route `POST /api/auth/logout`

- **Purpose**: Exposer la déconnexion en HTTP.
- **Steps**:
  1. Lire le token de session depuis le cookie de la requête.
  2. Si présent, appeler `invaliderSession` (T006).
  3. Effacer le cookie côté réponse (l'expirer immédiatement), répondre
     `204` dans tous les cas (y compris si aucun cookie n'était présent —
     idempotent).
- **Files**: `src/app/api/auth/logout/route.ts`
- **Parallel?**: No — dépend de T006.
- **Notes**: Ne renvoyez jamais d'erreur si l'utilisateur appelle
  `/logout` sans être connecté — c'est un no-op valide, pas une erreur.

### Subtask T010 [P] – Tests unitaires `auth.ts`

- **Purpose**: Couvrir la logique de T006 directement (pas via HTTP).
- **Steps**:
  1. `hacherMotDePasse`/`verifierMotDePasse` : un mot de passe haché puis
     vérifié avec la même valeur réussit ; vérifié avec une valeur différente
     échoue ; deux hachages du même mot de passe produisent des sels (et donc
     des hashs) différents.
  2. `creerCompte` : crée un compte avec succès ; refuse un identifiant déjà
     utilisé (insensible à la casse — `Test@X` puis `test@x` doivent être
     considérés comme le même identifiant) ; identifiants normalisés en
     minuscule.
  3. `authentifier` : réussit avec les bons identifiants ; retourne `null`
     pour un identifiant inexistant ET pour un mauvais mot de passe (même
     valeur de retour dans les deux cas, testez-le explicitement).
  4. `creerSession`/`validerSession` : une session fraîchement créée est
     valide ; une session expirée (manipulez `expireLe` directement en base
     de test) retourne `null` ; un token inexistant retourne `null`.
  5. `invaliderSession` : après invalidation, `validerSession` sur le même
     token retourne `null`.
- **Files**: `tests/unit/auth.test.ts`
- **Parallel?**: Yes — peut être écrit en parallèle de T007-T009 une fois
  T006 disponible, puisqu'il teste `auth.ts` directement.
- **Notes**: Ces tests touchent une vraie base (Postgres de test, ou SQLite
  de test si le projet a déjà une convention de base de test isolée pour
  Vitest — vérifiez `tests/unit/candidature-filters.test.ts` et les autres
  tests existants du projet pour la convention actuelle avant d'en inventer
  une nouvelle).

## Test Strategy

- `npx vitest run` doit inclure et faire passer `tests/unit/auth.test.ts`
  (T010).
- `npx tsc --noEmit` et `npm run build` doivent rester propres.
- Vérification manuelle complémentaire (sans UI, via `curl` ou équivalent) :
  les 3 routes répondent conformément à `contracts/auth-api.yaml` — codes de
  retour, formes de réponse, absence de champs sensibles.

## Risks & Mitigations

- **Risk**: Une comparaison de mot de passe naïve (`===`) sur un hash en
  clair introduirait une vulnérabilité de timing attack.
  **Mitigation**: `crypto.timingSafeEqual` explicitement prescrit en T006.
- **Risk**: Révéler par erreur si c'est l'identifiant ou le mot de passe qui
  est incorrect (message différencié) fuiterait l'existence d'un compte.
  **Mitigation**: Message unique testé explicitement dans les deux cas
  (T010).
- **Risk**: Un token de session prévisible (dérivé d'un compteur ou de
  l'horodatage seul) serait devinable.
  **Mitigation**: `crypto.randomBytes` explicitement prescrit en T006.

## Review Guidance

- Confirmer qu'aucun mot de passe, hash, ou sel n'apparaît jamais dans une
  réponse HTTP, un log, ou un message d'erreur.
- Confirmer que `authentifier` retourne exactement le même résultat
  (`null`) et que les routes retournent exactement le même message `401`,
  que l'identifiant soit inconnu ou le mot de passe faux.
- Confirmer l'usage de `crypto.timingSafeEqual` pour la comparaison de hash,
  pas une comparaison directe de chaînes/buffers.
- Confirmer qu'aucune dépendance npm n'a été ajoutée (`package.json`
  inchangé pour ce WP).
- Confirmer que ce WP n'a touché aucun fichier hors de `owned_files` (en
  particulier : aucune page UI, aucune route candidatures/entretiens).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-08-05T13:45:00Z – system – Prompt created.
- 2026-08-05T14:53:48Z – claude:sonnet:node-norris:implementer – shell_pid=55589 – Assigned agent via action command
- 2026-08-05T15:04:45Z – claude:sonnet:node-norris:implementer – shell_pid=55589 – Ready for review: src/lib/auth.ts (hacherMotDePasse/verifierMotDePasse via crypto.scrypt+timingSafeEqual, creerCompte, authentifier with identical null for unknown-id/wrong-password, creerSession/validerSession/invaliderSession) + 3 routes (register 201/409/400, login 200/401/400, logout 204 idempotent) matching contracts/auth-api.yaml exactly. tests/unit/auth.test.ts: 13/13 passing against dedicated Postgres db jobtrack_test_lane_b (docker jobtrack-dev-postgres on :5434, DB created and migrated by me, separate from shared jobtrack dev DB). Manually curl-verified all 3 routes incl. cookie shape and identical 401 message. npx tsc --noEmit clean for all owned files. Full npx vitest run: 9 pre-existing failing suites are WP01's known SQLite-vs-Postgres schema mismatch (unrelated files, out of scope). No new npm dependency; package.json untouched.
- 2026-08-05T15:05:30Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=58315 – Started review via action command
- 2026-08-05T15:09:09Z – user – shell_pid=58315 – Review passed: crypto.scrypt hashing w/ per-password random salt + timingSafeEqual verified in code and independently re-run (13/13 tests green against a fresh reviewer-owned Postgres db); authentifier() confirmed byte-identical null on unknown-identifiant vs wrong-password, with the unknown path performing a real dummy scrypt derivation (same N/r/p/keylen as the genuine path) so both branches cost the same, not a short-circuit; no sensitive field ever returned/logged; session tokens are randomBytes(32); cookie httpOnly+sameSite=lax; logout is idempotent (204 unconditionally); commit 4476b2e touches exactly the 5 owned files, package.json untouched; tsc --noEmit clean on all WP02 files (pre-existing errors are in WP01-owned candidature fixtures, out of scope). All anti-pattern checklist items PASS.
