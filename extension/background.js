// The only place that writes bookmarks. Pages send it a change, it saves the
// change, and only then answers "ok". Changes run one at a time, so two open
// tabs can never overwrite each other.
importScripts('core.js');

const { DEFAULT_SETTINGS, DAY } = RB;
const LIVE_TTL = 90_000;
const VOTES_TTL = 30 * 60_000;
const ICON_TTL = DAY;
const MAX_BACKUPS = 10;

let queue = Promise.resolve();
const inOrder = (job) => {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
};

const read = (keys) => chrome.storage.local.get(keys);
const write = (data) => chrome.storage.local.set(data);

// ---- Library ----

async function loadLibrary() {
  const data = await read(['library', 'bookmarkedGames', 'backups']);
  const lib = RB.cleanLibrary(data.library);
  if (lib) return lib;

  // A damaged library is never replaced with nothing if a backup can be read.
  if (data.library) {
    for (const b of data.backups || []) {
      const items = RB.readItems(b.items).items;
      if (items.length) {
        const restored = { ...RB.emptyLibrary(), items };
        await write({ library: restored });
        return restored;
      }
    }
  }

  // First run of 3.0: bring over everything saved by 2.x. The old data is left in place.
  const fresh = RB.emptyLibrary();
  fresh.items = RB.readItems(data.bookmarkedGames).items;
  await write({ library: fresh });
  return fresh;
}

const DAILY = 'Daily backup';
const FROM_SYNC = 'Before changes from another computer';

async function backup(lib, reason) {
  if (!lib.items.length) return;
  const { backups = [] } = await read('backups');
  const copy = { at: Date.now(), reason, items: lib.items };
  if (backups[0] && JSON.stringify(backups[0].items) === JSON.stringify(copy.items)) return;
  if (reason === FROM_SYNC && backups.some((b) => b.reason === reason && copy.at - b.at < DAY)) return;
  // Each kind has its own places, so a busy day can't push out the older daily ones.
  const room = { daily: MAX_BACKUPS / 2, other: MAX_BACKUPS / 2 };
  await write({ backups: [copy, ...backups].filter((b) => room[b.reason === DAILY ? 'daily' : 'other']-- > 0) });
}

// Loads, changes, saves. `undoable` keeps the version from before the change.
async function change(edit, { undoable = false, reason = null } = {}) {
  const lib = await loadLibrary();
  const before = structuredClone(lib.items);
  const { backups = [] } = await read('backups');
  if (reason) await backup(lib, reason);
  if (!backups.some((b) => b.reason === DAILY && Date.now() - b.at < DAY)) await backup(lib, DAILY);

  const result = (await edit(lib, Date.now())) || {};
  if (result.error) return result;
  lib.rev++;
  const data = { library: lib };
  if (undoable) data.undo = { rev: lib.rev, items: before };
  await write(data);
  pushSoon();
  return { ...result, undo: undoable ? lib.rev : undefined };
}

// ---- Roblox data ----

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Roblox turns requests away when there are too many, so try again after a pause.
async function getJson(url, options) {
  for (const pause of [4_000, 12_000, 0]) {
    const res = await fetch(url, { signal: AbortSignal.timeout(12_000), ...options });
    if (res.ok) return res.json();
    if (!pause || (res.status !== 429 && res.status < 500)) throw new Error(`Roblox answered ${res.status}`);
    await wait(pause);
  }
}

const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

let liveJob = null;
function refreshLive(ids, force) {
  // Calls made while one is running wait for it, then only fetch what is still old.
  const run = (liveJob || Promise.resolve()).then(() => fetchLive(ids, force));
  liveJob = run.catch(() => {});
  return run;
}

