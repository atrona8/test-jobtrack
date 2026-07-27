// Shared French labels + date/time formatting for entretiens (FR-005, FR-006,
// FR-007, FR-009). Kept in one place so `/entretiens` (transverse view) and
// the candidature detail page's "Entretiens" section never drift on how a
// mode or a date/heure is displayed — mirrors the role `_lib/statut.ts`
// plays for the Statut values.

export type ModeEntretien = "VISIO" | "PRESENTIEL";

export interface ModeEntretienMeta {
  value: ModeEntretien;
  label: string;
}

export const MODES_ENTRETIEN: ModeEntretienMeta[] = [
  { value: "VISIO", label: "Visio" },
  { value: "PRESENTIEL", label: "Présentiel" },
];

const LABELS: Record<ModeEntretien, string> = {
  VISIO: "Visio",
  PRESENTIEL: "Présentiel",
};

export function labelMode(value: string): string {
  return LABELS[value as ModeEntretien] ?? value;
}

/** Human-readable date/heure for display (list rows, history) — fr-FR. */
export function formatDateHeureEntretien(iso: string): string {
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

/**
 * Converts an ISO date-time string into the value expected by
 * `<input type="datetime-local">` (local time, "YYYY-MM-DDTHH:mm"), so an
 * existing entretien's dateHeure can prefill an edit form.
 */
export function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Converts a `datetime-local` input value (local time, no timezone) into an
 * ISO string suitable for the API's `dateHeure` field.
 */
export function fromDatetimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}

// ---------------------------------------------------------------------------
// Shapes matching contracts/entretiens-api.yaml
// ---------------------------------------------------------------------------

export interface EntretienDTO {
  id: number;
  candidatureId: number;
  dateHeure: string;
  mode: ModeEntretien;
  lien: string | null;
  adresse: string | null;
}

export interface EntretienAvecCandidatureDTO extends EntretienDTO {
  candidature: {
    entreprise: string;
    poste: string;
  };
}
