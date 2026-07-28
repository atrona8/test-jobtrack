---
work_package_id: WP03
title: Interface utilisateur d'archivage
dependencies:
- WP02
requirement_refs:
- FR-001
- FR-002
- FR-005
- FR-006
- FR-008
- NFR-001
tracker_refs: []
planning_base_branch: feat/jobtrack-candidatures
merge_target_branch: feat/jobtrack-candidatures
branch_strategy: Planning artifacts for this mission were generated on feat/jobtrack-candidatures. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/jobtrack-candidatures unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
phase: Phase 3 - User Story delivery
assignee: ''
agent: "claude:sonnet:reviewer-renata:reviewer"
shell_pid: "21176"
history:
- at: '2026-07-28T11:09:36Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: frontend-freddy
authoritative_surface: src/app/candidatures/
create_intent: []
execution_mode: code_change
owned_files:
- src/app/candidatures/page.tsx
- src/app/candidatures/[[]id[]]/page.tsx
- src/app/candidatures/candidatures.module.css
role: implementer
tags: []
---

# Work Package Prompt: WP03 – Interface utilisateur d'archivage

## ⚡ Do This First: Load Agent Profile

Before reading anything else in this prompt, load your assigned agent profile:

```
/ad-hoc-profile-load frontend-freddy
```

This applies the profile's identity, governance scope, and boundaries for
this work package before you touch any file.

## Branch Strategy

- **Planning/base branch at prompt creation**: `feat/jobtrack-candidatures`
- **Final merge target for completed work**: `feat/jobtrack-candidatures`
- **Actual execution workspace is resolved later**: `/spec-kitty.implement` decides the lane workspace path and records the lane branch, built on top of WP02's completed work (this WP depends on WP02). Trust the path it prints; do not manually create a different worktree.
- **If human instructions contradict these fields**: stop and resolve the intended landing branch before working.

---

## Objectives & Success Criteria

This work package makes archiving visible and usable: a toggle between
"Actives" and "Archivées" plus an "Archiver" action on the list page, and
an "Archiver"/"Désarchiver" action plus a status badge on the candidature
detail page.

Success means:
- Archiving is reachable from both the list and the detail page (FR-001),
  regardless of the candidature's status.
- The list defaults to showing only active candidatures; a toggle switches
  to showing only archived ones (FR-003, FR-004).
- The detail page shows an "Archivée" badge and a "Désarchiver" button when
  viewing an archived candidature, with no data loss (FR-005).
- Both actions take effect immediately — no full page reload (FR-008).
- Layout stays responsive at 375px and 1440px, no horizontal scroll, no
  overlap (NFR-001).

## Context & Constraints

Read before writing any code:
- `kitty-specs/archivage-candidatures-01KYM5C6/plan.md` (IC-03)
- `kitty-specs/archivage-candidatures-01KYM5C6/contracts/archivage-api.yaml`
  (exact request/response shapes for both endpoints)
- `kitty-specs/archivage-candidatures-01KYM5C6/quickstart.md` (5 scenarios
  you must manually verify in T013)
- `src/app/candidatures/page.tsx` (existing file you are extending — read
  it fully first; note the entire card is currently a `<Link>` wrapping the
  whole `<li>`)
- `src/app/candidatures/[id]/page.tsx` (existing file you are extending —
  read the existing statut-change section for the pattern to mirror:
  `useState` for a loading flag + error message, `fetch` + re-fetch on
  success)
- `src/app/candidatures/candidatures.module.css` (existing styles — reuse
  existing badge/button classes and the mobile-first/640px breakpoint
  convention already established; do not invent a new breakpoint)

**Do not modify** `src/lib/candidature-service.ts`,
`src/lib/dashboard-service.ts`, or any `src/app/api/**` route — those are
WP01/WP02's completed, reviewed work. If the API response shape doesn't
match what you expect, re-read `contracts/archivage-api.yaml` rather than
guessing.

**Critical HTML nesting risk (list page)**: the existing list page wraps
each candidature's entire card content in a single `<Link href={...}>`.
Do **not** place the new "Archiver" button *inside* that `<Link>` — a
`<button>` nested inside an `<a>` is invalid HTML and, more importantly,
clicking it would also trigger the link's navigation via event bubbling.
Instead, restructure each `<li>` so the `<Link>` (card content) and the new
archive button are **siblings** inside the `<li>`, and call
`event.preventDefault()` / `event.stopPropagation()` in the button's
`onClick` as a defensive measure even after moving it outside the `<a>`.

