import "./style.css";
import { el } from "./dom";
import { loadPeople } from "./people";
import { renderFinal } from "./screens/final";
import { renderRound } from "./screens/round";
import { renderStart } from "./screens/start";
import { Store } from "./store";

const root = document.getElementById("app");
if (!root) throw new Error("#app root element not found");

function renderLoading(): HTMLElement {
  return el("main", { class: "screen screen-loading" }, [
    el("p", {}, ["Loading…"]),
  ]);
}

function renderError(message: string): HTMLElement {
  return el("main", { class: "screen screen-loading" }, [
    el("p", { class: "error-message" }, [message]),
  ]);
}

function mount(node: HTMLElement): void {
  root!.replaceChildren(node);
}

mount(renderLoading());

loadPeople()
  .then((people) => {
    const store = new Store(people);

    function render(): void {
      switch (store.state.screen) {
        case "start":
          mount(renderStart(store));
          break;
        case "round":
          mount(renderRound(store));
          break;
        case "final":
          mount(renderFinal(store));
          break;
      }
    }

    store.subscribe(render);
    render();
  })
  .catch((err: unknown) => {
    console.error(err);
    mount(
      renderError(
        "Couldn't load the people library. Check your internet connection and reload.",
      ),
    );
  });
