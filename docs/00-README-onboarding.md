# Onboarding — JobTrack

Bienvenue sur le projet. Ce document est le point d'entrée unique pour comprendre
le système avant de plonger dans le code ou les missions Spec Kitty.

## Avant de lire quoi que ce soit : vérifier la fraîcheur des docs

Consulte d'abord [`06-docs-status.md`](./06-docs-status.md) — il indique, pour
chaque document ci-dessous, s'il est à jour, jugé non nécessaire, ou en attente de
validation. Ne présume pas qu'un document est fiable sans l'avoir vérifié.

## Démarrage rapide

```bash
npm install              # installe les dépendances (déclenche aussi `prisma generate`)
npx prisma migrate deploy  # crée/actualise la base SQLite locale (data/jobtrack.db) si besoin
npm run dev               # démarre le serveur de développement Next.js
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
