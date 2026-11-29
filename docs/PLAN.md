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
| Done | Deleted NextAuth, the Prisma stub and every route using it, the in-memory register, `/api/test`, `/test-db`, `/api/upload` and the `use server` Cloudinary helper (it exposed upload and delete to any browser), `*.disabled`, `temp.ts`, unused scripts, `functions/`, the unused ESLint config, Remote Config, Data Connect and Realtime Database config, 23 unused modules and 28 unused packages; Firebase web config now read from env | Dead and broken paths | Build passes; removed routes return 404 |
| Done | Removed community and assistant pages; bottom nav is Home, Garden, Profile | Out of v1 scope | Routes return 404 |
| Done | Removed the `postinstall` shim and the missing local `dataconnect-generated` dependency that broke `npm install`; removed `ignoreBuildErrors` and fixed the hidden type error (profile preferences called an unimported function) | Builds must be honest | Clean install, type check and build pass |
| Done | Next.js 15.5.29; Genkit replaced by the official `@google/genai` SDK (removed 524 packages); Zod 4; patched grpc-js, PostCSS and uuid via overrides; Vitest 5; ESLint 9.39: `npm audit` 0 vulnerabilities (was 10 critical, 49 high) | Critical RCE and 49 high findings | `npm audit`: 0 critical |

## Phase 2: secure the data and the AI route

| P | What | Why | Check |
| --- | --- | --- | --- |
| Done (rules) | Firestore and Storage rules for the current data model: users reach only their own profile, plants, reminders, activity and images; no self-assigned roles; images only, 5 MB. Emulator tests still to add | Users see only their own data | Rules reviewed; emulator tests pending |
| Done (partly) | AI Server Actions now check the image (no arbitrary URLs: blocks SSRF), a per-visitor hourly limit, a daily cap and an `AI_ENABLED` switch; the unused `/api/identify` route and unguarded exports were removed; the fake confidence default and stub fertiliser tool were removed. Still to do: limits tied to a verified sign-in | Cost and SSRF control | 20 Vitest tests |
| P0 | Cloudinary signed uploads into `uid` folders, EXIF stripped | Privacy; stop strangers hosting files | Upload test checks folder and missing GPS tags |
| P1 | App Check on Firestore | Blocks scripted abuse | Requests without App Check are rejected in staging |
| Done | Cleared the remaining high advisories (see Phase 1) | | `npm audit`: 0 |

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
