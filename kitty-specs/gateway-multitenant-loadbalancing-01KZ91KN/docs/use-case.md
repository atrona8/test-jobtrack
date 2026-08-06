# Cas d'usage — mission gateway-multitenant-loadbalancing-01KZ91KN

## Cas d'usage propres à cette mission

```mermaid
flowchart LR
    Chercheur@{ img: "/icons/actor.svg", label: "Chercheur d'emploi", pos: "b", w: 40, h: 60, constraint: "off" }
    UC0(("Créer un compte<br/>et se connecter"))
    Chercheur --> UC0
```

UC0 est le préalable à tous les autres cas d'usage du projet (voir
`docs/02-use-case-diagram.md`) — chaque candidature, entretien et vue de
tableau de bord est désormais rattaché à un compte utilisateur plutôt qu'à un
jeu de données global partagé. Couvre l'inscription, la connexion, et la
déconnexion (FR-001, FR-002 du spec de cette mission).

## Lien avec la synthèse globale
Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC0 (Créer un compte
et se connecter).

## Nécessaire pour cette mission ? Oui — correspond directement à FR-001/FR-002 du spec.
## Complet ? Oui — mission mergée et vérifiée (13/13 tests `auth.test.ts`, vérification manuelle live des parcours inscription/connexion/déconnexion en revue WP02 et WP03).
## Validé par : atrona8@gmail.com le 2026-08-06
