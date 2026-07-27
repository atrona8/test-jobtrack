import { describe, expect, it } from "vitest";
import { calculerRelanceInfo, estARelancer } from "../../src/app/candidatures/_lib/relance";

// Pure unit tests — no Prisma, no database. Reference dates are computed
// relative to Date.now() so these tests stay valid regardless of when they
// run (see WP01 prompt notes).

const MS_PAR_JOUR = 24 * 60 * 60 * 1000;

function ilYA(jours: number): Date {
  return new Date(Date.now() - jours * MS_PAR_JOUR);
}

describe("calculerRelanceInfo", () => {
  it("marque comme à relancer une candidature envoyée depuis 11 jours (FR-002)", () => {
    const info = calculerRelanceInfo({
      statutActif: "CANDIDATURE_ENVOYEE",
      historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(11) }],
    });

    expect(info.aRelancer).toBe(true);
    expect(info.joursEcoules).toBe(11);
    expect(info.depuisLe).not.toBeNull();
  });

  it("ne marque pas comme à relancer une candidature envoyée depuis 5 jours", () => {
    const info = calculerRelanceInfo({
      statutActif: "CANDIDATURE_ENVOYEE",
      historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(5) }],
    });

    expect(info.aRelancer).toBe(false);
    expect(info.joursEcoules).toBe(5);
  });

  it("ne marque pas comme à relancer exactement 10 jours révolus (seuil strict, FR-002)", () => {
    const info = calculerRelanceInfo({
      statutActif: "CANDIDATURE_ENVOYEE",
      historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(10) }],
    });

    expect(info.aRelancer).toBe(false);
    expect(info.joursEcoules).toBe(10);
  });

  it("ignore l'ancienneté du statut CANDIDATURE_ENVOYEE si ce n'est pas le statut actif (FR-003)", () => {
    const info = calculerRelanceInfo({
      statutActif: "ENTRETIEN_PLANIFIE",
      historique: [
        { statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(30) },
        { statut: "ENTRETIEN_PLANIFIE", changeLe: ilYA(2) },
      ],
    });

    expect(info.aRelancer).toBe(false);
    expect(info.depuisLe).toBeNull();
    expect(info.joursEcoules).toBeNull();
  });

  it("utilise l'entrée CANDIDATURE_ENVOYEE la plus récente en cas de retour manuel au statut", () => {
    // Simule un retour manuel : entrée initiale il y a 15 jours, puis
    // retour au statut CANDIDATURE_ENVOYEE aujourd'hui (jour 0). Le délai
    // doit redémarrer à partir de l'entrée la plus récente, pas la première.
    const info = calculerRelanceInfo({
      statutActif: "CANDIDATURE_ENVOYEE",
      historique: [
        { statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(15) },
        { statut: "REPONSE_RECUE", changeLe: ilYA(10) },
        { statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(0) },
      ],
    });

    expect(info.aRelancer).toBe(false);
    expect(info.joursEcoules).toBe(0);
    // depuisLe doit correspondre à l'entrée la plus récente (aujourd'hui),
    // pas à l'entrée initiale d'il y a 15 jours.
    expect(info.depuisLe).not.toBeNull();
    expect(Math.abs(info.depuisLe!.getTime() - ilYA(0).getTime())).toBeLessThan(1000);
  });
});

describe("estARelancer", () => {
  it("renvoie uniquement le booléen aRelancer", () => {
    expect(
      estARelancer({
        statutActif: "CANDIDATURE_ENVOYEE",
        historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(11) }],
      })
    ).toBe(true);

    expect(
      estARelancer({
        statutActif: "CANDIDATURE_ENVOYEE",
        historique: [{ statut: "CANDIDATURE_ENVOYEE", changeLe: ilYA(5) }],
      })
    ).toBe(false);
  });
});
