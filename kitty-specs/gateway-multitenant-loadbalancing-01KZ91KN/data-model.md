# Data Model: Gateway, auth multi-tenant et load balancing

## Entités Prisma (Postgres)

### Utilisateur (nouveau)

| Champ | Type | Règles |
|---|---|---|
| `id` | `String` (cuid) | Clé primaire |
| `identifiant` | `String` | Unique, insensible à la casse à la vérification (normalisé en minuscule à l'écriture) |
| `motDePasseHash` | `String` | Sortie de `crypto.scrypt`, jamais en clair |
| `motDePasseSel` | `String` | Sel aléatoire unique, stocké à côté du hash |
| `creeLe` | `DateTime` | Défaut `now()` |

Relations : `candidatures Candidature[]`, `sessions Session[]`.

### Session (nouveau)

| Champ | Type | Règles |
|---|---|---|
| `id` | `String` (cuid) | Clé primaire |
| `token` | `String` | Unique, valeur aléatoire opaque (pas dérivée de données prévisibles) — c'est la valeur stockée dans le cookie de session |
| `utilisateurId` | `String` | Clé étrangère vers `Utilisateur`, `onDelete: Cascade` |
| `expireLe` | `DateTime` | Une session expirée n'est plus valide même si la ligne existe encore (la passerelle vérifie les deux) |
| `creeLe` | `DateTime` | Défaut `now()` |

### Candidature (existante, modifiée)

- **Ajout** : `utilisateurId String` (obligatoire, clé étrangère vers
  `Utilisateur`, `onDelete: Cascade`) — relation `utilisateur Utilisateur
  @relation(fields: [utilisateurId], references: [id])`.
- Tous les autres champs (`entreprise`, `poste`, `statutActif`,
  `dateCandidature`, `lienOffre`, `salaireVise`, `notes`) restent inchangés
  (C-002 de spec.md).
- **Invariant** : une candidature a exactement un `utilisateurId`, jamais
  `null` — appliqué au niveau schéma (colonne `NOT NULL`), pas seulement en
  logique applicative.

### Entretien, HistoriqueStatut (existants, inchangés en structure)

Aucun champ ajouté — l'isolation multi-tenant est **indirecte** : ces deux
modèles sont déjà rattachés à une `Candidature`, qui porte désormais
`utilisateurId`. Toute requête doit donc filtrer via la relation
`candidature.utilisateurId`, jamais interroger `Entretien`/`HistoriqueStatut`
directement sans passer par une candidature déjà scopée.

## État en mémoire de la passerelle (pas persisté)

### Registre d'instances (load balancer)

```ts
interface EtatInstance {
  url: string;           // ex: "http://app-2:3000"
  saine: boolean;
  echecsConsecutifs: number;
  dernierControleLe: number; // epoch ms
}
```

- Rempli au démarrage depuis `gateway/config.ts` (liste des URLs d'instance,
  lue depuis l'environnement — cohérent avec la topologie docker-compose de
  `research.md` Décision 8).
- Mis à jour uniquement par le contrôle de santé périodique (Décision 6) et
  par un échec de requête réelle observé par le round-robin lui-même (filet
  de sécurité).

### Compteur de rate limiting

```ts
interface CompteurFenetre {
  cle: string;         // utilisateurId, ou IP pour les routes publiques
  compte: number;
  fenetreDebutLe: number; // epoch ms, début de la fenêtre fixe courante
}
```

- Une entrée par clé active, purgée/réinitialisée quand la fenêtre courante
  (1 minute, Décision 7) est dépassée.

## Contrat interne : scoping utilisateur

Toute fonction exportée par `candidature-service.ts` et
`dashboard-service.ts` qui lit ou écrit des candidatures/entretiens/tableau
de bord **DOIT** :

1. Recevoir `utilisateurId: string` comme premier paramètre.
2. Inclure `utilisateurId` dans chaque clause `where` Prisma qui touche
   `Candidature` (directement) ou via la relation `candidature: {
   utilisateurId }` pour `Entretien`/`HistoriqueStatut`.
3. Ne jamais accepter un `id` de ressource (candidature, entretien) sans
   vérifier, dans la même requête, qu'il appartient à `utilisateurId` —
   pas de vérification en deux temps (lire puis comparer en mémoire), pour
   éviter tout risque de fuite d'information par timing ou par erreur
   d'implémentation ultérieure.

Ce contrat est la traduction exécutable de SC-001 (0% de fuite entre
comptes) et doit être vérifié fonction par fonction en revue (voir
`Review Guidance` de chaque WP touchant ce périmètre, à définir en tasks).
