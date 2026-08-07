# Checklist des commandes Spec Kitty — JobTrack

> La documentation se met à jour automatiquement après `/spec-kitty.plan` et
> `/spec-kitty.review` grâce au skill `spec-kitty-docs-maintain` installé dans
> ce projet — rien à faire de plus pour ça.

Syntaxe vérifiée le 2026-07-23 sur cette installation (spec-kitty-cli v3.2.5) :
- `/spec-kitty.specify`, `/spec-kitty.plan`, `/spec-kitty.tasks`,
  `/spec-kitty.review`, `/spec-kitty.accept`, `/spec-kitty.merge` sont des
  skills disponibles directement dans cette session.
- `spec-kitty next --agent <agent> --mission <slug>` (ex: `--agent claude`)
  et `spec-kitty merge --push` sont les commandes CLI confirmées via
  `spec-kitty next --help` / `spec-kitty merge --help`.
- Le numéro `NNN` du dossier `kitty-specs/NNN-slug/` est attribué
  automatiquement par `/spec-kitty.specify` — remplace `[NNN-slug]` ci-dessous
  par le nom réel du dossier créé une fois la commande exécutée.

Découpage validé par l'utilisateur le 2026-07-23 (7 missions, ordre de
dépendance : le cœur candidature/statut d'abord, puis les fonctionnalités qui
s'appuient dessus, l'export CSV en dernier).

---

## Mission 1 — Candidatures : ajout rapide, statuts, historique — ✅ mergée le 2026-07-27

Cœur du produit — couvre le flux critique n°1 du PRD (ajouter une candidature
en moins de 30 secondes, puis faire évoluer son statut sans friction).

- [x] `/spec-kitty.specify Gérer les candidatures d'emploi : ajouter une candidature avec entreprise et poste obligatoires (moins de 30 secondes), et date de candidature, lien vers l'offre, salaire visé, notes libres en optionnel/complétable après coup. Une candidature suit un statut unique parmi : Candidature envoyée → Réponse reçue → Entretien planifié → Entretien passé → puis Offre reçue OU Refusé OU Sans réponse. Conserver l'historique complet des changements de statut avec la date de chaque changement (une candidature n'a qu'un seul statut actif à la fois, mais l'historique ne doit jamais être perdu).`
- [x] `/spec-kitty.plan Aucune stack imposée (projet perso, libre choix). Contraintes : déployable facilement sur un hébergement simple (pas d'infrastructure compliquée), doit fonctionner correctement en responsive sur mobile et desktop, pas besoin de fonctionnement hors-ligne, aucune contrainte réglementaire particulière (mono-utilisateur, données personnelles de l'utilisateur uniquement).`
- [x] `/spec-kitty.tasks`
- [x] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [x] `/spec-kitty.review`
- [x] `/spec-kitty.accept`
- [x] `spec-kitty merge --push`

## Mission 2 — Relances — ✅ mergée le 2026-07-27

Dépend de la Mission 1 (machine à états des statuts).

- [x] `/spec-kitty.specify Détecter automatiquement les candidatures "à relancer" : une candidature au statut Candidature envoyée depuis plus de 10 jours sans changement doit remonter comme "à relancer" quelque part dans l'interface. Un badge visuel suffit — pas besoin de notification push pour cette v1.`
- [x] `/spec-kitty.plan S'appuie sur le modèle de candidature et l'historique de statuts de la mission Candidatures. Même contraintes de déploiement simple et de responsive mobile/desktop que le reste du projet.`
- [x] `/spec-kitty.tasks`
- [x] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [x] `/spec-kitty.review` (addendum post-review appliqué en backfill rétroactif, voir `docs/06-docs-status.md`)
- [x] `/spec-kitty.accept`
- [x] `spec-kitty merge --push`

## Mission 3 — Entretiens — ✅ mergée le 2026-07-27

Dépend de la Mission 1 (statut "Entretien planifié" notamment).

- [x] `/spec-kitty.specify Lister les entretiens à venir avec leur date et heure, pour ne jamais en manquer un. Un entretien peut être en visio (avec un lien) ou en présentiel (avec une adresse).`
- [x] `/spec-kitty.plan S'appuie sur le modèle de candidature de la mission Candidatures. Mêmes contraintes de déploiement simple et de responsive mobile/desktop.`
- [x] `/spec-kitty.tasks`
- [x] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [x] `/spec-kitty.review`
- [x] `/spec-kitty.accept`
- [x] `spec-kitty merge --push`

## Mission 4 — Tableau de bord (et vue "aujourd'hui") — ✅ mergée le 2026-07-28

