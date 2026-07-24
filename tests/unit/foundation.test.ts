import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";

// This test proves FR-003 at the foundation level: a Candidature created
// via Prisma Client with only `entreprise` and `poste` set must default to
// `statutActif === "CANDIDATURE_ENVOYEE"` without the caller setting it.
//
// It runs against a throwaway SQLite file (not `data/jobtrack.db`) so it
// never touches the development database.

const testDbPath = path.join(process.cwd(), "data", "test-foundation.db");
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

describe("Candidature foundation", () => {
  it("defaults statutActif to CANDIDATURE_ENVOYEE on creation", async () => {
    ({ prisma } = await import("../../src/lib/db"));

    const candidature = await prisma.candidature.create({
      data: {
        entreprise: "Acme Corp",
        poste: "Développeur",
      },
    });

    expect(candidature.statutActif).toBe("CANDIDATURE_ENVOYEE");
  });
});
