# Quickstart: Relances automatiques

## Scénario 1 — Une candidature ancienne remonte comme "à relancer"

1. Créer une candidature ("Entreprise Test", "Poste Test") — statut initial
   "Candidature envoyée".
2. Modifier manuellement l'entrée `StatutHistorique` associée (via un script
   de test ou une donnée de seed) pour que `changeLe` soit daté d'il y a 11
   jours.
3. Ouvrir la liste des candidatures (`/candidatures`).
4. **Vérifier** : un badge "à relancer" est visible sur la ligne de cette
   candidature.
5. Ouvrir le détail de cette candidature (`/candidatures/[id]`).
6. **Vérifier** : le même badge "à relancer" est visible.

## Scénario 2 — Le badge disparaît après un changement de statut

1. Reprendre la candidature du scénario 1 (badge "à relancer" visible).
2. Changer son statut vers "Réponse reçue".
3. Recharger la liste des candidatures.
4. **Vérifier** : le badge "à relancer" a disparu de la ligne de cette
   candidature, et de sa page de détail.

## Scénario 3 — Une candidature récente n'affiche pas le badge

1. Créer une candidature — statut "Candidature envoyée", horodatage courant
   (moins de 10 jours).
2. Ouvrir la liste des candidatures.
3. **Vérifier** : aucun badge "à relancer" sur cette ligne.

## Scénario 4 — Un statut différent, même ancien, n'affiche pas le badge

1. Prendre une candidature au statut "Entretien planifié" depuis plus de 10
   jours (dernier changement de statut ancien).
2. Ouvrir la liste des candidatures.
3. **Vérifier** : aucun badge "à relancer" sur cette ligne — seul le statut
   "Candidature envoyée" déclenche la relance (FR-003).
