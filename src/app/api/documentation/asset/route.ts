import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { resolveDocAsset } from "@/lib/docs-explorer";

// Serves images referenced from doc markdown (e.g. `![...](assets/foo.svg)`)
// so they render both on GitHub (relative link) and in the in-app viewer
// (which has no static route into docs/ or kitty-specs/ otherwise).
// `doc` is the referencing doc's own relPath, used to resolve `src` the same
// way a browser would resolve a relative link.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const doc = searchParams.get("doc");
  const src = searchParams.get("src");
  if (!doc || !src) {
    return NextResponse.json({ error: "Paramètres doc et src requis." }, { status: 400 });
  }

  const resolved = resolveDocAsset(doc, src);
  if (!resolved) {
    return NextResponse.json({ error: "Image introuvable." }, { status: 404 });
  }

  const bytes = fs.readFileSync(resolved.absPath);
  return new NextResponse(bytes, {
    headers: {
      "content-type": resolved.contentType,
      "cache-control": "no-store",
    },
  });
}
