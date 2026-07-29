import path from "node:path";
import { PrismaClient } from "@prisma/client";

// Standard Prisma + Next.js singleton pattern: caches the client on
// globalThis so hot-reloading in `next dev` does not spawn a new
// PrismaClient (and a new SQLite connection) on every module reload.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// `prisma migrate`/`generate` resolve a relative `file:` URL from
// schema.prisma's directory (prisma/), but the query engine used by
// PrismaClient at runtime resolves the same string relative to
// process.cwd() instead — the two disagree on the bare DATABASE_URL value.
// Re-resolving it here against prisma/ (Next.js always runs with cwd =
// project root) keeps the Client consistent with the CLI and the actual
// file on disk, without hardcoding a machine-specific absolute path.
function resolveDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw?.startsWith("file:")) return raw;
  const schemaDir = path.join(process.cwd(), "prisma");
  return `file:${path.resolve(schemaDir, raw.slice("file:".length))}`;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ datasources: { db: { url: resolveDatabaseUrl() } } });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
