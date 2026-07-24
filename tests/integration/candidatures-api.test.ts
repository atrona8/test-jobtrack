import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";

// Black-box integration tests over the actual Next.js route handlers
// (src/app/api/candidatures/**), driven exactly as documented in
// contracts/candidatures-api.yaml. No import from candidature-service.ts
// and no direct database access — only the route handlers' request/response
// contract is exercised here (DIRECTIVE_036).
//
// Runs against a throwaway SQLite database, never data/jobtrack.db.

const testDbPath = path.join(process.cwd(), "data", "test-candidatures-api.db");
const testDbUrl = `file:${testDbPath}`;

type CollectionRoute = typeof import("../../src/app/api/candidatures/route");
type ItemRoute = typeof import("../../src/app/api/candidatures/[id]/route");
type StatutRoute = typeof import("../../src/app/api/candidatures/[id]/statut/route");

let collectionRoute: CollectionRoute;
let itemRoute: ItemRoute;
let statutRoute: StatutRoute;

function jsonRequest(url: string, method: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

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

  collectionRoute = await import("../../src/app/api/candidatures/route");
  itemRoute = await import("../../src/app/api/candidatures/[id]/route");
  statutRoute = await import("../../src/app/api/candidatures/[id]/statut/route");
});

afterAll(async () => {
  const { prisma } = await import("../../src/lib/db");
  await prisma.$disconnect();
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
  }
});

describe("POST /api/candidatures", () => {
  it("creates a candidature with only entreprise and poste (201)", async () => {
    const response = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "Acme Corp",
        poste: "Développeur",
      })
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.entreprise).toBe("Acme Corp");
    expect(body.poste).toBe("Développeur");
    expect(body.statutActif).toBe("CANDIDATURE_ENVOYEE");
    expect(typeof body.id).toBe("string");
  });

  it("returns 400 when entreprise or poste is missing", async () => {
    const missingEntreprise = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        poste: "Développeur",
      })
    );
    expect(missingEntreprise.status).toBe(400);

    const missingPoste = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "Acme Corp",
      })
    );
    expect(missingPoste.status).toBe(400);
  });
});

describe("GET /api/candidatures", () => {
  it("lists candidatures with their statutActif (200)", async () => {
    await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "ListCo",
        poste: "Ops",
      })
    );

    const response = await collectionRoute.GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.some((c: { entreprise: string }) => c.entreprise === "ListCo")).toBe(
      true
    );
  });
});

describe("GET /api/candidatures/{id}", () => {
  it("returns 404 for a non-existent candidature", async () => {
    const response = await itemRoute.GET(
      jsonRequest("http://localhost/api/candidatures/999999", "GET"),
      context("999999")
    );
    expect(response.status).toBe(404);
  });
});

describe("POST /api/candidatures/{id}/statut", () => {
  it("applies a direct intermediate -> terminal status change via the API (200)", async () => {
    const created = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "StatusCo",
        poste: "Lead",
      })
    );
    const { id } = await created.json();

    const response = await statutRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/statut`, "POST", {
        statut: "REFUSE",
      }),
      context(id)
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.statutActif).toBe("REFUSE");
    expect(body.historique).toHaveLength(2);
    expect(body.historique[0].statut).toBe("CANDIDATURE_ENVOYEE");
    expect(body.historique[1].statut).toBe("REFUSE");
  });

  it("returns 400 for an invalid status value", async () => {
    const created = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "InvalidStatusCo",
        poste: "Dev",
      })
    );
    const { id } = await created.json();

    const response = await statutRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/statut`, "POST", {
        statut: "NIMPORTE_QUOI",
      }),
      context(id)
    );

    expect(response.status).toBe(400);
  });

  it("returns 404 for a non-existent candidature id", async () => {
    const response = await statutRoute.POST(
      jsonRequest("http://localhost/api/candidatures/999999/statut", "POST", {
        statut: "REFUSE",
      }),
      context("999999")
    );

    expect(response.status).toBe(404);
  });
});
