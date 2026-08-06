import { execSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";

// Executable proof of SC-001 (0% cross-account data leakage) for
// gateway-multitenant-loadbalancing-01KZ91KN/WP04 (T019).
//
// Two independent test utilisateurs (A and B) are created, each with their
// own candidatures/entretiens. Every one of the 14 functions listed in
// WP04's exact scope (7 in candidature-service.ts, T015; 7 in
// dashboard-service.ts, T016) is exercised at least once with utilisateur
// A's id against a resource that belongs to utilisateur B, and the result
// must always be "not found" / empty / excluded — never B's data. Several
// entretien-service.ts functions are covered too (scoped here as part of
// WP04 even though outside its literal T015/T016 function list — see
// WP04's Activity Log for why), since the entretiens API routes WP04 owns
// depend on them for the same guarantee (FR-003, FR-004).
//
// Runs against a dedicated Postgres database — never the development
// database. `prisma/schema.prisma` targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01).

const testDatabaseUrl =
  process.env.ISOLATION_MULTITENANT_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_isolation_multitenant";

let prisma: PrismaClient;

let creerCandidature: typeof import("../../src/lib/candidature-service").creerCandidature;
let mettreAJourCandidature: typeof import("../../src/lib/candidature-service").mettreAJourCandidature;
let changerStatut: typeof import("../../src/lib/candidature-service").changerStatut;
let archiverCandidature: typeof import("../../src/lib/candidature-service").archiverCandidature;
let desarchiverCandidature: typeof import("../../src/lib/candidature-service").desarchiverCandidature;
let listerCandidatures: typeof import("../../src/lib/candidature-service").listerCandidatures;
let obtenirCandidatureDetail: typeof import("../../src/lib/candidature-service").obtenirCandidatureDetail;
let NotFoundError: typeof import("../../src/lib/candidature-service").NotFoundError;

let compterCandidaturesActives: typeof import("../../src/lib/dashboard-service").compterCandidaturesActives;
let calculerTauxReponse: typeof import("../../src/lib/dashboard-service").calculerTauxReponse;
let compterEntretiensCetteSemaine: typeof import("../../src/lib/dashboard-service").compterEntretiensCetteSemaine;
let listerCandidaturesARelancer: typeof import("../../src/lib/dashboard-service").listerCandidaturesARelancer;
let listerEntretiensDuJour: typeof import("../../src/lib/dashboard-service").listerEntretiensDuJour;
let obtenirVueAujourdhui: typeof import("../../src/lib/dashboard-service").obtenirVueAujourdhui;
let obtenirTableauDeBord: typeof import("../../src/lib/dashboard-service").obtenirTableauDeBord;

let creerEntretien: typeof import("../../src/lib/entretien-service").creerEntretien;
let listerEntretiensAVenir: typeof import("../../src/lib/entretien-service").listerEntretiensAVenir;
let listerEntretiensPourCandidature: typeof import("../../src/lib/entretien-service").listerEntretiensPourCandidature;
let modifierEntretien: typeof import("../../src/lib/entretien-service").modifierEntretien;
let supprimerEntretien: typeof import("../../src/lib/entretien-service").supprimerEntretien;

let utilisateurA: string;
let utilisateurB: string;

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  ({ prisma } = await import("../../src/lib/db"));
  ({
    creerCandidature,
    mettreAJourCandidature,
    changerStatut,
    archiverCandidature,
    desarchiverCandidature,
    listerCandidatures,
    obtenirCandidatureDetail,
    NotFoundError,
  } = await import("../../src/lib/candidature-service"));
  ({
    compterCandidaturesActives,
    calculerTauxReponse,
    compterEntretiensCetteSemaine,
    listerCandidaturesARelancer,
    listerEntretiensDuJour,
    obtenirVueAujourdhui,
    obtenirTableauDeBord,
  } = await import("../../src/lib/dashboard-service"));
  ({
    creerEntretien,
    listerEntretiensAVenir,
    listerEntretiensPourCandidature,
    modifierEntretien,
    supprimerEntretien,
  } = await import("../../src/lib/entretien-service"));
});

