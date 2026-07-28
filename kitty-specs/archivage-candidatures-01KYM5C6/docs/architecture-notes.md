# Notes d'architecture — mission archivage-candidatures-01KYM5C6

## Composant(s) introduit(s) ou modifié(s) par cette mission
- Aucun nouveau conteneur — extension additive de l'application Next.js
  existante : nouveau champ `archivee` sur `Candidature` (migration Prisma),
  extension de `candidature-service.ts` (archiver/désarchiver, filtre de
  liste), nouvelle route d'action `POST /api/candidatures/:id/archive`,
  extension de `dashboard-service.ts` (mission tableau-de-bord-01KYJ716,
  déjà mergée) pour exclure les archivées de `candidaturesActives`.

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| `archivee` en champ booléen indépendant de `Statut`, pas une nouvelle valeur d'enum | Orthogonal au statut de workflow ; une candidature archivée conserve son dernier statut réel (C-002 du spec) | 8e valeur d'enum `ARCHIVEE` (rejeté — perdrait le statut réel au moment de l'archivage) |
| Filtre `?archivee=true\|false` sur la route `GET /api/candidatures` existante, plutôt qu'une route de liste dédiée | La vue "Archivées" est un simple filtre de la même collection, pas une ressource distincte (confirmé en discovery de plan) | Toggle purement côté client sur des données toujours entièrement chargées (rejeté — chargerait les archivées par défaut, contredisant "masquée par défaut" au niveau de la source de vérité) |
| Route d'action dédiée `POST /api/candidatures/:id/archive` plutôt qu'un PATCH générique | Cohérence avec la convention déjà établie par `POST /api/candidatures/:id/statut` pour les actions métier binaires | Étendre `PATCH /api/candidatures/:id` (`mettreAJourCandidature`) pour accepter `archivee` (rejeté — mélangerait action métier et édition de formulaire) |
| Exclusion des archivées limitée à `compterCandidaturesActives` dans `dashboard-service.ts` — vue Aujourd'hui et entretiens de la semaine inchangés | Confirmé explicitement par l'utilisateur après détection d'une incohérence entre une première rédaction du spec et C-003 ; périmètre volontairement restreint pour cette mission | Filtrer aussi `obtenirVueAujourdhui`/`compterEntretiensCetteSemaine` sur `archivee` (rejeté par l'utilisateur — hors périmètre, extension future possible) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables"
(pas de nouveau conteneur, extension additive du modèle Candidature).

## Nécessaire pour cette mission ? Oui — clôt une contrainte laissée ouverte par la mission tableau-de-bord-01KYJ716 (C-001 : "le statut archivée n'existe pas encore").
## Complet ? Oui — mission mergée et vérifiée ; l'implémentation réelle suit le plan sans écart. Note de process (pas un écart de conception) : WP01 a nécessité un cycle de correction en review (ajout d'un test manquant vérifiant que `archivee` apparaît bien dans la sortie sérialisée) avant approbation — le code lui-même était correct dès la première itération.
## Validé par : atrona8@gmail.com le 2026-07-28
