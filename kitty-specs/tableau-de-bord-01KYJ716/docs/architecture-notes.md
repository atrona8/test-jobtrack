# Notes d'architecture — mission tableau-de-bord-01KYJ716

## Composant(s) introduit(s) ou modifié(s) par cette mission
- Aucun nouveau conteneur — extension de l'application Next.js existante :
  nouveau service `src/lib/dashboard-service.ts` (lecture seule, agrège 3
  domaines existants), nouvelle route `src/app/api/tableau-de-bord/route.ts`,
  remplacement du placeholder `src/app/page.tsx` par le rendu du tableau de
  bord.

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| Service d'agrégation dédié (`dashboard-service.ts`) plutôt que d'étendre un service de domaine existant | Cette mission est une couche de lecture transverse à 3 domaines (candidatures, relances, entretiens) ; un module séparé évite de coupler ces domaines entre eux artificiellement | Ajouter les fonctions d'agrégation dans `candidature-service.ts` (rejeté — mélangerait un domaine métier avec une couche de présentation transverse) |
| Réutilisation directe de `estARelancer` (mission Relances) sans réimplémentation | Évite un second chemin de code pour le seuil des 10 jours, déjà testé et approuvé | Recalculer indépendamment dans le nouveau service (rejeté — risque de divergence si la règle change) |
| Aucune nouvelle table/migration — tout est calculé à la volée à chaque requête | Cohérent avec l'approche déjà adoptée pour les candidatures "à relancer" et les entretiens à venir (calcul dérivé, pas de valeur mise en cache) | Table de cache des métriques recalculée périodiquement (rejeté — complexité d'infrastructure non justifiée pour un usage personnel, contredirait C-003/NFR-002 du spec) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables" (pas de nouveau conteneur, décisions de conception ajoutées) ; `docs/05-sequence-diagrams.md`, implémentation réelle du flux "Consulter qu'est-ce que je dois faire aujourd'hui" (l'un des 2 flux critiques du PRD).

## Nécessaire pour cette mission ? Oui — cette mission complète le second flux critique du PRD, la décision de réutilisation mérite d'être tracée.
## Complet ? Partiel — reflète le plan (`plan.md`, `research.md`), pas encore le code implémenté ; à confirmer après `/spec-kitty.review`.
## Validé par : atrona8@gmail.com le 2026-07-27