// Each test starts from two freshly-created utilisateurs so cross-test
// pollution can never mask a leak (Utilisateur -> Candidature is
// onDelete: Cascade, so wiping utilisateurs wipes everything they own).
beforeEach(async () => {
  // StatutHistorique/Entretien don't cascade from Utilisateur (only
  // Candidature does) — clear them first to avoid a foreign key violation.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();

  const a = await prisma.utilisateur.create({
    data: {
      identifiant: `utilisateur-a-${Date.now()}-${Math.random()}@jobtrack.local`,
      motDePasseHash: "n/a",
      motDePasseSel: "n/a",
    },
  });
  const b = await prisma.utilisateur.create({
    data: {
      identifiant: `utilisateur-b-${Date.now()}-${Math.random()}@jobtrack.local`,
      motDePasseHash: "n/a",
      motDePasseSel: "n/a",
    },
  });
  utilisateurA = a.id;
  utilisateurB = b.id;
});

afterAll(async () => {
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();
  await prisma.$disconnect();
});

// ---------------------------------------------------------------------------
// candidature-service.ts — T015's 7 functions
// ---------------------------------------------------------------------------

describe("creerCandidature — isolation", () => {
  it("attaches the created row to the caller's utilisateurId, never a guessable/other one", async () => {
    const candidature = await creerCandidature(utilisateurA, {
      entreprise: "A-Corp",
      poste: "Dev",
    });

    const brut = await prisma.candidature.findUniqueOrThrow({ where: { id: candidature.id } });
    expect(brut.utilisateurId).toBe(utilisateurA);

    // Never visible to B.
    const listeB = await listerCandidatures(utilisateurB);
    expect(listeB.some((c) => c.id === candidature.id)).toBe(false);
  });
});

describe("mettreAJourCandidature — isolation", () => {
  it("returns not-found and leaves the row untouched when B targets A's candidature id", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "A-Update-Corp",
      poste: "Dev",
    });

    await expect(
      mettreAJourCandidature(utilisateurB, candidatureA.id, { entreprise: "Hijacked" })
    ).rejects.toThrow(NotFoundError);

    const encoreA = await obtenirCandidatureDetail(utilisateurA, candidatureA.id);
    expect(encoreA.entreprise).toBe("A-Update-Corp");
  });
});

describe("changerStatut — isolation", () => {
  it("returns not-found and leaves statutActif untouched when B targets A's candidature id", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "A-Statut-Corp",
      poste: "Dev",
    });

    await expect(
      changerStatut(utilisateurB, candidatureA.id, "REFUSE")
    ).rejects.toThrow(NotFoundError);

    const encoreA = await obtenirCandidatureDetail(utilisateurA, candidatureA.id);
    expect(encoreA.statutActif).toBe("CANDIDATURE_ENVOYEE");
    expect(encoreA.historique).toHaveLength(1);
  });
});

describe("archiverCandidature / desarchiverCandidature — isolation", () => {
  it("returns not-found and leaves archivee untouched when B archives A's candidature id", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "A-Archive-Corp",
      poste: "Dev",
    });

    await expect(archiverCandidature(utilisateurB, candidatureA.id)).rejects.toThrow(
      NotFoundError
    );

    const encoreA = await obtenirCandidatureDetail(utilisateurA, candidatureA.id);
    expect(encoreA.archivee).toBe(false);
  });

  it("returns not-found when B unarchives A's already-archived candidature id", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "A-Unarchive-Corp",
      poste: "Dev",
    });
    await archiverCandidature(utilisateurA, candidatureA.id);

    await expect(desarchiverCandidature(utilisateurB, candidatureA.id)).rejects.toThrow(
      NotFoundError
    );

    const encoreA = await obtenirCandidatureDetail(utilisateurA, candidatureA.id);
    expect(encoreA.archivee).toBe(true);
  });
});

describe("listerCandidatures — isolation", () => {
  it("never returns B's candidatures to A, even with identical matching statut/archivee filters", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "A-List-Corp",
      poste: "Dev",
    });
    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "B-List-Corp",
      poste: "Dev",
    });
    // Same statut/archivee state for both — a filter-only bug (forgetting
    // utilisateurId while keeping the existing `archivee` filter) would
    // still let this test slip through, which is exactly why both rows
    // exist with matching attributes.

    const listeA = await listerCandidatures(utilisateurA);
    expect(listeA.map((c) => c.id)).toContain(candidatureA.id);
    expect(listeA.map((c) => c.id)).not.toContain(candidatureB.id);

    const listeAFiltree = await listerCandidatures(utilisateurA, { archivee: false });
    expect(listeAFiltree.map((c) => c.id)).toContain(candidatureA.id);
    expect(listeAFiltree.map((c) => c.id)).not.toContain(candidatureB.id);

    const listeB = await listerCandidatures(utilisateurB);
    expect(listeB.map((c) => c.id)).toContain(candidatureB.id);
    expect(listeB.map((c) => c.id)).not.toContain(candidatureA.id);
  });
});

