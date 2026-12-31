/**
 * Quick start: opens SillyTavern with the character list from the last visit, and refreshes the list
 * once the page is usable.
 *
 * Why it helps: SillyTavern loads all extensions one after another, only then asks the server for the
 * character list, and keeps the loading screen up until it arrives. With thousands of cards the server
 * needs seconds to build that list, because it reads every card and chat folder.
 *
 * How it works:
 *   1. ST-Plus has the lowest loading_order, so it runs before the other extensions. It reads the saved
 *      list from the browser's storage.
 *      It also asks the browser to fetch the files of all other extensions (see extension-files.js).
 *   2. The first request for the character list is answered with the saved one. Without a usable saved
 *      list, the real request is sent right away, while the other extensions are still loading.
 *   3. When SillyTavern is ready and the first chat has opened, the current list is requested, applied and
 *      saved for next time. To build the list, the server queues the file reads for all cards at once. A
 *      card opened meanwhile waits behind them, so asking sooner would hold up the first chat (see
 *      waitForFirstChat).
 *
 * SillyTavern has no event for supplying the list, so this puts a function in front of window.fetch().
 *
 * Between steps 2 and 3 the list can be out of date, for example after changes on another device.
 * SillyTavern isn't made for that, so three cases are handled here:
 *   - Opening a group removes members that aren't in the character list, for good. The saved list is
 *     only used if it has every group member (see loadSavedList).
 *   - Opening a character continues the chat that the list names, which may not be the latest. Those
 *     names are blanked, so that SillyTavern takes the current one from the card (see forgetChatNames).
 *   - Opening a card that was deleted would start a new chat for it. The refresh is completed first
 *     (see handleCardRequest).
 */

import { characters, DOMPurify, eventSource, event_types, getCharacters, getCurrentUserHandle, getRequestHeaders, humanizedDateTime, isChatLoading, isChatSaving, isGenerating, localforage, printCharactersDebounced } from '../core.js';
import { forgetExtensionFiles, preloadExtensionFiles, rememberExtensionFiles } from '../extension-files.js';
import { compareLists, findMissingMembers, isLazyList } from '../character-list.js';

const LIST_URL = '/api/characters/all';
const GROUPS_URL = '/api/groups/all';
const CARD_URL = '/api/characters/get';
// Character requests that don't change any card
const READ_ONLY_URLS = new Set([LIST_URL, CARD_URL, '/api/characters/chats', '/api/characters/export']);

/** How long the refresh waits for the user to open a chat, in milliseconds. */
const MAX_REFRESH_DELAY = 5000;

const storage = localforage.createInstance({ name: 'ST-Plus', storeName: 'character_list' });
// Accounts on the same server share the browser's storage, so each has its own entry
const storageKey = () => getCurrentUserHandle();

let enabled = false;
let installed = false;
let originalFetch;

/** Answer for the next list request, prepared in advance. @type {Promise<Response>|null} */
let preparedAnswer = null;
/** The saved list is in use and hasn't been refreshed yet. */
let outdated = false;
/** The chat names of the saved list still have to be blanked. */
let chatNamesPending = false;
/** Goes up with every request that changes cards, to notice changes during a refresh. */
let changes = 0;
/** A chat has been opened since the page was loaded. */
let chatOpened = false;
/** The user has opened a card that no longer exists. */
let missingCardOpened = false;
/** @type {Promise<void>|null} */
let refreshing = null;

const post = url => originalFetch(url, { method: 'POST', headers: getRequestHeaders(), body: '{}' });
const jsonResponse = text => new Response(text, { headers: { 'Content-Type': 'application/json' } });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const warn = (message, error) => console.warn(`[ST-Plus] ${message}`, error);

async function fetchGroups() {
    const response = await post(GROUPS_URL);
    if (!response.ok) throw new Error(`Groups: ${response.status}`);
    return response.json();
}

/** @returns {Promise<string|null>} The saved list as JSON, or null if it can't be used safely */
async function loadSavedList() {
    try {
        const [saved, groups] = await Promise.all([storage.getItem(storageKey()), fetchGroups()]);
        if (!saved) return null;
        // Members that were already missing when the list was saved belong to deleted cards
        const missing = findMissingMembers(groups, JSON.parse(saved.list));
        return missing.every(member => saved.missingMembers.includes(member)) ? saved.list : null;
    } catch (error) {
        warn('Could not read the saved character list', error);
        return null;
    }
}

/** @param {string} list The current list as JSON */
async function saveList(list) {
    try {
        const parsed = JSON.parse(list);
        if (!enabled || !isLazyList(parsed)) {
            await storage.removeItem(storageKey());
            return;
        }
        const missingMembers = findMissingMembers(await fetchGroups(), parsed);
        await storage.setItem(storageKey(), { list, missingMembers });
    } catch (error) {
        warn('Could not save the character list', error);
    }
}

/** Decides how the first list request will be answered. */
async function prepareAnswer() {
    const saved = await loadSavedList();
    if (!saved) return post(LIST_URL);
    outdated = true;
    chatNamesPending = true;
    return jsonResponse(saved);
}

/**
 * SillyTavern prefers a chat name from the list over the one in the card, unless it's empty. It asks for
 * the groups right after it has filled the list, which is the moment to blank the names.
 */
function forgetChatNames() {
    if (!chatNamesPending || !characters.length) return;
    chatNamesPending = false;
    for (const character of characters) {
        if (character.shallow) character.chat = '';
    }
}

