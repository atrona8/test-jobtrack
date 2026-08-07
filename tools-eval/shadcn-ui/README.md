# shadcn CLI / shadcn MCP — évaluation sur JobTrack

**Licence** : MIT (open source, OSI) · **Version testée** : 4.16.2
**Source doc** : section 2, "shadcn MCP" — "Complément quasi systématique
du skill frontend-design ... donne accès à une bibliothèque de composants
déjà éprouvés."

## Contrainte structurelle trouvée (résultat en soi)

`npx shadcn@latest init` **refuse de s'exécuter directement sur JobTrack** :

```
No Tailwind CSS configuration found at .../test-jobtrack.
```

shadcn/ui est structurellement couplé à Tailwind CSS (classes utilitaires +
tokens de thème CSS variables) — or JobTrack utilise des CSS Modules partout
(`*.module.css`, aucune trace de Tailwind dans le projet). Migrer vers
Tailwind pour adopter shadcn serait une décision d'architecture de style à
part entière, hors périmètre d'une évaluation d'outil — **non fait ici**,
volontairement, pour ne pas engager le projet réel dans un changement aussi
structurant sans décision explicite de l'utilisateur.

## Ce qui a été testé à la place : bac à sable isolé

`tools-eval/shadcn-ui/sandbox/` — projet Next.js + Tailwind v4 minimal créé
via `create-next-app`, **entièrement séparé de `src/` du projet réel**
(aucun fichier de JobTrack touché). Dans ce bac à sable :

1. `npx shadcn@latest init -y -d` → succès, crée `components.json`,
   `src/lib/utils.ts`, `src/components/ui/button.tsx`, met à jour
   `globals.css` (tokens de thème CSS variables).
2. `npx shadcn@latest add card input label badge table -y` → 5 fichiers
   composants supplémentaires créés (369 lignes au total pour les 6
   composants).
3. `npx tsc --noEmit` et `npm run build` : les deux propres, le bac à sable
   compile et build sans erreur avec les composants générés.

Dépendances ajoutées par l'outil dans ce bac à sable isolé (pas dans
JobTrack) : `@base-ui/react`, `class-variance-authority`, `clsx`,
`lucide-react`, `tailwind-merge`, `tw-animate-css`.

## Ce que produit réellement l'outil

Composants générés = vrai code source lisible, pas des binaires ni des
imports opaques d'une librairie — chaque composant (`button.tsx`,
`card.tsx`, etc.) est un fichier `.tsx` local, éditable comme n'importe quel
autre fichier du projet. C'est la différence structurelle avec une librairie
de composants classique (`npm install @mui/material`) : ici le code
*appartient* au projet après génération, cohérent avec le principe "un
composant deja teste par la communaute" plutôt que regénéré à chaque prompt,
mentionné dans le document source.

## Verdict (grille à 5 critères)

| Critère | Évaluation |
|---|---|
| Interface agent native | Excellente — CLI scriptable (`add`, `-y` pour non-interactif) + un vrai serveur MCP dédié (`shadcn mcp`, non testé ici, nécessiterait une config MCP côté client agent) |
| Gouvernance des permissions | N/A — écrit des fichiers locaux versionnés, rien d'irréversible (un `git diff`/`git checkout` suffit à annuler) |
| Maturité et adoption | Très élevée — registre shadcn/ui parmi les plus utilisés de l'écosystème React/Next.js actuel |
| Licence et gouvernance | MIT, dépôt communautaire actif |
| Composabilité | Bonne en général, **mais conditionnée à l'adoption de Tailwind CSS** — c'est un verrou d'écosystème, pas juste une dépendance additive |

**Verdict agent** : outil solide et bien pensé pour un agent (CLI
non-interactive, code généré lisible et éditable), mais **non adopté pour
JobTrack en l'état** — le prérequis Tailwind CSS entrerait en conflit avec
le système de CSS Modules déjà établi sur les 7 missions précédentes de ce
projet. Décision "garder/écarter" : **écarté pour ce projet précis**, à
reconsidérer uniquement si une migration Tailwind est un jour décidée
explicitement par l'utilisateur — ce n'est pas une décision à prendre en
marge d'une évaluation d'outil.