Dépend des Missions 1, 2 et 3 — agrège leurs données. Couvre aussi le flux
critique n°2 du PRD (consulter en un coup d'œil relances à faire + entretiens
du jour).

- [x] `/spec-kitty.specify Un tableau de bord simple affichant : nombre total de candidatures actives (candidatures pas encore au statut Refusé/Sans réponse/archivée), taux de réponse (nombre de candidatures ayant eu au moins une réponse / nombre de candidatures envoyées, sur une période donnée), nombre d'entretiens cette semaine. Inclure aussi une vue "qu'est-ce que je dois faire aujourd'hui" qui regroupe en un coup d'œil les candidatures à relancer et les entretiens du jour.`
- [x] `/spec-kitty.plan S'appuie sur les données des missions Candidatures, Relances et Entretiens. Mêmes contraintes de déploiement simple et de responsive mobile/desktop.`
- [x] `/spec-kitty.tasks`
- [x] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [x] `/spec-kitty.review`
- [x] `/spec-kitty.accept`
- [x] `spec-kitty merge --push`

## Mission 5 — Archivage — ✅ mergée le 2026-07-28

Dépend de la Mission 1.

- [x] `/spec-kitty.specify Permettre d'archiver une candidature (refusée ou abandonnée) sans la supprimer, afin de garder l'historique complet pour analyser plus tard pourquoi ça n'a pas marché. Une candidature archivée n'est plus comptée comme "candidature active".`
- [x] `/spec-kitty.plan S'appuie sur le modèle de candidature de la mission Candidatures. Mêmes contraintes de déploiement simple et de responsive mobile/desktop.`
- [x] `/spec-kitty.tasks`
- [x] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [x] `/spec-kitty.review`
- [x] `/spec-kitty.accept`
- [x] `spec-kitty merge --push`

## Mission 6 — Recherche / filtre — ✅ mergée le 2026-07-29

Dépend de la Mission 1 (et bénéficie des Missions 2, 3, 5 déjà en place).

- [x] `/spec-kitty.specify Permettre de rechercher/filtrer les candidatures par entreprise, par statut, ou par plage de dates.`
- [x] `/spec-kitty.plan S'appuie sur le modèle de candidature de la mission Candidatures. Mêmes contraintes de déploiement simple et de responsive mobile/desktop.`
- [x] `/spec-kitty.tasks`
- [x] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [x] `/spec-kitty.review` (piloté via la boucle WP de `spec-kitty-implement-review`,
      pas la commande littérale — addendum post-review appliqué manuellement
      après coup, voir `EVALUATION-skill-gestion-docs.md` §3.1)
- [x] `/spec-kitty.accept`
- [x] `spec-kitty merge --push`

## Mission 7bis — Gateway, auth multi-tenant et load balancing — ✅ mergée le 2026-08-06 (hors découpage initial)

Non prévue dans le découpage validé le 2026-07-23 ci-dessus — décidée en
cours de projet (comptes multi-tenant, passerelle API, migration
PostgreSQL, répartition de charge). Voir
`kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/spec.md` pour le
détail complet. A nécessité une revue post-merge dédiée
(`spec-kitty-mission-review`, verdict PASS WITH NOTES, 3 risques
documentés puis corrigés) en plus du cycle standard.

## Mission 7 — Export CSV — 📋 planifiée, non démarrée

Non urgent (note en vrac du PRD) — mission dédiée placée en dernier, comme
choisi par l'utilisateur. Dépend de la Mission 1.

- [ ] `/spec-kitty.specify Permettre d'exporter toutes les candidatures au format CSV, pour analyse personnelle dans un tableur. Fonctionnalité non urgente, à traiter après le cœur du produit.`
- [ ] `/spec-kitty.plan S'appuie sur le modèle de candidature de la mission Candidatures. Mêmes contraintes de déploiement simple et de responsive mobile/desktop.`
- [ ] `/spec-kitty.tasks`
- [ ] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [ ] `/spec-kitty.review`
- [ ] `/spec-kitty.accept`
- [ ] `spec-kitty merge --push`

---

## Gabarit pour toute mission future non prévue dans ce découpage initial

## Mission N — [nom de la mission]

- [ ] `/spec-kitty.specify [description concrète de la fonctionnalité, dérivée du besoin réel]`
- [ ] `/spec-kitty.plan [contraintes techniques concrètes applicables]`
- [ ] `/spec-kitty.tasks`
- [ ] `spec-kitty next --agent <ton-agent> --mission [NNN-slug]`
- [ ] `/spec-kitty.review`
- [ ] `/spec-kitty.accept`
- [ ] `spec-kitty merge --push`
