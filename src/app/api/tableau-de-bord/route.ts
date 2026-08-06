import { NextRequest, NextResponse } from "next/server";
import {
  estPeriodeValide,
  obtenirTableauDeBord,
  type PeriodeJours,
} from "@/lib/dashboard-service";

// NFR-002 — every metric MUST be recomputed on each request, never served
// from a cached/stale response. Next.js Route Handlers can be statically
// cached at build time if nothing in the handler is detected as dynamic;
// this explicit export removes any ambiguity regardless of how the handler
// body evolves later.
export const dynamic = "force-dynamic";

const PERIODE_DEFAUT: PeriodeJours = 30;

// GET /api/tableau-de-bord — read-only aggregated dashboard (FR-005,
// FR-007, FR-008). Thin HTTP layer over `obtenirTableauDeBord`: parses and
// validates the `periode` query param (7/30/90, default 30), delegates
// everything else to WP01's service (src/lib/dashboard-service.ts).
export async function GET(request: NextRequest) {
  const utilisateurId = request.headers.get("X-Utilisateur-Id");
  if (!utilisateurId) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const periodeParam = request.nextUrl.searchParams.get("periode");

  let periode: PeriodeJours = PERIODE_DEFAUT;
  if (periodeParam !== null) {
    const parsed = Number(periodeParam);
    if (!estPeriodeValide(parsed)) {
      return NextResponse.json(
        { error: "Paramètre 'periode' invalide. Valeurs acceptées : 7, 30, 90." },
        { status: 400 }
      );
    }
    periode = parsed;
  }

  const tableauDeBord = await obtenirTableauDeBord(utilisateurId, periode);
  return NextResponse.json(tableauDeBord);
}