describe("obtenirCandidatureDetail — isolation", () => {
  it("throws not-found (never B's data) when B requests A's candidature id", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "A-Detail-Corp",
      poste: "Dev",
    });

    await expect(
      obtenirCandidatureDetail(utilisateurB, candidatureA.id)
    ).rejects.toThrow(NotFoundError);
  });
});

// ---------------------------------------------------------------------------
// dashboard-service.ts — T016's 7 functions
// ---------------------------------------------------------------------------

describe("compterCandidaturesActives — isolation", () => {
  it("only counts the caller's own active candidatures", async () => {
    await creerCandidature(utilisateurA, { entreprise: "A1", poste: "Dev" });
    await creerCandidature(utilisateurA, { entreprise: "A2", poste: "Dev" });
    await creerCandidature(utilisateurB, { entreprise: "B1", poste: "Dev" });
    await creerCandidature(utilisateurB, { entreprise: "B2", poste: "Dev" });
    await creerCandidature(utilisateurB, { entreprise: "B3", poste: "Dev" });

    expect(await compterCandidaturesActives(utilisateurA)).toBe(2);
    expect(await compterCandidaturesActives(utilisateurB)).toBe(3);
  });
});

describe("calculerTauxReponse — isolation", () => {
  it("only aggregates the caller's own candidatures for the denominateur/numerateur", async () => {
    const a1 = await creerCandidature(utilisateurA, { entreprise: "TauxA1", poste: "Dev" });
    await changerStatut(utilisateurA, a1.id, "REPONSE_RECUE");

    // B has 3 responded candidatures — if A's calculation ever leaked B's
    // rows, this would push A's numerateur/denominateur up.
    for (const nom of ["TauxB1", "TauxB2", "TauxB3"]) {
      const b = await creerCandidature(utilisateurB, { entreprise: nom, poste: "Dev" });
      await changerStatut(utilisateurB, b.id, "REPONSE_RECUE");
    }

    // Captured only now (after every row exists) — calculerTauxReponse
    // falls back to `creeLe` when `dateCandidature` is null, and `creeLe`
    // is assigned at insert time, so a `maintenant` captured before the
    // inserts above could sit slightly before the rows it's meant to
    // include (excluding them via the `dateRef <= maintenant` bound and
    // making this test flaky) — nothing to do with isolation itself.
    const maintenant = new Date();

    const resultatA = await calculerTauxReponse(utilisateurA, 30, maintenant);
    expect(resultatA.denominateur).toBe(1);
    expect(resultatA.numerateur).toBe(1);

    const resultatB = await calculerTauxReponse(utilisateurB, 30, maintenant);
    expect(resultatB.denominateur).toBe(3);
    expect(resultatB.numerateur).toBe(3);
  });
});

describe("compterEntretiensCetteSemaine — isolation", () => {
  it("excludes B's entretiens from A's count even when scheduled the same week", async () => {
    const maintenant = new Date();
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "SemaineA",
      poste: "Dev",
    });
    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "SemaineB",
      poste: "Dev",
    });

    await creerEntretien(utilisateurA, {
      candidatureId: candidatureA.id,
      dateHeure: maintenant,
      mode: "VISIO",
      lien: "https://meet.example.com/a",
    });
    await creerEntretien(utilisateurB, {
      candidatureId: candidatureB.id,
      dateHeure: maintenant,
      mode: "VISIO",
      lien: "https://meet.example.com/b",
    });

    expect(await compterEntretiensCetteSemaine(utilisateurA, maintenant)).toBe(1);
    expect(await compterEntretiensCetteSemaine(utilisateurB, maintenant)).toBe(1);
  });
});

