import type { Category, Config, Person, RosterEntry } from "./types";

/** Commons ships http:// URLs of full-size originals; upgrade to https and ask for a phone-sized render. */
export function photoUrl(url: string): string {
  let u = url.replace(/^http:\/\//, "https://");
  if (u.includes("Special:FilePath") && !u.includes("width=")) {
    u += (u.includes("?") ? "&" : "?") + "width=900";
  }
  return u;
}

export async function loadPeople(): Promise<Person[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}people.json`);
  if (!res.ok) throw new Error(`Failed to load people.json: ${res.status}`);
  const people: Person[] = await res.json();
  return people.map((p) => ({ ...p, image_url: photoUrl(p.image_url) }));
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 1 correct + 2 wrong. Wrong ones share the category and are of similar fame, so they're believable. */
export function pickOptions(correct: Person, all: Person[]): Person[] {
  const others = all.filter((p) => p.id !== correct.id);
  const sameCategory = others
    .filter((p) => p.category === correct.category)
    .sort((a, b) => Math.abs(a.sitelinks - correct.sitelinks) - Math.abs(b.sitelinks - correct.sitelinks));
  let wrongs = shuffle(sameCategory.slice(0, 8)).slice(0, 2);
  if (wrongs.length < 2) {
    const fill = shuffle(others.filter((p) => !wrongs.includes(p)));
    wrongs = [...wrongs, ...fill.slice(0, 2 - wrongs.length)];
  }
  return shuffle([correct, ...wrongs]);
}

/** Round-robin across the chosen categories so a big category can't dominate the game. */
export function buildRoster(
  people: Person[],
  config: Config,
  rounds: number,
  spareCount = 4,
): { roster: RosterEntry[]; spares: RosterEntry[] } {
  const wanted = new Set<Category>(config.categories);
  const byCategory = new Map<Category, Person[]>();
  for (const p of people) {
    if (!wanted.has(p.category)) continue;
    byCategory.set(p.category, [...(byCategory.get(p.category) ?? []), p]);
  }
  const queues = shuffle([...byCategory.keys()]).map((c) => shuffle(byCategory.get(c)!));

  const picks: Person[] = [];
  const total = rounds + spareCount;
  while (picks.length < total && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.pop();
      if (next && picks.length < total) picks.push(next);
    }
  }
  // A tiny category selection (e.g. only "Art") can't fill every round: top up from everything else.
  if (picks.length < total) {
    const used = new Set(picks.map((p) => p.id));
    const rest = shuffle(people.filter((p) => !used.has(p.id)));
    picks.push(...rest.slice(0, total - picks.length));
  }
  const entries = picks.map((person) => ({ person, options: pickOptions(person, people) }));
  return { roster: entries.slice(0, rounds), spares: entries.slice(rounds) };
}
