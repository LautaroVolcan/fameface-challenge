import { pickGameRoster, pickOptions } from "./people";
import { namesMatch } from "./text";
import { TOTAL_ROUNDS, type GameState, type Person, type Team } from "./types";

type Listener = () => void;

export class Store {
  state: GameState;
  private listeners: Listener[] = [];
  private advanceTimer: number | undefined;

  constructor(people: Person[]) {
    this.state = {
      screen: "start",
      people,
      roster: [],
      roundIndex: 0,
      scores: { white: 0, black: 0 },
      optionsRevealed: false,
      options: null,
      lastResult: null,
    };
  }

  subscribe(fn: Listener): void {
    this.listeners.push(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  get currentTeam(): Team {
    return this.state.roundIndex % 2 === 0 ? "white" : "black";
  }

  get currentPerson(): Person {
    return this.state.roster[this.state.roundIndex];
  }

  startGame(): void {
    window.clearTimeout(this.advanceTimer);
    this.state = {
      ...this.state,
      screen: "round",
      roster: pickGameRoster(this.state.people, TOTAL_ROUNDS),
      roundIndex: 0,
      scores: { white: 0, black: 0 },
      optionsRevealed: false,
      options: null,
      lastResult: null,
    };
    this.emit();
  }

  requestOptions(): void {
    if (this.state.optionsRevealed || this.state.lastResult) return;
    this.state.optionsRevealed = true;
    this.state.options = pickOptions(this.currentPerson, this.state.people);
    this.emit();
  }

  answerDirectGuess(guess: string): void {
    if (this.state.optionsRevealed || this.state.lastResult) return;
    const correct = namesMatch(guess, this.currentPerson.name);
    this.scoreRound(correct ? 2 : 0);
  }

  answerOption(selected: Person): void {
    if (this.state.lastResult) return;
    this.scoreRound(selected.id === this.currentPerson.id ? 1 : 0);
  }

  private scoreRound(points: number): void {
    const team = this.currentTeam;
    this.state.scores[team] += points;
    this.state.lastResult = { points, correctName: this.currentPerson.name };
    this.emit();
    this.advanceTimer = window.setTimeout(() => this.advanceRound(), 1600);
  }

  private advanceRound(): void {
    const nextIndex = this.state.roundIndex + 1;
    if (nextIndex >= TOTAL_ROUNDS) {
      this.state.screen = "final";
    } else {
      this.state.roundIndex = nextIndex;
      this.state.optionsRevealed = false;
      this.state.options = null;
      this.state.lastResult = null;
    }
    this.emit();
  }
}