describe("listerCandidaturesARelancer — isolation", () => {
  it("never surfaces B's stale candidature to A, even though it matches the same relance criteria", async () => {
    const onzeJoursMs = 11 * 24 * 60 * 60 * 1000;

    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "RelancerA",
      poste: "Dev",
    });
    await prisma.statutHistorique.updateMany({
      where: { candidatureId: candidatureA.id },
      data: { changeLe: new Date(Date.now() - onzeJoursMs) },
    });

    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "RelancerB",
      poste: "Dev",
    });
    await prisma.statutHistorique.updateMany({
      where: { candidatureId: candidatureB.id },
      data: { changeLe: new Date(Date.now() - onzeJoursMs) },
    });

    const listeA = await listerCandidaturesARelancer(utilisateurA);
    expect(listeA.map((c) => c.id)).toEqual([candidatureA.id]);

    const listeB = await listerCandidaturesARelancer(utilisateurB);
    expect(listeB.map((c) => c.id)).toEqual([candidatureB.id]);
  });
});

describe("listerEntretiensDuJour — isolation", () => {
  it("never surfaces B's entretien today to A", async () => {
    const maintenant = new Date();
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "AujourdhuiA",
      poste: "Dev",
    });
    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "AujourdhuiB",
      poste: "Dev",
    });

    await creerEntretien(utilisateurA, {
      candidatureId: candidatureA.id,
      dateHeure: maintenant,
      mode: "VISIO",
      lien: "https://meet.example.com/a-today",
    });
    await creerEntretien(utilisateurB, {
      candidatureId: candidatureB.id,
      dateHeure: maintenant,
      mode: "VISIO",
      lien: "https://meet.example.com/b-today",
    });

    const entretiensA = await listerEntretiensDuJour(utilisateurA, maintenant);
    expect(entretiensA).toHaveLength(1);
    expect(entretiensA[0].candidatureId).toBe(candidatureA.id);

    const entretiensB = await listerEntretiensDuJour(utilisateurB, maintenant);
    expect(entretiensB).toHaveLength(1);
    expect(entretiensB[0].candidatureId).toBe(candidatureB.id);
  });
});

describe("obtenirVueAujourdhui — isolation", () => {
  it("propagates utilisateurId to both internal calls (relance + entretiens du jour), never mixing accounts", async () => {
    const maintenant = new Date();
    const onzeJoursMs = 11 * 24 * 60 * 60 * 1000;

    // Two separate candidatures per utilisateur: `creerEntretien` (called
    // below) unconditionally moves a candidature's statutActif to
    // ENTRETIEN_PLANIFIE (FR-004, existing business logic, unrelated to
    // this WP) — a candidature used for the "entretien aujourd'hui" case
    // would no longer be CANDIDATURE_ENVOYEE, so it would never qualify
    // for the separate "à relancer" case. Keeping them apart lets this
    // test check both signals independently.
    const relanceA = await creerCandidature(utilisateurA, {
      entreprise: "RelanceVueA",
      poste: "Dev",
    });
    await prisma.statutHistorique.updateMany({
      where: { candidatureId: relanceA.id },
      data: { changeLe: new Date(Date.now() - onzeJoursMs) },
    });

    const entretienCandidatureA = await creerCandidature(utilisateurA, {
      entreprise: "EntretienVueA",
      poste: "Dev",
    });
    await creerEntretien(utilisateurA, {
      candidatureId: entretienCandidatureA.id,
      dateHeure: maintenant,
      mode: "VISIO",
      lien: "https://meet.example.com/vue-a",
    });

    const relanceB = await creerCandidature(utilisateurB, {
      entreprise: "RelanceVueB",
      poste: "Dev",
    });
    await prisma.statutHistorique.updateMany({
      where: { candidatureId: relanceB.id },
      data: { changeLe: new Date(Date.now() - onzeJoursMs) },
    });

    const entretienCandidatureB = await creerCandidature(utilisateurB, {
      entreprise: "EntretienVueB",
      poste: "Dev",
    });
    await creerEntretien(utilisateurB, {
      candidatureId: entretienCandidatureB.id,
      dateHeure: maintenant,
      mode: "VISIO",
      lien: "https://meet.example.com/vue-b",
    });

    const vueA = await obtenirVueAujourdhui(utilisateurA, maintenant);
    expect(vueA.candidaturesARelancer.map((c) => c.id)).toEqual([relanceA.id]);
    expect(vueA.entretiensDuJour.map((e) => e.candidatureId)).toEqual([
      entretienCandidatureA.id,
    ]);
  });
});

