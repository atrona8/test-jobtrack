# Registre de nécessité et complétude des documents

> Tenu à jour par l'Agent Documentaliste à CHAQUE passage (initialisation,
> post-mission, audit). Ne jamais laisser une ligne sans réponse humaine explicite
> aux deux portes (nécessité, complétude).

## Documents globaux

| Document | Nécessaire ? | Justification | Complet ? | Ce qui manque | Dernière mission ayant motivé une MAJ | Date | Validé par |
|---|---|---|---|---|---|---|---|
| 01-product-overview.md | Oui | Utile même pour un projet solo pour garder la vision et le périmètre à jour | Partiel | candidatures-01KY7EF3 marquée ✅ implémenté ; relances-candidatures-01KYHV1Q 🚧 en cours ; 4 domaines restent 📋 planifiés | relances-candidatures-01KYHV1Q (+ backfill candidatures-01KY7EF3) | 2026-07-27 | atrona8@gmail.com |
| 02-use-case-diagram.md | Oui | Confirmé malgré un seul acteur en v1 | Partiel | UC1-UC3 couverts (candidatures-01KY7EF3, mergée) ; UC4 anticipé (relances-candidatures-01KYHV1Q, plan) ; UC5-UC8 restent à venir | relances-candidatures-01KYHV1Q (+ backfill candidatures-01KY7EF3) | 2026-07-27 | atrona8@gmail.com |
| 03-context-diagram.md | Oui | Confirmé malgré l'absence de système externe en v1 — utile pour tracer que ça reste vrai | Non | Reflète déjà l'absence de système externe ; à revalider si ça change (aucune mission à date n'introduit d'intégration externe) | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 04-architecture-diagram.md | Oui | Confirmé, stack maintenant réelle (plus un placeholder) | Partiel | Stack candidatures-01KY7EF3 documentée et vérifiée ; décision de conception relances-candidatures-01KYHV1Q ajoutée (pas de nouveau conteneur) ; conteneurs futurs (entretiens, tableau de bord...) restent à documenter au fil des missions | relances-candidatures-01KYHV1Q (+ backfill candidatures-01KY7EF3) | 2026-07-27 | atrona8@gmail.com |
| 05-sequence-diagrams.md | Oui | Confirmé pour les 2 flux critiques du PRD | Partiel | Flux "Ajouter et faire évoluer une candidature" mergé et vérifié (détail réel dans le doc local) ; flux "Aujourd'hui" reste une intention PRD (dépend des missions Relances/Entretiens/Tableau de bord, pas encore toutes mergées) | relances-candidatures-01KYHV1Q (+ backfill candidatures-01KY7EF3) | 2026-07-27 | atrona8@gmail.com |

## Documents locaux par mission

| Mission | use-case.md | architecture-notes.md | sequence.md |
|---|---|---|---|
| candidatures-01KY7EF3 (mergée) | Oui / Complet (backfill) | Oui / Complet (backfill) | Oui / Complet (backfill) |
| relances-candidatures-01KYHV1Q (plan) | Oui / Partiel (post-plan, à confirmer après review) | Oui / Partiel (post-plan, à confirmer après review) | Jugé non nécessaire (calcul interne, pas d'interaction inter-composants nouvelle) |

## Légende
- **Nécessaire ?** : Oui / Non / Non applicable à cette mission
- **Complet ?** : Oui / Partiel / Non / À valider — si "Partiel" ou "Non", la
  section "Ce qui manque" est obligatoire, pas optionnelle.
- Une ligne "Non" en nécessité n'est **pas supprimée** du dépôt : le document reste
  présent, avec une mention explicite en tête de fichier "Jugé non nécessaire pour
  ce projet le [date], voir 06-docs-status.md pour la justification."

---

## Journal des mises à jour — par commande Spec Kitty

> Rempli à chaque passage. Permet de savoir, pour toute commande spec-kitty
> exécutée, si une mise à jour de documentation a suivi, a été jugée inutile, ou
> est encore en attente.

| Date | Commande spec-kitty concernée | Mission | Prompt appliqué (A/B-plan/B-review/C) | Docs impactés | Résultat |
|---|---|---|---|---|---|
| 2026-07-23 | Initialisation | — | A | 01,02,03,04,05 | Mis à jour |
| 2026-07-27 | /spec-kitty.plan (backfill rétroactif — déclenchement manqué au moment réel de la mission) | candidatures-01KY7EF3 | B-plan (+ éléments B-review car mission déjà mergée) | 01,02,04,05 + docs locaux (use-case, architecture-notes, sequence) | Mis à jour |
| 2026-07-27 | /spec-kitty.plan | relances-candidatures-01KYHV1Q | B-plan | 01,02,04,05 + docs locaux (use-case, architecture-notes ; sequence jugé non nécessaire) | Mis à jour |

### Statuts possibles en colonne "Résultat"
- **Mis à jour** : le document a été modifié suite à ce prompt.
- **Jugé non nécessaire** : porte de nécessité répondue "Non" — voir tableau
  ci-dessus pour la justification.
- **Aucun changement requis** : le document a été relu mais ne nécessitait pas de
  modification (rare mais possible — le noter quand même, ne pas omettre la ligne).
- **En attente de validation humaine** : proposition faite par l'agent, pas encore
  confirmée.

### Missions en attente de doc-check (à surveiller)
- relances-candidatures-01KYHV1Q : addendum "après /spec-kitty.review" restera à
  appliquer une fois la mission implémentée et review passée (avant
  `/spec-kitty.accept`).
