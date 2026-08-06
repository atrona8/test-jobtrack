import { NextRequest, NextResponse } from "next/server";
import {
  NotFoundError,
  ValidationError,
  changerStatut,
  obtenirCandidatureDetail,
  parseCandidatureId,
  serializeCandidatureDetail,
} from "@/lib/candidature-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST /api/candidatures/{id}/statut — change the active status (FR-006,
// FR-007) and atomically append to the history (FR-008, FR-009). Returns
// the CandidatureDetail (with refreshed historique) so the UI needs no
// extra round-trip (NFR-003).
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

  const statut = (body as { statut?: unknown } | null)?.statut;

  try {
    await changerStatut(utilisateurId, id, statut);
    const candidature = await obtenirCandidatureDetail(utilisateurId, id);
    return NextResponse.json(serializeCandidatureDetail(candidature));
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
