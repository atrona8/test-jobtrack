# Évaluation d'outils agent IA sur JobTrack

Suite au document `outils-agent-ia-complet.docx`, ce dossier teste **pour de
vrai**, sur ce projet, les outils **open source** qui n'étaient pas encore
utilisés dans le workflow JobTrack (déjà en place : Spec Kitty / spec-kitty,
Mermaid). Chaque sous-dossier = un outil, avec ses commandes réellement
exécutées, sa sortie brute, et un verdict argumenté — pas un résumé du
document source.

Développé sur une branche isolée (`exploration/outils-agent-ia-01`, créée à
partir de `feat/jobtrack-candidatures`) pendant que ce travail était en
cours, pour ne pas mélanger exploration et travail réel. Fusionnée dans
`feat/jobtrack-candidatures` le 2026-08-07 une fois terminée — ce dossier
fait maintenant partie de la branche de travail principale.

## Méthodologie

Même grille à 5 critères que le document source, appliquée après un test
réel plutôt qu'une lecture de documentation :

1. **Interface agent native** (MCP/CLI) — l'outil est-il pilotable par un
   agent sans intervention humaine interactive ?
2. **Gouvernance des permissions** — que peut faire l'outil sans validation
   humaine, et est-ce réversible ?
3. **Maturité et adoption** — communauté, ancienneté, usage réel constaté.
4. **Licence et gouvernance du projet** — open source réellement (OSI), pas
   juste "source disponible".
5. **Composabilité** — s'intègre-t-il sans forcer une réécriture d'un
   sous-système déjà en place (styling, gouvernance de missions, etc.) ?

## Résultats

| Outil | Testé réellement | Verdict pour JobTrack |
|---|---|---|
| [`dependency-cruiser`](dependency-cruiser/README.md) | Oui — installé, config écrite, exécuté contre `src/`+`gateway/` | **Adopté** — trouve un vrai défaut d'architecture dès le premier run |
| [`shadcn` CLI/MCP](shadcn-ui/README.md) | Oui — refus réel au projet réel (Tailwind manquant) + succès complet en bac à sable isolé | **Écarté** pour ce projet — verrou structurel Tailwind incompatible avec les CSS Modules déjà en place |
| [`OpenSpec` (@fission-ai/openspec)](openspec/README.md) | Oui — `init`, `list`, `validate`, `doctor` exécutés en bac à sable isolé | **Écarté** — spec-kitty déjà en place couvre ce que OpenSpec fait, avec plus de gouvernance (permissions par WP, historique d'état) |
| Penpot MCP | Non — nécessite une instance Penpot existante, absente de cet environnement | Non évaluable ici, voir [non-testes-environnement.md](non-testes-environnement.md) |
| Skill `frontend-design` | Non — nécessite installation + redémarrage de session | Non évaluable dans cette session, voir [non-testes-environnement.md](non-testes-environnement.md) |

## Constat transversal

Sur les trois outils réellement testés, le facteur décisif n'a jamais été
la qualité intrinsèque de l'outil (les trois sont sérieux, actifs, bien
pensés pour un usage agent) mais sa **compatibilité structurelle avec des
choix déjà faits sur JobTrack** :

- `dependency-cruiser` est adopté parce qu'il n'impose rien — il observe.
- `shadcn` est écarté parce qu'il impose Tailwind CSS.
- `OpenSpec` est écarté parce qu'il duplique une gouvernance déjà mieux
  assurée par spec-kitty sur ce projet précis.

Ce constat contredit une lecture naïve du document source qui présenterait
ces outils comme des choix indépendants les uns des autres : sur un projet
réel avec un historique (7 missions livrées avant cette évaluation), la
question n'est presque jamais "cet outil est-il bon ?" mais "cet outil
respecte-t-il ce qui a déjà été construit ?".

## Action de suivi identifiée (hors périmètre de cette évaluation)

`dependency-cruiser` a trouvé une vraie violation d'architecture
(`src/lib/dashboard-service.ts` importe depuis `src/app/candidatures/_lib/
relance.ts`) — non corrigée ici volontairement (une évaluation d'outil ne
doit pas se transformer en refactor silencieux). Voir
[dependency-cruiser/README.md](dependency-cruiser/README.md) pour le détail
et la recommandation de correction.
