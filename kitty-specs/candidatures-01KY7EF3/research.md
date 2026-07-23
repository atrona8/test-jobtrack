# Research: Candidatures — ajout et suivi de statut

Toutes les inconnues du Technical Context ont été résolues directement avec
l'utilisateur pendant `/spec-kitty.plan` (voir `decisions/` pour la trace
horodatée) — ce document consolide les choix retenus et leurs alternatives,
pas des inconnues restantes.

## Décision : stack technique

- **Decision**: Next.js 15 (App Router, TypeScript) + Prisma ORM + SQLite (fichier unique).
- **Rationale**: Aucune stack n'est imposée par le PRD ; l'utilisateur a
  explicitement choisi cette option (voir décision `plan.architecture.stack-choice`).
  Un seul framework full-stack réduit la surface à héberger — cohérent avec
  la contrainte "hébergement simple, pas d'infrastructure compliquée".
  SQLite en fichier unique élimine le besoin d'un serveur de base de données
  séparé, ce qui simplifie encore le déploiement pour un usage mono-utilisateur.
- **Alternatives considered**: Node.js/Express + HTMX + SQLite (plus léger,
  mais deux briques à assembler au lieu d'un framework intégré) ; Python/FastAPI
  + HTMX + SQLite (écarté, l'utilisateur a préféré rester sur un unique
  écosystème JS/TS).

## Décision : hébergement

- **Decision**: Conteneur Node.js unique avec disque persistant pour le
  fichier SQLite (VPS basique, Fly.io ou Railway par exemple).
- **Rationale**: SQLite nécessite un système de fichiers persistant. Les
  plateformes serverless (type Vercel) ont un système de fichiers éphémère en
  production — incompatible avec la persistance des candidatures. Un
  conteneur unique avec volume reste dans l'esprit "hébergement simple" du
  PRD (C-004).
- **Alternatives considered**: Vercel (rejeté pour la raison ci-dessus, sauf
  à migrer vers une base hébergée, ce qui ajouterait de la complexité non
  demandée) ; base de données hébergée (Postgres managé) — écartée comme
  sur-dimensionnée pour un usage mono-utilisateur avec quelques centaines
  d'enregistrements.

## Décision : modélisation de l'invariant "un seul statut actif"

- **Decision**: Le modèle `Candidature` porte un champ `statutActif`
  (source de vérité courante), et chaque changement écrit une nouvelle ligne
  dans une table `StatutHistorique` (append-only, jamais modifiée ni
  supprimée). Les deux écritures (mise à jour du statut actif + insertion de
  l'entrée d'historique) se font dans une seule transaction Prisma.
- **Rationale**: Séparer "état courant" et "historique" évite de devoir
  recalculer le statut actif à partir de l'historique à chaque lecture (coût
  et risque d'erreur), tout en garantissant FR-009 (aucune entrée d'historique
  jamais perdue) — répond directement à FR-005 (statut unique) et FR-008/009.
- **Alternatives considered**: Dériver le statut actif de la dernière entrée
  d'historique à la lecture — écarté car plus coûteux et fragile (nécessite
  un tri par date à chaque lecture, et un risque d'ambiguïté en cas de
  changements simultanés le même jour, cf. Edge Cases du spec).

## Décision : approche de test

- **Decision**: Tests unitaires (Vitest) sur la logique de transition de
  statut dans `candidature-service.ts` ; tests d'intégration boîte noire sur
  les routes `app/api/candidatures/**`, sans dépendre de l'implémentation
  interne (conforme à DIRECTIVE_036 — Black-Box Integration Testing).
- **Rationale**: La logique métier la plus risquée (transitions, historique
  jamais perdu, invariant de statut unique) mérite une couverture unitaire
  directe ; les routes API sont testées comme le ferait un client réel, pour
  valider le contrat externe sans coupler les tests à la structure interne.
- **Alternatives considered**: Tests end-to-end navigateur (Playwright) —
  reporté à une mission ultérieure si besoin, pas nécessaire pour valider les
  règles métier de cette mission.
