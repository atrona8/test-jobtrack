# Data Model: Tableau de bord et vue Aujourd'hui

## Entités existantes réutilisées (aucune modification de schéma)

Cette mission ne modifie pas `prisma/schema.prisma` — aucune migration
n'est nécessaire (C-003 du spec). Elle lit uniquement :

- `Candidature` (`statutActif`, `dateCandidature`, `creeLe`, `entreprise`,
  `poste`, `historique`) — mission Candidatures.
- `StatutHistorique` (`statut`, `changeLe`) — mission Candidatures.
- `Entretien` (`dateHeure`, `candidatureId`) — mission Entretiens.

Et réutilise les fonctions déjà livrées :
- `estARelancer(candidature)` — `src/app/candidatures/_lib/relance.ts` (mission Relances).

## Valeur dérivée (non persistée)

### `TableauDeBord` (nouveau type, calculé, jamais stocké en base)

```ts
interface TableauDeBord {
  candidaturesActives: number;
  tauxReponse: {
    periodeJours: 7 | 30 | 90;
    numerateur: number;      // candidatures "avec réponse" sur la période
    denominateur: number;    // candidatures "envoyées" sur la période
    valeur: number | null;   // numerateur/denominateur, ou null si denominateur === 0
  };
  entretiensCetteSemaine: number;
  aujourdhui: {
    candidaturesARelancer: Array<{ id: number; entreprise: string; poste: string }>;
    entretiensDuJour: Array<{ id: number; candidatureId: number; entreprise: string; poste: string; dateHeure: Date; mode: string }>;
  };
}
```

**Règles de calcul**:

1. `candidaturesActives` (FR-001) : `count(Candidature where statutActif NOT IN (REFUSE, SANS_REPONSE))`.
2. `tauxReponse.denominateur` (FR-004) : `count(Candidature where (dateCandidature ?? creeLe) dans [maintenant - periodeJours, maintenant])`.
3. `tauxReponse.numerateur` (FR-002, FR-003) : parmi ce sous-ensemble, celles dont `historique` contient au moins une entrée `statut !== CANDIDATURE_ENVOYEE`.
4. `tauxReponse.valeur` : `numerateur / denominateur` si `denominateur > 0`, sinon `null` (edge case du spec — jamais de division par zéro exposée).
5. `entretiensCetteSemaine` (FR-006) : `count(Entretien where dateHeure entre lundi 00:00 et dimanche 23:59:59 de la semaine ISO en cours)`.
6. `aujourdhui.candidaturesARelancer` (FR-007) : toutes les candidatures pour lesquelles `estARelancer(candidature) === true` (réutilise WP01/WP02 de la mission Relances tel quel).
7. `aujourdhui.entretiensDuJour` (FR-007) : `Entretien where date(dateHeure) === date(maintenant)` (comparaison de date seule, indépendante de l'heure — voir Assumptions du spec).

**Invariant** : `TableauDeBord` n'est jamais écrit en base — recalculé à
chaque requête `GET /api/tableau-de-bord`, cohérent avec NFR-002 et
l'approche déjà adoptée pour les candidatures "à relancer" (mission
Relances) et les entretiens à venir (mission Entretiens).
