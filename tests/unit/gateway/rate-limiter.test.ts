import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `gateway/rate-limiter.ts` reads its threshold/window from `gateway/config.ts`
// at module-load time (env-driven), so the env vars must be set before the
// module is imported. Both files are re-imported fresh (via `vi.resetModules`)
// in `beforeEach` so each test gets an isolated in-memory counter map and can
// safely override `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` per-test.
async function chargerRateLimiter(max: number, windowMs: number) {
  vi.resetModules();
  process.env.RATE_LIMIT_MAX = String(max);
  process.env.RATE_LIMIT_WINDOW_MS = String(windowMs);
  const module = await import("../../../gateway/rate-limiter");
  return module;
}

describe("verifierEtIncrementer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.RATE_LIMIT_WINDOW_MS;
  });

  it("autorise toujours les requêtes sous le seuil", async () => {
    const { verifierEtIncrementer } = await chargerRateLimiter(5, 60_000);

    expect(verifierEtIncrementer("cle-a")).toBe(true);
    expect(verifierEtIncrementer("cle-a")).toBe(true);
    expect(verifierEtIncrementer("cle-a")).toBe(true);
  });

  it("autorise la requête au seuil exact puis refuse la suivante", async () => {
    const { verifierEtIncrementer } = await chargerRateLimiter(3, 60_000);

    expect(verifierEtIncrementer("cle-b")).toBe(true); // 1
    expect(verifierEtIncrementer("cle-b")).toBe(true); // 2
    expect(verifierEtIncrementer("cle-b")).toBe(true); // 3 (seuil exact)
    expect(verifierEtIncrementer("cle-b")).toBe(false); // 4 : refusé
    // Refuser ne doit pas continuer à incrémenter au-delà du seuil.
    expect(verifierEtIncrementer("cle-b")).toBe(false);
  });

  it("réinitialise le compteur une fois la fenêtre dépassée", async () => {
    const { verifierEtIncrementer } = await chargerRateLimiter(2, 1_000);

    expect(verifierEtIncrementer("cle-c")).toBe(true);
    expect(verifierEtIncrementer("cle-c")).toBe(true);
    expect(verifierEtIncrementer("cle-c")).toBe(false);

    vi.advanceTimersByTime(1_001);

    expect(verifierEtIncrementer("cle-c")).toBe(true);
  });

  it("maintient des compteurs indépendants pour deux clés différentes", async () => {
    const { verifierEtIncrementer } = await chargerRateLimiter(1, 60_000);

    expect(verifierEtIncrementer("cle-d")).toBe(true);
    expect(verifierEtIncrementer("cle-d")).toBe(false);

    // Une autre clé n'est pas affectée par l'épuisement de "cle-d".
    expect(verifierEtIncrementer("cle-e")).toBe(true);
  });
});
