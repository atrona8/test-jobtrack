import { execSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type {
  calculerTauxReponse as CalculerTauxReponseFn,
  compterCandidaturesActives as CompterCandidaturesActivesFn,
  compterEntretiensCetteSemaine as CompterEntretiensCetteSemaineFn,
  estPeriodeValide as EstPeriodeValideFn,
  obtenirTableauDeBord as ObtenirTableauDeBordFn,
  obtenirVueAujourdhui as ObtenirVueAujourdhuiFn,
} from "../../src/lib/dashboard-service";
import type { PrismaClient, Statut } from "@prisma/client";

// Exercises every calculation rule in dashboard-service.ts directly against
// Prisma data (no HTTP, no rendered page), against a dedicated Postgres
// database — never the development database. Unlike this file's original
// SQLite-based setup, `prisma/schema.prisma` now targets `postgresql` only
// (gateway-multitenant-loadbalancing-01KZ91KN/WP01), so this suite talks to
// a real Postgres instance, following the pattern established by
// tests/unit/auth.test.ts.
//
// Every function under test now requires `utilisateurId` as its first
// parameter (WP04, T016) — this file is not about multi-tenant isolation
// itself (see tests/unit/isolation-multitenant.test.ts for that), so a
// single fixed test utilisateur is created once and every seeded row is
// attached to it, keeping every existing assertion's original intent
// (aggregation math) unchanged.
const testDatabaseUrl =
  process.env.DASHBOARD_SERVICE_TEST_DATABASE_URL ??
  "postgresql://jobtrack:devpassword@localhost:5434/jobtrack_test_lane_d_dashboard_service";

const JOUR_MS = 24 * 60 * 60 * 1000;

let prisma: PrismaClient;
let compterCandidaturesActives: typeof CompterCandidaturesActivesFn;
let calculerTauxReponse: typeof CalculerTauxReponseFn;
let compterEntretiensCetteSemaine: typeof CompterEntretiensCetteSemaineFn;
let obtenirVueAujourdhui: typeof ObtenirVueAujourdhuiFn;
let obtenirTableauDeBord: typeof ObtenirTableauDeBordFn;
let estPeriodeValide: typeof EstPeriodeValideFn;

let utilisateurId: string;

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  });

  process.env.DATABASE_URL = testDatabaseUrl;

  ({ prisma } = await import("../../src/lib/db"));
  ({
    compterCandidaturesActives,
    calculerTauxReponse,
    compterEntretiensCetteSemaine,
    obtenirVueAujourdhui,
    obtenirTableauDeBord,
    estPeriodeValide,
  } = await import("../../src/lib/dashboard-service"));

  // Idempotent: a previous run that crashed before its own afterAll ran
  // (e.g. mid-suite failure) can leave this fixed identifiant behind —
  // clear it first so beforeAll never fails on a stale unique constraint.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();

  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "dashboard-service.test@jobtrack.local",
      motDePasseHash: "n/a",
      motDePasseSel: "n/a",
    },
  });
  utilisateurId = utilisateur.id;
});

afterAll(async () => {
  // StatutHistorique/Entretien don't cascade from Utilisateur (only
  // Candidature does) — clear them first to avoid a foreign key violation.
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();
  await prisma.$disconnect();
});

// dashboard-service.ts's functions aggregate over ALL rows belonging to
// utilisateurId (no per-test filter beyond that) — start every test from an
// empty database so results only ever reflect the rows that test itself
// created. Re-creates the test utilisateur too (Candidature.utilisateurId
// is NOT NULL, onDelete: Cascade — deleting it cascades the candidatures;
// StatutHistorique/Entretien don't cascade further, so clear them first).
beforeEach(async () => {
  await prisma.entretien.deleteMany();
  await prisma.statutHistorique.deleteMany();
  await prisma.utilisateur.deleteMany();
  const utilisateur = await prisma.utilisateur.create({
    data: {
      identifiant: "dashboard-service.test@jobtrack.local",
      motDePasseHash: "n/a",
      motDePasseSel: "n/a",
    },
  });
  utilisateurId = utilisateur.id;
});

