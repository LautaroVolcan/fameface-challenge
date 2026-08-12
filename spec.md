# FameFace Challenge — Product Spec

## 1. Overview

FameFace Challenge is a party PWA guessing game. A photo of a famous person is shown; players guess who it is. Played in person, single phone passed around between two fixed teams.

- **Format:** PWA (installable via "Add to Home Screen", no App Store dependency for v1)
- **Play mode:** single device, passed hand-to-hand
- **Teams:** always 2, fixed names — **Team White** and **Team Black**. No player roster; app only tracks each team's running score.
- **Language:** English
- **Aesthetic:** inherits [PuchTracker](#7-design-system)'s design system — minimalist, Material Design 3 component language, custom color palette (below)

## 2. Game structure

- A **game** = 5 questions per team (10 rounds total), teams alternate turns.
- No timer — a round ends when the team decides they're done (answered, or gave up).
- At the end of 10 rounds, show a final score screen (Team White vs Team Black) with a winner.

## 3. Round flow

1. App shows a photo (full-bleed, no name/caption visible).
2. Team discusses out loud, un-timed.
3. Two paths:
   - **Direct guess:** team says the name out loud to the other team/moderator. If correct → **2 points**. If incorrect → **0 points**, round ends.
   - **Request options:** if the team is stuck, they tap "Show options" *before* answering. App reveals 3 choices (1 correct + 2 plausible wrong answers from the *same category* as the correct one, e.g. correct = John Lennon → wrong options = Paul McCartney, George Harrison). Team taps an option:
     - Correct → **1 point**
     - Incorrect → **0 points**
3. App logs the point to the active team's score and advances to the next round (turn passes to the other team).

### Scoring summary

| Path | Result | Points |
|---|---|---|
| No options requested | Correct | 2 |
| No options requested | Incorrect | 0 |
| Options requested (3 choices) | Correct | 1 |
| Options requested (3 choices) | Incorrect | 0 |

## 4. Screens

1. **Start screen** — app title, "New game" button.
2. **Round screen** — full-bleed photo, "Show options" button, score bar (Team White | Team Black) pinned top, round counter (e.g. "Round 3/10"), and for the active team's turn: buttons for "Correct" / "Incorrect" (used by the moderator/other team to score the direct-guess path) OR the 3-option grid once revealed.
3. **Options revealed state** — same screen, photo replaced/supplemented by 3 tappable name buttons.
4. **Round result** — brief flash/toast of points awarded, then auto-advance.
5. **Final score screen** — winner announcement, final tally, "Play again" button.

## 5. Data model

Single static JSON file bundled with the app (`people.json`), generated once via the Wikidata pipeline (see `wikidata-query.md`). No backend, no database, no user accounts.

```json
{
  "id": "Q1203",
  "name": "John Lennon",
  "category": "music",
  "sitelinks": 141,
  "image_url": "https://upload.wikimedia.org/wikipedia/commons/...jpg"
}
```

- `category` is used to generate plausible wrong options (pick 2 other people from the same category, excluding the correct answer, when a photo round is set up).
- `sitelinks` was the ranking criterion used to select the initial 200 (top 200 by sitelinks within category filters) — not used at runtime, kept for reference/future re-ranking.
- Images are **never downloaded or hosted** — `image_url` points directly at Wikimedia Commons; the `<img>` tag loads it live at play time. Requires internet connection during play (no offline caching in v1).

## 6. Categories (v1 filters)

Broad, mainstream categories only — no niche/micro-famous people:
- Music
- Film / TV
- Sports
- Science
- Politics / history
- Literature

Spans all eras (e.g. Bach to Rihanna, Napoleon to modern politicians, Maradona to Venus Williams) — living and historical people both included.

## 7. Design system (inherited from PuchTracker)

**Colors:**
| Role | Hex |
|---|---|
| Black (base) | `#0A0A0A` |
| White (base) | `#F2F2F0` |
| Teal (accent 1) | `#1D9E75` |
| Coral (accent 2) | `#E85C4A` |

**Typography:** Helvetica, fallback Arial/sans-serif (web-safe stack).

**Component language:** Material Design 3 — use M3 elevation, spacing, and shape tokens; the palette above replaces M3's dynamic color, teal/coral standing in as primary/secondary container colors. Consider tying Team White → white/black neutral surface and Team Black → the same, with teal/coral reserved for scoring/CTA accents (open to adjustment once mocked up).

## 8. Tech notes

- Same architecture pattern as PuchTracker: PWA, installable, no backend.
- No storage abstraction needed for v1 (no persistence required between games — scores reset each session). If persistence (e.g. game history) is wanted later, reuse PuchTracker's storage-abstraction-layer pattern for an easy future Supabase migration.
- `people.json` ships as a static asset; the multiple-choice wrong-answer logic runs client-side (filter by category, random pick, exclude correct answer).

## 9. Out of scope for v1 (future considerations)

- Multi-device sync (each team on their own phone)
- Offline image caching (service worker)
- App Store / Play Store packaging (Capacitor, as done for PuchTracker)
- Larger person library (500+) or manual curation on top of the automatic set
- Commons image attribution surfacing (needed if the app is ever made public, per CC-BY-SA terms)