async function fetchLive(ids, force) {
  const { live = {} } = await read('live');
  const now = Date.now();
  const wanted = [...new Set(ids.map(RB.digits).filter(Boolean))];
  const older = (key, age) => wanted.filter((id) => now - (live[id]?.[key] || 0) > age);
  const jobs = [
    ...chunks(older('at', force ? 5_000 : LIVE_TTL), 50).map(async (part) => {
      const { data } = await getJson(`https://games.roblox.com/v1/games?universeIds=${part.join(',')}`);
      const got = new Map((data || []).map((g) => [String(g.id), g]));
      await keepLive(part.map((id) => {
        const g = got.get(id);
        return [id, g
          ? { at: now, gone: false, name: g.name, creator: g.creator?.name || '', players: g.playing ?? 0, updated: Date.parse(g.updated) || 0 }
          : { at: now, gone: true }];
      }));
    }),
    ...chunks(older('votesAt', VOTES_TTL), 50).map(async (part) => {
      const { data } = await getJson(`https://games.roblox.com/v1/games/votes?universeIds=${part.join(',')}`);
      await keepLive((data || []).map((v) => [String(v.id), { votesAt: now, up: v.upVotes, down: v.downVotes }]));
    }),
    ...chunks(older('iconAt', ICON_TTL), 100).map(async (part) => {
      const { data } = await getJson(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${part.join(',')}&returnPolicy=PlaceHolder&size=256x256&format=Webp`);
      // A picture Roblox is still drawing is asked for again in a minute.
      await keepLive((data || []).filter((t) => t.imageUrl).map((t) => [String(t.targetId), { icon: t.imageUrl, iconAt: t.state === 'Completed' ? now : now - ICON_TTL + 60_000 }]));
    }),
  ];
  await Promise.allSettled(jobs);
}

// Saves each answer as it arrives, one at a time, and forgets games that were removed.
let liveWrites = Promise.resolve();
function keepLive(rows) {
  const run = liveWrites.then(async () => {
    const { live = {}, library } = await read(['live', 'library']);
    const saved = new Set((library?.items || []).map((i) => i.universeId));
    const next = Object.fromEntries(Object.entries(live).filter(([id]) => saved.has(id)));
    for (const [id, data] of rows) if (saved.has(id)) next[id] = { ...next[id], ...data };
    await write({ live: next });
  });
  liveWrites = run.catch(() => {});
  return run;
}

async function readFavorites(userId) {
  const games = [];
  let cursor = '';
  for (let page = 0; page < 20; page++) {
    const data = await getJson(
      `https://games.roblox.com/v2/users/${userId}/favorite/games?limit=50&sortOrder=Desc${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
      { credentials: 'include' },
    );
    for (const g of data.data || []) {
      const placeId = RB.digits(g.rootPlace?.id);
      if (placeId) games.push({ type: 'game', name: g.name, universeId: g.id, placeId });
    }
    cursor = data.nextPageCursor;
    if (!cursor) break;
  }
  return games;
}

// ---- Sync through the browser account ----

let pushTimer = null;
function pushSoon() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => inOrder(syncNow).catch(() => {}), 1500);
  // If the browser stops this worker before the timer fires, the alarm still does it.
  chrome.alarms.create('sync', { delayInMinutes: 1 });
}

async function setSyncState(state) {
  await write({ syncState: { at: Date.now(), ...state } });
}

async function syncNow() {
  clearTimeout(pushTimer);
  const settings = await loadSettings();
  if (!settings.sync) return { ok: true };
  try {
    const remote = await chrome.storage.sync.get(null);
    const lib = await loadLibrary();
    const before = { ...lib, items: structuredClone(lib.items) };
    const merged = RB.merge(lib, RB.unpack(remote));
    if (merged.changed) {
      if (merged.lost) await backup(before, FROM_SYNC);
      lib.rev++;
      await write({ library: lib });
    }
    const packed = RB.pack(lib);
    let failed = null;
    for (const [key, value] of Object.entries(packed)) {
      // The browser may hand keys back in another order, so compare what they mean.
      const there = RB.pack(rebuild(key, remote[key]))[key];
      if (!remote[key] || JSON.stringify(there) !== JSON.stringify(value)) {
        // One part at a time, so a part that is too big never holds up the rest.
        await chrome.storage.sync.set({ [key]: value }).catch((e) => (failed = e));
      }
    }
    if (failed) throw failed;
    await setSyncState({ ok: true });
    return { ok: true };
  } catch (e) {
    const full = /quota/i.test(e.message);
    await setSyncState({
      ok: false,
      error: full ? 'Some bookmarks or notes are too big to sync. Everything is still saved on this computer.' : 'Sync did not work this time. Your bookmarks are saved on this computer.',
    });
    return { ok: false, error: e.message };
  }
}

