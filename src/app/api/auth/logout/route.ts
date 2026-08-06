import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, invaliderSession } from "@/lib/auth";

// POST /api/auth/logout — se déconnecter.
//
// Toujours 204, même sans cookie de session présent : c'est un no-op
// valide, pas une erreur (déconnexion idempotente).
export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await invaliderSession(token);
  }

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
  return response;
}
