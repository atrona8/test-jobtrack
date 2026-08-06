"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import styles from "./connexion.module.css";

// POST /api/auth/login — voir contracts/auth-api.yaml (WP02).
// Aucune logique d'authentification n'est réimplémentée ici : cette page ne
// fait qu'appeler la route API et afficher tel quel le message qu'elle
// renvoie.
export default function ConnexionPage() {
  const router = useRouter();

  const [identifiant, setIdentifiant] = useState("");
  // Volontairement gardé en mémoire (useState) uniquement, jamais persisté
  // (pas de localStorage/sessionStorage) — le cookie de session posé par
  // l'API suffit.
  const [motDePasse, setMotDePasse] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, motDePasse }),
      });

      if (res.status === 401) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        // Message générique renvoyé tel quel par l'API — jamais reformulé
        // ni différencié identifiant/mot de passe (Acceptance Scenario 3,
        // User Story 1 de spec.md ; voir aussi Risks & Mitigations du WP).
        setError(payload?.error ?? "Identifiant ou mot de passe incorrect.");
        setSubmitting(false);
        return;
      }

      if (res.status === 400) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(
          payload?.error ??
            "Les champs 'identifiant' et 'mot de passe' sont obligatoires."
        );
        setSubmitting(false);
        return;
      }

      if (!res.ok) {
        setError("La connexion a échoué. Réessayez.");
        setSubmitting(false);
        return;
      }

      // Succès (200) — session ouverte côté API (cookie posé par la
      // réponse). L'utilisateur retrouve ses données (Acceptance Scenario 2).
      // Pas de router.refresh() ici : /candidatures et la NavBar sont des
      // Client Components qui récupèrent leurs propres données via
      // useEffect (aucun rendu serveur dépendant de la session à
      // rafraîchir) — router.refresh() juste après router.push() est un
      // bug connu du App Router (la requête de refresh peut interrompre la
      // navigation en cours), constaté manuellement : la connexion
      // n'aboutissait à aucune navigation visible.
      router.push("/candidatures");
    } catch {
      setError(
        "La connexion a échoué. Vérifiez votre connexion et réessayez."
      );
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Se connecter</h1>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {error && (
          <div className={styles.errorBanner} role="alert">
            {error}
          </div>
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="identifiant">
            Identifiant *
          </label>
          <input
            id="identifiant"
            name="identifiant"
            className={styles.input}
            value={identifiant}
            onChange={(e) => setIdentifiant(e.target.value)}
            autoFocus
            required
            aria-required="true"
            autoComplete="username"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="motDePasse">
            Mot de passe *
          </label>
          <input
            id="motDePasse"
            name="motDePasse"
            type="password"
            className={styles.input}
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            required
            aria-required="true"
            autoComplete="current-password"
          />
        </div>

        <button type="submit" className={styles.button} disabled={submitting}>
          {submitting ? "Connexion…" : "Se connecter"}
        </button>
      </form>

      <p className={styles.altAction}>
        Pas encore de compte ?{" "}
        <Link href="/inscription" className={styles.altLink}>
          S&apos;inscrire
        </Link>
      </p>
    </main>
  );
}
