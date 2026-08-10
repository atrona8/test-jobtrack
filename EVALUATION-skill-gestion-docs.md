# Évaluation — skill de gestion de la documentation/diagrammes en collaboration avec Spec Kitty

> Ce document évalue le fonctionnement réel, sur toute la durée de ce projet-test
> (JobTrack), du dispositif de documentation continue mis en place par les
> skills `spec-kitty-docs-setup` / `spec-kitty-docs-maintain`, en le confrontant
> à l'historique effectif de la conversation et à l'état réel du code au moment
> de la rédaction (2026-08-05, après le merge de la mission
> `recherche-filtre-candidatures-01KYQ1HX`). Il ne fait pas partie des 5
> documents transverses suivis par `docs/06-docs-status.md` — c'est un rapport
> d'audit du dispositif lui-même, pas un document produit par ce dispositif.
> **Mis à jour le 2026-08-07** — voir §7 pour l'état actuel : le plan de
> correction immédiat (§4) est appliqué, le plan structurel (§5) ne l'est
> toujours pas, le risque diagnostiqué au §3.1 s'est confirmé une deuxième
> fois entretemps, et une nouvelle faille en amont de tout le reste a été
> identifiée (§7.5 — rien ne relie un nouveau cas d'usage en conversation à
> `PROMPTS-A-ENVOYER.md` et `PRD.md`). Les sections 1-6 sont laissées telles
> quelles (constat exact au 2026-08-05), ne pas les lire comme l'état actuel.

**Méthode** : relecture de l'historique de session (missions successives,
demandes explicites de l'utilisateur, décisions prises) + vérification directe
sur le dépôt (`grep`/lecture de fichiers, comparaison diff↔doc, lecture des
`SKILL.md` concernés) plutôt que confiance aveugle dans ce que les documents
affirment d'eux-mêmes.

---

## 1. Ce qui a bien fonctionné

- **Amorçage initial** (`spec-kitty-docs-setup`) : structure `docs/` (5
  documents transverses) + `.docmeta/` + gabarit de mission mise en place
  correctement dès l'initialisation, à partir du PRD.
- **Déclenchement post-plan / post-review pour 5 des 6 missions** :
  `candidatures-01KY7EF3`, `relances-candidatures-01KYHV1Q`,
  `entretiens-01KYJ0QN`, `tableau-de-bord-01KYJ716`,
  `archivage-candidatures-01KYM5C6` ont chacune un journal complet dans
  `docs/06-docs-status.md` avec addendum post-plan **et** post-review appliqué,
  écarts plan/implémentation documentés quand ils existaient (ex :
  `listerCandidatures` étendu, décision `dynamic = "force-dynamic"` ajoutée
  après coup). C'est le cœur du contrat du skill, et il a été tenu 5 fois sur
  6.
- **Table de routage des outils de diagramme** (`.docmeta/diagram-style-routing.md`)
  : a fonctionné exactement comme conçu pour l'architecture
  (`fireworks-tech-graph`) et les séquences (`/illustre`) — bascule propre
  outil externe ↔ repli Mermaid, boucle rendu→inspection→correction
  effectivement appliquée (bugs de rendu détectés et corrigés à chaque fois
  avant livraison).
