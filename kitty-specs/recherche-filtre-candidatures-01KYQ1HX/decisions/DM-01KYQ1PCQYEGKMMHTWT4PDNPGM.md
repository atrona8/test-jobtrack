# Decision Moment `01KYQ1PCQYEGKMMHTWT4PDNPGM`

- **Mission:** `recherche-filtre-candidatures-01KYQ1HX`
- **Origin flow:** `plan`
- **Slot key:** `plan.architecture.filter-execution`
- **Input key:** `filter_execution_location`
- **Status:** `resolved`
- **Created:** `2026-07-29T13:40:45.950441+00:00`
- **Resolved:** `2026-07-29T14:01:23.479547+00:00`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

Où les filtres (entreprise, statut, dates) doivent-ils s'exécuter : côté client sur les données déjà chargées par la vue courante, ou côté serveur via de nouveaux paramètres de requête sur l'API existante ?

## Options

- Côté client (filtrage instantané sur les données déjà chargées)
- Côté serveur (nouveaux paramètres de requête API, cohérent avec le filtre archivée existant)

## Final answer

Côté client (filtrage instantané sur les données déjà chargées par la vue courante)

## Rationale

_(none)_

## Change log

- `2026-07-29T13:40:45.950441+00:00` — opened
- `2026-07-29T14:01:23.479547+00:00` — resolved (final_answer="Côté client (filtrage instantané sur les données déjà chargées par la vue courante)")
