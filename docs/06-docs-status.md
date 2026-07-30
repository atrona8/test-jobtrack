# Registre de nécessité et complétude des documents

> Tenu à jour par l'Agent Documentaliste à CHAQUE passage (initialisation,
> post-mission, audit). Ne jamais laisser une ligne sans réponse humaine explicite
> aux deux portes (nécessité, complétude).

## Documents globaux

| Document | Nécessaire ? | Justification | Complet ? | Ce qui manque | Dernière mission ayant motivé une MAJ | Date | Validé par |
|---|---|---|---|---|---|---|---|
| 01-product-overview.md | Oui | Utile même pour un projet solo pour garder la vision et le périmètre à jour | Partiel | 5 domaines ✅ implémentés (candidatures, relances, entretiens, tableau-de-bord, archivage) ; 1 domaine 🚧 en cours (Recherche/filtre, plan finalisé) ; 1 domaine reste 📋 planifié (Export CSV) | recherche-filtre-candidatures-01KYQ1HX (plan) | 2026-07-29 | atrona8@gmail.com le 2026-07-29 |
| 02-use-case-diagram.md | Oui | Confirmé malgré un seul acteur en v1 | Partiel | UC1-UC7 + UC9-UC10 couverts (5 missions mergées) ; UC8 en cours (recherche-filtre-candidatures-01KYQ1HX, plan finalisé). Diagramme régénéré via `/illustre` le 2026-07-30, remplace le repli Mermaid (conservé en repli sous le diagramme) | recherche-filtre-candidatures-01KYQ1HX (plan) | 2026-07-30 | atrona8@gmail.com le 2026-07-29 |
| 03-context-diagram.md | Oui | Confirmé malgré l'absence de système externe en v1 — utile pour tracer que ça reste vrai | Non | Reflète déjà l'absence de système externe ; à revalider si ça change (aucune mission à date n'introduit d'intégration externe) | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 04-architecture-diagram.md | Oui | Confirmé, stack maintenant réelle (plus un placeholder) | Partiel | 5 missions mergées documentées et vérifiées (81/81 tests, tsc, build passants) ; recherche-filtre-candidatures-01KYQ1HX en cours (plan finalisé, décisions à reconfirmer après review). Diagramme régénéré via `fireworks-tech-graph` (style 1) le 2026-07-30, remplace le repli Mermaid (conservé en repli sous le diagramme) | recherche-filtre-candidatures-01KYQ1HX (plan) | 2026-07-30 | atrona8@gmail.com le 2026-07-29 |
| 05-sequence-diagrams.md | Oui | Confirmé pour les 2 flux critiques du PRD | Oui | Les 2 flux critiques du PRD sont mergés et vérifiés (candidatures-01KY7EF3, tableau-de-bord-01KYJ716) ; archivage-candidatures-01KYM5C6 ne touche pas un flux critique global (documenté localement uniquement). Les 2 diagrammes régénérés via `/illustre` le 2026-07-30, remplacent le repli Mermaid (conservé en repli sous chaque diagramme) | tableau-de-bord-01KYJ716 (review) | 2026-07-30 | atrona8@gmail.com |

## Documents locaux par mission

