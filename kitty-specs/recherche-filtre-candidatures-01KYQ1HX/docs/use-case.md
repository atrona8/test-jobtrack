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
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC1 Gérer ses
candidatures (recherche/filtre) — UC8 ci-dessus est l'ID détaillé propre à
cette mission dans l'ancienne nomenclature globale à 10 cas d'usage,
généralisée à 4 le 2026-08-05 (référence corrigée le 2026-08-07, voir
`EVALUATION-skill-gestion-docs.md` §2.2/§4).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-001 à FR-004 et FR-006 du spec.
## Complet ? Oui — mission mergée et vérifiée (95/95 tests, `tsc --noEmit`, `npm run build` passants) ; implémentation conforme au plan, aucun écart (voir `spec-kitty-mission-review` et `docs/06-docs-status.md`).
## Validé par : atrona8@gmail.com le 2026-08-07
