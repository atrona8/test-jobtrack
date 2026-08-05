# Diagramme de cas d'utilisation — synthèse globale

> Statut de complétude : voir `06-docs-status.md`. Mermaid n'a pas de notation UML
> "cas d'utilisation" native — on la simule avec un flowchart : acteurs en
> rectangles arrondis (stadium), cas d'usage en ellipses, relations "include" en
> pointillés.

## Vue d'ensemble (tous domaines confondus)

![Cas d'utilisation — synthèse globale](assets/use-case-diagram.svg)

Diagramme généré via le skill `/illustre`. Source régénérable :
`docs/assets/use-case-diagram.excalidraw`.

### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }

    UC1(["Gérer ses candidatures<br/>(ajouter, suivre le statut et l'historique, archiver, rechercher / filtrer)"])
    UC2((Suivre ses relances))
    UC3(["Gérer ses entretiens<br/>(ajouter / modifier / supprimer, consulter à venir)"])
    UC4(["Consulter le tableau de bord<br/>(vue d'ensemble et vue Aujourd'hui)"])

    Chercheur --> UC1
    Chercheur --> UC2
    Chercheur --> UC3
    Chercheur --> UC4

    UC4 -.include.-> UC2
    UC4 -.include.-> UC3
```

## Détail par mission

Ce niveau global reste volontairement générique (4 objectifs de haut niveau).
Pour le détail fin de chaque cas d'usage, voir le diagramme local de la
mission correspondante.

| Mission | Cas d'usage global couvert | Lien vers détail local |
|---|---|---|
| candidatures-01KY7EF3 (mergée) | UC1 Gérer ses candidatures | `kitty-specs/candidatures-01KY7EF3/docs/use-case.md` |
| relances-candidatures-01KYHV1Q (mergée) | UC2 Suivre ses relances | `kitty-specs/relances-candidatures-01KYHV1Q/docs/use-case.md` |
| entretiens-01KYJ0QN (mergée) | UC3 Gérer ses entretiens | `kitty-specs/entretiens-01KYJ0QN/docs/use-case.md` |
| tableau-de-bord-01KYJ716 (mergée) | UC4 Consulter le tableau de bord | `kitty-specs/tableau-de-bord-01KYJ716/docs/use-case.md` |
| archivage-candidatures-01KYM5C6 (mergée) | UC1 Gérer ses candidatures (archivage) | `kitty-specs/archivage-candidatures-01KYM5C6/docs/use-case.md` |
| recherche-filtre-candidatures-01KYQ1HX (en cours — plan finalisé) | UC1 Gérer ses candidatures (recherche/filtre) | `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/use-case.md` |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé malgré un seul acteur en v1.
- Complet au vu des missions mergées à ce jour ? Partiel — candidatures-01KY7EF3, relances-candidatures-01KYHV1Q, entretiens-01KYJ0QN, tableau-de-bord-01KYJ716 et archivage-candidatures-01KYM5C6 mergées et couvertes (UC1-UC4) ; le volet recherche/filtre d'UC1 est planifié, mission en cours (recherche-filtre-candidatures-01KYQ1HX, plan finalisé, implémentation à venir).
- Validé par : atrona8@gmail.com le 2026-07-29
- Niveau de détail : généralisé le 2026-08-05 à la demande de l'utilisateur
  (4 cas d'usage de haut niveau au lieu de 10) — le détail fin par mission
  n'a pas changé, voir les diagrammes locaux ci-dessus.
