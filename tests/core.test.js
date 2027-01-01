// Run: node --test tests/core.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
require('../extension/core.js');
const RB = globalThis.RB;

const game = (n, extra = {}) => RB.cleanItem({ type: 'game', name: `Game ${n}`, universeId: n, placeId: 1000 + n, addedAt: n, changedAt: 10, ...extra });
const folder = (id, extra = {}) => RB.cleanItem({ type: 'folder', id, name: id, addedAt: 1, changedAt: 10, ...extra });
const lib = (...items) => ({ ...RB.emptyLibrary(), items });
const ids = (l) => l.map((i) => i.id);
const copy = (l) => structuredClone(l);

test('2.x bookmarks come over, and one game opened from different links is one bookmark', () => {
  const old = [
    { name: 'Blox Fruits', url: 'https://www.roblox.com/games/2753915549/Blox-Fruits?gameSetTypeId=1', placeId: '2753915549', universeId: '994732206', note: 'level 700' },
    { id: 'f1', type: 'folder', name: 'Anime', icon: '🔥', parentId: null, createdAt: 5 },
    { id: 'x', type: 'game', name: 'Blox Fruits', url: 'https://www.roblox.com/games/2753915549/Blox-Fruits', placeId: '2753915549', universeId: '994732206', pinned: true, parentId: 'f1', note: 'code: ABC' },
    { name: 'Old', url: 'https://www.roblox.com/de/games/55/Old' },
    null, 'junk', [],
  ];
  const r = RB.readItems(old);
  assert.deepEqual(ids(r.items), ['g994732206', 'f1', 'p55']);
  assert.equal(r.items[0].note, 'level 700\ncode: ABC');
  assert.equal(r.items[0].pinned, true);
  assert.equal(r.items[0].parentId, 'f1');
  assert.equal(r.skipped, 3);
  assert.equal(r.joined, 1);
});

test('bad input is refused or cut down', () => {
  assert.equal(RB.cleanItem({ type: 'game', name: 'x', placeId: 'javascript:alert(1)' }), null);
  assert.equal(RB.cleanItem({ name: 'x', url: 'https://evil.com/games/1' }), null);
  assert.equal(RB.readImport('nope'), null);
  assert.equal(game(1, { name: 'a'.repeat(999) }).name.length, 200);
});

test('a broken or looping folder never hides a game', () => {
  const items = [folder('a', { parentId: 'b' }), folder('b', { parentId: 'a' }), game(1, { parentId: 'a' }), game(2, { parentId: 'missing' })];
  const map = RB.byIdMap(items);
  assert.equal(RB.parentOf(items[2], map), null);
  assert.equal(RB.parentOf(items[3], map), null);
});

test('reordering and moving', () => {
  const l = lib(game(1, { order: 0 }), game(2, { order: 1 }), game(3, { order: 2 }), folder('f'));
  const order = () => ids(RB.sortItems(l.items.filter((i) => i.type === 'game' && !i.parentId), 'manual'));
  RB.place(l, ['g3'], null, 'g1', 100);
  assert.deepEqual(order(), ['g3', 'g1', 'g2']);
  RB.place(l, ['g3'], null, 'g2', 101);
  assert.deepEqual(order(), ['g1', 'g3', 'g2']);
  RB.place(l, ['g1'], null, 'end', 102);
  assert.deepEqual(order(), ['g3', 'g2', 'g1']);
  for (let n = 0; n < 60; n++) RB.place(l, [order()[2]], null, order()[1], 200 + n);
  assert.equal(new Set(l.items.map((i) => i.order)).size >= 3, true);
  RB.place(l, ['g1', 'g2'], 'f', null, 300);
  assert.deepEqual(order(), ['g3']);
  assert.equal(RB.gamesIn('f', l.items).length, 2);
});

test('a folder cannot go inside itself', () => {
  const l = lib(folder('a'), folder('b', { parentId: 'a' }));
  assert.equal(RB.place(l, ['a'], 'b', null, 5), 0);
});

