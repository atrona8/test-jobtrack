/**
 * Config d'évaluation dependency-cruiser (tools-eval/dependency-cruiser/).
 * Règles minimales inspirées des séparations déjà établies dans ce projet
 * au fil des missions (ex: `src/lib/` ne doit jamais importer `src/app/`,
 * la passerelle `gateway/` reste un processus autonome qui ne doit jamais
 * importer de route Next.js sous `src/app/`).
 */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "warn",
      comment: "Dépendance circulaire — signal de couplage à revoir.",
      from: {},
      to: { circular: true },
    },
    {
      name: "lib-must-not-import-app",
      severity: "error",
      comment:
        "src/lib/ est la couche de logique métier pure ; elle ne doit jamais dépendre de src/app/ (routes/pages), sous peine d'inverser la direction de dépendance attendue.",
      from: { path: "^src/lib" },
      to: { path: "^src/app" },
    },
    {
      name: "gateway-must-not-import-app",
      severity: "error",
      comment:
        "gateway/ est un processus Node autonome, hors de l'application Next.js (voir plan.md de gateway-multitenant-loadbalancing-01KZ91KN) ; il ne doit jamais importer une route sous src/app/.",
      from: { path: "^gateway" },
      to: { path: "^src/app" },
    },
    {
      name: "no-orphans",
      severity: "info",
      comment: "Module jamais importé nulle part — candidat code mort.",
      from: { orphan: true, pathNot: "\\.(test|spec)\\.ts$" },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "require", "node", "default"] },
  },
};
