import { NextRequest, NextResponse } from "next/server";
import {
  NotFoundError,
  ValidationError,
  mettreAJourCandidature,
  obtenirCandidatureDetail,
  parseCandidatureId,
  serializeCandidature,
  serializeCandidatureDetail,
} from "@/lib/candidature-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/candidatures/{id} — candidature + full chronological historique
// (FR-010).
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id: rawId } = await params;
  const id = parseCandidatureId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });
  }

  try {
    const candidature = await obtenirCandidatureDetail(id);
    return NextResponse.json(serializeCandidatureDetail(candidature));
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}

// PATCH /api/candidatures/{id} — update optional fields (FR-011).
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id: rawId } = await params;
  const id = parseCandidatureId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });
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
    const candidature = await mettreAJourCandidature(
      id,
      body as Parameters<typeof mettreAJourCandidature>[1]
    );
    return NextResponse.json(serializeCandidature(candidature));
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
