import { el } from "./dom";

/**
 * Full-screen moments ("Correct", "Turn: Team White", "Team Black won!").
 * Purely visual and independent of the game state: it sits on top of the UI,
 * blocks taps while it's up, and can be skipped with a tap.
 */

export type Tone = "good" | "bad" | "white" | "black";

export interface OverlayOptions {
  tone: Tone;
  kicker?: string;
  title: string;
  subtitle?: string;
  /** How long it stays before fading out by itself. */
  ms: number;
}

const FADE_MS = 200;
const IGNORE_TAPS_MS = 300;

let host: HTMLElement | null = null;
let hideTimer: number | undefined;
let removeTimer: number | undefined;
let shownAt = 0;
let waiting: Array<() => void> = [];

export function overlayActive(): boolean {
  return host !== null;
}

/** Runs `fn` now, or as soon as the overlay is gone (used so the round clock waits for it). */
export function afterOverlay(fn: () => void): void {
  if (host) waiting.push(fn);
  else fn();
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function flush(): void {
  const fns = waiting;
  waiting = [];
  for (const fn of fns) fn();
}

export function showOverlay(opts: OverlayOptions): void {
  clearTimers();
  host?.remove();

  const long = opts.title.length > 10;
  const node = el(
    "div",
    {
      class: `overlay overlay--${opts.tone}`,
      role: "status",
      "aria-live": "polite",
    },
    [
      opts.kicker ? el("p", { class: "overlay-kicker" }, [opts.kicker]) : "",
      el("p", { class: `overlay-title${long ? " overlay-title--long" : ""}` }, [opts.title]),
      opts.subtitle ? el("p", { class: "overlay-sub" }, [opts.subtitle]) : "",
    ],
  );
  node.addEventListener("pointerdown", () => {
    if (Date.now() - shownAt > IGNORE_TAPS_MS) dismissOverlay();
  });

  host = node;
  shownAt = Date.now();
  document.body.append(node);
  hideTimer = window.setTimeout(dismissOverlay, reducedMotion() ? Math.min(opts.ms, 900) : opts.ms);
}

export function dismissOverlay(): void {
  const node = host;
  if (!node) return;
  clearTimers();
  node.classList.add("overlay--out");
  removeTimer = window.setTimeout(() => {
    node.remove();
    if (host === node) host = null;
    flush();
  }, reducedMotion() ? 0 : FADE_MS);
}

function clearTimers(): void {
  window.clearTimeout(hideTimer);
  window.clearTimeout(removeTimer);
}
