# Cas d'usage — mission candidatures-01KY7EF3

## Cas d'usage propres à cette mission

![Cas d'usage — candidatures-01KY7EF3](assets/use-case.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/candidatures-01KY7EF3/docs/assets/use-case.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC1((Ajouter une candidature))
    UC2((Faire évoluer le statut d'une candidature))
    UC3((Consulter l'historique des statuts))
    Chercheur --> UC1
    Chercheur --> UC2
    Chercheur --> UC3
    UC2 -.include.-> UC3
```

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC1/UC2/UC3.

## Nécessaire pour cette mission ? Oui — mission cœur du produit (flux critique n°1 du PRD).
## Complet ? Oui — les 3 cas d'usage sont implémentés et vérifiés (15/15 tests, build OK) sur `feat/jobtrack-candidatures`.
## Validé par : atrona8@gmail.com le 2026-07-27
