# Feature Specification: Entretiens à venir

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-07-27

**Status**: Draft

**Input**: User description: "Lister les entretiens à venir avec leur date et heure, pour ne jamais en manquer un. Un entretien peut être en visio (avec un lien) ou en présentiel (avec une adresse)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ajouter un entretien à une candidature (Priority: P1)

Le chercheur d'emploi vient de décrocher un entretien pour une candidature en
cours. Il ouvre cette candidature et ajoute l'entretien (date, heure, et
lien de visio ou adresse selon le mode).

**Why this priority**: Sans pouvoir enregistrer un entretien, aucune des
autres fonctionnalités de cette mission (liste, rappel visuel) n'est
possible — c'est le flux d'entrée obligatoire.

**Independent Test**: Peut être testé seul en ajoutant un entretien à une
candidature existante et en vérifiant qu'il est bien enregistré avec toutes
ses informations, et que le statut actif de la candidature passe
automatiquement à "Entretien planifié".

**Acceptance Scenarios**:

1. **Given** une candidature existante, **When** l'utilisateur ajoute un entretien en visio avec une date, une heure et un lien, **Then** l'entretien est enregistré et le statut actif de la candidature devient "Entretien planifié".
2. **Given** une candidature existante, **When** l'utilisateur ajoute un entretien en présentiel avec une date, une heure et une adresse, **Then** l'entretien est enregistré de la même façon, avec l'adresse à la place du lien.
3. **Given** une candidature ayant déjà un entretien planifié (ex: premier tour), **When** l'utilisateur ajoute un second entretien (ex: deuxième tour) à la même candidature, **Then** les deux entretiens coexistent, chacun avec sa propre date/heure et son propre mode.

---

### User Story 2 - Consulter tous les entretiens à venir en un coup d'œil (Priority: P1)

Le chercheur d'emploi veut vérifier rapidement, tous candidatures confondues,
quels entretiens l'attendent et quand, pour ne jamais en manquer un.

**Why this priority**: C'est l'objectif explicite de la mission ("pour ne
jamais en manquer un") — sans cette vue transverse, l'utilisateur devrait
rouvrir chaque candidature une par une.

**Independent Test**: Peut être testé seul en créant des entretiens sur
plusieurs candidatures différentes et en vérifiant qu'ils apparaissent tous
sur une page dédiée, triés du plus proche au plus lointain.

**Acceptance Scenarios**:

1. **Given** des entretiens à venir sur plusieurs candidatures différentes, **When** l'utilisateur ouvre la page des entretiens, **Then** il voit tous les entretiens à venir, triés par date/heure croissante, chacun indiquant l'entreprise/poste de la candidature associée, la date/heure, et le mode (visio ou présentiel).
2. **Given** un entretien dont la date/heure est déjà passée, **When** l'utilisateur ouvre la page des entretiens, **Then** cet entretien n'y apparaît plus.

---

### User Story 3 - Corriger ou annuler un entretien (Priority: P2)

Le chercheur d'emploi s'est trompé d'heure, ou un entretien est annulé/reporté
côté entreprise ; il doit pouvoir corriger ou supprimer l'entretien
correspondant.

**Why this priority**: Nécessaire pour la fiabilité de la fonctionnalité
(sinon une erreur de saisie reste bloquante), mais secondaire par rapport à
l'ajout et la consultation.

**Independent Test**: Peut être testé seul en modifiant la date d'un
entretien existant, ou en le supprimant, et en vérifiant que le changement
se reflète immédiatement dans la page des entretiens à venir et dans le
détail de la candidature.

**Acceptance Scenarios**:

1. **Given** un entretien existant, **When** l'utilisateur modifie sa date, son heure, ou son mode (et l'information associée), **Then** le changement est enregistré et reflété partout où l'entretien est affiché.
2. **Given** un entretien existant, **When** l'utilisateur le supprime, **Then** il disparaît de la page des entretiens à venir et du détail de la candidature (le statut de la candidature, lui, n'est pas modifié automatiquement par cette suppression).

---

### User Story 4 - Consulter l'historique des entretiens d'une candidature (Priority: P2)

Le chercheur d'emploi veut revoir, depuis une candidature spécifique, tous
les entretiens (passés et à venir) qui lui sont associés.

**Why this priority**: Utile pour le contexte et la préparation, mais pas
bloquant pour l'objectif principal ("ne jamais en manquer un"), qui est déjà
couvert par US2.

**Independent Test**: Peut être testé seul en consultant le détail d'une
candidature ayant plusieurs entretiens (dont certains passés) et en
vérifiant qu'ils sont tous listés.

**Acceptance Scenarios**:

1. **Given** une candidature ayant deux entretiens (un passé, un à venir), **When** l'utilisateur ouvre son détail, **Then** les deux entretiens sont visibles, avec une indication claire de leur mode et de leur date/heure.

---

### Edge Cases

- Que se passe-t-il si un entretien est ajouté avec une date déjà passée
  (saisie a posteriori) ? Il est accepté et reste visible dans le détail de
  la candidature (US4), mais n'apparaît jamais dans la page "entretiens à
  venir" (FR-008) puisqu'il n'est plus à venir.
