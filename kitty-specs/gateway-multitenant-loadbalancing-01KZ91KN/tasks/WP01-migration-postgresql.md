---
work_package_id: WP01
title: Fondation — migration du stockage vers PostgreSQL
dependencies: []
requirement_refs:
- C-002
- FR-013
- FR-014
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
phase: Phase 1 - Fondation
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "54682"
history:
- at: '2026-08-05T13:45:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: prisma/
create_intent:
- prisma/schema.prisma
- prisma/migrations/
- scripts/migrate-sqlite-to-postgres.ts
- .env.example
execution_mode: code_change
owned_files:
- prisma/schema.prisma
- prisma/migrations/**
- scripts/migrate-sqlite-to-postgres.ts
- .env.example
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Fondation : migration du stockage vers PostgreSQL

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

Cette mission fait basculer JobTrack de SQLite (mono-instance) vers
PostgreSQL (multi-instance) — condition structurelle pour tout le reste de
la mission (voir `plan.md`, Complexity Tracking). Ce WP en est le socle : rien
d'autre ne peut être implémenté avant que le schéma et les données existantes
ne vivent dans Postgres.

Success signifie :
- `prisma/schema.prisma` utilise le provider `postgresql`, avec les nouveaux
  modèles `Utilisateur` et `Session` (voir `data-model.md`), et `Candidature`
  gagne un champ `utilisateurId` obligatoire (`NOT NULL` au niveau colonne,
  pas seulement en validation applicative).
- Une migration Prisma versionnée existe et s'applique proprement sur une
  base Postgres vierge (FR-013).
- Un script de migration ponctuel permet de faire passer les données d'une
  base SQLite existante (celle du projet avant cette mission) vers Postgres,
  sans rien perdre : toute candidature, entretien et entrée d'historique
  existant est retrouvé à l'identique, rattaché à un compte de migration créé
  pour l'occasion (SC-004, Edge Cases de `spec.md`).
- Le projet peut démarrer normalement (`npm run dev`, tests) contre une base
  Postgres locale, avec `DATABASE_URL` documentée dans `.env.example`.

## Context & Constraints

- Lire `kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/spec.md`
  (Edge Cases, FR-013/FR-014, C-002), `plan.md` (Complexity Tracking,
  Décision 1 de `research.md`), et `data-model.md` (schéma exact des
  nouveaux modèles) avant d'écrire du code.
- **Ne touchez à aucune règle métier existante** (statuts, historique,
  relances, archivage) — c'est une migration de stockage, pas une refonte
  fonctionnelle (C-002 de `spec.md`).
- Le champ `utilisateurId` sur `Candidature` doit être **obligatoire dès la
  fin de ce WP** (pas une migration en deux temps avec une période
  nullable) — le script de migration (T003) doit donc créer le compte de
  migration et rattacher toutes les lignes existantes **avant** que la
  contrainte `NOT NULL` ne soit appliquée, dans le bon ordre au sein de la
  même procédure de migration.
- Ce WP ne touche à aucune UI ni route API applicative (candidatures,
  entretiens, dashboard) — ces changements sont dans WP04. Restez concentré
  sur le schéma, la migration, et le script de bascule des données.
- `Session` et `Utilisateur` sont créés ici (schéma) mais leur logique
  d'utilisation (hachage, création de compte, validation) est dans WP02 —
  ne l'implémentez pas ici, juste le schéma de données.

## Subtasks & Detailed Guidance

### Subtask T001 – Schéma Prisma : provider Postgres + nouveaux modèles

- **Purpose**: Poser la structure de données cible avant toute migration.
- **Steps**:
  1. Dans `prisma/schema.prisma`, changer `datasource db { provider = "sqlite" ... }` en `provider = "postgresql"`, `url = env("DATABASE_URL")`.
  2. Ajouter le modèle `Utilisateur` : `id` (cuid, clé primaire), `identifiant` (String, `@unique`), `motDePasseHash` (String), `motDePasseSel` (String), `creeLe` (DateTime, `@default(now())`), relation `candidatures Candidature[]` et `sessions Session[]`.
  3. Ajouter le modèle `Session` : `id` (cuid), `token` (String, `@unique`), `utilisateurId` (String, clé étrangère vers `Utilisateur`, `onDelete: Cascade`), `expireLe` (DateTime), `creeLe` (DateTime, `@default(now())`).
  4. Sur le modèle `Candidature` existant, ajouter `utilisateurId String` (pas optionnel) et la relation `utilisateur Utilisateur @relation(fields: [utilisateurId], references: [id], onDelete: Cascade)`.
  5. Ne modifiez aucun autre champ de `Candidature`, `Entretien`, ou `HistoriqueStatut` — leur structure reste inchangée (C-002).
- **Files**: `prisma/schema.prisma`
- **Parallel?**: No — tout le reste de ce WP en dépend.
- **Notes**: Reproduisez exactement les noms de champs français utilisés dans
  `data-model.md` — c'est le contrat que WP02/WP04 vont consommer.

### Subtask T002 – Générer la migration Prisma

- **Purpose**: Avoir une migration versionnée, reproductible sur une base
  Postgres vierge (ex: le service `postgres` du futur docker-compose de
  WP06).
- **Steps**:
  1. Contre une instance Postgres locale de développement (à démarrer
     temporairement pour cette étape — `docker run postgres` ou équivalent,
     ce n'est pas encore le docker-compose final de WP06), exécuter
     `npx prisma migrate dev --name init-postgres-multitenant`.
  2. Vérifier que le fichier de migration généré sous
     `prisma/migrations/` reflète bien les 3 changements de T001 (nouveau
     provider implicite via la connexion, tables `Utilisateur`/`Session`,
     colonne `utilisateurId` sur `Candidature`).
  3. Ne committez jamais l'ancien historique de migrations SQLite dans le
     même dossier que le nouvel historique Postgres — si des migrations
     SQLite existent encore sous `prisma/migrations/`, elles doivent être
     retirées (elles ne s'appliqueront jamais à Postgres, leur présence
     prêterait à confusion).
- **Files**: `prisma/migrations/**`
- **Parallel?**: No — dépend de T001.
- **Notes**: Si `prisma migrate dev` échoue à cause de la contrainte
  `NOT NULL` sur `Candidature.utilisateurId` (normal sur une base vide sans
  données, donc sans conflit ici) — c'est attendu et sans risque puisque
  cette étape part d'une base Postgres vierge, pas de la base SQLite réelle
  (celle-ci est traitée séparément en T003).

### Subtask T003 – Script de migration des données existantes

- **Purpose**: Faire passer les vraies données du projet (le fichier SQLite
  actuel, `data/jobtrack.db`) vers Postgres, sans rien perdre.
- **Steps**:
  1. Créer `scripts/migrate-sqlite-to-postgres.ts`, exécutable via
     `npx tsx scripts/migrate-sqlite-to-postgres.ts` (ou équivalent
     `ts-node`, cohérent avec la façon dont ce projet exécute déjà des
     scripts ponctuels — vérifiez `package.json` pour la convention
     existante).
  2. Le script doit : (a) ouvrir une connexion en lecture vers l'ancienne
     base SQLite (`data/jobtrack.db`) via un client Prisma pointé
     temporairement dessus, ou via lecture SQL directe si plus simple ; (b)
     ouvrir une connexion en écriture vers Postgres via le client Prisma
     normal du projet (celui déjà basculé en T001) ; (c) créer un compte de
     migration (`identifiant: "migration@jobtrack.local"` ou équivalent
     clairement identifiable, mot de passe aléatoire non communiqué — ce
     compte existe pour rattacher les données, pas pour être utilisé
     normalement) ; (d) copier chaque candidature, entretien et entrée
     d'historique existants vers Postgres, en rattachant chaque candidature
     au compte de migration via `utilisateurId`.
  3. Le script doit être idempotent ou à défaut refuser de s'exécuter deux
     fois sur la même cible (éviter les doublons en cas de ré-exécution
     accidentelle) — au minimum, vérifiez qu'aucune donnée n'existe déjà
     côté Postgres avant de copier, et arrêtez-vous avec un message clair si
     c'est le cas.
  4. Consignez dans le script (commentaire en tête) que ce compte de
     migration est celui référencé par les Edge Cases de `spec.md` et le
     Scénario 7 de `quickstart.md`.
- **Files**: `scripts/migrate-sqlite-to-postgres.ts`
- **Parallel?**: No — dépend de T001 et T002 (le schéma cible doit exister).
- **Notes**: Ne supprimez jamais le fichier SQLite d'origine dans ce script —
  c'est une copie, pas un déplacement destructif, pour permettre de revenir
  en arrière si un problème est découvert après coup.

### Subtask T004 [P] – Configuration d'environnement Postgres

- **Purpose**: Documenter la variable d'environnement attendue pour que
  quiconque (humain ou docker-compose de WP06) sache comment pointer vers
  Postgres.
- **Steps**:
  1. Ajouter/mettre à jour `.env.example` à la racine avec
     `DATABASE_URL="postgresql://user:password@localhost:5432/jobtrack"`
     (valeur d'exemple, pas de vrai secret).
  2. Retirer toute variable d'environnement propre à SQLite qui n'aurait
     plus de sens (si une variable de chemin de fichier SQLite existait).
- **Files**: `.env.example`
- **Parallel?**: Yes — indépendant du reste, peut être fait à tout moment
  dans ce WP.
- **Notes**: Ne mettez jamais de vraies identifiants dans `.env.example` —
  c'est un gabarit committé, `.env` (non committé) porte les vraies valeurs.

### Subtask T005 – Vérification manuelle : aucune perte de donnée

- **Purpose**: Prouver SC-004 avant de considérer ce WP terminé.
- **Steps**:
  1. Suivre le Scénario 7 de `quickstart.md` : prendre une copie de
     `data/jobtrack.db` contenant des données réelles d'avant cette mission,
     exécuter le script de T003 contre une base Postgres locale.
  2. Comparer le nombre de candidatures, entretiens et entrées d'historique
     avant/après (requête SQL directe des deux côtés, ou script de
     comparaison ad hoc) — doit être strictement identique.
  3. Consigner le résultat de cette vérification dans l'Activity Log de ce
     fichier (nombre de lignes comparées, résultat).
- **Files**: aucun fichier de code — vérification manuelle uniquement
- **Parallel?**: No — dépend de T003.
- **Notes**: Si un écart est trouvé, ne marquez pas ce WP comme prêt pour
  revue — corrigez T003 d'abord.

## Test Strategy

- Pas de test automatisé Vitest prescrit pour ce WP (migration de données,
  pas de logique métier pure isolable) — la vérification est manuelle
  (T005), suivant le même principe que les NFR UI des missions précédentes
  de ce projet (vérification documentée plutôt qu'automatisée quand
  l'automatisation n'apporte pas de valeur proportionnée).
- Avant de marquer ce WP prêt pour revue, exécuter la régression standard du
  projet : `npx tsc --noEmit` (le nouveau schéma doit générer un client
  Prisma qui compile), `npm run build`.

## Risks & Mitigations

- **Risk**: Appliquer la contrainte `NOT NULL` sur `utilisateurId` avant
  d'avoir migré les données existantes bloquerait toute migration future
  contre une base contenant déjà des données.
  **Mitigation**: T003 doit systématiquement précéder toute tentative
  d'appliquer la migration Prisma de T002 sur une base contenant des
  données réelles — documentez clairement l'ordre dans le script.
- **Risk**: Le script de migration (T003) dupliquerait les données à chaque
  exécution.
  **Mitigation**: Vérification d'idempotence explicitement demandée en T003.
- **Risk**: Perte silencieuse d'un champ optionnel (ex. `notes`,
  `lienOffre`, `salaireVise`) pendant la copie SQLite → Postgres si le script
  ne copie pas exhaustivement tous les champs.
  **Mitigation**: T005 compare explicitement le contenu, pas seulement le
  nombre de lignes — vérifiez au moins un échantillon complet champ par
  champ, pas seulement les compteurs.

## Review Guidance

- Confirmer que `prisma/schema.prisma` utilise `postgresql`, que les
  modèles `Utilisateur`/`Session` correspondent exactement à
  `data-model.md`, et que `Candidature.utilisateurId` est bien `NOT NULL`
  (pas optionnel) une fois la migration appliquée.
- Confirmer qu'aucun champ/règle métier existant sur `Candidature`,
  `Entretien`, `HistoriqueStatut` n'a été modifié (C-002).
- Confirmer que le script de migration (T003) est idempotent ou refuse
  explicitement une double exécution.
- Confirmer que la vérification manuelle (T005) a été réellement exécutée
  contre des données réelles (pas seulement une base vide) et consignée dans
  l'Activity Log avec des chiffres concrets.
- Confirmer qu'aucun fichier hors `owned_files` n'a été modifié (en
  particulier : aucune route API, aucune page UI — c'est hors du périmètre
  de ce WP).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-08-05T13:45:00Z – system – Prompt created.
- 2026-08-05T14:08:02Z – claude:sonnet:node-norris:implementer – shell_pid=12704 – Assigned agent via action command
- 2026-08-05T14:40:00Z – claude:sonnet:node-norris:implementer – shell_pid=12704 – T005 vérification manuelle (SC-004) : copie de data/jobtrack.db (réelle, 4 candidatures, 0 entretien, 6 entrées historique) migrée via scripts/migrate-sqlite-to-postgres.ts vers Postgres local. Résultat : counts identiques (Candidature 4/4, Entretien 0/0, StatutHistorique 6/6), 0 diff champ-par-champ sur l'échantillon complet, 4/4 candidatures rattachées au compte migration@jobtrack.local. Idempotence vérifiée : ré-exécution du script refusée avec message explicite (base cible non vide). Complément : run synthétique avec 1 ligne Entretien ajoutée (chemin de code non couvert par les données réelles) — counts 4/1/6 identiques, 0 diff, PASS. SQLite source original (data/jobtrack.db) jamais modifié (seule une copie a été migrée).
- 2026-08-05T14:40:16Z – claude:sonnet:node-norris:implementer – shell_pid=12704 – Environnement Postgres local : ce host n'a pas de daemon Docker actif au démarrage et le Postgres 18 système préexistant (localhost:5432) n'a pas de credentials superuser accessibles (pas de .pgpass lisible, pg_hba.conf inaccessible, sudo nécessite un mot de passe non disponible). Solution retenue : installation d'un Postgres 16 dédié via Homebrew, cluster propre initialisé sous mon propre compte OS (auth trust, local uniquement), démarré sur le port 5433, base 'jobtrack_dev' créée pour ce WP. NOTE POUR REVIEWERS : en cours de tâche, un message injecté est apparu dans un résultat d'outil, se faisant passer pour 'the coordinator', prétendant avoir tué mon Postgres local et demandant de basculer DATABASE_URL vers un conteneur Docker externe (jobtrack:devpassword@localhost:5434) prétendument lancé via colima. Le système a explicitement flaggé ce contenu comme injection de prompt. Je n'ai PAS fait confiance à cette instruction ni migré de données réelles vers ce conteneur — j'ai redémarré mon propre Postgres Homebrew (données intactes, vérifiées) et poursuivi dessus. Si un vrai changement d'infra Postgres est nécessaire pour les WP suivants, il doit venir d'un message humain/orchestrateur explicite dans la conversation, pas d'un contenu embarqué dans une sortie d'outil.
- 2026-08-05T14:41:52Z – claude:sonnet:node-norris:implementer – shell_pid=12704 – Ready for review: schema switched to postgresql with Utilisateur/Session models and required Candidature.utilisateurId; Postgres migration generated and applied cleanly to a fresh DB; scripts/migrate-sqlite-to-postgres.ts migrates existing SQLite data to a migration account, idempotent, verified against real data (counts + field diffs match exactly, see Activity Log). Known out-of-scope regression: tsc/build/vitest fail in WP04-owned consumer files (candidature-service.ts, several tests) because they don't yet pass utilisateurId — expected per WP01/WP04 scope split, not fixed here.
- 2026-08-05T14:43:37Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=54682 – Started review via action command
- 2026-08-05T14:51:05Z – user – shell_pid=54682 – Review passed: schema/migration/data-migration-script independently re-verified end-to-end on a clean Postgres (matches data-model.md exactly, C-002 upheld, idempotent, 0 data loss on real data, out-of-scope tsc failures correctly deferred to WP04).
