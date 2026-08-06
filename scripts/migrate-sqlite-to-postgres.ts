/**
 * One-off data migration: SQLite (data/jobtrack.db, pre-multitenant JobTrack)
 * -> PostgreSQL (current Prisma schema, multi-tenant).
 *
 * Context (see kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN):
 * - spec.md, Edge Cases: "Que se passe-t-il pendant la fenêtre de migration
 *   SQLite -> Postgres ? Toutes les candidatures, entretiens et historiques
 *   existants sont rattachés à un compte de migration créé pour l'occasion."
 * - spec.md, Assumptions: the migration account is created automatically so
 *   no pre-mission data becomes orphaned once `Candidature.utilisateurId`
 *   becomes NOT NULL.
 * - quickstart.md, Scénario 7 (SC-004): running this script against a copy
 *   of the old `data/jobtrack.db` must reproduce every candidature,
 *   entretien and historique entry identically under the migration account,
 *   with no loss and no duplication.
 *
 * The migration account created here uses the identifiant
 * "migration@jobtrack.local" with a random, never-communicated password —
 * it exists purely to hold pre-migration data, not for anyone to log in
 * with.
 *
 * Usage:
 *   DATABASE_URL="postgresql://...target..." \
 *   SQLITE_SOURCE_PATH="/path/to/jobtrack.db" \
 *   npx tsx scripts/migrate-sqlite-to-postgres.ts
 *
 * SQLITE_SOURCE_PATH defaults to "data/jobtrack.db" (relative to the
 * current working directory) if not set.
 *
 * Idempotency: the script refuses to run if the target Postgres database
 * already has any Candidature row — re-running it against a database it
 * already populated is a no-op guarded by a clear error, not a silent
 * duplicate-avoider, so accidental re-execution never creates duplicates.
 *
 * This script only ever reads the source SQLite file (opened read-only) —
 * it never deletes or modifies data/jobtrack.db, so the original remains
 * available if a rollback is ever needed.
 */

