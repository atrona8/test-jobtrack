# Séquences — mission gateway-multitenant-loadbalancing-01KZ91KN

## Flux internes propres à cette mission

### Connexion et requête authentifiée à travers la passerelle

```mermaid
sequenceDiagram
    actor Chercheur
    participant Gateway as Passerelle API
    participant Auth as auth.ts (validerSession)
    participant LB as load-balancer.ts
    participant App as Instance applicative (1 parmi N)
    participant DB as PostgreSQL

    Chercheur->>Gateway: POST /api/auth/login (identifiant, motDePasse)
    Gateway->>App: Route (route publique, pas de vérif. de session)
    App->>DB: authentifier() + creerSession()
    DB-->>App: Session créée
    App-->>Gateway: 200 OK + cookie de session (httpOnly)
    Gateway-->>Chercheur: 200 OK + cookie

    Note over Chercheur,DB: Requête protégée suivante (ex: GET /api/candidatures)
    Chercheur->>Gateway: GET /api/candidatures (cookie de session)
    Gateway->>Auth: verifierSessionRequete(cookie)
    Auth->>DB: validerSession(token)
    DB-->>Auth: utilisateurId (ou null si invalide/expirée)
    Auth-->>Gateway: utilisateurId
    Gateway->>LB: selectionnerInstance() (round-robin, instances saines)
    LB-->>Gateway: URL de l'instance choisie
    Gateway->>App: Route + en-tête X-Utilisateur-Id
    App->>DB: listerCandidatures(utilisateurId, ...)
    DB-->>App: Candidatures de ce compte uniquement
    App-->>Gateway: 200 OK
    Gateway-->>Chercheur: 200 OK
```

### Bascule lors de la perte d'une instance (haute disponibilité)

```mermaid
sequenceDiagram
    actor Chercheur
    participant Gateway as Passerelle API
    participant LB as load-balancer.ts
    participant App1 as Instance A (tombe en panne)
    participant App2 as Instance B (saine)

    loop Contrôle de santé (toutes les 3s)
        Gateway->>App1: GET /api/health
        App1--xGateway: Timeout / connexion refusée (2 échecs consécutifs)
        Gateway->>LB: marquerIndisponible(Instance A)
    end

    Chercheur->>Gateway: Requête (pendant que l'instance A vient de tomber)
    Gateway->>App1: Proxy vers l'instance sélectionnée (encore A, contrôle pas encore passé)
    App1--xGateway: Connexion échoue (timeout 2s, AbortSignal)
    Gateway->>LB: marquerIndisponible(Instance A) + selectionnerInstance()
    LB-->>Gateway: Instance B
    Gateway->>App2: Retry unique (une seule fois, corps déjà lu)
    App2-->>Gateway: 200 OK
    Gateway-->>Chercheur: 200 OK (aucun échec visible côté client)
```

Ce filet de sécurité passif (retry immédiat sur détection d'échec réel), plus
le contrôle de santé actif, garantit une bascule mesurée à moins de 3
secondes en conditions réelles (voir `data-model.md`, `research.md` Décision
6, et l'historique du cycle de revue WP06 dans
`tasks/WP06-loadbalancing-docker-compose.md`).

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)

Les 2 flux globaux de `docs/05-sequence-diagrams.md` ("Ajouter une
candidature", "Consulter le tableau de bord") restent fonctionnellement
inchangés en interne — cette mission ajoute uniquement un premier saut par la
passerelle avant que la requête n'atteigne l'IHM/API, comme illustré
ci-dessus pour le cas général. `docs/05-sequence-diagrams.md` n'a pas été
réécrit pour insérer ce saut dans chacun des 2 diagrammes existants (portée
disproportionnée vis-à-vis du changement réel), mais le lecteur doit
désormais lire "IHM" dans ces diagrammes comme "une instance parmi N,
sélectionnée par la passerelle".

## Nécessaire pour cette mission ? Oui — introduit deux flux transverses réellement nouveaux (authentification via la passerelle, bascule haute disponibilité), qui n'existaient pas avant cette mission.
## Complet ? Oui — mission mergée et vérifiée (flux d'authentification vérifié manuellement en revue WP02/WP03/WP05 ; flux de bascule vérifié en conditions réelles à 3 reprises indépendantes en WP06, cf. Activity Log de `tasks/WP06-loadbalancing-docker-compose.md`).
## Validé par : atrona8@gmail.com le 2026-08-06
