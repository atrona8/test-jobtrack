# Research: Relances automatiques

Aucune inconnue technique ne subsiste — la mission réutilise intégralement la
stack et le modèle de données de la mission Candidatures. Ce document
consigne les décisions de conception dérivées du spec, pas des choix
technologiques nouveaux.

## Decision: Date de référence pour le calcul des 10 jours

- **Decision**: Utiliser la date du dernier événement `StatutHistorique` dont
  le statut atteint est `CANDIDATURE_ENVOYEE`, pas la date de création de la
  candidature ni le champ optionnel `dateCandidature`.
- **Rationale**: Résolu explicitement avec l'utilisateur en discovery — gère
  correctement le cas rare d'un retour manuel à ce statut (le compteur
  redémarre), et reste cohérent avec la mission Candidatures où
  `StatutHistorique` est la source de vérité pour "depuis quand" un statut est
  actif.
- **Alternatives considered**: Date de création de la candidature (rejetée —
  ne gère pas le cas de retour de statut) ; champ `dateCandidature` optionnel
  (rejeté — peut être vide ou modifié indépendamment du statut réel).

## Decision: Calcul dérivé à l'affichage, sans job planifié

- **Decision**: `estARelancer(candidature)` est une fonction pure appelée à
  chaque rendu de page (Server Component), sans champ persistant ni tâche
  planifiée (cron, worker).
- **Rationale**: NFR-002 exige que le calcul soit toujours à jour sans
  infrastructure supplémentaire ; le volume de données (usage personnel) rend
  un calcul à la volée négligeable en coût, et évite tout risque de
  désynchronisation entre une valeur stockée et l'état réel du statut.
- **Alternatives considered**: Champ `aRelancer` calculé et stocké en base à
  chaque changement de statut (rejeté — complexifie l'écriture pour un gain de
  performance non nécessaire à cette échelle, et risque de dérive si le calcul
  change plus tard) ; job planifié quotidien (rejeté — contredit
  explicitement C-001/NFR-002 et introduirait une dépendance d'infrastructure
  absente du reste du projet).

## Decision: Emplacement du code de calcul

- **Decision**: Nouveau fichier `src/app/candidatures/_lib/relance.ts`,
  suivant le même pattern que `_lib/statut.ts` existant (utilitaire pur,
  colocalisé avec les pages qui le consomment).
- **Rationale**: Cohérence avec l'organisation déjà en place dans la mission
  Candidatures ; évite la duplication de logique entre la page liste et la
  page détail (FR-006).
- **Alternatives considered**: Ajouter la logique directement dans
  `candidature-service.ts` (rejeté — ce fichier gère la persistance/accès aux
  données, pas la logique de présentation dérivée ; le garder pur data-access
  facilite les tests unitaires ciblés du calcul de relance).
