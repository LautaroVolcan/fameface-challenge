import type { Person } from "./types";

const COMBINING_MARKS = /[\u0300-\u036f]/g;
const PARTICLES = new Set(["de", "da", "di", "van", "von", "der", "den", "la", "le", "al", "ibn", "of", "the", "del", "bin"]);
const GENERATIONAL = new Set(["jr", "sr", "ii", "iii", "iv"]);

export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** Every answer we accept for a person: full name, last name(s), explicit aliases. */
export function acceptedAnswers(person: Person): string[] {
  const tokens = normalize(person.name)
    .split(" ")
    .filter((t) => t && !GENERATIONAL.has(t));
  const answers = new Set<string>();
  answers.add(tokens.join(" "));
  // Any trailing run of words: "da vinci", "vinci", "van beethoven", "beethoven"...
  for (let i = 1; i < tokens.length; i++) {
    const suffix = tokens.slice(i);
    if (suffix.length === 1 && (PARTICLES.has(suffix[0]) || suffix[0].length < 3)) continue;
    answers.add(suffix.join(" "));
  }
  for (const alias of person.aliases ?? []) answers.add(normalize(alias));
  return [...answers].filter(Boolean);
}

function tolerance(len: number): number {
  if (len >= 10) return 2;
  if (len >= 6) return 1;
  return 0;
}

/** True when the typed guess is a full name, a last name, an alias, or a near-typo of one. */
export function matchesPerson(guess: string, person: Person): boolean {
  const g = normalize(guess);
  if (!g) return false;
  return acceptedAnswers(person).some((answer) => {
    if (g === answer) return true;
    return levenshtein(g, answer) <= tolerance(answer.length);
  });
}
