# GreenHealth

Take a photo of a houseplant and find out what it is, what is wrong with it, and what
to do next. Built with Next.js, Firebase and Google Gemini.

**Live demo:** coming soon (Vercel). **Status:** being rebuilt into v1.0. What is
changing and why: [PRD](docs/PRD.md) · [technical design](docs/TRD.md) ·
[plan](docs/PLAN.md) · [engineering standards](docs/STANDARDS.md).

## What it does

- **Plant identification** from a photo: name, scientific name, care, light, water,
  soil and ecosystem notes (Gemini).
- **Disease check** from a photo: likely problem, causes, treatment and prevention,
  with the model's own confidence when it gives one.
- **Garden**: save plants and set care reminders (Firebase Auth and Firestore).
- **Image upload** through Cloudinary.

Results are AI-generated and can be wrong; they are not professional advice.

## Run it locally

You need Node.js 20+, a Firebase project (Auth and Firestore), a Cloudinary account and
a [Google AI Studio](https://aistudio.google.com/apikey) key for Gemini.

```bash
git clone https://github.com/Aayush1259/GreenHealth-Plant-Care-System.git
cd GreenHealth-Plant-Care-System
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3001
```

Environment variables (all listed in [`.env.example`](.env.example)):

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase web app config (API key, auth domain, project id, storage bucket, sender id, app id) |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary upload settings |
| `GOOGLE_GENAI_API_KEY` | Gemini key (server only) |
| `GEMINI_MODEL` | Optional model name, default `gemini-2.5-flash` |
| `AI_ENABLED`, `AI_RATE_LIMIT_PER_HOUR`, `AI_DAILY_CAP` | Safety switch and limits for AI calls |

The build needs the Firebase variables, because pages render on the server. Deploy
the database and storage rules with `npm run deploy:rules` (Firebase CLI).

## Tests

```bash
npm test          # Vitest: AI safety checks and both AI flows, with Gemini mocked
npm run typecheck
npm run build
```

## Security

- **AI calls** run on the server only. Each one checks the image first (an uploaded
  photo up to 5 MB, or an https image from this app's Cloudinary or the sample-photo
  hosts; nothing else is fetched), then applies a per-visitor hourly limit and a daily
  cap, and can be switched off with `AI_ENABLED=false`.
- **Firestore rules** give each signed-in user access to their own profile, plants,
  reminders and activity only; users cannot give themselves a role. **Storage rules**
  allow only images up to 5 MB in the user's own folder.
- **Dependencies:** `npm audit` reports no known vulnerabilities.

## Still to do in v1.0

- Guest mode, so visitors can try a diagnosis without an account.
- Per-user AI limits tied to sign-in (today's limits are per server instance).
- Signed Cloudinary uploads into each user's own folder.
- Rules tests with the Firebase emulator, and end-to-end tests.
- Clean-up of 189 lint warnings (mostly unused variables).

## Tech stack

Next.js 15 (App Router) · React · TypeScript · Tailwind CSS · Firebase Auth, Firestore
and Storage · Cloudinary · Google Gemini (`@google/genai`) · Vitest.

## Licence

MIT. See [LICENSE](LICENSE).
