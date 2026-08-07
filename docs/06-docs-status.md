# Registre de nécessité et complétude des documents

> Tenu à jour par l'Agent Documentaliste à CHAQUE passage (initialisation,
> post-mission, audit). Ne jamais laisser une ligne sans réponse humaine explicite
> aux deux portes (nécessité, complétude).

## Documents globaux

| Document | Nécessaire ? | Justification | Complet ? | Ce qui manque | Dernière mission ayant motivé une MAJ | Date | Validé par |
|---|---|---|---|---|---|---|---|
| 01-product-overview.md | Oui | Utile même pour un projet solo pour garder la vision et le périmètre à jour | Partiel | 7 domaines ✅ implémentés (candidatures, relances, entretiens, tableau-de-bord, archivage, recherche/filtre, gateway multi-tenant/LB) ; 1 domaine reste 📋 planifié (Export CSV). "Hors périmètre" corrigé : multi-utilisateur retiré (C-003 de gateway-multitenant-loadbalancing-01KZ91KN) | gateway-multitenant-loadbalancing-01KZ91KN (post-merge) | 2026-08-06 | atrona8@gmail.com le 2026-08-06 |
| 02-use-case-diagram.md | Oui | Le multi-comptes (gateway-multitenant-loadbalancing-01KZ91KN) ne change pas la nature du besoin | Oui | UC0-UC4 tous couverts, 7 missions mergées. UC0 (créer un compte / se connecter) ajouté le 2026-08-06. Diagramme resté en repli Mermaid comme rendu principal (préférence utilisateur explicite, voir `.docmeta/preferences-utilisateur.md` — pas de régénération `/illustre` pour ce type de diagramme) | gateway-multitenant-loadbalancing-01KZ91KN (post-merge) | 2026-08-06 | atrona8@gmail.com le 2026-08-06 |
| 03-context-diagram.md | Oui | Confirmé malgré l'absence de système externe | Oui | Reflète l'absence de système externe et le passage au multi-comptes (description du rôle mise à jour, aucun nouvel acteur/système externe) | gateway-multitenant-loadbalancing-01KZ91KN (post-merge) | 2026-08-06 | atrona8@gmail.com le 2026-08-06 |
| 04-architecture-diagram.md | Oui | Confirmé, changement architectural majeur (passerelle + multi-instance + Postgres) | Oui | Corrigé le 2026-08-07 (revue via le skill `c4-architecture`) : "IHM Web"/"Routes API" fusionnés en un seul Container (même processus Next.js déployable) ; réplication N instances déplacée vers un nouveau diagramme `C4Deployment` dédié (détail infra hors du niveau Container, conformément à la notation C4). SVG principal régénéré via `fireworks-tech-graph` (même structure à 3 conteneurs, canvas resserré 800px pour éviter l'espace vide après suppression d'un nœud) et validé (`validate-svg.sh` : 0 erreur) — repli Mermaid et rendu principal de nouveau cohérents | Hors mission — revue explicite du skill `c4-architecture` (demande utilisateur) | 2026-08-07 | atrona8@gmail.com le 2026-08-07 |
| 05-sequence-diagrams.md | Oui | Confirmé pour les 2 flux critiques du PRD | Oui | Les 2 flux critiques du PRD sont mergés et vérifiés (candidatures-01KY7EF3, tableau-de-bord-01KYJ716) ; archivage-candidatures-01KYM5C6 ne touche pas un flux critique global (documenté localement uniquement). Les 2 diagrammes régénérés via `/illustre` le 2026-07-30, remplacent le repli Mermaid (conservé en repli sous chaque diagramme) | tableau-de-bord-01KYJ716 (review) | 2026-07-30 | atrona8@gmail.com |
| EVALUATION.md (racine du dépôt) | Oui | Point d'entrée demandé explicitement pour centraliser les documents utiles à un évaluateur externe (projet + outils testés en parallèle) | Oui | Index pur (aucun contenu dupliqué) vers docs/, kitty-specs/, EVALUATION-skill-gestion-docs.md et tools-eval/ ; à retenir comme "doc source" pour ce fichier : mettre à jour ses liens si de nouvelles missions ou évaluations d'outils sont ajoutées | Hors mission — demande explicite de centralisation | 2026-08-07 | atrona8@gmail.com le 2026-08-07 |

