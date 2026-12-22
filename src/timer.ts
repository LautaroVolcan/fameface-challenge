import { afterOverlay } from "./overlay";
import type { Store } from "./store";

/**
 * Round countdown. It lives outside the reducer (the reducer stays pure) and
 * only ever dispatches one thing: `timeout`. The clock starts when the photo
 * is on screen, so a slow connection doesn't eat the team's time.
 */
export class RoundTimer {
  private key = "";
  private startedAt: number | null = null;
  private interval: number | undefined;
  private failsafe: number | undefined;

  private store: Store;

  constructor(store: Store) {
    this.store = store;
  }

  get total(): number {
    return this.store.state.config.timerSeconds;
  }

  get active(): boolean {
    return this.total > 0 && this.store.state.screen === "round" && this.store.state.stage !== "reveal";
  }

  /** Seconds left, as a float. Full time until the photo has loaded. */
  remaining(): number {
    if (this.startedAt === null) return this.total;
    return Math.max(0, this.total - (Date.now() - this.startedAt) / 1000);
  }

  /** Call after every render. Re-arms for a new round, stops when the round is over. */
  sync(): void {
    if (!this.active) {
      this.stop();
      return;
    }
    const { roundIndex } = this.store.state;
    const key = `${roundIndex}:${this.store.entry.person.id}`;
    if (key === this.key) return;

    this.stop();
    this.key = key;
    this.startedAt = null;
    this.interval = window.setInterval(() => this.tick(), 100);
    // If the photo never reports back, start anyway after a few seconds.
    this.failsafe = window.setTimeout(() => this.begin(), 5000);
  }

  /** The photo is visible: start counting (once any full-screen overlay is gone). */
  begin(): void {
    afterOverlay(() => {
      if (this.startedAt === null && this.active) {
        this.startedAt = Date.now();
        this.tick();
      }
    });
  }

  private stop(): void {
    window.clearInterval(this.interval);
    window.clearTimeout(this.failsafe);
    this.interval = undefined;
    this.key = "";
    this.startedAt = null;
  }

  private tick(): void {
    const left = this.remaining();
    paintTimer(left, this.total);
    if (this.startedAt !== null && left <= 0) {
      this.stop();
      this.store.dispatch({ type: "timeout" });
    }
  }
}

/** Updates the bar in place (no re-render), so typing is never interrupted. */
export function paintTimer(left: number, total: number): void {
  const root = document.querySelector<HTMLElement>(".timer");
  if (!root) return;
  const fill = root.querySelector<HTMLElement>(".timer-fill");
  const count = root.querySelector<HTMLElement>(".timer-count");
  if (fill) fill.style.transform = `scaleX(${total > 0 ? left / total : 0})`;
  if (count) count.textContent = String(Math.ceil(left));
  root.classList.toggle("timer--warn", left <= 5 && left > 3);
  root.classList.toggle("timer--urgent", left <= 3);
}
