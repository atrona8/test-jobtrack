# Research: Recherche et filtre des candidatures

## Décision 1 — Filtrage côté client vs côté serveur

- **Decision**: Le filtrage (entreprise, statut, plage de dates) s'exécute
  entièrement côté client, sur les données déjà chargées par la vue
  actuellement affichée (`GET /api/candidatures?archivee=...`), sans nouveau
  paramètre de requête ni nouvelle route.
- **Rationale**: Décision de plan explicitement confirmée par l'utilisateur.
  Le volume de données est mono-utilisateur (jusqu'à quelques centaines
  d'entrées, cf. NFR-002) — filtrer en mémoire est immédiat et évite un
  round-trip réseau à chaque frappe ou changement de case à cocher, ce qui
  atteint directement l'objectif de réactivité perçue de NFR-002 sans avoir
  à introduire de debounce.
- **Alternatives considered**: Filtrage côté serveur via de nouveaux
  paramètres de requête sur `GET /api/candidatures` (cohérent avec le pattern
  déjà utilisé par `?archivee=`) — rejeté : ajoute une latence réseau à
  chaque interaction de filtre, complexifierait l'implémentation (debounce
  nécessaire pour la recherche texte) pour un bénéfice nul vu le volume de
  données réel de ce projet.

## Décision 2 — Isolation de la logique de filtrage

- **Decision**: La logique de filtrage est extraite dans une fonction pure
  (`filtrerCandidatures`) dans `src/lib/candidature-filters.ts`, indépendante
  de React, plutôt qu'inline dans le composant de page.
- **Rationale**: Testable unitairement sans monter de composant React ;
  respecte la séparation des responsabilités (DIRECTIVE_001 du charter) déjà
  appliquée aux autres modules de `src/lib/` (`candidature-service.ts`,
  `dashboard-service.ts`).
- **Alternatives considered**: Logique de filtrage inline dans
  `page.tsx` — rejeté, mélangerait logique métier et rendu, non testable
  isolément.

## Décision 3 — Recherche par entreprise

- **Decision**: Correspondance "contient" (substring), insensible à la casse,
  sur le champ `entreprise` uniquement. Le texte de recherche est recadré
  (`trim`) avant comparaison ; un texte vide ou composé uniquement d'espaces
  n'applique aucun filtre.
- **Rationale**: Confirmé dans les Assumptions du spec — simplicité attendue
  d'un outil mono-utilisateur, pas de recherche floue/tolérante aux fautes de
  frappe.
- **Alternatives considered**: Recherche floue (Levenshtein, fuzzy-match) —
  rejeté, complexité disproportionnée pour le besoin exprimé ; recherche sur
  plusieurs champs (entreprise + poste) — rejeté, hors périmètre explicite de
  cette mission (C-001 du spec).

## Décision 4 — Filtre de statut (multi-sélection)

- **Decision**: Le filtre de statut est représenté par un ensemble de statuts
  cochés (`Set<Statut>` ou tableau) ; une candidature correspond si son
  `statutActif` appartient à cet ensemble (union). Un ensemble vide
  n'applique aucune restriction (tous les statuts passent).
- **Rationale**: Confirmé explicitement par l'utilisateur en discovery de
  specify (multi-sélection, pas un menu déroulant à choix unique).
- **Alternatives considered**: Menu déroulant à choix unique — rejeté par
  l'utilisateur.

## Décision 5 — Plage de dates

- **Decision**: Deux champs de date HTML natifs (`<input type="date">`) pour
  la date de début et la date de fin, chacun indépendamment optionnel. Une
  candidature correspond si sa `dateCandidature` est comprise dans
  l'intervalle (bornes incluses) ; une candidature sans `dateCandidature`
  n'apparaît jamais dans les résultats dès qu'un filtre de date (début ou
  fin) est actif ; une plage inversée (fin < début) produit un résultat vide
  sans erreur.
- **Rationale**: Les champs natifs évitent toute nouvelle dépendance
  (cohérent avec le Charter Check — "aucune nouvelle dépendance ajoutée") et
  suffisent au besoin exprimé ; comportement des bornes et des dates absentes
  confirmé par les Edge Cases et Acceptance Scenarios du spec.
- **Alternatives considered**: Librairie de sélecteur de dates tierce
  (ex. react-datepicker) — rejeté, complexité et dépendance non justifiées
  pour un simple champ de date.

## Décision 6 — Portée du filtre par rapport au toggle actives/archivées

- **Decision**: Les filtres s'appliquent à l'intérieur de la vue
  actuellement sélectionnée par le toggle actives/archivées existant (mission
  archivage-candidatures-01KYM5C6) — ils ne le remplacent pas et ne
  fusionnent pas les deux vues.
- **Rationale**: Confirmé explicitement par l'utilisateur en discovery de
  specify ; garde le toggle existant comme seule source de vérité pour
  actives/archivées, les nouveaux filtres n'étant qu'une restriction
  supplémentaire à l'intérieur de cette vue.
- **Alternatives considered**: Filtre cherchant à travers les deux vues
  simultanément — rejeté par l'utilisateur.
