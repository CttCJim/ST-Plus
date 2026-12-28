/**
 * Loads the files of all extensions at once, for the quick start feature.
 *
 * SillyTavern starts extensions one after another, and requests the files of each one only when its turn
 * comes. With a slow connection, most of that time is spent waiting. This remembers which files were
 * needed last time and asks the browser to fetch them all in advance. Extensions still run in the same
 * order; their files are just there already.
 *
 * A file that has since been changed is loaded in its current version. One that has been removed causes
 * a "404" message in the browser console, once.
 */

const STORAGE_KEY = 'st_plus_extension_files';
const EXTENSIONS_PATH = '/scripts/extensions/';

/** How to request each type of file so that the browser can use it later. */
const LINK_ATTRIBUTES = {
    js: { rel: 'modulepreload' },
    css: { rel: 'preload', as: 'style' },
    html: { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous' },
};

/** Requests the files that were needed last time. */
export function preloadExtensionFiles() {
    // Browsers stop recording loaded files at 250, and SillyTavern alone has more than that
    performance.setResourceTimingBufferSize(5000);
    let files = [];
    try {
        files = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
    } catch {
        // Unreadable. It's replaced after this load.
    }
    for (const file of files) {
        const attributes = LINK_ATTRIBUTES[file.split('?')[0].split('.').pop()];
        document.head.append(Object.assign(document.createElement('link'), attributes, { href: file }));
    }
}

/** Remembers the files that this load needed. Call it when all extensions have started. */
export function rememberExtensionFiles() {
    // The browser's record includes the files requested above, whether or not they were used. So files of
    // extensions that are no longer active are left out, and so are files that no longer exist.
    const activeFolders = [...document.querySelectorAll(`script[src^="${EXTENSIONS_PATH}"]`)]
        .map(script => new URL(script.src))
        .map(url => url.pathname.slice(0, url.pathname.lastIndexOf('/') + 1));
    const files = new Set();
    for (const { name, responseStatus } of performance.getEntriesByType('resource')) {
        const url = new URL(name);
        if (url.origin !== location.origin || responseStatus >= 400) continue;
        if (!Object.hasOwn(LINK_ATTRIBUTES, url.pathname.split('.').pop())) continue;
        if (activeFolders.some(folder => url.pathname.startsWith(folder))) files.add(url.pathname + url.search);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...files]));
}

export function forgetExtensionFiles() {
    localStorage.removeItem(STORAGE_KEY);
}
