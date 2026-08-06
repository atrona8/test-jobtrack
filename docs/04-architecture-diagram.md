# Diagramme d'architecture globale

> Statut de complétude : voir `06-docs-status.md`. Notation C4 "Conteneur"
> (niveau 2).
>
> Stack initiale (mission candidatures-01KY7EF3) : application Next.js unique
> (App Router, TypeScript) servant à la fois l'IHM et l'API applicative,
> Prisma + SQLite. **Depuis la mission gateway-multitenant-loadbalancing-01KZ91KN**,
> l'architecture est multi-instance : une passerelle API (Node.js, hors de
> l'application Next.js) fait office de point d'entrée unique — authentification,
> rate limiting et répartition de charge — devant N instances identiques de
> l'application, sur PostgreSQL partagé (remplace SQLite, nécessaire pour des
> écritures concurrentes sûres depuis plusieurs instances).

## Vue d'ensemble (synthèse de toutes les missions mergées)

![Architecture globale — JobTrack](assets/architecture-diagram.svg)

Diagramme généré via le skill `fireworks-tech-graph` (style 1 · Flat Icon),
conformément à `.docmeta/diagram-style-routing.md` (ce skill est réservé au
diagramme d'architecture globale ; les autres diagrammes du projet utilisent
`/illustre`). Régénérable à partir de `docs/assets/architecture-diagram.json`
(entrée `generate-from-template.py architecture`) si le diagramme doit être
mis à jour après une prochaine mission.

### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
C4Container
    title Architecture globale — JobTrack

    Person(chercheur, "Chercheur d'emploi")

    Container_Boundary(systeme, "JobTrack") {
        Container(gateway, "Passerelle API", "Node.js (processus autonome, hors de l'app Next.js)", "Point d'entrée unique : authentification, rate limiting, routage, répartition de charge")
        Container(ihm, "IHM Web", "Next.js App Router (React Server Components) — N instances identiques", "Interface responsive mobile + desktop")
        Container(api, "Routes API", "Next.js Route Handlers (TypeScript) — N instances identiques", "Candidatures, statuts, entretiens, tableau de bord, auth")
        ContainerDb(db, "Base de données", "PostgreSQL via Prisma", "Candidatures, historique des statuts, comptes utilisateurs, sessions")
    }

    Rel(chercheur, gateway, "Utilise", "HTTPS")
    Rel(gateway, ihm, "Route", "round-robin + contrôle de santé")
    Rel(ihm, api, "Appelle", "HTTP/REST (fetch interne Next.js)")
    Rel(api, db, "Lit/écrit", "Prisma Client")
    Rel(gateway, db, "Valide la session", "Prisma Client")
