import "./style.css";
import { el } from "./dom";
import { loadPeople } from "./people";
import { renderFinal } from "./screens/final";
import { renderRound } from "./screens/round";
import { renderStart } from "./screens/start";
import { Store } from "./store";
import { RoundTimer } from "./timer";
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

      const render = () => {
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
