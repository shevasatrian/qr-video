export const NAME_MIN = 2;
export const NAME_MAX = 80;

// Control characters (incl. NUL, which Postgres rejects) and invisible format
// characters (zero-width space/joiners, word joiner, BOM, bidi marks).
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤﻿]/g;

export function normalizeName(raw: string): string {
  return raw.replace(INVISIBLE, "").trim().replace(/\s+/g, " ");
}

/** Length in characters (code points), so an emoji counts as one. */
function charLength(s: string): number {
  return Array.from(s).length;
}

export function isValidName(raw: string): boolean {
  const length = charLength(normalizeName(raw));
  return length >= NAME_MIN && length <= NAME_MAX;
}
