"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./candidatures.module.css";
import { labelStatut } from "./_lib/statut";

interface CandidatureListItem {
  id: string;
  entreprise: string;
  poste: string;
  statutActif: string;
}

export default function CandidaturesListPage() {
  const [candidatures, setCandidatures] = useState<CandidatureListItem[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/candidatures", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Impossible de charger les candidatures.");
        }
        const data = (await res.json()) as CandidatureListItem[];
        if (!cancelled) {
          setCandidatures(data);
        }
      } catch {
        if (!cancelled) {
          setError("Impossible de charger les candidatures. Réessayez plus tard.");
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
        <h1 className={styles.title}>Mes candidatures</h1>
        <Link href="/candidatures/nouvelle" className={styles.button}>
          + Nouvelle candidature
        </Link>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      {!error && candidatures === null && <p>Chargement…</p>}

      {!error && candidatures !== null && candidatures.length === 0 && (
        <div className={styles.emptyState}>
          <p>Aucune candidature pour l&apos;instant.</p>
          <Link href="/candidatures/nouvelle" className={styles.button}>
            Ajouter ma première candidature
          </Link>
        </div>
      )}

      {!error && candidatures !== null && candidatures.length > 0 && (
        <ul className={styles.list}>
          {candidatures.map((candidature) => (
            <li key={candidature.id}>
              <Link
                href={`/candidatures/${candidature.id}`}
                className={styles.card}
              >
                <p className={styles.cardTitle}>{candidature.entreprise}</p>
                <p className={styles.cardSubtitle}>{candidature.poste}</p>
                <span
                  className={`${styles.badge} ${
                    (styles as Record<string, string>)[
                      `badge_${candidature.statutActif}`
                    ] ?? ""
                  }`}
                >
                  {labelStatut(candidature.statutActif)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
