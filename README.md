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
- Prototype pages for a community feed and an AI assistant (removed in v1.0).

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
| `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary server credentials (server only) |
| `GOOGLE_GENAI_API_KEY` | Gemini key used by the identification, diagnosis and assistant flows (server only) |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Legacy NextAuth settings, removed in v1.0 |

## Known issues being fixed in v1.0

- Next.js 15.2.3 has known security advisories; v1.0 moves to the current patched release.
- Firestore rules are too open (any visitor can read profiles and diagnoses); v1.0
  limits every user to their own data, with tests.
- The identify API has no sign-in or rate limit; v1.0 adds both and a daily cap.
- Three sign-in paths overlap (Firebase Auth, NextAuth and an in-memory register);
  v1.0 keeps Firebase Auth only, with guest mode.
- There are no automated tests yet.

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Firebase Auth and Firestore ·
Cloudinary · Genkit with Google Gemini.

## Licence

MIT. See [LICENSE](LICENSE).
