# Research: Entretiens à venir

Aucune inconnue technologique ne subsiste — la mission réutilise intégralement
la stack de la mission Candidatures. Ce document consigne les décisions de
conception issues de la discovery, pas des choix technologiques nouveaux.

## Decision: Réutiliser `changerStatut` pour l'effet de bord FR-004

- **Decision**: `entretien-service.ts::creerEntretien` appelle directement le
  `changerStatut(candidatureId, "ENTRETIEN_PLANIFIE")` déjà exporté par
  `candidature-service.ts` (mission Candidatures), plutôt que de réimplémenter
  la mise à jour de `statutActif` et l'écriture de `StatutHistorique`.
- **Rationale**: `changerStatut` est déjà transactionnel (mise à jour du
  statut + historisation atomique) et testé ; le dupliquer introduirait un
  second chemin de code pour la même invariant (FR-005 de la mission
  Candidatures : un historique jamais perdu).
- **Alternatives considered**: Réimplémenter la logique de changement de
  statut directement dans `entretien-service.ts` (rejeté — duplication et
  risque de divergence entre les deux chemins).

## Decision: Table dédiée `Entretien` plutôt qu'un champ JSON sur `Candidature`

- **Decision**: Nouvelle table `Entretien` avec relation vers `Candidature`
  (FK `candidatureId`), suivant le même pattern que `StatutHistorique`.
- **Rationale**: FR-003 exige plusieurs entretiens par candidature — une
  relation one-to-many est le choix naturel, cohérent avec le pattern déjà
  établi par `StatutHistorique` dans ce même projet. Permet aussi le tri/
  filtre efficace pour la page `/entretiens` (FR-005, FR-008) via une requête
  Prisma simple (`where: { dateHeure: { gt: now } }`).
- **Alternatives considered**: Champ JSON liste sur `Candidature` (rejeté —
  ne permettrait pas de requêter efficacement "tous les entretiens à venir
  tous candidatures confondus" sans charger et parser chaque candidature).

## Decision: Contrainte mode/lien/adresse appliquée au niveau service, pas seulement schéma

- **Decision**: Le schéma Prisma stocke `lien` et `adresse` comme des champs
  optionnels indépendants (Prisma ne peut pas exprimer nativement "l'un OU
  l'autre mais jamais les deux ni aucun"). La validation FR-002 (exactement
  un des deux, selon le mode) est appliquée dans `entretien-service.ts` avant
  toute écriture.
- **Rationale**: Cohérent avec la manière dont mission Candidatures gère déjà
  ses propres invariants (ex: FR-003 statut par défaut au niveau schéma,
  FR-006-009 transitions au niveau service) — les invariants inter-champs qui
  dépassent ce qu'une contrainte de colonne peut exprimer vivent dans le
  service.
- **Alternatives considered**: Deux tables séparées `EntretienVisio`/
  `EntretienPresentiel` (rejeté — sur-ingénierie pour une différence d'un
  seul champ, complexifierait la page `/entretiens` qui doit lister les deux
  types uniformément).

## Decision: Date/heure stockée en un seul champ `DateTime`

- **Decision**: Un unique champ `dateHeure: DateTime` (pas de date et heure
  séparées), suivant le pattern déjà utilisé pour `changeLe`/`creeLe` dans le
  schéma existant.
- **Rationale**: Simplifie le tri chronologique (FR-005) et le filtre "à
  venir" (FR-008) à une simple comparaison sur un seul champ ; cohérent avec
  le reste du schéma.
- **Alternatives considered**: Champs `date` + `heure` séparés (rejeté —
  complexifie le tri/filtre sans bénéfice fonctionnel, l'UI peut très bien
  présenter un unique input `datetime-local` à l'utilisateur).
