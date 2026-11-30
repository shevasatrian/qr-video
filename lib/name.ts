export const NAME_MIN = 2;
export const NAME_MAX = 80;

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function isValidName(raw: string): boolean {
  const length = normalizeName(raw).length;
  return length >= NAME_MIN && length <= NAME_MAX;
}
