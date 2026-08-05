"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./candidatures.module.css";
import { STATUTS, labelStatut } from "./_lib/statut";
import { estARelancer } from "./_lib/relance";
import {
  filtrerCandidatures,
  type FiltresCandidature,
} from "@/lib/candidature-filters";

interface HistoriqueEntreeListe {
  statut: string;
  changeLe: string;
}

interface CandidatureListItem {
  id: string;
  entreprise: string;
  poste: string;
  statutActif: string;
  dateCandidature: string | null;
  historique: HistoriqueEntreeListe[];
}

const FILTRES_VIDES: FiltresCandidature = {
  recherche: "",
  statuts: [],
  dateDebut: null,
  dateFin: null,
};

export default function CandidaturesListPage() {
  const [candidatures, setCandidatures] = useState<CandidatureListItem[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  // Toggle between active (default, FR-003) and archived (FR-004)
  // candidatures. Drives the `archivee` query param on refetch.
  const [vue, setVue] = useState<"actives" | "archivees">("actives");
  const [archiveError, setArchiveError] = useState<string | null>(null);
  // Search/status/date filter criteria (FR-001 à FR-004). Deliberately a
  // second, independent piece of state — never read or written by the
  // `vue`-driven fetch effect below, so toggling actives/archivées keeps
  // whatever filters are active applied to the newly-loaded data (FR-005).
  const [filtres, setFiltres] = useState<FiltresCandidature>(FILTRES_VIDES);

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

  // Toggle membership of a status value inside `filtres.statuts` (union
  // semantics — Scénario 2 in quickstart.md), never a wholesale replace.
  function toggleStatut(valeur: string) {
    setFiltres((prev) => ({
      ...prev,
      statuts: prev.statuts.includes(valeur)
        ? prev.statuts.filter((s) => s !== valeur)
        : [...prev.statuts, valeur],
    }));
  }

  const filtresActifs =
    filtres.recherche.trim() !== "" ||
    filtres.statuts.length > 0 ||
    filtres.dateDebut !== null ||
    filtres.dateFin !== null;

  // Derived purely in-memory from the already-fetched `candidatures`
  // (FR-008: no network request, no reload) via WP01's pure function — no
  // filter criterion is reimplemented here.
  const candidaturesFiltrees = candidatures
    ? filtrerCandidatures(candidatures, filtres)
    : null;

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

      <div className={styles.filterBar}>
        <div className={styles.filterField}>
          <label className={styles.label} htmlFor="filtre-recherche">
            Rechercher
          </label>
          <input
            id="filtre-recherche"
            type="text"
            className={styles.input}
            placeholder="Rechercher une entreprise…"
            value={filtres.recherche}
            onChange={(event) =>
              setFiltres((prev) => ({ ...prev, recherche: event.target.value }))
            }
          />
        </div>

        <fieldset className={styles.filterField}>
          <legend className={styles.label}>Statut</legend>
          <div className={styles.statutCheckboxGroup}>
            {STATUTS.map((statut) => (
              <label key={statut.value} className={styles.statutCheckboxLabel}>
                <input
                  type="checkbox"
                  checked={filtres.statuts.includes(statut.value)}
                  onChange={() => toggleStatut(statut.value)}
                />
                {labelStatut(statut.value)}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.filterField}>
          <legend className={styles.label}>Date de candidature</legend>
          <div className={styles.dateRangeRow}>
            <input
              type="date"
              className={styles.input}
              aria-label="Date de début"
              value={filtres.dateDebut ?? ""}
              onChange={(event) =>
                setFiltres((prev) => ({
                  ...prev,
                  dateDebut: event.target.value === "" ? null : event.target.value,
                }))
              }
            />
            <span aria-hidden="true">→</span>
            <input
              type="date"
              className={styles.input}
              aria-label="Date de fin"
              value={filtres.dateFin ?? ""}
              onChange={(event) =>
                setFiltres((prev) => ({
                  ...prev,
                  dateFin: event.target.value === "" ? null : event.target.value,
                }))
              }
            />
          </div>
        </fieldset>

        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={() => setFiltres(FILTRES_VIDES)}
          disabled={!filtresActifs}
        >
          Réinitialiser les filtres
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

      {!error &&
        candidatures !== null &&
        candidatures.length > 0 &&
        candidaturesFiltrees !== null &&
        candidaturesFiltrees.length === 0 && (
          <div className={styles.emptyState}>
            <p>Aucune candidature ne correspond à ces critères.</p>
          </div>
        )}

      {!error && candidaturesFiltrees !== null && candidaturesFiltrees.length > 0 && (
        <ul className={styles.list}>
          {candidaturesFiltrees.map((candidature) => {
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
