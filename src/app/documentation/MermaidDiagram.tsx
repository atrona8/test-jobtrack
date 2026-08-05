"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./documentation.module.css";

export default function MermaidDiagram({ chart }: { chart: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      const { default: mermaid } = await import("mermaid");
      // Le look "handDrawn" n'est pas fiable en combinaison avec le thème
      // "dark" de Mermaid (contraste texte/fond insuffisant) : on rend donc
      // toujours sur fond clair, comme une feuille de papier, quel que soit
      // le thème de la page (le conteneur `.diagram` reste blanc pour la
      // même raison, voir documentation.module.css).
      mermaid.initialize({
        startOnLoad: false,
        theme: "neutral",
        securityLevel: "strict",
        look: "handDrawn",
      });
      try {
        const { svg } = await mermaid.render(`mermaid-${renderId}`, chart);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erreur de rendu du diagramme.");
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [chart, renderId]);

  if (error) {
    return (
      <div className={styles.diagramError}>
        <p>Impossible de rendre le diagramme : {error}</p>
        <pre>
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  return <div ref={containerRef} className={styles.diagram} />;
}
