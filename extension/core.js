// Pure data logic shared by the service worker, the pages and the tests.
// Nothing in here touches chrome.* or the DOM.
(() => {
  const RB = (globalThis.RB ||= {});

  const VERSION = 3;
  const BUCKETS = 12; // storage.sync allows about 100 KB in items of 8 KB
  const TOMB_DAYS = 90;
  const NOTE_MAX = 20_000;
  const NOTE_SYNC_MAX = 2_000; // only the start of a longer note syncs
  const DAY = 86400000;

  const DEFAULT_SETTINGS = {
    showOnHome: true,
    newTab: true,
    tidyNames: false,
    sync: true,
    sort: 'manual',
    expanded: false,
    collapsed: false,
  };
  const SORTS = {
    manual: 'My order',
    added: 'Newest saved',
    players: 'Most players',
    updated: 'Recently updated',
    rating: 'Highest rated',
    name: 'Name, A to Z',
  };

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const digits = (v) => (/^[1-9]\d{0,19}$/.test(String(v ?? '')) ? String(v) : null);
  const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const time = (v, fallback) => (Number.isFinite(v) && v > 0 ? v : fallback);

  function emptyLibrary() {
    return { version: VERSION, rev: 0, merged: false, items: [], tombs: {} };
  }

  function placeIdFromUrl(url) {
    const m = /^https?:\/\/(?:www\.|web\.)?roblox\.com\/(?:[a-z]{2}(?:-[a-z]+)?\/)?games\/(\d+)/i.exec(String(url ?? ''));
    return m ? digits(m[1]) : null;
  }

  // One game is one bookmark, whatever link it was opened from.
  const gameId = (universeId, placeId) => (universeId ? `g${universeId}` : `p${placeId}`);

  // Accepts 2.x bookmarks, 3.x items, import files and synced items.
  // Returns null for anything that cannot be a bookmark or a folder.
  function cleanItem(raw, now = Date.now()) {
    if (!isObject(raw)) return null;
    const legacyUrl = typeof raw.url === 'string' ? raw.url : '';
    const isFolder = raw.type === 'folder' || (!raw.type && !legacyUrl && !raw.placeId && !!raw.createdAt);
    const base = {
      name: text(raw.name, 200),
      parentId: typeof raw.parentId === 'string' && raw.parentId ? raw.parentId.slice(0, 64) : null,
      order: Number.isFinite(raw.order) ? raw.order : 0,
      addedAt: time(raw.addedAt ?? raw.createdAt, now),
      changedAt: time(raw.changedAt, 1),
    };
    if (isFolder) {
      const id = typeof raw.id === 'string' ? raw.id.slice(0, 64) : '';
      if (!id || !base.name) return null;
      const icon = raw.icon || raw.emoji;
      return { id, type: 'folder', ...base, icon: typeof icon === 'string' && icon ? icon.slice(0, 16) : null };
    }
    const placeId = digits(raw.placeId) || placeIdFromUrl(legacyUrl);
    const universeId = digits(raw.universeId);
    if (!placeId) return null;
    return {
      id: gameId(universeId, placeId),
      type: 'game',
      ...base,
      name: base.name || `Game ${placeId}`,
      placeId,
      universeId,
      pinned: raw.pinned === true,
      note: typeof raw.note === 'string' ? raw.note.trim().slice(0, NOTE_MAX) : '',
      noteAt: time(raw.noteAt, 0),
    };
  }

  function joinNotes(a, b) {
    if (!b || a.includes(b)) return a;
    if (!a || b.includes(a)) return b;
    return `${a}\n${b}`.slice(0, NOTE_MAX);
  }

  // Reads an array of items in any known format. Duplicate games are joined:
  // nothing the user wrote is dropped.
  function readItems(list, now = Date.now()) {
    const byId = new Map();
    let skipped = 0;
    let joined = 0;
    (Array.isArray(list) ? list : []).forEach((raw, index) => {
      const item = cleanItem(raw, now);
      if (!item) {
        skipped++;
        return;
      }
      if (!Number.isFinite(raw.order)) item.order = index;
      const seen = byId.get(item.id);
      if (!seen) {
        byId.set(item.id, item);
        return;
      }
      joined++;
      if (item.type !== 'game' || seen.type !== 'game') return;
      seen.pinned ||= item.pinned;
      seen.parentId ||= item.parentId;
      seen.note = joinNotes(seen.note, item.note);
    });
    return { items: [...byId.values()], skipped, joined };
  }

  function readImport(data) {
    if (Array.isArray(data)) return readItems(data);
    if (isObject(data) && Array.isArray(data.items)) return readItems(data.items);
    return null;
  }

  function cleanLibrary(raw) {
    if (!isObject(raw) || !Array.isArray(raw.items)) return null;
    const tombs = {};
    for (const [id, at] of Object.entries(isObject(raw.tombs) ? raw.tombs : {})) {
      if (Number.isFinite(at)) tombs[id] = at;
    }
    return { version: VERSION, rev: Number.isFinite(raw.rev) ? raw.rev : 0, merged: raw.merged === true, items: readItems(raw.items).items, tombs };
  }

  // ---- Tree helpers ----

  const byIdMap = (items) => new Map(items.map((i) => [i.id, i]));

  // A parent that is missing or that loops back counts as the top level,
  // so a half-arrived sync can never hide a bookmark.
  function parentOf(item, map) {
    const seen = new Set([item.id]);
    let p = item.parentId;
    while (p) {
      const folder = map.get(p);
      if (!folder || folder.type !== 'folder' || seen.has(p)) return null;
      seen.add(p);
      p = folder.parentId;
    }
    return item.parentId || null;
  }

  function pathTo(folderId, map) {
    const path = [];
    const seen = new Set();
    let id = folderId;
    while (id && !seen.has(id)) {
      const folder = map.get(id);
      if (!folder || folder.type !== 'folder') break;
      seen.add(id);
      path.unshift(folder);
      id = folder.parentId;
    }
    return path;
  }

  function isInside(folderId, possibleAncestor, map) {
    return pathTo(folderId, map).some((f) => f.id === possibleAncestor);
  }

  function gamesIn(folderId, items, map = byIdMap(items)) {
    return items.filter((i) => i.type === 'game' && isInside(parentOf(i, map), folderId, map));
  }

  // ---- Sorting and searching ----

  const rating = (l) => (l && l.up + l.down > 0 ? l.up / (l.up + l.down) : -1);

  function sortItems(items, sort, live = {}) {
    const l = (i) => live[i.universeId];
    const manual = (a, b) => a.order - b.order || a.addedAt - b.addedAt || (a.id < b.id ? -1 : 1);
    const by = {
      manual,
      added: (a, b) => b.addedAt - a.addedAt,
      players: (a, b) => (l(b)?.players ?? -1) - (l(a)?.players ?? -1),
      updated: (a, b) => (l(b)?.updated ?? 0) - (l(a)?.updated ?? 0),
      rating: (a, b) => rating(l(b)) - rating(l(a)),
      name: (a, b) => tidyName(l(a)?.name || a.name).localeCompare(tidyName(l(b)?.name || b.name), undefined, { sensitivity: 'base', numeric: true }),
    }[sort] || manual;
    return [...items].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      if (a.type === 'folder') return sort === 'name' ? by(a, b) || manual(a, b) : manual(a, b);
      return (b.pinned === true) - (a.pinned === true) || by(a, b) || manual(a, b);
    });
  }

  const fold = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function searchItems(items, query, live = {}) {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return items;
    const map = byIdMap(items);
    return items.filter((i) => {
      const l = live[i.universeId];
      const folders = pathTo(parentOf(i, map), map).map((f) => f.name).join(' ');
      const hay = fold([i.name, l?.name, l?.creator, i.note, folders].filter(Boolean).join(' '));
      return words.every((w) => hay.includes(w));
    });
  }

  // "[UPDATE 🎃] Blox Fruits" -> "Blox Fruits". Keeps the full name if nothing else is left.
  function tidyName(name) {
    const t = String(name ?? '')
      .replace(/\[[^\]]*\]|【[^】]*】|\([^)]*\)/g, ' ')
      .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-–—|:!~•]+|[\s\-–—|:~•]+$/g, '');
    return t || String(name ?? '');
  }

  // ---- Changes. Each one returns nothing and edits the library it is given. ----

  function touch(item, now) {
    // Always later than the last change, even if a clock was set back.
    item.changedAt = Math.max(now, (item.changedAt || 0) + 1);
  }

  function setNote(item, note, now) {
    item.note = note;
    item.noteAt = Math.max(now, (item.noteAt || 0) + 1);
    touch(item, now);
  }

  function bury(lib, ids, now) {
    const gone = new Set(ids);
    for (const i of lib.items) if (gone.has(i.id)) lib.tombs[i.id] = Math.max(now, i.changedAt + 1);
    lib.items = lib.items.filter((i) => !gone.has(i.id));
  }

  function insert(lib, item, now) {
    item.changedAt = Math.max(now, (lib.tombs[item.id] || 0) + 1);
    if (item.type === 'game') item.noteAt = Math.max(item.changedAt, (item.noteAt || 0) + 1);
    delete lib.tombs[item.id];
    lib.items.push(item);
  }

  const siblings = (lib, parentId, type) => {
    const map = byIdMap(lib.items);
    return sortItems(lib.items.filter((i) => i.type === type && parentOf(i, map) === (parentId || null)), 'manual');
  };

  function firstOrder(lib, parentId, type) {
    const s = siblings(lib, parentId, type);
    return s.length ? Math.min(...s.map((i) => i.order)) - 1 : 0;
  }

  // Puts items into a folder, before another item or at the front.
  function place(lib, ids, parentId, beforeId, now) {
    const map = byIdMap(lib.items);
    const target = parentId && map.get(parentId)?.type === 'folder' ? parentId : null;
    const moving = ids.map((id) => map.get(id)).filter((i) => i && !(i.type === 'folder' && isInside(target, i.id, map)));
    for (const type of ['folder', 'game']) {
      const group = moving.filter((i) => i.type === type);
      if (!group.length) continue;
      const set = new Set(group);
      const rest = siblings(lib, target, type).filter((i) => !set.has(i));
      let at = beforeId === 'end' ? rest.length : rest.findIndex((i) => i.id === beforeId);
      if (at < 0) at = 0;
      const lo = rest[at - 1]?.order;
      const hi = rest[at]?.order;
      const gap = lo !== undefined && hi !== undefined ? (hi - lo) / (group.length + 1) : 1;
      if (gap < 1e-6) {
        [...rest.slice(0, at), ...group, ...rest.slice(at)].forEach((i, n) => {
          if (i.order !== n || set.has(i)) {
            i.order = n;
            touch(i, now);
          }
        });
      } else {
        const start = lo !== undefined ? lo + gap : hi !== undefined ? hi - group.length : 0;
        group.forEach((i, n) => {
          i.order = start + n * gap;
          touch(i, now);
        });
      }
      group.forEach((i) => (i.parentId = target));
    }
    return moving.length;
  }

  function removeFolder(lib, id, withGames, now) {
    const map = byIdMap(lib.items);
    const folder = map.get(id);
    if (!folder || folder.type !== 'folder') return;
    if (withGames) {
      bury(lib, lib.items.filter((i) => i.id === id || isInside(parentOf(i, map), id, map)).map((i) => i.id), now);
      return;
    }
    const up = parentOf(folder, map);
    for (const i of lib.items) {
      if (i.parentId === id) {
        i.parentId = up;
        touch(i, now);
      }
    }
    bury(lib, [id], now);
  }

  // Makes the library hold exactly `items`, in a way other computers accept as newer.
  function replaceAll(lib, items, now) {
    const current = byIdMap(lib.items);
    const plain = (i) => JSON.stringify({ ...i, changedAt: 0, noteAt: 0 });
    const same = (a, b) => b && plain(a) === plain(b);
    const keep = new Set(items.map((i) => i.id));
    bury(lib, lib.items.filter((i) => !keep.has(i.id)).map((i) => i.id), now);
    lib.items = [];
    for (const item of items) {
      const old = current.get(item.id);
      if (same(item, old)) lib.items.push(old);
      else insert(lib, { ...item, noteAt: old?.noteAt || item.noteAt }, Math.max(now, (old?.changedAt || 0) + 1));
    }
  }

  // ---- Sync. Every item carries its own change time and the newest one wins.
  // A note has its own time, so moving a game on one computer can't undo a note written on another.

  function mergeItem(a, b) {
    if (a.type !== b.type) return a.changedAt >= b.changedAt ? a : b;
    const [win, lose] = a.changedAt > b.changedAt || (a.changedAt === b.changedAt && JSON.stringify(a) > JSON.stringify(b)) ? [a, b] : [b, a];
    const out = { ...win };
    if (a.changedAt === b.changedAt) {
      // Neither is newer, as right after an update from 2.x: keep what either one has.
      out.parentId = win.parentId || lose.parentId;
      if (out.type === 'game') out.pinned = win.pinned || lose.pinned;
    }
    if (out.type === 'game') {
      if (a.noteAt !== b.noteAt) ({ note: out.note, noteAt: out.noteAt } = a.noteAt > b.noteAt ? a : b);
      else out.note = joinNotes(win.note, lose.note);
    }
    return out;
  }

  // The first time a computer meets the synced list, both lists are kept in full.
  function joinItem(mine, theirs) {
    const out = mergeItem(mine, theirs);
    if (out.type !== 'game' || mine.type !== 'game') return out;
    const [win, lose] = mine.changedAt > theirs.changedAt ? [mine, theirs] : [theirs, mine];
    const full = { ...out, pinned: mine.pinned || theirs.pinned, parentId: win.parentId || lose.parentId, note: joinNotes(theirs.note, mine.note) };
    if (full.note !== theirs.note) full.noteAt = Math.max(mine.noteAt, theirs.noteAt) + 1;
    if (JSON.stringify(full) !== JSON.stringify(theirs)) full.changedAt = Math.max(mine.changedAt, theirs.changedAt) + 1;
    return full;
  }

  // Returns what happened: whether anything changed, and whether something the user had was replaced.
  function merge(lib, remote, now = Date.now()) {
    const before = JSON.stringify([lib.items, lib.tombs]);
    const mine = byIdMap(lib.items);
    const map = new Map(mine);
    const met = remote.items.length > 0 || Object.keys(remote.tombs).length > 0;
    const first = !lib.merged && met;
    for (const [id, at] of Object.entries(remote.tombs)) {
      if (now - at < TOMB_DAYS * DAY) lib.tombs[id] = Math.max(at, lib.tombs[id] || 0);
    }
    for (const item of remote.items) {
      const own = mine.get(item.id);
      map.set(item.id, !own ? item : first ? joinItem(own, item) : mergeItem(own, item));
    }
    for (const [id, at] of Object.entries(lib.tombs)) {
      const item = map.get(id);
      if (item && first && mine.has(id) && item.changedAt <= at) map.set(id, { ...item, changedAt: at + 1 });
      if (item && map.get(id).changedAt > at) delete lib.tombs[id];
      else map.delete(id);
      if (now - at >= TOMB_DAYS * DAY) delete lib.tombs[id];
    }
    lib.items = [...map.values()];
    if (met) lib.merged = true;
    const lost = [...mine.values()].some((i) => {
      const now = map.get(i.id);
      return !now || (i.note && !now.note.includes(i.note)) || (i.parentId && i.parentId !== now.parentId);
    });
    return { changed: first || before !== JSON.stringify([lib.items, lib.tombs]), lost: lost || (first && mine.size > 0) };
  }

  const bucketOf = (id) => {
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h % BUCKETS;
  };
  const bucketKey = (n) => `rb3_${n}`;

  // Each bucket stands on its own, so it is safe if they arrive at different times.
  function pack(lib) {
    const out = {};
    for (let n = 0; n < BUCKETS; n++) out[bucketKey(n)] = { i: [], t: {} };
    for (const i of [...lib.items].sort((a, b) => (a.id < b.id ? -1 : 1))) {
      const row = i.type === 'folder'
        ? { f: i.id, n: i.name, e: i.icon || undefined }
        : { g: i.universeId || undefined, p: i.placeId, n: i.name, s: i.pinned ? 1 : undefined, m: i.note.slice(0, NOTE_SYNC_MAX).trimEnd() || undefined, w: i.noteAt || undefined };
      out[bucketKey(bucketOf(i.id))].i.push({ ...row, d: i.parentId || undefined, o: i.order, a: i.addedAt, c: i.changedAt });
    }
    for (const id of Object.keys(lib.tombs).sort()) out[bucketKey(bucketOf(id))].t[id] = lib.tombs[id];
    return out;
  }

  function unpack(data) {
    const items = [];
    const tombs = {};
    for (let n = 0; n < BUCKETS; n++) {
      const b = data?.[bucketKey(n)];
      if (!isObject(b)) continue;
      for (const r of Array.isArray(b.i) ? b.i : []) {
        if (!isObject(r)) continue;
        const common = { name: r.n, parentId: r.d, order: r.o, addedAt: r.a, changedAt: r.c };
        const item = cleanItem(r.f
          ? { ...common, type: 'folder', id: r.f, icon: r.e }
          : { ...common, type: 'game', universeId: r.g, placeId: r.p, pinned: r.s === 1, note: r.m, noteAt: r.w });
        if (item) items.push(item);
      }
      for (const [id, at] of Object.entries(isObject(b.t) ? b.t : {})) if (Number.isFinite(at)) tombs[id] = at;
    }
    return { items, tombs };
  }

  // ---- Words and numbers ----

  // Written the way Roblox writes them: 757.2K.
  function shortNumber(n) {
    if (!Number.isFinite(n)) return '';
    for (const [size, unit] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
      if (n >= size * 0.99995 && n >= 1000) return `${Number((n / size).toFixed(1))}${unit}`;
    }
    return String(n);
  }

  function ago(at, now = Date.now()) {
    const s = Math.max(0, now - at) / 1000;
    if (s < 60) return 'just now';
    for (const [size, unit] of [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']]) {
      const n = Math.floor(s / size);
      if (n >= 1) return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
    }
    return 'just now';
  }

  const count = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
  const gameUrl = (item) => `https://www.roblox.com/games/${item.placeId}`;
  const playUrl = (item) => `roblox://experiences/start?placeId=${item.placeId}`;

  Object.assign(RB, {
    DEFAULT_SETTINGS, SORTS, DAY,
    emptyLibrary, cleanLibrary, cleanItem, readItems, readImport, placeIdFromUrl, gameId, digits,
    byIdMap, parentOf, pathTo, isInside, gamesIn, sortItems, searchItems, tidyName, rating,
    touch, setNote, joinNotes, NOTE_MAX, NOTE_SYNC_MAX, bury, insert, firstOrder, place, removeFolder, replaceAll,
    merge, pack, unpack, shortNumber, ago, count, gameUrl, playUrl,
  });
})();
