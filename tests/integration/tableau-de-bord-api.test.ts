import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import type { PrismaClient } from "@prisma/client";

// Black-box integration tests over the actual Next.js route handler
// (src/app/api/tableau-de-bord/route.ts), driven exactly as documented in
// contracts/tableau-de-bord-api.yaml. No import from dashboard-service.ts —
// only the route handler's request/response contract is exercised here,
// mirroring tests/integration/entretiens-api.test.ts's own convention.
// Data is seeded directly via Prisma (there is no write API for this
// read-only aggregation), exactly as T010's guidance for the NFR-002 test
// requires — the seeded Candidature rows now also carry the mandatory
// `utilisateurId` field (WP01/WP04), and every request carries the
// `X-Utilisateur-Id` header the route now requires (WP04, T017).
//
// Runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01).

const testDatabaseUrl =
  process.env.TABLEAU_DE_BORD_API_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_tableau_de_bord_api";

type TableauDeBordRoute = typeof import("../../src/app/api/tableau-de-bord/route");

let tableauDeBordRoute: TableauDeBordRoute;
let prisma: PrismaClient;
let utilisateurId: string;

function jsonRequest(url: string, method: string) {
  return new NextRequest(url, {
    method,
    headers: { "X-Utilisateur-Id": utilisateurId },
  });
}

const MS_PAR_JOUR = 24 * 60 * 60 * 1000;
const now = new Date();
function ilYA(jours: number): Date {
  return new Date(now.getTime() - jours * MS_PAR_JOUR);
}

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  tableauDeBordRoute = await import("../../src/app/api/tableau-de-bord/route");
  ({ prisma } = await import("../../src/lib/db"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // can leave this fixed identifiant behind — clear it first.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "tableau-de-bord-api.test@jobtrack.local",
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

describe("GET /api/tableau-de-bord — export const dynamic (NFR-002)", () => {
  it("declares force-dynamic so the route is never statically cached", () => {
    expect(tableauDeBordRoute.dynamic).toBe("force-dynamic");
  });
});

describe("GET /api/tableau-de-bord — validation & defaults on an empty database", () => {
  it("defaults to periode=30 and returns null tauxReponse.valeur with no data (division-by-zero edge case)", async () => {
    const response = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord", "GET")
    );

    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.tauxReponse.periodeJours).toBe(30);
    expect(body.tauxReponse.denominateur).toBe(0);
    expect(body.tauxReponse.numerateur).toBe(0);
    expect(body.tauxReponse.valeur).toBeNull();
    expect(body.candidaturesActives).toBe(0);
    expect(body.entretiensCetteSemaine).toBe(0);
    expect(body.aujourdhui.candidaturesARelancer).toEqual([]);
    expect(body.aujourdhui.entretiensDuJour).toEqual([]);
  });

  it("accepts periode=7 and periode=90, echoing the requested periodeJours", async () => {
    const response7 = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=7", "GET")
    );
    expect(response7.status).toBe(200);
    expect((await response7.json()).tauxReponse.periodeJours).toBe(7);

    const response90 = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=90", "GET")
    );
    expect(response90.status).toBe(200);
    expect((await response90.json()).tauxReponse.periodeJours).toBe(90);
  });

  it("returns 400 with an error field for an unrecognized periode value (FR-005)", async () => {
    const response = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=15", "GET")
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(typeof body.error).toBe("string");
  });
});

