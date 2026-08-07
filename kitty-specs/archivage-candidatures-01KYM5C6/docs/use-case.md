# Cas d'usage — mission archivage-candidatures-01KYM5C6

## Cas d'usage propres à cette mission

![Cas d'usage — archivage-candidatures-01KYM5C6](assets/use-case.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/archivage-candidatures-01KYM5C6/docs/assets/use-case.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC7((Archiver une candidature))
    Chercheur --> UC7
    UC7 -.include.-> UC2
    UC2((Faire évoluer le statut d'une candidature))
```

Bundle sous UC7 (déjà anticipé dans la synthèse globale) : archiver, consulter
les candidatures archivées, et désarchiver — trois actions sur la même
dimension "archivage", suivant le même principe de regroupement que UC9
(Ajouter/modifier/supprimer un entretien).

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC1 Gérer ses
candidatures (archivage) — UC7 ci-dessus est l'ID détaillé propre à cette
mission dans l'ancienne nomenclature globale à 10 cas d'usage, généralisée à
4 le 2026-08-05 (référence corrigée le 2026-08-07).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-001 à FR-008 du spec.
## Complet ? Oui — mission mergée et vérifiée (81/81 tests, `tsc --noEmit`, `npm run build` passants, vérification fonctionnelle bout en bout via l'API réelle) ; UC7 implémenté conformément au plan, aucun écart.
## Validé par : atrona8@gmail.com le 2026-07-28
