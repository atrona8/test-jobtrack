# PRD — JobTrack

> Structuré à partir du dump brut fourni par l'utilisateur le 2026-07-23.
> Aucune reformulation de sens, aucun détail supprimé — uniquement réparti par section.

## 1. Vision produit

**Problème résolu** : suivre ses candidatures d'emploi sans que ça devienne
illisible. L'utilisateur en a marre des tableurs Excel qui deviennent
illisibles après 20 lignes. Quand on postule à beaucoup d'offres en même
temps, on perd le fil — on oublie de relancer, on ne sait plus où on en est,
on rate des entretiens parce qu'on a oublié la date.

**Utilisateurs cibles** : l'utilisateur lui-même dans un premier temps —
chercheur d'emploi actif, pas très technique, veut un outil rapide à utiliser
sur mobile et desktop. Pensé pour qu'on puisse plus tard ouvrir l'outil à
d'autres chercheurs d'emploi (multi-utilisateur envisagé pour une version
future, hors périmètre v1).

**Proposition de valeur** : un outil simple, mono-utilisateur au début, pour
remplacer le tableur : ajout rapide d'une candidature, suivi de statut avec
historique, rappels de relance visuels, vue des entretiens à venir, et un
tableau de bord synthétique.

## 2. Périmètre fonctionnel détaillé

### 2.1 Gestion des candidatures — création

- Ajouter une candidature avec les champs suivants :
  - Entreprise (obligatoire)
  - Poste (obligatoire)
  - Date de candidature
  - Lien vers l'offre (optionnel)
  - Salaire visé (optionnel)
  - Notes libres
- Règle métier explicite : le flux de création doit être le plus rapide
  possible — entreprise + poste devraient suffire pour créer la candidature,
  le reste est optionnel/complétable après coup.

### 2.2 Statut de la candidature et historique

- Étapes de statut possibles :
  1. Candidature envoyée
  2. Réponse reçue
  3. Entretien planifié
  4. Entretien passé
  5. Puis un état terminal parmi : Offre reçue / Refusé / Sans réponse
- Règle métier explicite : une candidature ne peut avoir qu'un seul statut à
  la fois (machine à états), mais l'historique complet des changements de
  statut doit être conservé, avec la date de chaque changement.

### 2.3 Rappels de relance

- Règle métier explicite : si une candidature est au statut "Candidature
  envoyée" depuis plus de 10 jours sans changement, elle doit remonter comme
  "à relancer" quelque part dans l'interface.
- Pas obligatoirement une notification push — au minimum un badge visuel
  suffit.

### 2.4 Entretiens à venir

- Liste des entretiens à venir avec date/heure, pour ne pas en manquer un.
- Un entretien peut être :
  - En visio (avec un lien)
  - En présentiel (avec une adresse)

### 2.5 Tableau de bord

- Nombre total de candidatures actives (voir définition dans le glossaire).
- Taux de réponse = réponses reçues / total envoyées (voir définition dans le
  glossaire).
- Nombre d'entretiens cette semaine.

### 2.6 Archivage

- Possibilité d'archiver une candidature (refusée ou abandonnée) sans la
  supprimer.
- Objectif explicite : garder l'historique pour analyser plus tard pourquoi
  ça n'a pas marché.

### 2.7 Recherche / filtre

- Recherche/filtre par entreprise, par statut, ou par plage de dates.

## 3. Hors périmètre (v1)

Explicitement exclu pour cette version :
- Multi-utilisateur avec partage.
- Intégration email automatique (parsing de mails de réponse).
- Application mobile native (le web responsive suffit).
- Génération de CV ou lettre de motivation.
- Import LinkedIn automatique.

## 4. Acteurs et systèmes externes

- Aucun système externe pour la v1.
- Tout est saisi manuellement par l'utilisateur.
- Pas d'API tierce.
- Un seul acteur humain : l'utilisateur (chercheur d'emploi), mono-utilisateur
  pour la v1.

## 5. Contraintes techniques connues

- Aucune stack imposée — projet personnel, libre choix technique.
- Doit être déployable facilement (hébergement simple, pas d'infrastructure
  compliquée).
- Doit fonctionner correctement sur mobile (responsive) et desktop.
- Pas besoin de fonctionnement hors-ligne.
- Aucune contrainte réglementaire particulière mentionnée : mono-utilisateur,
  données personnelles stockées uniquement pour l'utilisateur lui-même.

## 6. Flux critiques identifiés

### 6.1 Flux critique n°1 (le plus important) : ajouter et faire évoluer une candidature

- Ajouter rapidement une candidature : moins de 30 secondes, le moins de
  champs obligatoires possible (entreprise + poste suffisent pour créer, le
  reste en optionnel/complétable après).
- Faire évoluer son statut au fil du temps sans friction.

### 6.2 Flux critique n°2 : vue "qu'est-ce que je dois faire aujourd'hui"

- Consulter en un coup d'œil : les relances à faire + les entretiens du jour.

## 7. Glossaire métier

| Terme | Définition |
|---|---|
| Candidature active | Candidature pas encore au statut Refusé/Sans réponse/archivée |
| Relance | Action de recontacter l'entreprise après un silence |
| Taux de réponse | (nb candidatures ayant eu au moins une réponse) / (nb candidatures envoyées) sur une période donnée |

## 8. Découpage anticipé en missions

Non fourni explicitement par l'utilisateur dans le dump brut — laissé vide ici.
Le découpage réel est proposé à l'étape 6 du processus de mise en place de la
documentation continue (voir `PROMPTS-A-ENVOYER.md`).

## 9. Notes non classées

- Ce serait bien à terme d'avoir un export CSV de toutes les candidatures pour
  analyse perso dans un tableur, mais ce n'est pas urgent — à voir si ça rentre
  dans une mission ou si on le garde pour plus tard (mentionné explicitement
  par l'utilisateur comme non tranché).
