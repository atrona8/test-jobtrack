"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./candidatures.module.css";
import { labelStatut } from "./_lib/statut";
import { estARelancer } from "./_lib/relance";

interface HistoriqueEntreeListe {
  statut: string;
  changeLe: string;
}

interface CandidatureListItem {
  id: string;
  entreprise: string;
  poste: string;
  statutActif: string;
  historique: HistoriqueEntreeListe[];
}

export default function CandidaturesListPage() {
  const [candidatures, setCandidatures] = useState<CandidatureListItem[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  // Toggle between active (default, FR-003) and archived (FR-004)
  // candidatures. Drives the `archivee` query param on refetch.
  const [vue, setVue] = useState<"actives" | "archivees">("actives");
  const [archiveError, setArchiveError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(
          `/api/candidatures?archivee=${vue === "archivees"}`,
          { cache: "no-store" }
        );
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
  }, [vue]);

  // Archive/désarchive a candidature directly from the list (FR-001,
  // FR-002 — available regardless of statutActif). On success, removes
  // the item from local state immediately (FR-008: no full page reload,
  // no router.refresh()); the current view will naturally re-sync with
  // the server on a subsequent toggle or manual reload.
  async function handleArchiveToggle(candidatureId: string) {
    setArchiveError(null);
    try {
      const res = await fetch(`/api/candidatures/${candidatureId}/archive`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ archivee: vue === "actives" }),
      });
      if (!res.ok) {
        throw new Error("Impossible de modifier l'état d'archivage.");
      }
      setCandidatures((prev) =>
        prev ? prev.filter((c) => c.id !== candidatureId) : prev
      );
    } catch {
      setArchiveError("Impossible de modifier l'état d'archivage. Réessayez plus tard.");
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <h1 className={styles.title}>Mes candidatures</h1>
        <Link href="/candidatures/nouvelle" className={styles.button}>
          + Nouvelle candidature
        </Link>
      </div>

      <div className={styles.viewToggle}>
        <button
          type="button"
          className={
            vue === "actives"
              ? `${styles.toggleButton} ${styles.toggleButtonActive}`
              : styles.toggleButton
          }
          onClick={() => setVue("actives")}
        >
          Actives
        </button>
        <button
          type="button"
          className={
            vue === "archivees"
              ? `${styles.toggleButton} ${styles.toggleButtonActive}`
              : styles.toggleButton
          }
          onClick={() => setVue("archivees")}
        >
          Archivées
        </button>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}
      {archiveError && <div className={styles.errorBanner}>{archiveError}</div>}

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
          {candidatures.map((candidature) => {
            // Derived at render time from data already fetched for this
            // list (no extra request per row, NFR-002; no persisted field,
            // FR-004/FR-006 — relances-candidatures-01KYHV1Q).
            const aRelancer = estARelancer({
              statutActif: candidature.statutActif,
              historique: candidature.historique.map((entree) => ({
                statut: entree.statut,
                changeLe: new Date(entree.changeLe),
              })),
            });

            return (
              <li key={candidature.id} className={styles.cardRow}>
                <Link
                  href={`/candidatures/${candidature.id}`}
                  className={styles.card}
                >
                  <p className={styles.cardTitle}>{candidature.entreprise}</p>
                  <p className={styles.cardSubtitle}>{candidature.poste}</p>
                  <div className={styles.cardStatusRow}>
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
                  </div>
                </Link>
                {/*
                  Sibling of the <Link> above, never nested inside it — a
                  <button> inside an <a> is invalid HTML and would also
                  trigger the link's navigation via event bubbling.
                  preventDefault/stopPropagation are kept as a defensive
                  backstop even though the structural fix already prevents
                  the bubbling issue (FR-002: available regardless of
                  statutActif — no status condition here).
                */}
                <button
                  type="button"
                  className={styles.archiveButton}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    handleArchiveToggle(candidature.id);
                  }}
                >
                  {vue === "actives" ? "Archiver" : "Désarchiver"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
