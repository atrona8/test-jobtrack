# Cas d'usage — mission tableau-de-bord-01KYJ716

## Cas d'usage propres à cette mission

![Cas d'usage — tableau-de-bord-01KYJ716](assets/use-case.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/tableau-de-bord-01KYJ716/docs/assets/use-case.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC6((Consulter le tableau de bord))
    UC10((Consulter la vue Aujourd'hui))
    Chercheur --> UC6
    Chercheur --> UC10
    UC6 -.include.-> UC4
    UC6 -.include.-> UC5
    UC4((Voir les candidatures à relancer))
    UC5((Consulter les entretiens à venir))
```

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC4 Consulter le
tableau de bord (agrège UC2 Suivre ses relances et UC3 Gérer ses entretiens
sans les réimplémenter) — UC6/UC10 ci-dessus sont les ID détaillés propres à
cette mission dans l'ancienne nomenclature globale à 10 cas d'usage,
généralisée à 4 le 2026-08-05 (référence corrigée le 2026-08-07).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-001 à FR-008 du spec.
## Complet ? Oui — mission mergée et vérifiée (60/60 tests, `tsc --noEmit`, `npm run build` passants) ; UC6 et UC10 implémentés conformément au plan, aucun écart.
## Validé par : atrona8@gmail.com le 2026-07-28
