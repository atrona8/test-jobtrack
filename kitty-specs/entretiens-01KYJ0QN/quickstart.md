# Quickstart: Entretiens à venir

## Scénario 1 — Ajouter un entretien en visio et voir le statut évoluer

1. Ouvrir une candidature existante (statut "Candidature envoyée").
2. Ajouter un entretien : date/heure future, mode "Visio", lien renseigné.
3. **Vérifier** : l'entretien est enregistré, le statut actif de la
   candidature passe automatiquement à "Entretien planifié".
4. Ouvrir la page `/entretiens`.
5. **Vérifier** : l'entretien apparaît dans la liste, avec l'entreprise/poste
   de la candidature, la date/heure, et le lien visio.

## Scénario 2 — Ajouter un second entretien (deuxième tour) à la même candidature

1. Reprendre la candidature du scénario 1.
2. Ajouter un second entretien : date/heure future (plus tardive), mode
   "Présentiel", adresse renseignée.
3. **Vérifier** : les deux entretiens coexistent, chacun avec ses propres
   informations ; les deux apparaissent dans `/entretiens`, triés par date
   croissante.

## Scénario 3 — Un entretien passé n'apparaît plus dans la liste à venir

1. Ajouter un entretien avec une date/heure passée à une candidature.
2. Ouvrir la page `/entretiens`.
3. **Vérifier** : cet entretien n'y apparaît pas.
4. Ouvrir le détail de la candidature concernée.
5. **Vérifier** : l'entretien est bien visible dans l'historique des
   entretiens de cette candidature (FR-007).

## Scénario 4 — Modifier et supprimer un entretien

1. Reprendre un entretien à venir existant.
2. Modifier sa date/heure.
3. **Vérifier** : le changement se reflète immédiatement sur `/entretiens`
   et dans le détail de la candidature.
4. Supprimer l'entretien.
5. **Vérifier** : il disparaît de `/entretiens` et du détail de la
   candidature ; le statut actif de la candidature n'est pas modifié par
   cette suppression.

## Scénario 5 — Validation mode/lien/adresse

1. Tenter de créer un entretien en mode "Visio" sans renseigner de lien.
2. **Vérifier** : la création est refusée, le champ manquant est signalé.
3. Tenter de créer un entretien en mode "Présentiel" sans adresse.
4. **Vérifier** : même refus.
