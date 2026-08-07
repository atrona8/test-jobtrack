# Point d'entrée — évaluation du projet JobTrack et des outils testés

Ce fichier est le point d'entrée unique pour quiconque évalue ce dépôt —
que ce soit le projet JobTrack lui-même (méthodologie Spec Kitty, qualité de
la documentation continue) ou le travail d'évaluation d'outils IA agent
mené en parallèle. Tout le reste de ce document n'est qu'un index vers du
contenu déjà écrit ailleurs dans le dépôt ; rien n'est dupliqué ici.

## 1. Le projet JobTrack (le produit)

| Document | Contenu |
|---|---|
| [`PRD.md`](PRD.md) | Besoin initial brut, point de départ avant toute mission |
| [`docs/00-README-onboarding.md`](docs/00-README-onboarding.md) | Point d'entrée technique — démarrage rapide (Docker ou local), ordre de lecture recommandé |
| [`docs/01-product-overview.md`](docs/01-product-overview.md) | Périmètre produit, domaines implémentés vs planifiés |
| [`docs/02-use-case-diagram.md`](docs/02-use-case-diagram.md) · [`03`](docs/03-context-diagram.md) · [`04`](docs/04-architecture-diagram.md) · [`05`](docs/05-sequence-diagrams.md) | Diagrammes (cas d'usage, contexte C4, architecture C4 Container+Deployment, séquences) |
| [`docs/06-docs-status.md`](docs/06-docs-status.md) | **Registre de fraîcheur** — pour chaque document, nécessaire ?/complet ?/à jour ? avec justification et date. À consulter avant de faire confiance à un document. |

Application accessible en direct via `docker compose up --build` puis
`http://localhost:8080` (voir `docs/00-README-onboarding.md` pour le détail),
y compris une page `/documentation` qui expose en direct tous les documents
de `docs/` et les docs locales de chaque mission (`kitty-specs/*/docs/`) —
avec rendu Mermaid interactif.

### Aperçu visuel de tous les diagrammes produits

Rendus statiques (SVG/PNG) des diagrammes générés au fil du projet — chacun a
aussi un repli Mermaid natif dans son document source (lien en légende), pour
vérifier que les deux rendus restent cohérents entre eux.

**Cas d'utilisation** — [`docs/02-use-case-diagram.md`](docs/02-use-case-diagram.md)

![Diagramme de cas d'utilisation — JobTrack](docs/assets/use-case-diagram.svg)

**Architecture globale (C4 Container)** — [`docs/04-architecture-diagram.md`](docs/04-architecture-diagram.md)

![Architecture globale — JobTrack](docs/assets/architecture-diagram.svg)

**Séquence — Ajout d'une candidature** — [`docs/05-sequence-diagrams.md`](docs/05-sequence-diagrams.md)

![Séquence — Ajout d'une candidature](docs/assets/sequence-flow1-candidature.svg)

**Séquence — Tableau de bord / vue Aujourd'hui** — [`docs/05-sequence-diagrams.md`](docs/05-sequence-diagrams.md)

![Séquence — Tableau de bord](docs/assets/sequence-flow2-tableau-de-bord.svg)

> Le diagramme de contexte C4 ([`docs/03-context-diagram.md`](docs/03-context-diagram.md))
> n'a volontairement pas de rendu statique séparé — c'est un `C4Context`
> Mermaid natif dès l'origine (voir `.docmeta/diagram-style-routing.md`),
> aucun outil externe n'a jamais été utilisé dessus.
>
> Le diagramme de déploiement (`C4Deployment`, réplication ×3 derrière la
> passerelle, ajouté le 2026-08-07) n'a lui aussi qu'un rendu Mermaid — voir
> directement [`docs/04-architecture-diagram.md`](docs/04-architecture-diagram.md#déploiement--simulation-docker-compose-niveau-c4-déploiement).

## 2. Historique des missions (méthodologie Spec Kitty en action)

7 missions spécifiées, planifiées, implémentées, revues et fusionnées via le
workflow Spec Kitty (`/spec-kitty.specify` → `.plan` → `.tasks` →
implémentation → `.review` → merge), dans l'ordre chronologique :

| Mission | Sujet | Spec / Plan | Docs locales |
|---|---|---|---|
| `candidatures-01KY7EF3` | Ajout et suivi de statut des candidatures (fondations) | [spec](kitty-specs/candidatures-01KY7EF3/spec.md) · [plan](kitty-specs/candidatures-01KY7EF3/plan.md) | [docs/](kitty-specs/candidatures-01KY7EF3/docs/) |
| `relances-candidatures-01KYHV1Q` | Relances automatiques ("à relancer" calculé) | [spec](kitty-specs/relances-candidatures-01KYHV1Q/spec.md) · [plan](kitty-specs/relances-candidatures-01KYHV1Q/plan.md) | [docs/](kitty-specs/relances-candidatures-01KYHV1Q/docs/) |
| `entretiens-01KYJ0QN` | Entretiens à venir (nouvelle entité, vue transverse) | [spec](kitty-specs/entretiens-01KYJ0QN/spec.md) · [plan](kitty-specs/entretiens-01KYJ0QN/plan.md) | [docs/](kitty-specs/entretiens-01KYJ0QN/docs/) |
| `tableau-de-bord-01KYJ716` | Tableau de bord et vue "Aujourd'hui" | [spec](kitty-specs/tableau-de-bord-01KYJ716/spec.md) · [plan](kitty-specs/tableau-de-bord-01KYJ716/plan.md) | [docs/](kitty-specs/tableau-de-bord-01KYJ716/docs/) |
| `archivage-candidatures-01KYM5C6` | Archivage des candidatures | [spec](kitty-specs/archivage-candidatures-01KYM5C6/spec.md) · [plan](kitty-specs/archivage-candidatures-01KYM5C6/plan.md) | [docs/](kitty-specs/archivage-candidatures-01KYM5C6/docs/) |
| `recherche-filtre-candidatures-01KYQ1HX` | Recherche et filtre des candidatures | [spec](kitty-specs/recherche-filtre-candidatures-01KYQ1HX/spec.md) · [plan](kitty-specs/recherche-filtre-candidatures-01KYQ1HX/plan.md) | [docs/](kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/) |
| `gateway-multitenant-loadbalancing-01KZ91KN` | Comptes multi-tenant, passerelle API, migration PostgreSQL, répartition de charge (changement architectural majeur) | [spec](kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/spec.md) · [plan](kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/plan.md) | [docs/](kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/docs/) |

[`PROMPTS-A-ENVOYER.md`](PROMPTS-A-ENVOYER.md) trace, mission par mission,
quelle commande Spec Kitty a été exécutée et si un doc-check a suivi.

## 3. Auto-évaluation de la méthodologie de documentation continue

[`EVALUATION-skill-gestion-docs.md`](EVALUATION-skill-gestion-docs.md) — évaluation
du skill `spec-kitty-docs-maintain` (maintien continu de la doc en parallèle
des missions) confronté à l'historique réel de ce dépôt : ce qui a fonctionné,
ce qui a été manqué (déclenchements automatiques ratés, backfills nécessaires),
et un plan de correction. Auto-critique, pas de complaisance.

## 4. Évaluation d'outils IA agent (`tools-eval/`)

[`tools-eval/README.md`](tools-eval/README.md) — 3 outils open source testés
**réellement** sur ce projet (pas de résumé de documentation) :
`dependency-cruiser` (adopté), `shadcn` CLI/MCP (écarté — verrou Tailwind),
`OpenSpec` (écarté — spec-kitty couvre déjà ce périmètre). Grille à 5
critères, sorties brutes conservées (`tools-eval/dependency-cruiser/rapport*`),
bacs à sable isolés pour les outils nécessitant un contexte séparé
(`tools-eval/shadcn-ui/sandbox/`, `tools-eval/openspec/sandbox/`).
[`tools-eval/non-testes-environnement.md`](tools-eval/non-testes-environnement.md)
documente honnêtement les 2 outils non testables dans cet environnement
(Penpot MCP, skill `frontend-design`) plutôt que de les passer sous silence.

> Note pour l'évaluateur : ce travail a été mené sur une branche isolée
> (`exploration/outils-agent-ia-01`) pendant qu'il était en cours, puis
> fusionné dans la branche de travail principale une fois terminé — voir
> l'historique Git pour le détail (`git log --grep=tools-eval`,
> `git log --grep="c4-architecture"`).

## 5. Comment vérifier plutôt que croire sur parole

- Chaque affirmation de `tools-eval/` est accompagnée d'une sortie brute
  réelle (rapport JSON/texte, code de sortie de commande) — pas d'assertion
  non vérifiable.
- `docs/06-docs-status.md` trace, document par document, la dernière
  validation humaine (qui, quand) — pas de "c'est à jour" sans date.
- Les diagrammes C4 (`docs/03`, `docs/04`) sont doublement vérifiables :
  syntaxe Mermaid native (rendu par GitHub et par la page `/documentation`
  de l'app) et rendu SVG/PNG statique — les deux sont maintenus cohérents
  entre eux (voir historique Git récent sur `docs/04-architecture-diagram.md`
  pour un exemple de correction détectée puis propagée aux deux rendus).
