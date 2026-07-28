# Feature Specification: Archivage des candidatures

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-07-28

**Status**: Draft

**Input**: User description: "Permettre d'archiver une candidature (refusée ou abandonnée) sans la supprimer, afin de garder l'historique complet pour analyser plus tard pourquoi ça n'a pas marché. Une candidature archivée n'est plus comptée comme 'candidature active'."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Archiver une candidature terminée (Priority: P1)

Le chercheur d'emploi a une candidature refusée ou abandonnée qui n'a plus
d'action à mener. Il veut la retirer de sa liste principale sans perdre
l'historique, pour garder son espace de travail lisible.

**Why this priority**: C'est l'objectif central de la mission — sans cette
action, la liste continue de s'encombrer de dossiers clos (le problème que
le PRD identifie explicitement : "le tableur devient illisible après ~20
lignes").

**Independent Test**: Peut être testé seul en créant une candidature, en
l'archivant depuis la liste ou le détail, et en vérifiant qu'elle disparaît
de la liste principale tout en restant accessible et intacte (historique
complet) ailleurs.

**Acceptance Scenarios**:

1. **Given** une candidature au statut "Refusé", **When** l'utilisateur clique
   sur "Archiver" depuis la liste principale, **Then** la candidature
   disparaît immédiatement de la liste principale sans rechargement complet
   de la page.
2. **Given** une candidature affichée en détail, **When** l'utilisateur
   clique sur "Archiver", **Then** la candidature est marquée archivée et
   l'action est reflétée dans l'interface sans perte des données existantes
   (entreprise, poste, historique de statuts, entretiens).
3. **Given** une candidature à n'importe quel statut (y compris "Candidature
   envoyée" ou "Entretien planifié"), **When** l'utilisateur choisit de
   l'archiver, **Then** l'action réussit — l'archivage n'est pas restreint
   à un sous-ensemble de statuts (l'utilisateur reste seul juge de ce qui
   est "terminé" pour lui).

---

### User Story 2 - Consulter les candidatures archivées (Priority: P1)

Le chercheur d'emploi veut, de temps en temps, revoir une candidature qu'il a
archivée — par exemple pour se souvenir de ce qui n'a pas fonctionné avant un
entretien similaire.

**Why this priority**: Sans cette vue, l'archivage équivaudrait à une
suppression déguisée — le PRD est explicite sur le fait de "garder
l'historique complet pour analyser plus tard".

**Independent Test**: Peut être testé seul en archivant une candidature puis
en la retrouvant via un filtre/onglet dédié, avec toutes ses données intactes
et consultables comme n'importe quelle autre candidature.

**Acceptance Scenarios**:

1. **Given** une ou plusieurs candidatures archivées, **When** l'utilisateur
   ouvre le filtre/onglet "Archivées" de la liste, **Then** il voit
   exactement les candidatures archivées (et aucune candidature active).
2. **Given** une candidature archivée, **When** l'utilisateur ouvre sa page
   de détail, **Then** il voit toutes les informations habituelles
   (entreprise, poste, statut, historique complet, entretiens) exactement
   comme pour une candidature active, plus une indication claire qu'elle est
   archivée.

---

### User Story 3 - Désarchiver une candidature (Priority: P2)

Le chercheur d'emploi a archivé une candidature par erreur, ou une
candidature classée sans réponse reçoit finalement une relance qui aboutit —
il veut la remettre dans son suivi actif.

