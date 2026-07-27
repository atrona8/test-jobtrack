# Feature Specification: Tableau de bord et vue Aujourd'hui

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-07-27

**Status**: Draft

**Input**: User description: "Un tableau de bord simple affichant : nombre total de candidatures actives (candidatures pas encore au statut Refusé/Sans réponse/archivée), taux de réponse (nombre de candidatures ayant eu au moins une réponse / nombre de candidatures envoyées, sur une période donnée), nombre d'entretiens cette semaine. Inclure aussi une vue 'qu'est-ce que je dois faire aujourd'hui' qui regroupe en un coup d'œil les candidatures à relancer et les entretiens du jour."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consulter l'état global de sa recherche d'un coup d'œil (Priority: P1)

Le chercheur d'emploi ouvre l'application et veut immédiatement savoir où il
en est : combien de candidatures actives, quel taux de réponse, combien
d'entretiens cette semaine — sans avoir à naviguer entre plusieurs pages.

**Why this priority**: C'est l'objectif central de la mission — remplacer la
navigation dispersée entre les pages candidatures/relances/entretiens par
une vue de synthèse immédiate à l'ouverture de l'application.

**Independent Test**: Peut être testé seul en créant plusieurs candidatures
à des statuts variés et en vérifiant que les 3 chiffres affichés (actives,
taux de réponse, entretiens de la semaine) correspondent exactement aux
données réelles.

**Acceptance Scenarios**:

1. **Given** plusieurs candidatures à différents statuts (dont certaines Refusé/Sans réponse), **When** l'utilisateur ouvre la page d'accueil, **Then** le nombre de candidatures actives affiché exclut uniquement celles au statut Refusé ou Sans réponse.
2. **Given** des candidatures envoyées dans les 30 derniers jours dont certaines ont reçu une réponse, **When** l'utilisateur consulte le taux de réponse avec la période "30 jours" sélectionnée, **Then** le taux affiché correspond exactement au nombre de candidatures ayant eu une réponse divisé par le nombre de candidatures envoyées sur cette période.
3. **Given** des entretiens planifiés à différentes dates, **When** l'utilisateur consulte le tableau de bord, **Then** le nombre affiché correspond exactement aux entretiens dont la date tombe dans la semaine calendaire en cours (lundi à dimanche).

---

### User Story 2 - Savoir quoi faire aujourd'hui (Priority: P1)

Le chercheur d'emploi veut une liste concrète de ce qu'il doit faire
aujourd'hui : quelles candidatures relancer, quels entretiens ne pas
manquer.

**Why this priority**: C'est le second objectif explicite de la mission et
le complément actionnable du tableau de bord — sans cette vue, l'utilisateur
doit encore croiser manuellement deux pages différentes.

**Independent Test**: Peut être testé seul en ayant à la fois des
candidatures marquées "à relancer" et des entretiens dont la date est
aujourd'hui, et en vérifiant que tous apparaissent dans une seule vue.

**Acceptance Scenarios**:

1. **Given** une candidature marquée "à relancer" (statut "Candidature envoyée" depuis plus de 10 jours) et un entretien prévu aujourd'hui, **When** l'utilisateur consulte la vue "Aujourd'hui", **Then** les deux apparaissent, la candidature et l'entretien étant clairement distingués l'un de l'autre.
2. **Given** aucune candidature à relancer et aucun entretien aujourd'hui, **When** l'utilisateur consulte la vue "Aujourd'hui", **Then** un message clair indique qu'il n'y a rien à faire, plutôt qu'une section vide silencieuse.

---

### User Story 3 - Changer la période du taux de réponse (Priority: P2)

Le chercheur d'emploi veut comparer son taux de réponse sur différentes
fenêtres de temps (7, 30, 90 jours) pour évaluer si sa stratégie récente
fonctionne mieux ou moins bien.

**Why this priority**: Affine l'analyse mais n'est pas bloquant pour
l'objectif principal (US1 fournit déjà une valeur par défaut utile).

**Independent Test**: Peut être testé seul en changeant la période
sélectionnée et en vérifiant que le taux de réponse affiché se met à jour
en conséquence, sans recharger toute la page.

**Acceptance Scenarios**:

1. **Given** le tableau de bord affiché avec la période par défaut, **When** l'utilisateur sélectionne une autre période parmi 7/30/90 jours, **Then** le taux de réponse affiché se recalcule immédiatement pour cette nouvelle période.

---

### Edge Cases

- Que se passe-t-il si aucune candidature n'a été envoyée sur la période
  sélectionnée pour le taux de réponse ? Le système affiche un état "non
  applicable" (ex: "—" ou "aucune donnée"), jamais une division par zéro ou
  une erreur.
- Que se passe-t-il si aucun entretien n'a lieu cette semaine, ou si la vue
  "Aujourd'hui" est vide ? Un message clair l'indique dans chaque cas — pas
  de section vide sans explication.
