# GreenHealth: technical design

Status: matches the code · Owner: Aayush Modi · Last updated: 2026-12-30 · Rules: `docs/STANDARDS.md`

## Overview

```mermaid
flowchart LR
  B[Browser: makes the photo smaller, drops GPS data] -->|photo and sign-in token| A[Server action]
  A --> G[guard.ts: who, what, how many]
  G -->|counts| R[(Redis)]
  G --> M[Gemini: photo, instructions, answer format]
  M --> Z[Zod checks the answer]
  Z -->|clear answer| P[Result page]
  Z -->|unclear or incomplete| N[This photo was not checked]
  B --> F[(Firestore: own plants and reminders)]
  B -->|signed upload| C[(Cloudinary: garden photos)]
```

## Decisions

| Decision | Why | What was turned down |
| --- | --- | --- |
| Server actions, no public API | Fewer doors to guard | An open `/api/identify`, which anyone could use on this project's bill |
| Guests get an anonymous Firebase account | They can try it without signing up, and limits still work | No check for guests |
| A missing or unclear answer is a failure | The old code turned a missing answer into "no problem seen" | Default values in the schema |
| A problem without a name is still shown | Hiding it tells the owner the plant is fine | Dropping it |
| Limits are counted in Redis | Vercel runs many short-lived copies. In memory, each copy allows the full limit | Memory only, or a Firestore write per call |
| The check and the count are one Lua script | Two calls at the same moment can't both take the last place | Read, then write |
| Redis down: count in memory | The app keeps working and is still limited | Turning checks off, or no limit |
| A repeating reminder keeps its first date (`firstDue`) | Counting from the last date turned the 31st into the 28th for good after February | Counting from the last date, or a list of all future dates |
| No queue and no webhooks | One request gives one answer, and nothing outside calls back | Extra parts to run and secure |

## Limits

`ai:day:<date>` and `ai:hour:<hour>:<fingerprint>`, one for the account and one for the address.
They expire by themselves. The fingerprint is part of a SHA-256 hash, so Redis never holds an
address. A refused call does not use up a place.

## Security

| Risk | What is done |
| --- | --- |
| Someone runs up the Gemini bill | Sign-in token checked on the server, limits per account, address and day, and an off switch |
| A file that is not a photo | The first bytes are read, not the name or claimed type. 5 MB at most |
| The server is made to fetch an internal address | Only https links from named photo hosts, with no redirects |
| One user reads another's garden | Firestore rules: only your own data. Guests can't write |
| Writing inside a photo gives the model orders | The prompt says to treat it as part of the picture. The answer is shown as plain text |
| Unsafe advice | The prompt forbids "safe to eat" and mixing amounts. A safety note is always shown |

Headers in `next.config.js`: HSTS, framing blocked, `nosniff`, and referrer and permissions policies.

## Tests

`npm test` covers the guard, both AI steps with a stand-in for Gemini, the limits over three server
copies, sign-in tokens, reminders and the scoring. `npm run eval` measures accuracy with the real
model on the photos listed in `eval/photos.json`. Rules tests and end-to-end tests are still missing.

## Known limits

- Accuracy is not known until `npm run eval` has been run.
- The Redis script was run in a Lua engine, not on a real Upstash account.
- Cloudinary links are public: anyone with the exact link can see that photo.
