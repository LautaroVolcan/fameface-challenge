import "./style.css";
import { el } from "./dom";
import { launchConfetti } from "./confetti";
import { dismissOverlay, showOverlay } from "./overlay";
import { loadPeople } from "./people";
import { renderFinal } from "./screens/final";
import { renderRound } from "./screens/round";
import { renderStart } from "./screens/start";
import { Store } from "./store";
import { RoundTimer } from "./timer";
import { MAX_STRIKES, teamName } from "./types";
import { logoMark } from "./ui";

const root = document.getElementById("app");
if (!root) throw new Error("#app root element not found");

function mount(node: HTMLElement): void {
  node.classList.add("screen--enter");
  root!.replaceChildren(node);
  window.scrollTo(0, 0);
}

function renderLoading(): HTMLElement {
  return el("main", { class: "screen screen-center" }, [
    logoMark(48),
    el("p", { class: "muted" }, ["Loading the faces…"]),
  ]);
}

function renderError(retry: () => void): HTMLElement {
  return el("main", { class: "screen screen-center" }, [
    logoMark(48),
    el("p", { class: "muted" }, ["Couldn’t load the people library. Check your connection and try again."]),
    el("button", { class: "btn btn--chip btn--wide", type: "button", onClick: retry }, ["Try again"]),
  ]);
}

function boot(): void {
  mount(renderLoading());
  loadPeople()
    .then((people) => {
      const store = new Store(people);
      const timer = new RoundTimer(store);
      let lastScreen = "";
      let prev = { screen: "start", stage: "guessing", roundIndex: -1 };

      /** Decide which full-screen moment (if any) the state change deserves. Runs before mounting. */
      const announce = () => {
        const s = store.state;
        const cfg = s.config;
        const solo = cfg.mode === "solo";
        if (s.screen === "round" && solo) {
          if (prev.screen !== "round") {
            showOverlay({
              tone: "white",
              kicker: "Solo run",
              title: "Ready?",
              subtitle: `${MAX_STRIKES} strikes and you’re out`,
              ms: 1500,
            });
          } else if (s.stage === "reveal" && prev.stage !== "reveal" && s.outcome) {
            const { points, via } = s.outcome;
            const good = points > 0;
            showOverlay({
              tone: good ? "good" : "bad",
              title: good ? "Correct!" : via === "timeout" ? "Time’s up" : via === "skip" ? "Skipped" : "Not this time",
              subtitle: good ? `+${points} point${points === 1 ? "" : "s"}` : `Strike ${s.strikes} of ${MAX_STRIKES}`,
              ms: 1100,
            });
          }
        } else if (s.screen === "final" && solo && prev.screen !== "final") {
          const score = s.scores.white;
          showOverlay({
            tone: s.newBest ? "good" : "black",
            kicker: s.newBest ? "New best!" : "Run over",
            title: `${score} point${score === 1 ? "" : "s"}`,
            subtitle: s.newBest ? "Beat your own record" : `Best: ${s.best}`,
            ms: s.newBest ? 3200 : 2200,
          });
          if (s.newBest) launchConfetti(["#ececee", "#b23730", "#e0a030", "#34c759", "#e0605a", "#8e8e93"]);
        } else if (s.screen === "round") {
          if (prev.screen !== "round" || s.roundIndex !== prev.roundIndex) {
            const team = store.team;
            showOverlay({
              tone: team,
              kicker: `Round ${s.roundIndex + 1} of ${s.roster.length}`,
              title: teamName(cfg, team),
              subtitle: "Your turn!",
              ms: 1500,
            });
          } else if (s.stage === "reveal" && prev.stage !== "reveal" && s.outcome) {
            const { points, via } = s.outcome;
            const good = points > 0;
            showOverlay({
              tone: good ? "good" : "bad",
              title: good ? "Correct!" : via === "timeout" ? "Time’s up" : via === "skip" ? "Skipped" : "Not this time",
              subtitle: good ? `+${points} point${points === 1 ? "" : "s"}` : undefined,
              ms: 1100,
            });
          }
        } else if (s.screen === "final" && prev.screen !== "final") {
          const { white, black } = s.scores;
          const tie = white === black;
          const winner = white > black ? "white" : "black";
          showOverlay({
            tone: tie ? "good" : winner,
            kicker: "Game over",
            title: tie ? "It’s a tie!" : `${teamName(cfg, winner)} won!`,
            subtitle: `${white} – ${black}`,
            ms: 3200,
          });
          launchConfetti(["#ececee", "#b23730", "#e0a030", "#34c759", "#e0605a", "#8e8e93"]);
        } else if (s.screen === "start") {
          dismissOverlay();
        }
        prev = { screen: s.screen, stage: s.stage, roundIndex: s.roundIndex };
      };

      const render = () => {
        announce();
        const { screen } = store.state;
        const node =
          screen === "start" ? renderStart(store) : screen === "round" ? renderRound(store, timer) : renderFinal(store);
        // Only jump to the top when the screen itself changes, not on every tap.
        if (screen !== lastScreen) mount(node);
        else root!.replaceChildren(node);
        lastScreen = screen;
      };

      store.subscribe(render);
      render();
    })
    .catch((err: unknown) => {
      console.error(err);
      mount(renderError(boot));
    });
}

boot();
