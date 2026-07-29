# Description produit — orientée fonctionnelle

> Statut de complétude : voir `06-docs-status.md`. Dernière mise à jour motivée par :
> initialisation

## Vision

JobTrack aide un chercheur d'emploi à suivre ses candidatures sans perdre le
fil (relances oubliées, statut flou, entretiens ratés), là où un tableur
Excel devient illisible après une vingtaine de lignes.

## Personas

| Persona | Objectifs | Frustrations actuelles |
|---|---|---|
| Chercheur d'emploi actif (utilisateur unique en v1, pas très technique) | Suivre toutes ses candidatures en cours, ne rater aucune relance ni aucun entretien, comprendre en un coup d'œil son taux de réponse | Le tableur devient illisible après ~20 lignes ; oublie de relancer ; perd le fil du statut de chaque candidature ; a déjà raté un entretien faute d'avoir la date bien en vue |

## Périmètre fonctionnel actuel

(Reflète l'état RÉEL du système à date, pas l'ambition finale — mis à jour à
chaque mission mergée, pas en avance sur l'implémentation)

### Gestion des candidatures (création et suivi)
- Description : ajouter une candidature (entreprise + poste obligatoires,
  date de candidature, lien de l'offre, salaire visé, notes libres en
  optionnel/complétable après coup) et faire évoluer son statut au fil du
  temps.
- Statut : ✅ implémenté (mergé sur `feat/jobtrack-candidatures`)
- Mission(s) associée(s) : candidatures-01KY7EF3

### Machine à états des statuts + historique
- Description : une candidature suit un statut unique parmi Candidature
  envoyée → Réponse reçue → Entretien planifié → Entretien passé → (Offre
  reçue / Refusé / Sans réponse), avec conservation de l'historique complet
  des changements de statut et leur date.
- Statut : ✅ implémenté (mergé sur `feat/jobtrack-candidatures`)
- Mission(s) associée(s) : candidatures-01KY7EF3

### Rappels de relance
- Description : une candidature au statut "Candidature envoyée" depuis plus
  de 10 jours sans changement remonte comme "à relancer" (badge visuel a
  minima, notification push non requise).
- Statut : ✅ implémenté (mergé sur `feat/jobtrack-candidatures`)
- Mission(s) associée(s) : relances-candidatures-01KYHV1Q

### Entretiens à venir
- Description : liste des entretiens à venir (date/heure), visio (lien) ou
  présentiel (adresse) ; une candidature peut avoir plusieurs entretiens ;
  l'ajout d'un entretien fait automatiquement passer le statut de la
  candidature à "Entretien planifié".
- Statut : ✅ implémenté (mergé sur `feat/jobtrack-candidatures`)
- Mission(s) associée(s) : entretiens-01KYJ0QN

### Tableau de bord
- Description : nombre de candidatures actives, taux de réponse (période
  sélectionnable 7/30/90 jours), nombre d'entretiens cette semaine, et vue
  "Aujourd'hui" (relances + entretiens du jour) ; remplace la page d'accueil.
- Statut : ✅ implémenté (mergé sur `feat/jobtrack-candidatures`)
- Mission(s) associée(s) : tableau-de-bord-01KYJ716

### Archivage
- Description : archiver une candidature (refusée ou abandonnée, mais aussi
  n'importe quel autre statut) sans la supprimer, pour garder l'historique et
  analyser plus tard ; réversible (désarchivage) ; exclut la candidature du
  compteur "candidatures actives" du tableau de bord.
- Statut : ✅ implémenté (mergé sur `feat/jobtrack-candidatures`)
- Mission(s) associée(s) : archivage-candidatures-01KYM5C6

### Recherche / filtre
- Description : rechercher/filtrer les candidatures par entreprise
  (correspondance partielle insensible à la casse), par statut
  (multi-sélection), ou par plage de dates de candidature ; filtres
  combinables, appliqués à l'intérieur de la vue actives/archivées existante.
- Statut : 🚧 en cours (plan finalisé, implémentation à venir)
- Mission(s) associée(s) : recherche-filtre-candidatures-01KYQ1HX

## Hors périmètre (confirmé)
- Multi-utilisateur avec partage (v1 mono-utilisateur, ouverture future envisagée mais non spécifiée)
- Intégration email automatique (parsing de mails de réponse)
- Application mobile native (le web responsive suffit)
- Génération de CV ou lettre de motivation
- Import LinkedIn automatique

## Glossaire métier
(Recopié et tenu à jour depuis le PRD initial, complété au fil des missions si de
nouveaux termes apparaissent)

| Terme | Définition |
|---|---|
| Candidature active | Candidature pas encore au statut Refusé/Sans réponse/archivée |
| Relance | Action de recontacter l'entreprise après un silence |
| Taux de réponse | (nb candidatures ayant eu au moins une réponse) / (nb candidatures envoyées) sur une période donnée |

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé par l'utilisateur.
- Complet au vu de l'état actuel du système ? Partiel — 5 domaines sur 7 sont ✅ implémentés (candidatures-01KY7EF3, relances-candidatures-01KYHV1Q, entretiens-01KYJ0QN, tableau-de-bord-01KYJ716, archivage-candidatures-01KYM5C6, toutes mergées et vérifiées), 1 domaine 🚧 en cours (Recherche/filtre, plan finalisé), 1 domaine reste 📋 planifié (Export CSV).
- Validé par : atrona8@gmail.com le 2026-07-29
