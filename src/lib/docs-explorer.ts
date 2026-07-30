import fs from "node:fs";
import path from "node:path";

export type DocEntry = {
  id: string;
  title: string;
  relPath: string;
};

export type DocGroup = {
  id: string;
  label: string;
  docs: DocEntry[];
};

const REPO_ROOT = process.cwd();
const DOCS_DIR = "docs";
const MISSIONS_DIR = "kitty-specs";
const MISSION_DOCS_SUBDIR = "docs";

// Order in which a mission's docs/ files should appear when found, before
// any remaining *.md files are appended alphabetically.
const MISSION_FILE_ORDER = ["use-case.md", "architecture-notes.md", "sequence.md"];

function titleFromFilename(relPath: string): string {
  const base = path.basename(relPath, ".md");
  return base
    .replace(/^\d+-/, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function listMarkdownFilesRecursive(absDir: string, prefix: string): string[] {
  if (!fs.existsSync(absDir)) return [];
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...listMarkdownFilesRecursive(path.join(absDir, entry.name), rel));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(rel);
    }
  }
  return files;
}

function sortMissionFiles(files: string[]): string[] {
  const remaining = new Set(files);
  const ordered: string[] = [];
  for (const preferred of MISSION_FILE_ORDER) {
    if (remaining.has(preferred)) {
      ordered.push(preferred);
      remaining.delete(preferred);
    }
  }
  return [...ordered, ...[...remaining].sort()];
}

export function getDocumentGroups(): DocGroup[] {
  const groups: DocGroup[] = [];

  const productDocsAbs = path.join(REPO_ROOT, DOCS_DIR);
  const productDocs = listMarkdownFilesRecursive(productDocsAbs, "").sort();
  if (productDocs.length > 0) {
    groups.push({
      id: "produit",
      label: "Documentation produit",
      docs: productDocs.map((rel) => ({
        id: `${DOCS_DIR}/${rel}`,
        title: titleFromFilename(rel),
        relPath: `${DOCS_DIR}/${rel}`,
      })),
    });
  }

  const missionsAbs = path.join(REPO_ROOT, MISSIONS_DIR);
  if (fs.existsSync(missionsAbs)) {
    const missionSlugs = fs
      .readdirSync(missionsAbs, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    for (const slug of missionSlugs) {
      // Only the mission's docs/ subfolder (use-case, architecture-notes,
      // sequence) — the doc-maintain skill's output, meant to be read.
      // Everything else under kitty-specs/<slug>/ (spec.md, plan.md,
      // tasks.md, research.md, decisions/, checklists/, tasks/...) is the
      // spec-kitty mission workflow's own working files, not documentation.
      const missionDocsAbs = path.join(missionsAbs, slug, MISSION_DOCS_SUBDIR);
      const files = sortMissionFiles(listMarkdownFilesRecursive(missionDocsAbs, ""));
      if (files.length === 0) continue;
      groups.push({
        id: `mission:${slug}`,
        label: slug,
        docs: files.map((rel) => ({
          id: `${MISSIONS_DIR}/${slug}/${MISSION_DOCS_SUBDIR}/${rel}`,
          title: titleFromFilename(rel),
          relPath: `${MISSIONS_DIR}/${slug}/${MISSION_DOCS_SUBDIR}/${rel}`,
        })),
      });
    }
  }

  return groups;
}

export function readDocumentContent(relPath: string): string | null {
  const groups = getDocumentGroups();
  const known = groups.some((group) => group.docs.some((doc) => doc.relPath === relPath));
  if (!known) return null;

  const absPath = path.join(REPO_ROOT, relPath);
  return fs.readFileSync(absPath, "utf-8");
}

const ASSET_CONTENT_TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

// Images referenced from a doc (e.g. `![...](assets/foo.svg)`) with a
// relative src, resolved against the *doc's own directory* — mirrors how a
// browser or GitHub would resolve the same relative link. Confined to
// docs/ and kitty-specs/ (same roots as getDocumentGroups) to rule out
// path traversal regardless of what the referencing doc's src string says.
export function resolveDocAsset(
  fromDocRelPath: string,
  src: string
): { absPath: string; contentType: string } | null {
  const docDir = path.posix.dirname(fromDocRelPath);
  const resolvedRel = path.posix.normalize(path.posix.join(docDir, src));

  const withinAllowedRoot =
    resolvedRel === DOCS_DIR ||
    resolvedRel.startsWith(`${DOCS_DIR}/`) ||
    resolvedRel === MISSIONS_DIR ||
    resolvedRel.startsWith(`${MISSIONS_DIR}/`);
  if (!withinAllowedRoot) return null;

  const ext = path.extname(resolvedRel).toLowerCase();
  const contentType = ASSET_CONTENT_TYPES[ext];
  if (!contentType) return null;

  const absPath = path.resolve(REPO_ROOT, resolvedRel);
  if (!absPath.startsWith(`${REPO_ROOT}${path.sep}`)) return null;
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) return null;

  return { absPath, contentType };
}
