# Data Model: Entretiens à venir

## Entité existante réutilisée (aucune modification de son schéma)

### Candidature (existant)

Aucun nouveau champ requis sur `Candidature` elle-même — la relation vers
`Entretien` est portée par la nouvelle table (FK), symétrique à
`StatutHistorique`. L'effet de bord FR-004 passe par le service existant
`changerStatut`, qui écrit déjà dans `statutActif` et `StatutHistorique`.

## Nouvelle entité

### Entretien (nouveau)

| Champ | Type | Obligatoire | Notes |
|---|---|---|---|
| `id` | `Int` (autoincrement, PK) | — | |
| `candidatureId` | `Int` (FK → Candidature) | Oui | Relation `Candidature.entretiens Entretien[]` |
| `dateHeure` | `DateTime` | Oui | Date/heure de l'entretien (FR-001) ; référence pour le tri (FR-005) et le filtre "à venir" (FR-008) |
| `mode` | `ModeEntretien` (enum: `VISIO`, `PRESENTIEL`) | Oui | FR-002 |
| `lien` | `String?` | Oui si `mode = VISIO`, sinon absent | Texte libre, aucune validation de format (C-004) |
| `adresse` | `String?` | Oui si `mode = PRESENTIEL`, sinon absent | Texte libre, aucune validation de format (C-004) |
| `creeLe` | `DateTime` (default now) | — | Horodatage de création, cohérent avec le reste du schéma |

**Invariant appliqué au niveau service** (pas seulement au niveau schéma,
voir `research.md`) :
- Si `mode === "VISIO"` : `lien` doit être renseigné, `adresse` doit être
  `null`/absent.
- Si `mode === "PRESENTIEL"` : `adresse` doit être renseignée, `lien` doit
  être `null`/absent.
- Toute tentative de création/modification violant cette règle est rejetée
  avant écriture (FR-002, edge case du spec).

## Requêtes dérivées (non stockées)

### Liste "entretiens à venir" (FR-005, FR-006, FR-008)

Requête : `Entretien` où `dateHeure > maintenant`, triée par `dateHeure`
croissant, avec la `Candidature` associée jointe (pour `entreprise`/`poste`).
Aucune valeur dérivée persistée — recalculée à chaque chargement de la page
`/entretiens`, cohérent avec l'approche déjà adoptée dans la mission Relances
pour les valeurs dérivées à l'affichage.

### Entretiens d'une candidature (FR-007)

Requête : `Entretien` où `candidatureId = X`, tous (passés et à venir),
triés par `dateHeure` — utilisée par la section entretiens du détail de
candidature.
