# GreenHealth

Take a photo of a houseplant and find out what it is, what is wrong with it, and what
to do next. Built with Next.js, Firebase and Google Gemini.

**[Take the tour](https://aayush1259.github.io/GreenHealth-Plant-Care-System/)**: the app's own screens in a phone, with
sample answers and no AI. The full app is not online yet, but you can [run it on your computer](#run-it-locally).

**Status:** being rebuilt into v1.0. What is
changing and why: [PRD](docs/PRD.md) · [technical design](docs/TRD.md) ·
[plan](docs/PLAN.md) · [engineering standards](docs/STANDARDS.md).

## What it does

- **Plant identification** from a photo: name, scientific name, care, light, water,
  soil and ecosystem notes (Gemini).
- **Disease check** from a photo: likely problem, causes, treatment and prevention,
  with the model's own confidence when it gives one.
- **Garden**: save plants with a photo and set care reminders. A repeating reminder moves to
  its next date when you tick it (Firebase Auth and Firestore).
- **Photos** are made smaller in the browser, which also drops hidden data such as GPS. A HEIC photo
  that the browser cannot open is sent as it is.
  Garden and profile photos are stored in Cloudinary; photos you only check are not stored.
- **Any screen**: phones, foldables, tablets and desktop, and it can be installed as an app.
  Reminders show while the app is open; background checks depend on the browser.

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
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shares those limits between server copies. Needed on Vercel |

The build needs the Firebase variables, because pages render on the server. Deploy
the database and storage rules with `npm run deploy:rules` (Firebase CLI).

### Without any accounts or keys

The Firebase emulator gives you a local sign-in and database (needs Java and the Firebase CLI):

```bash
firebase emulators:start --only auth,firestore --project demo-greenhealth
```

In `.env.local` set `NEXT_PUBLIC_FIREBASE_EMULATOR=true`,
`NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-greenhealth` and any text for the API key. The switch
only works for project ids that start with `demo-`, which never exist online. Photo checks
still need a Gemini key.

## Tests

```bash
npm test          # Vitest: AI safety checks, both AI flows (Gemini mocked), sign-in tokens, reminders
npm run typecheck
npm run build
npm run eval      # accuracy on 54 labelled photos. Needs a Gemini key and makes 54 calls
npm run tour      # builds the tour page from the app's own screens, into tour/dist
```

`npm run eval` sends 54 photos of 13 kinds of plant (34 sick, 20 healthy) from the public
[PlantDoc](https://github.com/pratikkayal/PlantDoc-Dataset) set (CC BY 4.0) through the app's own
code, and writes `eval/results.json`. **It has not been run yet, so the accuracy is not known.**
These are crop leaves, not houseplants, and Gemini may have seen the photos before, so a score
here can be higher than in real use.

## Security

- **Every AI call is authenticated.** The browser sends a Firebase ID token; the server
  verifies its signature, project and expiry with Google's keys. Visitors get a guest
  (anonymous) account, so they can try the app without signing up. Enable the
  **Anonymous** sign-in provider in Firebase for this to work.
- **Never trusting the browser:** the server checks each photo by its file signature
  (JPEG, PNG, WebP, HEIC), its size (5 MB) and its source (uploads, or https images from
  this app's Cloudinary or the sample-photo hosts; nothing else is fetched).
- **Rate limits:** per user and per address per hour, plus a daily cap; `AI_ENABLED=false`
  switches AI off. Vercel runs several copies of the server, so the counts are kept in Redis.
  In a test with three copies and a limit of 3, one visitor got 9 photos through with counts in
  memory and 3 with Redis. Addresses are stored only as a fingerprint. If Redis is down, each
  copy counts for itself.
- **Row-level access:** Firestore rules give each member access to their own profile,
  plants, reminders and activity only; guests cannot write anything; nobody can give
  themselves a role. Storage rules allow only images up to 5 MB in the user's own folder.
- **Signed uploads:** with `CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET` set, every
  Cloudinary upload is signed by the server for a signed-in member's own folder and image
  formats only; guests cannot store files (their photo goes straight to the AI). Delete the
  unsigned upload preset in Cloudinary before going live. Note that Cloudinary delivery URLs
  are public links: anyone with the exact URL can view that image.
- **Headers:** HSTS, a Content Security Policy that blocks framing and plugins, nosniff,
  referrer and permissions policies. AI output is shown as plain text, never run.
- **Dependencies:** `npm audit` reports no known vulnerabilities. There are no admin pages,
  webhooks or API routes; the server functions are the two AI checks and upload signing.

## Words used here

| Word | What it means |
| --- | --- |
| Gemini | Google's AI model. It looks at the photo and answers in text |
| Firebase Auth and Firestore | Google services for sign-in and for storing data |
| Cloudinary | A service that stores photos |
| Emulator | A copy of Firebase that runs on your own computer, for testing |
| ID token | A signed pass from sign-in, which the server checks on every AI call |
| File signature | The first bytes of a file, which show what it really is, whatever its name says |
| Rate limit and daily cap | The most AI calls one person may make in an hour, and everyone together in a day |
| Redis | A small, fast store that several copies of the server can share |
| Signed upload | An upload that the server has approved first |
| HSTS, Content Security Policy, nosniff | Browser safety rules: always use https, load only files from known places, and never guess a file's type |

## Still to do in v1.0

- Rules tests with the Firebase emulator, and end-to-end tests.
- Clean-up of the remaining lint warnings (mostly unused variables).

## Tech stack

Next.js 15 (App Router) · React · TypeScript · Tailwind CSS · Firebase Auth, Firestore
and Storage · Cloudinary · Google Gemini (`@google/genai`) · Vitest.

## Licence

MIT. See [LICENSE](LICENSE).
