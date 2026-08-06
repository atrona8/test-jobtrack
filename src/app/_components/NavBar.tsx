"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./nav-bar.module.css";

const LIENS = [
  { href: "/", label: "Tableau de bord" },
  { href: "/candidatures", label: "Mes candidatures" },
  { href: "/entretiens", label: "Entretiens à venir" },
  { href: "/documentation", label: "Documentation" },
];

// Global navigation: without it, `/` has no outgoing link and `/entretiens`
// has no incoming link from anywhere in the app.
export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  // Se déconnecter (WP03/T013) : POST /api/auth/logout est idempotent côté
  // WP02 (toujours 204, même sans cookie de session) — un bouton "Se
  // déconnecter" toujours visible est donc un no-op silencieux quand
  // l'utilisateur n'est déjà pas connecté, pas besoin de savoir à l'avance
  // s'il y a une session (aucune route "qui suis-je" n'est exposée par
  // WP02).
  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignoré : on redirige vers /connexion quoi qu'il arrive.
    } finally {
      router.push("/connexion");
      router.refresh();
      setLoggingOut(false);
    }
  }

  return (
    <nav className={styles.nav}>
      <ul className={styles.list}>
        {LIENS.map((lien) => {
          const actif =
            lien.href === "/" ? pathname === "/" : pathname.startsWith(lien.href);
          return (
            <li key={lien.href}>
              <Link
                href={lien.href}
                className={actif ? `${styles.link} ${styles.linkActive}` : styles.link}
              >
                {lien.label}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={styles.link}
            style={{
              border: "none",
              background: "transparent",
              cursor: loggingOut ? "not-allowed" : "pointer",
              font: "inherit",
            }}
          >
            Se déconnecter
          </button>
        </li>
      </ul>
    </nav>
  );
}
