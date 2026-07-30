import type { ReactElement } from "react";
import { isValidElement } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./documentation.module.css";
import MermaidDiagram from "./MermaidDiagram";
import { getDocumentGroups, readDocumentContent } from "@/lib/docs-explorer";

// react-markdown renders fenced code blocks as `<pre><code class="language-x">`.
// Overriding `pre` (rather than `code`) only ever intercepts block-level code —
// inline `code` has no `<pre>` wrapper, so it's untouched by this override.
function mermaidChartFrom(children: React.ReactNode): string | null {
  if (!isValidElement(children)) return null;
  const codeElement = children as ReactElement<{ className?: string; children?: React.ReactNode }>;
  if (!/language-mermaid/.test(codeElement.props.className ?? "")) return null;
  return String(codeElement.props.children).replace(/\n$/, "");
}

// Server Component: reads docs/*.md and kitty-specs/*/**.md directly from
// disk at request time. No client fetch/API route needed — the content is
// static on the filesystem, not DB-backed, so there is nothing to load
// asynchronously in the browser.
export default async function DocumentationPage({
  searchParams,
}: {
  searchParams: Promise<{ doc?: string }>;
}) {
  const { doc } = await searchParams;
  const groups = getDocumentGroups();
  const premierDoc = groups[0]?.docs[0]?.relPath;
  const selectedRelPath = doc ?? premierDoc;
  const contenu = selectedRelPath ? readDocumentContent(selectedRelPath) : null;

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Documentation</h1>

      {groups.length === 0 && (
        <div className={styles.emptyState}>
          <p>Aucun document trouvé.</p>
        </div>
      )}

      {groups.length > 0 && (
        <div className={styles.layout}>
          <nav className={styles.sidebar} aria-label="Liste des documents">
            {groups.map((group) => (
              <details key={group.id} className={styles.group} open={group.docs.some((d) => d.relPath === selectedRelPath)}>
                <summary className={styles.groupLabel}>{group.label}</summary>
                <ul className={styles.docList}>
                  {group.docs.map((entry) => (
                    <li key={entry.id}>
                      <Link
                        href={`/documentation?doc=${encodeURIComponent(entry.relPath)}`}
                        className={
                          entry.relPath === selectedRelPath
                            ? `${styles.docLink} ${styles.docLinkActive}`
                            : styles.docLink
                        }
                      >
                        {entry.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </nav>

          <article className={styles.content}>
            {contenu === null && (
              <div className={styles.errorBanner}>
                <p>Document introuvable.</p>
              </div>
            )}
            {contenu !== null && (
              <>
                <p className={styles.contentPath}>{selectedRelPath}</p>
                <div className={styles.markdown}>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      pre({ children, ...props }) {
                        const chart = mermaidChartFrom(children);
                        if (chart) return <MermaidDiagram chart={chart} />;
                        return <pre {...props}>{children}</pre>;
                      },
                      // Relative image src (e.g. `assets/foo.svg`, resolved
                      // against this doc's own directory like a browser
                      // would) has no static route on the Next.js side —
                      // route it through the asset API instead. Absolute
                      // URLs (http(s)://, data:) are left untouched.
                      img({ src, alt, ...props }) {
                        const isRelative = typeof src === "string" && !/^([a-z]+:)?\/\//i.test(src) && !src.startsWith("data:");
                        const resolvedSrc = isRelative
                          ? `/api/documentation/asset?doc=${encodeURIComponent(selectedRelPath!)}&src=${encodeURIComponent(src)}`
                          : src;
                        // eslint-disable-next-line @next/next/no-img-element
                        return <img src={resolvedSrc} alt={alt ?? ""} {...props} />;
                      },
                    }}
                  >
                    {contenu}
                  </ReactMarkdown>
                </div>
              </>
            )}
          </article>
        </div>
      )}
    </main>
  );
}
