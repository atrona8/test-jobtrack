# Feature Specification: Recherche et filtre des candidatures

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-07-29

**Status**: Draft

**Input**: User description: "Permettre de rechercher/filtrer les candidatures par entreprise, par statut, ou par plage de dates."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rechercher par entreprise (Priority: P1)

Le chercheur d'emploi se souvient du nom d'une entreprise mais pas du poste
exact ni de la date, et veut la retrouver rapidement dans une liste qui
s'allonge au fil du temps.

**Why this priority**: C'est le cas d'usage le plus fréquent d'une recherche
(retrouver "cette boîte à qui j'ai postulé") — sans lui, le filtre ne répond
pas au besoin principal exprimé dans le PRD.

**Independent Test**: Peut être testé seul en créant plusieurs candidatures
avec des noms d'entreprise différents, en tapant une partie du nom dans le
champ de recherche, et en vérifiant que seules les candidatures correspondantes
restent affichées.

**Acceptance Scenarios**:

1. **Given** des candidatures pour "Acme Corp", "Beta Inc" et "Acme Software",
   **When** l'utilisateur tape "acme" dans le champ de recherche, **Then**
   seules "Acme Corp" et "Acme Software" restent affichées (recherche
   partielle, insensible à la casse).
2. **Given** un champ de recherche vide, **When** l'utilisateur efface le
   texte qu'il avait tapé, **Then** toutes les candidatures de la vue
   actuelle (actives ou archivées) réapparaissent.

---

### User Story 2 - Filtrer par statut (Priority: P1)

Le chercheur d'emploi veut voir uniquement les candidatures à un stade
particulier de son suivi — par exemple toutes celles en attente d'un
entretien, ou celles déjà refusées, éventuellement plusieurs statuts à la
fois (ex: "Entretien planifié" et "Entretien passé" ensemble).

**Why this priority**: Deuxième critère de filtre demandé explicitement par
le PRD ; complète la recherche par entreprise pour couvrir les deux angles
principaux de tri manuel qu'un tableur permettait auparavant.

**Independent Test**: Peut être testé seul en cochant un ou plusieurs statuts
dans le filtre et en vérifiant que seules les candidatures ayant l'un des
statuts cochés restent affichées.

**Acceptance Scenarios**:

1. **Given** des candidatures à plusieurs statuts différents, **When**
   l'utilisateur coche uniquement "Refusé", **Then** seules les candidatures
   au statut "Refusé" restent affichées.
2. **Given** le même jeu de candidatures, **When** l'utilisateur coche à la
   fois "Entretien planifié" et "Entretien passé", **Then** les candidatures
   ayant l'un ou l'autre de ces deux statuts restent affichées (union, pas
   intersection, entre statuts cochés).
3. **Given** un filtre de statut actif, **When** l'utilisateur décoche tous
   les statuts, **Then** le filtre de statut cesse de restreindre les
   résultats (aucun statut coché = tous les statuts).

---

### User Story 3 - Filtrer par plage de dates de candidature (Priority: P2)

Le chercheur d'emploi veut revoir les candidatures envoyées sur une période
précise — par exemple "tout ce que j'ai envoyé le mois dernier" avant de
faire un bilan.

**Why this priority**: Troisième critère demandé par le PRD ; utile pour des
bilans périodiques mais moins fréquent au quotidien que la recherche par
entreprise ou le filtre par statut.

**Independent Test**: Peut être testé seul en définissant une date de début
et/ou une date de fin et en vérifiant que seules les candidatures dont la
date de candidature tombe dans l'intervalle (bornes incluses) restent
affichées.

**Acceptance Scenarios**:

1. **Given** des candidatures avec des dates de candidature variées, **When**
   l'utilisateur définit uniquement une date de début, **Then** seules les
   candidatures dont la date de candidature est égale ou postérieure à cette
   date restent affichées.
2. **Given** le même jeu de candidatures, **When** l'utilisateur définit à la
   fois une date de début et une date de fin, **Then** seules les
   candidatures dont la date de candidature tombe dans cet intervalle
   (bornes incluses) restent affichées.
3. **Given** une candidature sans date de candidature renseignée (champ
   optionnel laissé vide), **When** un filtre de plage de dates est actif,
   **Then** cette candidature n'apparaît pas dans les résultats (elle ne peut
   pas être évaluée comme appartenant à l'intervalle).

---

### User Story 4 - Combiner les filtres et les réinitialiser (Priority: P2)

Le chercheur d'emploi veut croiser plusieurs critères à la fois (ex: "Acme"
+ statut "Refusé"), puis revenir facilement à la vue complète.

**Why this priority**: Rend les trois filtres réellement utiles ensemble
plutôt que de manière isolée, et évite de rester bloqué sur une vue
restreinte sans moyen simple d'en sortir.

**Independent Test**: Peut être testé seul en activant plusieurs filtres à la
fois puis en utilisant l'action de réinitialisation, en vérifiant à chaque
étape le jeu de résultats affiché.

**Acceptance Scenarios**:

1. **Given** une recherche par entreprise ET un filtre de statut actifs
   simultanément, **When** les deux critères sont appliqués, **Then** seules
   les candidatures satisfaisant les deux critères à la fois (intersection)
   restent affichées.
2. **Given** un ou plusieurs filtres actifs (entreprise, statut, dates),
   **When** l'utilisateur déclenche l'action "Réinitialiser les filtres",
   **Then** tous les filtres sont vidés et la liste complète de la vue
   actuelle (actives ou archivées) réapparaît immédiatement.

