import { NextRequest, NextResponse } from "next/server";
import {
  ValidationError,
  creerCandidature,
  listerCandidatures,
  serializeCandidature,
} from "@/lib/candidature-service";

// GET /api/candidatures — list all candidatures (FR-010 needs the detail
// route for full history; this list view only carries statutActif).
export async function GET() {
  const candidatures = await listerCandidatures();
  return NextResponse.json(candidatures.map(serializeCandidature));
}

// POST /api/candidatures — create a candidature (FR-001, FR-002, FR-003).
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
    const candidature = await creerCandidature(
      body as Parameters<typeof creerCandidature>[0]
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
