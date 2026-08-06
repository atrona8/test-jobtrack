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

    UC0(("Créer un compte<br/>et se connecter"))
    UC1(["Gérer ses candidatures<br/>(ajouter, suivre le statut et l'historique, archiver, rechercher / filtrer)"])
    UC2((Suivre ses relances))
    UC3(["Gérer ses entretiens<br/>(ajouter / modifier / supprimer, consulter à venir)"])
    UC4(["Consulter le tableau de bord<br/>(vue d'ensemble et vue Aujourd'hui)"])

    Chercheur --> UC0
    Chercheur --> UC1
    Chercheur --> UC2
    Chercheur --> UC3
    Chercheur --> UC4

    UC1 -.include.-> UC0
    UC2 -.include.-> UC0
    UC3 -.include.-> UC0
    UC4 -.include.-> UC0
    UC4 -.include.-> UC2
    UC4 -.include.-> UC3
```

UC0 (créer un compte / se connecter) est un préalable à tous les autres cas
d'usage depuis la mission gateway-multitenant-loadbalancing-01KZ91KN — chaque
donnée (candidature, entretien, tableau de bord) est désormais rattachée à un
compte utilisateur, plutôt qu'à un jeu de données global partagé.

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
| recherche-filtre-candidatures-01KYQ1HX (mergée) | UC1 Gérer ses candidatures (recherche/filtre) | `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/use-case.md` |
| gateway-multitenant-loadbalancing-01KZ91KN (mergée) | UC0 Créer un compte et se connecter | `kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/docs/use-case.md` |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — l'application admet désormais plusieurs
  comptes (mission gateway-multitenant-loadbalancing-01KZ91KN), le diagramme
  reste pertinent même si le rôle "Chercheur d'emploi" (un par compte) ne
  change pas de nature.
- Complet au vu des missions mergées à ce jour ? Oui — les 7 missions
  fonctionnelles (candidatures, relances, entretiens, tableau de bord,
  archivage, recherche/filtre, gateway-multitenant-loadbalancing) sont toutes
  mergées et couvertes (UC0-UC4).
- Validé par : atrona8@gmail.com le 2026-08-06
- Niveau de détail : généralisé le 2026-08-05 à la demande de l'utilisateur
  (4 cas d'usage de haut niveau au lieu de 10) — le détail fin par mission
  n'a pas changé, voir les diagrammes locaux ci-dessus. UC0 ajouté le
  2026-08-06 suite à la mission gateway-multitenant-loadbalancing-01KZ91KN.
