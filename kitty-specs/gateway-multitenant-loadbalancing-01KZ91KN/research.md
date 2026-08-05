# Research: Gateway, auth multi-tenant et load balancing

## Décision 1 — Migration SQLite → PostgreSQL via le provider Prisma standard

- **Decision**: Basculer `prisma/schema.prisma` du provider `sqlite` vers
  `postgresql`, sans changer d'ORM. Un script de migration ponctuel rattache
  toutes les données existantes (candidatures, entretiens, historiques) à un
  compte de migration créé pour l'occasion.
- **Rationale**: Prisma abstrait déjà le datasource — c'est un changement de
  provider, pas une réécriture de la couche d'accès aux données. Postgres
  gère nativement les écritures concurrentes depuis plusieurs connexions
  (processus), condition structurelle pour FR-014.
- **Alternatives considered**: Garder SQLite en mode WAL (Write-Ahead
  Logging) — rejeté : WAL améliore la concurrence lecture/écriture *au sein
  d'un même processus/hôte*, mais ne résout pas le cas de plusieurs instances
  (potentiellement plusieurs conteneurs) écrivant simultanément sur le même
  fichier, risque de corruption confirmé par la documentation SQLite
  elle-même pour ce pattern d'usage.

## Décision 2 — Scoping multi-tenant explicite par paramètre, pas par middleware implicite

- **Decision**: Chaque fonction de `candidature-service.ts` et
  `dashboard-service.ts` reçoit désormais un `utilisateurId` explicite en
  paramètre et l'inclut dans chaque clause `where` Prisma. Pas de middleware
  Prisma qui injecterait automatiquement le filtre.
- **Rationale**: SC-001 (0% de fuite entre comptes) est la propriété de
  sécurité la plus critique de cette mission — elle doit être auditable
  fonction par fonction à la lecture du code, pas dépendre d'un mécanisme
  global implicite qu'un futur changement pourrait contourner sans que ce
  soit visible localement.
- **Alternatives considered**: Middleware Prisma (`$use` / extension client)
  injectant automatiquement `where: { utilisateurId }` sur tous les modèles
  concernés — rejeté : plus concis, mais rend le scoping invisible au point
  d'appel ; un reviewer ne peut plus vérifier la propriété d'isolation en
  lisant une fonction de service isolément, il doit connaître et faire
  confiance à un mécanisme transverse.

## Décision 3 — Sessions stockées dans Postgres, pas de JWT

