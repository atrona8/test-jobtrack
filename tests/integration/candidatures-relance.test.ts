import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { calculerRelanceInfo, estARelancer } from "../../src/app/candidatures/_lib/relance";

// Integration coverage for relances-candidatures-01KYHV1Q (WP02, T006).
//
// WP01's tests/unit/relance.test.ts already proves the 10-day threshold
// arithmetic against plain hand-built objects — that is NOT re-tested here
// (see the WP prompt's Notes). This file instead closes the gap between
// that pure-object logic and the real shape data takes once it round-trips
// through Prisma: real Candidature/StatutHistorique rows, created and read
// back via the exact same service-layer functions the list/detail pages
// use (`listerCandidatures`, `obtenirCandidatureDetail`), including actual
// `historique` relation loading and Date (de)serialization.
//
// Per analysis-report.md finding I1: this project has no jsdom /
// @testing-library/react / Playwright dependency, and Vitest runs with
// environment: "node" — there is no supported way to render page.tsx /
// [id]/page.tsx and assert on markup here. Rendering is verified manually
// instead (see this WP's Activity Log for the recorded walkthrough).
//
// Runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01), so this suite talks to
// a real Postgres instance. `creerCandidature`/`listerCandidatures`/
// `obtenirCandidatureDetail`/`changerStatut` now require `utilisateurId` as
// their first parameter (WP04, T015) — a single fixed test utilisateur is
// created once and used throughout, keeping every existing assertion's
// original intent unchanged.

const testDatabaseUrl =
  process.env.CANDIDATURES_RELANCE_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_candidatures_relance";

const JOUR_MS = 24 * 60 * 60 * 1000;

let prisma: PrismaClient;
let creerCandidature: typeof import("../../src/lib/candidature-service").creerCandidature;
let listerCandidatures: typeof import("../../src/lib/candidature-service").listerCandidatures;
let obtenirCandidatureDetail: typeof import("../../src/lib/candidature-service").obtenirCandidatureDetail;
let changerStatut: typeof import("../../src/lib/candidature-service").changerStatut;

let utilisateurId: string;

/** Backdates a candidature's most recent StatutHistorique row by N days. */
async function backdaterDernierHistorique(candidatureId: number, jours: number) {
  const derniere = await prisma.statutHistorique.findFirst({
    where: { candidatureId },
    orderBy: { id: "desc" },
  });
  if (!derniere) {
    throw new Error(`Aucun historique pour la candidature ${candidatureId}`);
  }
  await prisma.statutHistorique.update({
    where: { id: derniere.id },
    data: { changeLe: new Date(Date.now() - jours * JOUR_MS) },
  });
}

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  ({ prisma } = await import("../../src/lib/db"));
  ({ creerCandidature, listerCandidatures, obtenirCandidatureDetail, changerStatut } =
    await import("../../src/lib/candidature-service"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // can leave this fixed identifiant behind — clear it first.
  await prisma.statutHistorique.deleteMany();
  await prisma.entretien.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "candidatures-relance.test@jobtrack.local",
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

describe("Relance — candidature ancienne au statut envoyée (quickstart scénario 1)", () => {
  it("est à relancer après 11 jours révolus, via le détail ET la liste", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "Entreprise Test",
      poste: "Poste Test",
    });
    await backdaterDernierHistorique(candidature.id, 11);

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(estARelancer(detail)).toBe(true);

    const info = calculerRelanceInfo(detail);
    expect(info.aRelancer).toBe(true);
    expect(info.joursEcoules).toBeGreaterThan(10);

    const liste = await listerCandidatures(utilisateurId);
    const ligne = liste.find((c) => c.id === candidature.id);
    expect(ligne).toBeDefined();
    expect(estARelancer(ligne!)).toBe(true);
  });
});

describe("Relance — candidature récente au statut envoyée (quickstart scénario 3)", () => {
  it("n'est pas à relancer avec moins de 10 jours écoulés", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "RecentCo",
      poste: "Dev",
    });
    // Default StatutHistorique row is created "now" by the candidature
    // creation path — well under the 10-day threshold, no backdating.

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(estARelancer(detail)).toBe(false);

    const liste = await listerCandidatures(utilisateurId);
    const ligne = liste.find((c) => c.id === candidature.id);
    expect(estARelancer(ligne!)).toBe(false);
  });
});

describe("Relance — statut différent, même ancien (quickstart scénario 4, FR-003)", () => {
  it("n'est jamais à relancer hors du statut Candidature envoyée", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "AutreStatutCo",
      poste: "Lead",
    });

    // Move to a non-CANDIDATURE_ENVOYEE status, then backdate that new
    // entry itself far in the past — the candidature has been sitting in
    // ENTRETIEN_PLANIFIE for a long time, which must never trigger relance.
    const apresChangement = await changerStatut(
      utilisateurId,
      candidature.id,
      "ENTRETIEN_PLANIFIE"
    );
    expect(apresChangement.statutActif).toBe("ENTRETIEN_PLANIFIE");
    await backdaterDernierHistorique(candidature.id, 30);

    const detail = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(detail.statutActif).toBe("ENTRETIEN_PLANIFIE");
    expect(estARelancer(detail)).toBe(false);

    const liste = await listerCandidatures(utilisateurId);
    const ligne = liste.find((c) => c.id === candidature.id);
    expect(estARelancer(ligne!)).toBe(false);
  });
});

describe("Relance — disparition après changement de statut (quickstart scénario 2, FR-006)", () => {
  it("n'est plus à relancer après être sortie du statut envoyée", async () => {
    const candidature = await creerCandidature(utilisateurId, {
      entreprise: "DisparitionCo",
      poste: "PM",
    });
    await backdaterDernierHistorique(candidature.id, 15);

    // Confirm it was eligible beforehand, exactly like the quickstart's
    // "reprendre la candidature du scénario 1 (badge visible)" precondition.
    const avant = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(estARelancer(avant)).toBe(true);

    await changerStatut(utilisateurId, candidature.id, "REPONSE_RECUE");

    const apres = await obtenirCandidatureDetail(utilisateurId, candidature.id);
    expect(apres.statutActif).toBe("REPONSE_RECUE");
    expect(estARelancer(apres)).toBe(false);

    const liste = await listerCandidatures(utilisateurId);
    const ligne = liste.find((c) => c.id === candidature.id);
    expect(estARelancer(ligne!)).toBe(false);
  });
});
