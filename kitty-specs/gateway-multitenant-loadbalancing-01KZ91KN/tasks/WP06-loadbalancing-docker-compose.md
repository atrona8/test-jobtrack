---
work_package_id: WP06
title: Répartition de charge, haute disponibilité et simulation docker-compose
dependencies:
- WP01
- WP03
- WP04
- WP05
requirement_refs:
- C-001
- FR-009
- FR-010
- FR-011
- FR-012
- NFR-001
- NFR-002
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T025
- T026
- T027
- T028
- T029
- T030
- T031
phase: Phase 3 - Haute disponibilité
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "38169"
history:
- at: '2026-08-05T13:45:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: gateway/load-balancer.ts
create_intent:
- gateway/load-balancer.ts
- src/app/api/health/route.ts
- Dockerfile
- docker-compose.yml
- tests/unit/gateway/load-balancer.test.ts
execution_mode: code_change
owned_files:
- gateway/load-balancer.ts
- src/app/api/health/route.ts
- Dockerfile
- docker-compose.yml
- tests/unit/gateway/load-balancer.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP06 – Répartition de charge, haute disponibilité et simulation docker-compose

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

**Ce WP livre le critère de succès principal de toute la mission (SC-002,
haute disponibilité)**. Il complète la passerelle de WP05 avec un vrai
répartiteur de charge et un contrôle de santé, puis fournit la simulation
docker-compose qui permet de tout valider de bout en bout — y compris
couper une instance et vérifier que le service continue.

Success signifie :
- `gateway/load-balancer.ts` maintient un registre d'instances saines,
  sélectionne la suivante en round-robin (FR-009), et est effectivement
  branché dans `gateway/server.ts` (remplace le TODO temporaire laissé par
  WP05).
- Un contrôle de santé périodique (toutes les 3s) détecte une instance
  indisponible après 2 échecs consécutifs et la retire de la rotation
  (FR-010), avec un filet de sécurité passif sur échec de requête réelle
  (`contracts/gateway-behavior.md`).
- Une instance qui redevient saine réintègre la rotation (FR-012).
- La perte d'une instance n'interrompt jamais le service pour un
  utilisateur, tant qu'au moins une instance reste saine (FR-011, SC-002),
  avec une bascule en moins de 10 secondes (NFR-002).
- `docker compose up --build` démarre, sur une seule commande, Postgres +
  la passerelle + N≥2 instances applicatives identiques, exécutable sur
  macOS et Linux (NFR-001).
- Les 6 scénarios pertinents de `quickstart.md` (Scénarios 1 à 6 — le 7 a
  déjà été vérifié en WP01) sont exécutés et documentés dans l'Activity Log
  de ce fichier.

## Context & Constraints

