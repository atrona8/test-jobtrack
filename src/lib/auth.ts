import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { Utilisateur } from "@prisma/client";
import { prisma } from "@/lib/db";

// ---------------------------------------------------------------------------
// Authentication core: password hashing, account creation, login, sessions.
//
// Pure Node `crypto` only — no bcrypt/argon2 dependency (see research.md
// Décision 4). None of these functions ever log or return `motDePasse`,
// `motDePasseHash`, or `motDePasseSel` in the clear: treat them as secrets
// end to end.
// ---------------------------------------------------------------------------

// `util.promisify(scrypt)` resolves to the 3-arg (no-options) overload's
// type only — @types/node does not tag the options+callback overload for
// promisify inference. Wrapping it by hand keeps the options overload and
// its typing.
function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options: ScryptOptions
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(derivedKey);
    });
  });
}

// Name used for the session cookie by the 3 API routes (register/login set
// it, logout clears it). Kept here so the routes never hardcode it twice.
export const SESSION_COOKIE_NAME = "jobtrack_session";

// Node's own default cost factor (N=16384) — explicitly spelled out rather
// than left implicit, so a future edit cannot silently weaken it. r/p are
// scrypt's standard companion defaults.
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

export class IdentifiantDejaUtiliseError extends Error {
  constructor(message = "Cet identifiant est déjà utilisé.") {
    super(message);
    this.name = "IdentifiantDejaUtiliseError";
  }
}

function normaliserIdentifiant(identifiant: string): string {
  return identifiant.trim().toLowerCase();
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Derives a scrypt hash for `motDePasse` against a freshly generated random
 * salt. Returns both as hex strings — callers persist them side by side
 * (`Utilisateur.motDePasseHash` / `Utilisateur.motDePasseSel`).
 */
export async function hacherMotDePasse(
  motDePasse: string
): Promise<{ hash: string; sel: string }> {
  const sel = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(motDePasse, sel, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return { hash: derivedKey.toString("hex"), sel };
}

/**
 * Recomputes the scrypt hash for `motDePasse` with the given salt and
 * compares it against `hash` in constant time (`timingSafeEqual`, never
 * `===` on the buffers) to avoid leaking information through comparison
 * timing.
 */
export async function verifierMotDePasse(
  motDePasse: string,
  hash: string,
  sel: string
): Promise<boolean> {
  const hashBuffer = Buffer.from(hash, "hex");
  const derivedKey = await scryptAsync(motDePasse, sel, hashBuffer.length, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  if (derivedKey.length !== hashBuffer.length) {
    return false;
  }
  return timingSafeEqual(derivedKey, hashBuffer);
}

// A fixed, non-secret salt/hash pair of the correct byte lengths, used only
// to make `authentifier` perform a scrypt derivation on the "unknown
// identifiant" path too — so that path and the "wrong password" path take a
// comparable amount of time, on top of already returning the identical
// result. The values themselves are never compared against anything real.
const DUMMY_SEL = "0".repeat(32);
const DUMMY_HASH = "0".repeat(SCRYPT_KEYLEN * 2);

/**
 * Creates an `Utilisateur` row. `identifiant` is trimmed and lower-cased
 * before the uniqueness check and before being persisted, so `Test@X` and
 * `test@x` are treated as the same account. Throws
 * `IdentifiantDejaUtiliseError` if the (normalized) identifiant is already
 * taken.
 */
export async function creerCompte(
  identifiant: string,
  motDePasse: string
): Promise<Utilisateur> {
  const identifiantNormalise = normaliserIdentifiant(identifiant);

  const existant = await prisma.utilisateur.findUnique({
    where: { identifiant: identifiantNormalise },
  });
  if (existant) {
    throw new IdentifiantDejaUtiliseError();
  }

  const { hash, sel } = await hacherMotDePasse(motDePasse);

  try {
    return await prisma.utilisateur.create({
      data: {
        identifiant: identifiantNormalise,
        motDePasseHash: hash,
        motDePasseSel: sel,
      },
    });
  } catch (error) {
    // Race: another request created the same identifiant between the check
    // above and this insert. Surface it the same way as the pre-check.
    if (isUniqueConstraintError(error)) {
      throw new IdentifiantDejaUtiliseError();
    }
    throw error;
  }
}

/**
 * Verifies `identifiant`/`motDePasse`. Returns the matching `Utilisateur` on
 * success, or `null` for both "identifiant inconnu" and "mot de passe
 * incorrect" — the exact same return path for both, so callers can never
 * accidentally differentiate the two in a response or a log.
 */
export async function authentifier(
  identifiant: string,
  motDePasse: string
): Promise<Utilisateur | null> {
  const identifiantNormalise = normaliserIdentifiant(identifiant);

  const utilisateur = await prisma.utilisateur.findUnique({
    where: { identifiant: identifiantNormalise },
  });

  if (!utilisateur) {
    await verifierMotDePasse(motDePasse, DUMMY_HASH, DUMMY_SEL);
    return null;
  }

  const motDePasseValide = await verifierMotDePasse(
    motDePasse,
    utilisateur.motDePasseHash,
    utilisateur.motDePasseSel
  );
  if (!motDePasseValide) {
    return null;
  }

  return utilisateur;
}

/**
 * Creates a new session row for `utilisateurId` with an opaque random token
 * (never derived from predictable data like the id or a timestamp alone)
 * and a 7-day expiration.
 */
export async function creerSession(
  utilisateurId: string
): Promise<{ token: string; expireLe: Date }> {
  const token = randomBytes(32).toString("hex");
  const expireLe = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({
    data: { token, utilisateurId, expireLe },
  });
  return { token, expireLe };
}

/**
 * Looks up the session by token. Returns `null` if the token does not exist
 * or the session has expired (even though the row is still there); returns
 * the associated `Utilisateur` otherwise.
 */
export async function validerSession(
  token: string
): Promise<Utilisateur | null> {
  const session = await prisma.session.findUnique({
    where: { token },
    include: { utilisateur: true },
  });
  if (!session) {
    return null;
  }
  if (session.expireLe.getTime() <= Date.now()) {
    return null;
  }
  return session.utilisateur;
}

/**
 * Deletes the session row for `token`, if any. A no-op (not an error) when
 * the token does not correspond to an existing session — logout must stay
 * idempotent.
 */
export async function invaliderSession(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { token } });
}
