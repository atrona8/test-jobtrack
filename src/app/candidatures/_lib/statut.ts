// Shared French labels + presentation metadata for the 7 Statut values
// (FR-004). Kept in one place so the list badge and the detail selector can
// never drift from each other.
//
// Deliberately a flat, unordered-looking list in the UI sense: FR-007 allows
// direct transitions between any non-terminal status and any terminal
// status, so nothing here should be read by a component as "step N of 7".

export type StatutValue =
  | "CANDIDATURE_ENVOYEE"
  | "REPONSE_RECUE"
  | "ENTRETIEN_PLANIFIE"
  | "ENTRETIEN_PASSE"
  | "OFFRE_RECUE"
  | "REFUSE"
  | "SANS_REPONSE";

export interface StatutMeta {
  value: StatutValue;
  label: string;
  /** true for the 3 terminal statuses (FR-007) — purely a display hint. */
  terminal: boolean;
}

export const STATUTS: StatutMeta[] = [
  { value: "CANDIDATURE_ENVOYEE", label: "Candidature envoyée", terminal: false },
  { value: "REPONSE_RECUE", label: "Réponse reçue", terminal: false },
  { value: "ENTRETIEN_PLANIFIE", label: "Entretien planifié", terminal: false },
  { value: "ENTRETIEN_PASSE", label: "Entretien passé", terminal: false },
  { value: "OFFRE_RECUE", label: "Offre reçue", terminal: true },
  { value: "REFUSE", label: "Refusé", terminal: true },
  { value: "SANS_REPONSE", label: "Sans réponse", terminal: true },
];

const LABELS: Record<StatutValue, string> = STATUTS.reduce(
  (acc, s) => ({ ...acc, [s.value]: s.label }),
  {} as Record<StatutValue, string>
);

export function labelStatut(value: string): string {
  return LABELS[value as StatutValue] ?? value;
}

export function formatDateHeure(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string): string {
  const date = new Date(iso + "T00:00:00");
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
