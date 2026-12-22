import { currentEntry, currentTeam, initialState, reduce } from "./engine";
import type { Action, GameState, Person, RosterEntry, Team } from "./types";

type Listener = () => void;

/** Thin holder around the pure engine. A networked store could replace this one later. */
export class Store {
  state: GameState;
  private listeners: Listener[] = [];

  constructor(people: Person[]) {
    this.state = initialState(people);
  }

  subscribe(fn: Listener): void {
    this.listeners.push(fn);
  }

  /** `silent` updates the state without re-rendering (used while typing, so the input keeps focus). */
  dispatch(action: Action, opts: { silent?: boolean } = {}): void {
    const next = reduce(this.state, action);
    if (next === this.state) return;
    this.state = next;
    if (opts.silent) return;
    for (const fn of this.listeners) fn();
  }

  get team(): Team {
    return currentTeam(this.state);
  }

  get entry(): RosterEntry {
    return currentEntry(this.state);
  }

  get upcoming(): RosterEntry | undefined {
    return this.state.roster[this.state.roundIndex + 1];
  }
}
