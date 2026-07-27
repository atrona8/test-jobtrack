"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import styles from "../candidatures.module.css";
import { STATUTS, formatDateHeure, labelStatut } from "../_lib/statut";
import { estARelancer } from "../_lib/relance";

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
        </div>
        {statutError && (
          <p className={styles.errorBanner} role="alert" style={{ marginTop: "0.75rem" }}>
            {statutError}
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
    </main>
  );
}
