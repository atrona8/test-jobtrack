# Data Model: Relances automatiques

## Entités existantes réutilisées (aucune modification de schéma)

Cette mission ne modifie pas `prisma/schema.prisma` — aucune migration n'est
nécessaire (C-003). Elle lit uniquement les données déjà produites par la
mission Candidatures :

### Candidature (existant)

| Champ | Type | Utilisé pour |
|---|---|---|
| `statutActif` | `Statut` | FR-003 : ne considérer "à relancer" que si `statutActif === CANDIDATURE_ENVOYEE` |
| `historique` | `StatutHistorique[]` | FR-001 : retrouver la date du dernier passage à `CANDIDATURE_ENVOYEE` |

### StatutHistorique (existant)

| Champ | Type | Utilisé pour |
|---|---|---|
| `statut` | `Statut` | Filtrer les entrées où `statut === CANDIDATURE_ENVOYEE` |
| `changeLe` | `DateTime` | Date de référence pour le calcul des 10 jours (FR-001, FR-002) |

## Valeur dérivée (non persistée)

### `RelanceInfo` (nouveau type, calculé, jamais stocké en base)

```ts
interface RelanceInfo {
  aRelancer: boolean;      // FR-002, FR-003
  depuisLe: Date | null;   // date du dernier passage à CANDIDATURE_ENVOYEE ; null si jamais atteint (ne devrait pas arriver, cf. FR-003 mission Candidatures)
  joursEcoules: number | null;
}
```

**Règle de calcul** (FR-001, FR-002, FR-003) :

1. Si `candidature.statutActif !== "CANDIDATURE_ENVOYEE"` → `aRelancer: false`.
2. Sinon, trouver l'entrée `StatutHistorique` la plus récente où
   `statut === "CANDIDATURE_ENVOYEE"` (couvre le cas d'un retour manuel à ce
   statut — edge case du spec).
3. Calculer le nombre de jours calendaires pleins écoulés entre `changeLe` de
   cette entrée et maintenant.
4. `aRelancer: true` si et seulement si `joursEcoules > 10` (strictement, cf.
   FR-002 et l'edge case "seuil pile").

**Invariant** : `RelanceInfo` n'est jamais écrit en base — recalculé à chaque
rendu de page (cf. `research.md`, décision "Calcul dérivé à l'affichage").
