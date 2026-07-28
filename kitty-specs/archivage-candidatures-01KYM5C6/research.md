# Research: Archivage des candidatures

Aucune inconnue technologique ne subsiste — la mission étend la stack et les
modules déjà livrés. Ce document consigne les décisions de conception issues
de la discovery et de la planification.

## Decision: `archivee` comme champ booléen indépendant, pas une valeur de `Statut`

- **Decision**: Ajouter `archivee Boolean @default(false)` sur `Candidature`,
  distinct de l'enum `Statut` existant.
- **Rationale**: L'archivage est orthogonal au statut de workflow — une
  candidature "Refusé" archivée reste "Refusé" ; l'utilisateur peut vouloir
  archiver une candidature à n'importe quel statut (spec.md FR-002). Une
  valeur d'enum supplémentaire (`ARCHIVEE`) casserait cette indépendance et
  ferait perdre l'information du dernier statut réel.
- **Alternatives considered**: Ajouter `ARCHIVEE` comme 8e valeur de `Statut`
  (rejeté — perdrait le statut réel au moment de l'archivage, contredirait
  C-002 du spec) ; table séparée `CandidatureArchivee` (rejeté — complexité
  disproportionnée pour un simple indicateur, violerait C-001/C-003 en
  introduisant une nouvelle table pour une donnée qui est fondamentalement
  un attribut de la candidature).

## Decision: Filtre par requête sur la route `GET /api/candidatures` existante

- **Decision**: `GET /api/candidatures?archivee=true|false` (paramètre
  optionnel, défaut `false` = candidatures actives uniquement), plutôt qu'une
  nouvelle route de liste dédiée.
- **Rationale**: Confirmé en discovery de plan — la vue "Archivées" est un
  simple filtre de la même collection, pas une ressource distincte. Réutilise
  `listerCandidatures` (déjà testée) en lui ajoutant un paramètre de filtre
  optionnel plutôt que de dupliquer la logique de sérialisation/tri.
- **Alternatives considered**: Toggle purement côté client sur les données
  déjà chargées, l'API retournant systématiquement tout (rejeté par
  l'utilisateur en discovery — chargerait aussi les archivées par défaut,
  contredisant l'intention de "masquée par défaut" au niveau de la source de
  vérité, pas seulement de l'affichage).

## Decision: Route d'action dédiée `POST /api/candidatures/:id/archive`

- **Decision**: Une nouvelle route `POST /api/candidatures/:id/archive` avec
  un corps `{ archivee: boolean }`, suivant la même convention que
  `POST /api/candidatures/:id/statut` (action explicite nommée plutôt qu'un
  PATCH générique sur un champ).
- **Rationale**: Cohérence avec le pattern déjà établi et testé pour les
  actions qui changent un état binaire/discret de la candidature. Un PATCH
  générique via `mettreAJourCandidature` mélangerait cette action avec la
  mise à jour de champs de contenu (entreprise, poste, notes...), ce qui
  complique la distinction "action métier" vs "édition de formulaire" côté
  UI et logs.
- **Alternatives considered**: Étendre `PATCH /api/candidatures/:id`
  (`mettreAJourCandidature`) pour accepter `archivee` (rejeté — mélangerait
  une action métier binaire avec la mise à jour de champs de formulaire,
  moins lisible côté API et côté tests).

## Decision: Exclusion des archivées dans `dashboard-service.ts` limitée à `candidaturesActives`

- **Decision**: Seule `compterCandidaturesActives` (mission
  tableau-de-bord-01KYJ716) est modifiée pour exclure aussi `archivee: true`,
  en plus de `REFUSE`/`SANS_REPONSE` déjà exclus. `obtenirVueAujourdhui` et
  `compterEntretiensCetteSemaine` restent inchangés — une candidature
  archivée ayant un entretien à venir ou éligible à une relance continue d'y
  apparaître.
- **Rationale**: Confirmé explicitement avec l'utilisateur en discovery de
  plan (question directe posée sur ce point précis, après détection d'une
  incohérence entre une première rédaction du spec et C-003). C-003 limite
  le périmètre à `candidaturesActives` uniquement ; étendre le filtrage aux
  autres vues est une extension future explicite, pas un effet de bord
  implicite de cette mission.
- **Alternatives considered**: Filtrer aussi `obtenirVueAujourdhui` et
  `compterEntretiensCetteSemaine` sur `archivee` (rejeté par l'utilisateur —
  périmètre volontairement restreint pour cette mission ; pourrait être une
  mission de suivi si le besoin se confirme à l'usage).
