import { NextRequest, NextResponse } from "next/server";
import {
  ValidationError,
  creerEntretien,
  listerEntretiensAVenir,
  listerEntretiensPourCandidature,
  serializeEntretien,
  serializeEntretienAvecCandidature,
} from "@/lib/entretien-service";

// GET /api/entretiens — upcoming entretiens across all candidatures
// (FR-005, FR-006, FR-008), sorted ascending. If `candidatureId` is
// provided, returns all entretiens (past and future) for that single
// candidature instead (FR-007).
export async function GET(request: NextRequest) {
  const candidatureIdParam = request.nextUrl.searchParams.get("candidatureId");

  if (candidatureIdParam !== null) {
    const candidatureId = Number(candidatureIdParam);
    if (!Number.isSafeInteger(candidatureId)) {
      return NextResponse.json(
        { error: "Paramètre 'candidatureId' invalide." },
        { status: 400 }
      );
    }

    const entretiens = await listerEntretiensPourCandidature(candidatureId);
    return NextResponse.json(entretiens.map(serializeEntretien));
  }

  const entretiens = await listerEntretiensAVenir();
  return NextResponse.json(entretiens.map(serializeEntretienAvecCandidature));
}

// POST /api/entretiens — create an entretien for a candidature (FR-001,
// FR-002, FR-003, FR-004).
export async function POST(request: NextRequest) {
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
    const entretien = await creerEntretien(
      body as Parameters<typeof creerEntretien>[0]
    );
    return NextResponse.json(serializeEntretien(entretien), { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
