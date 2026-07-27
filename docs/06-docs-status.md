# Registre de nécessité et complétude des documents

> Tenu à jour par l'Agent Documentaliste à CHAQUE passage (initialisation,
> post-mission, audit). Ne jamais laisser une ligne sans réponse humaine explicite
> aux deux portes (nécessité, complétude).

## Documents globaux

| Document | Nécessaire ? | Justification | Complet ? | Ce qui manque | Dernière mission ayant motivé une MAJ | Date | Validé par |
|---|---|---|---|---|---|---|---|
| 01-product-overview.md | Oui | Utile même pour un projet solo pour garder la vision et le périmètre à jour | Partiel | candidatures-01KY7EF3 et relances-candidatures-01KYHV1Q marquées ✅ implémenté ; entretiens-01KYJ0QN 🚧 en cours ; 3 domaines restent 📋 planifiés | entretiens-01KYJ0QN (+ correction du statut de relances-candidatures-01KYHV1Q, mergée depuis) | 2026-07-27 | atrona8@gmail.com |
| 02-use-case-diagram.md | Oui | Confirmé malgré un seul acteur en v1 | Partiel | UC1-UC4 couverts (candidatures-01KY7EF3, relances-candidatures-01KYHV1Q, mergées) ; UC5/UC9 anticipés (entretiens-01KYJ0QN, plan) ; UC6-UC8 restent à venir | entretiens-01KYJ0QN | 2026-07-27 | atrona8@gmail.com |
| 03-context-diagram.md | Oui | Confirmé malgré l'absence de système externe en v1 — utile pour tracer que ça reste vrai | Non | Reflète déjà l'absence de système externe ; à revalider si ça change (aucune mission à date n'introduit d'intégration externe) | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 04-architecture-diagram.md | Oui | Confirmé, stack maintenant réelle (plus un placeholder) | Partiel | Stack candidatures-01KY7EF3 + relances-candidatures-01KYHV1Q documentées et vérifiées ; décisions de conception entretiens-01KYJ0QN ajoutées (pas de nouveau conteneur) ; conteneurs futurs (tableau de bord...) restent à documenter au fil des missions | entretiens-01KYJ0QN | 2026-07-27 | atrona8@gmail.com |
| 05-sequence-diagrams.md | Oui | Confirmé pour les 2 flux critiques du PRD | Partiel | Flux "Ajouter et faire évoluer une candidature" mergé et vérifié (détail réel dans le doc local) ; flux "Aujourd'hui" reste une intention PRD (dépend de la mission Tableau de bord, pas encore mergée) | entretiens-01KYJ0QN | 2026-07-27 | atrona8@gmail.com |

## Documents locaux par mission

| Mission | use-case.md | architecture-notes.md | sequence.md |
|---|---|---|---|
| candidatures-01KY7EF3 (mergée) | Oui / Complet (backfill) | Oui / Complet (backfill) | Oui / Complet (backfill) |
| relances-candidatures-01KYHV1Q (mergée) | Oui / Complet (corrigé post-merge — backfill du review post-review manqué) | Oui / Complet (écart d'implémentation documenté : extension de `listerCandidatures`/`GET /api/candidatures`) | Jugé non nécessaire (calcul interne, pas d'interaction inter-composants nouvelle) |
| entretiens-01KYJ0QN (plan) | Oui / Partiel (post-plan, à confirmer après review) | Oui / Partiel (post-plan, à confirmer après review) | Oui / Partiel (post-plan — documente la réutilisation de `changerStatut`, à confirmer après review) |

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
| 2026-07-27 | /spec-kitty.review (backfill rétroactif — l'addendum post-review n'a pas été appliqué avant le merge de cette mission) | relances-candidatures-01KYHV1Q | B-review | 01,02,04,05 + docs locaux (use-case, architecture-notes — écart d'implémentation sur `listerCandidatures`/`GET /api/candidatures` documenté) | Mis à jour |
| 2026-07-27 | /spec-kitty.plan | entretiens-01KYJ0QN | B-plan | 01,02,04,05 + docs locaux (use-case, architecture-notes, sequence) | Mis à jour |

### Statuts possibles en colonne "Résultat"
- **Mis à jour** : le document a été modifié suite à ce prompt.
- **Jugé non nécessaire** : porte de nécessité répondue "Non" — voir tableau
  ci-dessus pour la justification.
- **Aucun changement requis** : le document a été relu mais ne nécessitait pas de
  modification (rare mais possible — le noter quand même, ne pas omettre la ligne).
- **En attente de validation humaine** : proposition faite par l'agent, pas encore
  confirmée.

### Missions en attente de doc-check (à surveiller)
- entretiens-01KYJ0QN : addendum "après /spec-kitty.review" restera à
  appliquer une fois la mission implémentée et review passée (avant
  `/spec-kitty.accept`) — cette fois, à ne pas manquer avant le merge (voir
  la ligne de backfill ci-dessus pour relances-candidatures-01KYHV1Q, qui a
  dû être rattrapée après coup).
