# FameFace Challenge — CLAUDE.md

Party guessing game PWA (Vite + vanilla TypeScript). A photo of a famous person is shown, teams guess who it is. Today: one phone passed hand to hand. Next: multiplayer via a link (see roadmap).

## Rules (do not change without asking)

- 2 teams, white and black (colors are fixed, names are editable); they alternate, white starts.
- Rounds per team is configurable on the start screen (3 / 5 / 8, default 5). A game = 2 x that.
- Round timer: 15 s by default, configurable on the start screen (No timer / 15 s / 30 s). It starts when the photo is visible, keeps running while options are shown, and on expiry dispatches `timeout` (0 points). The clock lives in `src/timer.ts`, outside the reducer.
- Solo mode (`config.mode = "solo"`): endless run through every face (chosen categories first), ends at 3 strikes (`MAX_STRIKES`; a strike = wrong, skip or timeout; picking the right option is +1 and no strike). The score lives in `scores.white`. The best score is stored in localStorage (`fameface.best.solo`) by `Store`, never by the reducer; the reducer only sets `best` / `newBest` when the run ends. Confetti only on a new best.
- Full-screen moments (`src/overlay.ts`, `src/confetti.ts`): "Correct!"/"Not this time"/"Time’s up" after each answer, "{Team} — Your turn!" at the start of each round, and "{Team} won!" + confetti at the end. They are purely visual, driven by state transitions in `announce()` in `src/main.ts`, and never touch the reducer. The round clock waits for the overlay (`afterOverlay`). Tap skips an overlay; `prefers-reduced-motion` shortens them and disables confetti.
- Teams pick their own names on the start screen (max 16 chars, empty = "Team White" / "Team Black"). White/Black stay as the colors. Always show names via `teamName(config, team)`.
- Scoring: guess with no help = **2**, ask for the 3 options and pick right = **1**, wrong or skipped = **0**.
- The 3 options = 1 correct + 2 wrong from the **same category**, picked among people of similar fame (`sitelinks`). Decided when the game starts, not when the options are shown.
- Typed answers accept full name, last name, aliases and small typos (see `src/text.ts`). Never require the exact full name.
- Photos are never hosted: `image_url` points at Wikimedia Commons and is loaded live (`?width=900`). A photo that fails to load is silently replaced by a spare person (`swap_photo`).

## Architecture

- `src/engine.ts`: **pure** game logic. `reduce(state, action)`. No DOM, no timers, no randomness inside the reducer (rosters and options are built up front in `people.ts`).
- `src/store.ts`: thin holder that dispatches actions and notifies the UI. A networked store can replace it later.
- `src/screens/*`: UI only. They read `store.state` and dispatch actions; they never mutate state.
- `src/text.ts`: answer matching. `src/people.ts`: loading, roster and options.
- `public/people.json`: data. Fields: `id, name, category, sitelinks, image_url, aliases?`. Categories: music, film_tv, sports, science (includes thinkers and inventors), politics_history, literature, art.
- `generate_people.py` builds the first draft of `people.json`. Its category assignment is unreliable (a person gets the first occupation that matched), so `people.json` was corrected by hand: do not regenerate and overwrite it blindly.

## Design (same language as MusicGeek / Taller, by Croscat Studio)

- Dark only. Tokens are in `src/style.css`: bg `#1C1C1E`, card `#262628`, nested `#202022`, chip `#38383A`, text `#ECECEE`, muted `#8E8E93`, border white 7%, red `#B23730`, green `#34C759`, amber `#E0A030`.
- Red only for details: primary button, active team ring, selected chip, the dot in the logo. Green only for "correct".
- System font stack (SF on iOS). Section titles: 11px, uppercase, tracking 0.4px, muted. Cards radius 12, chips/buttons radius 8-10, 1px hairline borders.
- No small status dots next to answers. Correct/wrong is shown with a colored border plus a text label.
- Credit footer: "Developed by Croscat Studio" -> https://lautarovolcan.github.io/croscatstudio/
- Copy is English, sentence case.

## Multiplayer roadmap (not built yet)

Goal: open a link, type a name, join a room, play from different phones in different teams.
- Backend: Supabase Realtime (channel per room code). No accounts, just a display name.
- The host holds the authoritative `GameState` and applies `reduce`; other phones send actions and receive state. Because `reduce` is pure and the roster/options are precomputed, this needs a new `Store` implementation, not a rewrite.
- Needed in the state: `players: {id, name, team}[]`, who is the active guesser, and per-player actions (guess is submitted by the active player; the others watch).
- Room flow: create room -> share link `/?room=ABCD` -> lobby (names, pick team) -> host starts.
- Keep single-phone mode as the default; multiplayer is an additional entry on the start screen.

## Deploy

GitHub Pages via `.github/workflows/deploy.yml`, base path `/fameface-challenge/` (set in `vite.config.ts`). Local dev: `npm run dev`. Build: `npm run build` (runs `tsc` first).