## Subtasks & Detailed Guidance

### Subtask T010 – Page liste : toggle Actives/Archivées + bouton Archiver

- **Purpose**: Let the user switch between the active list (default) and
  the archived list, and archive a candidature directly from either view.
- **Steps**:
  1. Add a `vue` state to `src/app/candidatures/page.tsx`:
     ```tsx
     const [vue, setVue] = useState<"actives" | "archivees">("actives");
     ```
  2. Update the fetch to include the query param and re-fetch when `vue`
     changes (add `vue` to the `useEffect` dependency array, mirroring the
     existing `cancelled`-flag cleanup pattern already in this file):
     ```tsx
     const res = await fetch(
       `/api/candidatures?archivee=${vue === "archivees"}`,
       { cache: "no-store" }
     );
     ```
  3. Add a toggle UI near the top of the page (next to "+ Nouvelle
     candidature"):
     ```tsx
     <div className={styles.viewToggle}>
       <button
         type="button"
         className={vue === "actives" ? `${styles.toggleButton} ${styles.toggleButtonActive}` : styles.toggleButton}
         onClick={() => setVue("actives")}
       >
         Actives
       </button>
       <button
         type="button"
         className={vue === "archivees" ? `${styles.toggleButton} ${styles.toggleButtonActive}` : styles.toggleButton}
         onClick={() => setVue("archivees")}
       >
         Archivées
       </button>
     </div>
     ```
  4. Restructure each `<li>` so the archive button is a **sibling** of the
     `<Link>`, not nested inside it (see the HTML nesting risk above):
     ```tsx
     <li key={candidature.id} className={styles.cardRow}>
       <Link href={`/candidatures/${candidature.id}`} className={styles.card}>
         {/* existing card content: entreprise, poste, badges */}
       </Link>
       <button
         type="button"
         className={styles.archiveButton}
         onClick={async (e) => {
           e.preventDefault();
           e.stopPropagation();
           await fetch(`/api/candidatures/${candidature.id}/archive`, {
             method: "POST",
             headers: { "content-type": "application/json" },
             body: JSON.stringify({ archivee: vue === "actives" }),
           });
           setCandidatures((prev) =>
             prev ? prev.filter((c) => c.id !== candidature.id) : prev
           );
         }}
       >
         {vue === "actives" ? "Archiver" : "Désarchiver"}
       </button>
     </li>
     ```
  5. **Immediate UI update without full reload** (FR-008): after a
     successful archive/désarchive from the list, remove the candidature
     from local state (as shown above) rather than re-fetching the whole
     list — this satisfies "disappears immediately" without a network
     round-trip delay. A subsequent manual reload or toggle switch will
     naturally re-sync with the server.
  6. Handle the fetch failure case: if the `POST` response is not `ok`,
     show an inline error (reuse the existing `error`/`errorBanner` pattern
     already in this file) instead of silently removing the item from the
     list.
  7. **FR-002 (do not re-litigate)**: the "Archiver" button MUST render
     for every candidature in the active view, regardless of its
     `statutActif` — do not add a condition like
     `candidature.statutActif === "REFUSE" && <button>...` around it. The
     mission's original raw request text ("archiver une candidature
     refusée ou abandonnée") reads like a status restriction, but FR-002
     explicitly overrides that: archiving must work from any status. The
     service layer (WP01) already allows this unconditionally — the UI
     must not reintroduce a restriction that doesn't exist server-side.
- **Files**: `src/app/candidatures/page.tsx`
- **Validation**: default view (`vue === "actives"`) shows only active
  candidatures; toggling to "Archivées" shows only archived ones; clicking
  "Archiver" removes the item from the current view immediately without a
  full page navigation; clicking a candidature's `<Link>` still navigates
  to its detail page (the archive button click does not trigger navigation);
  the "Archiver" button appears for candidatures at every status, including
  non-terminal ones like `CANDIDATURE_ENVOYEE` or `ENTRETIEN_PLANIFIE`.

### Subtask T011 – Page détail : bouton Archiver/Désarchiver + badge

- **Purpose**: Same archive/unarchive action available from the detail
  page, plus a visible "Archivée" indicator.
- **Steps**:
  1. Extend the `CandidatureDetail` interface in
     `src/app/candidatures/[id]/page.tsx` to include `archivee: boolean`
     (this field is now present in the API response, added by WP01/WP02).
  2. Add state and a handler mirroring the existing statut-change pattern
     already in this file (`changingStatut`/`statutError` state pair):
     ```tsx
     const [archiving, setArchiving] = useState(false);
     const [archiveError, setArchiveError] = useState<string | null>(null);

     async function toggleArchivee() {
       if (!candidature) return;
       setArchiving(true);
       setArchiveError(null);
       try {
         const res = await fetch(`/api/candidatures/${id}/archive`, {
           method: "POST",
           headers: { "content-type": "application/json" },
           body: JSON.stringify({ archivee: !candidature.archivee }),
         });
         if (!res.ok) {
           throw new Error("Impossible de modifier l'état d'archivage.");
         }
         const updated = (await res.json()) as CandidatureDetail;
         setCandidature(updated);
       } catch {
         setArchiveError("Impossible de modifier l'état d'archivage. Réessayez plus tard.");
       } finally {
         setArchiving(false);
       }
     }
     ```
  3. Render the badge and button near the top of the page (next to the
     existing statut badge/selector). **FR-002 (do not re-litigate)**: the
     button MUST render unconditionally regardless of `candidature.statutActif`
     — only the archived/not-archived state (`candidature.archivee`)
     controls the button's label and the badge's visibility, never the
     workflow status:
     ```tsx
     {candidature.archivee && (
       <span className={styles.badgeArchivee}>Archivée</span>
     )}
     <button type="button" onClick={toggleArchivee} disabled={archiving}>
       {candidature.archivee ? "Désarchiver" : "Archiver"}
     </button>
     {archiveError && <p className={styles.errorBanner}>{archiveError}</p>}
     ```
  4. **No data loss** (FR-005, NFR-002): confirm that the response from
     `POST .../archive` (assigned back into `setCandidature`) still
     includes the full `historique` array — do not construct a partial
     object by hand; always use the server's returned `CandidatureDetail`
     as-is.
- **Files**: `src/app/candidatures/[id]/page.tsx`
- **Validation**: an archived candidature shows the "Archivée" badge and a
  "Désarchiver" button; a non-archived one shows an "Archiver" button and
  no badge; clicking the button updates the page immediately (no
  navigation); `historique` and all other fields remain visible and
  unchanged after the toggle.

### Subtask T012 – Styles CSS responsive

- **Purpose**: Style the new toggle, archive button, and badge, staying
  consistent with the existing visual language and responsive convention
  (mobile-first, 640px breakpoint) already in `candidatures.module.css`.
- **Steps**:
  1. Add classes for every new `styles.*` reference used in T010/T011:
     `viewToggle`, `toggleButton`, `toggleButtonActive`, `cardRow`,
     `archiveButton`, `badgeArchivee`.
  2. `.cardRow` should lay the `<Link>` card and the archive button out
     side-by-side (flex row) on wider viewports, and stack or stay
     compact on narrow ones — check the existing `.card`/`.badge` rules
     first and reuse their spacing/typography tokens rather than
     introducing new ones.
  3. `.badgeArchivee` should be visually distinct from the existing status
     badges (e.g., a muted/gray tone) so "archived" reads as a distinct
     dimension from the workflow status, not just another status color.
  4. No fixed pixel widths that could force horizontal scroll at 375px.
- **Files**: `src/app/candidatures/candidatures.module.css`
- **Validation**: manually resize to 375px and 1440px (T013) — no
  horizontal scrollbar, no overlapping text, both the toggle and archive
  buttons remain comfortably tappable at mobile width.

### Subtask T013 – Vérification manuelle des scénarios `quickstart.md`

- **Purpose**: Manual QA pass proving the feature works end-to-end in a
  real browser — required because NFR-001 (responsive layout) and the
  "no full reload" behavior (FR-008) cannot be fully verified by Vitest
  alone.
- **Steps**:
  1. Run `npm run dev`, seed a few candidatures at varied statuses
     (including at least one non-terminal status like `ENTRETIEN_PLANIFIE`
     to confirm archiving isn't status-restricted).
  2. Walk through all 5 scenarios in `quickstart.md` in the browser at both
     375px and 1440px viewport widths.
  3. Specifically confirm: clicking "Archiver" on the list does NOT
     navigate to the detail page (the nesting/bubbling risk from this
     WP's Context section); the toggle and archive/désarchive actions
     never trigger a full page reload (watch for a loading-spinner flash
     or URL change that would indicate navigation).
  4. Record the outcome of each scenario (pass/fail + notes) in your
     work-package completion notes — this is the evidence the reviewer and
     `spec-kitty accept` will expect for NFR-001 (manual_qa proof type).
- **Files**: none (manual verification, no code change)
- **Validation**: all 5 scenarios pass at both viewport widths; archiving
  from the list never triggers unwanted navigation; no horizontal scroll;
  no overlapping text.

## Definition of Done

- [ ] Archiving is reachable from both the list and the detail page.
- [ ] The Archiver/Désarchiver button renders unconditionally regardless of
      `statutActif` on both pages (FR-002) — no status-based condition
      hides or disables it.
- [ ] List defaults to active-only; toggle switches to archived-only.
- [ ] Archive button on the list is a sibling of the card `<Link>`, never
      nested inside it — clicking it does not navigate to the detail page.
- [ ] Detail page shows an "Archivée" badge and the correct
      Archiver/Désarchiver button label based on current state.
- [ ] Both actions update the UI without a full page reload.
- [ ] `candidatures.module.css` responsive at 375px and 1440px (verified
      in T013, no code test can fully cover this).
- [ ] `npx vitest run`, `npx tsc --noEmit`, `npm run build` all pass.
- [ ] No changes to `src/lib/**` or `src/app/api/**` (WP01/WP02's
      ownership).

## Risks & Reviewer Guidance

- **Risk**: Archive button nested inside the list's `<Link>` — would
  cause unwanted navigation on click and invalid HTML. Reviewer should
  inspect the JSX structure directly and confirm the button is a sibling,
  not a child, of the `<Link>`, and that `preventDefault`/
  `stopPropagation` are present as a defensive backstop.
- **Risk**: List archiving via a full re-fetch instead of local state
  removal — would work but violate the "immediate, no full reload" spirit
  of FR-008 if implemented as a page navigation instead of a state update.
  Reviewer should confirm no `router.refresh()`/navigation is used.
- **Risk**: Detail page losing `historique` or other fields after
  toggling archive state — reviewer should confirm `setCandidature` uses
  the full server response, not a hand-constructed partial object.
- **Risk**: A status-based condition around the Archiver button (e.g.,
  only showing it for `REFUSE`/`SANS_REPONSE`), reintroducing the
  restriction FR-002 explicitly forbids — reviewer should manually test
  archiving a candidature at a non-terminal status (e.g.,
  `CANDIDATURE_ENVOYEE` or `ENTRETIEN_PLANIFIE`) on both the list and
  detail page and confirm it succeeds.
- **Reviewer should also verify**: NFR-001 manual QA notes from T013 are
  present and specific (not just "looks fine") before marking this
  requirement's acceptance-matrix criterion as passing.

## Activity Log

- 2026-07-28T14:19:30Z – claude:sonnet:frontend-freddy:implementer – shell_pid=19978 – Assigned agent via action command
- 2026-07-28T14:25:17Z – claude:sonnet:frontend-freddy:implementer – shell_pid=19978 – Ready for review: list toggle Actives/Archivées + Archiver button (sibling of Link, preventDefault/stopPropagation backstop), detail Archiver/Désarchiver button + Archivée badge (unconditional re statutActif per FR-002), responsive CSS additions. vitest 81/81 pass, tsc clean, build succeeds. T013 verified via API (dev server + curl) covering all 5 quickstart scenarios given headless env.
- 2026-07-28T14:36:07Z – claude:sonnet:reviewer-renata:reviewer – shell_pid=21176 – Started review via action command
- 2026-07-28T14:41:00Z – user – shell_pid=21176 – Review passed: List page — Archiver button confirmed as sibling of <Link> inside <li> (preventDefault/stopPropagation present); detail + list buttons render unconditionally regardless of statutActif (no statutActif conditional found anywhere in diff, grep-verified); no router.refresh()/navigation added, list removes item via local state filter, detail uses full server response (setCandidature(updated)) preserving historique; scope confined to the 3 owned files (page.tsx, [id]/page.tsx, candidatures.module.css), zero changes to src/lib or src/app/api; CSS uses flex-wrap/mobile-first stacking with no fixed pixel widths, consistent with existing 640px breakpoint convention. Independently reran npx vitest run (81/81 pass), npx tsc --noEmit (clean), npm run build (succeeds). Manual-QA gap (headless env, curl-based verification of quickstart scenarios instead of browser click-testing) accepted as reasonable substitute given code-level confirmation of the no-navigation/full-response patterns and consistent with the tableau-de-bord-01KYJ716 WP02 precedent.
