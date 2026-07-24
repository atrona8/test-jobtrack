import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  ValidationError as ValidationErrorType,
  changerStatut as ChangerStatutFn,
  creerCandidature as CreerCandidatureFn,
  obtenirCandidatureDetail as ObtenirCandidatureDetailFn,
} from "../../src/lib/candidature-service";

// Exercises the state-machine business rules in candidature-service.ts
// directly (no HTTP layer), against a throwaway SQLite database — never the
// development database at data/jobtrack.db.

const testDbPath = path.join(process.cwd(), "data", "test-candidature-service.db");
const testDbUrl = `file:${testDbPath}`;

let creerCandidature: typeof CreerCandidatureFn;
let changerStatut: typeof ChangerStatutFn;
let obtenirCandidatureDetail: typeof ObtenirCandidatureDetailFn;
let ValidationError: typeof ValidationErrorType;

beforeAll(async () => {
  mkdirSync(path.dirname(testDbPath), { recursive: true });
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
  }

  execSync("npx prisma db push --skip-generate", {
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDbUrl;

  ({ creerCandidature, changerStatut, obtenirCandidatureDetail, ValidationError } =
    await import("../../src/lib/candidature-service"));
});

afterAll(async () => {
  const { prisma } = await import("../../src/lib/db");
  await prisma.$disconnect();
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
  }
});

describe("creerCandidature", () => {
  it("defaults to CANDIDATURE_ENVOYEE with exactly one history entry", async () => {
    const candidature = await creerCandidature({
      entreprise: "Acme Corp",
      poste: "Développeur",
    });

    expect(candidature.statutActif).toBe("CANDIDATURE_ENVOYEE");

    const detail = await obtenirCandidatureDetail(candidature.id);
    expect(detail.historique).toHaveLength(1);
    expect(detail.historique[0].statut).toBe("CANDIDATURE_ENVOYEE");
  });

  it("rejects creation without entreprise or poste", async () => {
    await expect(
      creerCandidature({ entreprise: "", poste: "Développeur" })
    ).rejects.toThrow(ValidationError);

    await expect(
      creerCandidature({ entreprise: "Acme Corp", poste: "" })
    ).rejects.toThrow(ValidationError);
  });
});

describe("changerStatut", () => {
  it("allows a direct non-terminal -> terminal transition (FR-007)", async () => {
    const candidature = await creerCandidature({
      entreprise: "Beta Inc",
      poste: "Ingénieur",
    });

    const updated = await changerStatut(candidature.id, "REFUSE");
    expect(updated.statutActif).toBe("REFUSE");
  });

  it("keeps every prior history entry, in order, across sequential status changes (FR-009)", async () => {
    const candidature = await creerCandidature({
      entreprise: "Gamma SAS",
      poste: "Analyste",
    });

    await changerStatut(candidature.id, "REPONSE_RECUE");
    await changerStatut(candidature.id, "ENTRETIEN_PLANIFIE");

    const detail = await obtenirCandidatureDetail(candidature.id);
    expect(detail.historique).toHaveLength(3);
    expect(detail.historique.map((entree) => entree.statut)).toEqual([
      "CANDIDATURE_ENVOYEE",
      "REPONSE_RECUE",
      "ENTRETIEN_PLANIFIE",
    ]);
  });

  it("records two same-day status changes as two distinct history entries (no dedup)", async () => {
    const candidature = await creerCandidature({
      entreprise: "Delta Ltd",
      poste: "Chef de projet",
    });

    await changerStatut(candidature.id, "REPONSE_RECUE");
    await changerStatut(candidature.id, "ENTRETIEN_PLANIFIE");

    const detail = await obtenirCandidatureDetail(candidature.id);
    // Creation entry + two explicit changes = 3 rows, none merged/overwritten.
    expect(detail.historique).toHaveLength(3);
    const entriesForToday = detail.historique.filter((entree) => {
      const today = new Date().toISOString().slice(0, 10);
      return entree.changeLe.toISOString().slice(0, 10) === today;
    });
    expect(entriesForToday.length).toBeGreaterThanOrEqual(2);
  });

  it("throws a validation error for an invalid status value", async () => {
    const candidature = await creerCandidature({
      entreprise: "Epsilon",
      poste: "QA",
    });

    await expect(
      changerStatut(candidature.id, "STATUT_INEXISTANT")
    ).rejects.toThrow(ValidationError);
  });

  it("throws a not-found error for a non-existent candidature id", async () => {
    await expect(changerStatut(999_999, "REFUSE")).rejects.toThrow();
  });
});
