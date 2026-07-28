# Quickstart: Archivage des candidatures

## Scénario 1 — Archiver depuis la liste

1. Créer une candidature au statut "Refusé".
2. Sur `/candidatures`, cliquer sur "Archiver" pour cette candidature.
3. **Vérifier** : la candidature disparaît immédiatement de la liste, sans
   rechargement complet de la page.

## Scénario 2 — Archiver depuis le détail, indépendamment du statut

1. Créer une candidature au statut "Entretien planifié" (donc non terminale).
2. Ouvrir sa page de détail et cliquer sur "Archiver".
3. **Vérifier** : l'action réussit (pas de restriction par statut), un badge
   "Archivée" apparaît, et l'historique de statuts reste intact.

## Scénario 3 — Consulter les candidatures archivées

1. Avoir au moins une candidature archivée (scénarios 1 ou 2) et une
   candidature active.
2. Sur `/candidatures`, activer le filtre/toggle "Archivées".
3. **Vérifier** : seule la candidature archivée apparaît ; la candidature
   active n'apparaît pas dans cette vue.
4. Ouvrir la candidature archivée en détail : toutes les données (entreprise,
   poste, historique, entretiens) sont intactes.

## Scénario 4 — Désarchiver

1. Depuis le filtre "Archivées" ou la page de détail d'une candidature
   archivée, cliquer sur "Désarchiver".
2. **Vérifier** : la candidature réapparaît immédiatement dans la liste
   principale (par défaut) et disparaît du filtre "Archivées".

## Scénario 5 — Effet sur le tableau de bord

1. Noter le nombre de "candidatures actives" affiché sur `/`.
2. Archiver une candidature qui était comptée comme active (statut différent
   de Refusé/Sans réponse).
3. Recharger `/`.
4. **Vérifier** : le nombre de candidatures actives a diminué de 1.
5. Si cette candidature a un entretien à venir cette semaine, **vérifier**
   que le décompte "entretiens cette semaine" reste inchangé (hors périmètre
   de cette mission — voir C-003 du spec).
