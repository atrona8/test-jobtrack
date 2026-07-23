# Feature Specification: Candidatures — ajout et suivi de statut

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-07-23

**Status**: Draft

**Input**: User description: "Gérer les candidatures d'emploi : ajouter une candidature avec entreprise et poste obligatoires (moins de 30 secondes), et date de candidature, lien vers l'offre, salaire visé, notes libres en optionnel/complétable après coup. Une candidature suit un statut unique parmi : Candidature envoyée → Réponse reçue → Entretien planifié → Entretien passé → puis Offre reçue OU Refusé OU Sans réponse. Conserver l'historique complet des changements de statut avec la date de chaque changement (une candidature n'a qu'un seul statut actif à la fois, mais l'historique ne doit jamais être perdu)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ajouter rapidement une candidature (Priority: P1)

Le chercheur d'emploi vient de postuler à une offre et veut l'enregistrer avant
d'oublier. Il ouvre JobTrack, saisit uniquement l'entreprise et le poste, et
valide.

**Why this priority**: C'est le flux critique n°1 du PRD — sans une création
quasi instantanée, l'utilisateur retombera dans ses vieilles habitudes de
tableur.

**Independent Test**: Peut être testé seul en créant une candidature avec
uniquement entreprise + poste renseignés, et en vérifiant qu'elle apparaît
dans la liste avec le statut initial "Candidature envoyée", sans qu'aucun
autre champ ne soit exigé.

**Acceptance Scenarios**:

1. **Given** le formulaire d'ajout de candidature est ouvert, **When** l'utilisateur saisit uniquement "Entreprise X" et "Poste Y" puis valide, **Then** la candidature est créée avec le statut "Candidature envoyée" et apparaît dans la liste en moins de 30 secondes.
2. **Given** une candidature vient d'être créée avec seulement entreprise + poste, **When** l'utilisateur revient plus tard sur cette candidature, **Then** il peut compléter le lien de l'offre, le salaire visé, la date de candidature et des notes libres sans perdre les données déjà saisies.

---

### User Story 2 - Faire évoluer le statut d'une candidature (Priority: P1)

Le chercheur d'emploi reçoit une réponse, planifie un entretien, ou apprend
qu'il est refusé : il met à jour le statut de la candidature concernée en
quelques secondes.

**Why this priority**: Deuxième moitié du flux critique n°1 — le suivi doit
être aussi peu coûteux que la création, sinon l'utilisateur arrête de mettre
l'outil à jour.

**Independent Test**: Peut être testé seul en changeant le statut d'une
candidature existante et en vérifiant que le nouveau statut est bien le seul
statut actif, quel que soit le statut de départ.

**Acceptance Scenarios**:

1. **Given** une candidature au statut "Candidature envoyée", **When** l'utilisateur la fait passer au statut "Réponse reçue", **Then** son statut actif devient "Réponse reçue" et l'ancien statut est archivé dans l'historique avec la date du changement.
2. **Given** une candidature au statut "Candidature envoyée", **When** l'utilisateur la fait passer directement au statut "Refusé" (sans passer par les statuts intermédiaires), **Then** le changement est accepté et enregistré — aucun ordre strict n'est imposé entre un statut intermédiaire et un statut terminal.
3. **Given** une candidature à un statut terminal (Offre reçue / Refusé / Sans réponse), **When** l'utilisateur consulte son historique, **Then** il retrouve la liste complète et chronologique de tous les statuts précédents avec leurs dates respectives.

---

### User Story 3 - Consulter l'historique des changements de statut (Priority: P2)

Le chercheur d'emploi veut comprendre le parcours d'une candidature (quand
elle a été envoyée, quand la réponse est arrivée, etc.) sans que cette
information soit jamais perdue lors des mises à jour de statut.

**Why this priority**: Sert directement l'objectif du PRD de "garder
l'historique pour analyser plus tard pourquoi ça n'a pas marché" — nécessaire
dès cette mission puisque l'historique est écrit dès le premier changement de
statut.

**Independent Test**: Peut être testé seul en enchaînant plusieurs
changements de statut sur une même candidature et en vérifiant qu'aucune
entrée d'historique antérieure n'est modifiée ou supprimée.

**Acceptance Scenarios**:

1. **Given** une candidature ayant déjà changé de statut trois fois, **When** l'utilisateur consulte son historique, **Then** les trois changements apparaissent dans l'ordre chronologique avec leurs dates, en plus du statut actif actuel.

---

### Edge Cases

- Que se passe-t-il si l'utilisateur tente de créer une candidature sans
  entreprise ou sans poste ? Le système refuse la création et signale le(s)
  champ(s) manquant(s) — entreprise et poste restent les deux seuls champs
  obligatoires.
- Que se passe-t-il si l'utilisateur change le statut d'une candidature
  plusieurs fois le même jour ? Chaque changement crée une entrée d'historique
  distincte, horodatée à la date/heure réelle du changement — aucune
  déduplication par jour.
- Que se passe-t-il si l'utilisateur veut corriger une erreur de saisie de
  statut (ex: est revenu en arrière par erreur) ? Voir Assumptions — la
  correction libre est autorisée, l'historique conserve quand même toutes les
  entrées, y compris la correction.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Les utilisateurs DOIVENT pouvoir créer une candidature en ne renseignant que l'entreprise et le poste. | Proposed |
