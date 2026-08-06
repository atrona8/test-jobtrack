---
cycle_number: 1
wp_id: WP06
mission_slug: gateway-multitenant-loadbalancing-01KZ91KN
reviewer_agent: "claude:sonnet:reviewer-renata:reviewer"
verdict: rejected
reviewed_at: "2026-08-06T11:38:23Z"
affected_files: []
---

**Issue 1 (blocking)**: The outbound proxy request in `gateway/server.ts`'s
`proxyRequete()` (`http.request(cible, { method: req.method, headers: entetes }, ...)`)
has **no explicit timeout** set (no `.setTimeout()`, no `AbortSignal`). The
passive safety net (`requeteProxy.on("error", ...)`) only fires on a genuine
socket error (e.g. `ECONNREFUSED`/`ECONNRESET`) — it never fires on a
connection that simply hangs with no response. `contracts/gateway-behavior.md`
§ "Répartition de charge et contrôle de santé", point 3, explicitly names
**"connexion refusée/timeout"** as the two failure modes the passive safety
net should react to; only the "refusée" half is actually implemented.

I independently re-verified the HA failover claim (per the review
instructions, not trusting the implementer's reported ~1.237s number) with
two separate live `docker compose up --build` trials against real traffic
(continuous requests every 0.15–0.2s through the gateway, real
`docker compose stop <app-service>` / `start` cycles):

- Trial 1 (stop/start `app-2`): 150/150 requests returned 200, zero
  client-visible failures — but one request took **6.010s** (vs the ~0.07s
  baseline), not ~1.24s.
- Trial 2 (stop/start `app-3`): 120/120 non-rate-limited requests returned
  200 (remaining 30 correctly hit the 120/min rate limit — expected, unrelated
  to HA), zero client-visible failures — one request took **5.409s**.

Both numbers are technically still under the 10s NFR-002 threshold, so the
user-facing guarantee (FR-011, no interrupted service) held in both trials.
But the magnitude (~5–6s, roughly 4-5x the implementer's reported ~1.24s) is
not a fluke of my environment: I timed `docker compose stop app-2` directly
and it completes in ~0.37s wall-clock (`time docker compose stop app-2` →
`0.366 total`) — the container itself dies almost instantly. The multi-second
delay is happening entirely inside the gateway's outbound connection attempt,
consistent with the request hanging on an unacknowledged TCP SYN (packets
silently dropped by the docker bridge network for the now-gone container)
until the OS's own TCP connect-timeout/retry logic eventually surfaces an
error — not a fast `ECONNREFUSED`. That means the current ~5-6s figure is
governed by OS/kernel TCP defaults, not by any code-level guarantee, and
could be materially worse (or better) on a different host/kernel/network
stack. NFR-002's <10s margin is currently resting on that environmental
coincidence, not on a deterministic timeout your code enforces.

**How to fix**: add an explicit timeout to the outbound `http.request()` in
`proxyRequete()` (e.g. `requeteProxy.setTimeout(2000, () => requeteProxy.destroy())`
paired with the existing `"error"` handler, or pass an `AbortSignal.timeout(...)`
the same way `gateway/load-balancer.ts`'s `sonderSante()` already does for the
active health-check probe — reuse that same short-timeout pattern here for
consistency). Calibrate the value and re-verify: re-run quickstart.md
Scenario 4 for real after the fix and record the actual measured number in
this WP's Activity Log (not an estimate) — the current Activity Log entry
("~1.24s ... largement sous les 10s") does not reproduce across independent
runs and should be corrected once the fix is in, per T031's own instruction
to log the measured result, not an estimate.

Everything else in this WP checked out cleanly and does not need rework:
round-robin/health-registry logic in `gateway/load-balancer.ts` (verified
via code reading + the 5 unit tests, all real assertions against production
code, none synthetic), the `gateway/server.ts`/`gateway/config.ts` edits are
narrow and correctly scoped (diffed against WP05's version), `GET /api/health`
does a real `prisma.$queryRaw\`SELECT 1\`` check and returns a clean 503 (not
an unhandled exception) when Postgres is unreachable, `docker-compose.yml`
publishes a host port only on `gateway` (confirmed both by reading the YAML
and live via `docker compose ps` while the stack was up), the all-instances-down
edge case returns an explicit 503 on both protected and public routes
(verified live), instance recovery after restart works (verified live), scope
is clean (`git show --stat` on 7e73b8c touches exactly the expected files),
and `npx vitest run` (146/146), `npx tsc --noEmit`, and `npm run build` are
all clean.
