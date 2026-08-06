import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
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
// directly (no HTTP layer), against a dedicated Postgres database — never
// the development database. Unlike this file's original SQLite-based setup,
// `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01), so this suite talks to
// a real Postgres instance, following the pattern established by
// tests/unit/auth.test.ts.
//
// Every function under test now requires `utilisateurId` as its first
// parameter (WP04, T015) — this file is not about multi-tenant isolation
// itself (see tests/unit/isolation-multitenant.test.ts for that), so a
// single fixed test utilisateur is created once and reused throughout,
// keeping every existing assertion's original intent unchanged.
const testDatabaseUrl =
  process.env.CANDIDATURE_SERVICE_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_candidature_service";

let prisma: PrismaClient;
let creerCandidature: typeof CreerCandidatureFn;
let changerStatut: typeof ChangerStatutFn;
let obtenirCandidatureDetail: typeof ObtenirCandidatureDetailFn;
let archiverCandidature: typeof ArchiverCandidatureFn;
let desarchiverCandidature: typeof DesarchiverCandidatureFn;
let listerCandidatures: typeof ListerCandidaturesFn;
let serializeCandidature: typeof SerializeCandidatureFn;
let serializeCandidatureDetail: typeof SerializeCandidatureDetailFn;
let ValidationError: typeof ValidationErrorType;

let utilisateurId: string;

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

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
  ({ prisma } = await import("../../src/lib/db"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // can leave this fixed identifiant behind — clear it first so beforeAll
  // never fails on a stale unique constraint.
  await prisma.statutHistorique.deleteMany();
  await prisma.entretien.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "candidature-service.test@jobtrack.local",
      motDePasseHash: "n/a",
      motDePasseSel: "n/a",
    },
  });
  utilisateurId = utilisateur.id;
});

afterAll(async () => {
  // StatutHistorique/Entretien don't cascade from Utilisateur (only
  // Candidature does) — clear them first to avoid a foreign key violation.
  await prisma.statutHistorique.deleteMany();
  await prisma.entretien.deleteMany();
  await prisma.utilisateur.deleteMany();
  await prisma.$disconnect();
});

describe("creerCandidature", () => {
  it("defaults to CANDIDATURE_ENVOYEE with exactly one history entry", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Acme Corp",
      poste: "Développeur",
    });

    expect(candidature.statutActif).toBe("CANDIDATURE_ENVOYEE");

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(detail.historique).toHaveLength(1);
    expect(detail.historique[0].statut).toBe("CANDIDATURE_ENVOYEE");
  });

  it("rejects creation without entreprise or poste", async () => {
    await expect(
      creerCandidature(utilisateurId, { entreprise: "", poste: "Développeur" })
    ).rejects.toThrow(ValidationError);

    await expect(
      creerCandidature(utilisateurId, { entreprise: "Acme Corp", poste: "" })
    ).rejects.toThrow(ValidationError);
  });
});

describe("changerStatut", () => {
  it("allows a direct non-terminal -> terminal transition (FR-007)", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Beta Inc",
      poste: "Ingénieur",
    });

    const updated = await changerStatut(utilisateurId, candidature.id, "REFUSE");
    expect(updated.statutActif).toBe("REFUSE");
  });

  it("keeps every prior history entry, in order, across sequential status changes (FR-009)", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Gamma SAS",
      poste: "Analyste",
    });

    await changerStatut(utilisateurId, candidature.id, "REPONSE_RECUE");
    await changerStatut(utilisateurId, candidature.id, "ENTRETIEN_PLANIFIE");

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(detail.historique).toHaveLength(3);
    expect(detail.historique.map((entree) => entree.statut)).toEqual([
      "CANDIDATURE_ENVOYEE",
      "REPONSE_RECUE",
      "ENTRETIEN_PLANIFIE",
    ]);
  });

  it("records two same-day status changes as two distinct history entries (no dedup)", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Delta Ltd",
      poste: "Chef de projet",
    });

    await changerStatut(utilisateurId, candidature.id, "REPONSE_RECUE");
    await changerStatut(utilisateurId, candidature.id, "ENTRETIEN_PLANIFIE");

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    // Creation entry + two explicit changes = 3 rows, none merged/overwritten.
    expect(detail.historique).toHaveLength(3);
    const entriesForToday = detail.historique.filter((entree) => {
      const today = new Date().toISOString().slice(0, 10);
      return entree.changeLe.toISOString().slice(0, 10) === today;
    });
    expect(entriesForToday.length).toBeGreaterThanOrEqual(2);
  });

  it("throws a validation error for an invalid status value", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Epsilon",
      poste: "QA",
    });

    await expect(
      changerStatut(utilisateurId, candidature.id, "STATUT_INEXISTANT")
    ).rejects.toThrow(ValidationError);
  });

  it("throws a not-found error for a non-existent candidature id", async () => {
    await expect(changerStatut(utilisateurId, 999_999, "REFUSE")).rejects.toThrow();
  });
});