const rebuild = (key, value) => RB.unpack({ [key]: value });

// ---- Settings ----

async function loadSettings() {
  const { settings } = await read('settings');
  return { ...DEFAULT_SETTINGS, ...settings };
}

// ---- Requests from pages ----

const LOST = { error: 'That bookmark is no longer here.' };

const actions = {
  ready: () => inOrder(async () => {
    await loadLibrary();
    return { ok: true };
  }),

  save: ({ game, parentId }) => inOrder(() => change((lib, now) => {
    const item = RB.cleanItem({ ...game, type: 'game', addedAt: now });
    if (!item) return { error: 'This page did not say which game it is, so it was not saved.' };
    const old = lib.items.find((i) => i.id === item.id || (i.type === 'game' && i.placeId === item.placeId));
    if (old) return { id: old.id, already: true };
    const folder = parentId && lib.items.some((i) => i.id === parentId && i.type === 'folder');
    item.parentId = folder ? parentId : null;
    item.order = RB.firstOrder(lib, item.parentId, 'game');
    RB.insert(lib, item, now);
    return { id: item.id };
  })),

  remove: ({ ids }) => inOrder(() => change((lib, now) => {
    RB.bury(lib, ids, now);
  }, { undoable: true, reason: ids.length > 5 ? `Before removing ${RB.count(ids.length, 'game')}` : null })),

  update: ({ id, patch }) => inOrder(() => change((lib, now) => {
    const index = lib.items.findIndex((i) => i.id === id);
    if (index < 0) return LOST;
    const { id: _, type, placeId, universeId, ...allowed } = patch;
    const next = RB.cleanItem({ ...lib.items[index], ...allowed });
    if (!next) return { error: 'A folder needs a name.' };
    if (typeof patch.note === 'string') RB.setNote(next, next.note, now);
    else RB.touch(next, now);
    lib.items[index] = next;
  })),

  pin: ({ ids, on }) => inOrder(() => change((lib, now) => {
    for (const i of lib.items) {
      if (ids.includes(i.id) && i.type === 'game' && i.pinned !== on) {
        i.pinned = on;
        RB.touch(i, now);
      }
    }
  })),

  place: ({ ids, parentId, beforeId }) => inOrder(() => change((lib, now) => {
    if (!RB.place(lib, ids, parentId, beforeId, now)) return LOST;
  }, { undoable: true })),

  folder: ({ name, icon, parentId, ids = [] }) => inOrder(() => change((lib, now) => {
    const folder = RB.cleanItem({ id: crypto.randomUUID(), type: 'folder', name, icon, parentId, addedAt: now });
    if (!folder) return { error: 'A folder needs a name.' };
    folder.order = RB.firstOrder(lib, folder.parentId, 'folder');
    RB.insert(lib, folder, now);
    if (ids.length) RB.place(lib, ids, folder.id, null, now);
    return { id: folder.id };
  })),

  removeFolder: ({ id, withGames }) => inOrder(() => change((lib, now) => {
    RB.removeFolder(lib, id, withGames, now);
  }, { undoable: true, reason: withGames ? 'Before deleting a folder' : null })),

  clear: () => inOrder(() => change((lib, now) => {
    RB.bury(lib, lib.items.map((i) => i.id), now);
  }, { undoable: true, reason: 'Before deleting everything' })),

  undo: ({ rev }) => inOrder(async () => {
    const { undo } = await read('undo');
    return change((lib, now) => {
      if (!undo || undo.rev !== rev || lib.rev !== rev) {
        return { error: 'Something else changed since then. You can use a backup in Settings.' };
      }
      RB.replaceAll(lib, undo.items, now);
    });
  }),

  import: ({ data }) => inOrder(() => {
    const found = RB.readImport(data);
    if (!found || !found.items.length) return { error: 'That file has no bookmarks in it.' };
    return addAll(found.items, found.skipped, 'Before an import');
  }),

  // Asking Roblox can take a while, so only the saving part waits in line.
  favorites: async () => {
    const { userId } = await read('userId');
    if (!userId) return { error: 'Open roblox.com while signed in, then try again.' };
    let games;
    try {
      games = await readFavorites(userId);
    } catch {
      return { error: 'Roblox did not share your favorites. Try again in a minute.' };
    }
    if (!games.length) return { error: 'You have no favorites on Roblox yet.' };
    return inOrder(() => addAll(RB.readItems(games).items, 0, 'Before adding favorites', 'Roblox favorites'));
  },

  restore: ({ at }) => inOrder(async () => {
    const { backups = [] } = await read('backups');
    const found = backups.find((b) => b.at === at);
    if (!found) return { error: 'That backup is gone.' };
    return change((lib, now) => {
      RB.replaceAll(lib, RB.readItems(found.items).items, now);
    }, { undoable: true, reason: 'Before going back to a backup' });
  }),

  settings: ({ patch }) => inOrder(async () => {
    const settings = await loadSettings();
    for (const [k, v] of Object.entries(patch)) {
      if (typeof v === typeof DEFAULT_SETTINGS[k]) settings[k] = v;
    }
    await write({ settings });
    if (patch.sync === true) pushSoon();
    return { ok: true };
  }),

  user: async ({ userId }) => {
    const id = RB.digits(userId);
    if (id) await write({ userId: id });
    return { ok: true };
  },

  live: ({ ids, force }) => refreshLive(ids, force),
  sync: () => inOrder(syncNow),
};

