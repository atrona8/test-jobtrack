# Feature Specification: Gateway, auth multi-tenant et load balancing

**Feature Branch**: `feat/jobtrack-candidatures`

**Created**: 2026-08-05

**Status**: Draft

**Input**: User description : "écrit un nouveau mission qui gère du gateway, loadbalancing et ce qui va avec au projet" — précisé en discovery : vrai scaling multi-instance (pas un simple exercice de config), migration du stockage vers Postgres, passerelle API complète (routage + auth + rate limiting), vrais comptes utilisateurs avec isolation des données par compte (multi-tenant), validé localement via simulation docker-compose, critère de succès principal = haute disponibilité (perte d'une instance sans interruption de service).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Créer un compte et se connecter (Priority: P1)

Un chercheur d'emploi crée un compte (identifiant + mot de passe) puis se
connecte pour accéder à ses candidatures. C'est le préalable indispensable au
multi-tenant : sans compte, il n'y a rien à isoler.

**Why this priority**: Bloquant pour toutes les autres user stories — aucune
isolation de données n'est possible sans notion de compte.

**Independent Test**: Créer un compte, se déconnecter, se reconnecter avec les
mêmes identifiants, vérifier l'accès à ses données ; tenter de se connecter
avec un mauvais mot de passe et vérifier le refus.

**Acceptance Scenarios**:

1. **Given** aucun compte existant pour un identifiant donné, **When**
   l'utilisateur s'inscrit avec cet identifiant et un mot de passe, **Then**
   un compte est créé et l'utilisateur est connecté avec une liste de
   candidatures vide.
2. **Given** un compte existant, **When** l'utilisateur se connecte avec les
   bons identifiants, **Then** il accède à ses candidatures.
3. **Given** un compte existant, **When** l'utilisateur tente de se connecter
   avec un mauvais mot de passe, **Then** la connexion est refusée sans
   préciser si c'est l'identifiant ou le mot de passe qui est incorrect.

---

### User Story 2 - Isolation des données entre comptes (Priority: P1)

Deux chercheurs d'emploi utilisant chacun leur propre compte ne doivent
jamais voir ni pouvoir modifier les candidatures, entretiens ou statuts de
l'autre.

**Why this priority**: C'est la garantie de sécurité centrale du passage au
multi-tenant — une fuite ici invalide tout l'intérêt de la mission.

**Independent Test**: Créer deux comptes distincts, ajouter des candidatures
différentes sur chacun, vérifier via chaque session que seules les
candidatures du compte connecté apparaissent (liste, détail, tableau de bord,
entretiens).

**Acceptance Scenarios**:

1. **Given** deux comptes A et B, chacun avec des candidatures créées sous son
   propre compte, **When** l'utilisateur A consulte sa liste de candidatures,
   **Then** seules les candidatures créées sous le compte A apparaissent.
2. **Given** un utilisateur A connecté, **When** il tente d'accéder
   directement (par identifiant de ressource) à une candidature appartenant au
   compte B, **Then** l'accès est refusé (pas de fuite d'existence ni de
   contenu).
3. **Given** deux comptes actifs, **When** chacun consulte son tableau de
   bord, **Then** les compteurs (candidatures actives, taux de réponse,
   entretiens à venir) ne reflètent que ses propres données.

---

### User Story 3 - Passerelle API unique routant vers plusieurs instances (Priority: P1)

Toute requête entrante passe par un point d'entrée unique (la passerelle) qui
vérifie l'authentification puis route la requête vers l'une des N instances
identiques de l'application.

**Why this priority**: C'est le mécanisme central du scaling multi-instance —
sans lui, il n'y a ni répartition de charge ni haute disponibilité possible.

**Independent Test**: Démarrer N instances de l'application derrière la
passerelle (simulation docker-compose), envoyer plusieurs requêtes
authentifiées, vérifier qu'elles sont bien traitées quelle que soit
l'instance qui répond, et que les requêtes vers des routes publiques
(inscription/connexion) ne nécessitent pas de session préalable.

