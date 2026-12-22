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
export const TEAM_LABELS: Record<Team, string> = {
  white: "Team White",
  black: "Team Black",
};

export type Screen = "start" | "round" | "final";
export type Stage = "guessing" | "options" | "reveal";
export type Via = "guess" | "options" | "skip";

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

export interface Config {
  roundsPerTeam: number;
  categories: Category[];
}

export const ROUND_CHOICES = [3, 5, 8];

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
}

export type Action =
  | { type: "set_config"; config: Config }
  | { type: "start" }
  | { type: "to_setup" }
  | { type: "request_options" }
  | { type: "guess"; text: string }
  | { type: "pick"; id: string }
  | { type: "skip" }
  | { type: "swap_photo" }
  | { type: "next" };
