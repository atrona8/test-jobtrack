# Quickstart : Candidatures — ajout et suivi de statut

> Exécuter tous les scénarios ci-dessous à deux largeurs de viewport
> (NFR-002) : **375px** (référence mobile) et **1440px** (référence
> desktop) — aucun élément ne doit se chevaucher, aucun scroll horizontal ne
> doit apparaître.

## Scénario de validation manuelle (flux critique n°1 du PRD)

1. **Créer une candidature en moins de 30 secondes**
   - Démarrer un chronomètre au moment d'ouvrir `/candidatures/nouvelle`.
   - Saisir uniquement "Entreprise X" et "Poste Y".
   - Valider.
   - Arrêter le chronomètre dès que la candidature apparaît dans la liste.
   - ✅ Attendu : la candidature apparaît dans `/candidatures` avec le statut
     "Candidature envoyée", sans qu'aucun autre champ n'ait été demandé, et le
     temps chronométré est **inférieur à 30 secondes** (NFR-001).

2. **Compléter les champs optionnels après coup**
   - Ouvrir la candidature créée à l'étape 1.
   - Renseigner lien de l'offre, salaire visé, notes, date de candidature.
   - ✅ Attendu : les champs sont sauvegardés sans perte des données
     précédentes.

3. **Faire évoluer le statut sans friction**
   - Depuis la liste des candidatures, changer le statut de la candidature
     en "Réponse reçue" en 2 interactions maximum (ouvrir + choisir).
   - ✅ Attendu : le statut actif devient "Réponse reçue" ; l'historique
     affiche désormais 2 entrées ("Candidature envoyée" puis "Réponse
     reçue"), chacune avec sa date.

4. **Sauter directement à un statut terminal**
   - Créer une deuxième candidature (reste au statut "Candidature envoyée").
   - La faire passer directement au statut "Refusé".
   - ✅ Attendu : la transition est acceptée sans exiger de passer par les
     statuts intermédiaires (FR-007).

5. **Vérifier que l'historique n'est jamais perdu**
   - Sur une candidature ayant déjà changé de statut plusieurs fois,
     consulter son historique.
   - ✅ Attendu : toutes les entrées précédentes sont visibles, dans l'ordre
     chronologique, avec leurs dates respectives — aucune n'a été écrasée par
     le changement le plus récent.

## Démarrage local (une fois l'implémentation en place)

```bash
npm install
npx prisma migrate dev
npm run dev
```

Application accessible sur `http://localhost:3000/candidatures`.
