---
work_package_id: WP01
title: 'Fondations : projet Next.js et schéma de données'
dependencies: []
requirement_refs:
- FR-004
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
phase: Phase 1 - Foundations
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "15584"
history:
- at: '2026-07-23T16:08:21Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: node-norris
authoritative_surface: prisma/
create_intent:
- package.json
- tsconfig.json
- src/lib/db.ts
- tests/unit/foundation.test.ts
execution_mode: code_change
owned_files:
- package.json
- tsconfig.json
- next.config.*
- prisma/**
- src/lib/db.ts
- tests/unit/foundation.test.ts
role: implementer
tags: []
---

# Work Package Prompt: WP01 – Fondations : projet Next.js et schéma de données

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load node-norris
```

This applies the profile's identity, governance scope, and boundaries for
this work package before you touch any file.

## Branch Strategy

- **Planning/base branch at prompt creation**: `feat/jobtrack-candidatures`
- **Final merge target for completed work**: `feat/jobtrack-candidatures`
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch. Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

This work package lays the technical foundation for the whole JobTrack
"Candidatures" mission: a Next.js (TypeScript, App Router) project scaffold
and the Prisma schema modeling a candidature and its status history. Every
later work package (WP02, WP03) depends on the files created here.

Success means:
- `npx prisma migrate dev` runs cleanly and creates the `Candidature` and
  `StatutHistorique` tables.
- A `Candidature` created directly via Prisma Client (no other code) defaults
  to `statutActif = CANDIDATURE_ENVOYEE` without the caller having to set it
  explicitly.
- `src/lib/db.ts` exports a single shared Prisma Client instance usable by
  later work packages.

## Context & Constraints

- Read `kitty-specs/candidatures-01KY7EF3/plan.md` (Technical Context section)
  and `kitty-specs/candidatures-01KY7EF3/data-model.md` before writing any
  code — the schema below must match `data-model.md` exactly (field names,
  enum values, relations).
- Stack decided during planning (do not deviate): Next.js 15 (App Router),
  TypeScript 5.x on Node.js 22 LTS, Prisma ORM, SQLite file storage
  (`data/jobtrack.db`).
- No charter exists for this project yet — no charter-specific gates apply.
- This mission targets a single-user personal tool deployable on simple
  hosting (a persistent-disk Node.js container) — do not introduce a
  database server dependency (Postgres, MySQL, etc.); SQLite is the decided
  choice (see `research.md`).

## Subtasks & Detailed Guidance

### Subtask T001 – Initialiser le projet Next.js (App Router, TypeScript)

- **Purpose**: Provide the base application scaffold every other WP builds on.
- **Steps**:
  1. Scaffold a Next.js 15 project at the repository root with TypeScript and
     the App Router enabled (equivalent of `create-next-app` with
     `--typescript --app`, adapted to not overwrite existing files like
     `PRD.md`, `docs/`, `.kittify/`, `kitty-specs/`).
  2. Ensure `package.json` declares Next.js 15, React 19, TypeScript 5.x, and
     Prisma as dependencies (Prisma added now even though the client is
     generated in T003).
  3. Add a minimal `src/app/layout.tsx` and `src/app/page.tsx` (a simple
     placeholder home page is fine — the real UI is built in WP03).
  4. Confirm `npm run dev` starts the app without errors (manual check, not
     an automated test).
- **Files**: `package.json`, `tsconfig.json`, `next.config.*`, `src/app/layout.tsx`, `src/app/page.tsx`
- **Parallel?**: No — every other subtask in this WP depends on the project existing.
- **Notes**: Do not scaffold a separate `frontend/`/`backend/` split — this
  mission is a single Next.js project per the Structure Decision in `plan.md`.

### Subtask T002 – Schéma Prisma : Candidature + StatutHistorique + enum Statut

- **Purpose**: Encode the data model from `data-model.md` as the Prisma
  schema that both the business logic (WP02) and the UI (WP03) rely on.
- **Steps**:
  1. Create `prisma/schema.prisma` with:
     - `enum Statut` with exactly these 7 values: `CANDIDATURE_ENVOYEE`,
       `REPONSE_RECUE`, `ENTRETIEN_PLANIFIE`, `ENTRETIEN_PASSE`,
       `OFFRE_RECUE`, `REFUSE`, `SANS_REPONSE`.
     - `model Candidature` with fields: `id` (primary key), `entreprise`
       (required string), `poste` (required string), `dateCandidature`
       (optional date), `lienOffre` (optional string), `salaireVise`
       (optional string), `notes` (optional string), `statutActif` (Statut,
       default `CANDIDATURE_ENVOYEE`), `creeLe` (datetime, default now), and
       a relation to `StatutHistorique`.
     - `model StatutHistorique` with fields: `id` (primary key),
       `candidatureId` (foreign key to `Candidature`), `statut` (Statut),
       `changeLe` (datetime, default now).
  2. Configure the SQLite datasource pointing at `data/jobtrack.db`.
  3. Do **not** add any field not listed in `data-model.md` — no
     over-engineering beyond what FR-001 through FR-011 require.
- **Files**: `prisma/schema.prisma`
- **Parallel?**: No — depends on T001 (project must exist for Prisma to be wired in).
- **Notes**: `statutActif` having a default is what satisfies FR-003 ("le
  système DOIT assigner automatiquement le statut Candidature envoyée à
  toute nouvelle candidature") at the schema level — do not push that logic
  into application code only, the schema default is the authoritative
  guarantee.

### Subtask T003 – Migration initiale + client Prisma (`src/lib/db.ts`)

- **Purpose**: Materialize the schema into an actual SQLite database and
  expose a single reusable Prisma Client instance.
- **Steps**:
  1. Run the Prisma migration generation so `prisma/migrations/` contains an
     initial migration matching the T002 schema.
  2. Create `src/lib/db.ts` exporting a singleton `PrismaClient` instance
     (guarding against multiple instances being created in Next.js dev mode
     hot-reload — the standard `globalThis` caching pattern for Prisma in
     Next.js applies here).
  3. Ensure `data/` is present (create it if needed) and is where the SQLite
     file will live — this directory must exist on the deployment target's
     persistent volume per `research.md`.
- **Files**: `prisma/migrations/**`, `src/lib/db.ts`
- **Parallel?**: No — depends on T002 (schema must exist to generate a migration).
- **Notes**: Do not commit the actual `data/jobtrack.db` SQLite file itself
  to version control — only the schema/migrations. Add `data/*.db` to
  `.gitignore` if not already covered.

### Subtask T004 – Test unitaire : statut par défaut à la création

- **Purpose**: Prove, at the foundation level, that FR-003 holds before any
  business logic is written on top — a regression here would silently break
  every later work package's assumption.
- **Steps**:
  1. Create `tests/unit/foundation.test.ts` using Vitest.
  2. Write a test that creates a `Candidature` directly via the Prisma
     Client (only `entreprise` and `poste` set — mirroring FR-001's minimal
     creation contract) and asserts `statutActif === "CANDIDATURE_ENVOYEE"`.
  3. Use a throwaway/test SQLite database (a separate file or an in-memory
     approach compatible with Prisma + SQLite) so this test does not pollute
     the development database.
- **Files**: `tests/unit/foundation.test.ts`
- **Parallel?**: No — depends on T003 (Prisma Client must exist).
- **Notes**: Keep this test minimal — deeper state-machine testing (statut
  transitions, historique) belongs to WP02, not here.

## Test Strategy

- Vitest for `tests/unit/foundation.test.ts` (see T004).
- No integration or UI tests belong in this work package — those are WP02
  and WP03's responsibility respectively.
- Command to run: `npx vitest run tests/unit/foundation.test.ts`

## Risks & Mitigations

- **Risk**: Prisma Client singleton pattern done incorrectly can cause "too
  many database connections" errors during Next.js dev hot-reload.
  **Mitigation**: Use the standard `globalThis`-cached singleton pattern
  documented by Prisma for Next.js.
- **Risk**: Schema field names diverging from `data-model.md`, causing WP02
  to build against a mismatched contract.
  **Mitigation**: Cross-check every field name against `data-model.md`
  before finishing this WP; do not rename anything without updating
  `data-model.md` too.

## Review Guidance

- Confirm `prisma/schema.prisma` matches `data-model.md` field-for-field
  (names, types, required/optional, enum values, default statut).
- Confirm the migration applies cleanly from scratch (`npx prisma migrate
  dev` on a clean checkout).
- Confirm T004's test actually fails if the schema default is removed
  (sanity-check the test is not vacuously passing).

## Activity Log

> **CRITICAL**: Activity log entries MUST be in chronological order (oldest first, newest last).

- 2026-07-23T16:08:21Z – system – Prompt created.
- 2026-07-23T16:23:22Z – claude:sonnet:node-norris:implementer – shell_pid=12793 – Assigned agent via action command
- 2026-07-23T16:45:23Z – claude:sonnet:node-norris:implementer – shell_pid=12793 – Blocked on commit only: T001-T004 fully implemented and verified (npm install, npx prisma migrate dev, npx vitest run tests/unit/foundation.test.ts, npx tsc --noEmit, npm run dev all pass) but this agent session's sandbox refuses ALL git operations (even spec-kitty's own internal safe_commit) against this worktree path, so the implementation files sit uncommitted on disk. Needs a session with git access to this worktree to run: git add .gitignore .env next.config.ts next-env.d.ts package.json package-lock.json tsconfig.json vitest.config.ts prisma/ src/ tests/ && git commit -m 'feat(WP01): Next.js 15 scaffold + Prisma schema/migration + PrismaClient singleton + foundation test' then retry move-task WP01 --to for_review.
- 2026-07-23T16:48:21Z – claude:sonnet:node-norris:implementer – shell_pid=12793 – Implémenté par agent en background (node-norris), vérifié manuellement (tests, tsc, migrate status, dev server) avant commit par l'orchestrateur suite à une restriction de sandbox git de l'agent.
- 2026-07-23T16:49:20Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=15584 – Started review via action command
- 2026-07-23T16:53:08Z – user – shell_pid=15584 – Review passed: schema/migration matches data-model.md exactly (7-value Statut enum, statutActif schema-level default CANDIDATURE_ENVOYEE confirmed in migration.sql), db.ts uses globalThis-cached singleton, foundation.test.ts exercises the real Prisma client and would fail without the default; npm install, prisma migrate status, vitest run, and tsc --noEmit all pass; no out-of-scope files touched.
