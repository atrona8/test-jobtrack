# Notes d'architecture — mission gateway-multitenant-loadbalancing-01KZ91KN

## Composant(s) introduit(s) ou modifié(s) par cette mission
- **Nouveau conteneur** : Passerelle API (`gateway/`), processus Node.js
  autonome hors de `src/app/` — point d'entrée unique du trafic externe
  (authentification, rate limiting, routage, répartition de charge).
- **Conteneur migré** : Base de données, SQLite → PostgreSQL (nécessaire pour
  des écritures concurrentes sûres depuis plusieurs instances) ; nouvelles
  tables `Utilisateur`/`Session`, `Candidature` gagne `utilisateurId`
  obligatoire.
- **Conteneur répliqué** : IHM Web + Routes API, jusqu'ici un seul
  déployable, désormais N (3 en pratique) instances identiques derrière la
  passerelle, aucune exposée directement (aucun port publié hors de la
  passerelle).

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| PostgreSQL remplace SQLite | Écritures concurrentes multi-instance sûres (FR-014) ; SQLite mono-écrivain aurait réintroduit un point unique de défaillance | Volume partagé pour le fichier SQLite — rejeté, risque de corruption documenté par SQLite lui-même dans ce pattern d'usage |
| Passerelle en processus Node.js séparé (`node:http`, aucune dépendance npm) | Testable indépendamment du cycle de build Next.js ; reste hors de `src/app/` puisque ce n'est pas une route Next.js | Passerelle intégrée à l'application Next.js elle-même — rejeté, casserait la réplication (chaque instance devrait alors faire aussi passerelle) |
| Scoping utilisateur explicite par paramètre (`utilisateurId` en premier argument), pas de middleware Prisma implicite | Auditable fonction par fonction en revue ; propriété de sécurité critique (SC-001, 0% de fuite entre comptes) ne doit pas dépendre d'un mécanisme transverse invisible au point d'appel | Middleware Prisma injectant automatiquement le filtre — rejeté, rend le scoping invisible à la lecture d'une fonction isolée |
| Sessions stockées dans Postgres (table `Session`), pas de JWT | Révocation de session possible côté serveur ; réutilise le seul nouveau datastore déjà introduit | JWT stateless — rejeté (pas de révocation avant expiration) ; Redis dédié — rejeté (3ᵉ brique d'infra non justifiée à ce volume) |
| `X-Utilisateur-Id` : l'application fait confiance à cet en-tête uniquement parce qu'aucun port applicatif n'est jamais publié directement | Seule garantie needed vu la topologie docker-compose ; documenté comme risque architectural si la topologie change un jour (voir `EVALUATION` / revue post-merge de cette mission) | Second facteur (HMAC, mTLS) entre passerelle et instances — jugé hors périmètre de cette mission, recommandé en suivi avant un déploiement réel |
| Round-robin simple, pas de pondération | Instances strictement identiques et sans état propre, round-robin distribue déjà équitablement | Least-connections / pondéré — rejeté, complexité disproportionnée |
| Timeout explicite (`AbortSignal.timeout`) sur la requête proxy sortante de la passerelle | Ajouté en cycle 2 de revue WP06 : sans lui, le filet de sécurité passif ne réagissait qu'aux erreurs socket immédiates, laissant le basculement réel dépendre des délais TCP par défaut de l'OS (mesuré 5-6s) plutôt que d'une garantie du code | Aucune (bug corrigé, pas de compromis restant) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md` (nouveau conteneur
Passerelle API, migration Postgres, réplication N instances) et
`docs/03-context-diagram.md` (le système `JobTrack` accueille désormais
plusieurs comptes/utilisateurs, plus un seul acteur mono-utilisateur).

## Nécessaire pour cette mission ? Oui — changement structurel majeur de l'architecture globale.
## Complet ? Oui — mission mergée et vérifiée (146/146 tests, `tsc --noEmit`, `npm run build` passants ; revue post-merge `spec-kitty-mission-review` : PASS WITH NOTES, aucun finding bloquant).
## Validé par : atrona8@gmail.com le 2026-08-06
