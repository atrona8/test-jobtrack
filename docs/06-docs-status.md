# Registre de nécessité et complétude des documents

> Tenu à jour par l'Agent Documentaliste à CHAQUE passage (initialisation,
> post-mission, audit). Ne jamais laisser une ligne sans réponse humaine explicite
> aux deux portes (nécessité, complétude).

## Documents globaux

| Document | Nécessaire ? | Justification | Complet ? | Ce qui manque | Dernière mission ayant motivé une MAJ | Date | Validé par |
|---|---|---|---|---|---|---|---|
| 01-product-overview.md | Oui | Utile même pour un projet solo pour garder la vision et le périmètre à jour | Partiel | 3 domaines ✅ implémentés (candidatures, relances, entretiens) ; tableau-de-bord-01KYJ716 🚧 en cours ; 2 domaines restent 📋 planifiés (Archivage, Recherche/filtre) | tableau-de-bord-01KYJ716 (plan) | 2026-07-27 | atrona8@gmail.com |
| 02-use-case-diagram.md | Oui | Confirmé malgré un seul acteur en v1 | Partiel | UC1-UC5 + UC9 couverts (3 missions mergées) ; UC6/UC10 anticipés (tableau-de-bord-01KYJ716, plan) ; UC7-UC8 restent à venir | tableau-de-bord-01KYJ716 (plan) | 2026-07-27 | atrona8@gmail.com |
| 03-context-diagram.md | Oui | Confirmé malgré l'absence de système externe en v1 — utile pour tracer que ça reste vrai | Non | Reflète déjà l'absence de système externe ; à revalider si ça change (aucune mission à date n'introduit d'intégration externe) | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 04-architecture-diagram.md | Oui | Confirmé, stack maintenant réelle (plus un placeholder) | Partiel | 3 missions mergées documentées et vérifiées ; décisions de conception tableau-de-bord-01KYJ716 ajoutées (pas de nouveau conteneur) | tableau-de-bord-01KYJ716 (plan) | 2026-07-27 | atrona8@gmail.com |
| 05-sequence-diagrams.md | Oui | Confirmé pour les 2 flux critiques du PRD | Partiel | Flux "Ajouter et faire évoluer une candidature" mergé et vérifié ; flux "Aujourd'hui" désormais planifié en détail (diagramme mis à jour avec l'architecture réelle), à reconfirmer après review de tableau-de-bord-01KYJ716 | tableau-de-bord-01KYJ716 (plan) | 2026-07-27 | atrona8@gmail.com |

## Documents locaux par mission

| Mission | use-case.md | architecture-notes.md | sequence.md |
|---|---|---|---|
| candidatures-01KY7EF3 (mergée) | Oui / Complet (backfill) | Oui / Complet (backfill) | Oui / Complet (backfill) |
| relances-candidatures-01KYHV1Q (mergée) | Oui / Complet (corrigé post-merge — backfill du review post-review manqué) | Oui / Complet (écart d'implémentation documenté : extension de `listerCandidatures`/`GET /api/candidatures`) | Jugé non nécessaire (calcul interne, pas d'interaction inter-composants nouvelle) |
| entretiens-01KYJ0QN (mergée) | Oui / Complet | Oui / Complet (décision de conception mode-switch null-clearing ajoutée, issue de `/spec-kitty.analyze`) | Oui / Complet (diagramme corrigé : Client Component confirmé, pas Server Component comme supposé au plan) |
| tableau-de-bord-01KYJ716 (plan) | Oui / Partiel (post-plan, à confirmer après review) | Oui / Partiel (post-plan, à confirmer après review) | Oui / Partiel (post-plan — le diagramme global 05 lui-même a été mis à jour puisque cette mission implémente un des 2 flux critiques du PRD, à confirmer après review) |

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
| 2026-07-27 | /spec-kitty.review (appliqué avant merge, cette fois — pas de backfill nécessaire) | entretiens-01KYJ0QN | B-review | 01,02,04,05 + docs locaux (use-case, architecture-notes, sequence — implémentation conforme au plan, une décision de conception ajoutée suite à `/spec-kitty.analyze`) | Mis à jour |
| 2026-07-27 | /spec-kitty.plan | tableau-de-bord-01KYJ716 | B-plan | 01,02,04,05 + docs locaux (use-case, architecture-notes, sequence) — le diagramme global 05 a été mis à jour directement (2e flux critique du PRD implémenté par cette mission) | Mis à jour |

### Statuts possibles en colonne "Résultat"
- **Mis à jour** : le document a été modifié suite à ce prompt.
- **Jugé non nécessaire** : porte de nécessité répondue "Non" — voir tableau
  ci-dessus pour la justification.
- **Aucun changement requis** : le document a été relu mais ne nécessitait pas de
  modification (rare mais possible — le noter quand même, ne pas omettre la ligne).
- **En attente de validation humaine** : proposition faite par l'agent, pas encore
  confirmée.

### Missions en attente de doc-check (à surveiller)
- tableau-de-bord-01KYJ716 : addendum "après /spec-kitty.review" restera à
  appliquer une fois la mission implémentée et review passée (avant
  `/spec-kitty.accept`).
