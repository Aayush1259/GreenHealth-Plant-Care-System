# GreenHealth

Take a photo of a houseplant and find out what it is, what is wrong with it, and what
to do next. Built with Next.js, Firebase and Google Gemini.

**Status:** prototype, being rebuilt into v1.0. A live demo link will appear here when
v1.0 ships. What is changing and why: [PRD](docs/PRD.md) · [technical design](docs/TRD.md)
· [plan](docs/PLAN.md) · [engineering standards](docs/STANDARDS.md).

## What it does today

- **Plant identification** from a photo (Gemini through Genkit).
- **Disease detection** with suggested treatment.
- **Garden**: save plants and set care reminders (Firebase Auth and Firestore).
- **Image upload** through Cloudinary.

Results are AI-generated and can be wrong; they are not professional advice.

## Run it locally

You need Node.js 20+, a Firebase project (Auth and Firestore), a Cloudinary account and
a Google AI Studio key for Gemini.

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
| `GOOGLE_GENAI_API_KEY` | Gemini key used by identification and diagnosis (server only) |

The build needs the Firebase variables, because pages render on the server.

## Known issues being fixed in v1.0

- Firestore rules are too open (any visitor can read profiles and diagnoses); v1.0
  limits every user to their own data, with tests.
- The identify API has no sign-in or rate limit; v1.0 adds both and a daily cap.
- Browser uploads use an unsigned Cloudinary preset; v1.0 moves to signed uploads in
  each user's own folder.
- Guest mode (try it without an account) is not built yet.
- There are no automated tests yet.

Fixed in the Phase 1 clean-up: Next.js upgraded to 15.5.29 (no critical advisories
left), one sign-in system (Firebase Auth), debug pages and stub API routes removed,
unused code and packages removed, type errors no longer hidden at build time.

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Firebase Auth and Firestore ·
Cloudinary · Genkit with Google Gemini.

## Licence

MIT. See [LICENSE](LICENSE).
