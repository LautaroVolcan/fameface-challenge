import { el } from "../dom";
import type { Store } from "../store";

export function renderStart(store: Store): HTMLElement {
  return el("main", { class: "screen screen-start" }, [
    el("div", { class: "start-content" }, [
      el("h1", { class: "app-title" }, ["FameFace Challenge"]),
      el("p", { class: "app-tagline" }, [
        "Pass the phone. Guess the face. Beat the other team.",
      ]),
      el(
        "button",
        {
          class: "btn btn-primary btn-large",
          onClick: () => store.startGame(),
        },
        ["New game"],
      ),
      el("p", { class: "start-rules" }, [
        "5 rounds each team · direct guess = 2 points · multiple choice = 1 point",
      ]),
    ]),
  ]);
}
