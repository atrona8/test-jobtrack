import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  ValidationError as ValidationErrorType,
  creerEntretien as CreerEntretienFn,
  listerEntretiensAVenir as ListerEntretiensAVenirFn,
  listerEntretiensPourCandidature as ListerEntretiensPourCandidatureFn,
  modifierEntretien as ModifierEntretienFn,
  supprimerEntretien as SupprimerEntretienFn,
} from "../../src/lib/entretien-service";
import type { creerCandidature as CreerCandidatureFn } from "../../src/lib/candidature-service";

// Exercises the business rules in entretien-service.ts directly (no HTTP
// layer), against a throwaway SQLite database — never the development
// database at data/jobtrack.db. Same convention as
// tests/unit/candidature-service.test.ts.

const testDbPath = path.join(process.cwd(), "data", "test-entretien-service.db");
const testDbUrl = `file:${testDbPath}`;

let creerEntretien: typeof CreerEntretienFn;
let listerEntretiensAVenir: typeof ListerEntretiensAVenirFn;
let listerEntretiensPourCandidature: typeof ListerEntretiensPourCandidatureFn;
let modifierEntretien: typeof ModifierEntretienFn;
let supprimerEntretien: typeof SupprimerEntretienFn;
let ValidationError: typeof ValidationErrorType;
let creerCandidature: typeof CreerCandidatureFn;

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

  ({
    creerEntretien,
    listerEntretiensAVenir,
    listerEntretiensPourCandidature,
    modifierEntretien,
    supprimerEntretien,
    ValidationError,
  } = await import("../../src/lib/entretien-service"));
  ({ creerCandidature } = await import("../../src/lib/candidature-service"));
});

afterAll(async () => {
  const { prisma } = await import("../../src/lib/db");
  await prisma.$disconnect();
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
  }
});

async function creerCandidatureDeTest(entreprise: string) {
  return creerCandidature({ entreprise, poste: "Développeur" });
}

