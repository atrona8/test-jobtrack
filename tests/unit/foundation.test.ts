import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";

// This test proves FR-003 at the foundation level: a Candidature created
// via Prisma Client with only `entreprise` and `poste` set (plus the now
// mandatory `utilisateurId`, gateway-multitenant-loadbalancing-01KZ91KN
// WP01/WP04) must default to `statutActif === "CANDIDATURE_ENVOYEE"`
// without the caller setting it.
//
// It runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` now targets `postgresql` only (WP01),
// so this suite talks to a real Postgres instance, following the pattern
// established by tests/unit/auth.test.ts.

const testDatabaseUrl =
  process.env.FOUNDATION_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_foundation";

let prisma: PrismaClient;

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;
});

afterAll(async () => {
  // StatutHistorique/Entretien don't cascade from Utilisateur (only
  // Candidature does) — clear them first to avoid a foreign key violation.
  await prisma?.statutHistorique.deleteMany();
  await prisma?.entretien.deleteMany();
  await prisma?.utilisateur.deleteMany();
  await prisma?.$disconnect();
});

describe("Candidature foundation", () => {
  it("defaults statutActif to CANDIDATURE_ENVOYEE on creation", async () => {
    ({ prisma } = await import("../../src/lib/db"));

    // Idempotent: a previous run that crashed before its own afterAll ran
    // can leave this fixed identifiant behind — clear it first.
    await prisma.statutHistorique.deleteMany();
    await prisma.entretien.deleteMany();
    await prisma.utilisateur.deleteMany();

    const utilisateur = await prisma.utilisateur.create({
      data: {
        identifiant: "foundation.test@jobtrack.local",
        motDePasseHash: "n/a",
        motDePasseSel: "n/a",
      },
    });

    const candidature = await prisma.candidature.create({
      data: {
        utilisateurId: utilisateur.id,
        entreprise: "Acme Corp",
        poste: "Développeur",
      },
    });

    expect(candidature.statutActif).toBe("CANDIDATURE_ENVOYEE");
  });
});
