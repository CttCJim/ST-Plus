/**
 * Saved settings. They hold one on/off switch per feature:
 *
 *     extension_settings.st_plus = { features: { quickStart: true, ... } }
 */

import { extension_settings, saveSettingsDebounced } from './core.js';

const SETTINGS_KEY = 'st_plus';

/**
 * @param {{id: string, enabledByDefault: boolean}} feature
 * @returns {boolean} The user's choice, or the default if they haven't made one
 */
export function isSwitchedOn(feature) {
    return extension_settings[SETTINGS_KEY]?.features?.[feature.id] ?? feature.enabledByDefault;
}

/**
 * Only choices the user makes are stored, so a later version can still change a default.
 * @param {{id: string}} feature
 * @param {boolean} on
 */
export function setSwitchedOn(feature, on) {
    const settings = extension_settings[SETTINGS_KEY] ??= {};
    settings.features ??= {};
    settings.features[feature.id] = on;
    saveSettingsDebounced();
}

/** Removes everything ST-Plus has stored. */
export function deleteSettings() {
    delete extension_settings[SETTINGS_KEY];
    saveSettingsDebounced();
}
