import { el } from "./dom";

const SVG_NS = "http://www.w3.org/2000/svg";

function svg(attrs: Record<string, string>, children: SVGElement[]): SVGSVGElement {
  const node = document.createElementNS(SVG_NS, "svg");
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

function shape(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/** FameFace mark: a head-and-shoulders drawn with the same stroke as MusicGeek's wave, plus the red dot. */
export function logoMark(size: number): SVGSVGElement {
  const stroke = {
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  };
  return svg({ viewBox: "0 0 64 64", width: String(size), height: String(size), "aria-hidden": "true", class: "logo-mark" }, [
    shape("circle", { cx: "30", cy: "27", r: "10", ...stroke }),
    shape("path", { d: "M10 54 C10 41 50 41 50 54", ...stroke }),
    shape("circle", { cx: "54", cy: "11", r: "4.5", fill: "var(--red)" }),
  ]);
}

export type IconName = "arrow-right" | "refresh" | "check" | "x" | "skip";

const ICON_PATHS: Record<IconName, string> = {
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6L6 18",
  skip: "M5 5l9 7-9 7zM18 5v14",
};

export function icon(name: IconName, size = 18): SVGSVGElement {
  return svg({ viewBox: "0 0 24 24", width: String(size), height: String(size), "aria-hidden": "true", class: "icon" }, [
    shape("path", {
      d: ICON_PATHS[name],
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  ]);
}

export function sectionTitle(text: string): HTMLElement {
  return el("h2", { class: "section-title" }, [text]);
}

export function credit(): HTMLElement {
  return el("a", {
    class: "credit",
    href: "https://lautarovolcan.github.io/croscatstudio/",
    target: "_blank",
    rel: "noopener",
  }, [
    el("span", {}, ["Developed by "]),
    el("span", { class: "credit-name" }, ["Croscat Studio"]),
  ]);
}
