import type { Person } from "./types";

export async function loadPeople(): Promise<Person[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}people.json`);
  if (!res.ok) throw new Error(`Failed to load people.json: ${res.status}`);
  const people: Person[] = await res.json();
  // Wikimedia Commons URLs ship as http:// — a PWA must be served over
  // https to be installable, so upgrade here to avoid mixed-content blocks.
  return people.map((p) => ({
    ...p,
    image_url: p.image_url.replace(/^http:\/\//, "https://"),
  }));
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickGameRoster(people: Person[], count: number): Person[] {
  return shuffle(people).slice(0, count);
}

/** 1 correct + 2 wrong from the same category, shuffled. */
export function pickOptions(correct: Person, allPeople: Person[]): Person[] {
  const sameCategory = allPeople.filter(
    (p) => p.category === correct.category && p.id !== correct.id,
  );
  const wrongs = shuffle(sameCategory).slice(0, 2);
  return shuffle([correct, ...wrongs]);
}
