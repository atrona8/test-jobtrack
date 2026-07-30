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
      const isDark =
        window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
      mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? "dark" : "neutral",
        securityLevel: "strict",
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