test('deleting a folder keeps its games unless asked', () => {
  const l = lib(folder('a'), folder('b', { parentId: 'a' }), game(1, { parentId: 'a' }), game(2, { parentId: 'b' }));
  const keep = copy(l);
  RB.removeFolder(keep, 'a', false, 50);
  assert.deepEqual(ids(keep.items), ['b', 'g1', 'g2']);
  assert.equal(keep.items[1].parentId, null);
  RB.removeFolder(l, 'a', true, 50);
  assert.deepEqual(l.items, []);
});

test('sync: two computers end up the same, newest change wins, deletes stay deleted', () => {
  const a = { ...lib(game(1), game(2), game(3, { note: 'old' })), merged: true };
  const b = copy(a);
  const now = Date.now();
  RB.bury(a, ['g1'], now);
  const n = b.items.find((i) => i.id === 'g3');
  RB.setNote(n, 'new', now);
  RB.insert(b, game(4), now);
  const ra = RB.unpack(JSON.parse(JSON.stringify(RB.pack(a))));
  const rb = RB.unpack(JSON.parse(JSON.stringify(RB.pack(b))));
  RB.merge(a, rb, now);
  RB.merge(b, ra, now);
  assert.deepEqual(RB.pack(a), RB.pack(b));
  assert.deepEqual(ids(a.items).sort(), ['g2', 'g3', 'g4']);
  assert.equal(a.items.find((i) => i.id === 'g3').note, 'new');
  assert.equal(RB.merge(a, RB.unpack(RB.pack(b)), now).changed, false, 'nothing left to change');
});

test('sync: a new, empty computer never wipes the list', () => {
  const a = lib(game(1), game(2));
  const fresh = RB.emptyLibrary();
  RB.merge(a, RB.unpack(RB.pack(fresh)));
  assert.equal(a.items.length, 2);
  RB.merge(fresh, RB.unpack(RB.pack(a)));
  assert.equal(fresh.items.length, 2);
  RB.merge(fresh, RB.unpack({}));
  assert.equal(fresh.items.length, 2);
});

test('sync: undo after a delete beats the delete everywhere', () => {
  const a = { ...lib(game(1), game(2)), merged: true };
  const before = copy(a.items);
  const now = Date.now();
  RB.bury(a, ['g1'], now);
  const b = copy(a);
  RB.replaceAll(a, before, now);
  assert.equal(a.items.length, 2);
  RB.merge(b, RB.unpack(RB.pack(a)), now);
  assert.deepEqual(ids(b.items).sort(), ['g1', 'g2']);
});

test('sync fits what the browser allows for a big list', () => {
  const l = lib(...Array.from({ length: 400 }, (_, n) => game(5_000_000_000 + n, { placeId: 90_000_000_000_000 + n, name: '[UPDATE] Some Long Game Name Simulator', order: n, addedAt: Date.now(), changedAt: Date.now() })));
  const sizes = Object.entries(RB.pack(l)).map(([k, v]) => k.length + new TextEncoder().encode(JSON.stringify(v)).length);
  assert.ok(Math.max(...sizes) < 8192, `largest ${Math.max(...sizes)}`);
});

test('search looks everywhere', () => {
  const items = [folder('Anime'), game(1, { parentId: 'Anime', name: 'Pokémon' }), game(2, { note: 'code XYZ' })];
  assert.deepEqual(ids(RB.searchItems(items, 'pokemon')), ['g1']);
  assert.deepEqual(ids(RB.searchItems(items, 'anime poke')), ['g1']);
  assert.deepEqual(ids(RB.searchItems(items, 'xyz')), ['g2']);
  assert.deepEqual(ids(RB.searchItems(items, 'robot', { 2: { creator: 'Gamer Robot' } })), ['g2']);
});

test('words and numbers', () => {
  assert.equal(RB.tidyName('[FREE 🎁] Blox Fruits'), 'Blox Fruits');
  assert.equal(RB.tidyName('[🎃]'), '[🎃]');
  assert.equal(RB.shortNumber(757234), '757.2K');
  assert.equal(RB.shortNumber(1250), '1.3K');
  assert.equal(RB.shortNumber(999), '999');
  assert.equal(RB.shortNumber(1000), '1K');
  assert.equal(RB.shortNumber(999_990), '1M');
  assert.equal(RB.shortNumber(1234567), '1.2M');
  assert.equal(RB.ago(Date.now() - 3 * RB.DAY), '3 days ago');
});

