/** Hard caps on what the settings editor may write into config/settings.json. */
export const MAX_INTERESTS = 20;
export const MAX_INTEREST_LENGTH = 40;

/**
 * Clean an interests list arriving from the browser.
 *
 * Throws on the wrong shape rather than coercing it, so a caller sending the
 * wrong type hears about it before anything reaches the user's config file.
 * Content problems (blanks, duplicates, over-long entries) are recoverable and
 * get cleaned instead.
 */
export function normalizeInterests(input: unknown): string[] {
  if (!Array.isArray(input)) {
    throw new Error('interests must be an array of strings');
  }

  const out: string[] = [];
  const seen = new Set<string>();

  for (const entry of input) {
    if (typeof entry !== 'string') {
      throw new Error('every interest must be a string');
    }
    const trimmed = entry.trim().slice(0, MAX_INTEREST_LENGTH);
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    out.push(trimmed);
    if (out.length === MAX_INTERESTS) break;
  }

  return out;
}