## Documents locaux par mission

| Mission | use-case.md | architecture-notes.md | sequence.md |
|---|---|---|---|
| candidatures-01KY7EF3 (mergée) | Oui / Complet (backfill) | Oui / Complet (backfill) | Oui / Complet (backfill) |
| relances-candidatures-01KYHV1Q (mergée) | Oui / Complet (corrigé post-merge — backfill du review post-review manqué) | Oui / Complet (écart d'implémentation documenté : extension de `listerCandidatures`/`GET /api/candidatures`) | Jugé non nécessaire (calcul interne, pas d'interaction inter-composants nouvelle) |
| entretiens-01KYJ0QN (mergée) | Oui / Complet | Oui / Complet (décision de conception mode-switch null-clearing ajoutée, issue de `/spec-kitty.analyze`) | Oui / Complet (diagramme corrigé : Client Component confirmé, pas Server Component comme supposé au plan) |
| tableau-de-bord-01KYJ716 (mergée) | Oui / Complet (implémentation conforme au plan, aucun écart) | Oui / Complet (2 décisions supplémentaires ajoutées, issues de `/spec-kitty.analyze` : export explicite de `obtenirVueAujourdhui()`, `dynamic = "force-dynamic"` pour NFR-002) | Oui / Complet (le diagramme global 05 confirmé conforme au code produit — Client Component, pas de Server Component, comme planifié) |
| archivage-candidatures-01KYM5C6 (mergée) | Oui / Complet (implémentation conforme au plan, aucun écart) | Oui / Complet (1 cycle de review sur WP01 documenté — gap de test, pas de conception) | Oui / Complet (touche `dashboard-service.ts` d'une autre mission, pas de flux global critique nouveau — vérifié bout en bout) |
| recherche-filtre-candidatures-01KYQ1HX (mergée) | Oui / Complet (implémentation conforme au plan, aucun écart) | Oui / Complet | Jugé non nécessaire (filtrage en mémoire côté client sur un flux de récupération déjà existant, aucune nouvelle interaction inter-composants) |
| gateway-multitenant-loadbalancing-01KZ91KN (mergée) | Oui / Complet (UC0 créer un compte / se connecter, Mermaid, préférence utilisateur pour ce type de diagramme) | Oui / Complet (nouveau conteneur Passerelle API, migration Postgres, réplication N instances, décisions documentées) | Oui / Complet (2 nouveaux flux transverses : authentification via la passerelle, bascule haute disponibilité) |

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
| 2026-08-06 | /spec-kitty.review équivalent (via `spec-kitty-implement-review`, addendum post-merge appliqué manuellement — le déclencheur automatique du skill n'a pas réagi, mission pilotée par boucle WP plutôt que par les slash-commands littérales, voir `EVALUATION-skill-gestion-docs.md`) | gateway-multitenant-loadbalancing-01KZ91KN | B-review (rétroactif, post-merge) | 02, 03, 04 + nouveaux docs locaux (use-case, architecture-notes, sequence — n'existaient pas, créés à cette occasion) ; 04 régénéré via `fireworks-tech-graph` (nouveau conteneur Passerelle API, migration Postgres, N instances) ; 02/03 mis à jour en repli Mermaid uniquement (pas de régénération `/illustre` pour 02, préférence utilisateur ; 03 n'a pas de diagramme externe, Mermaid natif) ; table `recherche-filtre-candidatures-01KYQ1HX` corrigée de "en cours" à "mergée" (staleness détectée pendant ce passage) | Mis à jour |
| 2026-08-07 | Hors mission — demande explicite de l'utilisateur (vérifier la présence d'un skill de guidage C4, l'appliquer en revue de conformité, puis régénérer le reste des diagrammes C4) | — | — | 04 : repli Mermaid Container corrigé (fusion des Containers "IHM Web"/"Routes API" en un seul "Application JobTrack", erreur de modélisation C4 détectée via `references/common-mistakes.md` du skill `c4-architecture`) ; nouveau diagramme `C4Deployment` ajouté pour porter le détail de réplication N instances retiré du niveau Container ; SVG + PNG principaux régénérés via `fireworks-tech-graph` sur le template corrigé (`architecture-diagram.json`), validés (`validate-svg.sh`) et inspectés visuellement | Mis à jour |
| 2026-08-07 | Hors mission — demande explicite de l'utilisateur (centraliser les documents utiles à un évaluateur du projet et des outils) | — | — | Nouveau `EVALUATION.md` (racine) créé comme point d'entrée unique ; branche `exploration/outils-agent-ia-01` (tools-eval/) fusionnée dans la branche de travail pour la rendre visible sans connaissance préalable d'une branche séparée ; lien ajouté depuis `00-README-onboarding.md` vers `EVALUATION.md` | Mis à jour |
| 2026-08-07 | Hors mission — demande explicite de l'utilisateur (audit de tous les fichiers `.md` du projet pour staleness, en particulier `EVALUATION-skill-gestion-docs.md`) | — | — | `EVALUATION-skill-gestion-docs.md` : addendum §7 ajouté (constat mis à jour, sans réécrire l'audit original) — items 1-4 du plan de correction confirmés faits, items 5-6 (référence croisée UC8, audit des 6 missions) faits dans ce même passage ; §5 (plan structurel) confirmé toujours non fait, avec preuve empirique supplémentaire que le risque §3.1 s'est reproduit sur la 7ᵉ mission. 6 fichiers `kitty-specs/*/docs/use-case.md` (candidatures, relances, entretiens, tableau-de-bord, archivage, recherche-filtre) corrigés : référence à l'ancienne nomenclature à 10 cas d'usage remplacée par le cas d'usage généralisé actuel (UC0-UC4) dans la ligne "Contribue à", nomenclature locale détaillée conservée intacte. `recherche-filtre-candidatures-01KYQ1HX/docs/{use-case,architecture-notes}.md` passent de "Partiel (plan uniquement)" à "Complet" — corrige une incohérence où ce registre affirmait déjà "Complet" (ligne ci-dessus) sans que les fichiers sources le disent. `PROMPTS-A-ENVOYER.md` : cases à cocher mises à jour (les 6 premières missions étaient toutes mergées mais encore `[ ]` non cochées), mission gateway ajoutée en "7bis" (hors découpage initial). `tools-eval/README.md` : mention "jamais fusionnée automatiquement" corrigée (fusionnée le 2026-08-07, voir ligne ci-dessus) | Mis à jour |

### Statuts possibles en colonne "Résultat"
- **Mis à jour** : le document a été modifié suite à ce prompt.
- **Jugé non nécessaire** : porte de nécessité répondue "Non" — voir tableau
  ci-dessus pour la justification.
- **Aucun changement requis** : le document a été relu mais ne nécessitait pas de
  modification (rare mais possible — le noter quand même, ne pas omettre la ligne).
- **En attente de validation humaine** : proposition faite par l'agent, pas encore
  confirmée.

### Missions en attente de doc-check (à surveiller)
- Aucune. Les 3 items RISK-3 de la revue post-merge de
  gateway-multitenant-loadbalancing-01KZ91KN sont désormais traités :
  `docs/01-product-overview.md` (Hors périmètre corrigé, domaine gateway
  ajouté), `docs/00-README-onboarding.md` (démarrage rapide documente
  Postgres + passerelle obligatoire), et 02/03/04 (voir plus haut).

### Écart connu à traiter
- Aucun. Le rendu SVG principal de `docs/04-architecture-diagram.md` a été
  régénéré le 2026-08-07 (voir tableau ci-dessus) et est de nouveau cohérent
  avec le repli Mermaid corrigé.
