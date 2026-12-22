import { el } from "../dom";
import type { Store } from "../store";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DEFAULT_NAMES,
  MAX_NAME_LENGTH,
  ROUND_CHOICES,
  TIMER_CHOICES,
  type Category,
  type Team,
} from "../types";
import { credit, logoMark, sectionTitle } from "../ui";

function chip(label: string, selected: boolean, onClick: () => void): HTMLElement {
  return el(
    "button",
    {
      class: `chip${selected ? " chip--selected" : ""}`,
      type: "button",
      "aria-pressed": String(selected),
      onClick,
    },
    [label],
  );
}

function ruleRow(label: string, value: string): HTMLElement {
  return el("div", { class: "info-row" }, [
    el("span", { class: "info-label" }, [label]),
    el("span", { class: "info-value" }, [value]),
  ]);
}

function nameField(store: Store, team: Team): HTMLElement {
  const input = el("input", {
    class: "name-input",
    type: "text",
    name: `fameface-team-${team}`,
    value: store.state.config.names[team],
    placeholder: DEFAULT_NAMES[team],
    maxlength: String(MAX_NAME_LENGTH),
    autocomplete: "off",
    autocorrect: "off",
    autocapitalize: "words",
    spellcheck: "false",
    enterkeyhint: "done",
    "data-1p-ignore": "true",
    "data-lpignore": "true",
    "aria-label": `${DEFAULT_NAMES[team]} name`,
  }) as HTMLInputElement;
  // Typing must not re-render the screen (the input would lose focus), so update silently.
  input.addEventListener("input", () => {
    const config = store.state.config;
    store.dispatch(
      { type: "set_config", config: { ...config, names: { ...config.names, [team]: input.value } } },
      { silent: true },
    );
  });
  return el("label", { class: "name-field" }, [el("span", { class: `swatch swatch--${team}` }), input]);
}

export function renderStart(store: Store): HTMLElement {
  const { config } = store.state;

  // Always read the latest config at click time: names may have changed silently since this render.
  const update = (patch: Partial<typeof config>) =>
    store.dispatch({ type: "set_config", config: { ...store.state.config, ...patch } });

  const toggleCategory = (c: Category) => {
    const current = store.state.config.categories;
    const has = current.includes(c);
    // Keep at least one category on, otherwise there is nothing to play.
    if (has && current.length === 1) return;
    update({ categories: has ? current.filter((x) => x !== c) : [...current, c] });
  };

  return el("main", { class: "screen screen-start" }, [
    el("header", { class: "hero" }, [
      logoMark(64),
      el("h1", { class: "app-title" }, ["FameFace"]),
      el("p", { class: "app-subtitle" }, ["Challenge"]),
      el("p", { class: "app-tagline" }, ["Pass the phone. Guess the face. Beat the other team."]),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("Team names"),
      el("div", { class: "name-fields" }, [nameField(store, "white"), nameField(store, "black")]),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("How it works"),
      el("div", { class: "card" }, [
        ruleRow("Guess it with no help", "+2"),
        ruleRow("Ask for 3 options", "+1"),
        ruleRow("Wrong, skipped or out of time", "0"),
      ]),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("Rounds per team"),
      el(
        "div",
        { class: "chip-row" },
        ROUND_CHOICES.map((n) => chip(String(n), config.roundsPerTeam === n, () => update({ roundsPerTeam: n }))),
      ),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("Time per round"),
      el(
        "div",
        { class: "chip-row" },
        TIMER_CHOICES.map((n) =>
          chip(n === 0 ? "No timer" : `${n} s`, config.timerSeconds === n, () => update({ timerSeconds: n })),
        ),
      ),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("Categories"),
      el(
        "div",
        { class: "chip-wrap" },
        CATEGORIES.map((c) => chip(CATEGORY_LABELS[c], config.categories.includes(c), () => toggleCategory(c))),
      ),
    ]),

    el("div", { class: "spacer" }),
    el("button", { class: "btn btn--primary", type: "button", onClick: () => store.dispatch({ type: "start" }) }, [
      "Start game",
    ]),
    credit(),
  ]);
}