- **Decision**: Table `Session` dédiée (token, `utilisateurId`, date
  d'expiration). La passerelle valide chaque requête protégée en cherchant le
  token de session (cookie) dans cette table via Prisma.
- **Rationale**: Confirmé explicitement par l'utilisateur en interrogation de
  plan — réutilise le seul nouveau datastore déjà introduit (Postgres) plutôt
  que d'ajouter Redis, tout en gardant une révocation de session possible côté
  serveur (suppression de la ligne), ce qu'un JWT stateless ne permet pas
  sans mécanisme de liste noire additionnel.
- **Alternatives considered**: Cookie signé sans état serveur (JWT) — rejeté
  par l'utilisateur (révocation impossible avant expiration) ; Redis dédié —
  rejeté, éviterait une 3ᵉ brique d'infrastructure alors que Postgres suffit
  au volume de sessions d'un usage mono-utilisateur-par-compte.

## Décision 4 — Hachage de mot de passe via `crypto.scrypt` natif

- **Decision**: `crypto.scrypt` (module `crypto` de Node.js, déjà disponible
  sans dépendance ajoutée), sel aléatoire unique par mot de passe stocké à
  côté du hash.
- **Rationale**: Confirmé explicitement par l'utilisateur — zéro nouvelle
  dépendance npm, `scrypt` est un algorithme de hachage de mot de passe
  reconnu (résistant au calcul massivement parallèle), suffisant pour ce
  volume d'utilisateurs.
- **Alternatives considered**: bcrypt/argon2 via librairie dédiée — rejeté
  par l'utilisateur (nouvelle dépendance non nécessaire ici).

## Décision 5 — Répartition de charge en round-robin, pas de stratégie pondérée

- **Decision**: La passerelle maintient une liste des instances actuellement
  saines et sélectionne la suivante en round-robin simple à chaque requête.
- **Rationale**: Suffisant pour démontrer SC-003 (débit total qui augmente
  avec le nombre d'instances) à l'échelle visée par ce projet (usage
  personnel, pas de charge hétérogène entre instances puisqu'elles sont
  strictement identiques).
- **Alternatives considered**: Least-connections ou pondéré par charge
  observée — rejeté, complexité disproportionnée : les instances étant
  identiques et sans état propre, round-robin distribue déjà la charge de
  façon équitable.

## Décision 6 — Contrôle de santé HTTP périodique, seuil calibré sur NFR-002

- **Decision**: La passerelle interroge `GET /api/health` de chaque instance
  toutes les 3 secondes ; une instance est marquée indisponible après 2
  échecs consécutifs (donc détectée en au plus ~6-9s), et retirée
  immédiatement de la rotation round-robin.
- **Rationale**: Directement calibré pour satisfaire NFR-002 (bascule de
  trafic en moins de 10s après la panne), avec une marge suffisante pour
  éviter les faux positifs sur un ralentissement transitoire isolé (d'où les
  2 échecs consécutifs plutôt qu'un seul).
- **Alternatives considered**: Détection passive uniquement (marquer une
  instance indisponible seulement quand une requête réelle échoue vers elle)
  — rejeté seul : plus simple, mais fait porter la détection de panne sur le
  trafic utilisateur réel plutôt que de l'anticiper ; combiné avec le
  contrôle actif ci-dessus en filet de sécurité supplémentaire (une requête
  qui échoue quand même vers une instance retire immédiatement celle-ci de la
  rotation, sans attendre le prochain cycle de contrôle).

## Décision 7 — Rate limiting en mémoire, fenêtre fixe par utilisateur/IP

- **Decision**: Compteur en mémoire dans le processus passerelle (fenêtre
  fixe d'1 minute), clé = `utilisateurId` pour les requêtes authentifiées,
  IP pour les requêtes vers les routes publiques (inscription/connexion,
  avant authentification). Seuil par défaut : 120 requêtes/minute (NFR-003 :
  très au-dessus d'un usage personnel réel).
- **Rationale**: La passerelle reste un processus unique dans le périmètre de
  cette mission (confirmé en discovery, IC-04) — un état en mémoire est donc
  cohérent et évite d'ajouter Postgres/Redis comme dépendance supplémentaire
  juste pour le rate limiting.
- **Alternatives considered**: Token bucket — rejeté, précision supplémentaire
  non nécessaire au seuil visé (protection contre l'abus, pas contrôle fin du
  trafic) ; état partagé (Postgres/Redis) — rejeté pour la même raison que la
  Décision 3 évoque pour les sessions : un seul processus passerelle rend
  l'état partagé inutile ici.

## Décision 8 — Topologie docker-compose : N instances + 1 passerelle + 1 Postgres, réseau Docker partagé

- **Decision**: `docker-compose.yml` déclare un service `postgres`, un
  service `gateway`, et N services d'application identiques (même image,
  construite depuis un seul `Dockerfile`), tous sur le réseau Docker interne
  par défaut du projet compose — la passerelle atteint chaque instance par
  son nom de service DNS Docker.
- **Rationale**: Reproductible en une seule commande (`docker compose up`)
  sur macOS et Linux (NFR-001), isolation process/réseau réaliste (chaque
  instance est un conteneur distinct, contrairement à N processus `next
  start` sur le même hôte), et `docker compose stop <service>` simule
  fidèlement une panne d'instance pour valider US4/SC-002 (voir
  `quickstart.md`).
- **Alternatives considered**: Scripts shell lançant N processus Node natifs
  sur des ports différents — rejeté en Complexity Tracking (plan.md) : ne
  reproduit pas l'isolation réelle d'un déploiement multi-instance et rend le
  scénario de panne plus fragile à documenter/reproduire.
