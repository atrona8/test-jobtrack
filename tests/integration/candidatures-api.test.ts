import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import type { PrismaClient } from "@prisma/client";

// Black-box integration tests over the actual Next.js route handlers
// (src/app/api/candidatures/**), driven exactly as documented in
// contracts/candidatures-api.yaml. No import from candidature-service.ts —
// only the route handlers' request/response contract is exercised here
// (DIRECTIVE_036). One direct Prisma call is made in `beforeAll` purely to
// seed the fixed test utilisateur every request authenticates as (WP04
// requires routes to read `X-Utilisateur-Id`) — this is fixture setup, not
// a test of business logic, so it does not violate DIRECTIVE_036.
//
// Runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01).

const testDatabaseUrl =
  process.env.CANDIDATURES_API_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_candidatures_api";

type CollectionRoute = typeof import("../../src/app/api/candidatures/route");
type ItemRoute = typeof import("../../src/app/api/candidatures/[id]/route");
type StatutRoute = typeof import("../../src/app/api/candidatures/[id]/statut/route");
type ArchiveRoute = typeof import("../../src/app/api/candidatures/[id]/archive/route");

let collectionRoute: CollectionRoute;
let itemRoute: ItemRoute;
let statutRoute: StatutRoute;
let archiveRoute: ArchiveRoute;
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

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  collectionRoute = await import("../../src/app/api/candidatures/route");
  itemRoute = await import("../../src/app/api/candidatures/[id]/route");
  statutRoute = await import("../../src/app/api/candidatures/[id]/statut/route");
  archiveRoute = await import("../../src/app/api/candidatures/[id]/archive/route");
  ({ prisma } = await import("../../src/lib/db"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // can leave this fixed identifiant behind — clear it first.
  await prisma.statutHistorique.deleteMany();
  await prisma.entretien.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "candidatures-api.test@jobtrack.local",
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

    const response = await collectionRoute.GET(
      jsonRequest("http://localhost/api/candidatures", "GET")
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.some((c: { entreprise: string }) => c.entreprise === "ListCo")).toBe(
      true
    );
  });

  it("defaults to active-only when the archivee param is absent (FR-003)", async () => {
    const active = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "ArchiveFilterActiveCo",
        poste: "Dev",
      })
    );
    const { id: activeId } = await active.json();

    const archived = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "ArchiveFilterArchivedCo",
        poste: "Dev",
      })
    );
    const { id: archivedId } = await archived.json();

    await archiveRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${archivedId}/archive`, "POST", {
        archivee: true,
      }),
      context(archivedId)
    );

    const noParam = await collectionRoute.GET(
      jsonRequest("http://localhost/api/candidatures", "GET")
    );
    const noParamBody: Array<{ id: string; archivee: boolean }> = await noParam.json();
    expect(noParamBody.some((c) => c.id === archivedId)).toBe(false);
    expect(noParamBody.some((c) => c.id === activeId)).toBe(true);
    expect(noParamBody.every((c) => c.archivee === false)).toBe(true);

    const explicitFalse = await collectionRoute.GET(
      jsonRequest("http://localhost/api/candidatures?archivee=false", "GET")
    );
    const explicitFalseBody: Array<{ id: string }> = await explicitFalse.json();
    expect(explicitFalseBody.some((c) => c.id === archivedId)).toBe(false);

    const explicitTrue = await collectionRoute.GET(
      jsonRequest("http://localhost/api/candidatures?archivee=true", "GET")
    );
    const explicitTrueBody: Array<{ id: string; archivee: boolean }> =
      await explicitTrue.json();
    expect(explicitTrueBody.some((c) => c.id === activeId)).toBe(false);
    expect(explicitTrueBody.some((c) => c.id === archivedId)).toBe(true);
    expect(explicitTrueBody.every((c) => c.archivee === true)).toBe(true);
  });
});

describe("POST /api/candidatures/{id}/archive", () => {
  it("archives then unarchives a candidature, verified via a subsequent GET (round-trip)", async () => {
    const created = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "ArchiveRoundTripCo",
        poste: "Dev",
      })
    );
    const { id } = await created.json();

    const archiveResponse = await archiveRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/archive`, "POST", {
        archivee: true,
      }),
      context(id)
    );
    expect(archiveResponse.status).toBe(200);
    const archiveBody = await archiveResponse.json();
    expect(archiveBody.archivee).toBe(true);

    const afterArchive = await itemRoute.GET(
      jsonRequest(`http://localhost/api/candidatures/${id}`, "GET"),
      context(id)
    );
    const afterArchiveBody = await afterArchive.json();
    expect(afterArchiveBody.archivee).toBe(true);

    const unarchiveResponse = await archiveRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/archive`, "POST", {
        archivee: false,
      }),
      context(id)
    );
    expect(unarchiveResponse.status).toBe(200);
    const unarchiveBody = await unarchiveResponse.json();
    expect(unarchiveBody.archivee).toBe(false);

    const afterUnarchive = await itemRoute.GET(
      jsonRequest(`http://localhost/api/candidatures/${id}`, "GET"),
      context(id)
    );
    const afterUnarchiveBody = await afterUnarchive.json();
    expect(afterUnarchiveBody.archivee).toBe(false);
  });

  it("succeeds regardless of statutActif — no status restriction (FR-002)", async () => {
    const created = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "ArchiveAnyStatusCo",
        poste: "Dev",
      })
    );
    const { id } = await created.json();

    await statutRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/statut`, "POST", {
        statut: "ENTRETIEN_PLANIFIE",
      }),
      context(id)
    );

    const archiveResponse = await archiveRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/archive`, "POST", {
        archivee: true,
      }),
      context(id)
    );
    expect(archiveResponse.status).toBe(200);
    const body = await archiveResponse.json();
    expect(body.statutActif).toBe("ENTRETIEN_PLANIFIE");
    expect(body.archivee).toBe(true);
  });

  it("returns 400 when archivee is missing or not a boolean", async () => {
    const created = await collectionRoute.POST(
      jsonRequest("http://localhost/api/candidatures", "POST", {
        entreprise: "ArchiveMissingFieldCo",
        poste: "Dev",
      })
    );
    const { id } = await created.json();

    const missing = await archiveRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/archive`, "POST", {}),
      context(id)
    );
    expect(missing.status).toBe(400);

    const nonBoolean = await archiveRoute.POST(
      jsonRequest(`http://localhost/api/candidatures/${id}/archive`, "POST", {
        archivee: "true",
      }),
      context(id)
    );
    expect(nonBoolean.status).toBe(400);
  });

  it("returns 404 for a non-existent candidature id", async () => {
    const response = await archiveRoute.POST(
      jsonRequest("http://localhost/api/candidatures/999999/archive", "POST", {
        archivee: true,
      }),
      context("999999")
    );
    expect(response.status).toBe(404);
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

describe("X-Utilisateur-Id defensiveness (WP04, T017)", () => {
  it("returns 401 on GET /api/candidatures when the header is absent", async () => {
    const response = await collectionRoute.GET(
      new NextRequest("http://localhost/api/candidatures", {
        method: "GET",
        headers: { "content-type": "application/json" },
      })
    );
    expect(response.status).toBe(401);
  });

  it("returns 401 on POST /api/candidatures when the header is absent", async () => {
    const response = await collectionRoute.POST(
      new NextRequest("http://localhost/api/candidatures", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entreprise: "NoHeaderCo", poste: "Dev" }),
      })
    );
    expect(response.status).toBe(401);
  });
});
