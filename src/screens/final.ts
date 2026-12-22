import { el } from "../dom";
import type { Store } from "../store";
import { MAX_STRIKES, teamName, type Config, type Team } from "../types";
import { credit, icon, sectionTitle } from "../ui";

function scoreCard(name: string, team: Team, value: number, winner: boolean): HTMLElement {
  return el("div", { class: `team team--${team} team--final${winner ? " team--active" : ""}` }, [
    el("span", { class: "team-name" }, [name]),
    el("span", { class: "team-score" }, [String(value)]),
  ]);
}

function renderSoloFinal(store: Store): HTMLElement {
  const { scores, best, newBest, history, strikes } = store.state;
  const score = scores.white;

  const recap = history.map((r, i) =>
    el("li", { class: "recap-row recap-row--solo" }, [
      el("span", { class: "recap-num" }, [String(i + 1)]),
      el("span", { class: "recap-name" }, [r.person.name]),
      el("span", { class: `recap-points${r.outcome.points > 0 ? " recap-points--good" : " recap-points--miss"}` }, [
        r.outcome.points > 0 ? `+${r.outcome.points}` : "✕",
      ]),
    ]),
  );

  return el("main", { class: "screen screen-final" }, [
    el("header", { class: "final-head" }, [
      el("p", { class: `final-kicker${newBest ? " final-kicker--best" : ""}` }, [newBest ? "New best!" : "Run over"]),
      el("h1", { class: "final-title" }, [`${score} point${score === 1 ? "" : "s"}`]),
    ]),
    el("div", { class: "scoreboard scoreboard--final" }, [
      el("div", { class: "team team--white team--final team--active" }, [
        el("span", { class: "team-name" }, ["This run"]),
        el("span", { class: "team-score" }, [String(score)]),
      ]),
      el("div", { class: "team team--black team--final" }, [
        el("span", { class: "team-name" }, ["Best"]),
        el("span", { class: "team-score" }, [String(best)]),
      ]),
    ]),
    el("p", { class: "final-note" }, [
      newBest
        ? "You beat your previous best."
        : score === best
          ? "You matched your best."
          : `${best - score} short of your best.`,
      strikes >= MAX_STRIKES ? "" : " You saw every face!",
    ]),
    el("section", { class: "stack" }, [sectionTitle("Your run"), el("ol", { class: "card recap" }, recap)]),
    el("div", { class: "spacer" }),
    el("button", { class: "btn btn--primary", type: "button", onClick: () => store.dispatch({ type: "start" }) }, [
      icon("refresh"),
      "Try again",
    ]),
    el("button", { class: "btn btn--chip btn--wide", type: "button", onClick: () => store.dispatch({ type: "to_setup" }) }, [
      "Change setup",
    ]),
    credit(),
  ]);
}

export function renderFinal(store: Store): HTMLElement {
  if (store.state.config.mode === "solo") return renderSoloFinal(store);
  const { white, black } = store.state.scores;
  const config: Config = store.state.config;
  const tie = white === black;
  const winner: Team = white > black ? "white" : "black";

  const recap = store.state.history.map((r, i) =>
    el("li", { class: "recap-row" }, [
      el("span", { class: "recap-num" }, [String(i + 1)]),
      el("span", { class: `recap-team recap-team--${r.team}` }, [teamName(config, r.team).charAt(0).toUpperCase()]),
      el("span", { class: "recap-name" }, [r.person.name]),
      el("span", { class: `recap-points${r.outcome.points > 0 ? " recap-points--good" : ""}` }, [
        r.outcome.points > 0 ? `+${r.outcome.points}` : "0",
      ]),
    ]),
  );

  return el("main", { class: "screen screen-final" }, [
    el("header", { class: "final-head" }, [
      el("p", { class: "final-kicker" }, ["Game over"]),
      el("h1", { class: "final-title" }, [tie ? "It’s a tie" : `${teamName(config, winner)} won`]),
    ]),
    el("div", { class: "scoreboard scoreboard--final" }, [
      scoreCard(teamName(config, "white"), "white", white, !tie && winner === "white"),
      scoreCard(teamName(config, "black"), "black", black, !tie && winner === "black"),
    ]),
    el("section", { class: "stack" }, [sectionTitle("Round by round"), el("ol", { class: "card recap" }, recap)]),
    el("div", { class: "spacer" }),
    el("button", { class: "btn btn--primary", type: "button", onClick: () => store.dispatch({ type: "start" }) }, [
      icon("refresh"),
      "Play again",
    ]),
    el("button", { class: "btn btn--chip btn--wide", type: "button", onClick: () => store.dispatch({ type: "to_setup" }) }, [
      "Change setup",
    ]),
    credit(),
  ]);
}
