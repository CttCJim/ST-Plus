import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareLists, findMissingMembers, isLazyList } from '../src/character-list.js';

const card = (avatar, extra) => ({ avatar, name: avatar.replace('.png', ''), shallow: true, ...extra });

test('findMissingMembers finds members by avatar or name, and lists each once', () => {
    const cards = [card('ada.png'), card('bram.png')];
    assert.deepEqual(findMissingMembers([{ members: ['ada.png', 'bram'] }], cards), []);
    assert.deepEqual(findMissingMembers([{ members: ['new.png'] }, { members: ['new.png', 'ada.png'] }], cards), ['new.png']);
    assert.deepEqual(findMissingMembers([{}], cards), []);
});

test('compareLists reports changed, added and removed cards', () => {
    const [ada, bram, cleo] = ['ada.png', 'bram.png', 'cleo.png'].map(avatar => card(avatar));
    const newAda = card('ada.png', { fav: true });
    assert.deepEqual(compareLists([ada, bram], [newAda, bram]), { updates: [newAda, bram], added: [], removed: false });
    assert.deepEqual(compareLists([ada, cleo], [ada, bram, cleo]), { updates: [ada, cleo], added: [bram], removed: false });
    assert.deepEqual(compareLists([ada, bram], [bram]), { updates: [undefined, bram], added: [], removed: true });
});

test('compareLists keeps the order of the shown list', () => {
    const [ada, bram] = [card('ada.png'), card('bram.png')];
    assert.deepEqual(compareLists([ada, bram], [bram, ada]).updates, [ada, bram]);
});

test('isLazyList accepts only lists without full cards', () => {
    assert.ok(isLazyList([card('ada.png')]));
    assert.ok(!isLazyList([card('ada.png'), card('bram.png', { shallow: undefined })]));
    assert.ok(!isLazyList([]));
});
