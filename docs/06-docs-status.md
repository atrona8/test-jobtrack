# Registre de nécessité et complétude des documents

> Tenu à jour par l'Agent Documentaliste à CHAQUE passage (initialisation,
> post-mission, audit). Ne jamais laisser une ligne sans réponse humaine explicite
> aux deux portes (nécessité, complétude).

## Documents globaux

| Document | Nécessaire ? | Justification | Complet ? | Ce qui manque | Dernière mission ayant motivé une MAJ | Date | Validé par |
|---|---|---|---|---|---|---|---|
| 01-product-overview.md | Oui | Utile même pour un projet solo pour garder la vision et le périmètre à jour | Partiel | Statuts de tous les domaines à 📋 planifié — à mettre à jour au fil des missions mergées | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 02-use-case-diagram.md | Oui | Confirmé malgré un seul acteur en v1 | Partiel | Détail par mission vide, aucune mission encore découpée/mergée | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 03-context-diagram.md | Oui | Confirmé malgré l'absence de système externe en v1 — utile pour tracer que ça reste vrai | Non | Reflète déjà l'absence de système externe ; à revalider si ça change | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 04-architecture-diagram.md | Oui | Confirmé, même en placeholder tant qu'aucune stack n'est choisie | Non | Stack technique non décidée — à compléter dès la première mission planifiée (/spec-kitty.plan) | Initialisation | 2026-07-23 | atrona8@gmail.com |
| 05-sequence-diagrams.md | Oui | Confirmé pour les 2 flux critiques du PRD | Non | Diagrammes basés sur l'intention du PRD, pas encore sur du code implémenté | Initialisation | 2026-07-23 | atrona8@gmail.com |

## Documents locaux par mission

| Mission | use-case.md | architecture-notes.md | sequence.md |
|---|---|---|---|
| (aucune mission découpée à date — voir PROMPTS-A-ENVOYER.md) | | | |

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

### Statuts possibles en colonne "Résultat"
- **Mis à jour** : le document a été modifié suite à ce prompt.
- **Jugé non nécessaire** : porte de nécessité répondue "Non" — voir tableau
  ci-dessus pour la justification.
- **Aucun changement requis** : le document a été relu mais ne nécessitait pas de
  modification (rare mais possible — le noter quand même, ne pas omettre la ligne).
- **En attente de validation humaine** : proposition faite par l'agent, pas encore
  confirmée.

### Missions en attente de doc-check (à surveiller)
(Liste des missions dont l'addendum post-plan ou post-review n'a pas encore été
appliqué)
-
