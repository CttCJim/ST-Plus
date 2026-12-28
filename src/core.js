/**
 * Everything ST-Plus takes from SillyTavern's own code.
 *
 * Keeping it in one file means that when a SillyTavern update renames or moves something, this is
 * the first (and usually the only) place to look. Exports are live bindings, so `tag_map` and
 * `tags` always refer to the current objects.
 *
 * SillyTavern.getContext() is the preferred API, but it hands out a snapshot of `tag_map`, not a live
 * binding.
 */

export {
    characters,
    eventSource,
    event_types,
    getCharacters,
    getRequestHeaders,
    isChatLoading,
    isChatSaving,
    isGenerating,
    printCharactersDebounced,
    saveSettingsDebounced,
} from '../../../../../script.js';
export { extension_settings, renderExtensionTemplateAsync } from '../../../../extensions.js';
export { DOMPurify, localforage } from '../../../../../lib.js';
export { translate } from '../../../../i18n.js';
export { callGenericPopup, POPUP_TYPE } from '../../../../popup.js';
export { humanizedDateTime } from '../../../../RossAscends-mods.js';
export { tag_map, tags } from '../../../../tags.js';
export { getCurrentUserHandle } from '../../../../user.js';
