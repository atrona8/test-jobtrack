# Préférences utilisateur — gestion des docs et diagrammes

> Retours explicites de l'utilisateur sur la gestion de la documentation et
> des diagrammes de ce projet, à respecter par défaut. Référencé depuis
> `diagram-style-routing.md` et depuis `docs/00-README-onboarding.md`.

## Diagrammes de cas d'utilisation → Mermaid, pas `/illustre`

Pour les diagrammes de cas d'utilisation (acteur + ellipses + relations
« include »), l'utilisateur trouve le rendu Mermaid (flowchart, rendu natif
dans le visualiseur de documentation in-app) plus clair que le rendu
`/illustre` (style Excalidraw) — même après avoir comparé 3 variantes de mise
en page (colonne unique, 2 colonnes, groupé par mission), aucune n'a été
retenue.

- **Documents concernés** : `docs/02-use-case-diagram.md` et
  `kitty-specs/NNN-slug/docs/use-case.md`.
- **Règle** : garder le Mermaid `flowchart` comme rendu principal pour ces
  documents. Ne pas régénérer via `/illustre` sans redemander confirmation
  explicite au préalable — ne pas supposer que la table de routage par
  défaut de `diagram-style-routing.md` s'applique ici.
- **Portée** : spécifique aux diagrammes de cas d'utilisation. Les diagrammes
  de séquence (`/illustre`) et le diagramme d'architecture
  (`fireworks-tech-graph`) n'ont reçu aucun retour négatif similaire — cette
  préférence ne remet pas en cause ces deux outils sur leurs autres documents.

## Visualiseur de documentation in-app → contenu affiché

Le visualiseur de documentation (`src/app/documentation/`) doit afficher :

- les documents transverses de `docs/` ;
- pour chaque mission, uniquement le contenu de son sous-dossier local
  `kitty-specs/NNN-slug/docs/` (`use-case.md`, `architecture-notes.md`,
  `sequence.md`).

Il ne doit **pas** afficher les artefacts de workflow spec-kitty bruts d'une
mission (`spec.md`, `plan.md`, `tasks.md`, `tasks/`, `analysis-report.md`,
etc.) — ceux-ci sont des documents de pilotage de mission, pas de la
documentation produit/architecture destinée aux futurs contributeurs.
