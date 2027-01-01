// The bookmarks themselves: a grid on the Roblox home page, compact rows in the popup.
(() => {
  const RB = globalThis.RB;
  const { h, icon } = RB;
  const ROWS = 2;
  const TILE = 150; // the size and gap of Roblox's own tiles
  const GAP = 14;
  const FRESH = 2 * RB.DAY;

  RB.mountLibrary = async (root, { compact = false, intro = null } = {}) => {
    const view = { folder: null, query: '', selecting: false, selected: new Set(), columns: 0 };
    const tiles = new Map(); // id -> { el, key }: tiles are reused, so pictures never flicker
    let dragging = null;
    let state = null;

    const box = h(`section${compact ? '.compact' : ''}`, { 'aria-label': 'Bookmarked games' });
    const crumbs = h('div.crumbs');
    const tools = h('div.tools');
    const grid = h('div.grid');
    const foot = h('div.foot');
    const search = h('input', { type: 'search', placeholder: 'Search bookmarks', 'aria-label': 'Search bookmarks', oninput: () => {
      view.query = search.value;
      draw();
    } });
    const searchBox = h('div.search', null, icon('search'), search);
    box.append(h('div.head', null, crumbs, tools), ...(intro ? [intro] : []), grid, foot);

    // ---- What to show ----

    const nameOf = (item) => {
      const name = state.live[item.universeId]?.name || item.name;
      return state.settings.tidyNames ? RB.tidyName(name) : name;
    };

    function visible() {
      const map = RB.byIdMap(state.items);
      if (view.folder && map.get(view.folder)?.type !== 'folder') view.folder = null;
      const list = view.query.trim()
        ? RB.searchItems(state.items, view.query, state.live)
        : state.items.filter((i) => RB.parentOf(i, map) === view.folder);
      return RB.sortItems(list, state.settings.sort, state.live);
    }

    // ---- Tiles ----

    const picture = (src, name) => {
      const blank = () => (name ? h('div.letter', { 'aria-hidden': 'true' }, [...RB.tidyName(name).replace(/[^\p{L}\p{N}]/gu, '')][0]?.toUpperCase() || '?') : h('i'));
      if (!src) return blank();
      const img = h('img', { src, alt: '', decoding: 'async', draggable: false });
      img.addEventListener('error', () => img.replaceWith(blank()), { once: true });
      return img;
    };

    function gameTile(item) {
      const live = state.live[item.universeId];
      const name = nameOf(item);
      const meta = h('div.meta');
      if (live?.gone) meta.append(h('span', null, 'Not available right now'));
      else if (live?.at) {
        const liked = RB.rating(live);
        if (state.settings.sort === 'updated' && live.updated) meta.append(h('span', null, `Updated ${RB.ago(live.updated)}`));
        else {
          if (liked >= 0) meta.append(h('span', { title: 'Players who like it' }, icon('like'), `${Math.floor(liked * 100)}%`));
          meta.append(h('span', { title: 'Playing now' }, icon('players'), RB.shortNumber(live.players)));
        }
      }
      const open = h('a.open', {
        href: RB.gameUrl(item), draggable: false, title: name,
        target: compact || state.settings.newTab ? '_blank' : undefined, rel: 'noopener',
        onclick: (e) => {
          if (!view.selecting) return;
          e.preventDefault();
          toggle(item.id);
        },
      },
      h('div.cover', null, picture(live?.icon, name), live?.updated && !live.gone && Date.now() - live.updated < FRESH && h('span.badge', null, 'Updated')),
      h('div.name', null, name), meta, item.note && h('div.note', null, item.note));
      const more = h('button.act.more', { 'aria-label': `More for ${name}`, 'aria-haspopup': 'menu', onclick: () => gameMenu(more, item) }, icon('more'));
      return [
        open,
        item.pinned && h('span.pinned', { title: 'Pinned' }, icon('pinOn')),
        h('a.act.play', { href: RB.playUrl(item), draggable: false, title: 'Play', 'aria-label': `Play ${name}`, onclick: (e) => {
          if (!compact) return;
          e.preventDefault(); // A popup can't start another app itself; the tab behind it can.
          chrome.tabs.update({ url: RB.playUrl(item) });
        } }, icon('play')),
        more,
        view.selecting && h('span.tick', null, icon('check')),
      ];
    }

    function folderTile(item) {
      const inside = RB.sortItems(RB.gamesIn(item.id, state.items), 'manual');
      const covers = inside.slice(0, 4).map((g) => picture(state.live[g.universeId]?.icon));
      while (covers.length && covers.length < 4) covers.push(h('i', { style: 'opacity: .45' }));
      const more = h('button.act.more', { 'aria-label': `More for ${item.name}`, 'aria-haspopup': 'menu', onclick: () => folderMenu(more, item) }, icon('more'));
      return [
        h('button.open', { title: item.name, onclick: () => go(item.id) },
          h(`div.cover${covers.length ? '' : '.none'}`, null, covers.length ? covers : icon('folder')),
          h('div.name', null, item.icon ? `${item.icon} ${item.name}` : item.name),
          h('div.meta', null, h('span', null, inside.length ? RB.count(inside.length, 'game') : 'Empty'))),
        !view.selecting && more,
      ];
    }

    function keyOf(item) {
      const live = state.live[item.universeId];
      const common = [item, view.selecting];
      if (item.type === 'folder') {
        return JSON.stringify([...common, RB.sortItems(RB.gamesIn(item.id, state.items), 'manual').map((g, n) => (n < 4 ? state.live[g.universeId]?.icon || g.id : 0))]);
      }
      const { at, votesAt, iconAt, ...shown } = live || {};
      return JSON.stringify([...common, shown, !!at, state.settings.sort === 'updated', state.settings.tidyNames, state.settings.newTab]);
    }

    function tile(item) {
      const key = keyOf(item);
      let t = tiles.get(item.id);
      if (!t) {
        t = { el: h(`div.tile${item.type === 'folder' ? '.folder' : ''}`, { 'data-id': item.id }) };
        tiles.set(item.id, t);
        dragEvents(t.el, item.id, item.type);
      }
      if (t.key !== key) {
        const focused = t.el.contains(root.activeElement) ? [...t.el.querySelectorAll('a, button')].indexOf(root.activeElement) : -1;
        t.el.replaceChildren(...(item.type === 'folder' ? folderTile(item) : gameTile(item)).filter(Boolean));
        t.key = key;
        if (focused >= 0) t.el.querySelectorAll('a, button')[focused]?.focus({ preventScroll: true });
      }
      t.el.draggable = !view.selecting;
      if (view.selecting && item.type === 'game') t.el.setAttribute('aria-selected', String(view.selected.has(item.id)));
      else t.el.removeAttribute('aria-selected');
      return t.el;
    }

    // ---- Drawing ----

    function draw() {
      if (!state) return;
      const shown = !compact && !state.settings.showOnHome ? false : true;
      box.hidden = !shown;
      if (!shown) return;

      const list = visible();
      const searching = !!view.query.trim();
      const isNew = !state.items.length;
      const limit = compact || searching || state.settings.expanded || !view.columns ? Infinity : view.columns * ROWS;
      const cut = view.selecting ? list : list.slice(0, limit);

      drawHead(list, searching, isNew);
      const els = cut.map(tile);
      // Move only what is out of place, so focus and hover survive a refresh.
      els.forEach((el, n) => {
        if (grid.children[n] !== el) grid.insertBefore(el, grid.children[n] || null);
      });
      while (grid.children.length > els.length) grid.lastChild.remove();
      for (const id of tiles.keys()) if (!state.items.some((i) => i.id === id)) tiles.delete(id);
      box.classList.toggle('selecting', view.selecting);
      grid.hidden = !els.length;

      foot.replaceChildren();
      box.querySelector('.empty')?.remove();
      if (!els.length) grid.before(emptyNote(isNew, searching));
      else if (!compact && !searching && !view.selecting && view.columns && list.length > view.columns * ROWS) {
        foot.append(h('button.btn', { onclick: () => RB.act(root, 'settings', { patch: { expanded: !state.settings.expanded } }) },
          state.settings.expanded ? 'Show less' : `Show all ${list.length}`));
      }
    }

    function emptyNote(isNew, searching) {
      if (searching) return h('div.empty', null, h('strong', null, 'Nothing matches'), h('p', null, 'Search looks at names, creators, folders and your notes.'));
      if (!isNew) return h('div.empty', null, h('strong', null, 'This folder is empty'), h('p', null, compact ? 'Use the menu next to a game to move it here.' : 'Go back and drag games onto it, or use a game’s menu.'));
      const favorites = h('button.btn', { onclick: () => RB.addFavorites(root, favorites) }, icon('star'), 'Add my Roblox favorites');
      return h('div.empty', null, h('strong', null, 'Save your first game'), h('p', null, 'Open any game and press Bookmark under the Play button. You can also right-click a link to a game.'), favorites);
    }

    let headKey = '';
    function drawHead(list, searching, isNew) {
      const map = RB.byIdMap(state.items);
      const path = searching ? [] : RB.pathTo(view.folder, map);
      const games = list.filter((i) => i.type === 'game').length;
      const key = JSON.stringify([path, searching, games, isNew, view.selecting, [...view.selected], state.settings.sort]);
      if (key === headKey) return;
      headKey = key;

      if (view.selecting) {
        const ids = [...view.selected];
        const allPinned = ids.length > 0 && ids.every((id) => map.get(id)?.pinned);
        const move = h('button.btn', { disabled: !ids.length, 'aria-haspopup': 'menu', onclick: () => moveMenu(move, ids, stopSelecting) }, icon('folderMove'), 'Move');
        crumbs.replaceChildren(h('span.crumb', null, ids.length ? `${ids.length} selected` : 'Select games'));
        tools.replaceChildren(
          h('button.btn', { onclick: () => {
            const all = visible().filter((i) => i.type === 'game').map((i) => i.id);
            view.selected = new Set(all.every((id) => view.selected.has(id)) ? [] : all);
            draw();
          } }, 'All'),
          move,
          h('button.btn', { disabled: !ids.length, onclick: async () => {
            if (await RB.act(root, 'pin', { ids, on: !allPinned })) stopSelecting();
          } }, icon('pin'), allPinned ? 'Unpin' : 'Pin'),
          h('button.btn.danger.square', { disabled: !ids.length, title: 'Remove', 'aria-label': 'Remove', onclick: () => remove(ids, stopSelecting) }, icon('trash')),
          h('button.btn.primary', { onclick: stopSelecting }, 'Done'),
        );
        return;
      }

      const parts = [];
      const crumb = (label, id, last) => {
        const el = last ? h('span.crumb', null, label) : h('button.crumb', { onclick: () => go(id) }, label);
        if (!last) dropZone(el, id);
        return el;
      };
      parts.push(crumb(searching ? 'Search results' : 'Bookmarks', null, !path.length));
      path.forEach((f, n) => parts.push(icon('right'), crumb(f.icon ? `${f.icon} ${f.name}` : f.name, f.id, n === path.length - 1)));
      if (games) parts.push(h('span.total', null, String(games)));
      crumbs.replaceChildren(...parts);

      const sort = h('button.btn', { title: 'Sort', 'aria-label': `Sort: ${RB.SORTS[state.settings.sort]}`, 'aria-haspopup': 'menu', onclick: () => RB.menu(root, sort, Object.entries(RB.SORTS).map(([id, label]) => ({
        label, icon: { manual: 'select', added: 'plus', players: 'person', updated: 'history', rating: 'thumb', name: 'sort' }[id], on: id === state.settings.sort,
        run: () => RB.act(root, 'settings', { patch: { sort: id } }),
      }))) }, icon('sort'), !compact && h('span.sort-name', null, RB.SORTS[state.settings.sort] || RB.SORTS.manual));
      if (compact) sort.classList.add('square');
      const more = h('button.btn.square', { title: 'More', 'aria-label': 'More', 'aria-haspopup': 'menu', onclick: () => RB.menu(root, more, [
        { label: 'New folder', icon: 'folder', run: () => RB.folderDialog(root, { parentId: view.folder }) },
        games > 0 && { label: 'Select games', icon: 'select', run: () => { view.selecting = true; view.selected.clear(); draw(); } },
        ...(path.length ? ['-', { label: 'Edit this folder', icon: 'edit', run: () => RB.folderDialog(root, { folder: path.at(-1) }) }] : []),
        '-',
        { label: 'Settings', icon: 'settings', run: () => RB.settingsDialog(root, state) },
      ]) }, icon('more'));
      searchBox.hidden = isNew;
      sort.hidden = isNew;
      const active = root.activeElement === search;
      if (searchBox.parentNode !== tools) tools.replaceChildren(searchBox);
      while (tools.children.length > 1) tools.lastChild.remove();
      tools.append(sort, more);
      if (active) search.focus();
    }

    // ---- Doing things ----

    function go(folderId) {
      view.folder = folderId;
      view.query = search.value = '';
      draw();
      if (compact) scrollTo(0, 0);
      crumbs.querySelector('button')?.focus({ preventScroll: true });
    }

    function toggle(id) {
      if (!view.selected.delete(id)) view.selected.add(id);
      draw();
    }

    function stopSelecting() {
      view.selecting = false;
      view.selected.clear();
      draw();
    }

    async function remove(ids, done) {
      const one = ids.length === 1 && state.items.find((i) => i.id === ids[0]);
      if (await RB.act(root, 'remove', { ids }, one ? `Removed ${nameOf(one)}.` : `Removed ${RB.count(ids.length, 'game')}.`)) done?.();
    }

    async function move(ids, parentId, done, beforeId) {
      const name = parentId ? state.items.find((i) => i.id === parentId)?.name : 'Bookmarks';
      if (await RB.act(root, 'place', { ids, parentId, beforeId }, `Moved to ${name}.`)) done?.();
    }

    function moveMenu(anchor, ids, done) {
      const map = RB.byIdMap(state.items);
      const parents = new Set(ids.map((id) => map.get(id)).filter(Boolean).map((i) => RB.parentOf(i, map)));
      RB.menu(root, anchor, RB.folderChoices(state.items, {
        current: parents.size === 1 ? [...parents][0] : undefined,
        skip: ids.filter((id) => map.get(id)?.type === 'folder'),
        pick: (parentId) => move(ids, parentId, done),
        create: () => RB.folderDialog(root, { ids, parentId: null }, done),
      }));
    }

    function gameMenu(anchor, item) {
      RB.menu(root, anchor, [
        { label: 'Play', icon: 'play', run: () => (compact ? chrome.tabs.update({ url: RB.playUrl(item) }) : location.assign(RB.playUrl(item))) },
        { label: 'Open game page', icon: 'open', href: RB.gameUrl(item), target: '_blank' },
        '-',
        { label: item.pinned ? 'Unpin' : 'Pin to the front', icon: item.pinned ? 'pinOn' : 'pin', run: () => RB.act(root, 'pin', { ids: [item.id], on: !item.pinned }) },
        { label: item.note ? 'Edit note' : 'Add a note', icon: 'note', run: () => RB.noteDialog(root, item) },
        { label: 'Move to folder', icon: 'folderMove', run: () => moveMenu(anchor, [item.id]) },
        { label: 'Copy link', icon: 'link', run: () => navigator.clipboard.writeText(RB.gameUrl(item)).then(() => RB.toast(root, 'Link copied.'), () => RB.toast(root, 'Your browser did not allow copying.')) },
        '-',
        { label: 'Remove', icon: 'trash', danger: true, run: () => remove([item.id]) },
      ]);
    }

    function folderMenu(anchor, item) {
      const inside = RB.gamesIn(item.id, state.items).length;
      RB.menu(root, anchor, [
        { label: 'Edit name and emoji', icon: 'edit', run: () => RB.folderDialog(root, { folder: item }) },
        { label: 'Move to folder', icon: 'folderMove', run: () => moveMenu(anchor, [item.id]) },
        '-',
        { label: inside ? 'Delete folder, keep games' : 'Delete folder', icon: 'trash', danger: true, run: () => RB.act(root, 'removeFolder', { id: item.id }, `Deleted ${item.name}.`) },
        inside > 0 && { label: `Delete folder and ${RB.count(inside, 'game')}`, icon: 'trash', danger: true, run: () => RB.act(root, 'removeFolder', { id: item.id, withGames: true }, `Deleted ${item.name} and ${RB.count(inside, 'game')}.`) },
      ]);
    }

    // ---- Dragging ----

    const clearMarks = () => box.querySelectorAll('.into, .before, .after').forEach((el) => el.classList.remove('into', 'before', 'after'));

    function dropZone(el, folderId) {
      el.addEventListener('dragover', (e) => {
        if (!dragging) return;
        e.preventDefault();
        clearMarks();
        el.classList.add('into');
      });
      el.addEventListener('dragleave', () => el.classList.remove('into'));
      el.addEventListener('drop', (e) => {
        if (!dragging) return;
        e.preventDefault();
        move([dragging.id], folderId);
      });
    }

    function dragEvents(el, id, type) {
      el.addEventListener('dragstart', (e) => {
        if (view.selecting) {
          e.preventDefault();
          return;
        }
        dragging = { id, type };
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        const cover = el.querySelector('.cover');
        e.dataTransfer.setDragImage(cover, cover.clientWidth / 2, cover.clientHeight / 2);
        setTimeout(() => el.classList.add('dragging'));
      });
      el.addEventListener('dragend', () => {
        dragging = null;
        el.classList.remove('dragging');
        clearMarks();
      });
      // Over the middle of a folder means "put inside"; over an edge means "put next to".
      const spot = (e) => {
        const r = el.getBoundingClientRect();
        const at = compact ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
        if (type === 'folder' && (dragging.type === 'game' || (at > 0.25 && at < 0.75))) return 'into';
        if (dragging.type !== type || view.query.trim()) return null;
        return at < 0.5 ? 'before' : 'after';
      };
      el.addEventListener('dragover', (e) => {
        if (!dragging || dragging.id === id) return;
        const where = spot(e);
        clearMarks();
        if (!where) return;
        e.preventDefault();
        el.classList.add(where);
      });
      el.addEventListener('drop', async (e) => {
        if (!dragging || dragging.id === id) return;
        const where = spot(e);
        const moved = dragging.id;
        clearMarks();
        if (!where) return;
        e.preventDefault();
        if (where === 'into') {
          move([moved], id);
          return;
        }
        if (type === 'game' && state.settings.sort !== 'manual') {
          RB.toast(root, 'To arrange games yourself, sort by My order.', { label: 'Switch', run: () => RB.act(root, 'settings', { patch: { sort: 'manual' } }) });
          return;
        }
        const order = visible().filter((i) => i.type === type && i.id !== moved);
        const n = order.findIndex((i) => i.id === id) + (where === 'after' ? 1 : 0);
        await RB.act(root, 'place', { ids: [moved], parentId: view.folder, beforeId: order[n]?.id || 'end' });
      });
    }

    // ---- Keeping it fresh ----

    async function refreshLive() {
      if (document.hidden || !state || box.hidden) return;
      const ids = state.items.map((i) => i.universeId).filter(Boolean);
      if (ids.length) await RB.send('live', { ids });
    }

    state = await RB.openStore((changed) => {
      if (!state) return;
      draw();
      if (changed.includes('library') || changed.includes('settings')) refreshLive();
      RB.onSettingsChange?.();
    });
    root.append(box);
    if (!compact) {
      new ResizeObserver(() => {
        const width = box.clientWidth;
        if (!width) return;
        const columns = Math.max(1, Math.floor((width + GAP) / (TILE + GAP)));
        if (columns !== view.columns) {
          view.columns = columns;
          draw();
        }
      }).observe(box);
    }
    draw();
    if (state.error) RB.toast(root, state.error);
    refreshLive();
    setInterval(refreshLive, 120_000);
    document.addEventListener('visibilitychange', refreshLive);
    return { state, search };
  };
})();
