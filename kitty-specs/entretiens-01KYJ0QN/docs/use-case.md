# Cas d'usage — mission entretiens-01KYJ0QN

## Cas d'usage propres à cette mission

![Cas d'usage — entretiens-01KYJ0QN](assets/use-case.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/entretiens-01KYJ0QN/docs/assets/use-case.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC5((Consulter les entretiens à venir))
    UC9((Ajouter/modifier/supprimer un entretien))
    Chercheur --> UC5
    Chercheur --> UC9
    UC9 -.include.-> UC2
    UC2((Faire évoluer le statut d'une candidature))
```

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC3 Gérer ses
entretiens (et introduit une extension d'UC1 Gérer ses candidatures : l'ajout
d'un entretien déclenche automatiquement le changement de statut) — UC5/UC9
ci-dessus sont les ID détaillés propres à cette mission dans l'ancienne
nomenclature globale à 10 cas d'usage, généralisée à 4 le 2026-08-05
(référence corrigée le 2026-08-07).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-001 à FR-009 du spec.
## Complet ? Oui — mission mergée, UC5/UC9 implémentés et vérifiés (page `/entretiens`, gestion complète des entretiens depuis le détail candidature, effet de bord sur le statut).
## Validé par : atrona8@gmail.com le 2026-07-27
