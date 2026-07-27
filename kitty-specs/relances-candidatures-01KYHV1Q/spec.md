# Feature Specification: Relances automatiques

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-07-27

**Status**: Draft

**Input**: User description: "Détecter automatiquement les candidatures 'à relancer' : une candidature au statut Candidature envoyée depuis plus de 10 jours sans changement doit remonter comme 'à relancer' quelque part dans l'interface. Un badge visuel suffit — pas besoin de notification push pour cette v1."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Repérer d'un coup d'œil les candidatures à relancer dans la liste (Priority: P1)

Le chercheur d'emploi ouvre la liste de ses candidatures et veut immédiatement
voir lesquelles n'ont eu aucune réponse depuis longtemps, pour savoir
lesquelles relancer en priorité.

**Why this priority**: C'est le cœur de la mission — sans signal visible dans
la liste, l'utilisateur doit rouvrir chaque candidature une par une pour
calculer lui-même le délai, ce qui annule l'intérêt de la fonctionnalité.

**Independent Test**: Peut être testé seul en créant une candidature dont le
dernier changement de statut vers "Candidature envoyée" date de plus de 10
jours, et en vérifiant que le badge "à relancer" apparaît sur sa ligne dans la
liste, alors qu'il est absent des candidatures plus récentes ou à un autre
statut.

**Acceptance Scenarios**:

1. **Given** une candidature au statut "Candidature envoyée" depuis 11 jours (dernier changement de statut), **When** l'utilisateur ouvre la liste des candidatures, **Then** un badge "à relancer" est visible sur la ligne de cette candidature.
2. **Given** une candidature au statut "Candidature envoyée" depuis 5 jours, **When** l'utilisateur ouvre la liste des candidatures, **Then** aucun badge "à relancer" n'apparaît sur sa ligne.
3. **Given** une candidature à un statut autre que "Candidature envoyée" (ex: "Réponse reçue"), même si ce statut est actif depuis plus de 10 jours, **When** l'utilisateur ouvre la liste des candidatures, **Then** aucun badge "à relancer" n'apparaît sur sa ligne — la relance ne concerne que l'attente initiale de réponse.

---

### User Story 2 - Voir le signal de relance en ouvrant le détail d'une candidature (Priority: P2)

Le chercheur d'emploi a déjà ouvert une candidature spécifique (par exemple
pour ajouter une note) et veut retrouver le même signal de relance sans devoir
revenir à la liste.

**Why this priority**: Complète l'US1 pour la cohérence de l'information,
mais n'est pas bloquant seul — l'essentiel du repérage se fait depuis la
liste (US1).

**Independent Test**: Peut être testé seul en ouvrant la page de détail d'une
candidature éligible à la relance et en vérifiant la présence du même badge,
indépendamment de l'état de la liste.

**Acceptance Scenarios**:

1. **Given** une candidature au statut "Candidature envoyée" depuis 15 jours, **When** l'utilisateur ouvre sa page de détail, **Then** le badge "à relancer" y est également visible.
2. **Given** une candidature qui affichait le badge "à relancer", **When** l'utilisateur change son statut (ex: vers "Réponse reçue"), **Then** le badge disparaît immédiatement de la liste et du détail, sans attendre une action supplémentaire.

---

### Edge Cases

- Que se passe-t-il si une candidature repasse manuellement au statut
  "Candidature envoyée" après en être sortie (correction ou retour en
  arrière) ? Le délai de 10 jours redémarre à partir de ce nouveau changement
  de statut (basé sur l'historique), pas depuis la création initiale de la
  candidature.
- Que se passe-t-il pour une candidature créée il y a plus de 10 jours mais
  dont le statut "Candidature envoyée" initial vient d'être atteint (ex: import
  tardif) ? Le calcul se base uniquement sur la date d'entrée dans le statut
  actif actuel, jamais sur la date de création de la candidature elle-même.
