# B — Addenda documentaires (appliqués automatiquement par le skill
# spec-kitty-docs-maintain)

> Déclenchés automatiquement par le skill `spec-kitty-docs-maintain` après
> `/spec-kitty.plan` et `/spec-kitty.review`. L'agent lit lui-même les fichiers
> de la mission concernée (`spec.md`, `plan.md`, code produit) — l'humain n'a
> normalement rien à coller.

## Addendum "Après /spec-kitty.plan"

Instructions pour l'agent, à exécuter dans la continuité de la session où tu viens
d'écrire `/spec-kitty.plan` de la mission courante (pas de nouveau chat) :

1. Identifie la mission courante (dossier `kitty-specs/NNN-slug/` le plus
   récemment modifié, ou demande confirmation si ambigu).
2. Lis son `spec.md` et son `plan.md`.
3. Lis `.docmeta/mission-docs-template.md` pour connaître la structure attendue.
4. Crée `kitty-specs/NNN-slug/docs/` avec les 3 fichiers qu'il décrit
   (`use-case.md`, `architecture-notes.md`, `sequence.md`), remplis avec le
   contenu propre à cette mission.
5. Propose les mises à jour anticipées des documents globaux concernés dans
   `docs/` (02, 04, 05 selon ce que cette mission introduit).
6. Pour chaque fichier local ET chaque document global touché, pose les deux
   questions de nécessité et de complétude (principe expliqué dans
   `docs/00-README-onboarding.md`)
   avant de finaliser.
7. Consigne les réponses et une entrée de journal dans `docs/06-docs-status.md`
   (tableau de statut + section "Journal des mises à jour" en bas du fichier).

## Addendum "Après /spec-kitty.review"

Instructions pour l'agent, à exécuter dans la continuité de la session où tu viens
d'exécuter `/spec-kitty.review` de la mission courante, avant `/spec-kitty.accept` :

1. Relis `kitty-specs/NNN-slug/docs/` (créé lors de l'addendum précédent) et
   compare-le à ce qui a RÉELLEMENT été implémenté (pas ce qui était seulement
   prévu dans `plan.md`) — inspecte le code produit et les work packages
   effectivement complétés.
2. Corrige les 3 fichiers locaux si des écarts existent entre plan et
   implémentation réelle.
3. Finalise la mise à jour des documents globaux concernés dans `docs/` (01, 02,
   03, 04, 05 selon pertinence) et ajoute une entrée dans le tableau "Détail par
   mission" des documents 02 et 04 pointant vers les fichiers locaux.
4. Repose les deux questions de nécessité et de complétude pour chaque document
   touché — la réponse donnée au moment du plan peut avoir changé maintenant que
   l'implémentation réelle est connue.
5. Consigne le tout dans `docs/06-docs-status.md` (tableau de statut + section
   "Journal des mises à jour" en bas du fichier).
6. Signale explicitement si cette vérification a révélé un écart entre le plan et
   l'implémentation — c'est précisément ce que cet addendum sert à détecter.
