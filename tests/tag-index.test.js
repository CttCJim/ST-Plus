import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addTagIndex, INDEX_KEY, removeTagIndex } from '../src/tag-index.js';

const makeMap = () => ({ 'a.png': ['1', '2'], 'b.png': ['2', '3'], '1700000000000': ['4'], 'broken.png': undefined });

// The index is only handed out to a function with this name, as in SillyTavern's tags.js
function printTagFilters(map) {
    return Object.values(map).flat();
}

test('the index comes first and lists each tag once', () => {
    const map = makeMap();
    addTagIndex(map);
    assert.equal(Object.keys(map)[0], INDEX_KEY);
    assert.deepEqual([...printTagFilters(map).slice(0, 4)].sort(), ['1', '2', '3', '4']);
});

test('the same tags are found with and without the index', () => {
    const map = makeMap();
    const before = new Set(printTagFilters(map));
    addTagIndex(map);
    assert.deepEqual(new Set(printTagFilters(map)), before);
});

test('other code gets an empty list', () => {
    const map = makeMap();
    const before = Object.values(map).flat();
    addTagIndex(map);
    assert.deepEqual(Object.values(map).flat(), before);
    assert.deepEqual([...map[INDEX_KEY]], []);
});

test('the index is never saved', () => {
    const map = makeMap();
    const before = JSON.stringify(map);
    addTagIndex(map);
    assert.equal(JSON.stringify(map), before);
    assert.equal((function printTagFilters() { return JSON.stringify(map); })(), before);
});

test('changes to tags are picked up', async () => {
    const map = makeMap();
    addTagIndex(map);
    printTagFilters(map);
    await null;
    map['a.png'].push('9');
    assert.ok(printTagFilters(map).slice(0, 5).includes('9'));
});

test('writes are ignored, adding twice is safe, and removal is complete', () => {
    const map = makeMap();
    addTagIndex(map);
    addTagIndex(map);
    map[INDEX_KEY] = ['x'];
    assert.deepEqual([...map[INDEX_KEY]], []);
    removeTagIndex(map);
    assert.deepEqual(map, makeMap());
});
