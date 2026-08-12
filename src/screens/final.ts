import { el } from "../dom";
import type { Store } from "../store";

export function renderFinal(store: Store): HTMLElement {
  const { white, black } = store.state.scores;
  const winnerText =
    white === black
      ? "It's a tie!"
      : `${white > black ? "Team White" : "Team Black"} wins!`;

  return el("main", { class: "screen screen-final" }, [
    el("div", { class: "final-content" }, [
      el("h1", { class: "final-title" }, ["Game over"]),
      el("div", { class: "final-scores" }, [
        el("div", { class: "final-score final-score--white" }, [
          el("span", { class: "final-score-name" }, ["Team White"]),
          el("span", { class: "final-score-value" }, [String(white)]),
        ]),
        el("div", { class: "final-score final-score--black" }, [
          el("span", { class: "final-score-name" }, ["Team Black"]),
          el("span", { class: "final-score-value" }, [String(black)]),
        ]),
      ]),
      el("p", { class: "final-winner" }, [winnerText]),
      el(
        "button",
        {
          class: "btn btn-primary btn-large",
          onClick: () => store.startGame(),
        },
        ["Play again"],
      ),
    ]),
  ]);
}
