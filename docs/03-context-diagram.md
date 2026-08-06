# Diagramme de contexte statique

> Statut de complétude : voir `06-docs-status.md`. Notation C4 "Contexte" (niveau 1),
> supportée nativement par Mermaid (`C4Context`).

## Vue d'ensemble

```mermaid
C4Context
    title Contexte système — JobTrack

    Person(chercheur, "Chercheur d'emploi", "Ajoute et suit ses candidatures, gère ses relances et ses entretiens — un compte par chercheur, données isolées entre comptes")

    System(systeme, "JobTrack", "Suivi de candidatures d'emploi, multi-comptes (multi-tenant)")

    Rel(chercheur, systeme, "Utilise", "HTTPS (web responsive, mobile + desktop)")
```

Aucun système externe : toute la saisie est manuelle, pas d'API tierce, pas
d'intégration email, pas d'import LinkedIn (voir `01-product-overview.md`
section Hors périmètre). Depuis la mission
gateway-multitenant-loadbalancing-01KZ91KN, le système admet plusieurs
comptes (chacun avec ses propres données, isolées des autres) — ce reste un
changement interne à `JobTrack` : aucun nouvel acteur ni système externe
n'apparaît au niveau contexte, "Chercheur d'emploi" désigne toujours le même
rôle, désormais instancié par compte plutôt qu'un utilisateur unique global.

## Acteurs et systèmes externes (tableau de référence)

| Acteur / système | Type | Rôle vis-à-vis du système |
|---|---|---|
| Chercheur d'emploi | Personne | Un compte par chercheur (multi-tenant depuis gateway-multitenant-loadbalancing-01KZ91KN — mono-utilisateur *par compte*, plusieurs comptes possibles) |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé malgré l'absence de système externe.
- Complet au vu des systèmes externes réellement intégrés à ce jour ? Oui — toujours aucun système externe ; le passage au multi-comptes (gateway-multitenant-loadbalancing-01KZ91KN) reste interne au système `JobTrack`, sans impact sur ce diagramme au-delà de la description du rôle.
- Validé par : atrona8@gmail.com le 2026-08-06
