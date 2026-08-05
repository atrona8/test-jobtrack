# Contrat de comportement — passerelle API

> Ce contrat n'est pas une API REST au sens classique : il décrit le
> comportement interne, non négociable, du processus `gateway/` face à toute
> requête entrante. Sert de base à la Review Guidance des WPs touchant
> `gateway/` (à définir en tasks) et aux scénarios de `quickstart.md`.

## Routage

1. Toute requête HTTP externe arrive d'abord sur la passerelle — jamais
   directement sur une instance applicative (FR-005). Dans la simulation
   docker-compose, seul le port de la passerelle est exposé à l'hôte ; les
   instances applicatives ne le sont pas.
2. La passerelle détermine si la route ciblée est publique
   (`/api/auth/register`, `/api/auth/login`, les pages de connexion/inscription)
   ou protégée (tout le reste).
3. Route publique → transmise directement à une instance sélectionnée par le
   répartiteur de charge, sans vérification de session (FR-007).
4. Route protégée → la passerelle vérifie d'abord la session (voir
   "Authentification" ci-dessous) ; en cas d'échec, elle répond directement
   sans jamais transmettre la requête à une instance (FR-006).

## Authentification

1. La passerelle lit le cookie de session de la requête entrante.
2. Absence de cookie, ou token introuvable, ou session expirée → réponse
   `401` immédiate, requête non transmise à une instance.
3. Session valide → la passerelle transmet la requête à l'instance
   sélectionnée en ajoutant un en-tête interne (ex: `X-Utilisateur-Id`)
   portant l'identifiant de l'utilisateur authentifié ; l'instance applicative
   fait confiance à cet en-tête **uniquement** parce que le port applicatif
   n'est jamais exposé directement (voir "Routage" point 1) — aucune requête
   ne peut atteindre une instance sans être passée par ce contrôle.

## Rate limiting

1. Clé de comptage : `utilisateurId` si authentifié, IP source sinon (routes
   publiques uniquement).
2. Fenêtre fixe d'1 minute, seuil 120 requêtes (NFR-003) — voir
   `research.md` Décision 7 et `data-model.md` pour la structure en mémoire.
3. Dépassement → réponse `429` immédiate, requête non transmise à une
   instance (FR-008, SC-005 : refus explicite en moins d'1 seconde).

## Répartition de charge et contrôle de santé

1. Round-robin strict parmi les instances actuellement marquées saines
   (`research.md` Décision 5).
2. Contrôle actif : `GET /api/health` sur chaque instance toutes les 3
   secondes ; 2 échecs consécutifs → instance retirée de la rotation
   (`research.md` Décision 6).
3. Filet de sécurité passif : si une requête réelle échoue vers l'instance
   sélectionnée (connexion refusée/timeout), la passerelle la retire
   immédiatement de la rotation sans attendre le prochain cycle de contrôle,
   puis retente la requête sur l'instance suivante disponible (retry
   transparent pour l'utilisateur, une seule tentative de retry).
4. Une instance qui redevient saine (contrôle de santé positif) réintègre la
   rotation dès le prochain cycle (FR-012).
5. Si **toutes** les instances sont indisponibles, la passerelle répond
   `503` explicitement (voir Edge Cases de spec.md — ce n'est pas un cas à
   masquer).
