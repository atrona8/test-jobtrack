# Routage des diagrammes — quel outil pour quel document

> Référencé depuis `SKILL.md` (Étape 0) et depuis `mission-docs-template.md`.
> Vérifie la présence des skills externes ci-dessous **avant** de générer un
> diagramme ; à défaut, utilise le repli Mermaid déjà présent dans chaque
> gabarit (aucune perte de fonctionnalité, juste un rendu moins soigné).

## Table de routage

| Document | Skill externe à utiliser s'il est installé | Repli si absent |
|---|---|---|
| `docs/03-context-diagram.md` | `/illustre` (naiersaidane/claude-mastery) | Mermaid `C4Context` (déjà dans le gabarit) |
| `docs/04-architecture-diagram.md` | `fireworks-tech-graph` (yizhiyanhua-ai/fireworks-tech-graph) | Mermaid `C4Container` (déjà dans le gabarit) |
| `kitty-specs/NNN-slug/docs/architecture-notes.md` | `fireworks-tech-graph` | Prose + tableau seuls (pas de diagramme dans ce fichier) |
| `docs/02-use-case-diagram.md` | Mermaid `flowchart` (préférence utilisateur — voir `preferences-utilisateur.md`) | — |
| `kitty-specs/NNN-slug/docs/use-case.md` | Mermaid `flowchart` (préférence utilisateur — voir `preferences-utilisateur.md`) | — |
| `docs/05-sequence-diagrams.md` | `/illustre` | Mermaid `sequenceDiagram` (déjà dans le gabarit) |
| `kitty-specs/NNN-slug/docs/sequence.md` | `/illustre` | Mermaid `sequenceDiagram` (déjà dans le gabarit) |

Note : `fireworks-tech-graph` est réservé au diagramme d'architecture globale
(04 + son détail local) uniquement — pas de recouvrement avec `/illustre` sur
les autres documents.

Note : pour les diagrammes de cas d'utilisation, `/illustre` n'est
volontairement pas le choix par défaut — voir `preferences-utilisateur.md`
pour le retour utilisateur qui motive cette exception.

## Comment vérifier la présence des skills

Avant de générer un diagramme, vérifie si `/illustre` et/ou `fireworks-tech-graph`
figurent dans la liste des skills disponibles pour cette session. Si le skill
attendu par la table ci-dessus pour un document donné est absent, utilise
directement le repli Mermaid **sans bloquer** — ne demande pas à l'utilisateur
de l'installer avant de continuer, contente-toi de signaler dans
`docs/06-docs-status.md` que le rendu est en repli Mermaid par défaut d'outil.

## Règle de police — spécifique à `/illustre`

`/illustre` utilise par défaut la police manuscrite d'Excalidraw ("Virgil" /
Excalifont), reconnue peu lisible pour une partie des lecteurs. **Remplace
systématiquement cette police par une police sans-serif propre et lisible**
(ex: Helvetica, Inter) — uniquement le texte des labels est concerné, le style
de trait ("sketch") des formes elles-mêmes est conservé. Cette règle ne
s'applique pas à `fireworks-tech-graph`, dont chacun des 12 styles définit déjà
sa propre typographie sans-serif/monospace lisible (voir
`references/style-N-*.md` dans ce skill) — ne pas la modifier.

## Règle de validation, dans tous les cas où l'un de ces deux skills est utilisé

Après génération, relis/inspecte le rendu produit (chevauchement de texte,
flèches mal alignées, espacement déséquilibré, légende manquante) et corrige
avant de considérer le diagramme terminé. Ne livre jamais un diagramme non
relu. Les deux skills documentent déjà leur propre boucle rendu → inspection →
correction dans leur `SKILL.md` respectif — applique-la telle quelle plutôt que
d'improviser une procédure différente.

## Règle de contenu, indépendante de l'outil choisi

Quel que soit l'outil (skill externe ou repli Mermaid), les labels de nœuds
doivent rester courts (2 à 4 mots), en langage simple, sans jargon technique
superflu — un diagramme n'est pas l'endroit pour des phrases complètes.
