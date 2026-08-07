# OpenSpec (`@fission-ai/openspec`) — évaluation sur JobTrack

**Licence** : MIT (open source, OSI) · **Version testée** : 1.8.0
**Dépôt réel** : `Fission-AI/OpenSpec` sur GitHub.
**Source doc** : section "Architecture engineering" — cadre alternatif à
GitHub Spec-Kit (déjà utilisé sur ce projet, via `spec-kitty`), orienté
brownfield/code existant.

## Piège évité : le mauvais paquet npm

Un paquet npm nommé `openspec` (v0.0.0, mainteneur sans rapport, taille
quasi nulle) existe et **squatte le nom** — ce n'est pas l'outil du document
source. Le vrai paquet est `@fission-ai/openspec`, confirmé via `npm view`
(taille réelle, nombre de dépendances, mainteneur cohérent avec le dépôt
GitHub `Fission-AI/OpenSpec`). Vérification avant tout `npm install`
recommandée pour ce type d'outil au nom générique.

## Ce qui a été fait

Testé dans `tools-eval/openspec/sandbox/` (dépôt git isolé, `git init` local,
séparé du dépôt JobTrack réel — délibéré : OpenSpec écrit des dossiers
`.claude/commands/`, `.claude/skills/`, `openspec/` à la racine du projet
ciblé, et modifier la configuration Claude Code du vrai projet pour un test
d'outil n'était pas justifié).

1. `npx @fission-ai/openspec@latest --help` → surface CLI complète inspectée
   (14 commandes : `init`, `update`, `list`, `view`, `change`, `archive`,
   `spec`, `config`, `schema`, `store`, `doctor`, `context`, `workset`,
   `validate`, `show`, `feedback`, `completion`, `status`, `instructions`,
   `templates`, `schemas`, `new`).
2. `npx @fission-ai/openspec@latest init . --tools claude --no-animation`
   → succès réel, a créé :
   - `openspec/config.yaml` (contexte projet + règles par artefact,
     optionnel, laissé au défaut commenté)
   - `.claude/commands/opsx/{propose,explore,apply,sync,archive,update}.md`
     (6 slash-commands)
   - `.claude/skills/openspec-{propose,explore,apply-change,sync-specs,
     archive-change,update-change}/SKILL.md` (6 skills Claude Code)
3. `openspec list`, `openspec validate`, `openspec doctor` exécutés
   directement (sans agent) → tous répondent correctement à un dossier
   vide fraîchement initialisé ("No active changes found", racine
   OpenSpec valide).

## Ce que révèle réellement ce test

OpenSpec **n'est pas un générateur de specs autonome** au sens où
`spec-kitty` peut l'être en partie via sa CLI (`spec-kitty specify`
génère du contenu direct) : la commande `init` ne fait qu'**installer des
skills/commandes pour un agent IA hôte** (ici Claude Code). Le vrai travail
de rédaction de proposition (`/opsx:propose "idée"`) est ensuite **entièrement
délégué à l'agent** qui lit le skill correspondant et produit le contenu —
il n'existe pas de commande CLI du type `openspec propose --text "..."` qui
génère un artefact sans agent. C'est donc un outil "agent-first" par
construction, pas un outil scriptable indépendamment d'un agent — cohérent
avec son sous-titre officiel "AI-native system for spec-driven development".

Cela le positionne structurellement différemment de `spec-kitty` : ce
dernier a sa propre logique métier en dehors de l'agent (état des missions
dans `status.events.jsonl`, gouvernance de permissions, CLI pilotable sans
agent pour l'inspection — `spec-kitty agent tasks status`) ; OpenSpec, lui,
concentre la logique dans les fichiers `SKILL.md` interprétés par l'agent,
avec un socle CLI plus mince (init, list, validate, doctor — de
l'inspection/bootstrap, pas de la génération).

## Verdict (grille à 5 critères)

| Critère | Évaluation |
|---|---|
| Interface agent native | Très bonne — conçu explicitement pour Claude Code/Cursor/etc., installe skills+commandes dédiés plutôt que d'exposer une API générique |
| Gouvernance des permissions | Faible en l'état — aucune notion de rôle/validation/lane comme les "WP" de spec-kitty ; le flux propose→apply→archive repose sur la discipline de l'agent, pas sur un état machine imposé |
| Maturité et adoption | Récente (dépôt actif mais jeune comparé à Spec-Kit) — à surveiller plutôt qu'à adopter en profondeur immédiatement |
| Licence et gouvernance | MIT, dépôt GitHub public actif |
| Composabilité | Bonne — coexiste avec un projet existant sans toucher au code applicatif (contrairement à shadcn), fichiers additifs uniquement (`openspec/`, `.claude/`) |

**Verdict agent** : outil intéressant comme **alternative légère** à
Spec-Kit/spec-kitty pour des changements ponctuels sur du code déjà
existant (son cas d'usage explicite, "brownfield"), mais **pas un
remplaçant** de `spec-kitty` pour JobTrack : ce projet dépend précisément
des garanties que spec-kitty apporte et qu'OpenSpec n'a pas (gouvernance de
permissions par WP, historique d'état vérifiable indépendamment de l'agent,
cycles de revue/rejet tracés). Non adopté pour ce projet — reste une piste
valable pour un futur projet plus petit, sans besoin de gouvernance
multi-agent.
