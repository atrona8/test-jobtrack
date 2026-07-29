# Séquences — mission recherche-filtre-candidatures-01KYQ1HX

## Jugé non nécessaire pour cette mission le 2026-07-29, voir 06-docs-status.md pour la justification.

Le filtrage est entièrement côté client : la page liste
(`src/app/candidatures/page.tsx`) applique la fonction pure
`filtrerCandidatures()` sur les données déjà chargées par le flux de
récupération existant (`GET /api/candidatures?archivee=...`, inchangé par
cette mission). Aucune nouvelle interaction inter-composants ou
composant↔API n'est introduite — le flux `IHM → API → service → DB` déjà
documenté dans `docs/05-sequence-diagrams.md` reste strictement inchangé.

## Nécessaire pour cette mission ? Non — aucune nouvelle interaction inter-composants ou nouvel appel réseau ; le filtrage est un calcul en mémoire sur des données déjà obtenues par un flux existant et non modifié.
## Complet ? Non applicable (document jugé non nécessaire).
## Validé par : atrona8@gmail.com le 2026-07-29
