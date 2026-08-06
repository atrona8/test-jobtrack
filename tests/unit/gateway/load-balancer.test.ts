import { afterEach, describe, expect, it, vi } from "vitest";

// `gateway/load-balancer.ts` reads `APP_INSTANCE_URLS` from
// `gateway/config.ts` at module-load time (env-driven, comma-separated —
// same pattern as `tests/unit/gateway/rate-limiter.test.ts`), so the env
// var must be set before the module is imported. Re-imported fresh (via
// `vi.resetModules`) per test so each test gets an isolated in-memory
// registre and round-robin curseur.
//
// These tests exercise only the pure registre/round-robin logic
// (`selectionnerInstance`, `marquerIndisponible`, `marquerSaine`) — they
// never call `demarrerControleDeSante()`, which is the only part of this
// module that performs real network I/O (`fetch`). That function is
// exercised manually via `docker compose` (T031, quickstart.md Scénario 4),
// not here.
async function chargerLoadBalancer(urls: string[]) {
  vi.resetModules();
  process.env.APP_INSTANCE_URLS = urls.join(",");
  return import("../../../gateway/load-balancer");
}

describe("selectionnerInstance", () => {
  afterEach(() => {
    delete process.env.APP_INSTANCE_URLS;
  });

  it("distribue les 3 instances saines en round-robin cyclique strict", async () => {
    const { selectionnerInstance } = await chargerLoadBalancer([
      "http://app-1:3000",
      "http://app-2:3000",
      "http://app-3:3000",
    ]);

    const premierCycle = [
      selectionnerInstance(),
      selectionnerInstance(),
      selectionnerInstance(),
    ];

    // Les 3 URLs apparaissent exactement une fois chacune avant répétition.
    expect(new Set(premierCycle)).toEqual(
      new Set(["http://app-1:3000", "http://app-2:3000", "http://app-3:3000"])
    );
    expect(premierCycle).toHaveLength(3);

    // Le cycle suivant répète strictement le même ordre cyclique.
    const deuxiemeCycle = [
      selectionnerInstance(),
      selectionnerInstance(),
      selectionnerInstance(),
    ];
    expect(deuxiemeCycle).toEqual(premierCycle);
  });

  it("ne retourne plus jamais une instance marquée indisponible", async () => {
    const { selectionnerInstance, marquerIndisponible } =
      await chargerLoadBalancer([
        "http://app-1:3000",
        "http://app-2:3000",
        "http://app-3:3000",
      ]);

    marquerIndisponible("http://app-2:3000");

    // 6 appels successifs (deux cycles complets) ne doivent jamais
    // retourner l'instance indisponible.
    for (let i = 0; i < 6; i += 1) {
      expect(selectionnerInstance()).not.toBe("http://app-2:3000");
    }
  });

  it("retourne null quand toutes les instances sont indisponibles", async () => {
    const { selectionnerInstance, marquerIndisponible } =
      await chargerLoadBalancer(["http://app-1:3000", "http://app-2:3000"]);

    marquerIndisponible("http://app-1:3000");
    marquerIndisponible("http://app-2:3000");

    expect(selectionnerInstance()).toBeNull();
  });

  it("réintègre la rotation une instance remarquée saine", async () => {
    const { selectionnerInstance, marquerIndisponible, marquerSaine } =
      await chargerLoadBalancer(["http://app-1:3000", "http://app-2:3000"]);

    marquerIndisponible("http://app-1:3000");
    marquerIndisponible("http://app-2:3000");
    expect(selectionnerInstance()).toBeNull();

    marquerSaine("http://app-1:3000");

    expect(selectionnerInstance()).toBe("http://app-1:3000");
    // Toujours indisponible : le round-robin ne doit sélectionner qu'elle.
    expect(selectionnerInstance()).toBe("http://app-1:3000");
  });

  it("marquerIndisponible/marquerSaine sur une URL inconnue ne lève pas et n'affecte pas le registre", async () => {
    const { selectionnerInstance, marquerIndisponible, marquerSaine } =
      await chargerLoadBalancer(["http://app-1:3000"]);

    expect(() => marquerIndisponible("http://inconnu:9999")).not.toThrow();
    expect(() => marquerSaine("http://inconnu:9999")).not.toThrow();
    expect(selectionnerInstance()).toBe("http://app-1:3000");
  });
});
