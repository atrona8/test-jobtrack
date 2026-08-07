# Cas d'usage — mission relances-candidatures-01KYHV1Q

## Cas d'usage propres à cette mission

![Cas d'usage — relances-candidatures-01KYHV1Q](assets/use-case.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/relances-candidatures-01KYHV1Q/docs/assets/use-case.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC4((Voir les candidatures à relancer))
    Chercheur --> UC4
```

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC2 Suivre ses
relances — UC4 ci-dessus est l'ID détaillé propre à cette mission dans
l'ancienne nomenclature globale à 10 cas d'usage, généralisée à 4 le
2026-08-05 (référence corrigée le 2026-08-07).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-004/FR-005 du spec.
## Complet ? Oui — mission mergée, UC4 implémenté et vérifié (voir architecture-notes.md pour l'écart d'implémentation découvert et corrigé en review).
## Validé par : atrona8@gmail.com le 2026-07-27