- **Repli Mermaid** : présent et fonctionnel sous chaque diagramme régénéré, a
  effectivement servi de filet de sécurité (c'est même devenu, sur demande
  explicite de l'utilisateur, le rendu *principal* pour les diagrammes de cas
  d'usage — voir §3).
- **Visualiseur de documentation in-app** (`src/app/documentation/`, hors
  périmètre du skill lui-même mais construit en cohérence avec lui) :
  fonctionne, exclut bien les artefacts spec-kitty bruts (`spec.md`, `plan.md`,
  `tasks.md`...) du contenu affiché, ne scanne que `docs/` +
  `kitty-specs/*/docs/` — vérifié directement dans `src/lib/docs-explorer.ts`.

## 2. Incohérences détectées entre la documentation et l'état réel du code

Toutes vérifiées directement (pas de confiance dans ce que dit la doc d'elle-même) au moment de la rédaction.

### 2.1 — Mission `recherche-filtre-candidatures-01KYQ1HX` : addendum post-review jamais appliqué

La mission est **mergée** dans `feat/jobtrack-candidatures` (WP01+WP02 `done`,
95/95 tests, revue mission-review PASS — voir la revue effectuée juste avant
ce document). Pourtant :

| Fichier | Ce qu'il affirme encore | Réalité |
|---|---|---|
| `docs/01-product-overview.md:74` | `Statut : 🚧 en cours (plan finalisé, implémentation à venir)` | ✅ Implémenté et mergé |
| `docs/01-product-overview.md:96` | `5 domaines sur 7 ... 1 domaine 🚧 en cours (Recherche/filtre)` | 6 domaines sur 7 implémentés |
| `docs/02-use-case-diagram.md:48` | `recherche-filtre-candidatures-01KYQ1HX (en cours — plan finalisé)` | mergée |
| `docs/02-use-case-diagram.md:52` | `le volet recherche/filtre d'UC1 est planifié ... implémentation à venir` | implémenté |
| `docs/04-architecture-diagram.md:53` | `recherche-filtre-candidatures-01KYQ1HX (en cours — plan finalisé)` | mergée |
| `docs/04-architecture-diagram.md:77` | `décisions ci-dessus à reconfirmer après review` | review faite, décisions confirmées sans écart (voir mission-review) |
| `docs/06-docs-status.md` (section "Missions en attente de doc-check") | `addendum post-review restant à appliquer ... avant /spec-kitty.accept` | accept **et** merge déjà faits |
| `kitty-specs/.../docs/use-case.md:29` | `Partiel (plan uniquement) — sera vérifié/complété après implémentation et review` | jamais vérifié post-review |
| `kitty-specs/.../docs/architecture-notes.md:23` | `Partiel (plan uniquement) — sera vérifié/complété après implémentation et review` | jamais vérifié post-review |

`kitty-specs/.../docs/sequence.md` reste correct (jugement "non nécessaire"
toujours valide : le filtrage est resté 100% en mémoire côté client, aucune
nouvelle interaction inter-composants — confirmé par lecture du diff réel).

### 2.2 — Référence croisée cassée par la généralisation du diagramme global

`kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/use-case.md:25-26`
dit encore *"Contribue à : `docs/02-use-case-diagram.md`, cas d'usage UC8
(Recherche / filtrer les candidatures)"* — mais **UC8 n'existe plus** dans le
diagramme global : il a été fusionné dans UC1 ("Gérer ses candidatures") lors
de la généralisation demandée par l'utilisateur plus tôt dans cette session.
Ce même problème existe potentiellement pour toutes les autres missions dont
le doc local référence un ancien UC-ID désormais fusionné dans un des 4 cas
d'usage généralisés — table de correspondance complète :

| Ancien UC-ID (10 cas d'usage) | Nouveau UC-ID (4 cas d'usage généralisés) |
|---|---|
| UC1 Ajouter une candidature | UC1 Gérer ses candidatures |
| UC2 Faire évoluer le statut | UC1 Gérer ses candidatures |
| UC3 Consulter l'historique des statuts | UC1 Gérer ses candidatures |
| UC4 Voir les candidatures à relancer | UC2 Suivre ses relances |
| UC5 Consulter les entretiens à venir | UC3 Gérer ses entretiens |
| UC6 Consulter le tableau de bord | UC4 Consulter le tableau de bord |
| UC7 Archiver une candidature | UC1 Gérer ses candidatures |
| UC8 Rechercher / filtrer les candidatures | UC1 Gérer ses candidatures |
| UC9 Ajouter/modifier/supprimer un entretien | UC3 Gérer ses entretiens |
| UC10 Consulter la vue Aujourd'hui | UC4 Consulter le tableau de bord |

À vérifier systématiquement sur les 6 docs de mission (voir §4, point 6).

## 3. Failles structurelles (causes racines, pas seulement les symptômes ci-dessus)

### 3.1 — Le déclencheur du skill ne couvre pas le chemin réellement emprunté par l'orchestration WP

`spec-kitty-docs-maintain`'s `SKILL.md` déclare explicitement son
déclencheur : *"juste après `/spec-kitty.plan` ou `/spec-kitty.review`"* — les
**slash-commands**. Or, pour piloter l'implémentation de
`recherche-filtre-candidatures-01KYQ1HX` dans cette session, le skill
`spec-kitty-implement-review` a été utilisé, qui pilote la boucle WP par WP
via les commandes CLI de bas niveau (`spec-kitty agent action implement WP0N`,
`spec-kitty agent action review WP0N`, `spec-kitty accept`, `spec-kitty
merge`) — **jamais** la commande `/spec-kitty.review`. Le déclencheur du skill
documentaire n'a donc littéralement jamais eu l'occasion de se déclencher pour
cette mission une fois passée en implémentation, alors que
`spec-kitty-implement-review`'s propre instructions ne mentionnent nulle part
qu'il faudrait invoquer `spec-kitty-docs-maintain` en sortie de boucle.

**C'est le problème central de cette évaluation** : les deux skills ne
composent pas. Chacun fonctionne correctement en isolation (vérifié aux §1 et
dans la revue de mission précédente), mais rien ne les relie quand l'un
orchestre un cycle complet (specify→plan→tasks→implement→review→accept→merge)
sans repasser par les slash-commands que l'autre écoute.

### 3.2 — Le fichier de préférences utilisateur créé cette session n'est pas câblé dans le skill

`.docmeta/preferences-utilisateur.md` a été créé plus tôt dans cette session
pour consigner que l'utilisateur préfère Mermaid à `/illustre` pour les
diagrammes de cas d'usage. Mais l'Étape 0 de `spec-kitty-docs-maintain`
(*"toujours lire d'abord"*) ne mentionne que
`diagram-style-routing.md` et `mission-docs-template.md` — **pas**
`preferences-utilisateur.md`. Un futur agent qui suit ce skill à la lettre,
sans le contexte de cette conversation, ne lira jamais ce fichier et pourrait
régénérer un diagramme de cas d'usage via `/illustre` malgré la préférence
enregistrée. `diagram-style-routing.md` a certes été mis à jour pour pointer
vers ce fichier (voir la note ajoutée dans sa table), mais seulement en
commentaire narratif, pas comme une étape de lecture obligatoire du skill
lui-même.

### 3.3 — Convention de référencement croisé fragile (UC-ID numériques plutôt que noms de domaine)

Le gabarit `.docmeta/mission-docs-template.md` recommande pourtant la bonne
pratique : *"Contribue à : `docs/02-use-case-diagram.md`, section **\[nom du
domaine\]**"* — un nom de domaine stable. Mais dans la pratique, tous les docs
de mission produits jusqu'ici (avant cette évaluation) référencent des
**UC-ID numériques** ("UC8", "UC1"...), qui se sont révélés fragiles dès la
première restructuration du diagramme global (§2.2). Le gabarit lui-même
donnait la bonne réponse ; l'exécution ne l'a pas suivie.

### 3.4 — Le visualiseur de documentation in-app n'est suivi par aucun mécanisme de fraîcheur

`src/app/documentation/` est maintenant la manière principale dont
l'utilisateur consulte cette documentation (confirmé par l'usage réel pendant
la session). Pourtant `docs/06-docs-status.md` — le registre censé couvrir
*"les documents"* du projet — ne le mentionne jamais comme surface à
maintenir. S'il devient incohérent avec les fichiers sources qu'il affiche
(par ex. un changement de route API sans mise à jour de
`src/app/api/documentation/asset/route.ts`), rien dans le dispositif actuel
ne le détecterait.

