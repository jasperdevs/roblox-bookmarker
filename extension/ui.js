// Small building blocks: elements, menus, dialogs, messages, and talking to the saver.
(() => {
  const RB = globalThis.RB;

  // h('button.btn', { onclick }, 'Text'). Text is always text, never HTML.
  function h(spec, props, ...children) {
    const [tag, ...classes] = spec.split('.');
    const el = document.createElement(tag || 'div');
    if (classes.length) el.className = classes.join(' ');
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || (v === false && k !== 'draggable')) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el && !k.startsWith('aria') && k !== 'list') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return el;
  }

  // ---- Saving ----

  const STALE = 'Roblox Bookmarker was updated. Refresh this page to keep saving.';

  async function send(action, data) {
    try {
      if (!chrome.runtime?.id) return { ok: false, error: STALE };
      const reply = await chrome.runtime.sendMessage({ action, ...data });
      return reply || { ok: false, error: 'That was not saved. Try again.' };
    } catch (e) {
      const stale = /invalidated|context/i.test(e.message);
      return { ok: false, error: stale ? STALE : 'That was not saved. Try again.' };
    }
  }

  // Live copy of what is stored. Every open tab and the popup follow the same data.
  async function openStore(onChange) {
    const keys = ['library', 'live', 'settings', 'syncState', 'backups'];
    const state = { items: [], live: {}, settings: { ...RB.DEFAULT_SETTINGS }, syncState: null, backups: [] };
    const take = (data) => {
      if ('library' in data) state.items = data.library?.items || [];
      if ('live' in data) state.live = data.live || {};
      if ('settings' in data) state.settings = { ...RB.DEFAULT_SETTINGS, ...data.settings };
      if ('syncState' in data) state.syncState = data.syncState || null;
      if ('backups' in data) state.backups = data.backups || [];
    };
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      const data = {};
      for (const k of keys) if (changes[k]) data[k] = changes[k].newValue;
      if (!Object.keys(data).length) return;
      take(data);
      onChange(Object.keys(data));
    });
    const ready = await send('ready');
    take(await chrome.storage.local.get(keys));
    state.error = ready.ok ? null : ready.error;
    return state;
  }

  // ---- Surfaces ----

  function surface(host) {
    const root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(RB.css);
    root.adoptedStyleSheets = [sheet];
    // Typing in our fields must not trigger the page's own keyboard shortcuts.
    for (const type of ['keydown', 'keyup', 'keypress']) host.addEventListener(type, (e) => e.stopPropagation());
    return root;
  }

  let openMenu = null;

  // items: { label, icon, run, href, danger, on } or '-'
  function menu(root, anchor, items) {
    if (openMenu) {
      const same = openMenu.anchor === anchor;
      openMenu.close();
      if (same) return;
    }
    const pop = h('div.menu', { popover: 'auto', role: 'menu' });
    const close = () => {
      if (!pop.isConnected) return;
      const inside = pop.contains(root.activeElement);
      if (openMenu?.pop === pop) openMenu = null;
      pop.remove();
      anchor.setAttribute('aria-expanded', 'false');
      if (inside) anchor.focus({ preventScroll: true });
    };
    for (const item of items) {
      if (!item) continue;
      if (item === '-') {
        pop.append(h('hr'));
        continue;
      }
      const tag = item.href ? 'a' : 'button';
      pop.append(h(`${tag}${item.danger ? '.danger' : ''}${item.on ? '.on' : ''}`, {
        role: 'menuitem', href: item.href, target: item.target, rel: item.href ? 'noopener' : undefined,
        style: item.depth ? `padding-left: ${10 + item.depth * 16}px` : undefined,
        onclick: () => {
          close();
          item.run?.();
        },
      }, item.emoji ? h('span', { 'aria-hidden': 'true' }, item.emoji) : RB.icon(item.icon || 'folder'), h('span.label', null, item.label), item.on && RB.icon('check')));
    }
    pop.addEventListener('keydown', (e) => {
      const list = [...pop.querySelectorAll('button, a')];
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      list[(list.indexOf(root.activeElement) + step + list.length) % list.length].focus();
    });
    pop.addEventListener('toggle', (e) => {
      if (e.newState === 'closed') close();
    });
    root.append(pop);
    pop.showPopover();
    const a = anchor.getBoundingClientRect();
    const p = pop.getBoundingClientRect();
    const left = Math.max(8, Math.min(a.right - p.width, innerWidth - p.width - 8));
    const below = a.bottom + 6;
    const top = below + p.height > innerHeight - 8 ? Math.max(8, a.top - p.height - 6) : below;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    anchor.setAttribute('aria-expanded', 'true');
    openMenu = { pop, anchor, close };
    pop.querySelector('button, a')?.focus({ preventScroll: true });
  }

  function dialog(root, title, body, onClose) {
    const box = h('dialog', { 'aria-label': title });
    const close = () => box.close();
    box.append(
      h('div.d-head', null, h('h2', null, title), h('button.btn.square', { onclick: close, 'aria-label': 'Close' }, RB.icon('close'))),
      h('div.d-body', null, body),
    );
    // Only a press that starts and ends on the backdrop closes it, so selecting text never does.
    let pressed = false;
    box.addEventListener('pointerdown', (e) => (pressed = e.target === box));
    box.addEventListener('click', (e) => {
      if (pressed && e.target === box) close();
    });
    box.addEventListener('close', () => {
      box.remove();
      onClose?.();
    });
    root.append(box);
    box.showModal();
    return { box, close, body: box.querySelector('.d-body') };
  }

  let toastTimer = null;
  function toast(root, message, action) {
    root.querySelector('.toast')?.remove();
    const box = h('div.toast', { popover: 'manual', role: 'status' }, h('span', null, message));
    const close = () => box.remove();
    if (action) box.append(h('button.btn', { onclick: () => { close(); action.run(); } }, action.label));
    // A dialog makes the rest of the page unclickable, so show the message inside it.
    (root.querySelector('dialog[open]') || root).append(box);
    box.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(close, action ? 8000 : 4500);
  }

  // Sends a change and says what happened. Returns the reply, or null if it was not saved.
  async function act(root, action, data, message) {
    const reply = await send(action, data);
    if (!reply.ok) {
      toast(root, reply.error);
      return null;
    }
    if (message) {
      toast(root, typeof message === 'function' ? message(reply) : message, reply.undo && {
        label: 'Undo',
        run: async () => {
          const back = await send('undo', { rev: reply.undo });
          if (!back.ok) toast(root, back.error);
        },
      });
    }
    return reply;
  }

  // ---- Shared dialogs ----

  function folderDialog(root, { folder, parentId = null, ids = [] } = {}, done) {
    let icon = folder?.icon || null;
    const face = h('button.emoji', { title: 'Choose an emoji', 'aria-label': 'Choose an emoji' });
    const showFace = () => face.replaceChildren(icon || RB.icon('folder'));
    showFace();
    const name = h('input.field', { value: folder?.name || '', placeholder: 'Folder name', maxLength: 60, 'aria-label': 'Folder name' });
    const picker = h('div', { hidden: true });
    const list = h('div.emojis');
    const show = (emojis) => list.replaceChildren(...emojis.map((e) => h('button', {
      onclick: () => {
        icon = e;
        showFace();
        picker.hidden = true;
        name.focus();
      },
    }, e)));
    const find = h('input.field', { placeholder: 'Search emoji', 'aria-label': 'Search emoji', style: 'margin-bottom: 8px', oninput: () => show(searchEmojis(find.value.trim())) });
    picker.append(find, list);
    face.addEventListener('click', () => {
      picker.hidden = !picker.hidden;
      if (!picker.hidden) {
        if (!list.children.length) show(getAllEmojis());
        find.focus();
      }
    });
    let busy = false;
    const save = async () => {
      if (busy) return;
      if (!name.value.trim()) {
        name.focus();
        return;
      }
      busy = true;
      const reply = folder
        ? await act(root, 'update', { id: folder.id, patch: { name: name.value, icon } })
        : await act(root, 'folder', { name: name.value, icon, parentId, ids });
      busy = false;
      if (!reply) return;
      d.close();
      done?.(reply.id || folder?.id);
    };
    name.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save();
    });
    const d = dialog(root, folder ? 'Edit folder' : 'New folder', [
      h('div.row', null, face, name),
      picker,
      h('div.d-foot', null,
        folder?.icon && h('button.btn', { onclick: () => { icon = null; showFace(); } }, 'Remove emoji'),
        h('button.btn.primary', { onclick: save }, folder ? 'Save' : 'Create folder')),
    ]);
    name.focus();
    name.select();
  }

  // Saves while typing, and once more on close, so a note can't be lost by closing the box.
  function noteDialog(root, item) {
    const status = h('span.status', { role: 'status' }, 'Saves as you type');
    const area = h('textarea.field', { value: item.note, placeholder: 'Codes, goals, who you play with…', maxLength: RB.NOTE_MAX, 'aria-label': 'Note' });
    let saved = item.note;
    let timer = null;
    const save = async () => {
      clearTimeout(timer);
      const note = area.value.trim();
      if (note === saved) {
        status.textContent = note ? 'Saved' : 'Saves as you type';
        return true;
      }
      const reply = await send('update', { id: item.id, patch: { note } });
      if (reply.ok) {
        saved = note;
        status.textContent = note.length > RB.NOTE_SYNC_MAX ? 'Saved. Only the start syncs.' : 'Saved';
      } else {
        status.textContent = reply.error;
      }
      return reply.ok;
    };
    area.addEventListener('input', () => {
      status.textContent = 'Saving…';
      clearTimeout(timer);
      timer = setTimeout(save, 250);
    });
    // Closing the popup or leaving the page gives no other warning.
    const leaving = () => void save();
    addEventListener('pagehide', leaving);
    document.addEventListener('visibilitychange', leaving);
    const d = dialog(root, item.name, [area, h('div.d-foot', null, status, h('button.btn.primary', { onclick: async () => { if (await save()) d.close(); } }, 'Done'))], async () => {
      removeEventListener('pagehide', leaving);
      document.removeEventListener('visibilitychange', leaving);
      if (!(await save())) toast(root, 'The note was not saved. Try again.');
    });
    area.focus();
  }

  function folderTree(items) {
    const map = RB.byIdMap(items);
    const out = [];
    const walk = (parentId, depth) => {
      for (const f of RB.sortItems(items.filter((i) => i.type === 'folder' && RB.parentOf(i, map) === parentId), 'manual')) {
        out.push({ folder: f, depth });
        walk(f.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }

  // Menu entries for choosing where something goes.
  function folderChoices(items, { current, skip = [], pick, create }) {
    const map = RB.byIdMap(items);
    return [
      { label: 'No folder', icon: 'bookmark', on: current === null, run: () => pick(null) },
      ...folderTree(items)
        .filter(({ folder }) => !skip.some((id) => RB.isInside(folder.id, id, map)))
        .map(({ folder, depth }) => ({ label: folder.name, emoji: folder.icon, icon: 'folder', depth, on: current === folder.id, run: () => pick(folder.id) })),
      '-',
      { label: 'New folder…', icon: 'plus', run: create },
    ];
  }

  Object.assign(RB, { h, send, act, openStore, surface, menu, dialog, toast, folderDialog, noteDialog, folderChoices });
})();
