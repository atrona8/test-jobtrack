import { execSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type {
  IdentifiantDejaUtiliseError as IdentifiantDejaUtiliseErrorType,
  authentifier as AuthentifierFn,
  creerCompte as CreerCompteFn,
  creerSession as CreerSessionFn,
  hacherMotDePasse as HacherMotDePasseFn,
  invaliderSession as InvaliderSessionFn,
  validerSession as ValiderSessionFn,
  verifierMotDePasse as VerifierMotDePasseFn,
} from "../../src/lib/auth";

// Exercises src/lib/auth.ts directly (no HTTP layer), against a dedicated
// Postgres database — never the shared development database. Unlike the
// SQLite-backed tests elsewhere in this suite (candidature-service.test.ts
// etc.), `prisma/schema.prisma` now targets `postgresql` only (WP01), so
// this suite talks to a real Postgres instance. Point it at a different
// database than the dev one via AUTH_TEST_DATABASE_URL if the default
// (a local docker Postgres on :5434, database name suffixed "lane_b" to
// avoid colliding with other concurrently-tested lanes) does not apply to
// your environment.
const testDatabaseUrl =
  process.env.AUTH_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_b";

let prisma: PrismaClient;
let hacherMotDePasse: typeof HacherMotDePasseFn;
let verifierMotDePasse: typeof VerifierMotDePasseFn;
let creerCompte: typeof CreerCompteFn;
let authentifier: typeof AuthentifierFn;
let creerSession: typeof CreerSessionFn;
let validerSession: typeof ValiderSessionFn;
let invaliderSession: typeof InvaliderSessionFn;
let IdentifiantDejaUtiliseError: typeof IdentifiantDejaUtiliseErrorType;

beforeAll(async () => {
  // Materialize the current schema into the throwaway test database
  // (idempotent — no-op if already up to date).
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  // Set the env var before importing the shared client singleton so the
  // PrismaClient constructed inside src/lib/db.ts points at the test
  // database instead of the development one.
  process.env.DATABASE_URL = testDatabaseUrl;

  ({
    hacherMotDePasse,
    verifierMotDePasse,
    creerCompte,
    authentifier,
    creerSession,
    validerSession,
    invaliderSession,
    IdentifiantDejaUtiliseError,
  } = await import("../../src/lib/auth"));
  ({ prisma } = await import("../../src/lib/db"));
});

afterEach(async () => {
  // Utilisateur -> Session is onDelete: Cascade, so this clears both.
  await prisma.utilisateur.deleteMany();
});

afterAll(async () => {
  await prisma?.$disconnect();
});

describe("hacherMotDePasse / verifierMotDePasse", () => {
  it("verifies successfully when the same password is checked against its own hash", async () => {
    const { hash, sel } = await hacherMotDePasse("un-mot-de-passe-solide");
    await expect(
      verifierMotDePasse("un-mot-de-passe-solide", hash, sel)
    ).resolves.toBe(true);
  });

  it("fails verification when a different password is checked against the hash", async () => {
    const { hash, sel } = await hacherMotDePasse("un-mot-de-passe-solide");
    await expect(
      verifierMotDePasse("un-autre-mot-de-passe", hash, sel)
    ).resolves.toBe(false);
  });

  it("produces a different salt and hash across two hashings of the same password", async () => {
    const first = await hacherMotDePasse("meme-mot-de-passe");
    const second = await hacherMotDePasse("meme-mot-de-passe");
    expect(first.sel).not.toBe(second.sel);
    expect(first.hash).not.toBe(second.hash);
  });
});

describe("creerCompte", () => {
  it("creates an account successfully", async () => {
    const utilisateur = await creerCompte("nouvel.utilisateur", "mot-de-passe-1");
    expect(utilisateur.identifiant).toBe("nouvel.utilisateur");
    expect(utilisateur.id).toBeTruthy();
  });

  it("normalizes the identifiant to lowercase on creation", async () => {
    const utilisateur = await creerCompte("MonIdentifiant@Exemple", "mot-de-passe-1");
    expect(utilisateur.identifiant).toBe("monidentifiant@exemple");
  });

  it("rejects a duplicate identifiant, case-insensitively", async () => {
    await creerCompte("Test@X", "mot-de-passe-1");
    await expect(creerCompte("test@x", "mot-de-passe-2")).rejects.toThrow(
      IdentifiantDejaUtiliseError
    );
  });
});

describe("authentifier", () => {
  it("succeeds with the correct identifiant/motDePasse pair", async () => {
    await creerCompte("utilisateur.valide", "bon-mot-de-passe");
    const utilisateur = await authentifier("utilisateur.valide", "bon-mot-de-passe");
    expect(utilisateur?.identifiant).toBe("utilisateur.valide");
  });

  it("returns null for an unknown identifiant, and the same null for a wrong password", async () => {
    await creerCompte("utilisateur.connu", "bon-mot-de-passe");

    const resultatIdentifiantInconnu = await authentifier(
      "identifiant.jamais.cree",
      "peu.importe"
    );
    const resultatMotDePasseFaux = await authentifier(
      "utilisateur.connu",
      "mauvais-mot-de-passe"
    );

    expect(resultatIdentifiantInconnu).toBeNull();
    expect(resultatMotDePasseFaux).toBeNull();
    // Same return value in both cases — never differentiate the two.
    expect(resultatIdentifiantInconnu).toEqual(resultatMotDePasseFaux);
  });
});

describe("creerSession / validerSession", () => {
  it("a freshly created session validates successfully", async () => {
    const utilisateur = await creerCompte("utilisateur.session", "mot-de-passe-1");
    const { token } = await creerSession(utilisateur.id);

    const resolu = await validerSession(token);
    expect(resolu?.id).toBe(utilisateur.id);
  });

  it("returns null for an expired session even though the row still exists", async () => {
    const utilisateur = await creerCompte("utilisateur.expire", "mot-de-passe-1");
    const { token } = await creerSession(utilisateur.id);

    // Force expiration directly in the database, bypassing creerSession's
    // own TTL logic.
    await prisma.session.update({
      where: { token },
      data: { expireLe: new Date(Date.now() - 1000) },
    });

    await expect(validerSession(token)).resolves.toBeNull();
    // The row itself is still there — only validerSession treats it as gone.
    const stillThere = await prisma.session.findUnique({ where: { token } });
    expect(stillThere).not.toBeNull();
  });

  it("returns null for a token that does not exist", async () => {
    await expect(validerSession("token-inexistant")).resolves.toBeNull();
  });
});

describe("invaliderSession", () => {
  it("removes the session so a subsequent validerSession returns null", async () => {
    const utilisateur = await creerCompte("utilisateur.logout", "mot-de-passe-1");
    const { token } = await creerSession(utilisateur.id);

    await invaliderSession(token);

    await expect(validerSession(token)).resolves.toBeNull();
    const stillThere = await prisma.session.findUnique({ where: { token } });
    expect(stillThere).toBeNull();
  });

  it("is a no-op (does not throw) for a token that does not exist", async () => {
    await expect(invaliderSession("token-jamais-cree")).resolves.toBeUndefined();
  });
});
