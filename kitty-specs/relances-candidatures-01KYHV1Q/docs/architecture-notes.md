# Notes d'architecture — mission relances-candidatures-01KYHV1Q

## Composant(s) introduit(s) ou modifié(s) par cette mission
- Aucun nouveau conteneur — extension de l'application Next.js existante
  (mission candidatures-01KY7EF3) : un nouvel utilitaire pur
  `src/app/candidatures/_lib/relance.ts`, consommé par les pages liste et
  détail déjà en place.

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| Calcul dérivé à l'affichage (Server Component), aucune colonne persistée ni job planifié | NFR-002 : toujours à jour sans infrastructure supplémentaire ; volumes personnels rendent le calcul à la volée négligeable | Champ `aRelancer` stocké et recalculé à chaque changement de statut (rejeté — complexifie l'écriture pour un gain de perf non nécessaire) ; job planifié quotidien (rejeté — contredit C-001/NFR-002) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables" (pas de nouveau conteneur, une ligne de décision de conception ajoutée).

## Nécessaire pour cette mission ? Oui — la décision "calcul dérivé sans job planifié" mérite d'être tracée pour ne pas être remise en cause silencieusement plus tard.
## Complet ? Partiel — reflète le plan (`plan.md`, `research.md`), pas encore le code implémenté ; à confirmer après `/spec-kitty.review`.
## Validé par : atrona8@gmail.com le 2026-07-27
