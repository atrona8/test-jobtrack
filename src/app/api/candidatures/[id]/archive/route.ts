import { NextRequest, NextResponse } from "next/server";
import {
  NotFoundError,
  archiverCandidature,
  desarchiverCandidature,
  obtenirCandidatureDetail,
  parseCandidatureId,
  serializeCandidatureDetail,
} from "@/lib/candidature-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST /api/candidatures/{id}/archive — toggle archive state (FR-001,
// FR-002, FR-006). Works regardless of statutActif (C-002 in
// candidature-service.ts) — no status restriction here either. Returns
// CandidatureDetail (with historique) so the UI needs no extra round-trip,
// same as the .../statut route.
export async function POST(request: NextRequest, { params }: RouteContext) {
  const utilisateurId = request.headers.get("X-Utilisateur-Id");
  if (!utilisateurId) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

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

  const archivee = (body as { archivee?: unknown } | null)?.archivee;
  if (typeof archivee !== "boolean") {
    return NextResponse.json(
      { error: "Le champ 'archivee' est obligatoire et doit être un booléen." },
      { status: 400 }
    );
  }

  try {
    if (archivee) {
      await archiverCandidature(utilisateurId, id);
    } else {
      await desarchiverCandidature(utilisateurId, id);
    }
    const candidature = await obtenirCandidatureDetail(utilisateurId, id);
    return NextResponse.json(serializeCandidatureDetail(candidature));
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