import { randomBytes, scryptSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { PrismaClient } from "@prisma/client";

const MIGRATION_ACCOUNT_IDENTIFIANT = "migration@jobtrack.local";

type SqliteCandidature = {
  id: number;
  entreprise: string;
  poste: string;
  dateCandidature: string | null;
  lienOffre: string | null;
  salaireVise: string | null;
  notes: string | null;
  statutActif: string;
  archivee: number;
  creeLe: string;
};

type SqliteEntretien = {
  id: number;
  candidatureId: number;
  dateHeure: string;
  mode: string;
  lien: string | null;
  adresse: string | null;
  creeLe: string;
};

type SqliteStatutHistorique = {
  id: number;
  candidatureId: number;
  statut: string;
  changeLe: string;
};

function hashRandomPassword(): { hash: string; sel: string } {
  const sel = randomBytes(16).toString("hex");
  const randomPassword = randomBytes(32).toString("hex");
  const hash = scryptSync(randomPassword, sel, 64).toString("hex");
  return { hash, sel };
}

function readSqliteSource(sourcePath: string) {
  const db = new DatabaseSync(sourcePath, { readOnly: true });
  try {
    const candidatures = db
      .prepare("SELECT * FROM Candidature ORDER BY id ASC")
      .all() as unknown as SqliteCandidature[];
    const entretiens = db
      .prepare("SELECT * FROM Entretien ORDER BY id ASC")
      .all() as unknown as SqliteEntretien[];
    const historique = db
      .prepare("SELECT * FROM StatutHistorique ORDER BY id ASC")
      .all() as unknown as SqliteStatutHistorique[];
    return { candidatures, entretiens, historique };
  } finally {
    db.close();
  }
}

async function main() {
  const sourcePath = process.env.SQLITE_SOURCE_PATH ?? "data/jobtrack.db";

  const prisma = new PrismaClient();

  try {
    const existingCandidatureCount = await prisma.candidature.count();
    if (existingCandidatureCount > 0) {
      throw new Error(
        `Refus de migrer : la base Postgres cible contient déjà ${existingCandidatureCount} ` +
          "candidature(s). Ce script ne s'exécute que contre une base cible vide, pour " +
          "éviter tout doublon en cas de ré-exécution accidentelle. Si une migration a déjà " +
          "eu lieu, aucune action n'est nécessaire.",
      );
    }

    const existingMigrationAccount = await prisma.utilisateur.findUnique({
      where: { identifiant: MIGRATION_ACCOUNT_IDENTIFIANT },
    });
    if (existingMigrationAccount) {
      throw new Error(
        `Refus de migrer : le compte de migration ("${MIGRATION_ACCOUNT_IDENTIFIANT}") existe ` +
          "déjà côté Postgres, mais aucune candidature n'y est rattachée. État incohérent — " +
          "vérifiez manuellement avant de relancer ce script.",
      );
    }

    const { candidatures, entretiens, historique } = readSqliteSource(sourcePath);

    console.log(
      `Source SQLite (${sourcePath}) : ${candidatures.length} candidature(s), ` +
        `${entretiens.length} entretien(s), ${historique.length} entrée(s) d'historique.`,
    );

    const { hash, sel } = hashRandomPassword();

    await prisma.$transaction(async (tx) => {
      const migrationAccount = await tx.utilisateur.create({
        data: {
          identifiant: MIGRATION_ACCOUNT_IDENTIFIANT,
          motDePasseHash: hash,
          motDePasseSel: sel,
        },
      });

      // Preserve original SQLite autoincrement ids so Entretien/StatutHistorique
      // foreign keys (candidatureId) keep pointing at the right row, and so
      // T005's row-for-row comparison can match old id -> new id trivially.
      for (const c of candidatures) {
        await tx.candidature.create({
          data: {
            id: c.id,
            entreprise: c.entreprise,
            poste: c.poste,
            dateCandidature: c.dateCandidature ? new Date(c.dateCandidature) : null,
            lienOffre: c.lienOffre,
            salaireVise: c.salaireVise,
            notes: c.notes,
            statutActif: c.statutActif as never,
            archivee: Boolean(c.archivee),
            creeLe: new Date(c.creeLe),
            utilisateurId: migrationAccount.id,
          },
        });
      }

      // Reset the Postgres sequence for Candidature.id past the highest
      // migrated id, so future inserts via the app don't collide with the
      // explicit ids just inserted above.
      const maxCandidatureId = candidatures.reduce((max, c) => Math.max(max, c.id), 0);
      if (maxCandidatureId > 0) {
        await tx.$executeRawUnsafe(
          `SELECT setval(pg_get_serial_sequence('"Candidature"', 'id'), $1, true)`,
          maxCandidatureId,
        );
      }

      for (const e of entretiens) {
        await tx.entretien.create({
          data: {
            id: e.id,
            candidatureId: e.candidatureId,
            dateHeure: new Date(e.dateHeure),
            mode: e.mode as never,
            lien: e.lien,
            adresse: e.adresse,
            creeLe: new Date(e.creeLe),
          },
        });
      }
      const maxEntretienId = entretiens.reduce((max, e) => Math.max(max, e.id), 0);
      if (maxEntretienId > 0) {
        await tx.$executeRawUnsafe(
          `SELECT setval(pg_get_serial_sequence('"Entretien"', 'id'), $1, true)`,
          maxEntretienId,
        );
      }

      for (const h of historique) {
        await tx.statutHistorique.create({
          data: {
            id: h.id,
            candidatureId: h.candidatureId,
            statut: h.statut as never,
            changeLe: new Date(h.changeLe),
          },
        });
      }
      const maxHistoriqueId = historique.reduce((max, h) => Math.max(max, h.id), 0);
      if (maxHistoriqueId > 0) {
        await tx.$executeRawUnsafe(
          `SELECT setval(pg_get_serial_sequence('"StatutHistorique"', 'id'), $1, true)`,
          maxHistoriqueId,
        );
      }
    });

    console.log(
      `Migration terminée : compte de migration "${MIGRATION_ACCOUNT_IDENTIFIANT}" créé, ` +
        `${candidatures.length} candidature(s), ${entretiens.length} entretien(s), ` +
        `${historique.length} entrée(s) d'historique copiées vers Postgres.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
