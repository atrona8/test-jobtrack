-- CreateTable
CREATE TABLE "Candidature" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "entreprise" TEXT NOT NULL,
    "poste" TEXT NOT NULL,
    "dateCandidature" DATETIME,
    "lienOffre" TEXT,
    "salaireVise" TEXT,
    "notes" TEXT,
    "statutActif" TEXT NOT NULL DEFAULT 'CANDIDATURE_ENVOYEE',
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "StatutHistorique" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "candidatureId" INTEGER NOT NULL,
    "statut" TEXT NOT NULL,
    "changeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StatutHistorique_candidatureId_fkey" FOREIGN KEY ("candidatureId") REFERENCES "Candidature" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