describe("creerEntretien", () => {
  it("creates a VISIO entretien with a lien and transitions the candidature to ENTRETIEN_PLANIFIE (FR-001, FR-004)", async () => {
    const candidature = await creerCandidatureDeTest("Acme Corp");

    const entretien = await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/abc",
    });

    expect(entretien.mode).toBe("VISIO");
    expect(entretien.lien).toBe("https://meet.example.com/abc");
    expect(entretien.adresse).toBeNull();

    const { obtenirCandidatureDetail } = await import("../../src/lib/candidature-service");
    const detail = await obtenirCandidatureDetail(candidature.id);
    expect(detail.statutActif).toBe("ENTRETIEN_PLANIFIE");
  });

  it("rejects a VISIO entretien without a lien (FR-002)", async () => {
    const candidature = await creerCandidatureDeTest("NoLienCo");

    await expect(
      creerEntretien({
        candidatureId: candidature.id,
        dateHeure: new Date("2099-01-01T10:00:00.000Z"),
        mode: "VISIO",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("rejects a PRESENTIEL entretien without an adresse (FR-002)", async () => {
    const candidature = await creerCandidatureDeTest("NoAdresseCo");

    await expect(
      creerEntretien({
        candidatureId: candidature.id,
        dateHeure: new Date("2099-01-01T10:00:00.000Z"),
        mode: "PRESENTIEL",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("still transitions to ENTRETIEN_PLANIFIE when the candidature is already at a terminal status (spec.md Assumptions)", async () => {
    const candidature = await creerCandidatureDeTest("TerminalCo");
    const { changerStatut, obtenirCandidatureDetail } = await import(
      "../../src/lib/candidature-service"
    );
    await changerStatut(candidature.id, "REFUSE");

    await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "PRESENTIEL",
      adresse: "1 rue de Test",
    });

    const detail = await obtenirCandidatureDetail(candidature.id);
    expect(detail.statutActif).toBe("ENTRETIEN_PLANIFIE");
  });
});

describe("listerEntretiensAVenir", () => {
  it("excludes past entretiens and includes future ones, sorted ascending across candidatures (FR-005, FR-006, FR-008)", async () => {
    const candidatureA = await creerCandidatureDeTest("UpcomingCoA");
    const candidatureB = await creerCandidatureDeTest("UpcomingCoB");

    // Past — must not appear.
    await creerEntretien({
      candidatureId: candidatureA.id,
      dateHeure: new Date("2000-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://past.example.com",
    });

    // Two future entretiens, deliberately created out of chronological
    // order to prove the sort is applied, not insertion order.
    const later = new Date("2099-06-01T10:00:00.000Z");
    const sooner = new Date("2099-02-01T10:00:00.000Z");

    await creerEntretien({
      candidatureId: candidatureA.id,
      dateHeure: later,
      mode: "VISIO",
      lien: "https://later.example.com",
    });
    await creerEntretien({
      candidatureId: candidatureB.id,
      dateHeure: sooner,
      mode: "PRESENTIEL",
      adresse: "2 rue Sooner",
    });

    const upcoming = await listerEntretiensAVenir();
    const dates = upcoming.map((e) => e.dateHeure.toISOString());

    expect(dates).not.toContain(new Date("2000-01-01T10:00:00.000Z").toISOString());
    expect(dates.indexOf(sooner.toISOString())).toBeLessThan(
      dates.indexOf(later.toISOString())
    );
  });
});

describe("listerEntretiensPourCandidature", () => {
  it("includes both past and future entretiens for the same candidature (FR-007)", async () => {
    const candidature = await creerCandidatureDeTest("HistoryCo");

    await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2000-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://past.example.com",
    });
    await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "PRESENTIEL",
      adresse: "3 rue Future",
    });

    const tous = await listerEntretiensPourCandidature(candidature.id);
    expect(tous).toHaveLength(2);
  });
});

describe("supprimerEntretien", () => {
  it("removes the row and leaves the candidature's statutActif unchanged", async () => {
    const candidature = await creerCandidatureDeTest("DeleteCo");
    const { changerStatut, obtenirCandidatureDetail } = await import(
      "../../src/lib/candidature-service"
    );
    await changerStatut(candidature.id, "REPONSE_RECUE");

    const entretien = await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/delete",
    });

    // creerEntretien already moved status to ENTRETIEN_PLANIFIE; move it
    // somewhere else manually to prove deletion doesn't revert or touch it.
    await changerStatut(candidature.id, "OFFRE_RECUE");

    await supprimerEntretien(entretien.id);

    const restants = await listerEntretiensPourCandidature(candidature.id);
    expect(restants).toHaveLength(0);

    const detail = await obtenirCandidatureDetail(candidature.id);
    expect(detail.statutActif).toBe("OFFRE_RECUE");
  });
});

describe("modifierEntretien", () => {
  it("switching VISIO -> PRESENTIEL sets adresse and explicitly clears the stale lien to null (regression guard, analysis-report.md I1)", async () => {
    const candidature = await creerCandidatureDeTest("SwitchModeCo");

    const entretien = await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/stale",
    });

    const modifie = await modifierEntretien(entretien.id, {
      mode: "PRESENTIEL",
      adresse: "4 rue Nouvelle",
    });

    expect(modifie.mode).toBe("PRESENTIEL");
    expect(modifie.adresse).toBe("4 rue Nouvelle");
    expect(modifie.lien).toBeNull();

    const { prisma } = await import("../../src/lib/db");
    const relu = await prisma.entretien.findUniqueOrThrow({ where: { id: entretien.id } });
    expect(relu.lien).toBeNull();
    expect(relu.adresse).toBe("4 rue Nouvelle");
  });

  it("rejects a modification that would violate the XOR rule on the merged state (FR-002)", async () => {
    const candidature = await creerCandidatureDeTest("BadModifCo");

    const entretien = await creerEntretien({
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/keep",
    });

    // Switching to PRESENTIEL without providing an adresse must fail even
    // though no field individually looks wrong in isolation.
    await expect(
      modifierEntretien(entretien.id, { mode: "PRESENTIEL" })
    ).rejects.toThrow(ValidationError);
  });
});
