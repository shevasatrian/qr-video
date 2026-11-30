/** Escape LIKE/ILIKE wildcards so user input matches literally (default escape char is backslash). */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}
