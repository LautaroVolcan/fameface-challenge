export type Category =
  | "music"
  | "film_tv"
  | "sports"
  | "science"
  | "politics_history"
  | "literature";

export interface Person {
  id: string;
  name: string;
  category: Category;
  sitelinks: number;
  image_url: string;
}

export type Team = "white" | "black";

export type Screen = "start" | "round" | "final";

export interface RoundResult {
  points: number;
  correctName: string;
}

export interface GameState {
  screen: Screen;
  people: Person[];
  roster: Person[];
  roundIndex: number;
  scores: Record<Team, number>;
  optionsRevealed: boolean;
  options: Person[] | null;
  lastResult: RoundResult | null;
}

export const TOTAL_ROUNDS = 10;
