# GreenHealth: product requirements

Status: built, not online yet · Owner: Aayush Modi · Last updated: 2026-12-30

## One line

Take a photo of a houseplant and find out what it is, what is wrong with it, and what
to do next, in under a minute, with no sign-up needed.

## Background

The first version was a wide prototype with three sign-in systems, community posts, open debug
pages, and data rules that let anyone read every profile. Version 1 keeps the part people need,
which is to check a plant from a photo, and makes it safe to put online.

## Problem

New plant owners notice yellow leaves or spots and don't know the plant's name, the
cause, or the fix. Search results are generic; forums are slow.

## Who it is for

| Persona | Need | Success |
| --- | --- | --- |
| Beginner houseplant owner | Name the plant, understand the problem, get clear next steps | A diagnosis with confidence and three concrete care steps in under a minute |
| Returning user | Keep a short list of their plants and reminders | Saves a plant after signing in; gets a reminder on time |
| First-time visitor on a phone (often a recruiter) | See it work with no account | Taps a sample photo or takes one, sees a result |

## Goals (v1.0)

1. Guest mode: identify and diagnose from a photo without creating an account.
2. Honest output: the plant name and likely issue with a confidence label, care steps,
   and a clear "this is not a professional diagnosis" note.
3. Optional account (email or Google) to save plants and set watering reminders.
4. Safe to run publicly: locked data rules, rate limits, a spending cap, current
   dependencies.

## Non-goals (v1.0)

- Community posts and feeds (an empty feed looks abandoned and needs moderation).
  Code is removed from `main`; it can return in a later version.
- AI chat assistant as a separate page (care steps come with each result instead).
- Native mobile apps. The web app works well on phones.

## User stories

- As a guest, I take or upload a photo (or tap a sample) and see the plant's likely
  name, whether it looks healthy, the likely issue, and what to do.
- As a guest, I see how confident the result is, and a second-best guess when the
  model is unsure.
- As a user, I sign in and save a plant with its photo, name and a watering interval.
- As a user, I see which plants need watering today and mark them done.
- As anyone, I can delete my account and data.

## The 60-second path (phone visitor)

1. Land on the page: pitch, "Take a photo" button and three sample photos on screen one.
2. Tap a sample or take a photo. Progress shows "Looking at your plant…".
3. See name, health, likely issue, confidence and three care steps.
4. Optional: "Save this plant" asks to sign in.

## Scope v1.0

Must (P0): guest identify and diagnose, results page with states (loading, error with
retry, low-confidence, daily limit), sign-in, save plant, watering reminders shown in
the app, delete account, privacy page, mobile-first accessible UI.

Should (P1): email reminders, plant history with photos over time.

Could (P2): community, offline install (PWA).

## How we know it works

| Measure | Goal | Today (2026-12-26) |
| --- | --- | --- |
| A sick plant shown as healthy | As few as possible. This is the worst mistake | Not measured. `npm run eval` measures it |
| Healthy plants left alone, plant named right | Reported with the date and model | Not measured |
| Unclear photo or missing answer shown as healthy | Never | Fixed and tested. It happened before December 26 |
| One visitor going past the hourly limit | Never, on any number of server copies | Fixed and tested, needs Redis when online |
| Time to a result | Measured on the live site | Not measured |

## Open

- Before it goes online: let people delete their account and data, and add a privacy page. Both are
  P0 above and neither is built yet.
- Put it online: Vercel, Firebase rules, a Gemini key with a spending limit, and Redis.
- Run the accuracy test, then write the result here, good or bad.
- Email reminders, and end-to-end tests.
