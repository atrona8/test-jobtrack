---
work_package_id: WP03
title: Interface d'inscription et de connexion
dependencies:
- WP02
requirement_refs:
- FR-001
- FR-002
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T011
- T012
- T013
- T014
phase: Phase 1 - Fondation
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
agent_profile: frontend-freddy
authoritative_surface: src/app/inscription/
create_intent:
- src/app/inscription/page.tsx
- src/app/inscription/inscription.module.css
- src/app/connexion/page.tsx
- src/app/connexion/connexion.module.css
- src/app/_components/NavBar.tsx
owned_files:
- src/app/inscription/page.tsx
- src/app/inscription/inscription.module.css
- src/app/connexion/page.tsx
- src/app/connexion/connexion.module.css
- src/app/_components/NavBar.tsx
execution_mode: code_change
role: implementer
tags: []
shell_pid: "61595"
history:
- at: '2026-08-05T13:45:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
---

# Work Package Prompt: WP03 – Interface d'inscription et de connexion

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load frontend-freddy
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

Donner à l'utilisateur des pages réelles pour s'inscrire, se connecter, et se
déconnecter, au-dessus des 3 routes API construites par WP02.

Success signifie :
- Un visiteur peut s'inscrire (`/inscription`), atterrit connecté avec une
  liste de candidatures vide (User Story 1, Acceptance Scenario 1 de
  `spec.md`).
- Un utilisateur avec un compte existant peut se connecter (`/connexion`)
  et retrouver ses données (Acceptance Scenario 2).
- Un mauvais mot de passe affiche une erreur générique, sans préciser
  identifiant vs mot de passe (Acceptance Scenario 3).
- La navigation existante (`NavBar`) reflète l'état connecté/déconnecté et
  propose une action de déconnexion visible.
- Les deux pages restent utilisables et lisibles à 375px et 1440px,
  cohérentes avec les conventions visuelles déjà établies dans ce projet
  (voir `src/app/candidatures/nouvelle/page.tsx` pour le style de formulaire
  déjà utilisé).

## Context & Constraints

- Lire `spec.md` (User Story 1, Acceptance Scenarios) et
  `contracts/auth-api.yaml` (formes exactes des requêtes/réponses des 3
  routes) avant d'écrire du code.
- **Dépendance dure sur WP02** : les routes `POST /api/auth/register`,
  `POST /api/auth/login`, `POST /api/auth/logout` doivent déjà exister et
  fonctionner. Si absentes, arrêtez-vous et confirmez que WP02 a bien
  atterri sur la lane/branche sur laquelle vous travaillez.
- Suivez les conventions déjà en place dans ce projet pour les pages de
  formulaire (`"use client"`, `useState` pour les champs contrôlés, gestion
  d'erreur via un état local affiché dans un bandeau — regardez
  `src/app/candidatures/nouvelle/page.tsx` comme référence directe de style).
- CSS Modules, pas de nouvelle approche de style ni de librairie de
  formulaire tierce.
- Ce WP ne touche à aucune logique serveur (`src/lib/auth.ts`, routes API) —
  c'est WP02, déjà fait. Vous ne faites qu'appeler ces routes depuis le
  client.
