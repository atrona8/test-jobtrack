# Notes d'architecture — mission recherche-filtre-candidatures-01KYQ1HX

## Composant(s) introduit(s) ou modifié(s) par cette mission
- Aucun nouveau conteneur — extension additive de l'IHM Next.js existante
  uniquement : un nouveau module pur `src/lib/candidature-filters.ts` et une
  extension de la page liste `src/app/candidatures/page.tsx`. Aucune route
  API, aucun schéma de base de données touché.

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| Filtrage entièrement côté client (sur les données déjà chargées par la vue courante) | Réactivité instantanée (NFR-002), pas de round-trip réseau par frappe, volume mono-utilisateur adapté ; décision de plan confirmée explicitement par l'utilisateur | Filtre via nouveaux paramètres de requête sur `GET /api/candidatures` (cohérent avec `?archivee=` existant) — rejeté : latence réseau par interaction, nécessiterait un debounce pour la recherche texte |
| Logique de filtrage isolée en fonction pure (`filtrerCandidatures`) dans `src/lib/`, séparée du composant React | Testable unitairement sans monter de composant ; cohérent avec la séparation des responsabilités déjà appliquée à `candidature-service.ts`/`dashboard-service.ts` | Logique de filtrage inline dans `page.tsx` — rejeté, mélangerait logique métier et rendu |
| Champs de date HTML natifs (`<input type="date">`) plutôt qu'une librairie de sélecteur de dates tierce | Aucune nouvelle dépendance nécessaire pour le besoin exprimé | Librairie tierce (ex. react-datepicker) — rejeté, complexité non justifiée |
| Filtres appliqués à l'intérieur de la vue actives/archivées existante (toggle de la mission archivage), sans la fusionner ni la remplacer | Confirmé explicitement par l'utilisateur en discovery — garde le toggle comme seule source de vérité pour actives/archivées | Filtre cherchant à travers les deux vues simultanément — rejeté par l'utilisateur |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables"
(pas de nouveau conteneur, extension additive de l'IHM uniquement).

## Nécessaire pour cette mission ? Oui — clôt UC1 (Gérer ses candidatures, volet recherche/filtre), déjà anticipé dans la synthèse globale depuis l'initialisation.
## Complet ? Oui — mission mergée et vérifiée (95/95 tests, `tsc --noEmit`, `npm run build` passants) ; implémentation conforme au plan, aucun écart (voir `spec-kitty-mission-review`).
## Validé par : atrona8@gmail.com le 2026-08-07