describe("archiverCandidature / desarchiverCandidature", () => {
  it.each(["CANDIDATURE_ENVOYEE", "ENTRETIEN_PLANIFIE", "REFUSE"] as const)(
    "archives a candidature at status %s without changing statutActif",
    async (statut) => {
      const candidature = await creerCandidature(utilisateurId, {
        entreprise: "Zeta Corp",
        poste: "Développeur",
      });
      if (statut !== "CANDIDATURE_ENVOYEE") {
        await changerStatut(utilisateurId, candidature.id, statut);
      }

      const archived = await archiverCandidature(utilisateurId, candidature.id);
      expect(archived.archivee).toBe(true);
      expect(archived.statutActif).toBe(statut);
    }
  );

  it("does not add a StatutHistorique entry when archiving or unarchiving", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Eta Ltd",
      poste: "Chef de projet",
    });
    const before = await obtenirCandidatureDetail(utilisateurId, candidature.id);

    await archiverCandidature(utilisateurId, candidature.id);
    await desarchiverCandidature(utilisateurId, candidature.id);

    const after = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(after.historique).toHaveLength(before.historique.length);
    expect(after.historique).toEqual(before.historique);
  });

  it("desarchiverCandidature reverses archiverCandidature without touching statutActif", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Theta SAS",
      poste: "QA",
    });
    await changerStatut(utilisateurId, candidature.id, "OFFRE_RECUE");

    await archiverCandidature(utilisateurId, candidature.id);
    const restored = await desarchiverCandidature(utilisateurId, candidature.id);

    expect(restored.archivee).toBe(false);
    expect(restored.statutActif).toBe("OFFRE_RECUE");
  });

  it("is idempotent: archiving an already-archived candidature succeeds", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Iota Inc",
      poste: "Designer",
    });

    await archiverCandidature(utilisateurId, candidature.id);
    const archivedAgain = await archiverCandidature(utilisateurId, candidature.id);
    expect(archivedAgain.archivee).toBe(true);
  });

  it("is idempotent: unarchiving a non-archived candidature succeeds", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Kappa Group",
      poste: "Product Owner",
    });

    const unarchived = await desarchiverCandidature(utilisateurId, candidature.id);
    expect(unarchived.archivee).toBe(false);
  });

  it("throws a not-found error when archiving a non-existent candidature id", async () => {
    await expect(archiverCandidature(utilisateurId, 999_999)).rejects.toThrow("introuvable");
  });

  it("throws a not-found error when unarchiving a non-existent candidature id", async () => {
    await expect(desarchiverCandidature(utilisateurId, 999_999)).rejects.toThrow(
      "introuvable"
    );
  });
});

describe("listerCandidatures", () => {
  it("with no options returns both archived and active candidatures (unchanged default behavior)", async () => {
    const active = await creerCandidature(utilisateurId, {
      entreprise: "Lambda Co",
      poste: "Backend",
    });
    const archived = await creerCandidature(utilisateurId, {
      entreprise: "Mu Systems",
      poste: "Frontend",
    });
    await archiverCandidature(utilisateurId, archived.id);

    const all = await listerCandidatures(utilisateurId);
    const ids = all.map((c) => c.id);
    expect(ids).toContain(active.id);
    expect(ids).toContain(archived.id);
  });

  it("with { archivee: true } returns only archived candidatures", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Nu Labs",
      poste: "Data",
    });
    await archiverCandidature(utilisateurId, candidature.id);

    const results = await listerCandidatures(utilisateurId, { archivee: true });
    expect(results.every((c) => c.archivee === true)).toBe(true);
    expect(results.map((c) => c.id)).toContain(candidature.id);
  });

  it("with { archivee: false } returns only active candidatures", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Xi Ventures",
      poste: "Sales",
    });

    const results = await listerCandidatures(utilisateurId, { archivee: false });
    expect(results.every((c) => c.archivee === false)).toBe(true);
    expect(results.map((c) => c.id)).toContain(candidature.id);
  });
});

describe("serializeCandidature / serializeCandidatureDetail", () => {
  it("includes archivee: false in the serialized output for a non-archived candidature", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Omicron LLC",
      poste: "SRE",
    });

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);

    expect(serializeCandidature(detail).archivee).toBe(false);
    expect(serializeCandidatureDetail(detail).archivee).toBe(false);
  });

  it("includes archivee: true in the serialized output after archiving", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Pi Systems",
      poste: "SRE",
    });
    await archiverCandidature(utilisateurId, candidature.id);

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);

    expect(serializeCandidature(detail).archivee).toBe(true);
    expect(serializeCandidatureDetail(detail).archivee).toBe(true);
  });
});
