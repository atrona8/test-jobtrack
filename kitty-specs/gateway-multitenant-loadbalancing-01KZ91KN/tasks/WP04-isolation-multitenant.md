---
work_package_id: WP04
title: Isolation multi-tenant des données existantes
dependencies:
- WP01
- WP02
requirement_refs:
- C-002
- C-003
- FR-003
- FR-004
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T015
- T016
- T017
- T018
- T019
phase: Phase 2 - Isolation des données
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "2413"
history:
- at: '2026-08-05T13:45:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: src/lib/candidature-service.ts
create_intent:
- tests/unit/isolation-multitenant.test.ts
execution_mode: code_change
owned_files:
- src/lib/candidature-service.ts
- src/lib/dashboard-service.ts
- src/app/api/candidatures/**
- src/app/api/entretiens/**
- src/app/api/tableau-de-bord/route.ts
- tests/unit/isolation-multitenant.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP04 – Isolation multi-tenant des données existantes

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

**Ceci est le WP le plus sensible en sécurité de toute la mission.** Chaque
fonction existante de `candidature-service.ts` et `dashboard-service.ts`, et
chaque route API qui les appelle, doit désormais scoper toute lecture et
toute écriture par `utilisateurId` — sans exception, sans oubli.

Success signifie (SC-001 : 0% de fuite entre comptes) :
- Toutes les fonctions listées en T015/T016 prennent `utilisateurId` en
  paramètre et l'incluent dans chaque clause `where` Prisma touchant
  `Candidature` (directement) ou via `candidature: { utilisateurId }` pour
  `Entretien`/`HistoriqueStatut`.
- Aucune fonction n'accepte un `id` de ressource sans vérifier, dans la
  même requête Prisma, qu'il appartient à `utilisateurId` (voir le contrat
  exact dans `data-model.md`, section "Contrat interne : scoping
  utilisateur").
- Toutes les routes sous `src/app/api/candidatures/`,
  `src/app/api/entretiens/`, `src/app/api/tableau-de-bord/` lisent
  l'utilisateur authentifié depuis l'en-tête `X-Utilisateur-Id` (posé par la
  passerelle de WP05 — voir `contracts/gateway-behavior.md`, section
  "Authentification", point 3) et le transmettent à la fonction de service
  appelée.
- Un audit ligne par ligne (T018) confirme qu'aucune fonction n'a été
  oubliée.

## Context & Constraints

- Lire `spec.md` (User Story 2, FR-003/FR-004, C-003), `data-model.md`
  (Contrat interne : scoping utilisateur — **relisez-le en entier avant de
  commencer**, c'est la spécification exacte de ce que ce WP doit produire),
  et `contracts/gateway-behavior.md` (section Authentification) avant
  d'écrire du code.
- **Dépendance dure sur WP01** (schéma `Candidature.utilisateurId` doit
  exister) **et WP02** (notion de compte/session doit exister, même si ce WP
  ne construit pas lui-même l'authentification — il consomme l'en-tête
  `X-Utilisateur-Id` déjà posé par la passerelle en amont).
- **Périmètre exact des fonctions à modifier** dans
  `src/lib/candidature-service.ts` : `creerCandidature`,
  `mettreAJourCandidature`, `changerStatut`, `archiverCandidature`,
  `desarchiverCandidature`, `listerCandidatures`, `obtenirCandidatureDetail`.
  (`estStatutValide`, `parseCandidatureId`, `serializeCandidature`,
  `serializeCandidatureDetail` sont des fonctions pures/de sérialisation
  sans accès base — **ne les modifiez pas**, elles n'ont pas besoin de
  `utilisateurId`.)
- **Périmètre exact des fonctions à modifier** dans
  `src/lib/dashboard-service.ts` : `compterCandidaturesActives`,
  `calculerTauxReponse`, `compterEntretiensCetteSemaine`,
  `listerCandidaturesARelancer`, `listerEntretiensDuJour`,
  `obtenirVueAujourdhui`, `obtenirTableauDeBord`. (`estPeriodeValide` est
  pure, **ne la modifiez pas**.)
- **Routes API à mettre à jour** : `src/app/api/candidatures/route.ts`,
  `src/app/api/candidatures/[id]/route.ts`,
  `src/app/api/candidatures/[id]/archive/route.ts`,
  `src/app/api/candidatures/[id]/statut/route.ts`,
  `src/app/api/entretiens/route.ts`, `src/app/api/entretiens/[id]/route.ts`,
  `src/app/api/tableau-de-bord/route.ts`.
- **N'inventez pas** de nouveau mécanisme d'extraction de l'utilisateur —
  lisez l'en-tête HTTP `X-Utilisateur-Id` exactement comme
  `contracts/gateway-behavior.md` le décrit. Ce WP ne construit pas la
  passerelle elle-même (WP05) ; il consomme son contrat déjà écrit.
- Ce WP ne touche à aucune règle métier (transitions de statut, calcul du
  taux de réponse, etc.) — uniquement l'ajout du filtre par utilisateur
  autour de ce qui existe déjà (C-002 de spec.md, hérité de missions
  précédentes).

## Subtasks & Detailed Guidance

### Subtask T015 – Scoper `candidature-service.ts`

- **Purpose**: Aucune fonction de ce module ne doit pouvoir lire ou écrire
  une candidature n'appartenant pas à l'utilisateur appelant.
- **Steps**:
  1. Pour chacune des 7 fonctions listées en Context & Constraints, ajouter
     `utilisateurId: string` comme premier paramètre.
  2. `creerCandidature` : inclure `utilisateurId` dans les données créées
     (`data: { ..., utilisateurId }`).
  3. `mettreAJourCandidature`, `changerStatut`, `archiverCandidature`,
     `desarchiverCandidature`, `obtenirCandidatureDetail` : la clause
     `where` doit devenir `{ id, utilisateurId }` (composite), jamais `{ id }`
     seul — une candidature d'un autre utilisateur avec le même `id` ne doit
     jamais matcher (Prisma retournera "non trouvé" naturellement dans ce
     cas, à traiter comme le 404 déjà existant, pas une erreur nouvelle).
  4. `listerCandidatures` : ajouter `utilisateurId` à la clause `where`
     existante (celle qui gère déjà le filtre `archivee`, mission
     archivage-candidatures-01KYM5C6) — combiné en ET avec les filtres
     existants, pas en remplacement.
- **Files**: `src/lib/candidature-service.ts`
- **Parallel?**: No — base pour T017.
- **Notes**: Consultez `git log`/le code actuel de chaque fonction avant de
  la modifier — certaines ont déjà des clauses `where` composites (ex.
  filtre `archivee`) qu'il ne faut pas casser en ajoutant `utilisateurId`.

### Subtask T016 – Scoper `dashboard-service.ts`

- **Purpose**: Aucun compteur du tableau de bord ne doit refléter les
  données d'un autre utilisateur.
- **Steps**:
  1. Pour chacune des 7 fonctions listées en Context & Constraints, ajouter
     `utilisateurId: string` comme premier paramètre et l'inclure dans
     chaque requête Prisma sous-jacente.
  2. `obtenirTableauDeBord` et `obtenirVueAujourdhui` agrègent déjà
     plusieurs des fonctions ci-dessus — assurez-vous de propager
     `utilisateurId` à chaque appel interne, pas seulement à leur propre
     signature externe.
- **Files**: `src/lib/dashboard-service.ts`
- **Parallel?**: No — base pour T017, mais peut être fait en parallèle de
  T015 (fichiers distincts, aucune fonction de l'un n'appelle l'autre
  directement à ma connaissance — vérifiez néanmoins avant de paralléliser
  réellement).

### Subtask T017 – Mettre à jour les routes API

- **Purpose**: Chaque route lit l'utilisateur authentifié et le transmet
  aux fonctions de service désormais scopées.
- **Steps**:
  1. Dans chacune des 7 routes listées en Context & Constraints, lire
     l'en-tête `request.headers.get("X-Utilisateur-Id")`.
  2. Si absent → répondre `401` (ne devrait normalement jamais arriver si la
     passerelle de WP05 fonctionne correctement en amont, mais chaque route
     doit rester défensive — ne faites jamais confiance implicitement à
     l'infrastructure réseau seule).
  3. Transmettre cette valeur comme premier argument à chaque appel de
     fonction de service désormais scopée (T015/T016).
- **Files**: `src/app/api/candidatures/route.ts`,
  `src/app/api/candidatures/[id]/route.ts`,
  `src/app/api/candidatures/[id]/archive/route.ts`,
  `src/app/api/candidatures/[id]/statut/route.ts`,
  `src/app/api/entretiens/route.ts`, `src/app/api/entretiens/[id]/route.ts`,
  `src/app/api/tableau-de-bord/route.ts`
- **Parallel?**: No — dépend de T015 et T016 (les nouvelles signatures
  doivent exister avant d'être appelées).
- **Notes**: N'ajoutez pas de logique de validation de session ici (ex. ne
  cherchez pas la session vous-même) — c'est la responsabilité de la
  passerelle (WP05), pas de ces routes ; elles font confiance à l'en-tête
  déjà vérifié en amont, tout en restant défensives sur son absence pure et
  simple (étape 2 ci-dessus).

### Subtask T018 – Audit du contrat de scoping

- **Purpose**: Vérifier, fonction par fonction, qu'aucune n'a été oubliée
  ou mal scopée — c'est la garde-fou humain avant les tests automatisés.
- **Steps**:
  1. Relire chacune des 14 fonctions modifiées (7 + 7) contre les 3 règles
     du "Contrat interne : scoping utilisateur" de `data-model.md`.
  2. Grep explicitement dans les deux fichiers de service pour toute clause
     `where: { id` (sans `utilisateurId` à proximité immédiate) qui aurait
     été oubliée.
  3. Consigner le résultat de cet audit dans l'Activity Log de ce fichier
     (liste des fonctions vérifiées, confirmation qu'aucune n'a été
     oubliée).
- **Files**: aucun fichier de code — audit documenté
- **Parallel?**: No — dépend de T015, T016, T017 tous terminés.
- **Notes**: Ne sautez pas cette étape même si T019 (tests) passe — un test
  peut manquer un cas que l'audit visuel attrape, et inversement ; les deux
  sont complémentaires, pas redondants.

### Subtask T019 [P] – Tests unitaires d'isolation multi-tenant

- **Purpose**: Prouver SC-001 par du code exécutable, pas seulement par
  lecture.
- **Steps**:
  1. Créer deux utilisateurs de test, chacun avec ses propres candidatures
     (via les fonctions de `candidature-service.ts` désormais scopées).
  2. Pour chaque fonction modifiée en T015/T016, écrire au moins un test
     qui appelle la fonction avec l'`utilisateurId` de l'utilisateur A sur
     une ressource appartenant à l'utilisateur B, et vérifie que le résultat
     est vide/404/non trouvé — jamais les données de B.
  3. Vérifier explicitement `listerCandidatures(utilisateurA, ...)` ne
     retourne jamais une candidature de l'utilisateur B, même quand B a des
     candidatures avec des statuts/dates qui matcheraient les mêmes filtres.
- **Files**: `tests/unit/isolation-multitenant.test.ts`
- **Parallel?**: Yes — peut être écrit au fur et à mesure que T015/T016
  avancent, mais ne peut passer complètement qu'une fois les deux terminés.
- **Notes**: Ce fichier de test est la matérialisation exécutable de SC-001
  — soyez exhaustif, ne testez pas qu'une seule fonction en pensant que les
  autres suivent le même pattern : un oubli isolé sur une seule fonction est
  déjà une fuite de données réelle en production.

## Test Strategy

- `npx vitest run` doit inclure et faire passer
  `tests/unit/isolation-multitenant.test.ts` (T019), en plus de toute la
  suite existante (les tests de missions précédentes touchant
  `candidature-service.ts`/`dashboard-service.ts` devront être adaptés pour
  passer désormais un `utilisateurId` — attendu, pas un signal d'échec de ce
  WP en soi, mais vérifiez que leur intention d'origine reste couverte après
  adaptation).
- `npx tsc --noEmit` et `npm run build` doivent rester propres.
- Vérification manuelle : Scénario 2 de `quickstart.md` (deux comptes,
  isolation complète sur liste, détail, tableau de bord).

## Risks & Mitigations

- **Risk**: Un oubli sur une seule fonction (ex. `obtenirCandidatureDetail`
  toujours filtré par `id` seul) crée une fuite de données réelle entre
  comptes.
  **Mitigation**: T018 (audit humain explicite) en plus de T019 (tests) —
  double vérification délibérée vu la criticité de sécurité de ce WP.
- **Risk**: Casser des tests existants d'autres missions qui appelaient ces
  fonctions sans `utilisateurId` (signature désormais incompatible).
  **Mitigation**: Adapter ces tests existants pour passer un
  `utilisateurId` de test — ne les supprimez jamais silencieusement pour
  faire passer la suite, adaptez-les pour qu'ils continuent de vérifier ce
  qu'ils vérifiaient avant, avec le nouveau paramètre.
- **Risk**: Oublier de propager `utilisateurId` dans un appel interne (une
  fonction de `dashboard-service.ts` qui en appelle une autre) plutôt que
  seulement dans la signature externe.
  **Mitigation**: T016 le signale explicitement pour
  `obtenirTableauDeBord`/`obtenirVueAujourdhui` ; généralisez cette
  vigilance à tout appel interne fonction→fonction rencontré.

## Review Guidance

- **Vérification prioritaire** (SC-001) : pour chacune des 14 fonctions
  modifiées, confirmer que `utilisateurId` figure bien dans chaque clause
  `where` Prisma qui touche `Candidature` directement ou via
  `candidature: { utilisateurId }`.
- Confirmer qu'aucune route ne fait confiance à un `id` de ressource sans
  vérifier son appartenance à `utilisateurId` dans la même requête (pas de
  lecture puis comparaison en mémoire séparée).
- Confirmer que l'audit de T018 a réellement été fait et consigné (pas
  juste "fait" sans détail dans l'Activity Log).
- Confirmer qu'aucune règle métier existante (transitions de statut, calcul
  du taux de réponse, logique d'archivage) n'a été modifiée au-delà de
  l'ajout du scoping.
- Confirmer que les tests d'isolation (T019) couvrent bien les 14 fonctions,
  pas un sous-ensemble.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-08-05T13:45:00Z – system – Prompt created.
- 2026-08-05T15:11:43Z – claude:sonnet:node-norris:implementer – shell_pid=59308 – Assigned agent via action command
- 2026-08-05T15:48:41Z – claude:sonnet:node-norris:implementer – shell_pid=59308 – T018 audit (manual, function-by-function against data-model.md's 3-rule contract): grep -n "where:" across candidature-service.ts/dashboard-service.ts/entretien-service.ts confirms every where clause includes utilisateurId (directly, or via candidature: { utilisateurId }); grep -n "where: { id" finds 14 matches, all paired with utilisateurId, zero bare {id} clauses. Rule 1 (utilisateurId first param): confirmed on all 14 T015/T016 functions plus 5 entretien-service.ts functions scoped as part of this WP. Rule 2 (utilisateurId in every touching where, including internal calls): confirmed per-function, including obtenirTableauDeBord/obtenirVueAujourdhui's internal Promise.all forwarding, the exact risk this WP's Risks section calls out. Rule 3 (no id accepted without same-query ownership check): confirmed - every id-accepting function uses findUnique/findFirst/update/delete with composite where, never fetch-then-compare-in-memory. Route layer: all 10 exported handlers across the 7 owned routes read X-Utilisateur-Id and return 401 before calling any service function. No business-rule changes verified (status transitions, response-rate math, archive independence, entretien side-effect all unchanged). Scope note: also scoped src/lib/entretien-service.ts (creerEntretien, listerEntretiensAVenir, listerEntretiensPourCandidature, modifierEntretien, supprimerEntretien) - not in WP04's literal owned_files/T015-T016 list, but the entretiens API routes this WP owns call directly into it, and FR-003/FR-004 require entretiens isolation too; no other WP in this mission owns this file. Conclusion: no function found scoped incorrectly or forgotten across all 19 functions touched. T019: tests/unit/isolation-multitenant.test.ts covers all 14 T015/T016 functions plus the 5 entretien-service.ts functions with two independent test accounts, including same-filter adversarial cases. Existing tests adapted for the new required parameter plus separately for a pre-existing WP01 SQLite-vs-Postgres-schema breakage (confirmed pre-existing via a vitest run before any WP04 edits). Final: npx vitest run 13/13 files, 129/129 tests pass; npx tsc --noEmit clean; npm run build succeeds.
- 2026-08-05T15:49:09Z – claude:sonnet:node-norris:implementer – shell_pid=59308 – Ready for review: 14 functions in candidature-service.ts/dashboard-service.ts scoped by utilisateurId (T015/T016), 7 API routes updated to read X-Utilisateur-Id and return 401 if absent (T017), manual audit documented in Activity Log (T018), isolation-multitenant.test.ts proves SC-001 across all 14 functions plus an entretien-service.ts scope extension (T019, flagged for reviewer attention - see history). npx vitest run: 13/13 files, 129/129 tests pass. npx tsc --noEmit clean. npm run build succeeds.
- 2026-08-06T09:18:56Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=2413 – Started review via action command
- 2026-08-06T09:25:45Z – user – shell_pid=2413 – Review passed: all 14 T015/T016 functions + justified entretien-service.ts extension (5 fns) correctly scope every Prisma where by utilisateurId (verified via grep: zero bare where:{id}), all 7 routes read X-Utilisateur-Id with 401-if-absent, T018 audit genuinely documented, business logic byte-identical (diff-verified), isolation-multitenant.test.ts exercises real production paths with adversarial same-filter cases across 19 functions, re-ran tests independently (13/13 files, 129/129 pass), tsc clean, build succeeds; entretien-service.ts scope expansion confirmed justified/necessary/unclaimed-by-other-WPs/narrowly-scoped.