describe("obtenirTableauDeBord — isolation", () => {
  it("propagates utilisateurId to every composed calculation, end to end", async () => {
    // B has significantly more data than A across every dimension — if any
    // internal call inside obtenirTableauDeBord forgot to forward
    // utilisateurId, A's numbers would be inflated by B's data.
    await creerCandidature(utilisateurA, { entreprise: "TableauA1", poste: "Dev" });

    for (const nom of ["TableauB1", "TableauB2", "TableauB3", "TableauB4"]) {
      const b = await creerCandidature(utilisateurB, { entreprise: nom, poste: "Dev" });
      await creerEntretien(utilisateurB, {
        candidatureId: b.id,
        dateHeure: new Date(),
        mode: "VISIO",
        lien: "https://meet.example.com/b",
      });
    }

    const tableauA = await obtenirTableauDeBord(utilisateurA, 30);
    expect(tableauA.candidaturesActives).toBe(1);
    expect(tableauA.tauxReponse.denominateur).toBe(1);
    expect(tableauA.entretiensCetteSemaine).toBe(0);
    expect(tableauA.aujourdhui.entretiensDuJour).toHaveLength(0);

    const tableauB = await obtenirTableauDeBord(utilisateurB, 30);
    expect(tableauB.candidaturesActives).toBe(4);
    expect(tableauB.tauxReponse.denominateur).toBe(4);
    expect(tableauB.entretiensCetteSemaine).toBe(4);
  });
});

// ---------------------------------------------------------------------------
// entretien-service.ts — scoped as part of WP04 alongside the entretiens API
// routes it backs (see WP04's Activity Log). Not in the literal T015/T016
// function list, but covered here for the same SC-001 guarantee.
// ---------------------------------------------------------------------------

describe("entretien-service.ts — isolation (WP04 scope extension)", () => {
  it("creerEntretien refuses to attach an entretien to a candidature owned by another utilisateur", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "EntretienCreerA",
      poste: "Dev",
    });

    await expect(
      creerEntretien(utilisateurB, {
        candidatureId: candidatureA.id,
        dateHeure: new Date("2099-01-01T10:00:00.000Z"),
        mode: "VISIO",
        lien: "https://meet.example.com/hijack",
      })
    ).rejects.toThrow();

    const detail = await listerEntretiensPourCandidature(utilisateurA, candidatureA.id);
    expect(detail).toHaveLength(0);
  });

  it("listerEntretiensAVenir never returns B's upcoming entretiens to A", async () => {
    const candidatureA = await creerCandidature(utilisateurA, {
      entreprise: "AVenirA",
      poste: "Dev",
    });
    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "AVenirB",
      poste: "Dev",
    });

    await creerEntretien(utilisateurA, {
      candidatureId: candidatureA.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/a-avenir",
    });
    await creerEntretien(utilisateurB, {
      candidatureId: candidatureB.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/b-avenir",
    });

    const aVenirA = await listerEntretiensAVenir(utilisateurA);
    expect(aVenirA).toHaveLength(1);
    expect(aVenirA[0].candidatureId).toBe(candidatureA.id);
  });

  it("listerEntretiensPourCandidature returns empty (never B's rows) when A queries B's candidatureId", async () => {
    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "PourCandidatureB",
      poste: "Dev",
    });
    await creerEntretien(utilisateurB, {
      candidatureId: candidatureB.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/b-detail",
    });

    const resultat = await listerEntretiensPourCandidature(utilisateurA, candidatureB.id);
    expect(resultat).toHaveLength(0);
  });

  it("modifierEntretien and supprimerEntretien both refuse to touch B's entretien when called as A", async () => {
    const candidatureB = await creerCandidature(utilisateurB, {
      entreprise: "ModifSupprB",
      poste: "Dev",
    });
    const entretienB = await creerEntretien(utilisateurB, {
      candidatureId: candidatureB.id,
      dateHeure: new Date("2099-01-01T10:00:00.000Z"),
      mode: "VISIO",
      lien: "https://meet.example.com/b-modif",
    });

    await expect(
      modifierEntretien(utilisateurA, entretienB.id, {
        dateHeure: new Date("2099-06-01T10:00:00.000Z"),
      })
    ).rejects.toThrow();
    await expect(supprimerEntretien(utilisateurA, entretienB.id)).rejects.toThrow();

    // Untouched — still there with the original date, owned by B.
    const encore = await listerEntretiensPourCandidature(utilisateurB, candidatureB.id);
    expect(encore).toHaveLength(1);
    expect(encore[0].dateHeure.toISOString()).toBe("2099-01-01T10:00:00.000Z");
  });
});