- La `NavBar` existante (`src/app/_components/NavBar.tsx`) est un fichier
  partagé, déjà utilisé par toutes les pages de ce projet — modifiez-la avec
  précaution, en ajoutant l'état connecté/déconnecté sans casser la
  navigation existante (Tableau de bord, Mes candidatures, Entretiens à
  venir, Documentation doivent continuer à fonctionner à l'identique).

## Subtasks & Detailed Guidance

### Subtask T011 – Page d'inscription

- **Purpose**: Formulaire d'inscription appelant `POST /api/auth/register`.
- **Steps**:
  1. Créer `src/app/inscription/page.tsx` (`"use client"`), formulaire avec
     deux champs contrôlés (`identifiant`, `motDePasse`, ce dernier en
     `type="password"`).
  2. À la soumission : `fetch("/api/auth/register", { method: "POST", ... })`
     ; en cas de succès (`201`), rediriger vers `/candidatures` (ou `/`, la
     page d'accueil du tableau de bord — cohérent avec le comportement de
     connexion existant du reste de l'app).
  3. En cas de `409` : afficher "Cet identifiant est déjà utilisé." dans un
     bandeau d'erreur (même pattern visuel que `styles.errorBanner` déjà
     utilisé ailleurs dans ce projet).
  4. En cas de `400` : afficher un message de validation générique (champs
     requis).
  5. Ajouter un lien vers `/connexion` ("Déjà un compte ? Se connecter").
- **Files**: `src/app/inscription/page.tsx`
- **Parallel?**: No — première pièce du parcours, mais peut être développée
  indépendamment de T012 (fichiers distincts).
- **Notes**: Ne stockez jamais `motDePasse` dans un état persistant au-delà
  du formulaire (pas de `localStorage`/`sessionStorage`) — le cookie de
  session posé par la route API suffit, géré par le navigateur.

### Subtask T012 – Page de connexion

- **Purpose**: Formulaire de connexion appelant `POST /api/auth/login`.
- **Steps**:
  1. Créer `src/app/connexion/page.tsx` (`"use client"`), même structure de
     formulaire que T011.
  2. À la soumission : `fetch("/api/auth/login", ...)` ; succès (`200`) →
     redirection vers `/candidatures` (ou `/`).
  3. En cas de `401` : afficher "Identifiant ou mot de passe incorrect."
     (message générique — jamais différencié, voir WP02).
  4. Ajouter un lien vers `/inscription` ("Pas encore de compte ? S'inscrire").
- **Files**: `src/app/connexion/page.tsx`
- **Parallel?**: Yes — indépendant de T011 (fichiers distincts), peut être
  fait en parallèle.
- **Notes**: Réutilisez le même composant de formulaire si vous en extrayez
  un (T011/T012 sont quasi identiques structurellement) — mais ne
  sur-engineerez pas une abstraction si la duplication reste petite et
  claire ; jugez au moment de l'implémentation.

### Subtask T013 – Déconnexion et état connecté dans la NavBar

- **Purpose**: Rendre l'état de connexion visible et permettre de se
  déconnecter depuis n'importe quelle page.
- **Steps**:
  1. Dans `src/app/_components/NavBar.tsx`, ajouter un élément (bouton ou
     lien) "Se déconnecter" qui appelle `POST /api/auth/logout` puis
     redirige vers `/connexion`.
  2. L'état connecté (qui afficher : identifiant courant, ou simplement le
     bouton de déconnexion) peut être déterminé côté client au chargement
     (ex. un petit appel à une route qui retourne l'utilisateur courant si
     authentifié, ou en s'appuyant sur la présence du cookie — choisissez
     l'approche la plus simple cohérente avec ce que WP02 expose ; si aucune
     route "qui suis-je" n'existe, un simple bouton "Se déconnecter" toujours
     visible est suffisant pour cette mission, pas besoin de complexifier).
  3. Ne cassez aucun des liens existants (`LIENS` array) — ajoutez, ne
     remplacez pas.
- **Files**: `src/app/_components/NavBar.tsx`
- **Parallel?**: No — dépend d'avoir T011/T012 en tête pour la cohérence du
  parcours (redirection après déconnexion vers `/connexion`), mais peut être
  écrit après ou en parallèle selon votre séquencement préféré.
- **Notes**: `NavBar` est rendue sur `/inscription` et `/connexion`
  elles-mêmes (pas de layout séparé pour ces pages dans ce projet) — assurez-
  vous que le bouton "Se déconnecter" ne pose pas de problème quand
  l'utilisateur n'est pas encore connecté (no-op silencieux, cohérent avec
  T009 de WP02).

### Subtask T014 [P] – Styles CSS

- **Purpose**: Rendre les deux pages visuellement cohérentes avec le reste
  du projet.
