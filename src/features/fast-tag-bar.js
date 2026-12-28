/**
 * Fast tag bar: speeds up the search for tags in use, which runs on every character list refresh.
 * See src/tag-index.js for how it works.
 */

import { tag_map } from '../core.js';
import { addTagIndex, removeTagIndex } from '../tag-index.js';

let enabled = false;

/**
 * "Prune" in the tag manager offers to delete tag_map entries that belong to no character, and the
 * index looks like one. Take it out while the button's click handler runs. This listener runs first,
 * because it's registered for the capture phase.
 */
function onDocumentClick(event) {
    if (!(event.target instanceof Element) || !event.target.closest('.tag_view_prune')) return;
    removeTagIndex(tag_map);
    setTimeout(() => { if (enabled) addTagIndex(tag_map); }, 0);
}

/** @type {import('../registry.js').Feature} */
export const fastTagBar = {
    id: 'fastTagBar',
    label: 'Fast tag bar',
    infoTemplate: 'info-fast-tag-bar',
    enabledByDefault: true,
    enable() {
        enabled = true;
        addTagIndex(tag_map);
        document.addEventListener('click', onDocumentClick, true); // adding it twice has no effect
    },
    disable() {
        enabled = false;
        removeTagIndex(tag_map);
        document.removeEventListener('click', onDocumentClick, true);
    },
};
