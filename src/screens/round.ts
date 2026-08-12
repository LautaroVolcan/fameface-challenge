import { el } from "../dom";
import type { Store } from "../store";
import { TOTAL_ROUNDS, type Person } from "../types";

function teamLabel(team: "white" | "black"): string {
  return team === "white" ? "Team White" : "Team Black";
}

function renderScoreBar(store: Store): HTMLElement {
  const { scores } = store.state;
  const active = store.currentTeam;
  return el("div", { class: "score-bar" }, [
    el(
      "div",
      {
        class: `score-team score-team--white${active === "white" ? " score-team--active" : ""}`,
      },
      [
        el("span", { class: "score-team-name" }, ["Team White"]),
        el("span", { class: "score-team-value" }, [String(scores.white)]),
      ],
    ),
    el("div", { class: "round-counter" }, [
      `Round ${store.state.roundIndex + 1}/${TOTAL_ROUNDS}`,
    ]),
    el(
      "div",
      {
        class: `score-team score-team--black${active === "black" ? " score-team--active" : ""}`,
      },
      [
        el("span", { class: "score-team-name" }, ["Team Black"]),
        el("span", { class: "score-team-value" }, [String(scores.black)]),
      ],
    ),
  ]);
}

function renderPhoto(person: Person): HTMLElement {
  const img = el("img", {
    class: "photo",
    src: person.image_url,
    alt: "",
    loading: "eager",
  }) as HTMLImageElement;
  img.addEventListener("error", () => {
    img.classList.add("photo--broken");
  });
  return el("div", { class: "photo-card" }, [img]);
}

function renderDirectControls(store: Store): HTMLElement {
  const input = el("input", {
    class: "guess-input",
    type: "text",
    placeholder: "Type your guess…",
    autocomplete: "off",
    autocapitalize: "words",
    spellcheck: "false",
  }) as HTMLInputElement;

  const submitGuess = (e: Event) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    store.answerDirectGuess(input.value);
  };

  const form = el(
    "form",
    { class: "guess-form", onSubmit: submitGuess },
    [
      input,
      el("button", { class: "btn btn-primary", type: "submit" }, ["Submit guess (+2)"]),
    ],
  );

  return el("div", { class: "round-controls" }, [
    form,
    el(
      "button",
      {
        class: "btn btn-ghost",
        onClick: () => store.requestOptions(),
      },
      ["Show options"],
    ),
  ]);
}

function renderOptions(store: Store, options: Person[]): HTMLElement {
  return el(
    "div",
    { class: "round-controls options-grid" },
    options.map((option) =>
      el(
        "button",
        {
          class: "btn btn-option",
          onClick: () => store.answerOption(option),
        },
        [option.name],
      ),
    ),
  );
}

function renderResultToast(points: number, correctName: string): HTMLElement {
  const isPositive = points > 0;
  return el(
    "div",
    {
      class: `result-toast ${isPositive ? "result-toast--positive" : "result-toast--negative"}`,
    },
    [
      el("span", { class: "result-points" }, [
        isPositive ? `+${points} point${points === 1 ? "" : "s"}` : "0 points",
      ]),
      el("span", { class: "result-name" }, [correctName]),
    ],
  );
}

export function renderRound(store: Store): HTMLElement {
  const { optionsRevealed, options, lastResult } = store.state;
  const person = store.currentPerson;

  const controls = lastResult
    ? renderResultToast(lastResult.points, lastResult.correctName)
    : optionsRevealed && options
      ? renderOptions(store, options)
      : renderDirectControls(store);

  return el("main", { class: "screen screen-round" }, [
    renderScoreBar(store),
    el("p", { class: "turn-banner" }, [`${teamLabel(store.currentTeam)}'s turn`]),
    renderPhoto(person),
    controls,
  ]);
}