// Adds items that are not here yet. Folders are kept; notes and pins fill in what is missing.
function addAll(items, skipped, reason, intoFolder) {
  return change((lib, now) => {
    const have = RB.byIdMap(lib.items);
    let parentId = null;
    const fresh = RB.sortItems(items, 'manual').filter((i) => !have.has(i.id));
    if (intoFolder && fresh.length) {
      const existing = lib.items.find((i) => i.type === 'folder' && i.name === intoFolder);
      if (existing) parentId = existing.id;
      else {
        const folder = RB.cleanItem({ id: crypto.randomUUID(), type: 'folder', name: intoFolder, icon: '⭐', addedAt: now });
        folder.order = RB.firstOrder(lib, null, 'folder');
        RB.insert(lib, folder, now);
        parentId = folder.id;
      }
    }
    const last = Math.max(-1, ...lib.items.map((i) => i.order)) + 1;
    fresh.forEach((i, n) => RB.insert(lib, { ...i, order: last + n, parentId: parentId || i.parentId }, now));
    let filled = 0;
    for (const i of items) {
      const mine = have.get(i.id);
      if (!mine || mine.type !== 'game') continue;
      if ((i.note && !mine.note) || (i.pinned && !mine.pinned)) {
        mine.pinned ||= i.pinned;
        if (i.note && !mine.note) RB.setNote(mine, i.note, now);
        else RB.touch(mine, now);
        filled++;
      }
    }
    return {
      added: fresh.filter((i) => i.type === 'game').length,
      folders: fresh.filter((i) => i.type === 'folder').length,
      already: items.length - fresh.length - filled,
      filled,
      skipped,
    };
  }, { undoable: true, reason });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !Object.hasOwn(actions, message?.action)) return;
  Promise.resolve()
    .then(() => actions[message.action](message))
    .then(
      (r) => reply(r?.error ? { ok: false, ...r } : { ok: true, ...r }),
      (e) => {
        console.error(message.action, e);
        reply({ ok: false, error: /quota/i.test(e?.message) ? 'This browser is out of storage space, so that was not saved.' : 'That was not saved. Try again.' });
      },
    );
  return true; // The answer comes later.
});

// ---- Browser events ----

const LINK_MENU = 'save-link';
const pullHourly = () => chrome.alarms.create('pull', { periodInMinutes: 60 });

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: LINK_MENU,
      title: 'Bookmark this game',
      contexts: ['link'],
      documentUrlPatterns: ['*://www.roblox.com/*'],
      targetUrlPatterns: ['*://www.roblox.com/games/*', '*://www.roblox.com/*/games/*'],
    });
  });
  pullHourly();
  inOrder(syncNow);
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== LINK_MENU || !tab?.id) return;
  chrome.tabs.sendMessage(tab.id, { action: 'save-link', url: info.linkUrl }).catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  pullHourly();
  inOrder(syncNow);
});
chrome.alarms.onAlarm.addListener(() => inOrder(syncNow));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync') pushSoon();
});