- Que se passe-t-il pour une candidature au statut "Offre reçue" ? Elle est
  comptée comme active (résolu explicitement en discovery — le PRD n'exclut
  que Refusé/Sans réponse/archivée, pas Offre reçue, tant que l'utilisateur
  ne l'a pas explicitement classée autrement).
- Que se passe-t-il pour le statut "archivée" mentionné dans le PRD ? Ce
  statut n'existe pas encore dans le modèle de données à ce stade (aucune
  mission d'archivage n'a encore été implémentée) — voir Assumptions.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Le système DOIT afficher, sur la page d'accueil, le nombre total de candidatures actives — toutes les candidatures sauf celles au statut "Refusé" ou "Sans réponse". | Proposed |
| FR-002 | Le système DOIT calculer et afficher un taux de réponse : nombre de candidatures ayant eu au moins une réponse divisé par le nombre de candidatures envoyées, sur une période sélectionnée. | Proposed |
| FR-003 | Le système DOIT considérer qu'une candidature "a eu une réponse" si son historique de statuts contient au moins un changement vers un statut autre que "Candidature envoyée". | Proposed |
| FR-004 | Le dénominateur du taux de réponse (candidatures "envoyées") DOIT être les candidatures dont la date de candidature (ou, si non renseignée, la date de création) tombe dans la période sélectionnée. | Proposed |
| FR-005 | Les utilisateurs DOIVENT pouvoir choisir la période du taux de réponse parmi 7, 30, ou 90 jours, avec un recalcul immédiat sans rechargement complet de la page. | Proposed |
| FR-006 | Le système DOIT afficher le nombre d'entretiens dont la date tombe dans la semaine calendaire en cours (du lundi au dimanche). | Proposed |
| FR-007 | Le système DOIT afficher une vue "Aujourd'hui" regroupant les candidatures actuellement à relancer (réutilisant le calcul existant de la mission Relances) et les entretiens dont la date est le jour même. | Proposed |
| FR-008 | Le tableau de bord DOIT remplacer la page d'accueil actuelle (`/`) de l'application. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | Le tableau de bord DOIT s'afficher et rester utilisable correctement à la fois sur mobile (référence 375px de large) et sur desktop (référence 1440px de large), sans chevauchement ni scroll horizontal. | Proposed |
| NFR-002 | Toutes les métriques affichées DOIVENT être calculées à chaque chargement de page (pas de valeur mise en cache ou périmée) — cohérent avec l'approche déjà adoptée pour les candidatures "à relancer". | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | Le statut "archivée" n'existe pas encore dans le modèle de données à ce stade — le calcul de "candidature active" pour cette mission exclut uniquement Refusé et Sans réponse ; une future mission d'archivage devra étendre ce filtre. | Confirmed |
| C-002 | Aucun graphique de tendance historique ni export de données — uniquement des chiffres instantanés (snapshot au chargement), cohérent avec un "tableau de bord simple". | Confirmed |
| C-003 | Aucune nouvelle donnée persistée — toutes les métriques sont calculées à la volée à partir des données existantes (candidatures, historique de statuts, entretiens). | Confirmed |
| C-004 | Aucune notification ou rappel automatique pour la vue "Aujourd'hui" — affichage uniquement au chargement de la page. | Confirmed |

### Key Entities

- Aucune nouvelle entité — cette mission lit exclusivement les données existantes des missions Candidatures, Relances et Entretiens (candidatures, historique de statuts, entretiens) sans en créer de nouvelle.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% des candidatures actives (hors Refusé/Sans réponse) sont comptées dans le total affiché, aucune candidature terminale n'y est incluse par erreur.
- **SC-002**: Le taux de réponse affiché correspond exactement au calcul attendu pour la période sélectionnée, et se met à jour immédiatement lors d'un changement de période.
- **SC-003**: Le nombre d'entretiens affiché correspond exactement à tous les entretiens de la semaine calendaire en cours, sans omission ni doublon.
- **SC-004**: La vue "Aujourd'hui" affiche 100% des candidatures actuellement à relancer et des entretiens du jour, avec un message clair si l'une des deux catégories (ou les deux) est vide.

## Assumptions

- Le statut "archivée" évoqué dans la description initiale correspond à une
  fonctionnalité future (mission Archivage, non encore implémentée à ce
  stade du découpage validé — voir `PROMPTS-A-ENVOYER.md`) ; cette mission
  calcule "candidature active" uniquement à partir des statuts existants
  (exclusion de Refusé et Sans réponse), et la mission Archivage devra
  étendre ce filtre lorsqu'elle sera implémentée.
- "Entretiens cette semaine" s'entend comme la semaine calendaire ISO
  (lundi à dimanche), pas une fenêtre glissante de 7 jours.
- "Entretiens du jour" dans la vue Aujourd'hui inclut tout entretien dont la
  date correspond à la date du jour, indépendamment de l'heure déjà passée
  ou non — reste informatif même après l'heure de l'entretien.
- La page d'accueil actuelle (`src/app/page.tsx`, placeholder depuis la
  mission Candidatures) est entièrement remplacée par ce tableau de bord.
