# GreenHealth: improvement plan

P0 must ship, P1 should, P2 could. One phase at a time on branches; nothing pushed or
deployed without the owner's go-ahead.

## Phase 0: stop the leaks (now)

| P | What | Why | Check |
| --- | --- | --- | --- |
| Done | Google API key in `docs/blueprint.md` history: owner confirmed on 2026-11-28 it is no longer active | The repo is public; deleting the file did not remove the key | Owner confirmation |
| Done | Removed `localhost.key`/`localhost.crt` and ignored `*.key`, `*.crt`, `*.pem`; `generate-cert.js` makes a local cert when needed | A committed private key is never trusted | `git ls-files` has no key files; gitleaks clean on HEAD |
| Decided | Keep the portfolio card while the work happens (owner decision, 2026-11-28); switch it to the live URL when v1 ships | Owner preference | Card updated at launch |

## Phase 1: clean up

| P | What | Why | Check |
| --- | --- | --- | --- |
| P0 | Delete NextAuth, Prisma, in-memory register, `/api/test`, `/test-db`, `*.disabled`, `temp.ts`, unused scripts, `functions/`, duplicate ESLint config, Remote Config template | Dead and broken paths | App builds; no imports of removed modules |
| P0 | Remove community and assistant pages from `main` | Out of v1 scope | Routes return 404 |
| P0 | Remove the `postinstall` shim; fix real dependency issues | Builds must be honest | Clean install builds |
| P0 | Upgrade Next.js to the current 15.x patch, Genkit and Firebase SDKs; lockfile refreshed | Critical RCE and 49 high findings | `npm audit --audit-level=high` passes |

## Phase 2: secure the data and the AI route

| P | What | Why | Check |
| --- | --- | --- | --- |
| P0 | New Firestore rules per TRD §3 with emulator tests | Users see only their own data | All rules tests pass in CI |
| P0 | `POST /api/diagnose` with token check, per-uid limit, daily cap, kill switch, no arbitrary URLs | Cost and SSRF control | Tests for 401, 429, `daily_limit`, `AI_ENABLED=false` |
| P0 | Cloudinary signed uploads into `uid` folders, EXIF stripped | Privacy; stop strangers hosting files | Upload test checks folder and missing GPS tags |
| P1 | App Check on Firestore | Blocks scripted abuse | Requests without App Check are rejected in staging |

## Phase 3: the v1 product

| P | What | Why | Check |
| --- | --- | --- | --- |
| P0 | Guest flow with anonymous auth and sample photos | The 60-second path | Playwright: sample → result |
| P0 | Result screen with confidence, alternatives, three steps, disclaimer | Honest, useful output | Snapshot and e2e tests |
| P0 | Garden: save plant, watering interval, "water today" list | The reason to sign in | e2e: sign in, save, mark watered |
| P0 | Delete account and data | Privacy | e2e confirms data and images removed |
| P0 | Accessibility and responsive pass | Everyone can use it | axe zero; keyboard-only run |

## Phase 4: measure, ship, link

| P | What | Why | Check |
| --- | --- | --- | --- |
| P0 | Evaluation on 30 licensed labelled photos | Real accuracy numbers, not guesses | Results CSV and README table with date and model |
| P0 | CI: lint, types, unit, rules, e2e, audit, gitleaks, build | Keep `main` safe | Green on `main` |
| P0 | Deploy to Vercel + Firebase Spark; uptime monitor; budget alert | Live and capped | Live URL works on a phone after idle |
| P0 | README rewrite, `CHANGELOG.md`, tag `v1.0.0`; portfolio "Try it" link | Honest showcase | Links work |

## Definition of done

A guest on a phone gets a diagnosis from a sample photo in under 60 seconds. Rules
tests prove users see only their own data. No high or critical audit findings.
Accuracy numbers in the README come from the evaluation script.
