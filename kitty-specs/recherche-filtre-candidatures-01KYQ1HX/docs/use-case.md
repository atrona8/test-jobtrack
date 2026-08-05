# Cas d'usage — mission recherche-filtre-candidatures-01KYQ1HX

## Cas d'usage propres à cette mission

![Cas d'usage — recherche-filtre-candidatures-01KYQ1HX](assets/use-case.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/assets/use-case.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC8((Rechercher / filtrer les candidatures))
    Chercheur --> UC8
```

UC8 était déjà anticipé dans la synthèse globale depuis l'initialisation du
projet, jamais encore implémenté avant cette mission. Il couvre la recherche
par entreprise, le filtre par statut (multi-sélection) et le filtre par
plage de dates de candidature, tous combinables, à l'intérieur de la vue
actives/archivées existante (UC7, mission archivage-candidatures-01KYM5C6).

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC8 (Recherche /
filtrer les candidatures).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-001 à FR-004 et FR-006 du spec.
## Complet ? Partiel (plan uniquement) — sera vérifié/complété après implémentation et review (`/spec-kitty.review`), une fois l'implémentation réelle comparée au plan.
## Validé par : atrona8@gmail.com le 2026-07-29
