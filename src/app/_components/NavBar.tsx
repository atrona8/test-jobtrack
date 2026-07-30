"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
      </ul>
    </nav>
  );
}