/** The name SillyTavern gives to the first chat of a card that has none. */
const newChatName = character => `${character.name} - ${humanizedDateTime()}`;

/** Changing the list now could disturb a chat, or discard text being typed into a card. */
const isBusy = () => isGenerating() || isChatLoading || isChatSaving || Boolean(document.activeElement?.closest('#form_create'));

/** Puts the current list in place of the saved one. */
async function applyList(list) {
    const { updates, added, removed } = compareLists(characters, JSON.parse(list));
    if (removed) {
        // Let SillyTavern replace the list. It also handles the case that a removed card is open.
        preparedAnswer = Promise.resolve(jsonResponse(list));
        await getCharacters();
        return;
    }
    const prepare = character => {
        character.name = DOMPurify.sanitize(character.name);
        character.chat = String(character.chat || newChatName(character));
        return character;
    };
    // SillyTavern refers to characters by their position, so nothing may move while a chat is open. New
    // cards go to the end, which makes no difference to the user because the display is sorted anyway.
    updates.forEach((character, i) => {
        // A full entry was loaded after the page opened, so it's already up to date
        if (characters[i].shallow) characters[i] = prepare(character);
    });
    for (const character of added) characters.push(prepare(character));
    printCharactersDebounced();
}

/** Waits until the first chat has opened, or for MAX_REFRESH_DELAY if the user opens none. */
async function waitForFirstChat() {
    const deadline = performance.now() + MAX_REFRESH_DELAY;
    const canWait = () => enabled && outdated && !missingCardOpened && !chatOpened;
    while (canWait() && (isChatLoading || performance.now() < deadline)) await sleep(100);
}

async function refresh() {
    await waitForFirstChat();
    while (outdated) {
        const changesBefore = changes;
        const response = await post(LIST_URL);
        if (!response.ok) throw new Error(`Character list: ${response.status}`);
        const list = await response.text();
        while (outdated && isBusy() && !missingCardOpened) await sleep(500);
        if (!outdated) return; // SillyTavern has loaded the list itself
        if (changes !== changesBefore) continue; // a card was changed after the server built this list
        outdated = false;
        await applyList(list);
        await saveList(list);
    }
}

/** Replaces the saved list with the current one. Does nothing if that has already happened. */
function refreshOnce() {
    if (!outdated) return Promise.resolve();
    return refreshing ??= refresh()
        .catch(error => {
            warn('Could not refresh the character list', error);
            toastr.warning('Could not refresh the character list. Reload the page to try again.', 'ST-Plus');
        })
        .finally(() => { refreshing = null; });
}

/** Answers a request for the character list. */
async function handleListRequest(args) {
    if (preparedAnswer) {
        const answer = preparedAnswer;
        preparedAnswer = null;
        try {
            const response = await answer;
            if (response.ok) {
                if (!outdated) response.clone().text().then(saveList);
                return response;
            }
        } catch (error) {
            warn('Could not prepare the character list', error);
        }
    }
    const response = await originalFetch(...args);
    if (response.ok) {
        outdated = false;
        chatNamesPending = false;
        response.clone().text().then(saveList);
    }
    return response;
}

/** Answers a request for a single card. */
async function handleCardRequest(args) {
    const response = await originalFetch(...args);
    if (!outdated) return response;
    if (response.status === 404) {
        // The refresh can't wait for this chat to finish loading, because the chat is waiting for the refresh
        missingCardOpened = true;
        await refreshOnce();
    }
    if (!response.ok) return response;
    // SillyTavern takes a missing chat name from the list, where it has been blanked
    const card = await response.json();
    card.chat ||= newChatName(card);
    return jsonResponse(JSON.stringify(card));
}

/** Stands in for window.fetch(). Everything except the requests above goes straight through. */
function fetchWithSavedList(...args) {
    const url = args[0];
    if (!enabled || typeof url !== 'string') return originalFetch(...args);
    if (url === LIST_URL) return handleListRequest(args);
    if (url === CARD_URL) return handleCardRequest(args);
    if (url === GROUPS_URL) forgetChatNames();
    else if (url.startsWith('/api/characters/') && !READ_ONLY_URLS.has(url)) changes++;
    return originalFetch(...args);
}

/** Deletes everything kept for the next visit. */
export function deleteSavedData() {
    forgetExtensionFiles();
    return storage.removeItem(storageKey()).catch(error => warn('Could not delete the saved character list', error));
}

/** @type {import('../registry.js').Feature} */
export const quickStart = {
    id: 'quickStart',
    label: 'Quick start',
    infoTemplate: 'info-quick-start',
    enabledByDefault: true,
    enable() {
        enabled = true;
        if (installed) return;
        installed = true;
        originalFetch = window.fetch.bind(window);
        window.fetch = fetchWithSavedList;
        // If the feature is turned on later, the list is already there and only has to be saved next time
        if (!characters.length) {
            preparedAnswer = prepareAnswer();
            preparedAnswer.catch(() => { }); // handled where the answer is used
            preloadExtensionFiles();
            // Without a chat id, a chat was closed
            eventSource.on(event_types.CHAT_CHANGED, chatId => { if (chatId) chatOpened = true; });
            eventSource.on(event_types.APP_READY, () => {
                if (enabled) rememberExtensionFiles();
                refreshOnce();
            });
        }
    },
    disable() {
        enabled = false;
        // An outdated list must still be refreshed, but nothing is kept for the next visit
        if (installed) refreshOnce().then(deleteSavedData);
        else deleteSavedData();
    },
};
