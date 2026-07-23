# C — Audit périodique (appliqué par le skill spec-kitty-docs-maintain sur
# demande explicite)

> Déclenché quand l'utilisateur demande explicitement un audit de la
> documentation, ou tous les N missions si l'utilisateur a fixé une fréquence.

## Instructions pour l'agent

Effectue un audit complet des 5 documents dans `docs/`, en les confrontant à
l'état réel de TOUTES les missions mergées à ce jour :

1. Liste tous les dossiers `kitty-specs/*/` et lis leur `spec.md`, `plan.md`, et
   leur sous-dossier `docs/` local s'il existe.
2. Pour chacun des 5 documents dans `docs/` :
   - Relève toute incohérence entre le document et l'état réel du système.
   - Relève toute mission dont le détail local n'a jamais été agrégé dans la
     synthèse globale correspondante (compare avec la section "Journal des mises
     à jour" de `docs/06-docs-status.md` pour repérer les missions sans ligne
     "Résultat: Mis à jour").
   - Repose les deux questions de nécessité et de complétude, même pour un
     document déjà validé précédemment — le périmètre a pu évoluer.
3. Mets à jour `docs/06-docs-status.md` avec les résultats (nouvelle entrée
   "Audit du [date]" par document).
4. Ajoute une entrée dans la section "Journal des mises à jour" de
   `docs/06-docs-status.md`.
5. Termine par un résumé court à l'humain : combien de documents sont à jour,
   combien ont été corrigés, combien de missions locales n'avaient jamais été
   agrégées.
