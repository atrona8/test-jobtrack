import { describe, expect, it } from "vitest";
import {
  filtrerCandidatures,
  type CandidatureFiltrable,
  type FiltresCandidature,
} from "../../src/lib/candidature-filters";

// Pure unit tests — no Prisma, no database. Mirrors the plain-object style
// of tests/unit/relance.test.ts.

function filtresVides(): FiltresCandidature {
  return { recherche: "", statuts: [], dateDebut: null, dateFin: null };
}

const acmeCorp: CandidatureFiltrable = {
  entreprise: "Acme Corp",
  statutActif: "CANDIDATURE_ENVOYEE",
  dateCandidature: "2026-01-10",
};
const betaInc: CandidatureFiltrable = {
  entreprise: "Beta Inc",
  statutActif: "REFUSE",
  dateCandidature: "2026-02-15",
};
const acmeSoftware: CandidatureFiltrable = {
  entreprise: "Acme Software",
  statutActif: "ENTRETIEN_PLANIFIE",
  dateCandidature: "2026-03-20",
};

describe("filtrerCandidatures — filtre entreprise (FR-001)", () => {
  const candidatures = [acmeCorp, betaInc, acmeSoftware];

  it("ne conserve que les entreprises correspondant, partiellement et insensible à la casse", () => {
    const resultat = filtrerCandidatures(candidatures, { ...filtresVides(), recherche: "acme" });
    expect(resultat).toEqual([acmeCorp, acmeSoftware]);
  });

  it("fonctionne aussi avec une casse différente (ACME)", () => {
    const resultat = filtrerCandidatures(candidatures, { ...filtresVides(), recherche: "ACME" });
    expect(resultat).toEqual([acmeCorp, acmeSoftware]);
  });

  it("une recherche vide ne filtre rien", () => {
    const resultat = filtrerCandidatures(candidatures, { ...filtresVides(), recherche: "" });
    expect(resultat).toEqual(candidatures);
  });

  it("une recherche composée uniquement d'espaces est traitée comme vide (trim)", () => {
    const resultat = filtrerCandidatures(candidatures, { ...filtresVides(), recherche: "   " });
    expect(resultat).toEqual(candidatures);
  });
});

describe("filtrerCandidatures — filtre statut multi-sélection (FR-002)", () => {
  const enPlanifie: CandidatureFiltrable = {
    entreprise: "Gamma",
    statutActif: "ENTRETIEN_PLANIFIE",
    dateCandidature: "2026-01-01",
  };
  const enPasse: CandidatureFiltrable = {
    entreprise: "Delta",
    statutActif: "ENTRETIEN_PASSE",
    dateCandidature: "2026-01-02",
  };
  const refuse: CandidatureFiltrable = {
    entreprise: "Epsilon",
    statutActif: "REFUSE",
    dateCandidature: "2026-01-03",
  };
  const candidatures = [enPlanifie, enPasse, refuse];

  it("ne conserve que le statut coché", () => {
    const resultat = filtrerCandidatures(candidatures, { ...filtresVides(), statuts: ["REFUSE"] });
    expect(resultat).toEqual([refuse]);
  });

  it("plusieurs statuts cochés forment une union, pas une intersection", () => {
    const resultat = filtrerCandidatures(candidatures, {
      ...filtresVides(),
      statuts: ["ENTRETIEN_PLANIFIE", "ENTRETIEN_PASSE"],
    });
    expect(resultat).toEqual([enPlanifie, enPasse]);
  });

  it("aucun statut coché = aucune restriction (tous passent)", () => {
    const resultat = filtrerCandidatures(candidatures, { ...filtresVides(), statuts: [] });
    expect(resultat).toEqual(candidatures);
  });
});

