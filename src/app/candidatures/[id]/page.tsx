"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import styles from "../candidatures.module.css";
import { STATUTS, formatDateHeure, labelStatut } from "../_lib/statut";
import { estARelancer } from "../_lib/relance";
import {
  MODES_ENTRETIEN,
  formatDateHeureEntretien,
  fromDatetimeLocalValue,
  labelMode,
  toDatetimeLocalValue,
  type EntretienDTO,
  type ModeEntretien,
} from "../_lib/entretien";

interface HistoriqueEntree {
  statut: string;
  changeLe: string;
}

interface CandidatureDetail {
  id: string;
  entreprise: string;
  poste: string;
  dateCandidature: string | null;
  lienOffre: string | null;
  salaireVise: string | null;
  notes: string | null;
  statutActif: string;
  creeLe: string;
  historique: HistoriqueEntree[];
  archivee: boolean;
}

export default function CandidatureDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [candidature, setCandidature] = useState<CandidatureDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Editable optional fields (FR-011).
  const [dateCandidature, setDateCandidature] = useState("");
  const [lienOffre, setLienOffre] = useState("");
  const [salaireVise, setSalaireVise] = useState("");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [changingStatut, setChangingStatut] = useState(false);
  const [statutError, setStatutError] = useState<string | null>(null);

  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  // Entretiens section state (FR-001, FR-003, FR-007, FR-009).
  const [entretiens, setEntretiens] = useState<EntretienDTO[] | null>(null);
  const [entretiensError, setEntretiensError] = useState<string | null>(null);

  const [newDateHeure, setNewDateHeure] = useState("");
  const [newMode, setNewMode] = useState<ModeEntretien>("VISIO");
  const [newLien, setNewLien] = useState("");
  const [newAdresse, setNewAdresse] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDateHeure, setEditDateHeure] = useState("");
  const [editMode, setEditMode] = useState<ModeEntretien>("VISIO");
  const [editLien, setEditLien] = useState("");
  const [editAdresse, setEditAdresse] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function loadEntretiens() {
    try {
      const res = await fetch(`/api/entretiens?candidatureId=${id}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setEntretiensError("Impossible de charger les entretiens.");
        return;
      }
      const data = (await res.json()) as EntretienDTO[];
      setEntretiens(data);
      setEntretiensError(null);
    } catch {
      setEntretiensError("Impossible de charger les entretiens. Vérifiez votre connexion.");
    }
  }

  async function load() {
    try {
      const res = await fetch(`/api/candidatures/${id}`, { cache: "no-store" });
      if (res.status === 404) {
        setLoadError("Candidature introuvable.");
        return;
      }
      if (!res.ok) {
        setLoadError("Impossible de charger la candidature.");
        return;
      }
      const data = (await res.json()) as CandidatureDetail;
      setCandidature(data);
      setDateCandidature(data.dateCandidature ?? "");
      setLienOffre(data.lienOffre ?? "");
      setSalaireVise(data.salaireVise ?? "");
      setNotes(data.notes ?? "");
    } catch {
      setLoadError("Impossible de charger la candidature.");
    }
  }

  useEffect(() => {
    load();
    loadEntretiens();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaved(false);

    try {
      const res = await fetch(`/api/candidatures/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateCandidature: dateCandidature || null,
          lienOffre: lienOffre || null,
          salaireVise: salaireVise || null,
          notes: notes || null,
        }),
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setSaveError(payload?.error ?? "La sauvegarde a échoué.");
        return;
      }

      const updated = (await res.json()) as CandidatureDetail;
      setCandidature((prev) => (prev ? { ...prev, ...updated } : prev));
      setSaved(true);
    } catch {
      setSaveError("La sauvegarde a échoué. Vérifiez votre connexion.");
    } finally {
      setSaving(false);
    }
  }

  // Changing the status is a single interaction from this page: choosing a
  // value in the <select> fires the change immediately (no extra confirm
  // step), so "open candidature (1) + choose status (1)" = 2 interactions
  // total from the list (NFR-003).
  async function handleStatutChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const nouveauStatut = event.target.value;
    setChangingStatut(true);
    setStatutError(null);

    try {
      const res = await fetch(`/api/candidatures/${id}/statut`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut: nouveauStatut }),
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setStatutError(payload?.error ?? "Le changement de statut a échoué.");
        return;
      }

      const updated = (await res.json()) as CandidatureDetail;
      setCandidature(updated);
    } catch {
      setStatutError("Le changement de statut a échoué. Vérifiez votre connexion.");
    } finally {
      setChangingStatut(false);
    }
  }

  // Archive/désarchive from the detail page (FR-001, FR-002, FR-005,
  // FR-006). Available regardless of statutActif — only `archivee` drives
  // the button label and badge. Mirrors the statut-change pattern above:
  // a loading flag + error message, and the server's full CandidatureDetail
  // response is assigned back as-is (no hand-built partial object, no data
  // loss for historique / entretiens-adjacent fields), applied immediately
  // (FR-008: no router.refresh(), no navigation).
  async function toggleArchivee() {
    if (!candidature) return;
    setArchiving(true);
    setArchiveError(null);

    try {
      const res = await fetch(`/api/candidatures/${id}/archive`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ archivee: !candidature.archivee }),
      });

      if (!res.ok) {
        throw new Error("Impossible de modifier l'état d'archivage.");
      }

      const updated = (await res.json()) as CandidatureDetail;
      setCandidature(updated);
    } catch {
      setArchiveError("Impossible de modifier l'état d'archivage. Réessayez plus tard.");
    } finally {
      setArchiving(false);
    }
  }

  // Adding an entretien from this page is 1 interaction once the form's
  // fields are filled in: the form is always visible (no "open form" step),
  // so the only discrete click is the submit itself (NFR-002 budget is 2;
  // this design uses 1).
  async function handleAddEntretien(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    setAddError(null);

    try {
      const res = await fetch("/api/entretiens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidatureId: Number(id),
          dateHeure: fromDatetimeLocalValue(newDateHeure),
          mode: newMode,
          lien: newMode === "VISIO" ? newLien : undefined,
          adresse: newMode === "PRESENTIEL" ? newAdresse : undefined,
        }),
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setAddError(payload?.error ?? "L'ajout de l'entretien a échoué.");
        return;
      }

      // Reset the form and refresh both the entretiens list and the
      // candidature itself, so the new entretien and the candidature's
      // updated statutActif (ENTRETIEN_PLANIFIE, FR-004) both show
      // immediately without a manual page reload.
      setNewDateHeure("");
      setNewMode("VISIO");
      setNewLien("");
      setNewAdresse("");
      await Promise.all([loadEntretiens(), load()]);
    } catch {
      setAddError("L'ajout de l'entretien a échoué. Vérifiez votre connexion.");
    } finally {
      setAdding(false);
    }
  }

  function startEdit(entretien: EntretienDTO) {
    setEditingId(entretien.id);
    setEditDateHeure(toDatetimeLocalValue(entretien.dateHeure));
    setEditMode(entretien.mode);
    setEditLien(entretien.lien ?? "");
    setEditAdresse(entretien.adresse ?? "");
    setEditError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError(null);
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>, entretienId: number) {
    event.preventDefault();
    setEditSaving(true);
    setEditError(null);

    try {
      const res = await fetch(`/api/entretiens/${entretienId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateHeure: fromDatetimeLocalValue(editDateHeure),
          mode: editMode,
          lien: editMode === "VISIO" ? editLien : null,
          adresse: editMode === "PRESENTIEL" ? editAdresse : null,
        }),
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setEditError(payload?.error ?? "La modification a échoué.");
        return;
      }

      setEditingId(null);
      await loadEntretiens();
    } catch {
      setEditError("La modification a échoué. Vérifiez votre connexion.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDeleteEntretien(entretienId: number) {
    if (!window.confirm("Supprimer cet entretien ?")) {
      return;
    }
    setDeletingId(entretienId);
    setEntretiensError(null);

    try {
      const res = await fetch(`/api/entretiens/${entretienId}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) {
        setEntretiensError("La suppression a échoué.");
        return;
      }
      // FR-009: deletion never touches the candidature's status, so only
      // the entretiens list is refreshed here (no call to load()).
      await loadEntretiens();
    } catch {
      setEntretiensError("La suppression a échoué. Vérifiez votre connexion.");
    } finally {
      setDeletingId(null);
    }
  }

  if (loadError) {
    return (
      <main className={styles.page}>
        <Link href="/candidatures" className={styles.backLink}>
          ← Retour à la liste
        </Link>
        <div className={styles.errorBanner}>{loadError}</div>
      </main>
    );
  }

  if (!candidature) {
    return (
      <main className={styles.page}>
        <p>Chargement…</p>
      </main>
    );
  }

  // Derived at render time from the already-fetched candidature + its
  // historique — no extra network call, no persisted field (FR-005,
  // NFR-002). `changeLe` is a JSON date string here; the shared
  // calculation utility expects real Date instances.
  const aRelancer = estARelancer({
    statutActif: candidature.statutActif,
    historique: candidature.historique.map((entree) => ({
      statut: entree.statut,
      changeLe: new Date(entree.changeLe),
    })),
  });

  return (
    <main className={styles.page}>
      <Link href="/candidatures" className={styles.backLink}>
        ← Retour à la liste
      </Link>

      <div className={styles.detailHeader}>
        <h1 className={styles.title}>{candidature.entreprise}</h1>
        <p className={styles.detailMeta}>{candidature.poste}</p>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Statut actif</h2>
        <div className={styles.statutRow}>
          <span
            className={`${styles.badge} ${
              (styles as Record<string, string>)[
                `badge_${candidature.statutActif}`
              ] ?? ""
            }`}
          >
            {labelStatut(candidature.statutActif)}
          </span>
          {aRelancer && (
            <span className={styles.badgeRelance}>à relancer</span>
          )}
          {candidature.archivee && (
            <span className={styles.badgeArchivee}>Archivée</span>
          )}
          <label htmlFor="statut-select" className={styles.labelOptional}>
            Changer le statut :
          </label>
          <select
            id="statut-select"
            className={styles.select}
            style={{ maxWidth: "16rem" }}
            value={candidature.statutActif}
            onChange={handleStatutChange}
            disabled={changingStatut}
            aria-label="Changer le statut de la candidature"
          >
            {STATUTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {/*
            Renders unconditionally regardless of statutActif (FR-002) —
            only `candidature.archivee` controls the label and the badge
            above, never the workflow status.
          */}
          <button
            type="button"
            className={styles.archiveButton}
            onClick={toggleArchivee}
            disabled={archiving}
          >
            {archiving
              ? "…"
              : candidature.archivee
                ? "Désarchiver"
                : "Archiver"}
          </button>
        </div>
        {statutError && (
          <p className={styles.errorBanner} role="alert" style={{ marginTop: "0.75rem" }}>
            {statutError}
          </p>
        )}
        {archiveError && (
          <p className={styles.errorBanner} role="alert" style={{ marginTop: "0.75rem" }}>
            {archiveError}
          </p>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Détails complémentaires</h2>
        <form className={styles.form} onSubmit={handleSave}>
          {saveError && (
            <div className={styles.errorBanner} role="alert">
              {saveError}
            </div>
          )}
          {saved && !saveError && (
            <div className={styles.savedBanner}>Modifications enregistrées.</div>
          )}

          <div className={styles.field}>
            <label className={styles.labelOptional} htmlFor="dateCandidature">
              Date de candidature
            </label>
            <input
              id="dateCandidature"
              type="date"
              className={styles.input}
              value={dateCandidature}
              onChange={(e) => {
                setDateCandidature(e.target.value);
                setSaved(false);
              }}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.labelOptional} htmlFor="lienOffre">
              Lien vers l&apos;offre
            </label>
            <input
              id="lienOffre"
              type="url"
              className={styles.input}
              value={lienOffre}
              onChange={(e) => {
                setLienOffre(e.target.value);
                setSaved(false);
              }}
              placeholder="https://…"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.labelOptional} htmlFor="salaireVise">
              Salaire visé
            </label>
            <input
              id="salaireVise"
              className={styles.input}
              value={salaireVise}
              onChange={(e) => {
                setSalaireVise(e.target.value);
                setSaved(false);
              }}
              placeholder="ex. 45 000 €"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.labelOptional} htmlFor="notes">
              Notes
            </label>
            <textarea
              id="notes"
              className={styles.textarea}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setSaved(false);
              }}
            />
          </div>

          <button type="submit" className={styles.button} disabled={saving}>
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </form>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Historique des statuts</h2>
        {candidature.historique.length === 0 ? (
          <p>Aucun historique pour l&apos;instant.</p>
        ) : (
          <ul className={styles.historyList}>
            {candidature.historique.map((entree, index) => (
              <li key={`${entree.statut}-${entree.changeLe}-${index}`} className={styles.historyItem}>
                <span
                  className={`${styles.badge} ${
                    (styles as Record<string, string>)[`badge_${entree.statut}`] ?? ""
                  }`}
                >
                  {labelStatut(entree.statut)}
                </span>
                <span className={styles.historyDate}>
                  {formatDateHeure(entree.changeLe)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Entretiens</h2>

        {entretiensError && (
          <p className={styles.errorBanner} role="alert">
            {entretiensError}
          </p>
        )}

        {entretiens === null && !entretiensError && <p>Chargement…</p>}

        {entretiens !== null && entretiens.length === 0 && (
          <p>Aucun entretien pour l&apos;instant.</p>
        )}

        {entretiens !== null && entretiens.length > 0 && (
          <ul className={styles.entretienList}>
            {entretiens.map((entretien) =>
              editingId === entretien.id ? (
                <li key={entretien.id} className={styles.entretienItem}>
                  <form
                    className={styles.form}
                    onSubmit={(event) => handleEditSubmit(event, entretien.id)}
                  >
                    {editError && (
                      <div className={styles.errorBanner} role="alert">
                        {editError}
                      </div>
                    )}
                    <div className={styles.field}>
                      <label
                        className={styles.label}
                        htmlFor={`edit-dateHeure-${entretien.id}`}
                      >
                        Date et heure
                      </label>
                      <input
                        id={`edit-dateHeure-${entretien.id}`}
                        type="datetime-local"
                        className={styles.input}
                        value={editDateHeure}
                        onChange={(e) => setEditDateHeure(e.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.modeToggle} role="radiogroup" aria-label="Mode de l'entretien">
                      {MODES_ENTRETIEN.map((m) => (
                        <label key={m.value} className={styles.modeToggleOption}>
                          <input
                            type="radio"
                            name={`edit-mode-${entretien.id}`}
                            value={m.value}
                            checked={editMode === m.value}
                            onChange={() => setEditMode(m.value)}
                          />
                          {m.label}
                        </label>
                      ))}
                    </div>

                    {editMode === "VISIO" ? (
                      <div className={styles.field}>
                        <label
                          className={styles.label}
                          htmlFor={`edit-lien-${entretien.id}`}
                        >
                          Lien de visio
                        </label>
                        <input
                          id={`edit-lien-${entretien.id}`}
                          type="text"
                          className={styles.input}
                          value={editLien}
                          onChange={(e) => setEditLien(e.target.value)}
                          placeholder="https://…"
                          required
                        />
                      </div>
                    ) : (
                      <div className={styles.field}>
                        <label
                          className={styles.label}
                          htmlFor={`edit-adresse-${entretien.id}`}
                        >
                          Adresse
                        </label>
                        <input
                          id={`edit-adresse-${entretien.id}`}
                          type="text"
                          className={styles.input}
                          value={editAdresse}
                          onChange={(e) => setEditAdresse(e.target.value)}
                          required
                        />
                      </div>
                    )}

                    <div className={styles.entretienActions}>
                      <button
                        type="submit"
                        className={styles.button}
                        disabled={editSaving}
                      >
                        {editSaving ? "Enregistrement…" : "Enregistrer"}
                      </button>
                      <button
                        type="button"
                        className={styles.buttonSecondary}
                        onClick={cancelEdit}
                        disabled={editSaving}
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                </li>
              ) : (
                <li key={entretien.id} className={styles.entretienItem}>
                  <div className={styles.entretienMeta}>
                    <span className={styles.entretienDate}>
                      {formatDateHeureEntretien(entretien.dateHeure)}
                    </span>
                    <span className={styles.modeBadge}>
                      {labelMode(entretien.mode)}
                    </span>
                    {entretien.mode === "VISIO" && entretien.lien && (
                      <a
                        href={entretien.lien}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.entretienLien}
                      >
                        Rejoindre la visio
                      </a>
                    )}
                    {entretien.mode === "PRESENTIEL" && entretien.adresse && (
                      <span className={styles.entretienAdresse}>
                        {entretien.adresse}
                      </span>
                    )}
                  </div>
                  <div className={styles.entretienActions}>
                    <button
                      type="button"
                      className={styles.buttonSecondary}
                      onClick={() => startEdit(entretien)}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      className={styles.buttonSecondary}
                      onClick={() => handleDeleteEntretien(entretien.id)}
                      disabled={deletingId === entretien.id}
                    >
                      {deletingId === entretien.id ? "Suppression…" : "Supprimer"}
                    </button>
                  </div>
                </li>
              )
            )}
          </ul>
        )}

        <h3 className={styles.sectionSubtitle}>Ajouter un entretien</h3>
        {/*
          The form is always visible (no "open form" step) so adding an
          entretien is a single discrete interaction — clicking "Ajouter"
          once the fields are filled — comfortably within the NFR-002
          budget of 2 interactions.
        */}
        <form className={styles.form} onSubmit={handleAddEntretien}>
          {addError && (
            <div className={styles.errorBanner} role="alert">
              {addError}
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="new-dateHeure">
              Date et heure
            </label>
            <input
              id="new-dateHeure"
              type="datetime-local"
              className={styles.input}
              value={newDateHeure}
              onChange={(e) => setNewDateHeure(e.target.value)}
              required
            />
          </div>

          <div className={styles.modeToggle} role="radiogroup" aria-label="Mode de l'entretien">
            {MODES_ENTRETIEN.map((m) => (
              <label key={m.value} className={styles.modeToggleOption}>
                <input
                  type="radio"
                  name="new-mode"
                  value={m.value}
                  checked={newMode === m.value}
                  onChange={() => setNewMode(m.value)}
                />
                {m.label}
              </label>
            ))}
          </div>

          {newMode === "VISIO" ? (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="new-lien">
                Lien de visio
              </label>
              <input
                id="new-lien"
                type="text"
                className={styles.input}
                value={newLien}
                onChange={(e) => setNewLien(e.target.value)}
                placeholder="https://…"
                required
              />
            </div>
          ) : (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="new-adresse">
                Adresse
              </label>
              <input
                id="new-adresse"
                type="text"
                className={styles.input}
                value={newAdresse}
                onChange={(e) => setNewAdresse(e.target.value)}
                required
              />
            </div>
          )}

          <button type="submit" className={styles.button} disabled={adding}>
            {adding ? "Ajout…" : "Ajouter l'entretien"}
          </button>
        </form>
      </section>
    </main>
  );
}
