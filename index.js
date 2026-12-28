/**
 * ST-Plus: entry point.
 *
 * SillyTavern calls the two exported functions through the "hooks" section of manifest.json.
 * The features themselves live in src/features/, and src/registry.js lists them.
 */

import { applyAllFeatures, disableAllFeatures } from './src/registry.js';
import { deleteSavedData } from './src/features/quick-start.js';
import { deleteSettings } from './src/settings.js';
import { eventSource, event_types } from './src/core.js';
import { addSettingsPanel } from './src/ui.js';

let activated = false;

/**
 * Runs when SillyTavern loads the extension. Safe to call more than once.
 *
 * SillyTavern waits for this function before it loads the next extension, and quick start needs ST-Plus
 * to be the first one (see loading_order in manifest.json). So it only does what can't wait.
 */
export function onActivate() {
    if (activated) return;
    activated = true;

    applyAllFeatures();
    // Features attach to live objects. Applying them again once start-up has finished covers any
    // object that was replaced in the meantime.
    eventSource.on(event_types.APP_READY, applyAllFeatures);
    // Added last, so that ST-Plus doesn't take the top spot in the Extensions panel
    eventSource.on(event_types.APP_READY, addSettingsPanel);
}

/** Runs when the user chooses to clean the extension's data. */
export async function onClean() {
    disableAllFeatures();
    deleteSettings();
    await deleteSavedData();
}
