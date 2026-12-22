import { el } from "../dom";
import type { Store } from "../store";
import { CATEGORY_LABELS, TEAM_LABELS, type Person, type Team } from "../types";
import { icon } from "../ui";

/* The photo card is cached per person so re-rendering (typing, options, reveal)
   never reloads or flickers the image. */
const photoCache = new Map<string, HTMLElement>();

function photoCard(store: Store, person: Person): HTMLElement {
  const cached = photoCache.get(person.id);
  if (cached) return cached;

  const card = el("div", { class: "photo-card photo-card--loading" });
  const img = el("img", { class: "photo", src: person.image_url, alt: "Mystery face", decoding: "async" }) as HTMLImageElement;
  img.addEventListener("load", () => card.classList.remove("photo-card--loading"));
  img.addEventListener("error", () => {
    photoCache.delete(person.id);
    // Only swap if this person is still the one on screen.
    if (store.entry.person.id === person.id) store.dispatch({ type: "swap_photo" });
  });
  card.append(img);
  photoCache.set(person.id, card);
  return card;
}

function teamCard(team: Team, score: number, active: boolean): HTMLElement {
  return el("div", { class: `team team--${team}${active ? " team--active" : ""}` }, [
    el("span", { class: "team-name" }, [TEAM_LABELS[team]]),
    el("span", { class: "team-score" }, [String(score)]),
  ]);
}

function header(store: Store): HTMLElement {
  const { scores, roundIndex, roster } = store.state;
  const pips = roster.map((_, i) =>
    el("span", { class: `pip${i < roundIndex ? " pip--done" : i === roundIndex ? " pip--current" : ""}` }),
  );
  return el("div", { class: "scoreboard" }, [
    teamCard("white", scores.white, store.team === "white"),
    el("div", { class: "round-info" }, [
      el("span", { class: "round-label" }, ["Round"]),
      el("span", { class: "round-count" }, [`${roundIndex + 1}/${roster.length}`]),
    ]),
    teamCard("black", scores.black, store.team === "black"),
    el("div", { class: "progress", "aria-hidden": "true" }, pips),
  ]);
}

function guessControls(store: Store): HTMLElement {
  const input = el("input", {
    class: "guess-input",
    type: "text",
    name: "fameface-guess",
    placeholder: "Full name or last name",
    autocomplete: "off",
    autocorrect: "off",
    autocapitalize: "words",
    spellcheck: "false",
    enterkeyhint: "go",
    "data-1p-ignore": "true",
    "data-lpignore": "true",
  }) as HTMLInputElement;

  const form = el(
    "form",
    {
      class: "guess-form",
      onSubmit: (e: Event) => {
        e.preventDefault();
        if (input.value.trim()) store.dispatch({ type: "guess", text: input.value });
      },
    },
    [input, el("button", { class: "btn btn--primary", type: "submit" }, ["Guess  +2"])],
  );

  return el("div", { class: "controls" }, [
    form,
    el("div", { class: "btn-row" }, [
      el("button", { class: "btn btn--chip", type: "button", onClick: () => store.dispatch({ type: "request_options" }) }, [
        "Show 3 options  +1",
      ]),
      el("button", { class: "btn btn--chip", type: "button", onClick: () => store.dispatch({ type: "skip" }) }, [
        icon("skip", 14),
        "Skip",
      ]),
    ]),
  ]);
}

function optionList(store: Store, locked: boolean): HTMLElement {
  const { outcome } = store.state;
  const correctId = store.entry.person.id;
  return el(
    "div",
    { class: "options" },
    store.entry.options.map((option) => {
      let state = "";
      let tag = "";
      if (locked) {
        if (option.id === correctId) {
          state = " option--correct";
          tag = "Correct";
        } else if (outcome?.chosenId === option.id) {
          state = " option--wrong";
          tag = "Your pick";
        } else {
          state = " option--dim";
        }
      }
      return el(
        "button",
        {
          class: `option${state}`,
          type: "button",
          disabled: locked,
          onClick: () => store.dispatch({ type: "pick", id: option.id }),
        },
        [el("span", { class: "option-name" }, [option.name]), tag ? el("span", { class: "option-tag" }, [tag]) : ""],
      );
    }),
  );
}

function verdict(store: Store): HTMLElement {
  const { outcome, roundIndex, roster } = store.state;
  if (!outcome) return el("div");
  const person = store.entry.person;
  const good = outcome.points > 0;
  const last = roundIndex + 1 >= roster.length;

  const title = good ? "Correct" : outcome.via === "skip" ? "Skipped" : "Not this time";
  const detail =
    outcome.via === "guess" && !good && outcome.guess ? `You said “${outcome.guess}”` : CATEGORY_LABELS[person.category];

  return el("div", { class: "reveal" }, [
    el("div", { class: `card verdict ${good ? "verdict--good" : "verdict--bad"}` }, [
      el("div", { class: "verdict-top" }, [
        el("span", { class: "verdict-title" }, [title]),
        el("span", { class: "verdict-points" }, [good ? `+${outcome.points}` : "0"]),
      ]),
      el("p", { class: "verdict-name" }, [person.name]),
      el("p", { class: "verdict-detail" }, [detail]),
    ]),
    el("button", { class: "btn btn--primary", type: "button", onClick: () => store.dispatch({ type: "next" }) }, [
      last ? "See results" : "Next round",
      icon("arrow-right"),
    ]),
  ]);
}

export function renderRound(store: Store): HTMLElement {
  const { stage } = store.state;
  const person = store.entry.person;

  // Warm up the next photo while the team is thinking.
  const next = store.upcoming;
  if (next && !photoCache.has(next.person.id)) {
    const pre = new Image();
    pre.src = next.person.image_url;
  }

  let controls: HTMLElement;
  if (stage === "guessing") controls = guessControls(store);
  else if (stage === "options")
    controls = el("div", { class: "controls" }, [
      optionList(store, false),
      el("button", { class: "btn btn--chip", type: "button", onClick: () => store.dispatch({ type: "skip" }) }, [
        icon("skip", 14),
        "Skip",
      ]),
    ]);
  else
    controls = el("div", { class: "controls" }, [
      store.state.outcome?.via === "options" ? optionList(store, true) : "",
      verdict(store),
    ]);

  return el("main", { class: "screen screen-round" }, [
    header(store),
    el("p", { class: "turn" }, [
      el("span", { class: "turn-dot" }),
      stage === "reveal" ? `${TEAM_LABELS[store.team]} · answer` : `${TEAM_LABELS[store.team]}’s turn`,
    ]),
    photoCard(store, person),
    controls,
  ]);
}
