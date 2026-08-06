import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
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
// layer), against a dedicated Postgres database — never the development
// database. Unlike this file's original SQLite-based setup,
// `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01), so this suite talks to
// a real Postgres instance, following the pattern established by
// tests/unit/auth.test.ts.
//
// entretien-service.ts's functions now require `utilisateurId` as their
// first parameter — added as part of WP04 alongside candidature-service.ts
// and dashboard-service.ts, even though entretien-service.ts is not in
// WP04's owned_files list, because the entretiens API routes WP04 does own
// call straight into this file, and FR-003/FR-004 of that mission require
// entretiens to be isolated by compte too (see WP04's Activity Log for the
// full rationale). This file is not about multi-tenant isolation itself
// (see tests/unit/isolation-multitenant.test.ts for that), so a single
// fixed test utilisateur is created once and reused throughout.
const testDatabaseUrl =
  process.env.ENTRETIEN_SERVICE_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_entretien_service";

let prisma: PrismaClient;
let creerEntretien: typeof CreerEntretienFn;
let listerEntretiensAVenir: typeof ListerEntretiensAVenirFn;
let listerEntretiensPourCandidature: typeof ListerEntretiensPourCandidatureFn;
let modifierEntretien: typeof ModifierEntretienFn;
let supprimerEntretien: typeof SupprimerEntretienFn;
let ValidationError: typeof ValidationErrorType;
let creerCandidature: typeof CreerCandidatureFn;

let utilisateurId: string;

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  ({
    creerEntretien,
    listerEntretiensAVenir,
    listerEntretiensPourCandidature,
    modifierEntretien,
    supprimerEntretien,
    ValidationError,
  } = await import("../../src/lib/entretien-service"));
  ({ creerCandidature } = await import("../../src/lib/candidature-service"));
  ({ prisma } = await import("../../src/lib/db"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // can leave this fixed identifiant behind — clear it first so beforeAll
  // never fails on a stale unique constraint.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "entretien-service.test@jobtrack.local",
      motDePasseHash: "n/a",
      motDePasseSel: "n/a",
    },
  });
  utilisateurId = utilisateur.id;
});

afterAll(async () => {
  // StatutHistorique/Entretien don't cascade from Utilisateur (only
  // Candidature does) — clear them first to avoid a foreign key violation.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();
  await prisma.$disconnect();
});

async function creerCandidatureDeTest(entreprise: string) {
  return creerCandidature(utilisateurId, { entreprise, poste: "Développeur" });
}

