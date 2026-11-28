# GreenHealth: technical requirements

Status: draft for v1.0 · Owner: Aayush Modi · Last updated: 2026-11-28 · Rules: `docs/STANDARDS.md`

## 1. Current state

Next.js 15.2.3 (App Router), Firebase (Auth, Firestore, Storage rules), Cloudinary,
Genkit with Google Gemini for identification, disease detection and an assistant,
Firebase Functions, leftover Prisma and NextAuth code.

Problems found by reading the code:

| Area | Problem | Effect |
| --- | --- | --- |
| Secrets | A standalone Google API key (`API_KEY = "AIza…"`) is in the history of `docs/blueprint.md`; `localhost.key` (private key) is committed | Treat the key as leaked: revoke it. History keeps both |
| Security | Next.js 15.2.3; `npm audit`: 10 critical, 49 high (includes a critical RCE in the React flight protocol, fixed in 15.5.x) | Remote code execution risk if deployed |
| Security | Firestore: anyone can read every user profile, plant, disease check and post; `create` does not check that `userId` is the signed-in user | Data exposure; impersonation |
| Security | `POST /api/identify` takes any `photoUrl`, has no sign-in, rate limit or cap | Open proxy to the Gemini bill; server fetches arbitrary URLs |
| Security | `/api/test` and `/test-db` reachable; `/api/upload` skips auth in development mode | Debug surfaces in production |
| Architecture | Three auth paths (Firebase Auth, NextAuth, an in-memory `register` route "since PostgreSQL has been removed"), Prisma imports with no database | Confusing, broken flows |
| Architecture | `postinstall` script writes shims into `node_modules` | Fragile builds; hides real dependency problems |
| Repo | `*.disabled` route files, `temp.ts`, `generate-cert.js`, `generate-icons.js`, `start-app.js`, four dev scripts, two ESLint configs, `functions/` unused by the app, `remoteconfig.template.json`, `.hintrc` | Dead code and noise |
| Tests | None | No safety net |

## 2. Target architecture (v1.0)

```mermaid
flowchart LR
  B[Browser, mobile first] --> N[Next.js 15.5+ on Vercel]
  N -->|Firebase Auth incl. anonymous guests| FA[Firebase Auth]
  N --> R[Route handler /api/diagnose]
  R --> V[Verify ID token, rate limit, daily cap]
  V --> C[Cloudinary signed upload, own folder]
  V --> G[Gemini via Genkit: identify + diagnose, JSON schema]
  N --> FS[Firestore: users/{uid}/plants, reminders]
```

Decisions:

| # | Decision | Why |
| --- | --- | --- |
| 1 | Firebase Auth only; guests use anonymous sign-in | One auth system; guests still get a uid for rules and rate limits; upgrade to a full account keeps their data |
| 2 | Remove NextAuth, Prisma, the in-memory register route, Functions and the debug routes | They are unused or broken |
| 3 | One `POST /api/diagnose` that identifies and diagnoses in a single structured Gemini call | Fewer calls, lower cost, one result screen |
| 4 | The server receives the image (or a Cloudinary public id from our own folder), never an arbitrary URL | Removes server-side fetching of untrusted URLs |
| 5 | Cloudinary for images (free plan, signed uploads, folder per uid, EXIF stripped) | Firebase Storage on new projects needs Blaze |
| 6 | Vercel Hobby for hosting, Firebase Spark for Auth and Firestore | Free; App Hosting needs Blaze |
| 7 | Data nested under `users/{uid}` | Simple, enforceable rules |

## 3. Data model (Firestore)

```text
users/{uid}                    { createdAt, displayName?, isAnonymous }
users/{uid}/plants/{plantId}   { name, species?, photoPublicId, createdAt, waterEveryDays, lastWateredAt }
users/{uid}/diagnoses/{id}     { plantId?, species, health, issue, confidence, steps[], model, createdAt }
usage/{yyyy-mm-dd}             { count }   (server only, for the daily cap)
```

Rules: a user reads and writes only `users/{their uid}/**`; field types and sizes
validated; `usage` writable by the Admin SDK only; everything else denied. Rules are
tested with the Firebase emulator in CI.

## 4. API

`POST /api/diagnose` (multipart: `image` ≤ 5 MB JPEG/PNG/WebP, or `sample` id)

- Requires a Firebase ID token (anonymous accounts allowed).
- Limits: 5 per hour per uid, a global daily cap; over the cap returns 429 `daily_limit`.
- Response: `{ species: { name, confidence }, alternatives: [...], health:
  "healthy" | "issue", issue?: { name, confidence, signs[] }, steps: [3 items],
  disclaimer, model }`.
- Errors as `{ error: { code, message } }`, no stack traces.

## 5. Security and privacy

- Revoke the leaked key, regenerate the local certificate, then remove `localhost.key`
  and `localhost.crt` from the repo. History rewrite is optional once the key is
  revoked; the README notes it.
- Firebase web config from `NEXT_PUBLIC_*` env, key restricted to the production
  domains in Google Cloud. App Check (reCAPTCHA Enterprise free tier) on Firestore.
- Gemini key server-only; spend cap and budget alert; kill switch env
  `AI_ENABLED=false` shows a friendly message.
- Security headers and CSP; `npm audit --audit-level=high` and gitleaks in CI.
- Privacy page: photos go to Cloudinary and Google Gemini; guest photos deleted after
  24 hours; account deletion removes Firestore data and Cloudinary images.

## 6. Frontend

- Pages: `/` (diagnose), `/result/[id]` (guest results kept in memory, saved results
  from Firestore), `/garden`, `/sign-in`, `/privacy`.
- Mobile first, camera capture via `<input type="file" accept="image/*" capture>`,
  WCAG 2.2 AA, states for every async step, design tokens in Tailwind.

## 7. Testing and CI

- Unit (Vitest): result parsing, rate limiter, reminder dates.
- Rules (Firebase emulator): every allow and deny case.
- End-to-end (Playwright, Gemini mocked): guest diagnose flow, sign in and save, delete
  account; axe on each page at 375 px and 1280 px.
- Evaluation script on 30 licensed labelled photos, results CSV with model and date.

## 8. Deployment

Vercel (env: Firebase public config, `GEMINI_API_KEY`, Cloudinary keys, Admin SDK
service account as an encrypted env var, limits). Firestore rules and indexes deployed
with the Firebase CLI from CI. Uptime monitor on `/api/health`.

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| Gemini cost or free-tier data use | Paid tier with cap, or clear notice; daily cap; kill switch |
| Wrong diagnosis harms a plant | Confidence label, alternatives, "not professional advice", links to extension-service guides |
| Upgrading Next.js and Genkit breaks the build | Upgrade first on a branch with tests; remove the `postinstall` shim and fix real issues |
