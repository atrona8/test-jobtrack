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
    Chercheur([Chercheur d'emploi])

    UC1((Ajouter une candidature))
    UC2((Faire évoluer le statut d'une candidature))
    UC3((Consulter l'historique des statuts))
    UC4((Voir les candidatures à relancer))
    UC5((Consulter les entretiens à venir))
    UC6((Consulter le tableau de bord))
    UC7((Archiver une candidature))
    UC8((Rechercher / filtrer les candidatures))
    UC9((Ajouter / modifier / supprimer un entretien))
    UC10((Consulter la vue Aujourd'hui))

    Chercheur --> UC1
    Chercheur --> UC2
    Chercheur --> UC3
    Chercheur --> UC4
    Chercheur --> UC5
    Chercheur --> UC6
    Chercheur --> UC7
    Chercheur --> UC8
    Chercheur --> UC9
    Chercheur --> UC10

    UC2 -.include.-> UC3
    UC6 -.include.-> UC4
    UC6 -.include.-> UC5
    UC9 -.include.-> UC2
    UC10 -.include.-> UC4
    UC10 -.include.-> UC5
```

## Détail par mission

| Mission | Cas d'usage propres | Lien vers détail local |
|---|---|---|
| candidatures-01KY7EF3 (mergée) | UC1 Ajouter une candidature, UC2 Faire évoluer le statut, UC3 Consulter l'historique | `kitty-specs/candidatures-01KY7EF3/docs/use-case.md` |
| relances-candidatures-01KYHV1Q (mergée) | UC4 Voir les candidatures à relancer | `kitty-specs/relances-candidatures-01KYHV1Q/docs/use-case.md` |
| entretiens-01KYJ0QN (mergée) | UC5 Consulter les entretiens à venir, UC9 Ajouter/modifier/supprimer un entretien | `kitty-specs/entretiens-01KYJ0QN/docs/use-case.md` |
| tableau-de-bord-01KYJ716 (mergée) | UC6 Consulter le tableau de bord, UC10 Consulter la vue Aujourd'hui | `kitty-specs/tableau-de-bord-01KYJ716/docs/use-case.md` |
| archivage-candidatures-01KYM5C6 (mergée) | UC7 Archiver une candidature (archiver/désarchiver/consulter les archivées) | `kitty-specs/archivage-candidatures-01KYM5C6/docs/use-case.md` |
| recherche-filtre-candidatures-01KYQ1HX (en cours — plan finalisé) | UC8 Rechercher/filtrer les candidatures | `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/use-case.md` |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé malgré un seul acteur en v1.
- Complet au vu des missions mergées à ce jour ? Partiel — candidatures-01KY7EF3, relances-candidatures-01KYHV1Q, entretiens-01KYJ0QN, tableau-de-bord-01KYJ716 et archivage-candidatures-01KYM5C6 mergées et couvertes (UC1-UC7, UC9-UC10) ; UC8 (Recherche/filtre) planifiée, mission en cours (recherche-filtre-candidatures-01KYQ1HX, plan finalisé, implémentation à venir).
- Validé par : atrona8@gmail.com le 2026-07-29
