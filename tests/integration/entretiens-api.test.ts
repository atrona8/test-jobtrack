import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import type { PrismaClient } from "@prisma/client";

// Black-box integration tests over the actual Next.js route handlers
// (src/app/api/entretiens/**), driven exactly as documented in
// contracts/entretiens-api.yaml. No import from entretien-service.ts —
// only the route handlers' request/response contract is exercised here,
// mirroring tests/integration/candidatures-api.test.ts's own DIRECTIVE_036
// convention (one direct Prisma call in `beforeAll` seeds the fixed test
// utilisateur every request authenticates as; that is fixture setup, not a
// test of business logic).
//
// Runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01).

const testDatabaseUrl =
  process.env.ENTRETIENS_API_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_entretiens_api";

type EntretiensCollectionRoute = typeof import("../../src/app/api/entretiens/route");
type EntretiensItemRoute = typeof import("../../src/app/api/entretiens/[id]/route");
type CandidaturesCollectionRoute = typeof import("../../src/app/api/candidatures/route");
type CandidaturesItemRoute = typeof import("../../src/app/api/candidatures/[id]/route");

let entretiensCollectionRoute: EntretiensCollectionRoute;
let entretiensItemRoute: EntretiensItemRoute;
let candidaturesCollectionRoute: CandidaturesCollectionRoute;
let candidaturesItemRoute: CandidaturesItemRoute;
let prisma: PrismaClient;
let utilisateurId: string;

function jsonRequest(url: string, method: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    headers: { "content-type": "application/json", "X-Utilisateur-Id": utilisateurId },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function creerCandidatureViaApi(entreprise: string) {
  const response = await candidaturesCollectionRoute.POST(
    jsonRequest("http://localhost/api/candidatures", "POST", {
      entreprise,
      poste: "Développeur",
    })
  );
  const body = await response.json();
  return body.id as string;
}

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  entretiensCollectionRoute = await import("../../src/app/api/entretiens/route");
  entretiensItemRoute = await import("../../src/app/api/entretiens/[id]/route");
  candidaturesCollectionRoute = await import("../../src/app/api/candidatures/route");
  candidaturesItemRoute = await import("../../src/app/api/candidatures/[id]/route");
  ({ prisma } = await import("../../src/lib/db"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // can leave this fixed identifiant behind — clear it first.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "entretiens-api.test@jobtrack.local",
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

describe("POST /api/entretiens", () => {
  it("creates a VISIO entretien (201) and transitions the candidature's statutActif to ENTRETIEN_PLANIFIE (FR-004)", async () => {
    const candidatureId = await creerCandidatureViaApi("Acme Corp");

    const response = await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "VISIO",
        lien: "https://meet.example.com/abc",
      })
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.mode).toBe("VISIO");
    expect(body.lien).toBe("https://meet.example.com/abc");
    expect(body.adresse).toBeNull();

    const candidatureResponse = await candidaturesItemRoute.GET(
      jsonRequest(`http://localhost/api/candidatures/${candidatureId}`, "GET"),
      context(candidatureId)
    );
    const candidatureBody = await candidatureResponse.json();
    expect(candidatureBody.statutActif).toBe("ENTRETIEN_PLANIFIE");
  });

  it("returns 400 when mode is VISIO without a lien (FR-002)", async () => {
    const candidatureId = await creerCandidatureViaApi("NoLienCo");

    const response = await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "VISIO",
      })
    );

    expect(response.status).toBe(400);
  });

  it("returns 400 when mode is PRESENTIEL without an adresse (FR-002)", async () => {
    const candidatureId = await creerCandidatureViaApi("NoAdresseCo");

    const response = await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "PRESENTIEL",
      })
    );

    expect(response.status).toBe(400);
  });
});

describe("GET /api/entretiens", () => {
  it("returns only upcoming entretiens, sorted ascending, with entreprise/poste included (FR-005, FR-006, FR-008)", async () => {
    const candidatureId = await creerCandidatureViaApi("ListCo");

    await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2000-01-01T10:00:00.000Z",
        mode: "VISIO",
        lien: "https://past.example.com",
      })
    );
    await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "PRESENTIEL",
        adresse: "5 rue Future",
      })
    );

    const response = await entretiensCollectionRoute.GET(
      jsonRequest("http://localhost/api/entretiens", "GET")
    );
    expect(response.status).toBe(200);
    const body = await response.json();

    const forThisCandidature = body.filter(
      (e: { candidature: { entreprise: string } }) =>
        e.candidature.entreprise === "ListCo"
    );
    expect(forThisCandidature).toHaveLength(1);
    expect(forThisCandidature[0].candidature.poste).toBe("Développeur");
    expect(forThisCandidature[0].dateHeure).toBe("2099-01-01T10:00:00.000Z");
  });

  it("returns all entretiens (past and future) for a candidatureId query param (FR-007)", async () => {
    const candidatureId = await creerCandidatureViaApi("PerCandidatureCo");

    await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2000-01-01T10:00:00.000Z",
        mode: "VISIO",
        lien: "https://past.example.com",
      })
    );
    await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "PRESENTIEL",
        adresse: "6 rue Future",
      })
    );

    const response = await entretiensCollectionRoute.GET(
      jsonRequest(
        `http://localhost/api/entretiens?candidatureId=${candidatureId}`,
        "GET"
      )
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toHaveLength(2);
  });
});

describe("PATCH /api/entretiens/{id}", () => {
  it("modifies an existing entretien (200)", async () => {
    const candidatureId = await creerCandidatureViaApi("PatchCo");
    const created = await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "VISIO",
        lien: "https://meet.example.com/original",
      })
    );
    const { id } = await created.json();

    const response = await entretiensItemRoute.PATCH(
      jsonRequest(`http://localhost/api/entretiens/${id}`, "PATCH", {
        dateHeure: "2099-03-01T10:00:00.000Z",
      }),
      context(String(id))
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.dateHeure).toBe("2099-03-01T10:00:00.000Z");
  });

  it("returns 404 for a non-existent entretien", async () => {
    const response = await entretiensItemRoute.PATCH(
      jsonRequest("http://localhost/api/entretiens/999999", "PATCH", {
        dateHeure: "2099-01-01T10:00:00.000Z",
      }),
      context("999999")
    );
    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/entretiens/{id}", () => {
  it("deletes an existing entretien (204) without touching the candidature's status", async () => {
    const candidatureId = await creerCandidatureViaApi("DeleteApiCo");
    const created = await entretiensCollectionRoute.POST(
      jsonRequest("http://localhost/api/entretiens", "POST", {
        candidatureId: Number(candidatureId),
        dateHeure: "2099-01-01T10:00:00.000Z",
        mode: "VISIO",
        lien: "https://meet.example.com/delete",
      })
    );
    const { id } = await created.json();

    const response = await entretiensItemRoute.DELETE(
      jsonRequest(`http://localhost/api/entretiens/${id}`, "DELETE"),
      context(String(id))
    );
    expect(response.status).toBe(204);

    const candidatureResponse = await candidaturesItemRoute.GET(
      jsonRequest(`http://localhost/api/candidatures/${candidatureId}`, "GET"),
      context(candidatureId)
    );
    const candidatureBody = await candidatureResponse.json();
    expect(candidatureBody.statutActif).toBe("ENTRETIEN_PLANIFIE");
  });

  it("returns 404 for a non-existent entretien id", async () => {
    const response = await entretiensItemRoute.DELETE(
      jsonRequest("http://localhost/api/entretiens/999999", "DELETE"),
      context("999999")
    );
    expect(response.status).toBe(404);
  });
});
