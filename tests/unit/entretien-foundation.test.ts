import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";

// This test proves the WP01 foundation for the "Entretiens à venir" mission:
// an Entretien created via Prisma Client, linked to an existing Candidature,
// must be retrievable via `candidature.entretiens` (FR-003).
//
// It runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01), so this suite talks to
// a real Postgres instance, following the pattern established by
// tests/unit/auth.test.ts. The Candidature it creates now also requires the
// mandatory `utilisateurId` field (WP01/WP04).

const testDatabaseUrl =
  process.env.ENTRETIEN_FOUNDATION_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_entretien_foundation";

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
  await prisma?.entretien.deleteMany();
  await prisma?.statutHistorique.deleteMany();
  await prisma?.utilisateur.deleteMany();
  await prisma?.$disconnect();
});

describe("Entretien foundation", () => {
  it("creates an Entretien linked to a Candidature and retrieves it via candidature.entretiens", async () => {
    ({ prisma } = await import("../../src/lib/db"));

    // Idempotent: a previous run that crashed before its own afterAll ran
    // can leave this fixed identifiant behind — clear it first.
    await prisma.entretien.deleteMany();
    await prisma.statutHistorique.deleteMany();
    await prisma.utilisateur.deleteMany();

    const utilisateur = await prisma.utilisateur.create({
      data: {
        identifiant: "entretien-foundation.test@jobtrack.local",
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

    const dateHeure = new Date("2026-08-15T10:00:00.000Z");

    await prisma.entretien.create({
      data: {
        candidatureId: candidature.id,
        dateHeure,
        mode: "VISIO",
        lien: "https://meet.example.com/abc-123",
      },
    });

    const candidatureAvecEntretiens = await prisma.candidature.findUniqueOrThrow({
      where: { id: candidature.id },
      include: { entretiens: true },
    });

    expect(candidatureAvecEntretiens.entretiens).toHaveLength(1);
    const [entretien] = candidatureAvecEntretiens.entretiens;
    expect(entretien.mode).toBe("VISIO");
    expect(entretien.dateHeure.toISOString()).toBe(dateHeure.toISOString());
    expect(entretien.lien).toBe("https://meet.example.com/abc-123");
    expect(entretien.adresse).toBeNull();
  });
});