- Que se passe-t-il exactement au seuil (10 jours pile, ni plus ni moins) ?
  Le badge apparaît strictement après 10 jours révolus (à partir de la 11e
  journée) — voir FR-002.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Le système DOIT calculer, pour chaque candidature au statut actif "Candidature envoyée", la durée écoulée depuis la date du dernier changement vers ce statut (issue de l'historique des statuts). | Proposed |
| FR-002 | Le système DOIT considérer une candidature comme "à relancer" lorsque cette durée dépasse strictement 10 jours révolus. | Proposed |
| FR-003 | Le système NE DOIT PAS considérer comme "à relancer" une candidature dont le statut actif n'est pas "Candidature envoyée", quelle que soit l'ancienneté de ce statut. | Proposed |
| FR-004 | Le système DOIT afficher un badge visuel "à relancer" sur la ligne de chaque candidature éligible dans la liste des candidatures. | Proposed |
| FR-005 | Le système DOIT afficher le même badge visuel "à relancer" sur la page de détail d'une candidature éligible. | Proposed |
| FR-006 | Le badge "à relancer" DOIT disparaître dès que le statut actif de la candidature change (sortie du statut "Candidature envoyée"), sans action manuelle supplémentaire de l'utilisateur. | Proposed |
| FR-007 | Le système NE DOIT envoyer aucune notification (push, email ou autre) pour signaler une candidature à relancer — le badge visuel est le seul signal de cette v1. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | L'affichage du badge "à relancer" DOIT rester correct et lisible en responsive, à la fois sur mobile (référence 375px de large) et sur desktop (référence 1440px de large), sans chevauchement d'éléments ni scroll horizontal additionnel. | Proposed |
| NFR-002 | Le calcul du statut "à relancer" DOIT être fait à l'affichage (liste et détail), sans nécessiter de tâche planifiée ni de traitement en arrière-plan — reflet toujours à jour à chaque chargement de page. | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | Pas de notification push, email ou autre canal actif pour cette mission — badge visuel uniquement (v1). | Confirmed |
| C-002 | Le seuil de 10 jours est fixe pour cette mission — pas de configuration utilisateur de ce seuil. | Confirmed |
| C-003 | S'appuie exclusivement sur le modèle de candidature et l'historique de statuts existants (mission Candidatures) — aucune nouvelle entité de données n'est nécessaire pour détecter la relance. | Confirmed |
| C-004 | Aucun compteur agrégé ni vue de synthèse globale des relances (ex: "3 candidatures à relancer") — cette agrégation est hors périmètre, couverte par la mission Tableau de bord. | Confirmed |

### Key Entities

- **Candidature**: entité existante (mission Candidatures) — le statut actif "Candidature envoyée" et son historique de changements sont les seules données nécessaires à cette mission ; aucun nouveau champ persistant n'est requis, "à relancer" est une valeur dérivée calculée à l'affichage.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% des candidatures au statut "Candidature envoyée" depuis plus de 10 jours affichent le badge "à relancer", à la fois dans la liste et dans le détail.
- **SC-002**: 0% des candidatures à un autre statut actif, ou au statut "Candidature envoyée" depuis 10 jours ou moins, n'affichent le badge "à relancer".
- **SC-003**: Le badge disparaît en une seule action utilisateur (le changement de statut lui-même), sans étape de confirmation ou de rafraîchissement manuel supplémentaire.

## Assumptions

- Le calcul de la durée se base sur la date du dernier changement de statut
  vers "Candidature envoyée" enregistrée dans l'historique (mission
  Candidatures), pas sur la date de création de la candidature ni sur le
  champ optionnel "date de candidature".
- Le tableau de bord et tout compteur agrégé des relances sont hors périmètre
  de cette mission — couverts par la mission 4 (Tableau de bord) du découpage
  validé (voir `PROMPTS-A-ENVOYER.md`), qui s'appuiera sur le même calcul de
  relance défini ici.
- Le seuil de 10 jours s'entend en jours calendaires pleins (peu importe
  l'heure exacte du changement de statut), cohérent avec un usage personnel
  non temps-réel.