| Mission | use-case.md | architecture-notes.md | sequence.md |
|---|---|---|---|
| candidatures-01KY7EF3 (mergée) | Oui / Complet (backfill) | Oui / Complet (backfill) | Oui / Complet (backfill) |
| relances-candidatures-01KYHV1Q (mergée) | Oui / Complet (corrigé post-merge — backfill du review post-review manqué) | Oui / Complet (écart d'implémentation documenté : extension de `listerCandidatures`/`GET /api/candidatures`) | Jugé non nécessaire (calcul interne, pas d'interaction inter-composants nouvelle) |
| entretiens-01KYJ0QN (mergée) | Oui / Complet | Oui / Complet (décision de conception mode-switch null-clearing ajoutée, issue de `/spec-kitty.analyze`) | Oui / Complet (diagramme corrigé : Client Component confirmé, pas Server Component comme supposé au plan) |
| tableau-de-bord-01KYJ716 (mergée) | Oui / Complet (implémentation conforme au plan, aucun écart) | Oui / Complet (2 décisions supplémentaires ajoutées, issues de `/spec-kitty.analyze` : export explicite de `obtenirVueAujourdhui()`, `dynamic = "force-dynamic"` pour NFR-002) | Oui / Complet (le diagramme global 05 confirmé conforme au code produit — Client Component, pas de Server Component, comme planifié) |
| archivage-candidatures-01KYM5C6 (mergée) | Oui / Complet (implémentation conforme au plan, aucun écart) | Oui / Complet (1 cycle de review sur WP01 documenté — gap de test, pas de conception) | Oui / Complet (touche `dashboard-service.ts` d'une autre mission, pas de flux global critique nouveau — vérifié bout en bout) |
| recherche-filtre-candidatures-01KYQ1HX (en cours — plan finalisé) | Oui / Partiel (plan uniquement, à vérifier après implémentation) — diagramme UC8 en repli Mermaid par défaut d'outil (`excalidraw-diagram-skill` et `/illustre` absents de cet environnement, cf. `.docmeta/diagram-style-routing.md`) | Oui / Partiel (plan uniquement, à vérifier après implémentation) | Jugé non nécessaire (filtrage en mémoire côté client sur un flux de récupération déjà existant, aucune nouvelle interaction inter-composants) |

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
| 2026-07-28 | /spec-kitty.review (appliqué avant accept/merge) | tableau-de-bord-01KYJ716 | B-review | 01,02,04,05 + docs locaux (use-case, architecture-notes, sequence) — implémentation conforme au plan, aucun écart plan/code détecté ; 2 décisions de conception ajoutées à architecture-notes.md, issues de `/spec-kitty.analyze` (export explicite `obtenirVueAujourdhui()`, `dynamic = "force-dynamic"` pour NFR-002) | Mis à jour |
| 2026-07-28 | /spec-kitty.plan | archivage-candidatures-01KYM5C6 | B-plan | 01,02,04 + docs locaux (use-case, architecture-notes, sequence) — 05 non impacté (pas de flux critique global nouveau, uniquement une modification ponctuelle de `dashboard-service.ts` documentée localement) | Mis à jour |
| 2026-07-28 | /spec-kitty.review (appliqué avant accept/merge) | archivage-candidatures-01KYM5C6 | B-review | 01,02,04 + docs locaux (use-case, architecture-notes, sequence) — implémentation conforme au plan, aucun écart plan/code détecté ; le cycle de review WP01 (gap de test sur la sérialisation, corrigé) documenté dans architecture-notes.md | Mis à jour |
| 2026-07-29 | /spec-kitty.plan | recherche-filtre-candidatures-01KYQ1HX | B-plan | 01,02,04 + docs locaux (use-case, architecture-notes ; sequence jugé non nécessaire — filtrage en mémoire côté client, aucune nouvelle interaction inter-composants) — 05 non impacté (aucun nouveau flux transverse) | Mis à jour |
| 2026-07-30 | Hors mission — demande explicite de l'utilisateur (régénération d'outil de diagramme, pas de mission spec-kitty en cours) | — | — | 04 : diagramme régénéré via `fireworks-tech-graph` (skill maintenant installé), remplace le repli Mermaid comme rendu principal ; repli Mermaid conservé sous le diagramme, cf. `.docmeta/diagram-style-routing.md` | Mis à jour |
| 2026-07-30 | Hors mission — demande explicite de l'utilisateur (régénération des diagrammes non-C4 restants via `/illustre`, pas de mission spec-kitty en cours) | — | — | 02, 05 (2 flux) + docs locaux use-case/sequence de candidatures-01KY7EF3, relances-candidatures-01KYHV1Q, entretiens-01KYJ0QN, tableau-de-bord-01KYJ716, archivage-candidatures-01KYM5C6, recherche-filtre-candidatures-01KYQ1HX : diagrammes régénérés via `/illustre`, remplacent le repli Mermaid comme rendu principal ; repli Mermaid conservé sous chaque diagramme. Vue documentation de l'app (`/documentation`) également restreinte pour ne montrer que le sous-dossier `docs/` de chaque mission (spec.md/plan.md/tasks.md/etc. exclus, jugés artefacts de workflow spec-kitty plutôt que documentation) | Mis à jour |

### Statuts possibles en colonne "Résultat"
- **Mis à jour** : le document a été modifié suite à ce prompt.
- **Jugé non nécessaire** : porte de nécessité répondue "Non" — voir tableau
  ci-dessus pour la justification.
- **Aucun changement requis** : le document a été relu mais ne nécessitait pas de
  modification (rare mais possible — le noter quand même, ne pas omettre la ligne).
- **En attente de validation humaine** : proposition faite par l'agent, pas encore
  confirmée.

### Missions en attente de doc-check (à surveiller)
- recherche-filtre-candidatures-01KYQ1HX : addendum post-plan appliqué
  (2026-07-29) ; addendum post-review restant à appliquer une fois
  l'implémentation terminée, avant `/spec-kitty.accept`.
