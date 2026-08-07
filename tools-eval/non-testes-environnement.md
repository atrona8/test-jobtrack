# Outils du document non testés en direct — et pourquoi

Ces deux outils open source du document source n'ont **pas pu être testés
réellement** dans cet environnement, contrairement à `dependency-cruiser`,
`shadcn` et `openspec` (voir leurs dossiers respectifs). Documentés ici pour
rester honnête sur ce qui a été vérifié vs simplement lu dans le document —
principe suivi pour toute cette évaluation : ne jamais présenter une lecture
de documentation comme un test réel.

## Penpot MCP

**Licence** : MPL-2.0 (open source) · **Non testable ici** : Penpot est un
outil de design (équivalent Figma) qui nécessite une **instance Penpot
elle-même** (self-hébergée ou penpot.app) contenant un fichier de design
existant pour que le serveur MCP ait quoi que ce soit à exposer à un agent
(lecture de composants, tokens de design, structure de frames). Aucune
instance Penpot n'existe dans cet environnement, et en créer une (spin up
Docker Penpot + création manuelle d'une maquette) dépasserait largement le
périmètre "tester des outils sur ce projet" — il n'y a par ailleurs aucune
maquette Penpot existante pour JobTrack à connecter.

**Ce qu'on peut dire sans le tester** : d'après le document source, son rôle
est de donner à un agent un accès structuré (lecture de composants, styles,
specs de design) à un fichier Penpot existant, en alternative open source à
Figma Dev Mode MCP (propriétaire). Pertinent uniquement si JobTrack adoptait
un jour un vrai outil de maquettage en amont du code — ce n'est pas le cas
actuellement (le style de l'app a été écrit directement en CSS Modules, sans
maquette externe).

## Skill `frontend-design` (Anthropic)

**Licence** : ouvert (skill publié par Anthropic) · **Non testable dans
cette session précise** : c'est un skill Claude Code qui doit être installé
sous `~/.claude/skills/` (ou au niveau projet) et **chargé au démarrage
d'une session** — l'installer ne le rend disponible qu'à une future session,
pas à celle en cours. Le tester correctement demanderait de l'installer puis
de redémarrer une conversation, ce qui sort du cadre "agir sans interaction
supplémentaire aujourd'hui" de cette tâche.

**Ce qu'on peut dire sans le tester** : d'après le document, il fournit des
principes/heuristiques de design UI (hiérarchie visuelle, espacement,
accessibilité) invoqués automatiquement lors de tâches frontend, en
complément (pas remplacement) d'une bibliothèque de composants comme shadcn.
Non installé ici pour ne pas modifier la configuration Claude Code globale
de l'utilisateur sans son accord explicite au retour.