```

Seule la passerelle est exposée hors du réseau interne (aucune instance
applicative ne publie de port directement) — voir
`kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/contracts/gateway-behavior.md`.

## Détail par mission

| Mission | Conteneur(s) concerné(s) | Lien vers détail local |
|---|---|---|
| candidatures-01KY7EF3 (mergée) | IHM, Routes API, Base de données — introduit toute la stack | `kitty-specs/candidatures-01KY7EF3/docs/architecture-notes.md` |
| relances-candidatures-01KYHV1Q (mergée) | IHM uniquement (utilitaire de calcul dérivé, aucun nouveau conteneur) | `kitty-specs/relances-candidatures-01KYHV1Q/docs/architecture-notes.md` |
| entretiens-01KYJ0QN (mergée) | Routes API, Base de données (nouvelle table `Entretien`), IHM (nouvelle page + extension détail candidature) — aucun nouveau conteneur | `kitty-specs/entretiens-01KYJ0QN/docs/architecture-notes.md` |
| tableau-de-bord-01KYJ716 (mergée) | Routes API (nouveau service d'agrégation), IHM (remplace la page d'accueil) — aucun nouveau conteneur, aucune nouvelle donnée persistée | `kitty-specs/tableau-de-bord-01KYJ716/docs/architecture-notes.md` |
| archivage-candidatures-01KYM5C6 (mergée) | Base de données (nouveau champ `archivee` sur `Candidature`), Routes API (nouvelle route d'action), IHM (extension liste + détail) — aucun nouveau conteneur | `kitty-specs/archivage-candidatures-01KYM5C6/docs/architecture-notes.md` |
| recherche-filtre-candidatures-01KYQ1HX (mergée) | IHM uniquement (nouveau module pur de filtrage + extension de la page liste) — aucun nouveau conteneur, aucune route API ni schéma de base de données touché | `kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/architecture-notes.md` |
| gateway-multitenant-loadbalancing-01KZ91KN (mergée) | **Nouveau conteneur** Passerelle API ; Base de données migrée SQLite→PostgreSQL (nouvelles tables `Utilisateur`/`Session`, `Candidature` gagne `utilisateurId`) ; IHM/Routes API répliquées en N instances identiques | `kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/docs/architecture-notes.md` |

## Décisions d'architecture notables
(Une ligne par décision structurante, avec la mission qui l'a motivée — évite de
devoir relire tout l'historique Git pour comprendre un choix)

| Décision | Justification | Mission source |
|---|---|---|
| Application Next.js unique (IHM + API confondues), pas de containers séparés | Déploiement simple (C-004), usage mono-utilisateur | candidatures-01KY7EF3 |
| Prisma + SQLite (fichier) plutôt qu'une base serveur | Mono-utilisateur, pas de contrainte de scalabilité, facilite le déploiement/backup | candidatures-01KY7EF3 |
| Historique de statut en table séparée (`StatutHistorique`), jamais purgée | Garantit qu'aucune entrée n'est perdue (FR-009 candidatures) | candidatures-01KY7EF3 |
| Statut "à relancer" calculé à l'affichage (Server Component), sans colonne persistée ni job planifié | Toujours à jour sans infrastructure supplémentaire (NFR-002 relances) | relances-candidatures-01KYHV1Q |
| `entretien-service.ts` réutilise `changerStatut` existant plutôt que de dupliquer le changement de statut | Réemploie une transaction déjà testée, évite un second chemin de code pour le même invariant | entretiens-01KYJ0QN |
| Table dédiée `Entretien` (relation one-to-many vers `Candidature`) plutôt qu'un champ JSON | Requête efficace pour la vue transverse "entretiens à venir" (FR-005) | entretiens-01KYJ0QN |
| `modifierEntretien` réécrit systématiquement `lien`/`adresse` (avec un `null` explicite sur le champ devenu obsolète) lors d'un changement de mode | Évite qu'un changement de mode laisse les deux champs persistés en base malgré une requête valide (trouvé par `/spec-kitty.analyze`) | entretiens-01KYJ0QN |
| Service d'agrégation dédié (`dashboard-service.ts`) plutôt que d'étendre un service de domaine existant | Couche de lecture transverse à 3 domaines ; évite de coupler artificiellement candidatures/relances/entretiens entre eux | tableau-de-bord-01KYJ716 |
| Aucune table de cache pour les métriques du tableau de bord — tout recalculé à chaque requête, rendu explicite via `export const dynamic = "force-dynamic"` sur la route API | Cohérent avec l'approche déjà adoptée pour les relances et les entretiens à venir (calcul dérivé, pas de valeur périmée) ; rendu explicite suite à une lacune de couverture relevée par `/spec-kitty.analyze` | tableau-de-bord-01KYJ716 |
| `archivee` en champ booléen indépendant de `Statut` sur `Candidature`, plutôt qu'une nouvelle valeur d'enum ou une table séparée | Orthogonal au statut de workflow ; une candidature archivée conserve son dernier statut réel (C-002 du spec) | archivage-candidatures-01KYM5C6 |
| Route d'action dédiée `POST /api/candidatures/:id/archive`, suivant la convention déjà établie par `POST /api/candidatures/:id/statut` | Cohérence avec le pattern d'actions métier explicites déjà en place, plutôt qu'un PATCH générique qui mélangerait action et édition de formulaire | archivage-candidatures-01KYM5C6 |
| Filtrage entièrement côté client (sur les données déjà chargées par la vue courante), pas de nouveaux paramètres de requête API | Réactivité instantanée (NFR-002), pas de round-trip réseau par interaction, volume mono-utilisateur adapté ; confirmé explicitement par l'utilisateur en discovery de plan | recherche-filtre-candidatures-01KYQ1HX |
| Logique de filtrage isolée en fonction pure (`candidature-filters.ts`), séparée du composant React | Testable unitairement, cohérent avec la séparation des responsabilités déjà appliquée aux autres modules de `src/lib/` | recherche-filtre-candidatures-01KYQ1HX |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé, la stack réelle est maintenant tracée.
- Complet au vu de tous les conteneurs réellement déployés à ce jour ? Partiel — candidatures-01KY7EF3, relances-candidatures-01KYHV1Q, entretiens-01KYJ0QN, tableau-de-bord-01KYJ716 et archivage-candidatures-01KYM5C6 sont toutes mergées et vérifiées (81/81 tests, tsc, build passants) ; recherche-filtre-candidatures-01KYQ1HX est en cours (plan finalisé, implémentation à venir — décisions ci-dessus à reconfirmer après review).
- Validé par : atrona8@gmail.com le 2026-07-29