## 4. Plan de correction (immédiat — combler l'écart actuel)

1. **`docs/01-product-overview.md`** : passer "Recherche / filtre" de 🚧 à ✅
   implémenté (mergée), mettre à jour la phrase de synthèse "5 domaines sur 7"
   → "6 domaines sur 7" (Export CSV reste seul domaine 📋 planifié).
2. **`docs/02-use-case-diagram.md`** : table "Détail par mission" — passer
   `recherche-filtre-candidatures-01KYQ1HX` de "(en cours — plan finalisé)" à
   "(mergée)" ; mettre à jour la ligne de complétude ("UC1-UC4 mergées et
   couvertes" sans réserve sur le volet recherche/filtre).
3. **`docs/04-architecture-diagram.md`** : même bascule "(en cours)" →
   "(mergée)", retirer la mention "décisions à reconfirmer après review" (déjà
   confirmées, aucun écart plan/code — voir mission-review).
4. **`docs/06-docs-status.md`** :
   - ligne `recherche-filtre-candidatures-01KYQ1HX` de la table "Documents
     locaux par mission" → passer use-case.md et architecture-notes.md de
     "Partiel (plan uniquement)" à "Complet (implémentation conforme au plan,
     aucun écart)", cohérent avec le format utilisé pour les 5 autres
     missions.
   - ajouter une ligne au journal pour l'addendum post-review manqué
     (`/spec-kitty.review` équivalent effectué via
     `spec-kitty-implement-review`, le 2026-08-05).
   - retirer `recherche-filtre-candidatures-01KYQ1HX` de la section "Missions
     en attente de doc-check" (elle est passée `accept` + `merge` entretemps).
