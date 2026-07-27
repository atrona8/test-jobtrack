"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./entretiens.module.css";
import {
  formatDateHeureEntretien,
  labelMode,
  type EntretienAvecCandidatureDTO,
} from "../candidatures/_lib/entretien";

// Transverse "never miss one" view (US2, FR-005, FR-006, FR-008): the API
// already filters to strictly-future entretiens and sorts them ascending, so
// this page only renders — no client-side filtering/sorting is duplicated
// here.
export default function EntretiensPage() {
  const [entretiens, setEntretiens] = useState<EntretienAvecCandidatureDTO[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/entretiens", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Impossible de charger les entretiens.");
        }
        const data = (await res.json()) as EntretienAvecCandidatureDTO[];
        if (!cancelled) {
          setEntretiens(data);
        }
      } catch {
        if (!cancelled) {
          setError("Impossible de charger les entretiens. Réessayez plus tard.");
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <h1 className={styles.title}>Entretiens à venir</h1>
        <Link href="/candidatures" className={styles.backLink}>
          ← Mes candidatures
        </Link>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      {!error && entretiens === null && <p>Chargement…</p>}

      {!error && entretiens !== null && entretiens.length === 0 && (
        <div className={styles.emptyState}>
          <p>Aucun entretien à venir pour l&apos;instant.</p>
          <Link href="/candidatures" className={styles.button}>
            Voir mes candidatures
          </Link>
        </div>
      )}

      {!error && entretiens !== null && entretiens.length > 0 && (
        <ul className={styles.list}>
          {entretiens.map((entretien) => (
            <li key={entretien.id} className={styles.card}>
              <p className={styles.cardTitle}>{entretien.candidature.entreprise}</p>
              <p className={styles.cardSubtitle}>{entretien.candidature.poste}</p>
              <p className={styles.dateHeure}>
                {formatDateHeureEntretien(entretien.dateHeure)}
              </p>
              <div className={styles.modeRow}>
                <span className={styles.modeBadge}>{labelMode(entretien.mode)}</span>
                {entretien.mode === "VISIO" && entretien.lien && (
                  <a
                    href={entretien.lien}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.lien}
                  >
                    Rejoindre la visio
                  </a>
                )}
                {entretien.mode === "PRESENTIEL" && entretien.adresse && (
                  <span className={styles.adresse}>{entretien.adresse}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