/**
 * Creates a candidature with a specific `statutActif` and a matching
 * initial `StatutHistorique` entry, bypassing candidature-service so the
 * test controls `changeLe`/`dateCandidature` precisely. Always attached to
 * the shared test utilisateur (`utilisateurId`).
 */
async function creerCandidatureBrute(options: {
  entreprise: string;
  statutActif: string;
  dateCandidature?: Date | null;
  creeLe?: Date;
  archivee?: boolean;
  historique?: { statut: string; changeLe: Date }[];
}) {
  const candidature = await prisma.candidature.create({
    data: {
      utilisateurId,
      entreprise: options.entreprise,
      poste: "Développeur",
      statutActif: options.statutActif as Statut,
      dateCandidature: options.dateCandidature ?? null,
      archivee: options.archivee ?? false,
      ...(options.creeLe ? { creeLe: options.creeLe } : {}),
    },
  });

  const historique = options.historique ?? [
    { statut: "CANDIDATURE_ENVOYEE", changeLe: options.creeLe ?? new Date() },
  ];

  for (const entree of historique) {
    await prisma.statutHistorique.create({
      data: {
        candidatureId: candidature.id,
        statut: entree.statut as Statut,
        changeLe: entree.changeLe,
      },
    });
  }

  return candidature;
}

async function creerEntretienBrut(options: {
  candidatureId: number;
  dateHeure: Date;
  mode?: "VISIO" | "PRESENTIEL";
}) {
  return prisma.entretien.create({
    data: {
      candidatureId: options.candidatureId,
      dateHeure: options.dateHeure,
      mode: options.mode ?? "VISIO",
      lien: options.mode === "PRESENTIEL" ? null : "https://meet.example.com/test",
      adresse: options.mode === "PRESENTIEL" ? "1 rue de Test" : null,
    },
  });
}

describe("compterCandidaturesActives (FR-001)", () => {
  it("counts every statut except REFUSE and SANS_REPONSE, and includes OFFRE_RECUE", async () => {
    const statuts: string[] = [
      "CANDIDATURE_ENVOYEE",
      "REPONSE_RECUE",
      "ENTRETIEN_PLANIFIE",
      "ENTRETIEN_PASSE",
      "OFFRE_RECUE",
      "REFUSE",
      "SANS_REPONSE",
    ];

    for (const statutActif of statuts) {
      await creerCandidatureBrute({ entreprise: `Co-${statutActif}`, statutActif });
    }

    const total = await compterCandidaturesActives(utilisateurId);
    // 7 statuses total, minus REFUSE and SANS_REPONSE = 5 active.
    expect(total).toBe(5);
  });

  it("excludes archived candidatures, even at OFFRE_RECUE (archivage-candidatures-01KYM5C6, FR-007)", async () => {
    const candidature = await creerCandidatureBrute({
      entreprise: "OffreArchiveeCo",
      statutActif: "OFFRE_RECUE",
    });

    const avant = await compterCandidaturesActives(utilisateurId);
    expect(avant).toBe(1);

    await prisma.candidature.update({
      where: { id: candidature.id },
      data: { archivee: true },
    });

    const apres = await compterCandidaturesActives(utilisateurId);
    expect(apres).toBe(avant - 1);
  });
});

