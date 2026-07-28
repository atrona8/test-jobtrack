import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  ValidationError as ValidationErrorType,
  archiverCandidature as ArchiverCandidatureFn,
  changerStatut as ChangerStatutFn,
  creerCandidature as CreerCandidatureFn,
  desarchiverCandidature as DesarchiverCandidatureFn,
  listerCandidatures as ListerCandidaturesFn,
  obtenirCandidatureDetail as ObtenirCandidatureDetailFn,
  serializeCandidature as SerializeCandidatureFn,
  serializeCandidatureDetail as SerializeCandidatureDetailFn,
} from "../../src/lib/candidature-service";

// Exercises the state-machine business rules in candidature-service.ts
// directly (no HTTP layer), against a throwaway SQLite database — never the
// development database at data/jobtrack.db.

const testDbPath = path.join(process.cwd(), "data", "test-candidature-service.db");
const testDbUrl = `file:${testDbPath}`;

let creerCandidature: typeof CreerCandidatureFn;
let changerStatut: typeof ChangerStatutFn;
let obtenirCandidatureDetail: typeof ObtenirCandidatureDetailFn;
let archiverCandidature: typeof ArchiverCandidatureFn;
let desarchiverCandidature: typeof DesarchiverCandidatureFn;
let listerCandidatures: typeof ListerCandidaturesFn;
let serializeCandidature: typeof SerializeCandidatureFn;
let serializeCandidatureDetail: typeof SerializeCandidatureDetailFn;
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

  ({
    creerCandidature,
    changerStatut,
    obtenirCandidatureDetail,
    archiverCandidature,
    desarchiverCandidature,
    listerCandidatures,
    serializeCandidature,
    serializeCandidatureDetail,
    ValidationError,
  } = await import("../../src/lib/candidature-service"));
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

describe("archiverCandidature / desarchiverCandidature", () => {
  it.each(["CANDIDATURE_ENVOYEE", "ENTRETIEN_PLANIFIE", "REFUSE"] as const)(
    "archives a candidature at status %s without changing statutActif",
    async (statut) => {
      const candidature = await creerCandidature({
        entreprise: "Zeta Corp",
        poste: "Développeur",
      });
      if (statut !== "CANDIDATURE_ENVOYEE") {
        await changerStatut(candidature.id, statut);
      }

      const archived = await archiverCandidature(candidature.id);
      expect(archived.archivee).toBe(true);
      expect(archived.statutActif).toBe(statut);
    }
  );

  it("does not add a StatutHistorique entry when archiving or unarchiving", async () => {
    const candidature = await creerCandidature({
      entreprise: "Eta Ltd",
      poste: "Chef de projet",
    });
    const before = await obtenirCandidatureDetail(candidature.id);

    await archiverCandidature(candidature.id);
    await desarchiverCandidature(candidature.id);

    const after = await obtenirCandidatureDetail(candidature.id);
    expect(after.historique).toHaveLength(before.historique.length);
    expect(after.historique).toEqual(before.historique);
  });

  it("desarchiverCandidature reverses archiverCandidature without touching statutActif", async () => {
    const candidature = await creerCandidature({
      entreprise: "Theta SAS",
      poste: "QA",
    });
    await changerStatut(candidature.id, "OFFRE_RECUE");

    await archiverCandidature(candidature.id);
    const restored = await desarchiverCandidature(candidature.id);

    expect(restored.archivee).toBe(false);
    expect(restored.statutActif).toBe("OFFRE_RECUE");
  });

  it("is idempotent: archiving an already-archived candidature succeeds", async () => {
    const candidature = await creerCandidature({
      entreprise: "Iota Inc",
      poste: "Designer",
    });

    await archiverCandidature(candidature.id);
    const archivedAgain = await archiverCandidature(candidature.id);
    expect(archivedAgain.archivee).toBe(true);
  });

  it("is idempotent: unarchiving a non-archived candidature succeeds", async () => {
    const candidature = await creerCandidature({
      entreprise: "Kappa Group",
      poste: "Product Owner",
    });

    const unarchived = await desarchiverCandidature(candidature.id);
    expect(unarchived.archivee).toBe(false);
  });

  it("throws a not-found error when archiving a non-existent candidature id", async () => {
    await expect(archiverCandidature(999_999)).rejects.toThrow("introuvable");
  });

  it("throws a not-found error when unarchiving a non-existent candidature id", async () => {
    await expect(desarchiverCandidature(999_999)).rejects.toThrow("introuvable");
  });
});

describe("listerCandidatures", () => {
  it("with no options returns both archived and active candidatures (unchanged default behavior)", async () => {
    const active = await creerCandidature({
      entreprise: "Lambda Co",
      poste: "Backend",
    });
    const archived = await creerCandidature({
      entreprise: "Mu Systems",
      poste: "Frontend",
    });
    await archiverCandidature(archived.id);

    const all = await listerCandidatures();
    const ids = all.map((c) => c.id);
    expect(ids).toContain(active.id);
    expect(ids).toContain(archived.id);
  });

  it("with { archivee: true } returns only archived candidatures", async () => {
    const candidature = await creerCandidature({
      entreprise: "Nu Labs",
      poste: "Data",
    });
    await archiverCandidature(candidature.id);

    const results = await listerCandidatures({ archivee: true });
    expect(results.every((c) => c.archivee === true)).toBe(true);
    expect(results.map((c) => c.id)).toContain(candidature.id);
  });

  it("with { archivee: false } returns only active candidatures", async () => {
    const candidature = await creerCandidature({
      entreprise: "Xi Ventures",
      poste: "Sales",
    });

    const results = await listerCandidatures({ archivee: false });
    expect(results.every((c) => c.archivee === false)).toBe(true);
    expect(results.map((c) => c.id)).toContain(candidature.id);
  });
});

describe("serializeCandidature / serializeCandidatureDetail", () => {
  it("includes archivee: false in the serialized output for a non-archived candidature", async () => {
    const candidature = await creerCandidature({
      entreprise: "Omicron LLC",
      poste: "SRE",
    });

    const detail = await obtenirCandidatureDetail(candidature.id);

    expect(serializeCandidature(detail).archivee).toBe(false);
    expect(serializeCandidatureDetail(detail).archivee).toBe(false);
  });

  it("includes archivee: true in the serialized output after archiving", async () => {
    const candidature = await creerCandidature({
      entreprise: "Pi Systems",
      poste: "SRE",
    });
    await archiverCandidature(candidature.id);

    const detail = await obtenirCandidatureDetail(candidature.id);

    expect(serializeCandidature(detail).archivee).toBe(true);
    expect(serializeCandidatureDetail(detail).archivee).toBe(true);
  });
});