**Acceptance Scenarios**:

1. **Given** N instances saines derrière la passerelle, **When** un
   utilisateur authentifié envoie plusieurs requêtes successives, **Then**
   chaque requête est traitée avec succès, quelle que soit l'instance qui l'a
   effectivement reçue.
2. **Given** une requête sans session valide, **When** elle cible une route
   protégée (ex: liste des candidatures), **Then** la passerelle la rejette
   avant même qu'elle n'atteigne une instance applicative.
3. **Given** une requête vers une route publique (inscription, connexion),
   **When** elle arrive sans session, **Then** la passerelle la laisse passer
   normalement.

---

### User Story 4 - Haute disponibilité : survivre à la perte d'une instance (Priority: P1)

La perte d'une instance applicative (crash, arrêt) ne doit pas interrompre le
service pour les utilisateurs — c'est le critère de succès principal de cette
mission.

**Why this priority**: C'est la motivation explicite de toute la mission
(confirmée en discovery) — sans cette garantie, ajouter un gateway/LB n'a pas
d'intérêt démontrable pour ce projet.

**Independent Test**: Avec N≥2 instances actives et du trafic en cours, arrêter
une instance et vérifier que les requêtes suivantes continuent d'aboutir sans
erreur visible côté utilisateur, puis vérifier que la passerelle cesse de
router vers l'instance arrêtée.

**Acceptance Scenarios**:

1. **Given** N≥2 instances saines et un utilisateur en cours d'utilisation,
   **When** une instance est arrêtée, **Then** les requêtes suivantes de cet
   utilisateur aboutissent normalement (routées vers une instance restante),
   sans erreur visible.
2. **Given** une instance devenue indisponible, **When** la passerelle
   effectue son prochain contrôle de santé, **Then** elle cesse de router du
   trafic vers cette instance jusqu'à ce qu'elle redevienne saine.
3. **Given** une instance arrêtée puis relancée, **When** elle redevient
   saine, **Then** la passerelle recommence à lui router du trafic.

---

### User Story 5 - Protection par limitation de débit (Priority: P2)

La passerelle protège l'application d'un abus (volontaire ou accidentel) en
limitant le nombre de requêtes qu'un même compte ou une même IP peut envoyer
sur une fenêtre de temps donnée.

**Why this priority**: Complément de robustesse à la passerelle, mais moins
critique que le routage/l'authentification/la haute disponibilité (P1)
puisqu'un usage mono-utilisateur normal n'atteint jamais ce seuil.

**Independent Test**: Envoyer un grand nombre de requêtes rapprochées depuis
un même compte et vérifier qu'au-delà du seuil, la passerelle répond par un
refus explicite plutôt que de saturer les instances.

**Acceptance Scenarios**:

1. **Given** un compte envoyant des requêtes à un rythme normal, **When** il
   reste sous le seuil défini, **Then** toutes ses requêtes sont routées
   normalement.
