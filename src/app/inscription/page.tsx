"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import styles from "./inscription.module.css";

// POST /api/auth/register — voir contracts/auth-api.yaml (WP02).
// Aucune logique d'authentification n'est réimplémentée ici : cette page ne
// fait qu'appeler la route API et afficher tel quel le message qu'elle
// renvoie.
export default function InscriptionPage() {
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
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, motDePasse }),
      });

      if (res.status === 409) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(payload?.error ?? "Cet identifiant est déjà utilisé.");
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
        setError("L'inscription a échoué. Réessayez.");
        setSubmitting(false);
        return;
      }

      // Succès (201) — le compte est créé et la session ouverte côté API
      // (cookie posé par la réponse). L'utilisateur atterrit connecté avec
      // une liste de candidatures vide (User Story 1, Acceptance Scenario 1
      // de spec.md). Pas de router.refresh() ici, voir connexion/page.tsx
      // pour le raisonnement complet.
      router.push("/candidatures");
    } catch {
      setError(
        "L'inscription a échoué. Vérifiez votre connexion et réessayez."
      );
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Créer un compte</h1>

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
            placeholder="ex. votre adresse e-mail"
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
            autoComplete="new-password"
          />
        </div>

        <button type="submit" className={styles.button} disabled={submitting}>
          {submitting ? "Création…" : "Créer le compte"}
        </button>
      </form>

      <p className={styles.altAction}>
        Déjà un compte ?{" "}
        <Link href="/connexion" className={styles.altLink}>
          Se connecter
        </Link>
      </p>
    </main>
  );
}
