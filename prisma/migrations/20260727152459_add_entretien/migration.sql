-- CreateTable
CREATE TABLE "Entretien" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "candidatureId" INTEGER NOT NULL,
    "dateHeure" DATETIME NOT NULL,
    "mode" TEXT NOT NULL,
    "lien" TEXT,
    "adresse" TEXT,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Entretien_candidatureId_fkey" FOREIGN KEY ("candidatureId") REFERENCES "Candidature" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
