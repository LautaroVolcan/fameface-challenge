export type Category =
  | "music"
  | "film_tv"
  | "sports"
  | "science"
  | "politics_history"
  | "literature"
  | "art";

export const CATEGORIES: Category[] = [
  "music",
  "film_tv",
  "sports",
  "science",
  "politics_history",
  "literature",
  "art",
];

export const CATEGORY_LABELS: Record<Category, string> = {
  music: "Music",
  film_tv: "Film and TV",
  sports: "Sports",
  science: "Science and ideas",
  politics_history: "Politics and history",
  literature: "Literature",
  art: "Art",
};

export interface Person {
  id: string;
  name: string;
  category: Category;
  sitelinks: number;
  image_url: string;
  /** Extra accepted answers (lowercase), e.g. "gandhi" for Mahatma Gandhi. */
  aliases?: string[];
}

export type Team = "white" | "black";
export const DEFAULT_NAMES: Record<Team, string> = {
  white: "Team White",
  black: "Team Black",
};
export const MAX_NAME_LENGTH = 16;

export type Screen = "start" | "round" | "final";
export type Stage = "guessing" | "options" | "reveal";
export type Via = "guess" | "options" | "skip" | "timeout";

/** One round: the person to guess and the 3 pre-computed multiple-choice options. */
export interface RosterEntry {
  person: Person;
  options: Person[];
}

export interface Outcome {
  points: number;
  via: Via;
  chosenId: string | null;
  guess: string | null;
}

export interface RoundRecord {
  team: Team;
  person: Person;
  outcome: Outcome;
}

export type Mode = "teams" | "solo";
/** Solo run: it ends at this many misses. */
export const MAX_STRIKES = 3;

export interface Config {
  mode: Mode;
  roundsPerTeam: number;
  categories: Category[];
  /** Seconds per round. 0 = no timer. */
  timerSeconds: number;
  /** What the teams typed; an empty string means "use the default". */
  names: Record<Team, string>;
}

export const ROUND_CHOICES = [3, 5, 8];
export const TIMER_CHOICES = [0, 15, 30];

export function teamName(config: Config, team: Team): string {
  return config.names[team].trim() || DEFAULT_NAMES[team];
}

export interface GameState {
  screen: Screen;
  config: Config;
  people: Person[];
  roster: RosterEntry[];
  spares: RosterEntry[];
  roundIndex: number;
  scores: Record<Team, number>;
  stage: Stage;
  outcome: Outcome | null;
  history: RoundRecord[];
  /** Solo: misses so far (wrong, skipped or out of time). */
  strikes: number;
  /** Solo: best score on this device. Loaded by the store, never computed in the reducer. */
  best: number;
  /** Solo: this run beat `best`. */
  newBest: boolean;
}

export type Action =
  | { type: "set_config"; config: Config }
  | { type: "start" }
  | { type: "to_setup" }
  | { type: "request_options" }
  | { type: "guess"; text: string }
  | { type: "pick"; id: string }
  | { type: "skip" }
  | { type: "timeout" }
  | { type: "swap_photo" }
  | { type: "next" };
