# Notes d'architecture — mission entretiens-01KYJ0QN

## Composant(s) introduit(s) ou modifié(s) par cette mission
- Aucun nouveau conteneur — extension de l'application Next.js existante :
  nouvelle table Prisma `Entretien` (+ migration), nouveau service
  `src/lib/entretien-service.ts`, nouvelles routes `src/app/api/entretiens/**`,
  nouvelle page `src/app/entretiens/page.tsx`, extension du détail candidature
  existant.

## Décisions d'architecture prises dans cette mission

| Décision | Justification | Alternative envisagée |
|---|---|---|
| `entretien-service.ts` appelle directement `changerStatut` de `candidature-service.ts` (mission Candidatures) plutôt que de réimplémenter le changement de statut | Réutilise la transaction/historisation déjà testée, évite un second chemin de code pour le même invariant | Dupliquer la logique de changement de statut dans le nouveau service (rejeté — risque de divergence) |
| Table dédiée `Entretien` (relation one-to-many vers `Candidature`) plutôt qu'un champ JSON | Permet une requête efficace "tous les entretiens à venir tous candidatures confondus", cohérent avec le pattern `StatutHistorique` déjà en place | Champ JSON sur `Candidature` (rejeté — pas requêtable efficacement pour la vue transverse FR-005) |
| Contrainte mode/lien/adresse validée au niveau service, pas seulement schéma | Prisma ne peut pas exprimer nativement un XOR entre deux colonnes | Deux tables séparées par mode (rejeté — sur-ingénierie pour une différence d'un champ) |
| `modifierEntretien` réécrit systématiquement les deux champs `lien`/`adresse` (dont un `null` explicite) plutôt que de fusionner uniquement les champs envoyés | Un changement de mode (ex: VISIO→PRESENTIEL) sans cette réécriture laisserait l'ancienne valeur persistée en base malgré une requête "valide" (trouvé par `/spec-kitty.analyze`, finding I1, corrigé avant implémentation) | Fusion partielle naïve des champs envoyés (rejetée — c'est exactement le bug identifié) |

## Lien avec la synthèse globale
Contribue à : `docs/04-architecture-diagram.md`, table "Décisions notables" (pas de nouveau conteneur, nouvelle table + décisions de conception ajoutées).

## Nécessaire pour cette mission ? Oui — la décision de réutiliser `changerStatut` mérite d'être tracée pour ne pas être dupliquée par erreur plus tard.
## Complet ? Oui — mission mergée et vérifiée (44/44 tests, tsc et build passants sur `feat/jobtrack-candidatures`) ; l'implémentation réelle correspond exactement au plan, sans écart hors-périmètre cette fois (contrairement à relances-candidatures-01KYHV1Q).
## Validé par : atrona8@gmail.com le 2026-07-27
