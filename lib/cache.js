"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectCached = detectCached;
exports.clearCache = clearCache;
const detector_1 = require("./detector");
// In-memory only: codes are never written to disk or to plugin metadata
// (Mailspring syncs plugin metadata to its servers).
const MAX_ENTRIES = 500;
const cache = new Map();
/**
 * `key` must change whenever the input changes (e.g. message id + snippet).
 * Full bodies are not used as keys to keep memory small.
 */
function detectCached(key, input) {
    if (cache.has(key)) {
        const hit = cache.get(key);
        cache.delete(key);
        cache.set(key, hit);
        return hit;
    }
    const result = (0, detector_1.detectCode)(input());
    cache.set(key, result);
    if (cache.size > MAX_ENTRIES) {
        cache.delete(cache.keys().next().value);
    }
    return result;
}
function clearCache() {
    cache.clear();
}
