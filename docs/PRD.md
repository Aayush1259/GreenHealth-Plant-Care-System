# GreenHealth: product requirements

Status: draft for v1.0 · Owner: Aayush Modi · Last updated: 2026-11-28

## One line

Take a photo of a houseplant and find out what it is, what is wrong with it, and what
to do next, in under a minute, with no sign-up needed.

## Background

GreenHealth today is a wide prototype: plant identification, disease detection, a
garden tracker, care reminders, community posts, an AI assistant, profiles and
password flows. Several parts overlap (three sign-in systems, an in-memory register
that forgets users on restart), debug pages are reachable, and the data rules let
anyone read every profile and disease check. Version 1 narrows the product to the
flow people actually need and makes it safe to put online.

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

## Success metrics (measured, not assumed)

- Identification and diagnosis checked on a fixed, licensed set of 30 photos with known
  labels (`eval/`): top-1 and top-3 match rates reported with the date and model.
- Time to result (median, 95th percentile) from server logs.
- Zero axe violations; Lighthouse accessibility 100 on the main pages.
- No high or critical `npm audit` findings; Firestore rules tests all pass.

## Dependencies and open questions

- The Google API key in the repository history is no longer active (owner, 2026-11-28).
- Gemini usage: a paid tier with a spend cap, or a clear notice if the free tier may
  use uploads for training.
- Image hosting: Cloudinary free plan (Firebase Storage on new projects needs the paid
  Blaze plan).
