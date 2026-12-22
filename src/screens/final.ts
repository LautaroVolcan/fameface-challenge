import { el } from "../dom";
import type { Store } from "../store";
import { teamName, type Config, type Team } from "../types";
import { credit, icon, sectionTitle } from "../ui";

function scoreCard(name: string, team: Team, value: number, winner: boolean): HTMLElement {
  return el("div", { class: `team team--${team} team--final${winner ? " team--active" : ""}` }, [
    el("span", { class: "team-name" }, [name]),
    el("span", { class: "team-score" }, [String(value)]),
  ]);
}

export function renderFinal(store: Store): HTMLElement {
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
      el("h1", { class: "final-title" }, [tie ? "It’s a tie" : `${teamName(config, winner)} wins`]),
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
