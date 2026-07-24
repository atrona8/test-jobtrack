import { PrismaClient } from "@prisma/client";

// Standard Prisma + Next.js singleton pattern: caches the client on
// globalThis so hot-reloading in `next dev` does not spawn a new
// PrismaClient (and a new SQLite connection) on every module reload.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
