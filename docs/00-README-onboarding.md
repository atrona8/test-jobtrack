# Onboarding — JobTrack

Bienvenue sur le projet. Ce document est le point d'entrée unique pour comprendre
le système avant de plonger dans le code ou les missions Spec Kitty.

> Vous évaluez ce projet (méthodologie, documentation, ou outils testés en
> parallèle) plutôt que de développer dessus ? Partez plutôt de
> [`EVALUATION.md`](../EVALUATION.md) à la racine du dépôt — index centralisé
> vers tout ce qui est pertinent pour une évaluation.

## Avant de lire quoi que ce soit : vérifier la fraîcheur des docs

Consulte d'abord [`06-docs-status.md`](./06-docs-status.md) — il indique, pour
chaque document ci-dessous, s'il est à jour, jugé non nécessaire, ou en attente de
validation. Ne présume pas qu'un document est fiable sans l'avoir vérifié.

## Démarrage rapide

> Depuis la mission gateway-multitenant-loadbalancing-01KZ91KN (mergée), le
> stockage est PostgreSQL (plus SQLite) et **toute route API exige d'être
> appelée via la passerelle** (`gateway/`) — elle seule pose l'en-tête
> `X-Utilisateur-Id` que chaque route exige. Lancer uniquement `npm run dev`
> ne suffit plus : chaque page qui appelle `/api/candidatures`,
> `/api/entretiens` ou `/api/tableau-de-bord` reçoit `401` sans la passerelle
> en face.

### Option A — Simulation complète via Docker (recommandé, reproduit la prod)

```bash
docker compose up --build   # Postgres + passerelle + 3 instances applicatives, une seule commande
```

Ouvrir `http://localhost:8080` (port de la passerelle — voir
`docker-compose.yml` ; les instances applicatives elles-mêmes ne publient
aucun port).

### Option B — Développement local sans Docker

```bash
npm install                     # installe les dépendances (déclenche aussi `prisma generate`)
# Démarrer/pointer vers un Postgres local, puis dans .env :
#   DATABASE_URL="postgresql://user:password@localhost:5432/jobtrack" (voir .env.example)
npx prisma migrate deploy       # applique le schéma sur cette base Postgres
npm run dev                     # démarre l'instance applicative Next.js (ex: port 3000)
# Dans un second terminal, démarrer la passerelle (nécessaire pour toute page/route à fonctionner) :
#   APP_INSTANCE_URLS=http://localhost:3000 npx tsx gateway/server.ts
```

Autres commandes utiles : `npm test` (suite de tests Vitest), `npm run build` /
`npm run start` (build et exécution en mode production).

## Ordre de lecture recommandé

1. **[Description produit](./01-product-overview.md)** — comprendre *quoi* et
   *pourquoi* avant *comment*.
2. **[Diagramme de contexte](./03-context-diagram.md)** — situer le système dans
   son environnement (acteurs, systèmes externes).
3. **[Architecture globale](./04-architecture-diagram.md)** — comprendre les
   composants internes et comment ils communiquent.
4. **[Cas d'utilisation](./02-use-case-diagram.md)** — comprendre les parcours
   fonctionnels principaux.
5. **[Diagrammes de séquence](./05-sequence-diagrams.md)** — comprendre le détail
   des interactions pour les flux les plus critiques.

## Pour aller plus loin sur une mission spécifique

Chaque mission Spec Kitty (`kitty-specs/NNN-slug/`) a son propre sous-dossier
`docs/` avec le détail local (cas d'usage, notes d'architecture, séquences propres
à cette mission), qui complète — sans le remplacer — le niveau global ci-dessus.

## Historique des mises à jour de documentation

Voir la section "Journal des mises à jour" de [`06-docs-status.md`](./06-docs-status.md)
pour savoir
quelle mission a motivé quelle mise à jour, et quand.

## Comment fonctionne cette documentation (pour comprendre le système, pas pour le régler)

Cette documentation est maintenue par deux skills Claude Code :
- **`spec-kitty-docs-setup`** — installé une fois, a mis en place toute cette
  structure à partir d'un PRD initial.
- **`spec-kitty-docs-maintain`** (`.claude/skills/spec-kitty-docs-maintain/`) —
  se déclenche automatiquement après `/spec-kitty.plan` et `/spec-kitty.review`
  pour garder ces documents synchronisés avec le code réel.

Chaque document ci-dessus a une portée globale (synthèse transverse) et, pour
les cas d'utilisation, l'architecture et les séquences, un **détail local par
mission** dans `kitty-specs/NNN-slug/docs/`, qui alimente la synthèse globale
sans la remplacer.

Principe de fonctionnement : à chaque mise à jour, l'agent pose deux questions
avant de considérer un document terminé — *est-il nécessaire pour ce projet ?*
et *reflète-t-il fidèlement l'état actuel du système ?* — dont les réponses sont
tracées dans `06-docs-status.md`. Un document jugé "non nécessaire" reste dans
le dépôt, marqué comme tel, jamais supprimé silencieusement.

Pour ajuster le **comportement** de l'agent (quel outil utiliser pour les
diagrammes, la forme des documents de mission, la logique des mises à jour),
voir les fichiers de configuration dans `.docmeta/` à la racine du projet —
ce README explique le système, `.docmeta/` sert à le régler.
