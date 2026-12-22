import { buildRoster } from "./people";
import { matchesPerson } from "./text";
import {
  CATEGORIES,
  MAX_STRIKES,
  DEFAULT_NAMES,
  MAX_NAME_LENGTH,
  type Action,
  type GameState,
  type Outcome,
  type Person,
  type RosterEntry,
  type Team,
} from "./types";

/**
 * Pure game logic. UI never touches state directly — it dispatches actions.
 * Everything a round needs (the person AND the 3 options) is decided when the
 * game starts, so the same state can later be shared between several phones.
 */

export function initialState(people: Person[], best = 0): GameState {
  return {
    screen: "start",
    config: {
      mode: "teams",
      roundsPerTeam: 5,
      categories: [...CATEGORIES],
      timerSeconds: 15,
      names: { ...DEFAULT_NAMES, white: "", black: "" },
    },
    people,
    roster: [],
    spares: [],
    roundIndex: 0,
    scores: { white: 0, black: 0 },
    stage: "guessing",
    outcome: null,
    history: [],
    strikes: 0,
    best,
    newBest: false,
  };
}

export function teamForRound(roundIndex: number): Team {
  return roundIndex % 2 === 0 ? "white" : "black";
}

export function currentTeam(state: GameState): Team {
  // Solo: one player, always "white".
  return state.config.mode === "solo" ? "white" : teamForRound(state.roundIndex);
}

export function currentEntry(state: GameState): RosterEntry {
  return state.roster[state.roundIndex];
}

function score(state: GameState, outcome: Outcome): GameState {
  const team = currentTeam(state);
  return {
    ...state,
    stage: "reveal",
    outcome,
    scores: { ...state.scores, [team]: state.scores[team] + outcome.points },
    history: [...state.history, { team, person: currentEntry(state).person, outcome }],
    strikes: state.config.mode === "solo" && outcome.points === 0 ? state.strikes + 1 : state.strikes,
  };
}

export function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "set_config":
      return { ...state, config: action.config };

    case "to_setup":
      return { ...state, screen: "start" };

    case "start": {
      const names = {
        white: state.config.names.white.trim().slice(0, MAX_NAME_LENGTH),
        black: state.config.names.black.trim().slice(0, MAX_NAME_LENGTH),
      };
      const solo = state.config.mode === "solo";
      // Solo is endless: every face goes in the roster (the chosen categories come first), the run ends on strikes.
      const spareCount = 4;
      const rounds = solo ? Math.max(1, state.people.length - spareCount) : state.config.roundsPerTeam * 2;
      const { roster, spares } = buildRoster(state.people, state.config, rounds, spareCount);
      return {
        ...state,
        config: { ...state.config, names },
        screen: "round",
        roster,
        spares,
        roundIndex: 0,
        scores: { white: 0, black: 0 },
        stage: "guessing",
        outcome: null,
        history: [],
        strikes: 0,
        newBest: false,
      };
    }

    case "request_options":
      return state.stage === "guessing" ? { ...state, stage: "options" } : state;

    case "guess": {
      if (state.stage !== "guessing") return state;
      const correct = matchesPerson(action.text, currentEntry(state).person);
      return score(state, {
        points: correct ? 2 : 0,
        via: "guess",
        chosenId: null,
        guess: action.text.trim(),
      });
    }

    case "pick": {
      if (state.stage !== "options") return state;
      const correct = action.id === currentEntry(state).person.id;
      return score(state, { points: correct ? 1 : 0, via: "options", chosenId: action.id, guess: null });
    }

    case "skip":
      if (state.stage === "reveal") return state;
      return score(state, { points: 0, via: "skip", chosenId: null, guess: null });

    case "timeout":
      // The clock ran out: same as a skip, but the verdict says so.
      if (state.stage === "reveal") return state;
      return score(state, { points: 0, via: "timeout", chosenId: null, guess: null });

    case "swap_photo": {
      // The photo failed to load: silently swap in a spare person instead of stranding the team.
      if (state.stage === "reveal" || state.spares.length === 0) return state;
      const [spare, ...rest] = state.spares;
      const roster = [...state.roster];
      roster[state.roundIndex] = spare;
      return { ...state, roster, spares: rest, stage: "guessing" };
    }

    case "next": {
      if (state.stage !== "reveal") return state;
      if (state.config.mode === "solo") {
        if (state.strikes < MAX_STRIKES && state.roundIndex + 1 < state.roster.length) {
          return { ...state, roundIndex: state.roundIndex + 1, stage: "guessing", outcome: null };
        }
        const score = state.scores.white;
        const newBest = score > state.best;
        return { ...state, screen: "final", newBest, best: newBest ? score : state.best };
      }
      if (state.roundIndex + 1 >= state.roster.length) return { ...state, screen: "final" };
      return { ...state, roundIndex: state.roundIndex + 1, stage: "guessing", outcome: null };
    }
  }
}