describe("GET /api/tableau-de-bord — seeded scenario (FR-001, FR-002/003/004, FR-006, FR-007)", () => {
  let betaId: number;
  let gammaId: number;

  it("matches exact aggregates for a seeded mix of statuses, dates, and an entretien today", async () => {
    // Acme: sent 5 days ago, still CANDIDATURE_ENVOYEE, not yet eligible for
    // relance (< 10 days) — active, in the 7/30/90-day windows, no
    // response yet.
    await prisma.candidature.create({
      data: {
        utilisateurId,
        entreprise: "Acme",
        poste: "Développeur",
        dateCandidature: ilYA(5),
        statutActif: "CANDIDATURE_ENVOYEE",
        historique: { create: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(5) }] },
      },
    });

    // Beta: sent 15 days ago, still CANDIDATURE_ENVOYEE, > 10 days since —
    // active, eligible for relance, in the 30/90-day windows but not 7.
    const beta = await prisma.candidature.create({
      data: {
        utilisateurId,
        entreprise: "Beta",
        poste: "Ingénieure",
        dateCandidature: ilYA(15),
        statutActif: "CANDIDATURE_ENVOYEE",
        historique: { create: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(15) }] },
      },
    });
    betaId = beta.id;

    // Gamma: sent 20 days ago, now OFFRE_RECUE (counts as active, and as a
    // "response" for tauxReponse) — also has an entretien today.
    const gamma = await prisma.candidature.create({
      data: {
        utilisateurId,
        entreprise: "Gamma",
        poste: "Architecte",
        dateCandidature: ilYA(20),
        statutActif: "OFFRE_RECUE",
        historique: {
          create: [
            { statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(20) },
            { statut: "OFFRE_RECUE", changeLe: ilYA(2) },
          ],
        },
      },
    });
    gammaId = gamma.id;

    // Delta: REFUSE — excluded from candidaturesActives, counted as a
    // "response" in tauxReponse's numerateur.
    await prisma.candidature.create({
      data: {
        utilisateurId,
        entreprise: "Delta",
        poste: "Testeuse",
        dateCandidature: ilYA(25),
        statutActif: "REFUSE",
        historique: {
          create: [
            { statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(25) },
            { statut: "REFUSE", changeLe: ilYA(10) },
          ],
        },
      },
    });

    // Epsilon: SANS_REPONSE — excluded from candidaturesActives.
    await prisma.candidature.create({
      data: {
        utilisateurId,
        entreprise: "Epsilon",
        poste: "Designeuse",
        dateCandidature: ilYA(29),
        statutActif: "SANS_REPONSE",
        historique: {
          create: [
            { statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(29) },
            { statut: "SANS_REPONSE", changeLe: ilYA(1) },
          ],
        },
      },
    });

    await prisma.entretien.create({
      data: {
        candidatureId: gamma.id,
        dateHeure: now,
        mode: "VISIO",
        lien: "https://meet.example.com/gamma",
      },
    });

    const response = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=30", "GET")
    );
    expect(response.status).toBe(200);
    const body = await response.json();

    // FR-001 — Offre reçue counts as active; Refusé/Sans réponse do not.
    expect(body.candidaturesActives).toBe(3);

    // FR-002/003/004 — denominateur = all 5 within 30 days; numerateur =
    // the 3 that changed status at least once (Gamma/Delta/Epsilon).
    expect(body.tauxReponse.periodeJours).toBe(30);
    expect(body.tauxReponse.denominateur).toBe(5);
    expect(body.tauxReponse.numerateur).toBe(3);
    expect(body.tauxReponse.valeur).toBeCloseTo(0.6);

    // FR-006 — entretien créé "maintenant" tombe dans la semaine ISO en cours.
    expect(body.entretiensCetteSemaine).toBe(1);

    // FR-007 — only Beta is eligible for relance (> 10 days, still
    // CANDIDATURE_ENVOYEE).
    expect(body.aujourdhui.candidaturesARelancer).toEqual([
      { id: betaId, entreprise: "Beta", poste: "Ingénieure" },
    ]);

    // FR-007 — only Gamma has an entretien today; dateHeure serializes as
    // an ISO date-time string (contract's `format: date-time`), matching
    // the Date we stored exactly.
    expect(body.aujourdhui.entretiensDuJour).toHaveLength(1);
    const entretienDuJour = body.aujourdhui.entretiensDuJour[0];
    expect(entretienDuJour.candidatureId).toBe(gammaId);
    expect(entretienDuJour.entreprise).toBe("Gamma");
    expect(entretienDuJour.poste).toBe("Architecte");
    expect(entretienDuJour.mode).toBe("VISIO");
    expect(typeof entretienDuJour.dateHeure).toBe("string");
    expect(new Date(entretienDuJour.dateHeure).toISOString()).toBe(
      entretienDuJour.dateHeure
    );
    expect(new Date(entretienDuJour.dateHeure).getTime()).toBe(now.getTime());
  });

  it("narrows the response-rate window for periode=7 to only the recent candidature (Acme)", async () => {
    const response = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=7", "GET")
    );
    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.tauxReponse.periodeJours).toBe(7);
    expect(body.tauxReponse.denominateur).toBe(1);
    expect(body.tauxReponse.numerateur).toBe(0);
    expect(body.tauxReponse.valeur).toBe(0);
  });
});

describe("GET /api/tableau-de-bord — no caching across requests (NFR-002)", () => {
  it("reflects a direct Prisma mutation made between two identical calls", async () => {
    const before = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=30", "GET")
    );
    const bodyBefore = await before.json();
    expect(bodyBefore.candidaturesActives).toBe(3);

    // Mutate seeded data directly via Prisma — Acme moves from
    // CANDIDATURE_ENVOYEE to REFUSE, which must remove it from
    // candidaturesActives on the very next call. A cached/stale response
    // would return the same count both times.
    await prisma.candidature.updateMany({
      where: { entreprise: "Acme" },
      data: { statutActif: "REFUSE" },
    });

    const after = await tableauDeBordRoute.GET(
      jsonRequest("http://localhost/api/tableau-de-bord?periode=30", "GET")
    );
    const bodyAfter = await after.json();
    expect(bodyAfter.candidaturesActives).toBe(2);
    expect(bodyAfter.candidaturesActives).not.toBe(bodyBefore.candidaturesActives);
  });
});