**Why this priority**: Complète l'archivage en le rendant sans risque
(réversible), mais n'est pas bloquant pour la valeur principale de la
mission (US1 et US2 suffisent pour l'objectif "garder l'historique sans
encombrer la liste").

**Independent Test**: Peut être testé seul en désarchivant une candidature
archivée et en vérifiant qu'elle réapparaît dans la liste principale et
redevient comptée comme active, sans perte de données.

**Acceptance Scenarios**:

1. **Given** une candidature archivée consultée depuis le filtre "Archivées"
   ou sa page de détail, **When** l'utilisateur clique sur "Désarchiver",
   **Then** la candidature réapparaît immédiatement dans la liste principale
   et disparaît du filtre "Archivées".

---

### Edge Cases

- Que se passe-t-il si l'utilisateur archive une candidature qui a des
  entretiens à venir ou est actuellement "à relancer" ? L'archivage reste
  autorisé (l'utilisateur est seul juge). Seul le compteur "candidatures
  actives" du tableau de bord exclut alors cette candidature (FR-007) ; la
  vue "Aujourd'hui" et le décompte "entretiens cette semaine" restent
  inchangés dans cette mission — une candidature archivée ayant un entretien
  à venir continue d'y apparaître (voir Assumptions et C-003).
- Que se passe-t-il si l'utilisateur essaie de changer le statut d'une
  candidature archivée (ex: via une action qui existerait par ailleurs) ?
  Hors périmètre de cette mission — l'archivage n'ajoute aucune restriction
  sur le changement de statut ; les deux dimensions (statut actif,
  archivée) restent indépendantes.
- Que se passe-t-il si toutes les candidatures sont archivées ? La liste
  principale affiche un état vide explicite (cohérent avec le
  comportement déjà établi ailleurs dans l'application), pas une erreur.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Le système DOIT permettre d'archiver une candidature depuis la liste principale et depuis sa page de détail. | Proposed |
| FR-002 | L'archivage DOIT être possible quel que soit le statut actif de la candidature (aucune restriction par statut). | Proposed |
| FR-003 | Une candidature archivée DOIT disparaître de la liste principale des candidatures par défaut. | Proposed |
| FR-004 | Le système DOIT fournir un filtre/onglet dédié permettant de consulter uniquement les candidatures archivées. | Proposed |
| FR-005 | La page de détail d'une candidature archivée DOIT afficher toutes les informations habituelles (entreprise, poste, statut, historique, entretiens) sans perte de données, plus une indication visuelle claire de son état archivé. | Proposed |
| FR-006 | Le système DOIT permettre de désarchiver une candidature archivée, la faisant réapparaître dans la liste principale. | Proposed |
| FR-007 | Une candidature archivée NE DOIT PAS être comptée comme "candidature active" dans le calcul du tableau de bord (`candidaturesActives`). | Proposed |
| FR-008 | L'archivage et le désarchivage DOIVENT prendre effet immédiatement dans l'interface, sans rechargement complet de la page. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | Les vues affectées (liste principale, filtre archivées, détail) DOIVENT rester utilisables et responsives à la fois sur mobile (référence 375px) et desktop (référence 1440px), sans chevauchement ni scroll horizontal. | Proposed |
| NFR-002 | L'archivage NE DOIT PAS supprimer ni altérer l'historique de statuts, les entretiens, ou tout autre champ existant de la candidature — l'opération est strictement additive (un indicateur d'état archivé) et réversible. | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | Aucune suppression de données — l'archivage est une opération purement additive et réversible sur le modèle existant, jamais une suppression. | Confirmed |
| C-002 | L'archivage est indépendant du statut actif de la candidature (statut de workflow) — ce sont deux dimensions distinctes qui ne s'influencent pas mutuellement. | Confirmed |
| C-003 | Cette mission ne modifie pas le calcul du taux de réponse ni des entretiens de la semaine du tableau de bord au-delà de l'exclusion des candidatures archivées de `candidaturesActives` (FR-007) — pas de refonte plus large de `dashboard-service.ts`. | Confirmed |

### Key Entities

- **Candidature** (existante, mission candidatures-01KY7EF3) — étendue avec
  un nouvel indicateur booléen d'archivage, indépendant de son statut actif
  existant.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% des candidatures archivées disparaissent de la liste
  principale et 0% n'apparaît par erreur dans le filtre "Archivées" (et
  inversement).
- **SC-002**: Une candidature archivée conserve 100% de ses données
  existantes (historique de statuts, entretiens, champs) — vérifiable par
  comparaison avant/après archivage.
- **SC-003**: Le nombre de "candidatures actives" affiché sur le tableau de
  bord exclut exactement les candidatures archivées, en plus des exclusions
  déjà en vigueur (Refusé, Sans réponse).
- **SC-004**: Une candidature désarchivée redevient indiscernable d'une
  candidature qui n'a jamais été archivée (même comportement dans la liste,
  le détail, et le tableau de bord).

## Assumptions

- L'archivage est modélisé comme un indicateur indépendant du statut actif
  existant (`Statut`), et non comme une nouvelle valeur de cet enum — une
  candidature "Refusé" archivée reste "Refusé" en statut, simplement
  également marquée archivée. Ceci confirme et clôt la question laissée
  ouverte par la contrainte C-001 de la mission tableau-de-bord-01KYJ716
  ("le statut 'archivée' n'existe pas encore dans le modèle de données").
- Le périmètre de cette mission sur le tableau de bord est intentionnellement
  restreint à FR-007 (exclusion de `candidaturesActives`) — confirmé
  explicitement avec l'utilisateur en discovery de plan. La vue "Aujourd'hui"
  et le décompte "entretiens cette semaine" ne filtrent pas sur l'archivage
  dans cette mission ; une candidature archivée ayant un entretien à venir ou
  éligible à une relance continue d'y apparaître. Étendre ce filtrage à ces
  autres vues serait une extension future explicite, pas un effet de bord
  implicite de cette mission (voir C-003).
- Le filtre "Archivées" (FR-004) est une vue en lecture seule dans le même
  esprit que la liste principale — pas une page entièrement distincte avec
  des fonctionnalités propres (pas de recherche/tri avancé, hors périmètre
  ici, voir mission Recherche/filtre à venir).
