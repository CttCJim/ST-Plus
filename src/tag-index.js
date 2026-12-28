/**
 * The index behind the fast tag bar.
 *
 * This file has no SillyTavern imports, so it can be tested with plain Node.js.
 *
 * The problem: each time a character list is refreshed, printTagFilters() in SillyTavern's tags.js
 * looks for the tags that are in use. In short:
 *
 *     const assigned = Object.values(tag_map).flat();
 *     tags.filter(tag => assigned.includes(tag.id));
 *
 * includes() reads `assigned` from the start until it finds the tag. With thousands of tags and tens
 * of thousands of assignments, that adds up to a very large number of comparisons.
 *
 * The solution: includes() stops at the first match. So we add one extra entry to tag_map that comes
 * before all others and lists every assigned tag once. The result is the same, but is found within
 * the first few thousand items.
 *
 * The extra entry must not be noticed by anything else, so:
 *   - it's a getter that returns the index only when printTagFilters() is asking, and an empty list
 *     to everyone else (tag counts, bulk edits, other extensions, ...)
 *   - its lists have a toJSON() that returns undefined, so JSON.stringify() leaves the entry out of
 *     saved settings and backups
 *
 * If SillyTavern renames printTagFilters(), the index is never handed out. The speedup is lost, but
 * nothing breaks.
 */

// JavaScript lists integer-like keys first, in ascending order, which puts this one before all avatar
// file names. It's the largest such key, so it can't be mistaken for a character's position in a list.
// Group ids are timestamps, which are too large to be treated as integer-like.
export const INDEX_KEY = '4294967294';
const CALLER = 'printTagFilters';

const withoutJson = list => Object.defineProperty(list, 'toJSON', { value: () => undefined });

let cachedIndex = null;

function getIndex(tagMap) {
    if (cachedIndex) return cachedIndex;
    const ids = new Set();
    for (const key of Object.keys(tagMap)) {
        if (key === INDEX_KEY || !Array.isArray(tagMap[key])) continue;
        for (const id of tagMap[key]) ids.add(id);
    }
    cachedIndex = withoutJson([...ids]);
    // Kept only until the running code finishes. Tags can't change before that, so it's never stale.
    queueMicrotask(() => { cachedIndex = null; });
    return cachedIndex;
}

/**
 * Adds the index to a tag map. Safe to call again.
 * @param {Record<string, string[]>} tagMap
 */
export function addTagIndex(tagMap) {
    Object.defineProperty(tagMap, INDEX_KEY, {
        enumerable: true, // Object.values() skips it otherwise
        configurable: true, // allows removeTagIndex()
        get: () => new Error().stack?.includes(CALLER) ? getIndex(tagMap) : withoutJson([]),
        set() { }, // ignore writes from code that loops over all entries
    });
}

/** @param {Record<string, string[]>} tagMap */
export function removeTagIndex(tagMap) {
    delete tagMap[INDEX_KEY];
}
