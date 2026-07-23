# Diagramme de contexte statique

> Statut de complétude : voir `06-docs-status.md`. Notation C4 "Contexte" (niveau 1),
> supportée nativement par Mermaid (`C4Context`).

## Vue d'ensemble

```mermaid
C4Context
    title Contexte système — JobTrack

    Person(chercheur, "Chercheur d'emploi", "Ajoute et suit ses candidatures, gère ses relances et ses entretiens")

    System(systeme, "JobTrack", "Suivi de candidatures d'emploi, mono-utilisateur")

    Rel(chercheur, systeme, "Utilise", "HTTPS (web responsive, mobile + desktop)")
```

Aucun système externe en v1 : toute la saisie est manuelle, pas d'API tierce,
pas d'intégration email, pas d'import LinkedIn (voir `01-product-overview.md`
section Hors périmètre).

## Acteurs et systèmes externes (tableau de référence)

| Acteur / système | Type | Rôle vis-à-vis du système |
|---|---|---|
| Chercheur d'emploi | Personne | Utilisateur unique (v1 mono-utilisateur) |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé malgré l'absence de système externe en v1.
- Complet au vu des systèmes externes réellement intégrés à ce jour ? Oui — aucun système externe en v1, le diagramme reflète fidèlement cet état.
- Validé par : atrona8@gmail.com le 2026-07-23