5. **`kitty-specs/recherche-filtre-candidatures-01KYQ1HX/docs/use-case.md`**
   et **`architecture-notes.md`** : passer "Partiel (plan uniquement)" →
   "Complet", et **corriger la référence croisée "UC8"** (§2.2) vers le nom de
   domaine actuel ("Gérer ses candidatures", volet recherche/filtre) plutôt
   qu'un UC-ID qui n'existe plus.
6. **Audit systématique des 5 autres missions** pour la même casse UC-ID
   (§2.2, §3.3) : relire chaque `kitty-specs/*/docs/use-case.md` et remplacer
   toute référence à un UC-ID par le nom du domaine correspondant dans le
   diagramme généralisé actuel.

## 5. Plan de complétion (structurel — pour que ça ne se reproduise pas)

1. **Élargir le déclencheur de `spec-kitty-docs-maintain`** pour couvrir
   explicitement les transitions WP `for_review → approved` et mission
   `accept`/`merge` faites via `spec-kitty-implement-review` (ou tout
   orchestrateur CLI bas niveau), pas seulement les slash-commands littérales
   `/spec-kitty.plan`/`/spec-kitty.review`. Concrètement : soit
   `spec-kitty-implement-review`'s propre `SKILL.md` gagne une étape finale
   explicite *"invoquer `spec-kitty-docs-maintain` avant de considérer la
   mission terminée"*, soit `spec-kitty-docs-maintain` élargit sa propre
   description de déclencheur pour inclure ce cas.
2. **Ajouter `preferences-utilisateur.md` à l'Étape 0** de
   `spec-kitty-docs-maintain`'s `SKILL.md`, au même titre que
   `diagram-style-routing.md` et `mission-docs-template.md`, pour que la
   lecture soit garantie par le contrat du skill et pas seulement par la
   mémoire de session de l'agent qui l'a créé.
