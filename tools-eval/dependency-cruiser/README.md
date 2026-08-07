# dependency-cruiser — évaluation sur JobTrack

**Licence** : MIT (open source, OSI) · **Version testée** : 18.1.1
**Source doc** : section 6, ligne "Empêcher la dérive architecturale du code
généré" — recommandé comme fonction de fitness à intégrer quel que soit le
cadre de spec-driven development choisi (aucun des trois cadres cités,
Spec-Kit inclus, ne force mécaniquement le respect de ses propres règles
d'architecture).

## Ce qui a été fait

1. `npm install --save-dev dependency-cruiser` (devDependency uniquement,
   aucun impact sur le bundle applicatif — vérifié : `npm run build` reste
   inchangé, `dependency-cruiser` n'apparaît dans aucun chemin d'import de
   `src/`/`gateway/`).
2. Config écrite directement (`.dependency-cruiser.cjs`, assistant interactif
   `depcruise --init` non utilisable en environnement non-interactif) avec 4
   règles :
   - `no-circular` (avertissement) — dépendances circulaires.
   - `lib-must-not-import-app` (erreur) — `src/lib/` ne doit jamais dépendre
     de `src/app/` (sépare la logique métier des routes/pages).
   - `gateway-must-not-import-app` (erreur) — `gateway/` (processus autonome
     de la mission gateway-multitenant-loadbalancing-01KZ91KN) ne doit
     jamais importer une route Next.js.
   - `no-orphans` (info) — modules jamais importés nulle part (candidats
     code mort).
3. `npx depcruise src gateway --config .dependency-cruiser.cjs` exécuté
   réellement contre le code du projet (59 modules, 99 dépendances
   analysées).

## Résultat réel (pas un exemple synthétique)

```
error lib-must-not-import-app: src/lib/dashboard-service.ts → src/app/candidatures/_lib/relance.ts
```

**1 violation trouvée**, jamais détectée jusqu'ici dans ce projet :
`src/lib/dashboard-service.ts` (couche métier pure) importe
`estARelancer` depuis `src/app/candidatures/_lib/relance.ts` — un utilitaire
placé sous `src/app/` par la mission `relances-candidatures-01KYHV1Q`
plutôt que sous `src/lib/`. La dépendance remonte donc de la couche "logique
métier" vers la couche "routes/pages", l'inverse de la direction attendue
(`src/app/` doit dépendre de `src/lib/`, jamais l'inverse).

**0 code mort détecté** (règle `no-orphans`), **0 dépendance circulaire**.

## Aparté (non lié à dependency-cruiser lui-même)

`npm audit` post-installation signale 3 vulnérabilités "high" — toutes
préexistantes dans les dépendances transitives de `next` (`postcss`,
`sharp`), pas introduites par `dependency-cruiser` (confirmé : la
dépendance elle-même n'a aucune dépendance de runtime propre listée par
`npm view`). Non corrigé ici (nécessiterait une montée de version majeure de
Next.js, hors périmètre de cette évaluation) — signalé pour visibilité.

## Verdict (grille à 5 critères du document source)

| Critère | Évaluation |
|---|---|
| Interface agent native | CLI scriptable, sortie JSON structurée — bien adapté à un pilotage par agent, pas de MCP dédié mais inutile ici (analyse statique locale) |
| Gouvernance des permissions | N/A — outil d'analyse en lecture seule, aucune action destructive possible |
| Maturité et adoption | Élevée — projet ancien (2016), largement utilisé en CI dans l'écosystème JS/TS |
| Licence et gouvernance | MIT, dépôt GitHub actif, gouvernance non captive |
| Composabilité | Bonne — sortie JSON/err-long intégrable à n'importe quel pipeline CI, zéro dépendance sur un service externe |

**Verdict agent** : outil directement utile pour ce projet, trouve un vrai
défaut d'architecture dès la première exécution. Recommandation : corriger
la violation trouvée (déplacer `relance.ts` sous `src/lib/`, ou déplacer
`estARelancer` — décision de conception à trancher séparément, pas faite
dans le cadre de cette évaluation) et intégrer `depcruise` comme gate CI
optionnelle si ce projet grandit encore.
