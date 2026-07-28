# Data Model: Archivage des candidatures

## Modification du modèle existant

### `Candidature` (mission candidatures-01KY7EF3) — champ ajouté

```prisma
model Candidature {
  // ... champs existants inchangés (id, entreprise, poste, dateCandidature,
  // lienOffre, salaireVise, notes, statutActif, creeLe, historique, entretiens)
  archivee Boolean @default(false)
}
```

- **Type**: `Boolean`, valeur par défaut `false` (migration additive, aucune
  candidature existante n'est affectée).
- **Indépendance** : `archivee` n'a aucune relation avec `statutActif` — les
  deux champs varient indépendamment (C-002 du spec). Une candidature à
  n'importe quel `Statut` peut avoir `archivee: true`.
- **Réversibilité** : passer de `true` à `false` (désarchivage) est une
  opération symétrique, sans effet secondaire sur les autres champs
  (NFR-002).

## Aucune nouvelle table, aucune nouvelle relation

Cette mission n'ajoute ni ne modifie `StatutHistorique` ni `Entretien` — ce
sont des dimensions indépendantes de l'archivage (C-001, C-002).

## Fonctions de service ajoutées (`src/lib/candidature-service.ts`)

```ts
/**
 * Marks a candidature as archived (FR-001, FR-002). Touches only the
 * `archivee` field — never statutActif, historique, or entretiens.
 */
async function archiverCandidature(id: number): Promise<Candidature>;

/**
 * Reverses archiverCandidature (FR-006). Symmetric operation.
 */
async function desarchiverCandidature(id: number): Promise<Candidature>;
```

`listerCandidatures` (existante) gagne un paramètre optionnel :

```ts
interface ListerCandidaturesOptions {
  archivee?: boolean; // undefined = comportement actuel (toutes) ; utilisé par la route pour filtrer
}

async function listerCandidatures(
  options?: ListerCandidaturesOptions
): Promise<CandidatureAvecHistorique[]>;
```

## Extension de `dashboard-service.ts` (mission tableau-de-bord-01KYJ716)

`compterCandidaturesActives` (existante) exclut désormais aussi les
candidatures archivées, en plus de `REFUSE`/`SANS_REPONSE` :

```ts
// Avant (tableau-de-bord-01KYJ716) :
// where: { statutActif: { notIn: STATUTS_INACTIFS } }

// Après (archivage-candidatures-01KYM5C6) :
where: { statutActif: { notIn: STATUTS_INACTIFS }, archivee: false }
```

Aucune autre fonction de `dashboard-service.ts` n'est modifiée (voir
research.md — décision confirmée avec l'utilisateur, périmètre restreint à
`candidaturesActives`, C-003 du spec).

## Invariant

`archivee` n'est jamais dérivé ni recalculé — c'est une valeur explicitement
positionnée par l'utilisateur via `archiverCandidature`/
`desarchiverCandidature`, jamais modifiée par un autre chemin de code (pas de
changement automatique lors d'un changement de statut, contrairement à la
relation entretien→statut de la mission Entretiens).
