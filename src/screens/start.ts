import { el } from "../dom";
import type { Store } from "../store";
import { CATEGORIES, CATEGORY_LABELS, ROUND_CHOICES, type Category } from "../types";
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

export function renderStart(store: Store): HTMLElement {
  const { config } = store.state;

  const setRounds = (n: number) =>
    store.dispatch({ type: "set_config", config: { ...config, roundsPerTeam: n } });

  const toggleCategory = (c: Category) => {
    const has = config.categories.includes(c);
    // Keep at least one category on, otherwise there is nothing to play.
    if (has && config.categories.length === 1) return;
    const categories = has ? config.categories.filter((x) => x !== c) : [...config.categories, c];
    store.dispatch({ type: "set_config", config: { ...config, categories } });
  };

  return el("main", { class: "screen screen-start" }, [
    el("header", { class: "hero" }, [
      logoMark(64),
      el("h1", { class: "app-title" }, ["FameFace"]),
      el("p", { class: "app-subtitle" }, ["Challenge"]),
      el("p", { class: "app-tagline" }, ["Pass the phone. Guess the face. Beat the other team."]),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("How it works"),
      el("div", { class: "card" }, [
        ruleRow("Guess it with no help", "+2"),
        ruleRow("Ask for 3 options", "+1"),
        ruleRow("Wrong or skipped", "0"),
      ]),
    ]),

    el("section", { class: "stack" }, [
      sectionTitle("Rounds per team"),
      el(
        "div",
        { class: "chip-row" },
        ROUND_CHOICES.map((n) => chip(String(n), config.roundsPerTeam === n, () => setRounds(n))),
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