- Que se passe-t-il si l'utilisateur ajoute un entretien à une candidature
  déjà à un statut terminal (Offre reçue / Refusé / Sans réponse) ? Le
  statut passe quand même automatiquement à "Entretien planifié" — cohérent
  avec la liberté de correction de statut déjà actée dans la mission
  Candidatures (voir Assumptions).
- Que se passe-t-il si l'utilisateur choisit le mode visio sans renseigner de
  lien, ou le mode présentiel sans adresse ? Le système refuse la création
  et signale le champ manquant — un entretien a toujours exactement une
  information de lieu, jamais aucune, jamais les deux.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Les utilisateurs DOIVENT pouvoir ajouter un entretien à une candidature existante en renseignant une date et une heure. | Proposed |
| FR-002 | Un entretien DOIT être soit en visio (avec un lien obligatoire), soit en présentiel (avec une adresse obligatoire) — exactement un des deux modes à la fois. | Proposed |
| FR-003 | Une candidature DOIT pouvoir avoir plusieurs entretiens associés simultanément (ex: premier tour, deuxième tour, entretien final). | Proposed |
| FR-004 | Le système DOIT faire passer automatiquement le statut actif de la candidature à "Entretien planifié" dès qu'un entretien lui est ajouté. | Proposed |
| FR-005 | Les utilisateurs DOIVENT pouvoir consulter, sur une page dédiée, la liste de tous les entretiens à venir (tous candidatures confondues), triée par date/heure croissante. | Proposed |
| FR-006 | Chaque entretien affiché dans cette liste DOIT indiquer l'entreprise et le poste de la candidature associée, la date/heure, et le mode (visio avec lien, ou présentiel avec adresse). | Proposed |
| FR-007 | Les utilisateurs DOIVENT pouvoir consulter, depuis le détail d'une candidature, tous les entretiens qui lui sont associés (passés et à venir). | Proposed |
| FR-008 | Le système NE DOIT PAS afficher, dans la page "entretiens à venir", un entretien dont la date/heure est déjà passée. | Proposed |
| FR-009 | Les utilisateurs DOIVENT pouvoir modifier ou supprimer un entretien existant. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | L'interface (page des entretiens à venir et formulaire d'ajout/édition) DOIT s'afficher et rester utilisable correctement à la fois sur mobile (référence 375px de large) et sur desktop (référence 1440px de large), sans chevauchement ni scroll horizontal. | Proposed |
| NFR-002 | L'ajout d'un entretien DOIT être réalisable en 2 interactions maximum depuis le détail d'une candidature (ex: ouvrir le formulaire + valider, une fois les champs renseignés). | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | Aucune notification ou rappel automatique (push, email) pour les entretiens dans cette v1 — la page dédiée est le seul signal. | Confirmed |
| C-002 | Aucune synchronisation avec un calendrier externe (Google Calendar, iCal, etc.) pour cette mission. | Confirmed |
| C-003 | Un entretien est toujours rattaché à une candidature existante — pas d'entretien "libre" sans candidature associée. | Confirmed |
| C-004 | Le lien (visio) et l'adresse (présentiel) sont des champs texte libres, sans validation de format stricte (URL valide, adresse géocodée) — cohérent avec les autres champs texte libre du projet. | Confirmed |

### Key Entities

- **Entretien**: candidature associée (obligatoire), date et heure (obligatoires), mode (VISIO ou PRESENTIEL, obligatoire), lien (obligatoire si VISIO, absent sinon), adresse (obligatoire si PRESENTIEL, absente sinon). Une candidature peut avoir zéro, un, ou plusieurs entretiens.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% des entretiens dont la date/heure est future apparaissent dans la page dédiée, triés du plus proche au plus lointain.
- **SC-002**: Un utilisateur peut ajouter un entretien à une candidature en 2 interactions ou moins depuis son détail.
- **SC-003**: 0% des entretiens passés n'apparaissent dans la page "entretiens à venir".
- **SC-004**: 100% des candidatures recevant un nouvel entretien voient leur statut actif passer à "Entretien planifié" automatiquement, sans action manuelle supplémentaire.

## Assumptions

- Le passage automatique au statut "Entretien planifié" (FR-004) s'applique
  sans condition sur le statut de départ, y compris depuis un statut
  terminal — cohérent avec la liberté de correction de statut déjà actée
  dans les Assumptions de la mission Candidatures (l'outil est pensé pour un
  usage personnel avec correction facile, pas comme un système d'audit
  strict).
- La suppression d'un entretien ne modifie jamais automatiquement le statut
  de la candidature (pas de "retour en arrière" automatique) — seul l'ajout
  déclenche un changement de statut.
- Le tableau de bord et toute vue agrégée "qu'est-ce que je dois faire
  aujourd'hui" (regroupant relances et entretiens du jour) sont hors
  périmètre de cette mission — couverts par la mission 4 (Tableau de bord)
  du découpage validé (voir `PROMPTS-A-ENVOYER.md`), qui s'appuiera sur le
  modèle d'entretien défini ici.
- Aucun rappel/notification n'est requis pour cette mission (C-001),
  cohérent avec le choix déjà fait pour la mission Relances.
