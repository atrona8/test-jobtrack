# Quickstart: Tableau de bord et vue Aujourd'hui

## Scénario 1 — Candidatures actives (Offre reçue incluse)

1. Créer des candidatures aux statuts : Candidature envoyée, Entretien
   planifié, Offre reçue, Refusé, Sans réponse.
2. Ouvrir la page d'accueil (`/`).
3. **Vérifier** : le nombre de candidatures actives affiché exclut
   uniquement Refusé et Sans réponse (Offre reçue est comptée).

## Scénario 2 — Taux de réponse et changement de période

1. Créer plusieurs candidatures avec des dates de candidature différentes
   (certaines il y a moins de 7 jours, d'autres entre 30 et 90 jours),
   certaines ayant changé de statut au moins une fois (donc "avec réponse").
2. Ouvrir la page d'accueil avec la période par défaut (30 jours).
3. **Vérifier** : le taux de réponse affiché correspond exactement au ratio
   réponses/envois sur les 30 derniers jours.
4. Changer la période sélectionnée vers 7 jours puis 90 jours.
5. **Vérifier** : le taux se recalcule immédiatement à chaque changement,
   sans rechargement complet de la page.

## Scénario 3 — Taux de réponse sans donnée (division par zéro)

1. Sélectionner une période pour laquelle aucune candidature n'a été
   envoyée.
2. **Vérifier** : le tableau de bord affiche un état "non applicable" (ex:
   "—"), jamais une erreur ni "NaN"/"Infinity".

## Scénario 4 — Entretiens de la semaine

1. Créer des entretiens : un cette semaine (lundi-dimanche), un la semaine
   prochaine, un la semaine dernière.
2. Ouvrir la page d'accueil.
3. **Vérifier** : le nombre d'entretiens affiché ne compte que celui de la
   semaine calendaire en cours.

## Scénario 5 — Vue "Aujourd'hui"

1. Avoir au moins une candidature à relancer (statut "Candidature envoyée"
   depuis plus de 10 jours) et un entretien prévu aujourd'hui.
2. Ouvrir la page d'accueil.
3. **Vérifier** : les deux apparaissent dans la vue "Aujourd'hui", chacun
   clairement identifié (candidature à relancer vs entretien du jour).
4. Supprimer/modifier ces deux éléments pour qu'aucun ne corresponde plus.
5. Recharger la page.
6. **Vérifier** : un message clair indique qu'il n'y a rien à faire
   aujourd'hui.
