# Quickstart: Recherche et filtre des candidatures

## Scénario 1 — Rechercher par entreprise

1. Créer des candidatures pour "Acme Corp", "Beta Inc" et "Acme Software".
2. Sur `/candidatures`, taper "acme" dans le champ de recherche.
3. **Vérifier** : seules "Acme Corp" et "Acme Software" restent affichées ;
   effacer le texte fait réapparaître les trois.

## Scénario 2 — Filtrer par statut (multi-sélection)

1. Avoir des candidatures à plusieurs statuts différents, dont au moins une
   "Entretien planifié" et une "Entretien passé".
2. Cocher uniquement "Refusé".
3. **Vérifier** : seules les candidatures "Refusé" restent affichées.
4. Cocher aussi "Entretien planifié" et "Entretien passé" (en plus de
   "Refusé").
5. **Vérifier** : les candidatures ayant l'un de ces trois statuts
   apparaissent (union, pas intersection).
6. Décocher tous les statuts.
7. **Vérifier** : le filtre de statut ne restreint plus rien.

## Scénario 3 — Filtrer par plage de dates

1. Avoir des candidatures avec des dates de candidature variées, et au moins
   une sans date renseignée.
2. Définir une date de début uniquement.
3. **Vérifier** : seules les candidatures dont la date de candidature est
   égale ou postérieure apparaissent ; celle sans date n'apparaît pas.
4. Ajouter une date de fin antérieure à la date de début.
5. **Vérifier** : aucun résultat (pas d'erreur affichée).

## Scénario 4 — Combiner les filtres et réinitialiser

1. Activer une recherche par entreprise ET un filtre de statut en même
   temps.
2. **Vérifier** : seules les candidatures satisfaisant les deux critères à
   la fois apparaissent.
3. Cliquer sur "Réinitialiser les filtres".
4. **Vérifier** : tous les filtres sont vidés et la liste complète de la vue
   actuelle (actives ou archivées) réapparaît.

## Scénario 5 — Interaction avec le toggle actives/archivées

1. Avoir au moins une candidature active et une archivée, avec le même nom
   d'entreprise.
2. Activer un filtre de recherche par cette entreprise en vue "Actives".
3. **Vérifier** : seule la candidature active correspondante apparaît.
4. Basculer le toggle vers "Archivées" sans toucher au filtre.
5. **Vérifier** : le filtre de recherche reste actif et s'applique
   maintenant à la vue "Archivées" — seule la candidature archivée
   correspondante apparaît.

## Scénario 6 — Aucun résultat

1. Taper une recherche qui ne correspond à aucune candidature de la vue
   actuelle.
2. **Vérifier** : un message d'état vide explicite et distinct s'affiche
   ("Aucune candidature ne correspond à ces critères"), différent du message
   affiché quand la vue elle-même est totalement vide.
