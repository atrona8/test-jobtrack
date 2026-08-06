import { NextRequest, NextResponse } from "next/server";
import {
  NotFoundError,
  ValidationError,
  modifierEntretien,
  parseEntretienId,
  serializeEntretien,
  supprimerEntretien,
} from "@/lib/entretien-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/entretiens/{id} — modify an existing entretien (FR-009).
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const utilisateurId = request.headers.get("X-Utilisateur-Id");
  if (!utilisateurId) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const { id: rawId } = await params;
  const id = parseEntretienId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Entretien introuvable." }, { status: 404 });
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
    const entretien = await modifierEntretien(
      utilisateurId,
      id,
      body as Parameters<typeof modifierEntretien>[2]
    );
    return NextResponse.json(serializeEntretien(entretien));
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

// DELETE /api/entretiens/{id} — delete an entretien (FR-009). Never touches
// the associated candidature's status (see spec.md Assumptions).
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const utilisateurId = request.headers.get("X-Utilisateur-Id");
  if (!utilisateurId) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const { id: rawId } = await params;
  const id = parseEntretienId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Entretien introuvable." }, { status: 404 });
  }

  try {
    await supprimerEntretien(utilisateurId, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
