# Notes d'architecture — mission candidatures-01KY7EF3

## Composant(s) introduit(s) ou modifié(s) par cette mission
- **Application Next.js unique** (App Router) : sert à la fois l'IHM (Server
  Components + pages `src/app/candidatures/**`) et l'API applicative (routes
  `src/app/api/candidatures/**`) — un seul déployable, pas de séparation
  frontend/backend en containers distincts.
- **Prisma + SQLite** : ORM et base de données fichier (`data/*.db`), migrations
  versionnées dans `prisma/migrations/`.
- **Vitest** : tests unitaires (`tests/unit/`) et d'intégration API
  (`tests/integration/`).

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| Un seul déployable Next.js (IHM + API confondues) plutôt que 2 containers séparés | Contrainte C-004 : déployable sur hébergement simple, sans infrastructure compliquée ; usage mono-utilisateur | Frontend/backend séparés (rejeté — complexité de déploiement non justifiée pour un projet perso) |
| SQLite via Prisma plutôt qu'une base serveur (Postgres, etc.) | Mono-utilisateur, données personnelles uniquement, pas de contrainte de scalabilité ; fichier facile à sauvegarder/déployer | Base serveur dédiée (rejetée — complexité opérationnelle disproportionnée) |
| Historique de statut en table séparée (`StatutHistorique`) plutôt qu'un champ JSON sur `Candidature` | Garantit qu'aucune entrée n'est jamais écrasée (FR-009), requêtable et testable simplement via Prisma | Champ JSON append-only (rejeté — plus fragile à valider, moins requêtable) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables" — remplace le placeholder générique par la stack réellement choisie.

## Nécessaire pour cette mission ? Oui — première mission, fixe la stack pour tout le reste du projet.
## Complet ? Oui — reflète le code réellement mergé et vérifié (`npx vitest run`, `npx tsc --noEmit`, `npm run build` tous passants sur `feat/jobtrack-candidatures`).
## Validé par : atrona8@gmail.com le 2026-07-27
