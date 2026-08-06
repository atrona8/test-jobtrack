import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, authentifier, creerSession } from "@/lib/auth";

// POST /api/auth/login — se connecter (FR-002).
//
// Le message d'erreur 401 est identique, mot pour mot, que l'identifiant
// soit inconnu ou le mot de passe faux (Acceptance Scenario 3, User Story 1
// de spec.md) — `authentifier()` renvoie déjà `null` pour les deux cas.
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

  const utilisateur = await authentifier(identifiant, motDePasse);
  if (!utilisateur) {
    return NextResponse.json(
      { error: "Identifiant ou mot de passe incorrect." },
      { status: 401 }
    );
  }

  const session = await creerSession(utilisateur.id);

  const response = NextResponse.json(
    { id: utilisateur.id, identifiant: utilisateur.identifiant },
    { status: 200 }
  );
  response.cookies.set(SESSION_COOKIE_NAME, session.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: session.expireLe,
  });
  return response;
}
