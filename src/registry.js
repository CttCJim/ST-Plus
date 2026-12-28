/**
 * The list of features, and the code that turns them on and off.
 *
 * @typedef {object} Feature
 * @property {string} id Key in the saved settings. Never change it after a release.
 * @property {string} label Text next to the checkbox
 * @property {string} infoTemplate File in templates/ (without .html) shown by the info button
 * @property {boolean} enabledByDefault
 * @property {string} [needs] Id of a feature that must be on for this one to work
 * @property {() => void} enable Must be safe to call when already enabled
 * @property {() => void} disable Must be safe to call when already disabled
 */

import { fastTagBar } from './features/fast-tag-bar.js';
import { quickStart } from './features/quick-start.js';
import { isSwitchedOn } from './settings.js';

/** In the order they appear in the settings panel. @type {Feature[]} */
export const features = [quickStart, fastTagBar];

/**
 * @param {Feature} feature
 * @returns {boolean} Whether the feature that this one needs is on (true if it needs none)
 */
export function isAvailable(feature) {
    if (!feature.needs) return true;
    const needed = features.find(other => other.id === feature.needs);
    return isSwitchedOn(needed) && isAvailable(needed);
}

/** Brings every feature in line with the saved settings. */
export function applyAllFeatures() {
    for (const feature of features) {
        // One broken feature, for example after a SillyTavern update, shouldn't stop the others
        try {
            if (isSwitchedOn(feature) && isAvailable(feature)) feature.enable();
            else feature.disable();
        } catch (error) {
            console.error(`[ST-Plus] Could not apply "${feature.id}"`, error);
        }
    }
}

/** Turns everything off for this page without changing the saved settings. */
export function disableAllFeatures() {
    for (const feature of features) feature.disable();
}