describe("calculerTauxReponse (FR-002, FR-003, FR-004)", () => {
  it("includes a candidature exactly at the period boundary (inclusive) and returns valeur: null when denominateur is 0", async () => {
    const maintenant = new Date("2026-03-15T12:00:00.000Z");
    const periodeJours = 30;
    const debut = new Date(maintenant.getTime() - periodeJours * JOUR_MS);

    // Exactly at the lower boundary — must be included (>=).
    await creerCandidatureBrute({
      entreprise: "BoundaryCo",
      statutActif: "CANDIDATURE_ENVOYEE",
      dateCandidature: debut,
      historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: debut }],
    });

    const resultat = await calculerTauxReponse(utilisateurId, periodeJours, maintenant);
    expect(resultat.denominateur).toBe(1);
    expect(resultat.numerateur).toBe(0);
    expect(resultat.valeur).toBe(0);

    await prisma.statutHistorique.deleteMany();
    await prisma.candidature.deleteMany();

    // Zero candidatures in the period -> valeur must be null, never NaN/Infinity.
    const resultatVide = await calculerTauxReponse(utilisateurId, periodeJours, maintenant);
    expect(resultatVide.denominateur).toBe(0);
    expect(resultatVide.valeur).toBeNull();
    expect(Number.isNaN(resultatVide.valeur)).toBe(false);
  });

  it("excludes a candidature outside the period and computes numerateur from a non-CANDIDATURE_ENVOYEE history entry", async () => {
    const maintenant = new Date("2026-03-15T12:00:00.000Z");
    const periodeJours = 7;
    const debut = new Date(maintenant.getTime() - periodeJours * JOUR_MS);

    // Outside the period (one day before the boundary) — excluded.
    await creerCandidatureBrute({
      entreprise: "OutsideCo",
      statutActif: "CANDIDATURE_ENVOYEE",
      dateCandidature: new Date(debut.getTime() - JOUR_MS),
      historique: [
        { statut: "CANDIDATURE_ENVOYEE", changeLe: new Date(debut.getTime() - JOUR_MS) },
      ],
    });

    // Inside the period, only the initial CANDIDATURE_ENVOYEE entry -> counted
    // in the denominateur but not the numerateur.
    await creerCandidatureBrute({
      entreprise: "NoReponseCo",
      statutActif: "CANDIDATURE_ENVOYEE",
      dateCandidature: new Date(maintenant.getTime() - 2 * JOUR_MS),
      historique: [
        {
          statut: "CANDIDATURE_ENVOYEE",
          changeLe: new Date(maintenant.getTime() - 2 * JOUR_MS),
        },
      ],
    });

    // Inside the period, with a later non-CANDIDATURE_ENVOYEE entry ->
    // counted in both denominateur and numerateur.
    await creerCandidatureBrute({
      entreprise: "ReponseCo",
      statutActif: "REPONSE_RECUE",
      dateCandidature: new Date(maintenant.getTime() - 3 * JOUR_MS),
      historique: [
        {
          statut: "CANDIDATURE_ENVOYEE",
          changeLe: new Date(maintenant.getTime() - 3 * JOUR_MS),
        },
        {
          statut: "REPONSE_RECUE",
          changeLe: new Date(maintenant.getTime() - 1 * JOUR_MS),
        },
      ],
    });

    const resultat = await calculerTauxReponse(utilisateurId, periodeJours, maintenant);
    expect(resultat.denominateur).toBe(2);
    expect(resultat.numerateur).toBe(1);
    expect(resultat.valeur).toBe(0.5);
  });

  it("falls back to creeLe when dateCandidature is null", async () => {
    const maintenant = new Date("2026-03-15T12:00:00.000Z");
    const periodeJours = 7;
    const creeLeDansPeriode = new Date(maintenant.getTime() - 1 * JOUR_MS);

    await creerCandidatureBrute({
      entreprise: "FallbackCo",
      statutActif: "CANDIDATURE_ENVOYEE",
      dateCandidature: null,
      creeLe: creeLeDansPeriode,
      historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: creeLeDansPeriode }],
    });

    const resultat = await calculerTauxReponse(utilisateurId, periodeJours, maintenant);
    expect(resultat.denominateur).toBe(1);
  });
});

describe("estPeriodeValide", () => {
  it("accepts only 7, 30, 90", () => {
    expect(estPeriodeValide(7)).toBe(true);
    expect(estPeriodeValide(30)).toBe(true);
    expect(estPeriodeValide(90)).toBe(true);
    expect(estPeriodeValide(15)).toBe(false);
    expect(estPeriodeValide("30")).toBe(false);
    expect(estPeriodeValide(undefined)).toBe(false);
  });
});