- **Steps**:
  1. Créer `src/app/inscription/inscription.module.css` et
     `src/app/connexion/connexion.module.css`, en réutilisant les
     conventions déjà établies (voir `src/app/candidatures/candidatures.module.css`
     pour les classes `.input`, `.label`, `.button`, `.errorBanner` — copiez
     le pattern plutôt que d'inventer un nouveau système visuel).
  2. Vérifier la lisibilité et l'absence de débordement horizontal à 375px
     et à 1440px.
- **Files**: `src/app/inscription/inscription.module.css`, `src/app/connexion/connexion.module.css`
- **Parallel?**: Yes — peut être écrit en parallèle de T011/T012, câblé une
  fois leur structure DOM connue.

## Test Strategy

- Pas de test automatisé Vitest prescrit pour ce WP (pages UI, pas de
  logique métier pure isolable — cohérent avec la stratégie de test des
  autres missions UI de ce projet, ex. `recherche-filtre-candidatures-01KYQ1HX`
  WP02).
- Vérification manuelle : Scénario 1 de `quickstart.md` (inscription,
  déconnexion, reconnexion, mauvais mot de passe), à 375px et 1440px.
- `npx tsc --noEmit` et `npm run build` doivent rester propres.

## Risks & Mitigations

- **Risk**: Casser la `NavBar` existante en la modifiant (fichier partagé
  par toutes les pages du projet).
  **Mitigation**: Ajouter, ne pas remplacer le tableau `LIENS` existant ;
  vérifier manuellement que `/`, `/candidatures`, `/entretiens`,
  `/documentation` restent accessibles et correctement mis en avant après
  le changement.
- **Risk**: Afficher un message d'erreur différent selon que l'identifiant
  ou le mot de passe est en cause, côté UI, même si l'API renvoie un message
  unique — réintroduirait la fuite d'information que WP02 a explicitement
  évitée côté serveur.
  **Mitigation**: Afficher tel quel le message reçu de l'API, ne pas
  l'interpréter ou le reformuler différemment selon un code d'erreur
  supposé.

## Review Guidance

- Confirmer que les pages appellent bien les routes de WP02 (pas de
  logique d'authentification réimplémentée côté client).
- Confirmer que le message d'erreur de connexion reste générique, identique
  à ce que WP02 renvoie.
- Confirmer que la `NavBar` reste fonctionnelle sur toutes les pages
  existantes après modification.
- Confirmer la lisibilité à 375px et 1440px (NFR-001 de la mission
  s'applique par cohérence, même si formellement défini pour la passerelle).
- Confirmer qu'aucun fichier hors `owned_files` n'a été modifié.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-08-05T13:45:00Z – system – Prompt created.
- 2026-08-05T15:11:02Z – claude:sonnet:frontend-freddy:implementer – shell_pid=59013 – Assigned agent via action command
- 2026-08-05T15:19:42Z – claude:sonnet:frontend-freddy:implementer – shell_pid=59013 – Ready for review: /inscription and /connexion pages built (T011/T012), calling POST /api/auth/register and /login respectively, redirecting to /candidatures on success and surfacing the exact API error message on 409/401/400. NavBar (T013) gets an additive 'Se déconnecter' button calling POST /api/auth/logout then redirecting to /connexion (no-op-safe, idempotent). CSS modules (T014) mirror candidatures.module.css conventions, mobile-first, no fixed widths. Verified: npx tsc --noEmit and npm run build clean for all 4 touched/created files (a pre-existing unrelated TS error in src/lib/candidature-service.ts + several test files, about a required Prisma 'utilisateur' relation, reproduces identically on the base branch before this WP's changes -- out of WP03 scope, not touched). Manually smoke-tested against a live dev server + dedicated throwaway Postgres DB: register/login/logout/duplicate-409/wrong-password-401/missing-field-400 all match contracts/auth-api.yaml exactly, login 401 message identical for unknown-identifiant vs wrong-password (no information leak).
- 2026-08-05T15:20:39Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=61595 – Started review via action command
- 2026-08-05T15:25:55Z – user – shell_pid=61595 – Review passed: verified live against dev server + throwaway Postgres DB — 401 message byte-identical for unknown-id vs wrong-password, cookie httpOnly, no localStorage/sessionStorage, NavBar additive (all 4 existing links + logout render correctly), commit touches only the 5 owned files, tsc clean on owned files.
