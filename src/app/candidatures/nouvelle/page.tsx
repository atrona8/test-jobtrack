"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import styles from "../candidatures.module.css";

export default function NouvelleCandidaturePage() {
  const router = useRouter();

  // Required fields (FR-001) — the only two inputs a user must fill to
  // create a candidature in under 30 seconds (NFR-001).
  const [entreprise, setEntreprise] = useState("");
  const [poste, setPoste] = useState("");

  // Optional fields (FR-002) — tucked under a disclosure so they never
  // stand between the user and the submit button.
  const [dateCandidature, setDateCandidature] = useState("");
  const [lienOffre, setLienOffre] = useState("");
  const [salaireVise, setSalaireVise] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/candidatures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entreprise,
          poste,
          dateCandidature: dateCandidature || null,
          lienOffre: lienOffre || null,
          salaireVise: salaireVise || null,
          notes: notes || null,
        }),
      });

      if (res.status === 400) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(
          payload?.error ??
            "Les champs 'entreprise' et 'poste' sont obligatoires."
        );
        setSubmitting(false);
        return;
      }

      if (!res.ok) {
        setError("La création a échoué. Réessayez.");
        setSubmitting(false);
        return;
      }

      // Success — go back to the list so the user sees the new
      // candidature appear immediately (quickstart Scenario 1).
      router.push("/candidatures");
    } catch {
      setError("La création a échoué. Vérifiez votre connexion et réessayez.");
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <Link href="/candidatures" className={styles.backLink}>
        ← Retour à la liste
      </Link>
      <h1 className={styles.title}>Nouvelle candidature</h1>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {error && (
          <div className={styles.errorBanner} role="alert">
            {error}
          </div>
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="entreprise">
            Entreprise *
          </label>
          <input
            id="entreprise"
            name="entreprise"
            className={`${styles.input} ${styles.inputPriority}`}
            value={entreprise}
            onChange={(e) => setEntreprise(e.target.value)}
            autoFocus
            required
            aria-required="true"
            placeholder="ex. Acme Corp"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="poste">
            Poste *
          </label>
          <input
            id="poste"
            name="poste"
            className={`${styles.input} ${styles.inputPriority}`}
            value={poste}
            onChange={(e) => setPoste(e.target.value)}
            required
            aria-required="true"
            placeholder="ex. Développeur·se front-end"
          />
        </div>

        <details className={styles.disclosure}>
          <summary className={styles.disclosureSummary}>
            Plus d&apos;options (facultatif)
          </summary>
          <div className={styles.disclosureBody}>
            <div className={styles.field}>
              <label className={styles.labelOptional} htmlFor="dateCandidature">
                Date de candidature
              </label>
              <input
                id="dateCandidature"
                name="dateCandidature"
                type="date"
                className={styles.input}
                value={dateCandidature}
                onChange={(e) => setDateCandidature(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.labelOptional} htmlFor="lienOffre">
                Lien vers l&apos;offre
              </label>
              <input
                id="lienOffre"
                name="lienOffre"
                type="url"
                className={styles.input}
                value={lienOffre}
                onChange={(e) => setLienOffre(e.target.value)}
                placeholder="https://…"
              />
            </div>

            <div className={styles.field}>
              <label className={styles.labelOptional} htmlFor="salaireVise">
                Salaire visé
              </label>
              <input
                id="salaireVise"
                name="salaireVise"
                className={styles.input}
                value={salaireVise}
                onChange={(e) => setSalaireVise(e.target.value)}
                placeholder="ex. 45 000 €"
              />
            </div>

            <div className={styles.field}>
              <label className={styles.labelOptional} htmlFor="notes">
                Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                className={styles.textarea}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        </details>

        <button type="submit" className={styles.button} disabled={submitting}>
          {submitting ? "Création…" : "Créer la candidature"}
        </button>
      </form>
    </main>
  );
}
