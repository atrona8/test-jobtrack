# Notes d'architecture — mission relances-candidatures-01KYHV1Q

## Composant(s) introduit(s) ou modifié(s) par cette mission
- Aucun nouveau conteneur — extension de l'application Next.js existante
  (mission candidatures-01KY7EF3) : un nouvel utilitaire pur
  `src/app/candidatures/_lib/relance.ts`, consommé par les pages liste et
  détail déjà en place.
- **Écart découvert en implémentation (WP02)** : `listerCandidatures()`
  (`src/lib/candidature-service.ts`) et la route `GET /api/candidatures`
  (`src/app/api/candidatures/route.ts`) ont dû être étendus pour inclure la
  relation `historique`, absente de la réponse liste initiale (seule la
  route détail l'exposait). Correction additive uniquement — même route,
  aucune migration, aucun nouveau champ — vérifiée non-régressive en review
  (suite de tests de candidatures-01KY7EF3 toujours verte).

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| Calcul dérivé à l'affichage (Server Component), aucune colonne persistée ni job planifié | NFR-002 : toujours à jour sans infrastructure supplémentaire ; volumes personnels rendent le calcul à la volée négligeable | Champ `aRelancer` stocké et recalculé à chaque changement de statut (rejeté — complexifie l'écriture pour un gain de perf non nécessaire) ; job planifié quotidien (rejeté — contredit C-001/NFR-002) |
| Étendre `listerCandidatures()`/`GET /api/candidatures` pour inclure `historique` plutôt qu'ajouter un fetch client dédié | Le plan supposait à tort que la liste exposait déjà l'historique ; l'alternative (fetch par ligne) aurait ajouté un aller-retour réseau interdit par NFR-002 | Nouveau fetch client par candidature (rejeté — coûteux et redondant) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables" (pas de nouveau conteneur, une ligne de décision de conception ajoutée).

## Nécessaire pour cette mission ? Oui — la décision "calcul dérivé sans job planifié" mérite d'être tracée pour ne pas être remise en cause silencieusement plus tard.
## Complet ? Oui — mission mergée et vérifiée (tests/build passants sur `feat/jobtrack-candidatures`) ; reflète le code réellement livré, y compris l'écart découvert en implémentation.
## Validé par : atrona8@gmail.com le 2026-07-27
