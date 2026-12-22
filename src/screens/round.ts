import { el } from "../dom";
import type { Store } from "../store";
import type { RoundTimer } from "../timer";
import { CATEGORY_LABELS, MAX_STRIKES, teamName, type Person, type Team } from "../types";
import { icon } from "../ui";

/* The photo card is cached per person so re-rendering (typing, options, reveal)
   never reloads or flickers the image. */
const photoCache = new Map<string, HTMLElement>();

function photoCard(store: Store, timer: RoundTimer, person: Person): HTMLElement {
  const cached = photoCache.get(person.id);
  if (cached) return cached;

  const card = el("div", { class: "photo-card photo-card--loading" });
  const img = el("img", { class: "photo", src: person.image_url, alt: "Mystery face", decoding: "async" }) as HTMLImageElement;
  img.addEventListener("load", () => {
    card.classList.remove("photo-card--loading");
    timer.begin();
  });
  img.addEventListener("error", () => {
    photoCache.delete(person.id);
    // Only swap if this person is still the one on screen.
    if (store.entry.person.id === person.id) store.dispatch({ type: "swap_photo" });
  });
  card.append(img);
  photoCache.set(person.id, card);
  return card;
}

function teamCard(name: string, team: Team, score: number, active: boolean): HTMLElement {
  return el("div", { class: `team team--${team}${active ? " team--active" : ""}` }, [
    el("span", { class: "team-name" }, [name]),
    el("span", { class: "team-score" }, [String(score)]),
  ]);
}

/** Solo header: score, strikes left, best. */
function soloHeader(store: Store): HTMLElement {
  const { scores, strikes, best } = store.state;
  const marks = Array.from({ length: MAX_STRIKES }, (_, i) =>
    el("span", { class: `strike${i < strikes ? " strike--used" : ""}`, "aria-hidden": "true" }, ["✕"]),
  );
  return el("div", { class: "solo-bar" }, [
    el("div", { class: "team team--white team--active" }, [
      el("span", { class: "team-name" }, ["Score"]),
      el("span", { class: "team-score" }, [String(scores.white)]),
    ]),
    el("div", { class: "strikes", role: "img", "aria-label": `${strikes} of ${MAX_STRIKES} strikes` }, [
      el("span", { class: "round-label" }, ["Strikes"]),
      el("div", { class: "strike-row" }, marks),
    ]),
    el("div", { class: "solo-best" }, [
      el("span", { class: "round-label" }, ["Best"]),
      el("span", { class: "solo-best-value" }, [String(Math.max(best, scores.white))]),
    ]),
  ]);
}

function header(store: Store): HTMLElement {
  if (store.state.config.mode === "solo") return soloHeader(store);
  const { scores, roundIndex, roster } = store.state;
  const pips = roster.map((_, i) =>
    el("span", { class: `pip${i < roundIndex ? " pip--done" : i === roundIndex ? " pip--current" : ""}` }),
  );
  return el("div", { class: "scoreboard" }, [
    teamCard(teamName(store.state.config, "white"), "white", scores.white, store.team === "white"),
    el("div", { class: "round-info" }, [
      el("span", { class: "round-label" }, ["Round"]),
      el("span", { class: "round-count" }, [`${roundIndex + 1}/${roster.length}`]),
    ]),
    teamCard(teamName(store.state.config, "black"), "black", scores.black, store.team === "black"),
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
  const { outcome, roundIndex, roster, strikes } = store.state;
  if (!outcome) return el("div");
  const solo = store.state.config.mode === "solo";
  const person = store.entry.person;
  const good = outcome.points > 0;
  const last = solo ? strikes >= MAX_STRIKES || roundIndex + 1 >= roster.length : roundIndex + 1 >= roster.length;

  const title = good
    ? "Correct"
    : outcome.via === "skip"
      ? "Skipped"
      : outcome.via === "timeout"
        ? "Time’s up"
        : "Not this time";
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
      last ? (solo ? "See your score" : "See results") : solo ? "Next face" : "Next round",
      icon("arrow-right"),
    ]),
  ]);
}

function timerBar(timer: RoundTimer): HTMLElement {
  const left = timer.remaining();
  const total = timer.total;
  return el("div", { class: `timer${left <= 3 ? " timer--urgent" : left <= 5 ? " timer--warn" : ""}` }, [
    el("div", { class: "timer-track" }, [
      el("div", { class: "timer-fill", style: { transform: `scaleX(${left / total})` } }),
    ]),
    el("span", { class: "timer-count" }, [String(Math.ceil(left))]),
  ]);
}

export function renderRound(store: Store, timer: RoundTimer): HTMLElement {
  const { stage, config } = store.state;
  const person = store.entry.person;
  const solo = config.mode === "solo";
  const name = teamName(config, store.team);
  const turnText = solo
    ? stage === "reveal"
      ? "Answer"
      : `Face ${store.state.roundIndex + 1}`
    : stage === "reveal"
      ? `${name} · answer`
      : `Turn: ${name}`;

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

  const photo = photoCard(store, timer, person);
  const showTimer = stage !== "reveal" && config.timerSeconds > 0;

  const screen = el("main", { class: "screen screen-round" }, [
    header(store),
    el("p", { class: "turn" }, [
      el("span", { class: "turn-dot" }),
      el("span", { class: "turn-text" }, [turnText]),
    ]),
    showTimer ? timerBar(timer) : "",
    photo,
    controls,
  ]);

  // Cached photo nodes won't fire `load` again, so start the clock if it's already there.
  timer.sync();
  const img = photo.querySelector("img");
  if (img && img.complete && img.naturalWidth > 0) timer.begin();
  return screen;
}