3. **Corriger la convention de référencement croisé** : remplacer
   systématiquement les UC-ID numériques par des noms de domaine stables dans
   tous les docs de mission (suit ce que `mission-docs-template.md`
   recommandait déjà — l'exécution doit rattraper le gabarit).
4. **Ajouter le visualiseur in-app comme surface suivie** dans
   `docs/06-docs-status.md`, ou documenter explicitement pourquoi il en est
   exempté (par ex. "dérivé automatiquement des fichiers sources, pas de
   contenu propre à maintenir").
5. **Ajouter une vérification de cohérence légère et automatisable** : un
   script (ou une étape du skill) qui grep les statuts "🚧 en cours" /
   "mergée" dans les 5 docs globaux et les compare à
   `spec-kitty agent tasks status --mission <slug>` pour toutes les missions
   du dépôt, avant de considérer une session de maintenance documentaire
   terminée. Aurait détecté immédiatement l'écart du §2.1.

## 6. Verdict

Le dispositif fonctionne bien **quand le flux de travail attendu est
respecté à la lettre** (slash-commands `/spec-kitty.plan` et
`/spec-kitty.review` exécutés explicitement) — 5 missions sur 6 en attestent.
Il échoue silencieusement dès que l'orchestration passe par un chemin
différent mais légitime (boucle WP-par-WP via CLI/agents, comme fait ici pour
la 6ᵉ mission) : rien ne signale l'échec, la documentation reste simplement
figée à son dernier état connu jusqu'à ce qu'un audit humain ou un futur
`spec-kitty-mission-review` la compare à la réalité. Le risque n'est pas dans
la conception du skill documentaire lui-même (solide, bien structuré, gabarits
clairs) mais dans l'**absence de contrat entre les skills** qui orchestrent
des missions et celui qui maintient la documentation — un angle mort typique
d'un système à plusieurs skills indépendants sans point d'intégration
explicite.

## 7. Addendum — état au 2026-08-07 (mise à jour de cette évaluation)

Cette section met à jour l'évaluation ci-dessus à la lumière de ce qui s'est
passé depuis sa rédaction initiale (2026-08-05) — sans réécrire les sections
1-6, qui restent le constat exact fait à ce moment-là.

### 7.1 — Le plan de correction immédiat (§4) : appliqué, mais en deux temps

- **Items 1-4** (bascule "en cours" → "mergée" dans `docs/01`, `02`, `04`, `06`
  pour `recherche-filtre-candidatures-01KYQ1HX`) : faits le 2026-08-06, en
  marge du post-merge de la 7ᵉ mission
  (`gateway-multitenant-loadbalancing-01KZ91KN`) plutôt que dans la foulée
  immédiate de cette évaluation — un délai de 24h entre le diagnostic et la
  correction.
- **Items 5-6** (référence croisée UC8 → nom de domaine, audit systématique
  des 6 missions pour la même casse) : **pas faits avant aujourd'hui**. Vérifié
  directement le 2026-08-07 : les 6 fichiers `kitty-specs/*/docs/use-case.md`
  référençaient encore tous un UC-ID de l'ancienne nomenclature à 10 cas
  d'usage (UC1/UC2/UC3, UC4, UC5, UC6/UC10, UC7, UC8) alors que
  `docs/02-use-case-diagram.md` était généralisé à 4 cas d'usage (UC0-UC4)
  depuis le 2026-08-05 — exactement l'écart prédit par cette évaluation,
  resté ouvert 2 jours de plus qu'annoncé dans le plan de correction. Corrigé
  dans le même passage que cet addendum (voir commit correspondant) : les 6
  fichiers renvoient maintenant vers le bon cas d'usage généralisé, en gardant
  leur nomenclature détaillée locale intacte (c'était toujours la bonne
  approche du gabarit, seule la ligne de référence croisée était fausse).
  `recherche-filtre-candidatures-01KYQ1HX/docs/{use-case,architecture-notes}.md`
  passent aussi de "Partiel (plan uniquement)" à "Complet", cohérent avec
  `docs/06-docs-status.md` qui l'affirmait déjà — une incohérence
  doc-contre-doc de plus, elle aussi corrigée ici.

### 7.2 — Le plan structurel (§5) : toujours pas appliqué, et le risque s'est confirmé une deuxième fois

Aucun des `SKILL.md` (`spec-kitty-docs-maintain`,
`spec-kitty-implement-review`) n'a été modifié depuis cette évaluation — le
plan structurel du §5 reste entièrement à faire.

Preuve empirique supplémentaire que ce n'était pas un risque théorique : la
7ᵉ mission (`gateway-multitenant-loadbalancing-01KZ91KN`), elle aussi pilotée
par la boucle WP de `spec-kitty-implement-review`, a subi **exactement** la
panne diagnostiquée au §3.1 — le journal de `docs/06-docs-status.md` le
documente noir sur blanc : *"le déclencheur automatique du skill n'a pas
réagi, mission pilotée par boucle WP plutôt que par les slash-commands
littérales"*, addendum post-merge appliqué manuellement. Deux missions sur
deux ayant emprunté ce chemin d'orchestration ont nécessité un rattrapage
manuel de la documentation. Le taux d'échec silencieux prédit au §3.1 n'est
donc pas un cas isolé — c'est, à ce stade, **100% des missions pilotées par
ce chemin**.

### 7.3 — Nouveau point de centralisation, qui expose indirectement cette évaluation

`EVALUATION.md` (racine du dépôt, créé le 2026-08-07 sur demande explicite de
centralisation pour un évaluateur externe) lie maintenant vers ce document.
Avant cet ajout, ce fichier n'était référencé nulle part dans le reste de la
documentation du projet — un évaluateur tombant sur `docs/00-README-onboarding.md`
n'aurait eu aucune raison de savoir qu'il existait. Ce n'était pas signalé
comme un écart dans les sections 1-6 ci-dessus (l'angle mort n'était pas
encore identifié à l'époque) mais c'en était un.

### 7.4 — Verdict mis à jour

Le diagnostic du §6 reste valide, mais avec une nuance à la baisse : ce
n'est plus "5 missions sur 6 respectent le contrat, 1 y échappe" mais **"5
missions sur 7 le respectent nativement ; les 2 qui empruntent le chemin
WP-loop l'ont toutes les deux manqué, rattrapées seulement après coup, une
fois via un audit ad hoc (§2.1) et une fois via le post-merge d'une mission
suivante (§7.1)"**. Le risque structurel identifié au §3.1 n'est plus une
hypothèse — c'est un défaut reproductible à 100% sur l'échantillon
disponible. Le plan de correction structurel (§5) reste la seule action qui
préviendrait la récurrence plutôt que de la rattraper ; tant qu'il n'est pas
fait, chaque future mission pilotée par `spec-kitty-implement-review` doit
être considérée comme nécessitant un doc-check manuel explicite avant merge,
pas comme couverte automatiquement.

### 7.5 — Nouvelle faille identifiée : rien ne relie un nouveau cas d'usage (conversation) → `PROMPTS-A-ENVOYER.md` → `PRD.md`

Repérée en marge de cet addendum, distincte des failles §3.1-3.4 (qui portent
toutes sur la chaîne specify→plan→tasks→implement→review→merge une fois une
mission déjà lancée) : rien dans le dispositif actuel ne couvre l'étape
encore plus en amont, celle où l'utilisateur propose un nouveau cas d'usage
en conversation, hors du cadre d'une mission déjà ouverte — exactement le
cas de `gateway-multitenant-loadbalancing-01KZ91KN` elle-même, décidée en
cours de projet plutôt que planifiée dès l'origine (voir
`PROMPTS-A-ENVOYER.md`, section "Mission 7bis").

Concrètement, quand l'utilisateur formule un nouveau besoin fonctionnel
susceptible de devenir une mission, rien ne rappelle de :
- **Ajouter une entrée correspondante à `PROMPTS-A-ENVOYER.md`** — la
  mission gateway y a été ajoutée après coup (voir §7.1 de cette évaluation),
  au moment de l'audit documentaire plutôt qu'au moment de la décision
  fonctionnelle.
- **Mettre à jour `PRD.md` en même temps.** Vérifié directement le
  2026-08-07 (`git log -- PRD.md`) : ce fichier n'a reçu aucune modification
  depuis le commit initial du 2026-07-23. Il reste un instantané figé du
  besoin d'origine alors que le produit a grandi de 6 domaines fonctionnels
  supplémentaires décidés en cours de route (dont un — la gateway — hors du
  découpage initial). `PRD.md` risque de devenir silencieusement obsolète
  comme "source du besoin" à mesure que de nouveaux cas d'usage apparaissent
  en conversation plutôt que dans le document lui-même.

**Recommandation** : quand un nouveau cas d'usage apparaît en conversation
avec un potentiel de devenir une mission, la mise à jour de
`PROMPTS-A-ENVOYER.md` (nouvelle entrée "Mission N") **et** de `PRD.md`
(section correspondante enrichie) devrait se faire dans le même geste, avant
ou au moment du `/spec-kitty.specify` — pas après coup comme ce fut le cas
pour la mission gateway. Ce n'est pas couvert par le plan structurel du §5
(qui porte sur la chaîne post-specify) : c'est une lacune supplémentaire, en
amont de tout le reste, à traiter séparément si ce projet continue de
recevoir des cas d'usage ajoutés de façon informelle plutôt que planifiés
dès l'origine.
