// Même règle que la contrainte SQL sur fiches.insta.
export function normalizeInsta(input: string): string | null {
  const v = input
    .trim()
    .toLowerCase()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .replace(/^@/, '');
  return /^[a-z0-9._]{1,30}$/.test(v) ? v : null;
}