const meet = (a, b, now = Date.now()) => {
  for (let n = 0; n < 3; n++) {
    RB.merge(b, RB.unpack(JSON.parse(JSON.stringify(RB.pack(a)))), now);
    RB.merge(a, RB.unpack(JSON.parse(JSON.stringify(RB.pack(b)))), now);
  }
  assert.equal(JSON.stringify(RB.pack(a)), JSON.stringify(RB.pack(b)), 'both computers agree');
  assert.equal(RB.merge(a, RB.unpack(RB.pack(b)), now).changed, false, 'and then stay quiet');
};
const find = (l, id) => l.items.find((i) => i.id === id);

test('updating two computers from 2.x keeps everything from both', () => {
  const now = Date.now();
  const fresh = (...list) => ({ ...RB.emptyLibrary(), items: RB.readItems(list).items });
  const url = (n) => ({ name: `Game ${n}`, url: `https://www.roblox.com/games/${1000 + n}/x`, placeId: String(1000 + n), universeId: String(n) });
  const a = fresh(url(1), url(2), url(3));
  const b = fresh({ id: 'f', type: 'folder', name: 'F', createdAt: 1 }, { ...url(1), note: 'mine', parentId: 'f' }, { ...url(2), note: 'keep' }, { ...url(3), pinned: true });
  RB.merge(a, RB.unpack({}), now);
  find(a, 'g1').pinned = true;
  RB.touch(find(a, 'g1'), now);
  RB.bury(a, ['g2'], now);
  RB.merge(a, RB.unpack(RB.pack(a)), now);
  const first = RB.merge(copy(b), RB.unpack(RB.pack(a)), now);
  assert.equal(first.lost, true, 'a backup is asked for');
  meet(a, b, now);
  assert.deepEqual([find(a, 'g1').note, find(a, 'g1').pinned, find(a, 'g1').parentId], ['mine', true, 'f']);
  assert.equal(find(a, 'g2').note, 'keep');
  assert.equal(find(a, 'g3').pinned, true);
});

test('sync: moving a game on one computer keeps a note written on another', () => {
  const now = Date.now();
  const a = { ...lib(game(1), folder('f')), merged: true };
  const b = copy(a);
  RB.setNote(find(a, 'g1'), 'typed offline', now);
  RB.place(b, ['g1'], 'f', null, now + 5000);
  meet(a, b, now);
  assert.deepEqual([find(b, 'g1').note, find(b, 'g1').parentId], ['typed offline', 'f']);
});

test('sync: a clock that is a year ahead does not undo work on other computers', () => {
  const now = Date.now();
  const ahead = now + 365 * RB.DAY;
  const a = { ...lib(game(1), game(2)), merged: true };
  const b = copy(a);
  RB.bury(a, ['g1'], ahead);
  find(a, 'g2').pinned = true;
  RB.touch(find(a, 'g2'), ahead);
  meet(a, b, now);
  RB.insert(b, game(1), now);
  RB.setNote(find(b, 'g2'), 'hi', now);
  meet(a, b, now);
  assert.ok(find(a, 'g1'));
  assert.equal(find(a, 'g2').note, 'hi');
});

test('sync: cleared notes stay cleared, and long notes stay whole on their own computer', () => {
  const now = Date.now();
  const a = { ...lib(game(1, { note: 'old' }), game(2)), merged: true };
  const b = copy(a);
  RB.setNote(find(a, 'g1'), '', now);
  RB.setNote(find(a, 'g2'), 'x'.repeat(5000), now);
  meet(a, b, now);
  assert.equal(find(b, 'g1').note, '');
  assert.equal(find(a, 'g2').note.length, 5000);
  assert.equal(find(b, 'g2').note.length, 2000);
});