- Lire `spec.md` (User Story 4, FR-009 à FR-012, NFR-001/002, Edge Cases —
  en particulier "toutes les instances indisponibles en même temps"),
  `research.md` (Décisions 5, 6, 8), `data-model.md` (section "Registre
  d'instances"), et `contracts/gateway-behavior.md` (section "Répartition
  de charge et contrôle de santé") avant d'écrire du code.
- **Dépendance dure sur WP05** : `gateway/server.ts` doit déjà router,
  authentifier et rate-limiter — ce WP y branche la vraie sélection
  d'instance à la place du TODO temporaire. Si le TODO
  `// TODO(WP06): remplacer par load-balancer.selectionnerInstance()`
  n'existe pas dans `gateway/server.ts`, arrêtez-vous et confirmez que WP05
  a bien atterri sur la lane/branche sur laquelle vous travaillez.
- **Dépendance sur WP01** (route de santé doit vérifier une vraie connexion
  Postgres), **WP03** (les scénarios manuels de vérification utilisent les
  pages d'inscription/connexion), et **WP04** (les scénarios de bout en bout
  impliquent des données réellement isolées par compte).
- Ce WP est le seul de la mission à toucher `Dockerfile`/`docker-compose.yml`
  — aucun autre WP ne doit avoir introduit de fichier Docker avant celui-ci.
- N (nombre d'instances dans `docker-compose.yml`) : au moins 2, une valeur
  de 3 est recommandée pour rendre le Scénario 5 de `quickstart.md` (débit
  mesurable) plus parlant sans coût significatif supplémentaire.

## Subtasks & Detailed Guidance

### Subtask T025 – `gateway/load-balancer.ts`

- **Purpose**: Sélection round-robin parmi les instances saines, avec un
  registre d'état en mémoire (voir `data-model.md`, `EtatInstance`).
- **Steps**:
  1. Initialiser le registre depuis la liste d'URLs de `gateway/config.ts`
     (WP05), toutes marquées saines au démarrage.
  2. Exporter `selectionnerInstance(): string | null` — round-robin strict
     parmi les instances actuellement `saine: true` ; retourne `null` si
     aucune instance saine (le serveur, T026, traduira ça en `503`).
  3. Exporter `marquerIndisponible(url: string): void` et
     `marquerSaine(url: string): void`, utilisées par le contrôle de santé
     (T026) et le filet de sécurité passif.
- **Files**: `gateway/load-balancer.ts`
- **Parallel?**: No — base pour T026 et pour le branchement dans
  `server.ts`.

### Subtask T026 – Contrôle de santé périodique + filet de sécurité passif

- **Purpose**: Détecter les pannes d'instance et maintenir le registre à
  jour, calibré pour satisfaire NFR-002.
- **Steps**:
  1. Toutes les 3 secondes, interroger `GET /api/health` (T027) de chaque
     instance configurée (requête HTTP simple, timeout court — ex. 2s, pour
     ne pas laisser un contrôle bloqué indéfiniment sur une instance qui ne
     répond pas).
  2. 2 échecs consécutifs (timeout, erreur réseau, ou code non-2xx) →
     `marquerIndisponible`. Un succès après des échecs → `marquerSaine`
     immédiatement (pas besoin de 2 succès consécutifs pour réintégrer,
     contrairement à la sortie — FR-012 ne l'exige pas).
  3. `gateway/server.ts` appartient à WP05, pas à ce WP (`owned_files`) —
     c'est un edit hors-carte volontaire et limité : remplacez uniquement le
     TODO de WP05 par un appel à `selectionnerInstance()` (si `null`,
     répondre `503` explicitement, Edge Case de spec.md), sans toucher au
     reste du fichier, et consignez une ligne de justification dans
     l'Activity Log de ce fichier (quelle ligne exacte a changé et
     pourquoi) — cohérent avec la règle du projet sur les edits hors-carte
     ponctuels et justifiés.
  4. Ajouter le filet de sécurité passif : si le proxy vers l'instance
     sélectionnée échoue réellement (connexion refusée/timeout au moment de
     la requête, pas seulement lors du contrôle périodique), appeler
     immédiatement `marquerIndisponible` pour cette instance et retenter une
     fois sur `selectionnerInstance()` (une nouvelle instance, si
     disponible) avant d'abandonner et de répondre une erreur au client.
- **Files**: `gateway/load-balancer.ts`, `gateway/server.ts`
- **Parallel?**: No — dépend de T025 et de T027 (a besoin d'une vraie route
  de santé à interroger).
- **Notes**: L'intervalle (3s) et le seuil (2 échecs) sont calibrés dans
  `research.md` Décision 6 pour satisfaire NFR-002 (bascule <10s) — ne les
  changez pas sans revalider ce calcul explicitement dans l'Activity Log.

### Subtask T027 [P] – Route `GET /api/health`

- **Purpose**: Donner au contrôle de santé un signal fiable de l'état
  d'une instance applicative.
- **Steps**:
  1. Créer `src/app/api/health/route.ts` — route publique (ajoutée à la
     liste des routes publiques de `gateway/config.ts` si pas déjà
     présente, cf. WP05 T020).
  2. Vérifier une connexion Postgres fonctionnelle (ex. une requête triviale
     type `SELECT 1` via Prisma, ou `prisma.$queryRaw`), sans dépendre
     d'aucun autre état applicatif lourd.
  3. Répondre `200` si la vérification réussit, `503` sinon (ne jamais
     lever une exception non gérée — un timeout de connexion Postgres doit
     produire un `503` propre, pas un crash de la route).
- **Files**: `src/app/api/health/route.ts`
- **Parallel?**: Yes — indépendant du reste, peut être fait en tout premier.

### Subtask T028 [P] – `Dockerfile`

- **Purpose**: Une seule image, utilisée pour toutes les N instances
  identiques.
- **Steps**:
  1. Image multi-étapes standard pour une application Next.js (build puis
     runtime), basée sur une image Node officielle compatible avec la
     version déjà utilisée par ce projet.
  2. Exécute les migrations Prisma au démarrage du conteneur (ou via un
     script d'entrée dédié) avant de lancer `next start`, pour que chaque
     instance parte d'un schéma à jour sans étape manuelle.
  3. Expose le port applicatif interne (celui que la passerelle utilisera
     pour la joindre) — **pas** de port publié directement vers l'hôte pour
     ce service dans `docker-compose.yml` (T029) : seule la passerelle doit
     être exposée (`contracts/gateway-behavior.md`, "Routage", point 1).
- **Files**: `Dockerfile`
- **Parallel?**: Yes — indépendant du reste.

### Subtask T029 – `docker-compose.yml`

- **Purpose**: Orchestration locale en une commande (NFR-001).
- **Steps**:
  1. Service `postgres` (image Postgres officielle, volume nommé pour la
     persistance entre redémarrages, variables d'environnement pour
     utilisateur/mot de passe/base de développement).
  2. N (≥2, 3 recommandé) services applicatifs identiques (même `build:`
     pointant vers le `Dockerfile` de T028), chacun avec `DATABASE_URL`
     pointant vers le service `postgres`, **aucun port publié vers l'hôte**.
  3. Service `gateway`, construit depuis le processus de WP05/WP06 (ajoutez
     un `Dockerfile` dédié minimal pour `gateway/` si nécessaire, ou
     réutilisez une étape du `Dockerfile` principal — au choix de
     l'implémenteur, tant que le résultat final fonctionne), avec
     `APP_INSTANCE_URLS` listant les N services applicatifs par leur nom de
     service Docker (résolution DNS interne du réseau compose), et **seul
     ce service publie un port vers l'hôte**.
  4. Tous les services sur le réseau par défaut du projet compose (pas de
     configuration réseau custom nécessaire pour une résolution par nom de
     service).
- **Files**: `docker-compose.yml`
- **Parallel?**: No — dépend de T028 (référence le `Dockerfile`).
- **Notes**: Documentez dans un commentaire en tête de fichier la commande
  exacte pour tout démarrer (`docker compose up --build`) et pour simuler
  une panne (`docker compose stop <nom-du-service>`), pour que quiconque
  reprenne `quickstart.md` sans deviner les noms de service exacts choisis.

### Subtask T030 [P] – Tests unitaires `load-balancer.ts`

- **Purpose**: Couvrir la logique pure de sélection/marquage.
- **Steps**:
  1. Round-robin : avec 3 instances saines, 3 appels successifs à
     `selectionnerInstance()` retournent les 3 URLs dans un ordre cyclique
     cohérent (pas nécessairement le même ordre que la config, mais
     strictement cyclique et couvrant toutes les instances saines avant de
     répéter).
  2. Une instance marquée indisponible n'est plus jamais retournée par
     `selectionnerInstance()` tant qu'elle n'est pas remarquée saine.
  3. Toutes les instances indisponibles → `selectionnerInstance()` retourne
     `null`.
  4. Une instance remarquée saine réintègre la rotation.
- **Files**: `tests/unit/gateway/load-balancer.test.ts`
- **Parallel?**: Yes — peut être écrit en parallèle de T025/T026.

### Subtask T031 – Vérification manuelle complète

- **Purpose**: Valider de bout en bout tout ce que cette mission promet,
  avant de la considérer terminée.
- **Steps**:
  1. Exécuter les Scénarios 1 à 6 de `quickstart.md` dans l'ordre (le
     Scénario 7, migration, a déjà été vérifié en WP01 sur des données
     réelles séparées).
  2. Pour le Scénario 4 (haute disponibilité), noter précisément le délai
     observé entre l'arrêt de l'instance et la dernière requête
     éventuellement en échec — doit rester sous 10s (NFR-002).
  3. Consigner le résultat de chaque scénario (réussi/échoué, observations)
     dans l'Activity Log de ce fichier.
- **Files**: aucun fichier de code — vérification manuelle uniquement
- **Parallel?**: No — dépend de tout le reste de ce WP, et transitivement
  de WP01/WP03/WP04/WP05.

## Test Strategy

- `npx vitest run` doit inclure et faire passer
  `tests/unit/gateway/load-balancer.test.ts` (T030), en plus de toute la
  suite existante (WP01-WP05).
- `npx tsc --noEmit` et `npm run build` doivent rester propres.
- Vérification manuelle exhaustive : T031 (Scénarios 1-6 de
  `quickstart.md`), c'est la validation finale de toute la mission — ne la
  bâclez pas.

## Risks & Mitigations

- **Risk**: Le TODO de WP05 n'est pas retiré, la passerelle continue de
  toujours router vers la même instance malgré `load-balancer.ts`
  fonctionnel.
  **Mitigation**: Vérifiez explicitement, avant de clore ce WP, que
  `gateway/server.ts` appelle bien `selectionnerInstance()` et non plus
  l'ancienne logique triviale de WP05.
- **Risk**: Un port applicatif exposé par erreur directement vers l'hôte
  dans `docker-compose.yml` permettrait de contourner la passerelle
  (violerait FR-005/FR-006 en pratique, même si le code de la passerelle
  est correct).
  **Mitigation**: Vérifiez explicitement qu'aucun service applicatif
  (`app-*`) ne publie de port vers l'hôte — seul `gateway` le fait.
- **Risk**: Un intervalle de contrôle de santé mal calibré viole NFR-002 en
  silence (jamais détecté sans mesure explicite).
  **Mitigation**: T031 chronomètre explicitement le Scénario 4 et consigne
  le résultat mesuré, pas une estimation.

## Review Guidance

- Confirmer que `gateway/server.ts` utilise bien `load-balancer.ts` (TODO
  de WP05 disparu).
- Confirmer qu'aucun service applicatif ne publie de port vers l'hôte dans
  `docker-compose.yml` — seule la passerelle.
- Confirmer que `GET /api/health` vérifie réellement une connexion Postgres
  fonctionnelle, pas juste un `200` statique.
- Confirmer que T031 a été réellement exécuté (pas simulé/supposé) et que
  le délai de bascule mesuré au Scénario 4 est bien documenté avec un
  chiffre concret, sous 10s.
- Confirmer qu'aucun fichier hors `owned_files` n'a été modifié.

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-08-05T13:45:00Z – system – Prompt created.
- 2026-08-06T09:27:24Z – claude:sonnet:node-norris:implementer – shell_pid=3834 – Assigned agent via action command
- 2026-08-06T10:57:03Z – claude:sonnet:node-norris:implementer – shell_pid=3834 – T025-T030 implémentés : gateway/load-balancer.ts (round-robin sur registre saine/dernierControleLe/echecsConsecutifs, seuil 2 échecs consécutifs / intervalle 3s calibré NFR-002, demarrerControleDeSante non auto-démarré pour ne jamais faire de vrai réseau pendant les tests unitaires), src/app/api/health/route.ts (vraie vérification Postgres via prisma.$queryRaw`SELECT 1`, 503 propre en cas d'échec), Dockerfile (image unique multi-stage, tsx installé dans l'image uniquement pour exécuter gateway/server.ts en TS sans toucher package.json du dépôt) + docker-entrypoint.sh + docker-compose.yml (postgres + gateway + 3 instances app-1/2/3 identiques via ancre YAML, seule la passerelle publie le port 8080, stack Postgres propre indépendante de jobtrack-dev-postgres:5434). Edits hors-carte narrows et documentés dans gateway/server.ts (WP05) : suppression de l'ancien selectionnerInstance() trivial + TODO, import de load-balancer.ts, gestion du null->503 explicite dans traiterRequete, ajout du filet de sécurité passif dans proxyRequete (retry unique sur req.readableEnded uniquement, jamais sur un corps en cours de streaming, pour respecter la garantie no-buffering NFR-004), et démarrage de demarrerControleDeSante() dans le bloc estPointEntree. Egalement gateway/config.ts : ajout de /api/health à ROUTES_PUBLIQUES (instruction explicite T027). tests/unit/gateway/load-balancer.test.ts : 5 tests (round-robin cyclique strict, exclusion d'une instance indisponible, null si toutes indisponibles, réintégration après marquerSaine, no-op sur URL inconnue) — tous verts. npx vitest run : 146/146 tests passants (16 fichiers, incl. les 5 nouveaux). npx tsc --noEmit : propre. npm run build : propre (/api/health apparaît bien comme route dynamique).
- 2026-08-06T10:57:35Z – claude:sonnet:node-norris:implementer – shell_pid=3834 – T031 — Vérification manuelle complète (docker compose up --build réel, 3 instances app-1/2/3 + gateway + postgres, tous healthy). Scénario 1 (inscription/connexion) : PASS — register 201 + cookie posé, GET /api/candidatures 200 [] , logout 204 puis 401 après, re-login 200 restaure l'accès, mauvais mot de passe -> 401 'Identifiant ou mot de passe incorrect.' (message générique identique aux deux cas). Scénario 2 (isolation) : PASS — compte A 2 candidatures / compte B 1 candidature, chaque liste ne contient que les siennes, accès direct de A à une candidature de B (id connu) -> 404 (aucune fuite). Scénario 3 (routage multi-instances) : PASS — rafale de 30 requêtes authentifiées : delta RX réseau strictement identique sur app-1/app-2/app-3 (12411 octets chacune, confirmé via /proc/net/dev avant/après, Next.js prod ne logue pas les accès donc mesure réseau utilisée à la place des logs) = répartition round-robin exactement égale ; requête protégée sans cookie -> 401 immédiat avec delta RX quasi nul sur les 3 instances (bloquée par la passerelle avant tout forward). Scénario 4 (HA, LE PLUS IMPORTANT, NFR-002<10s) : PASS avec marge très large — trafic continu toutes les 0.2s (150 requêtes) pendant tout le cycle arrêt/redémarrage de app-2 (docker compose stop/start) : 150/150 requêtes à 200, ZÉRO échec client-visible ; seule anomalie = un unique écart de 1.237s entre deux requêtes consécutives (vs ~0.2-0.26s normal) au moment exact de l'arrêt, correspondant au filet de sécurité passif (retry transparent immédiat sur une autre instance) ; bascule donc effectivement transparente pour l'utilisateur, temps mesuré d'indisponibilité visible = 0s (grâce au filet passif, largement sous les 10s NFR-002). app-2 relancé : RX bytes recommencent à croître dans les secondes suivant le healthcheck docker 'healthy' (FR-012 confirmé). Edge case toutes instances coupées : 503 explicite 'Aucune instance applicative disponible.' à la fois sur route protégée ET route publique (vérifié via curl -v, pas de blocage silencieux). Scénario 5 (débit N instances, SC-003) : PASS avec réserve méthodologique documentée — à concurrence 30 (au-delà de la capacité d'une instance), 1 seule instance : 100 succès en 1.81s avec 19/119 tentatives en échec (16%, saturation visible) ; 3 instances : 100 succès en 1.63s avec 0/100 échec (0%) — démonstration claire que 3 instances absorbent la même charge sans dégradation alors qu'1 seule sature ; l'écart brut en req/s est modéré dans cet environnement local (subprocess curl + Colima = goulot côté client plus limitant que côté serveur), donc la métrique la plus probante retenue est le taux d'échec sous charge (16% vs 0%), pas le débit brut. Scénario 6 (rate limiting, SC-005) : PASS — 120 premières requêtes 200, 121e et suivantes 429 pile au seuil documenté (120/min), réponses 429 mesurées à 5-8ms (bien sous 1s), delta RX quasi nul sur les instances pendant la rafale bloquée (confirmé : aucune requête excédentaire transmise), après ~63s d'attente (fenêtre 60s dépassée) nouvelle requête -> 200 à nouveau. Scénario 7 : déjà vérifié en WP01 (non ré-exécuté, conforme aux instructions). Stack redescendue via docker compose down après les tests (services/réseau supprimés, volume nommé jobtrack-postgres-data conservé ; jobtrack-dev-postgres:5434 non affecté, vérifié intact avant et après).
- 2026-08-06T10:59:11Z – claude:sonnet:node-norris:implementer – shell_pid=3834 – Prêt pour review : load-balancer round-robin + contrôle de santé branché dans server.ts (TODO WP05 remplacé), GET /api/health vérifie une vraie connexion Postgres, Dockerfile+docker-compose.yml (3 instances app + gateway, seule la passerelle exposée), 5 tests unitaires verts. Scénarios 1-6 de quickstart.md exécutés réellement via docker compose up --build : tous PASS, notamment Scénario 4 (HA) avec 150/150 requêtes à 200 sur tout le cycle arrêt/redémarrage d'une instance (bascule transparente, largement sous les 10s NFR-002) et Scénario 6 (rate limiting) pile au seuil documenté de 120/min. npx vitest run (146/146), npx tsc --noEmit et npm run build tous propres.
- 2026-08-06T11:01:16Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=29016 – Started review via action command
- 2026-08-06T11:38:23Z – user – shell_pid=29016 – Moved to planned
- 2026-08-06T11:50:01Z – claude:sonnet:node-norris:implementer – shell_pid=33422 – Started implementation via action command
- 2026-08-06T12:09:19Z – claude:sonnet:node-norris:implementer – shell_pid=33422 – Cycle 2 fix: added explicit outbound proxy timeout in gateway/server.ts proxyRequete() — signal: AbortSignal.timeout(2000) on the http.request() call (same TIMEOUT_SONDE_MS value/mechanism as load-balancer.ts's sonderSante() health probe, for consistency). Previously the passive safety net only reacted to hard socket errors (ECONNREFUSED), leaving a hung/unacknowledged connection to rely on OS/kernel TCP defaults (measured 5-6s in review cycle 1). Re-verified for real: docker compose up --build -d (all 5 services healthy), continuous traffic every 0.2s against GET /api/health through the gateway, real 'docker compose stop app-2' mid-stream followed by 'docker compose start app-2' ~6s later. Result: 90/90 requests returned 200 (zero client-visible failures), worst single-request latency during the failover window measured at 2.73s (down from the previous cycle's real 5-6s), latency back to baseline (~10ms) immediately after app-2 restarted. Failover time is now deterministically bounded by the explicit 2000ms timeout instead of resting on OS/kernel TCP retry defaults. docker compose down afterward. npx vitest run tests/unit/gateway (17/17), npx tsc --noEmit, and npm run build all clean. Commit bc0c84f, diff scoped to gateway/server.ts only (20 insertions, 1 deletion).
- 2026-08-06T13:12:25Z – claude:sonnet:node-norris:implementer – shell_pid=33422 – Fixed: added explicit AbortSignal.timeout(2000) to gateway proxy request; re-verified real failover, worst latency now 2.73s (down from 5-6s in cycle 1), deterministic timeout not OS defaults
- 2026-08-06T13:13:03Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=38169 – Started review via action command
- 2026-08-06T13:22:39Z – user – shell_pid=38169 – Review passed (cycle 2): AbortSignal.timeout(2000) on outbound http.request correctly wired into existing error/retry handler; live re-test (100 req @0.2s through real stop/start of app-2) measured worst-case latency 2.005s, 100/100 200s, well under NFR-002's 10s
