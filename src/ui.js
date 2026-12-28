/** The settings panel and the information popups. */

import { callGenericPopup, POPUP_TYPE, printCharactersDebounced, renderExtensionTemplateAsync, translate } from './core.js';
import { applyAllFeatures, features, isAvailable } from './registry.js';
import { isSwitchedOn, setSwitchedOn } from './settings.js';

// Taken from this file's address, so the extension also works if its folder has another name
const EXTENSION_PATH = decodeURIComponent(new URL('..', import.meta.url).pathname)
    .replace(/^.*\/scripts\/extensions\//, '')
    .replace(/\/$/, '');

const renderTemplate = name => renderExtensionTemplateAsync(EXTENSION_PATH, `templates/${name}`);

/** Opens the popup that explains a feature. */
async function showInfo(feature) {
    const content = await renderTemplate(feature.infoTemplate);
    await callGenericPopup(content, POPUP_TYPE.DISPLAY, '', { wide: true, allowVerticalScrolling: true, leftAlign: true });
}

/** Builds one line of the panel: checkbox, label and info button. */
function buildRow(feature) {
    const label = translate(feature.label);
    const $checkbox = $('<input type="checkbox">')
        .attr('id', `st_plus_${feature.id}`)
        .prop('checked', isSwitchedOn(feature))
        .on('input', function () {
            setSwitchedOn(feature, $(this).prop('checked'));
            applyAllFeatures();
            updateAvailability();
            printCharactersDebounced();
        });
    const $info = $('<div class="st_plus_info menu_button fa-solid fa-circle-info interactable" role="button" tabindex="0"></div>')
        .attr({ title: translate('About this feature'), 'aria-label': `${translate('About this feature')}: ${label}` })
        .on('click', () => showInfo(feature));

    // The button sits outside the label, so clicking it doesn't also toggle the checkbox
    return $('<div class="st_plus_row"></div>').append(
        $('<label class="checkbox_label"></label>').append($checkbox, $('<span></span>').text(label)),
        $info,
    );
}

/** Greys out features whose required feature is off. Their own setting is kept. */
function updateAvailability() {
    for (const feature of features) {
        const available = isAvailable(feature);
        const needed = features.find(other => other.id === feature.needs);
        $(`#st_plus_${feature.id}`)
            .prop('disabled', !available)
            .closest('label')
            .toggleClass('st_plus_unavailable', !available)
            .attr('title', available ? null : `${translate('Requires')}: ${translate(needed.label)}`);
    }
}

/** Adds the ST-Plus drawer to the Extensions panel. */
export async function addSettingsPanel() {
    const $panel = $(await renderTemplate('settings'));
    $panel.find('.st_plus_features').append(features.map(buildRow));
    $('#extensions_settings2').append($panel);
    updateAvailability();
}
