# Data Model: Candidatures — ajout et suivi de statut

## Entité : Candidature

| Champ | Type | Obligatoire | Notes |
|---|---|---|---|
| id | identifiant unique | oui (généré) | |
| entreprise | texte | **oui** | Seul champ obligatoire avec `poste` (FR-001) |
| poste | texte | **oui** | Seul champ obligatoire avec `entreprise` (FR-001) |
| dateCandidature | date | non | Optionnelle à la création, complétable après coup (FR-002) |
| lienOffre | texte (URL libre) | non | Aucune validation de format imposée au-delà du caractère optionnel (Assumptions) |
| salaireVise | texte libre | non | Pas de format imposé (Assumptions) |
| notes | texte libre | non | |
| statutActif | enum (voir Statut) | oui (défaut) | Toujours exactement une valeur — invariant FR-005. Défaut à la création : `CANDIDATURE_ENVOYEE` (FR-003) |
| creeLe | date/heure | oui (généré) | Horodatage de création |

## Entité : StatutHistorique

| Champ | Type | Obligatoire | Notes |
|---|---|---|---|
| id | identifiant unique | oui (généré) | |
| candidatureId | référence → Candidature | oui | Relation N-1 vers la candidature concernée |
| statut | enum (voir Statut) | oui | Le statut atteint à ce changement |
| changeLe | date/heure | oui | Horodatage du changement (FR-008) |

**Invariant** : une ligne `StatutHistorique` n'est **jamais** modifiée ni
supprimée après création (FR-009 — append-only). Une candidature accumule une
séquence chronologique de ces lignes ; la première ligne correspond au statut
initial `CANDIDATURE_ENVOYEE` attribué à la création.

## Enum : Statut

Valeurs (FR-004) :

- `CANDIDATURE_ENVOYEE` (statut initial, non terminal)
- `REPONSE_RECUE` (non terminal)
- `ENTRETIEN_PLANIFIE` (non terminal)
- `ENTRETIEN_PASSE` (non terminal)
- `OFFRE_RECUE` (terminal)
- `REFUSE` (terminal)
- `SANS_REPONSE` (terminal)

## Relations

```
Candidature (1) ──── (N) StatutHistorique
```

## Règles de transition (state machine)

- Depuis un statut **non terminal** (`CANDIDATURE_ENVOYEE`, `REPONSE_RECUE`,
  `ENTRETIEN_PLANIFIE`, `ENTRETIEN_PASSE`), l'utilisateur peut transitionner
  vers **n'importe quel** autre statut, terminal ou non — aucun ordre strict
  n'est imposé (FR-007, décision confirmée : "n'importe quel statut
  intermédiaire vers un statut terminal").
- Aucune restriction de "retour en arrière" n'est appliquée : l'utilisateur
  peut corriger une erreur de saisie en repassant à un statut déjà occupé
  (voir Assumptions du spec).
- Chaque transition, quelle qu'elle soit, DOIT créer une nouvelle ligne
  `StatutHistorique` et mettre à jour `Candidature.statutActif` dans la même
  transaction (voir `research.md` — atomicité).

## Règles de validation

- `entreprise` et `poste` : non vides, seuls champs requis à la création.
- Tous les autres champs de `Candidature` : optionnels, aucune contrainte de
  format au-delà de leur présence/absence.
- `statutActif` : doit toujours être une des 7 valeurs de l'enum `Statut` —
  jamais nul, jamais une valeur hors énumération.
