# Diagramme d'architecture globale

> Statut de complétude : voir `06-docs-status.md`. Notation C4 "Conteneur"
> (niveau 2), supportée nativement par Mermaid (`C4Container`).
>
> Aucune mission n'a encore été planifiée/implémentée à date d'initialisation.
> Aucune stack n'est imposée par le PRD (« rien d'imposé côté stack, c'est un
> projet perso donc libre choix »). Le schéma ci-dessous est donc un
> **placeholder générique**, pas une décision d'architecture — à remplacer par
> le skill de maintenance dès que la première mission sera planifiée
> (`/spec-kitty.plan`).

## Vue d'ensemble (synthèse de toutes les missions mergées)

```mermaid
C4Container
    title Architecture globale — JobTrack (placeholder, aucune mission mergée à date)

    Person(chercheur, "Chercheur d'emploi")

    Container_Boundary(systeme, "JobTrack") {
        Container(ihm, "IHM Web", "[stack non décidé]", "Interface responsive mobile + desktop")
        Container(api, "API applicative", "[stack non décidé]", "Candidatures, statuts, relances, entretiens, tableau de bord")
        ContainerDb(db, "Base de données", "[stack non décidé]", "Candidatures, historique des statuts, entretiens")
    }

    Rel(chercheur, ihm, "Utilise", "HTTPS")
    Rel(ihm, api, "Appelle", "HTTPS/REST ou équivalent")
    Rel(api, db, "Lit/écrit")
```

Contrainte connue à respecter quel que soit le choix de stack : déploiement
simple (pas d'infrastructure compliquée) — voir `PRD.md` section 5.

## Détail par mission

| Mission | Conteneur(s) concerné(s) | Lien vers détail local |
|---|---|---|
| (à définir) | (à définir) | `kitty-specs/NNN-slug/docs/architecture-notes.md` |

## Décisions d'architecture notables
(Une ligne par décision structurante, avec la mission qui l'a motivée — évite de
devoir relire tout l'historique Git pour comprendre un choix)

| Décision | Justification | Mission source |
|---|---|---|
| (aucune décision prise à date) | | |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé même en placeholder tant qu'aucune stack n'est choisie.
- Complet au vu de tous les conteneurs réellement déployés à ce jour ? Non — placeholder générique, à affiner dès la première mission planifiée.
- Validé par : atrona8@gmail.com le 2026-07-23
