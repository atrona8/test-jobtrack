# Contracts: Relances automatiques

Aucun nouveau contrat d'API n'est introduit par cette mission.

- Les endpoints existants (`GET /api/candidatures`, `GET /api/candidatures/[id]`,
  `PATCH /api/candidatures/[id]/statut`, etc., de la mission Candidatures) ne
  changent pas de forme : ils exposent déjà `statutActif` et `historique`, les
  deux seules données nécessaires au calcul de relance (voir `data-model.md`).
- Le badge "à relancer" est calculé côté Server Component au moment du rendu
  des pages `src/app/candidatures/page.tsx` et
  `src/app/candidatures/[id]/page.tsx`, pas via un appel API dédié — cohérent
  avec NFR-002 (pas de tâche planifiée, calcul toujours à jour) et avec le
  choix de conception documenté dans `research.md`.

Le seul "contrat" livré par cette mission est la signature de la fonction
utilitaire pure décrite dans `data-model.md` (`estARelancer` /
`calculerRelanceInfo`), interne à l'application — pas une frontière réseau.
