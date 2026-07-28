-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Candidature" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "entreprise" TEXT NOT NULL,
    "poste" TEXT NOT NULL,
    "dateCandidature" DATETIME,
    "lienOffre" TEXT,
    "salaireVise" TEXT,
    "notes" TEXT,
    "statutActif" TEXT NOT NULL DEFAULT 'CANDIDATURE_ENVOYEE',
    "archivee" BOOLEAN NOT NULL DEFAULT false,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Candidature" ("creeLe", "dateCandidature", "entreprise", "id", "lienOffre", "notes", "poste", "salaireVise", "statutActif") SELECT "creeLe", "dateCandidature", "entreprise", "id", "lienOffre", "notes", "poste", "salaireVise", "statutActif" FROM "Candidature";
DROP TABLE "Candidature";
ALTER TABLE "new_Candidature" RENAME TO "Candidature";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