describe("creerEntretien", () => {
  it("creates a VISIO entretien with a lien and transitions the candidature to ENTRETIEN_PLANIFIE (FR-001, FR-004)", async () => {
    const candidature = await creerCandidatureDeTest("Acme Corp");

    const entretien = await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/abc",
    });

    expect(entretien.mode).toBe("VISIO");
    expect(entretien.lien).toBe("https://meet.example.com/abc");
    expect(entretien.adresse).toBeNull();

    const { obtenirCandidatureDetail } = await import("../../src/lib/candidature-service");
    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(detail.statutActif).toBe("ENTRETIEN_PLANIFIE");
  });

  it("rejects a VISIO entretien without a lien (FR-002)", async () => {
    const candidature = await creerCandidatureDeTest("NoLienCo");

    await expect(
      creerEntretien(utilisateurId, {
        candidatureId: candidature.id,
        dateHeure: new Date("2099-01-01T10:00:00.000Z"),
        mode: "VISIO",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("rejects a PRESENTIEL entretien without an adresse (FR-002)", async () => {
    const candidature = await creerCandidatureDeTest("NoAdresseCo");

    await expect(
      creerEntretien(utilisateurId, {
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
    await changerStatut(utilisateurId, candidature.id, "REFUSE");

    await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "PRESENTIEL",
      adresse: "1 rue de Test",
    });

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(detail.statutActif).toBe("ENTRETIEN_PLANIFIE");
  });

  it("throws a not-found error when candidatureId does not belong to utilisateurId", async () => {
    await expect(
      creerEntretien(utilisateurId, {
        candidatureId: 999_999,
        dateHeure: new Date("2099-01-01T10:00:00.000Z"),
        mode: "VISIO",
        lien: "https://meet.example.com/ghost",
      })
    ).rejects.toThrow();
  });
});

describe("listerEntretiensAVenir", () => {
  it("excludes past entretiens and includes future ones, sorted ascending across candidatures (FR-005, FR-006, FR-008)", async () => {
    const candidatureA = await creerCandidatureDeTest("UpcomingCoA");
    const candidatureB = await creerCandidatureDeTest("UpcomingCoB");

    // Past — must not appear.
    await creerEntretien(utilisateurId, {
      candidatureId: candidatureA.id,
      dateHeure: new Date("2000-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://past.example.com",
    });

    // Two future entretiens, deliberately created out of chronological
    // order to prove the sort is applied, not insertion order.
    const later = new Date("2099-06-01T10:00:00.000Z");
    const sooner = new Date("2099-02-01T10:00:00.000Z");

    await creerEntretien(utilisateurId, {
      candidatureId: candidatureA.id,
      dateHeure: later,
      mode: "VISIO",
      lien: "https://later.example.com",
    });
    await creerEntretien(utilisateurId, {
      candidatureId: candidatureB.id,
      dateHeure: sooner,
      mode: "PRESENTIEL",
      adresse: "2 rue Sooner",
    });

    const upcoming = await listerEntretiensAVenir(utilisateurId);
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

    await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2000-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://past.example.com",
    });
    await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "PRESENTIEL",
      adresse: "3 rue Future",
    });

    const tous = await listerEntretiensPourCandidature(utilisateurId, candidature.id);
    expect(tous).toHaveLength(2);
  });
});

describe("supprimerEntretien", () => {
  it("removes the row and leaves the candidature's statutActif unchanged", async () => {
    const candidature = await creerCandidatureDeTest("DeleteCo");
    const { changerStatut, obtenirCandidatureDetail } = await import(
      "../../src/lib/candidature-service"
    );
    await changerStatut(utilisateurId, candidature.id, "REPONSE_RECUE");

    const entretien = await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/delete",
    });

    // creerEntretien already moved status to ENTRETIEN_PLANIFIE; move it
    // somewhere else manually to prove deletion doesn't revert or touch it.
    await changerStatut(utilisateurId, candidature.id, "OFFRE_RECUE");

    await supprimerEntretien(utilisateurId, entretien.id);

    const restants = await listerEntretiensPourCandidature(utilisateurId, candidature.id);
    expect(restants).toHaveLength(0);

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(detail.statutActif).toBe("OFFRE_RECUE");
  });
});

describe("modifierEntretien", () => {
  it("switching VISIO -> PRESENTIEL sets adresse and explicitly clears the stale lien to null (regression guard, analysis-report.md I1)", async () => {
    const candidature = await creerCandidatureDeTest("SwitchModeCo");

    const entretien = await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/stale",
    });

    const modifie = await modifierEntretien(utilisateurId, entretien.id, {
      mode: "PRESENTIEL",
      adresse: "4 rue Nouvelle",
    });

    expect(modifie.mode).toBe("PRESENTIEL");
    expect(modifie.adresse).toBe("4 rue Nouvelle");
    expect(modifie.lien).toBeNull();

    const relu = await prisma.entretien.findUniqueOrThrow({ where: { id: entretien.id } });
    expect(relu.lien).toBeNull();
    expect(relu.adresse).toBe("4 rue Nouvelle");
  });

  it("rejects a modification that would violate the XOR rule on the merged state (FR-002)", async () => {
    const candidature = await creerCandidatureDeTest("BadModifCo");

    const entretien = await creerEntretien(utilisateurId, {
      candidatureId: candidature.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/keep",
    });

    // Switching to PRESENTIEL without providing an adresse must fail even
    // though no field individually looks wrong in isolation.
    await expect(
      modifierEntretien(utilisateurId, entretien.id, { mode: "PRESENTIEL" })
    ).rejects.toThrow(ValidationError);
  });
});