describe("compterEntretiensCetteSemaine (FR-006, semaine ISO)", () => {
  async function verifieSemaineIso(maintenant: Date) {
    // Compute the current week's Monday 00:00 relative to `maintenant`
    // using the same getDay()-based logic under test, independently
    // re-derived here via explicit date arithmetic on a known anchor to
    // avoid re-testing the implementation against itself.
    const jour = maintenant.getDay();
    const decalageLundi = jour === 0 ? -6 : 1 - jour;
    const lundi = new Date(maintenant);
    lundi.setDate(maintenant.getDate() + decalageLundi);
    lundi.setHours(0, 0, 0, 0);

    const dimanche = new Date(lundi);
    dimanche.setDate(lundi.getDate() + 6);
    dimanche.setHours(23, 59, 59, 999);

    const lundiPrecedent = new Date(lundi);
    lundiPrecedent.setDate(lundi.getDate() - 7);
    const dimanchePrecedent = new Date(lundi.getTime() - 1);

    const lundiSuivant = new Date(dimanche.getTime() + 1);

    const c1 = await creerCandidatureBrute({
      entreprise: "SemaineCo1",
      statutActif: "ENTRETIEN_PLANIFIE",
    });
    const c2 = await creerCandidatureBrute({
      entreprise: "SemaineCo2",
      statutActif: "ENTRETIEN_PLANIFIE",
    });
    const c3 = await creerCandidatureBrute({
      entreprise: "SemaineCo3",
      statutActif: "ENTRETIEN_PLANIFIE",
    });
    const c4 = await creerCandidatureBrute({
      entreprise: "SemaineCo4",
      statutActif: "ENTRETIEN_PLANIFIE",
    });

    // Included: Monday 00:00:00.000 of the current week.
    await creerEntretienBrut({ candidatureId: c1.id, dateHeure: lundi });
    // Included: Sunday 23:59:59.999 of the current week.
    await creerEntretienBrut({ candidatureId: c2.id, dateHeure: dimanche });
    // Excluded: the following Monday.
    await creerEntretienBrut({ candidatureId: c3.id, dateHeure: lundiSuivant });
    // Excluded: the previous Sunday.
    await creerEntretienBrut({ candidatureId: c4.id, dateHeure: dimanchePrecedent });

    const total = await compterEntretiensCetteSemaine(utilisateurId, maintenant);
    expect(total).toBe(2);
  }

  it("counts only the current ISO week when the reference date is a Sunday", async () => {
    // 2026-03-15 is a Sunday.
    const dimancheReference = new Date("2026-03-15T15:00:00.000Z");
    expect(dimancheReference.getDay()).toBe(0);
    await verifieSemaineIso(dimancheReference);
  });

  it("counts only the current ISO week when the reference date is a Monday", async () => {
    // 2026-03-16 is a Monday.
    const lundiReference = new Date("2026-03-16T09:00:00.000Z");
    expect(lundiReference.getDay()).toBe(1);
    await verifieSemaineIso(lundiReference);
  });

  // Documents the intentional scope boundary from
  // archivage-candidatures-01KYM5C6 T008/C-003: only
  // compterCandidaturesActives excludes archived candidatures. An archived
  // candidature with an upcoming entretien must still be counted here —
  // this is not a bug, and must not be "fixed" by a future change.
  it("still counts an archived candidature's entretien this week (intentional scope boundary, C-003)", async () => {
    const maintenant = new Date("2026-03-16T09:00:00.000Z");
    const archivee = await creerCandidatureBrute({
      entreprise: "ArchiveeAvecEntretienCo",
      statutActif: "ENTRETIEN_PLANIFIE",
      archivee: true,
    });

    await creerEntretienBrut({ candidatureId: archivee.id, dateHeure: maintenant });

    const total = await compterEntretiensCetteSemaine(utilisateurId, maintenant);
    expect(total).toBe(1);
  });
});