describe("filtrerCandidatures — filtre plage de dates (FR-003)", () => {
  const avant: CandidatureFiltrable = {
    entreprise: "Avant",
    statutActif: "CANDIDATURE_ENVOYEE",
    dateCandidature: "2026-01-05",
  };
  const dansLaPlage: CandidatureFiltrable = {
    entreprise: "DansLaPlage",
    statutActif: "CANDIDATURE_ENVOYEE",
    dateCandidature: "2026-01-15",
  };
  const borneDebut: CandidatureFiltrable = {
    entreprise: "BorneDebut",
    statutActif: "CANDIDATURE_ENVOYEE",
    dateCandidature: "2026-01-10",
  };
  const borneFin: CandidatureFiltrable = {
    entreprise: "BorneFin",
    statutActif: "CANDIDATURE_ENVOYEE",
    dateCandidature: "2026-01-20",
  };
  const apres: CandidatureFiltrable = {
    entreprise: "Apres",
    statutActif: "CANDIDATURE_ENVOYEE",
    dateCandidature: "2026-01-25",
  };
  const sansDate: CandidatureFiltrable = {
    entreprise: "SansDate",
    statutActif: "CANDIDATURE_ENVOYEE",
    dateCandidature: null,
  };
  const candidatures = [avant, dansLaPlage, borneDebut, borneFin, apres, sansDate];

  it("seule une date de début exclut les dates antérieures et les candidatures sans date", () => {
    const resultat = filtrerCandidatures(candidatures, {
      ...filtresVides(),
      dateDebut: "2026-01-10",
    });
    expect(resultat).toEqual([dansLaPlage, borneDebut, borneFin, apres]);
  });

  it("dateDebut et dateFin ensemble ne conservent que l'intervalle, bornes incluses, null exclu", () => {
    const resultat = filtrerCandidatures(candidatures, {
      ...filtresVides(),
      dateDebut: "2026-01-10",
      dateFin: "2026-01-20",
    });
    expect(resultat).toEqual([dansLaPlage, borneDebut, borneFin]);
  });

  it("une plage inversée (dateFin < dateDebut) renvoie un résultat vide sans erreur", () => {
    expect(() =>
      filtrerCandidatures(candidatures, {
        ...filtresVides(),
        dateDebut: "2026-01-20",
        dateFin: "2026-01-10",
      })
    ).not.toThrow();

    const resultat = filtrerCandidatures(candidatures, {
      ...filtresVides(),
      dateDebut: "2026-01-20",
      dateFin: "2026-01-10",
    });
    expect(resultat).toEqual([]);
  });

  it("dateDebut et dateFin tous deux null = aucune restriction (candidature sans date incluse)", () => {
    const resultat = filtrerCandidatures(candidatures, {
      ...filtresVides(),
      dateDebut: null,
      dateFin: null,
    });
    expect(resultat).toEqual(candidatures);
  });
});

describe("filtrerCandidatures — combinaison ET (FR-004)", () => {
  it("recherche + statut actifs simultanément ne conservent que l'intersection", () => {
    const acmeRefuse: CandidatureFiltrable = {
      entreprise: "Acme Corp",
      statutActif: "REFUSE",
      dateCandidature: "2026-01-01",
    };
    const acmeEnvoyee: CandidatureFiltrable = {
      entreprise: "Acme Software",
      statutActif: "CANDIDATURE_ENVOYEE",
      dateCandidature: "2026-01-02",
    };
    const betaRefuse: CandidatureFiltrable = {
      entreprise: "Beta Inc",
      statutActif: "REFUSE",
      dateCandidature: "2026-01-03",
    };
    const candidatures = [acmeRefuse, acmeEnvoyee, betaRefuse];

    const resultat = filtrerCandidatures(candidatures, {
      ...filtresVides(),
      recherche: "acme",
      statuts: ["REFUSE"],
    });

    // acmeEnvoyee matche la recherche mais pas le statut ; betaRefuse
    // matche le statut mais pas la recherche : les deux doivent être
    // exclus, seul acmeRefuse satisfait les deux critères à la fois.
    expect(resultat).toEqual([acmeRefuse]);
  });
});

describe("filtrerCandidatures — aucun filtre actif (FR-006)", () => {
  it("renvoie l'équivalent de la liste d'entrée (même contenu)", () => {
    const candidatures = [acmeCorp, betaInc, acmeSoftware];
    const resultat = filtrerCandidatures(candidatures, filtresVides());
    expect(resultat).toEqual(candidatures);
    expect(resultat).toHaveLength(candidatures.length);
  });
});

describe("filtrerCandidatures — absence de mutation", () => {
  it("ne modifie ni le tableau d'entrée ni les objets qu'il contient", () => {
    const candidatures = [acmeCorp, betaInc, acmeSoftware];
    const copieAvant = candidatures.map((c) => ({ ...c }));

    filtrerCandidatures(candidatures, {
      ...filtresVides(),
      recherche: "acme",
      statuts: ["CANDIDATURE_ENVOYEE"],
      dateDebut: "2026-01-01",
      dateFin: "2026-12-31",
    });

    expect(candidatures).toHaveLength(copieAvant.length);
    expect(candidatures).toEqual(copieAvant);
  });
});