---

### Edge Cases

- Que se passe-t-il si aucune candidature ne correspond aux filtres actifs ?
  Un état vide explicite dédié ("Aucune candidature ne correspond à ces
  critères") s'affiche, distinct du message affiché quand la vue elle-même
  est vide (aucune candidature du tout).
- Que se passe-t-il si l'utilisateur bascule le toggle actives/archivées
  (mission archivage-candidatures-01KYM5C6) pendant que des filtres sont
  actifs ? Les filtres restent actifs et s'appliquent désormais à la nouvelle
  vue sélectionnée (le filtre ne réinitialise pas le toggle, et
  inversement).
- Que se passe-t-il si la date de fin saisie est antérieure à la date de
  début ? Aucune candidature ne peut satisfaire un intervalle vide/inversé :
  le résultat est simplement vide (pas d'erreur bloquante), cohérent avec le
  traitement générique "aucun résultat".
- Que se passe-t-il si le texte de recherche contient uniquement des
  espaces ? Traité comme un champ vide après recadrage (`trim`) — aucun
  filtre par entreprise n'est appliqué.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Le système DOIT permettre de rechercher les candidatures par entreprise, par correspondance partielle et insensible à la casse. | Proposed |
| FR-002 | Le système DOIT permettre de filtrer les candidatures par statut, avec sélection de plusieurs statuts simultanément (union des statuts cochés). | Proposed |
| FR-003 | Le système DOIT permettre de filtrer les candidatures par plage de dates sur la date de candidature, avec date de début et date de fin indépendamment optionnelles, bornes incluses. | Proposed |
| FR-004 | Les trois filtres (entreprise, statut, plage de dates) DOIVENT être combinables simultanément selon une logique ET (intersection des résultats de chaque filtre actif). | Proposed |
| FR-005 | Les filtres DOIVENT s'appliquer à l'intérieur de la vue actuellement affichée (actives ou archivées, toggle existant de la mission archivage) sans en changer la sélection. | Proposed |
| FR-006 | Le système DOIT permettre de réinitialiser tous les filtres actifs en une seule action, restaurant la liste complète de la vue actuelle. | Proposed |
| FR-007 | Le système DOIT afficher un état vide explicite et distinct quand des filtres actifs ne renvoient aucun résultat. | Proposed |
| FR-008 | Les filtres DOIVENT s'appliquer sans rechargement complet de la page. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | Les contrôles de filtre et la liste filtrée DOIVENT rester utilisables et responsives à la fois sur mobile (référence 375px) et desktop (référence 1440px), sans chevauchement ni scroll horizontal. | Proposed |
| NFR-002 | Le résultat filtré DOIT se mettre à jour en moins d'une seconde perçue après une modification de filtre, pour un volume de candidatures typique d'un usage personnel (jusqu'à quelques centaines d'entrées). | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | Le filtre porte uniquement sur l'entreprise, le statut, et la plage de dates de candidature — pas sur le poste ni sur d'autres champs (hors périmètre de cette mission, conforme au PRD). | Confirmed |
| C-002 | Cette mission ne modifie pas `dashboard-service.ts` ni aucun calcul du tableau de bord — le filtre est une vue de la liste uniquement, sans effet sur les compteurs globaux. | Confirmed |
| C-003 | Le filtre s'applique à l'intérieur de la vue actives/archivées déjà en place (mission archivage-candidatures-01KYM5C6) — il ne fusionne pas les deux vues et ne modifie pas le comportement du toggle existant. | Confirmed |

### Key Entities

- **Candidature** (existante) — aucune modification de modèle attendue ; le
  filtre porte sur des champs déjà présents (`entreprise`, `statutActif`,
  `dateCandidature`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% des candidatures dont le nom d'entreprise contient la
  chaîne recherchée (insensible à la casse) apparaissent dans les résultats,
  et 0% des candidatures ne la contenant pas n'y apparaissent.
- **SC-002**: Sélectionner un ensemble de statuts affiche exactement les
  candidatures ayant l'un de ces statuts (union), ni plus ni moins.
- **SC-003**: Une plage de dates affiche exactement les candidatures dont la
  date de candidature tombe dans l'intervalle donné (bornes incluses), à
  l'exclusion des candidatures sans date renseignée.
- **SC-004**: Combiner les trois filtres réduit le résultat à l'intersection
  exacte des trois critères actifs.
- **SC-005**: L'action de réinitialisation restaure, en une seule
  interaction, la liste complète de la vue actuelle (actives ou archivées).

## Assumptions

- La recherche par entreprise est une correspondance "contient" (substring),
  insensible à la casse — pas de recherche floue/tolérante aux fautes de
  frappe, cohérent avec la simplicité attendue d'un outil mono-utilisateur.
- Le filtre par statut est un multi-sélection (cases à cocher), confirmé
  explicitement par l'utilisateur en discovery — pas un simple menu
  déroulant à choix unique.
- Le filtre s'applique dans la vue actuellement affichée (actives OU
  archivées selon le toggle existant), confirmé explicitement par
  l'utilisateur — il ne cherche pas across les deux vues à la fois.
- Le poste n'est volontairement pas un critère de filtre dans cette mission
  (le PRD et l'invocation ne mentionnent que entreprise/statut/dates) ; une
  extension future resterait possible mais n'est pas anticipée ici (voir
  C-001).
