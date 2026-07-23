# Gabarit de documentation locale de mission

> À copier dans `kitty-specs/NNN-slug/docs/` et à découper en 3 fichiers séparés :
> `use-case.md`, `architecture-notes.md`, `sequence.md`. Rempli par l'Agent
> Documentaliste juste après `/spec-kitty.plan`, affiné après merge.

---
## FICHIER : use-case.md

# Cas d'usage — mission [NNN-slug]

## Cas d'usage propres à cette mission
```mermaid
flowchart LR
    Acteur([Acteur])
    UC1((Cas d'usage 1))
    UC2((Cas d'usage 2))
    Acteur --> UC1
    Acteur --> UC2
```

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, section "[nom du domaine]"

## Nécessaire pour cette mission ? [Oui/Non + justification]
## Complet ? [Oui/Non + ce qui manque]
## Validé par : [nom] le [date]

---
## FICHIER : architecture-notes.md

# Notes d'architecture — mission [NNN-slug]

## Composant(s) introduit(s) ou modifié(s) par cette mission
- [Nom du conteneur/service] : [rôle, technologie]

## Décisions d'architecture prises dans cette mission
| Décision | Justification | Alternative envisagée |
|---|---|---|
| | | |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables"

## Nécessaire pour cette mission ? [Oui/Non + justification]
## Complet ? [Oui/Non + ce qui manque]
## Validé par : [nom] le [date]

---
## FICHIER : sequence.md

# Séquences — mission [NNN-slug]

## Flux internes propres à cette mission
```mermaid
sequenceDiagram
    participant A as [Composant A]
    participant B as [Composant B]
    A->>B: [action]
    B-->>A: [réponse]
```

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)
Voir `docs/05-sequence-diagrams.md`, flux : [nom du flux global concerné]

## Nécessaire pour cette mission ? [Oui/Non + justification — ex: mission CRUD
## triviale sans interaction inter-services peut légitimement répondre "Non"]
## Complet ? [Oui/Non + ce qui manque]
## Validé par : [nom] le [date]
