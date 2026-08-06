import { NextRequest, NextResponse } from "next/server";
import {
  ValidationError,
  creerCandidature,
  listerCandidatures,
  serializeCandidature,
  serializeCandidatureDetail,
} from "@/lib/candidature-service";

// GET /api/candidatures — list candidatures, filtered by archive state
// (FR-003, FR-004). Serialized with `serializeCandidatureDetail`
// (historique included) rather than the lighter `serializeCandidature` so
// the list page can derive the "à relancer" badge
// (relances-candidatures-01KYHV1Q, FR-004) from data it already has,
// instead of an extra per-row request (NFR-002). Same endpoint, same
// route — no new API surface.
//
// `archivee` query param: absent, or any value other than the literal
// strings "true"/"false", defaults to `false` (active only) — this is the
// route's own default (FR-003), distinct from `listerCandidatures()`
// (candidature-service.ts) which returns everything when called with no
// arguments.
export async function GET(request: NextRequest) {
  const utilisateurId = request.headers.get("X-Utilisateur-Id");
  if (!utilisateurId) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const archiveeParam = request.nextUrl.searchParams.get("archivee");
  const archivee =
    archiveeParam === "true" ? true : archiveeParam === "false" ? false : undefined;

  const candidatures = await listerCandidatures(
    utilisateurId,
    archivee === undefined ? { archivee: false } : { archivee }
  );
  return NextResponse.json(candidatures.map(serializeCandidatureDetail));
}

// POST /api/candidatures — create a candidature (FR-001, FR-002, FR-003).
export async function POST(request: NextRequest) {
  const utilisateurId = request.headers.get("X-Utilisateur-Id");
  if (!utilisateurId) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corps de requête JSON invalide." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Corps de requête JSON invalide." },
      { status: 400 }
    );
  }

  try {
    const candidature = await creerCandidature(
      utilisateurId,
      body as Parameters<typeof creerCandidature>[1]
    );
    return NextResponse.json(serializeCandidature(candidature), {
      status: 201,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
