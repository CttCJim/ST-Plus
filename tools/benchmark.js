/**
 * Measures what each feature does for the library that is currently loaded.
 *
 * With ST-Plus installed, open the browser console (F12) on the SillyTavern page and run:
 *
 *     (await import('/scripts/extensions/third-party/ST-Plus/tools/benchmark.js')).run()
 *
 * The report has only timings and counts. It contains no names or tags, so it can be
 * shared. Nothing is saved, and all settings are put back at the end. The page doesn't respond while
 * the benchmark runs, which can take a minute with a large library.
 */

import { getEntitiesList } from '../../../../../script.js';
import { printTagFilters } from '../../../../tags.js';
import { tag_map, tags } from '../src/core.js';
import { fastTagBar } from '../src/features/fast-tag-bar.js';
import { applyAllFeatures } from '../src/registry.js';

const round = ms => Math.round(ms * 10) / 10;

/** Runs `action` once to warm up, then `runs` times. Returns the median and range in milliseconds. */
async function measure(action, runs) {
    action();
    const times = [];
    for (let i = 0; i < runs; i++) {
        await new Promise(resolve => setTimeout(resolve, 20)); // let caches expire and the page settle
        const start = performance.now();
        action();
        times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    return { median: round(times[Math.floor(runs / 2)]), min: round(times[0]), max: round(times.at(-1)) };
}

/** The lookup from SillyTavern's printTagFilters(), without the drawing. The name must match. */
function lookUpTags() {
    return (function printTagFilters() {
        const assigned = Object.values(tag_map).flat();
        return tags.filter(tag => assigned.includes(tag.id));
    })();
}

/**
 * @param {object} [options]
 * @param {number} [options.runs=7] Measurements per test
 */
export async function run({ runs = 7 } = {}) {
    const report = {};
    try {
        fastTagBar.disable();
        const allEntities = getEntitiesList();
        report.library = {
            cards: allEntities.filter(entity => entity.type === 'character').length,
            tags: tags.length,
            links: Object.values(tag_map).flat().length,
        };

        report.tagLookupOff = await measure(lookUpTags, runs);
        report.tagBarOff = await measure(() => printTagFilters(), runs);
        const tagsOff = lookUpTags().length;
        fastTagBar.enable();
        report.tagLookupOn = await measure(lookUpTags, runs);
        report.tagBarOn = await measure(() => printTagFilters(), runs);
        report.sameTagsFound = lookUpTags().length === tagsOff;
    } finally {
        applyAllFeatures();
        printTagFilters();
    }
    console.log(JSON.stringify(report, null, 2));
    return report;
}