| FR-002 | Le système DOIT permettre de renseigner, à la création ou plus tard, les champs optionnels suivants : date de candidature, lien vers l'offre, salaire visé, notes libres. | Proposed |
| FR-003 | Le système DOIT assigner automatiquement le statut "Candidature envoyée" à toute nouvelle candidature. | Proposed |
| FR-004 | Le système DOIT supporter exactement ces 7 statuts : Candidature envoyée, Réponse reçue, Entretien planifié, Entretien passé, Offre reçue, Refusé, Sans réponse. | Proposed |
| FR-005 | Une candidature DOIT avoir exactement un statut actif à tout instant. | Proposed |
| FR-006 | Les utilisateurs DOIVENT pouvoir changer manuellement le statut actif d'une candidature. | Proposed |
| FR-007 | Depuis n'importe lequel des 4 statuts non terminaux (Candidature envoyée, Réponse reçue, Entretien planifié, Entretien passé), les utilisateurs DOIVENT pouvoir passer directement à n'importe lequel des 3 statuts terminaux (Offre reçue, Refusé, Sans réponse), sans obligation de transiter par les statuts intermédiaires. | Proposed |
| FR-008 | Le système DOIT enregistrer la date et l'heure de chaque changement de statut dans un historique persistant associé à la candidature. | Proposed |
| FR-009 | Le système NE DOIT JAMAIS supprimer ni modifier une entrée d'historique existante lors d'un changement de statut ultérieur. | Proposed |
| FR-010 | Les utilisateurs DOIVENT pouvoir consulter l'historique complet et chronologique des statuts d'une candidature. | Proposed |
| FR-011 | Les utilisateurs DOIVENT pouvoir modifier les champs optionnels (lien, salaire, notes, date de candidature) d'une candidature existante après sa création. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | Le parcours de création d'une candidature (ouverture du formulaire → candidature visible dans la liste) DOIT être réalisable en moins de 30 secondes en ne renseignant qu'entreprise et poste. | Proposed |
| NFR-002 | L'interface DOIT s'afficher et rester utilisable correctement à la fois sur mobile et sur desktop (responsive) — vérifié à 375px de large (référence mobile) et 1440px de large (référence desktop), sans chevauchement d'éléments ni scroll horizontal. | Proposed |
| NFR-003 | Le changement de statut d'une candidature DOIT être réalisable en 2 interactions maximum depuis la liste des candidatures (ex: ouvrir la candidature + choisir le nouveau statut). | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | Aucune intégration avec un système externe (pas de parsing d'email, pas d'import LinkedIn, pas d'API tierce) pour cette mission. | Confirmed |
| C-002 | Mono-utilisateur pour cette mission — pas de gestion d'authentification multi-utilisateur ni de partage. | Confirmed |
| C-003 | Aucun fonctionnement hors-ligne requis. | Confirmed |
| C-004 | Doit rester déployable sur un hébergement simple, sans infrastructure complexe imposée. | Confirmed |

### Key Entities

- **Candidature**: entreprise (obligatoire), poste (obligatoire), date de candidature (optionnelle à la création), lien vers l'offre (optionnel), salaire visé (optionnel), notes libres (optionnel), statut actif (une valeur parmi les 7 statuts définis).
- **Changement de statut (entrée d'historique)**: candidature associée, statut atteint, date/heure du changement. Une candidature possède une séquence chronologique de ces entrées, jamais purgée.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un utilisateur peut créer une candidature en renseignant uniquement entreprise + poste en moins de 30 secondes.
- **SC-002**: 100% des changements de statut effectués sont conservés dans l'historique et consultables ultérieurement, sans perte ni écrasement.
- **SC-003**: Un utilisateur peut changer le statut d'une candidature en 2 interactions ou moins depuis la liste des candidatures.
- **SC-004**: À tout instant, aucune candidature n'a plus d'un statut actif simultanément (invariant vérifiable sur l'ensemble des candidatures existantes).

## Assumptions

- L'utilisateur peut librement modifier le statut d'une candidature dans
  n'importe quel sens (y compris revenir à un statut déjà passé), aucune
  restriction de flux au-delà de FR-007 n'est appliquée : l'outil est pensé
  pour la correction facile d'un utilisateur unique, pas comme un système
  d'audit strict à validations bloquantes.
- Les rappels de relance, la liste des entretiens détaillés (visio/adresse),
  le tableau de bord, l'archivage, la recherche/filtre et l'export CSV sont
  hors périmètre de cette mission — couverts par les missions 2 à 7 du
  découpage validé (voir `PROMPTS-A-ENVOYER.md`), qui s'appuient sur le modèle
  de candidature et l'historique de statuts définis ici.
- Aucune validation de format n'est imposée sur les champs texte libres
  (salaire visé, lien vers l'offre, notes) au-delà de leur caractère optionnel.
- Le statut par défaut à la création est "Candidature envoyée" (cohérent avec
  le nom de l'action : on vient de l'envoyer).
