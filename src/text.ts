const COMBINING_MARKS = /[\u0300-\u036f]/g;

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/[.,'"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function namesMatch(guess: string, correctName: string): boolean {
  const normalizedGuess = normalizeName(guess);
  if (!normalizedGuess) return false;
  return normalizedGuess === normalizeName(correctName);
}
