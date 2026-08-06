import { execSync } from "node:child_process";
import type { IncomingMessage } from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type {
  creerCompte as CreerCompteFn,
  creerSession as CreerSessionFn,
  SESSION_COOKIE_NAME as SessionCookieNameConst,
} from "../../../src/lib/auth";
import type {
  extraireTokenSession as ExtraireTokenSessionFn,
  verifierSessionRequete as VerifierSessionRequeteFn,
} from "../../../gateway/auth-check";

// Exercises `gateway/auth-check.ts` against a dedicated Postgres database —
// never the shared development database. Same pattern as
// `tests/unit/auth.test.ts` (WP02), a separate database name ("lane_e") to
// avoid colliding with other concurrently-tested lanes.
const testDatabaseUrl =
  process.env.GATEWAY_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_e";

let prisma: PrismaClient;
let creerCompte: typeof CreerCompteFn;
let creerSession: typeof CreerSessionFn;
let SESSION_COOKIE_NAME: typeof SessionCookieNameConst;
let extraireTokenSession: typeof ExtraireTokenSessionFn;
let verifierSessionRequete: typeof VerifierSessionRequeteFn;

function requeteAvecCookie(cookieHeader: string | undefined): Pick<IncomingMessage, "headers"> {
  return { headers: { cookie: cookieHeader } };
}

beforeAll(async () => {
  // Materialize the current schema into the throwaway test database
  // (idempotent — no-op if already up to date).
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  // Set the env var before importing the shared client singleton (via
  // src/lib/auth.ts -> src/lib/db.ts) so PrismaClient points at the test
  // database instead of the development one.
  process.env.DATABASE_URL = testDatabaseUrl;

  ({ creerCompte, creerSession, SESSION_COOKIE_NAME } = await import(
    "../../../src/lib/auth"
  ));
  ({ extraireTokenSession, verifierSessionRequete } = await import(
    "../../../gateway/auth-check"
  ));
  ({ prisma } = await import("../../../src/lib/db"));
});

afterEach(async () => {
  // Utilisateur -> Session is onDelete: Cascade, so this clears both.
  await prisma.utilisateur.deleteMany();
});

afterAll(async () => {
  await prisma?.$disconnect();
});

describe("extraireTokenSession", () => {
  it("retourne null quand le header Cookie est absent", () => {
    expect(extraireTokenSession(undefined)).toBeNull();
  });

  it("retourne null quand le cookie de session n'est pas présent", () => {
    expect(extraireTokenSession("autre_cookie=valeur")).toBeNull();
  });

  it("extrait le token quand le cookie de session est seul", () => {
    expect(extraireTokenSession(`${SESSION_COOKIE_NAME}=abc123`)).toBe(
      "abc123"
    );
  });

  it("extrait le token parmi plusieurs cookies", () => {
    expect(
      extraireTokenSession(`foo=bar; ${SESSION_COOKIE_NAME}=abc123; baz=qux`)
    ).toBe("abc123");
  });
});

describe("verifierSessionRequete", () => {
  it("retourne null quand aucun cookie n'est fourni", async () => {
    const resultat = await verifierSessionRequete(requeteAvecCookie(undefined));
    expect(resultat).toBeNull();
  });

  it("retourne null quand le token ne correspond à aucune session", async () => {
    const resultat = await verifierSessionRequete(
      requeteAvecCookie(`${SESSION_COOKIE_NAME}=token-inexistant`)
    );
    expect(resultat).toBeNull();
  });

  it("retourne l'utilisateurId pour une session valide", async () => {
    const utilisateur = await creerCompte(
      "utilisateur.passerelle",
      "mot-de-passe-1"
    );
    const { token } = await creerSession(utilisateur.id);

    const resultat = await verifierSessionRequete(
      requeteAvecCookie(`${SESSION_COOKIE_NAME}=${token}`)
    );
    expect(resultat).toBe(utilisateur.id);
  });

  it("retourne null pour une session expirée", async () => {
    const utilisateur = await creerCompte(
      "utilisateur.expire",
      "mot-de-passe-1"
    );
    const { token } = await creerSession(utilisateur.id);
    // Force l'expiration directement en base plutôt que d'attendre 7 jours.
    await prisma.session.update({
      where: { token },
      data: { expireLe: new Date(Date.now() - 1000) },
    });

    const resultat = await verifierSessionRequete(
      requeteAvecCookie(`${SESSION_COOKIE_NAME}=${token}`)
    );
    expect(resultat).toBeNull();
  });
});
