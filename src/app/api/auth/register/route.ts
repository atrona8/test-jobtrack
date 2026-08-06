import { NextRequest, NextResponse } from "next/server";
import {
  IdentifiantDejaUtiliseError,
  SESSION_COOKIE_NAME,
  creerCompte,
  creerSession,
} from "@/lib/auth";

// POST /api/auth/register — créer un compte (FR-001).
//
// Contrat exact : kitty-specs/gateway-multitenant-loadbalancing-01KZ91KN/
// contracts/auth-api.yaml. Ne renvoie jamais motDePasseHash/motDePasseSel —
// uniquement { id, identifiant } (UtilisateurPublic).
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

  const { identifiant, motDePasse } = body as Record<string, unknown>;
  if (
    typeof identifiant !== "string" ||
    identifiant.trim() === "" ||
    typeof motDePasse !== "string" ||
    motDePasse === ""
  ) {
    return NextResponse.json(
      { error: "identifiant et motDePasse sont requis." },
      { status: 400 }
    );
  }

  try {
    const utilisateur = await creerCompte(identifiant, motDePasse);
    const session = await creerSession(utilisateur.id);

    const response = NextResponse.json(
      { id: utilisateur.id, identifiant: utilisateur.identifiant },
      { status: 201 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, session.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: session.expireLe,
    });
    return response;
  } catch (error) {
    if (error instanceof IdentifiantDejaUtiliseError) {
      return NextResponse.json(
        { error: "Cet identifiant est déjà utilisé." },
        { status: 409 }
      );
    }
    throw error;
  }
}
