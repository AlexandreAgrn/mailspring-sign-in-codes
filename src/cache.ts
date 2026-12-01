import { CodeMatch, DetectInput, detectCode } from './detector';

// In-memory only: codes are never written to disk or to plugin metadata
// (Mailspring syncs plugin metadata to its servers).
const MAX_ENTRIES = 500;
const cache = new Map<string, CodeMatch | null>();

/**
 * `key` must change whenever the input changes (e.g. message id + snippet).
 * Full bodies are not used as keys to keep memory small.
 */
export function detectCached(key: string, input: () => DetectInput): CodeMatch | null {
  if (cache.has(key)) {
    const hit = cache.get(key);
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const result = detectCode(input());
  cache.set(key, result);
  if (cache.size > MAX_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
  return result;
}

export function clearCache() {
  cache.clear();
}