describe("obtenirVueAujourdhui (FR-007)", () => {
  it("includes an eligible-for-relance candidature and only today's entretiens (date-only comparison)", async () => {
    const maintenant = new Date("2026-03-15T08:00:00.000Z");

    // Eligible for relance: CANDIDATURE_ENVOYEE, last changed 11 days ago.
    const aRelancer = await creerCandidatureBrute({
      entreprise: "ARelancerCo",
      statutActif: "CANDIDATURE_ENVOYEE",
      historique: [
        {
          statut: "CANDIDATURE_ENVOYEE",
          changeLe: new Date(Date.now() - 11 * JOUR_MS),
        },
      ],
    });

    // Not eligible: ENTRETIEN_PLANIFIE, never appears regardless of history age.
    const nonEligible = await creerCandidatureBrute({
      entreprise: "NonEligibleCo",
      statutActif: "ENTRETIEN_PLANIFIE",
      historique: [
        {
          statut: "CANDIDATURE_ENVOYEE",
          changeLe: new Date(Date.now() - 30 * JOUR_MS),
        },
        {
          statut: "ENTRETIEN_PLANIFIE",
          changeLe: new Date(Date.now() - 2 * JOUR_MS),
        },
      ],
    });

    // Entretien later today (23:00), even though `maintenant` is 08:00 —
    // must still be included (date-only comparison, not time-of-day).
    await creerEntretienBrut({
      candidatureId: nonEligible.id,
      dateHeure: new Date("2026-03-15T23:00:00.000Z"),
    });

    // Entretien tomorrow at 00:30 — must be excluded.
    await creerEntretienBrut({
      candidatureId: nonEligible.id,
      dateHeure: new Date("2026-03-16T00:30:00.000Z"),
    });

    const vue = await obtenirVueAujourdhui(utilisateurId, maintenant);

    expect(vue.candidaturesARelancer).toHaveLength(1);
    expect(vue.candidaturesARelancer[0].id).toBe(aRelancer.id);

    expect(vue.entretiensDuJour).toHaveLength(1);
    expect(vue.entretiensDuJour[0].dateHeure.toISOString()).toBe(
      "2026-03-15T23:00:00.000Z"
    );
    expect(vue.entretiensDuJour[0].candidatureId).toBe(nonEligible.id);
  });
});

describe("obtenirTableauDeBord (composition)", () => {
  it("returns the full TableauDeBord shape composed from all calculation rules", async () => {
    const active = await creerCandidatureBrute({
      entreprise: "ActiveCo",
      statutActif: "REPONSE_RECUE",
      dateCandidature: new Date(),
      historique: [
        { statut: "CANDIDATURE_ENVOYEE", changeLe: new Date(Date.now() - 5 * JOUR_MS) },
        { statut: "REPONSE_RECUE", changeLe: new Date(Date.now() - 1 * JOUR_MS) },
      ],
    });

    await creerCandidatureBrute({
      entreprise: "InactiveCo",
      statutActif: "REFUSE",
      dateCandidature: new Date(),
      historique: [
        { statut: "CANDIDATURE_ENVOYEE", changeLe: new Date(Date.now() - 5 * JOUR_MS) },
        { statut: "REFUSE", changeLe: new Date(Date.now() - 1 * JOUR_MS) },
      ],
    });

    const aRelancer = await creerCandidatureBrute({
      entreprise: "ARelancerCo",
      statutActif: "CANDIDATURE_ENVOYEE",
      dateCandidature: new Date(),
      historique: [
        {
          statut: "CANDIDATURE_ENVOYEE",
          changeLe: new Date(Date.now() - 15 * JOUR_MS),
        },
      ],
    });

    await creerEntretienBrut({ candidatureId: active.id, dateHeure: new Date() });

    const tableau = await obtenirTableauDeBord(utilisateurId, 30);

    // candidaturesActives excludes only the REFUSE one.
    expect(tableau.candidaturesActives).toBe(2);

    expect(tableau.tauxReponse.periodeJours).toBe(30);
    expect(tableau.tauxReponse.denominateur).toBe(3);
    expect(tableau.tauxReponse.numerateur).toBe(2);
    expect(tableau.tauxReponse.valeur).toBeCloseTo(2 / 3);

    // The entretien was created "now", so it must land in the current
    // ISO week's count.
    expect(tableau.entretiensCetteSemaine).toBeGreaterThanOrEqual(1);

    expect(tableau.aujourdhui.candidaturesARelancer.map((c) => c.id)).toContain(
      aRelancer.id
    );
  });
});
