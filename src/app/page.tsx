"use client";

import { useEffect, useState } from "react";
import styles from "./dashboard.module.css";

// Home page dashboard (FR-005, FR-007, FR-008): fetches the read-only
// aggregation from GET /api/tableau-de-bord on mount and on period change.
// Client Component fetching a Route Handler, matching the pattern already
// established by src/app/entretiens/page.tsx (loading state, error banner,
// `cancelled` flag in the effect cleanup) — no Server Component, no
// router.refresh()/navigation on period change (FR-005).

type PeriodeJours = 7 | 30 | 90;

interface CandidatureResumeDTO {
  id: number;
  entreprise: string;
  poste: string;
}

interface EntretienDuJourDTO {
  id: number;
  candidatureId: number;
  entreprise: string;
  poste: string;
  dateHeure: string;
  mode: string;
}

interface TableauDeBordDTO {
  candidaturesActives: number;
  tauxReponse: {
    periodeJours: PeriodeJours;
    numerateur: number;
    denominateur: number;
    valeur: number | null;
  };
  entretiensCetteSemaine: number;
  aujourdhui: {
    candidaturesARelancer: CandidatureResumeDTO[];
    entretiensDuJour: EntretienDuJourDTO[];
  };
}

const PERIODES: PeriodeJours[] = [7, 30, 90];

export default function Home() {
  const [periode, setPeriode] = useState<PeriodeJours>(30);
  const [data, setData] = useState<TableauDeBordDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError(null);
      try {
        const res = await fetch(`/api/tableau-de-bord?periode=${periode}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Impossible de charger le tableau de bord.");
        }
        const json = (await res.json()) as TableauDeBordDTO;
        if (!cancelled) {
          setData(json);
        }
      } catch {
        if (!cancelled) {
          setError("Impossible de charger le tableau de bord. Réessayez plus tard.");
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [periode]);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Tableau de bord</h1>

      {error && <div className={styles.errorBanner}>{error}</div>}
      {!error && data === null && <p>Chargement…</p>}

      {!error && data !== null && (
        <>
          <section className={styles.metrics}>
            <div className={styles.metricCard}>
              <p className={styles.metricValue}>{data.candidaturesActives}</p>
              <p className={styles.metricLabel}>Candidatures actives</p>
            </div>

            <div className={styles.metricCard}>
              <p className={styles.metricValue}>
                {data.tauxReponse.valeur === null
                  ? "—"
                  : `${Math.round(data.tauxReponse.valeur * 100)}%`}
              </p>
              <p className={styles.metricLabel}>Taux de réponse</p>
              <div className={styles.periodeSelector}>
                {PERIODES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={
                      p === periode
                        ? `${styles.periodeButton} ${styles.periodeButtonActive}`
                        : styles.periodeButton
                    }
                    onClick={() => setPeriode(p)}
                  >
                    {p}j
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.metricCard}>
              <p className={styles.metricValue}>{data.entretiensCetteSemaine}</p>
              <p className={styles.metricLabel}>Entretiens cette semaine</p>
            </div>
          </section>

          <section className={styles.aujourdhui}>
            <h2 className={styles.sectionTitle}>Aujourd&apos;hui</h2>

            {data.aujourdhui.candidaturesARelancer.length === 0 &&
              data.aujourdhui.entretiensDuJour.length === 0 && (
                <p className={styles.emptyState}>Rien à faire aujourd&apos;hui.</p>
              )}

            {data.aujourdhui.candidaturesARelancer.length > 0 && (
              <div className={styles.aujourdhuiGroup}>
                <h3 className={styles.groupTitle}>À relancer</h3>
                <ul className={styles.list}>
                  {data.aujourdhui.candidaturesARelancer.map((c) => (
                    <li key={c.id} className={styles.card}>
                      <p className={styles.cardTitle}>{c.entreprise}</p>
                      <p className={styles.cardSubtitle}>{c.poste}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.aujourdhui.entretiensDuJour.length > 0 && (
              <div className={styles.aujourdhuiGroup}>
                <h3 className={styles.groupTitle}>Entretiens du jour</h3>
                <ul className={styles.list}>
                  {data.aujourdhui.entretiensDuJour.map((e) => (
                    <li key={e.id} className={styles.card}>
                      <p className={styles.cardTitle}>{e.entreprise}</p>
                      <p className={styles.cardSubtitle}>{e.poste}</p>
                      <p className={styles.dateHeure}>
                        {new Date(e.dateHeure).toLocaleString("fr-FR")}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
