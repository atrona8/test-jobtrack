import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/health — signal de santé d'une instance applicative (T027),
// interrogé par le contrôle de santé périodique de la passerelle
// (`gateway/load-balancer.ts`, toutes les 3s — research.md Décision 6) et
// par le `healthcheck:` docker-compose de chaque service `app-*`.
//
// Vérifie une vraie connexion Postgres fonctionnelle (`SELECT 1` via
// Prisma) plutôt qu'un `200` statique : une instance dont la base est
// injoignable (ex. Postgres redémarre, pool épuisé) doit être détectée
// comme indisponible, pas seulement une instance dont le process a
// complètement crashé.
//
// Route publique (voir `gateway/config.ts`, `ROUTES_PUBLIQUES`) : le
// contrôle de santé sonde chaque instance directement (hors passerelle) et
// n'a donc pas de session ; le `healthcheck:` docker-compose du service
// `gateway` lui-même peut aussi la sonder à travers la passerelle.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ statut: "ok" }, { status: 200 });
  } catch (erreur) {
    // Ne jamais laisser une exception non gérée remonter jusqu'au serveur
    // HTTP — un timeout/erreur de connexion Postgres doit produire un 503
    // propre, pas un crash de la route (T027, étape 3).
    console.error(
      "Échec du contrôle de santé (connexion Postgres injoignable) :",
      erreur
    );
    return NextResponse.json({ statut: "indisponible" }, { status: 503 });
  }
}
