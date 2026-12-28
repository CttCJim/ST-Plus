/**
 * Comparing character lists, for the quick start feature.
 *
 * This file has no SillyTavern imports, so it can be tested with plain Node.js.
 */

/**
 * Finds group members that aren't in a character list. Old groups list members by name, new ones by
 * avatar file.
 * @param {{members?: string[]}[]} groups
 * @param {{avatar: string, name: string}[]} characters
 * @returns {string[]}
 */
export function findMissingMembers(groups, characters) {
    const known = new Set(characters.flatMap(character => [character.avatar, character.name]));
    const members = new Set(groups.flatMap(group => group.members ?? []));
    return [...members].filter(member => !known.has(member));
}

/**
 * Works out how to get from one character list to another.
 * @template {{avatar: string}} T
 * @param {T[]} shown The list in use
 * @param {T[]} current The list it should become
 * @returns {{updates: (T|undefined)[], added: T[], removed: boolean}} The current version of each shown
 *   card in the same order, the cards that aren't shown yet, and whether any shown card is gone
 */
export function compareLists(shown, current) {
    const currentByAvatar = new Map(current.map(character => [character.avatar, character]));
    const updates = shown.map(character => currentByAvatar.get(character.avatar));
    const shownAvatars = new Set(shown.map(character => character.avatar));
    return {
        updates,
        added: current.filter(character => !shownAvatars.has(character.avatar)),
        removed: updates.includes(undefined),
    };
}

/**
 * Whether every entry is a short one, as sent with `performance.lazyLoadCharacters` on. Full cards are
 * never saved: they take much more space, and an outdated one could be edited.
 * @param {{shallow?: boolean}[]} characters
 */
export function isLazyList(characters) {
    return characters.length > 0 && characters.every(character => character.shallow === true);
}
