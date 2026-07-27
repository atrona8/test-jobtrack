import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";

// This test proves the WP01 foundation for the "Entretiens à venir" mission:
// an Entretien created via Prisma Client, linked to an existing Candidature,
// must be retrievable via `candidature.entretiens` (FR-003).
//
// It runs against a throwaway SQLite file (not `data/jobtrack.db`) so it
// never touches the development database, following the same pattern as
// `tests/unit/foundation.test.ts` from the candidatures-01KY7EF3 mission.

const testDbPath = path.join(process.cwd(), "data", "test-entretien-foundation.db");
const testDbUrl = `file:${testDbPath}`;

let prisma: PrismaClient;

beforeAll(() => {
  mkdirSync(path.dirname(testDbPath), { recursive: true });
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
  }

  // Materialize the schema into the throwaway database before any client
  // connects to it.
  execSync("npx prisma db push --skip-generate", {
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: "inherit",
  });

  // Set the env var before importing the shared client singleton so the
  // PrismaClient constructed inside src/lib/db.ts points at the throwaway
  // database instead of the development one.
  process.env.DATABASE_URL = testDbUrl;
});

afterAll(async () => {
  await prisma?.$disconnect();
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
  }
});

describe("Entretien foundation", () => {
  it("creates an Entretien linked to a Candidature and retrieves it via candidature.entretiens", async () => {
    ({ prisma } = await import("../../src/lib/db"));

    const candidature = await prisma.candidature.create({
      data: {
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
