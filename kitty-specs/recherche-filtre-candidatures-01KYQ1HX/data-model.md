# Data Model: Recherche et filtre des candidatures

## Aucune modification du modèle de données

Cette mission ne touche pas `prisma/schema.prisma` ni aucune table : le
filtrage porte sur des champs déjà existants (`entreprise`, `statutActif`,
`dateCandidature`) et s'exécute côté client sur les données déjà chargées
par la route existante `GET /api/candidatures`.

## Contrat interne — module `src/lib/candidature-filters.ts` (nouveau)

Pas de contrat HTTP (aucune route ajoutée/modifiée) — le contrat pertinent
ici est la signature de la fonction pure de filtrage.

```ts
export interface FiltresCandidature {
  recherche: string;           // texte libre, comparé à `entreprise` (contains, insensible à la casse, trim)
  statuts: Statut[];           // ensemble de statuts cochés ; [] = aucune restriction (tous passent)
  dateDebut: string | null;    // "YYYY-MM-DD" ou null ; borne incluse
  dateFin: string | null;      // "YYYY-MM-DD" ou null ; borne incluse
}

export function filtrerCandidatures(
  candidatures: CandidatureAvecHistorique[],
  filtres: FiltresCandidature
): CandidatureAvecHistorique[];
```

### Règles de filtrage (FR-001 à FR-004, FR-006)

1. **Entreprise** (FR-001) : si `filtres.recherche.trim()` est non vide, ne
   conserve que les candidatures dont `entreprise` contient cette chaîne,
   comparaison insensible à la casse. Chaîne vide ou uniquement des espaces
   = pas de filtre appliqué sur ce critère.
2. **Statut** (FR-002) : si `filtres.statuts` est non vide, ne conserve que
   les candidatures dont `statutActif` appartient à cet ensemble (union
   entre statuts cochés). Ensemble vide = pas de filtre appliqué sur ce
   critère (tous les statuts passent).
3. **Plage de dates** (FR-003) : si `filtres.dateDebut` et/ou
   `filtres.dateFin` sont renseignés, ne conserve que les candidatures dont
   `dateCandidature` n'est pas `null` ET tombe dans l'intervalle défini
   (bornes incluses, comparaison sur la date seule). Une candidature sans
   `dateCandidature` est exclue dès qu'au moins une des deux bornes est
   active. Une plage inversée (`dateFin < dateDebut`) ne peut être satisfaite
   par aucune candidature — résultat vide, pas d'erreur levée.
4. **Combinaison** (FR-004, FR-006) : les trois critères ci-dessus
   s'appliquent en ET (intersection) — une candidature doit satisfaire tous
   les critères actifs simultanément. Aucun critère actif = la fonction
   renvoie la liste d'entrée inchangée (identité).

### Invariant

`filtrerCandidatures` est une fonction pure : mêmes entrées ⇒ mêmes sorties,
aucun effet de bord, aucun appel réseau ni accès à `prisma`. Elle ne modifie
jamais le tableau `candidatures` reçu en entrée (retourne un nouveau tableau
filtré).

## État local du composant (`src/app/candidatures/page.tsx`)

Le composant maintient l'état des filtres (`FiltresCandidature`) séparément
de l'état de la vue actives/archivées existant (toggle de la mission
archivage) — les deux états sont indépendants et se combinent : la vue
détermine QUELLES candidatures sont chargées depuis l'API, les filtres
déterminent lesquelles, parmi celles déjà chargées, sont affichées.