2. **Given** un compte dépassant le seuil de requêtes sur la fenêtre définie,
   **When** il continue d'envoyer des requêtes, **Then** la passerelle refuse
   les requêtes excédentaires avec une réponse explicite (pas une erreur
   générique indistincte d'une panne).

---

### Edge Cases

- Que se passe-t-il si **toutes** les instances deviennent indisponibles en
  même temps ? Le service est indisponible pour de vrai — la passerelle
  renvoie une erreur explicite plutôt qu'un blocage silencieux ; ce n'est pas
  un cas de haute disponibilité à masquer, juste à signaler clairement.
- Que se passe-t-il si deux instances tentent de modifier la même candidature
  au même instant (concurrence multi-instance) ? Postgres (contrairement à
  SQLite) gère nativement les écritures concurrentes ; la dernière écriture
  validée l'emporte, sans corruption — aucune garantie de verrouillage
  optimiste supplémentaire n'est requise par cette mission au-delà de ce que
  Postgres fournit par défaut.
- Que se passe-t-il si un utilisateur tente de créer un compte avec un
  identifiant déjà utilisé ? L'inscription est refusée avec un message
  explicite, sans révéler d'autre information sur le compte existant.
- Que se passe-t-il pendant la fenêtre de migration SQLite → Postgres (données
  existantes de l'unique jeu de données actuel) ? Toutes les candidatures,
  entretiens et historiques existants sont rattachés à un compte de migration
  créé pour l'occasion (voir Assumptions) — aucune donnée n'est perdue ni
  orpheline.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Description | Status |
|---|---|---|
| FR-001 | Le système DOIT permettre à un utilisateur de créer un compte (identifiant + mot de passe). | Proposed |
| FR-002 | Le système DOIT permettre à un utilisateur de se connecter et d'ouvrir une session associée à son compte. | Proposed |
| FR-003 | Le système DOIT isoler les données (candidatures, entretiens, historique de statuts) par compte — aucun compte ne peut consulter ou modifier les données d'un autre compte. | Proposed |
| FR-004 | Toutes les routes API existantes portant sur les candidatures, entretiens et tableau de bord DOIVENT être restreintes aux données du compte authentifié. | Proposed |
| FR-005 | La passerelle API DOIT être le point d'entrée unique de toute requête externe vers l'application. | Proposed |
| FR-006 | La passerelle DOIT rejeter toute requête vers une route protégée qui ne porte pas une session valide, avant qu'elle n'atteigne une instance applicative. | Proposed |
| FR-007 | La passerelle DOIT laisser passer sans session les requêtes vers les routes publiques (inscription, connexion). | Proposed |
| FR-008 | La passerelle DOIT appliquer une limitation de débit (rate limiting) par compte ou par IP, avec un seuil n'affectant pas un usage normal mono-utilisateur. | Proposed |
| FR-009 | Le répartiteur de charge DOIT distribuer les requêtes authentifiées entre N instances applicatives identiques. | Proposed |
| FR-010 | Le système DOIT détecter qu'une instance est devenue indisponible (contrôle de santé périodique) et cesser de lui router du trafic. | Proposed |
| FR-011 | La perte d'une instance NE DOIT PAS interrompre le service tant qu'au moins une instance reste saine. | Proposed |
| FR-012 | Une instance redevenue saine DOIT recommencer à recevoir du trafic. | Proposed |
| FR-013 | Le stockage DOIT être migré de SQLite vers Postgres, sans perte des données existantes. | Proposed |
| FR-014 | Plusieurs instances DOIVENT pouvoir écrire simultanément sur la base Postgres partagée sans corruption ni perte de données. | Proposed |

### Non-Functional Requirements

| ID | Description | Status |
|---|---|---|
| NFR-001 | La simulation multi-instance (N instances + passerelle + LB) DOIT pouvoir être démarrée et validée sur une machine de développement macOS ou Linux, via une seule commande d'orchestration locale (docker-compose ou équivalent) — cohérent avec la contrainte de déploiement de la charte du projet. | Proposed |
| NFR-002 | Le basculement du trafic loin d'une instance devenue indisponible DOIT prendre moins de 10 secondes après sa panne. | Proposed |
| NFR-003 | Le seuil de limitation de débit DOIT rester strictement supérieur au rythme de requêtes d'un usage personnel normal (référence : quelques dizaines de requêtes par minute maximum en usage réel), pour ne jamais bloquer un utilisateur légitime. | Proposed |
| NFR-004 | La latence additionnelle introduite par le passage à travers la passerelle DOIT rester imperceptible pour l'utilisateur (moins de 100ms ajoutés par rapport à un accès direct à une instance). | Proposed |

### Constraints

| ID | Description | Status |
|---|---|---|
| C-001 | La simulation de validation de cette mission DOIT rester exécutable sur macOS et Linux en environnement de développement (contrainte de charte, `Branch Strategy` / `Deployment Constraints`) — aucune dépendance à un service cloud managé n'est requise pour valider la mission. | Confirmed |
| C-002 | Le modèle métier existant (Candidature, Entretien, HistoriqueStatut et leurs règles) reste fonctionnellement inchangé — cette mission ajoute une entité Compte/Utilisateur et une relation de rattachement, elle ne redéfinit pas les règles métier déjà spécifiées par les missions précédentes. | Confirmed |
| C-003 | Cette mission revient explicitement sur la décision "hors périmètre : multi-utilisateur avec partage" documentée dans `docs/01-product-overview.md` — ce document DOIT être mis à jour après merge pour refléter que le multi-utilisateur est désormais implémenté (voir `EVALUATION-skill-gestion-docs.md` pour le contexte de ce type d'écart à éviter). | Confirmed |
| C-004 | Aucun fournisseur d'authentification externe (OAuth tiers, SSO) n'est requis — authentification par identifiant/mot de passe uniquement (voir Assumptions). | Confirmed |

### Key Entities

- **Utilisateur / Compte** (nouveau) — identifiant de connexion, mot de passe
  (stocké sous forme hachée, jamais en clair), date de création. Racine de
  l'isolation multi-tenant.
- **Candidature** (existante, modifiée) — gagne un rattachement obligatoire à
  un Utilisateur ; toutes les requêtes de lecture/écriture existantes sont
  scopées à ce rattachement.
- **Entretien**, **HistoriqueStatut** (existants) — isolés indirectement via
  leur rattachement à une Candidature elle-même rattachée à un Utilisateur.
- **Instance applicative** (nouveau concept opérationnel, pas une entité de
  données) — une exécution de l'application derrière la passerelle,
  interchangeable avec les autres.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0% des candidatures d'un compte n'apparaissent jamais dans une
  session d'un autre compte, sur l'ensemble des surfaces (liste, détail,
  tableau de bord, entretiens).
- **SC-002**: Arrêter une instance sur N (N≥2) pendant une session utilisateur
  active provoque 0 interruption de service perçue par cet utilisateur.
- **SC-003**: Le débit total de requêtes traitées avec succès augmente de
  façon mesurable entre une configuration à 1 instance et une configuration à
  N instances, à charge de test identique.
- **SC-004**: 100% des candidatures, entretiens et historiques existant avant
  la migration Postgres sont retrouvés, inchangés, après la migration.
- **SC-005**: Un compte dépassant le seuil de limitation de débit reçoit une
  réponse de refus explicite en moins d'1 seconde, sans jamais atteindre une
  instance applicative.

## Assumptions

- **Méthode d'authentification** : session-based standard (cookie de
  session), pas de fournisseur OAuth/SSO externe — choix par défaut
  raisonnable pour une application mono-produit sans besoin de connexion
  fédérée exprimé (C-004).
- **Migration des données existantes** : le jeu de données actuel (un seul
  ensemble de candidatures, sans notion de compte) est rattaché à un compte de
  migration créé automatiquement lors de la migration Postgres, pour qu'aucune
  donnée ne devienne orpheline (voir Edge Cases).
- **Nombre d'instances pour la simulation locale** : au moins 2 instances
  (minimum nécessaire pour démontrer la haute disponibilité), le nombre exact
  et la stratégie de répartition de charge (round-robin ou autre) sont des
  détails de conception à trancher en phase de plan, pas des décisions
  produit.
- **Décision de découpage** : confirmée explicitement par l'utilisateur en
  discovery — cette mission reste une seule mission avec des Work Packages
  internes par sous-domaine (comptes/auth, migration Postgres, passerelle,
  répartiteur de charge), plutôt que d'être scindée en plusieurs missions
  séquentielles comme le sont habituellement les missions de ce projet.
- **Portée gateway confirmée en discovery** : passerelle API complète
  (routage + authentification + rate limiting), pas un simple reverse-proxy —
  choix explicite de l'utilisateur malgré la recommandation initiale d'un
  périmètre plus restreint.
