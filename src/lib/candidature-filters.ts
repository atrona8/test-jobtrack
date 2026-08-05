// Pure, in-memory combination of the three candidature filter criteria
// (FR-001 à FR-004, FR-006): entreprise (recherche partielle,
// insensible à la casse), statut (multi-sélection, union), et plage de
// dates de candidature (bornes incluses, indépendamment optionnelles).
//
// This module never touches Prisma or the network — it filters an
// already-fetched array in memory (C-002, C-003 in spec.md) — and never
// mutates its input. WP02 (filter UI on the candidatures list page)
// imports `filtrerCandidatures` directly instead of reimplementing any of
// this logic.

/**
 * The minimal shape `filtrerCandidatures` needs to read from a candidature.
 * Deliberately local and narrow (not WP02's `CandidatureListItem`) so this
 * module has no dependency on the list page — WP02 depends on WP01, never
 * the reverse.
 */
export interface CandidatureFiltrable {
  entreprise: string;
  statutActif: string;
  dateCandidature: string | null; // "YYYY-MM-DD" ou null
}

/** Contrat exact des filtres — voir data-model.md. */
export interface FiltresCandidature {
  recherche: string;
  statuts: string[];
  dateDebut: string | null;
  dateFin: string | null;
}

/**
 * Combine les trois critères de filtre (entreprise, statut, plage de
 * dates) selon une logique ET : une candidature doit satisfaire chaque
 * critère *actif* pour apparaître dans le résultat (FR-004). Un critère
 * inactif (recherche vide, aucun statut coché, aucune borne de date)
 * n'impose aucune restriction à lui seul.
 *
 * Aucun filtre actif ⇒ renvoie l'équivalent de la liste d'entrée
 * (identité en contenu — FR-006).
 *
 * Fonction pure : ne mute jamais `candidatures`, aucun effet de bord.
 */
export function filtrerCandidatures<T extends CandidatureFiltrable>(
  candidatures: T[],
  filtres: FiltresCandidature
): T[] {
  const recherche = filtres.recherche.trim().toLowerCase();

  const passeEntreprise = (candidature: T): boolean => {
    if (recherche === "") return true;
    return candidature.entreprise.toLowerCase().includes(recherche);
  };

  const passeStatut = (candidature: T): boolean => {
    if (filtres.statuts.length === 0) return true;
    return filtres.statuts.includes(candidature.statutActif);
  };

  const filtreDateActif = filtres.dateDebut !== null || filtres.dateFin !== null;

  const passeDate = (candidature: T): boolean => {
    if (!filtreDateActif) return true;
    if (candidature.dateCandidature === null) return false;
    const apresDebut =
      filtres.dateDebut === null || candidature.dateCandidature >= filtres.dateDebut;
    const avantFin = filtres.dateFin === null || candidature.dateCandidature <= filtres.dateFin;
    return apresDebut && avantFin;
  };

  return candidatures.filter(
    (candidature) => passeEntreprise(candidature) && passeStatut(candidature) && passeDate(candidature)
  );
}
