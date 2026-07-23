# Méthodologie de documentation continue — Spec Kitty

> Diagrammes en Mermaid. Ce document est lu par l'agent (via le skill
> `spec-kitty-docs-maintain`), pas par l'humain — il sert de référence pour la
> disposition du dépôt et les principes de fonctionnement.

## Architecture à deux skills

- **`spec-kitty-docs-setup`** (utilisé une fois par projet, installé côté
  humain) : met en place toute la structure ci-dessous dans un nouveau projet
  Spec Kitty à partir d'un PRD brut.
- **`spec-kitty-docs-maintain`** (planté automatiquement dans le projet par le
  skill précédent, sous `.claude/skills/`) : se déclenche de lui-même après
  `/spec-kitty.plan` et `/spec-kitty.review` pour maintenir la documentation à
  jour, sans intervention humaine à chaque fois.

## Disposition du dépôt (après mise en place par `spec-kitty-docs-setup`)

```
PRD.md                          ← structuré par l'agent à partir du dump brut, une fois
CLAUDE.md                       ← charge le contexte projet automatiquement à l'ouverture
PROMPTS-A-ENVOYER.md            ← checklist des commandes /spec-kitty.* à exécuter, mission par mission

docs/                           ← doc vivante, remplie sur place par l'agent
├── 00-README-onboarding.md
├── 01-product-overview.md
├── 02-use-case-diagram.md
├── 03-context-diagram.md
├── 04-architecture-diagram.md
├── 05-sequence-diagrams.md
└── 06-docs-status.md           ← registre nécessité/complétude + journal des MAJ

.docmeta/                       ← lu uniquement par l'agent (skill de maintenance)
├── 00-METHODOLOGIE.md
├── mission-docs-template.md
└── prompts/
    ├── B-mise-a-jour-post-mission.md
    └── C-audit-periodique.md

.claude/skills/
└── spec-kitty-docs-maintain/
    └── SKILL.md               ← déclenchement automatique post-plan / post-review

kitty-specs/NNN-slug/
├── spec.md, plan.md, tasks/...
└── docs/                       ← détail LOCAL de la mission, créé par le skill
    ├── use-case.md
    ├── architecture-notes.md
    └── sequence.md
```

## Les 5 documents

| # | Document | Portée | Se décompose par mission ? |
|---|---|---|---|
| 1 | Description produit orientée fonctionnelle | Globale | Non |
| 2 | Diagramme de cas d'utilisation | Globale + détail | Oui |
| 3 | Diagramme de contexte statique | Globale | Non |
| 4 | Diagramme d'architecture globale | Globale + détail | Oui |
| 5 | Diagramme de message (séquence) | Globale + détail | Oui |

## Ce que fait réellement l'humain

1. **Une fois par machine/organisation** : installe le skill `spec-kitty-docs-setup`
   (voir README du skill pour l'installation).
2. **Une fois par nouveau projet** : invoque le skill, colle son PRD brut sans
   mise en forme. Le skill installe tout ce qui précède, y compris le skill de
   maintenance dans le projet.
3. **Ensuite** : suit `PROMPTS-A-ENVOYER.md` pour dérouler les missions
   (commandes `/spec-kitty.*` réelles). La documentation se met à jour **toute
   seule** après `/spec-kitty.plan` et `/spec-kitty.review`, via le skill de
   maintenance — aucune ligne à coller pour ça.
4. **Répond** aux questions de nécessité/complétude quand le skill de
   maintenance les pose.
5. **Filet de sécurité** : si le déclenchement automatique semble avoir été
   manqué (session coupée, nouveau chat), demande explicitement "vérifie l'état
   de la doc" ou "applique l'audit périodique" — le skill de maintenance répond
   à ces demandes aussi.

## Le principe de double porte (gate) : nécessité + complétude

À chaque passage sur un document, l'agent pose explicitement à l'humain —
jamais ne décide seul — ces deux questions, consignées dans `docs/06-docs-status.md` :

1. **Nécessité** : ce document (ou cette section locale) est-il nécessaire pour
   ce projet / cette mission ?
2. **Complétude** : reflète-t-il fidèlement l'état actuel du système ?

Un document jugé "non nécessaire" reste dans le dépôt, marqué explicitement comme
tel — jamais supprimé, jamais laissé dans un état ambigu.

## Ce qui rend l'onboarding simple

`docs/00-README-onboarding.md` est le seul point d'entrée à donner à un nouvel
humain : il renvoie vers les 4 autres documents dans l'ordre de lecture
recommandé, et vers `06-docs-status.md` pour connaître la fraîcheur réelle de
chaque document avant de s'y fier.
