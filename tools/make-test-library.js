/**
 * Creates a SillyTavern data folder with made-up characters and tags, for benchmarks and testing.
 *
 *     node tools/make-test-library.js --sillytavern <path> --out <new folder>
 *                                     [--cards 6000] [--tags 4700] [--links 78000]
 *
 * "links" is the total number of tags on all cards. The same options always give the same library.
 * Refuses to write to a folder that already exists, so it can't damage real data.
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import zlib from 'node:zlib';

const { values: options } = parseArgs({
    options: {
        sillytavern: { type: 'string' },
        out: { type: 'string' },
        cards: { type: 'string', default: '6000' },
        tags: { type: 'string', default: '4700' },
        links: { type: 'string', default: '78000' },
    },
});
const [cardCount, tagCount, linkCount] = [options.cards, options.tags, options.links].map(Number);
if (!options.sillytavern || !options.out || ![cardCount, tagCount, linkCount].every(n => Number.isInteger(n) && n > 0)) {
    console.error('Usage: node tools/make-test-library.js --sillytavern <path> --out <new folder> [--cards N] [--tags N] [--links N]');
    process.exit(1);
}
if (fs.existsSync(options.out)) {
    console.error(`${options.out} already exists. Choose a new folder.`);
    process.exit(1);
}
if (linkCount < tagCount || linkCount > cardCount * Math.min(tagCount, 100)) {
    console.error('--links must be at least --tags, and at most 100 per card.');
    process.exit(1);
}

// Random numbers with a fixed seed (mulberry32)
let seed = 1;
function random() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}
const pick = list => list[Math.floor(random() * list.length)];

const FIRST = 'Ada Bram Cleo Dorian Edda Finn Greta Hugo Iris Jonas Kira Leif Mira Nils Odette Piet Quinn Rosa Sven Thea Ulf Vera Willem Xenia Yara Zeno'.split(' ');
const LAST = 'Ash Birch Clay Dale Elm Frost Glen Hart Ivy Jay Kestrel Lark Moor North Oak Pike Quill Reed Stone Thorn Underhill Vale West Yew'.split(' ');
const COMMON_TAGS = 'Female Male Fantasy Human Adventure Elf Robot Sci-Fi Mystery Comedy Wizard Knight Pirate Modern Historical Detective Orc Dwarf Dragon Space'.split(' ');
const ADJECTIVES = 'Ancient Brave Calm Dark Eager Fallen Gentle Hidden Icy Jolly Kind Lost Merry Noble Odd Proud Quiet Royal Silent Tall Urban Vivid Wild Young Zesty'.split(' ');
const NOUNS = 'Archer Baker Captain Dancer Explorer Farmer Guard Healer Inventor Judge King Librarian Merchant Nomad Oracle Painter Queen Ranger Sailor Teacher Usher Villager Weaver Yeoman'.split(' ');
const WORDS = 'the a road leads over hills to small town where lamps burn late and people trade stories about storms ships gardens music bread letters maps clocks rain summer winter'.split(' ');
const prose = length => Array.from({ length }, () => pick(WORDS)).join(' ');

// Same form as SillyTavern's own tag ids. Their length affects how fast they are compared.
const hex = length => Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join('');
const uuid = () => `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;

const tags = Array.from({ length: tagCount }, (_, i) => {
    let name = COMMON_TAGS[i];
    if (!name) {
        const n = i - COMMON_TAGS.length;
        const combo = Math.floor(n / (ADJECTIVES.length * NOUNS.length));
        name = `${ADJECTIVES[n % ADJECTIVES.length]} ${NOUNS[Math.floor(n / ADJECTIVES.length) % NOUNS.length]}${combo ? ` ${combo + 1}` : ''}`;
    }
    return { id: uuid(), name, folder_type: 'NONE', sort_order: i, is_hidden_on_character_card: false, color: '', color2: '', create_date: 1700000000000 + i };
});

// Every tag is used at least once. The rest are spread as in real collections: a few tags are on many
// cards, most are on very few.
const cardTags = Array.from({ length: cardCount }, () => new Set());
let links = 0;
const link = (card, tag) => {
    if (cardTags[card].size >= 100 || cardTags[card].has(tag)) return;
    cardTags[card].add(tag);
    links++;
};
for (let tag = 0; tag < tagCount; tag++) {
    const before = links;
    while (links === before) link(Math.floor(random() * cardCount), tag);
}
while (links < linkCount) link(Math.floor(random() * cardCount), Math.floor(tagCount * random() ** 4));

// The smallest valid image: one grey pixel. The card's data goes into a text chunk.
function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const result = Buffer.alloc(body.length + 8);
    result.writeUInt32BE(data.length, 0);
    body.copy(result, 4);
    result.writeUInt32BE(zlib.crc32(body), body.length + 4);
    return result;
}
const header = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0]);
const pixel = zlib.deflateSync(Buffer.from([0, 128]));
const makePng = card => Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', header),
    chunk('tEXt', Buffer.from(`chara\0${Buffer.from(JSON.stringify(card)).toString('base64')}`, 'latin1')),
    chunk('IDAT', pixel),
    chunk('IEND', Buffer.alloc(0)),
]);

const userFolder = path.join(options.out, 'default-user');
const cardFolder = path.join(userFolder, 'characters');
fs.mkdirSync(cardFolder, { recursive: true });

const tagMap = {};
for (let i = 0; i < cardCount; i++) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    const file = `test-${String(i).padStart(6, '0')}.png`;
    const fields = { name, description: prose(250), personality: prose(30), scenario: prose(40), first_mes: prose(120), mes_example: prose(60) };
    const card = {
        ...fields,
        spec: 'chara_card_v2',
        spec_version: '2.0',
        data: {
            ...fields, creator_notes: prose(40), system_prompt: '', post_history_instructions: '', alternate_greetings: [],
            tags: [...cardTags[i]].map(tag => tags[tag].name), creator: pick(LAST), character_version: '1', extensions: {},
        },
    };
    fs.writeFileSync(path.join(cardFolder, file), makePng(card));
    tagMap[file] = [...cardTags[i]].map(tag => tags[tag].id);
}

const settings = JSON.parse(fs.readFileSync(path.join(options.sillytavern, 'default', 'content', 'settings.json'), 'utf8'));
fs.writeFileSync(path.join(userFolder, 'settings.json'), JSON.stringify({ ...settings, tags, tag_map: tagMap }, null, 4));

console.log(`Created ${cardCount} cards, ${tagCount} tags and ${links} links in ${path.resolve(options.out)}`);
