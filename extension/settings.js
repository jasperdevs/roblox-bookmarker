// The settings dialog. The popup and the home page open the same one.
(() => {
  const RB = globalThis.RB;
  const { h } = RB;

  const addedMessage = (r) => {
    const parts = [r.added && `Added ${RB.count(r.added, 'game')}`, r.folders && `${r.added ? '' : 'Added '}${RB.count(r.folders, 'folder')}`].filter(Boolean);
    let text = parts.length ? `${parts.join(' and ')}.` : r.filled ? `Updated ${RB.count(r.filled, 'bookmark')}.` : 'You already have all of these.';
    if (r.skipped) text += ` Skipped ${RB.count(r.skipped, 'entry').replace('entrys', 'entries')} that could not be read.`;
    return text;
  };

  RB.addFavorites = async (root, button) => {
    button.disabled = true;
    await RB.act(root, 'favorites', {}, addedMessage);
    button.disabled = false;
  };

  function exportFile(items) {
    const data = { app: 'roblox-bookmarker', version: 3, exportedAt: new Date().toISOString(), items };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    h('a', { href: url, download: `roblox-bookmarks-${new Date().toISOString().slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  RB.settingsDialog = (root, state) => {
    const toggle = (key, title, about) => h('label.setting', null,
      h('span.what', null, h('b', null, title), h('small', null, about)),
      h('input', { type: 'checkbox', role: 'switch', checked: state.settings[key], 'data-setting': key, onchange: async (e) => {
        const box = e.target;
        if (!(await RB.act(root, 'settings', { patch: { [key]: box.checked } }))) box.checked = !box.checked;
      } }));
    const line = (title, about, button) => h('div.setting', { style: 'cursor: default' }, h('span.what', null, h('b', null, title), about && h('small', null, about)), button);

    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      const picked = file.files[0];
      file.value = '';
      if (!picked) return;
      let data;
      try {
        data = JSON.parse(await picked.text());
      } catch {
        RB.toast(root, 'That file is not a bookmarks file.');
        return;
      }
      await RB.act(root, 'import', { data }, addedMessage);
    } });

    const games = (list) => list.filter((i) => i.type === 'game').length;
    const syncText = h('small');
    const showSync = () => {
      const s = state.syncState;
      syncText.className = state.settings.sync && s && !s.ok ? 'problem' : '';
      syncText.textContent = !state.settings.sync ? 'Off. Bookmarks stay on this computer.'
        : s && !s.ok ? s.error
          : 'Keeps the same bookmarks on every computer where your browser is signed in with sync on.';
    };
    const syncRow = toggle('sync', 'Sync between computers', '');
    syncRow.querySelector('small').replaceWith(syncText);

    const backups = h('div.group');
    const showBackups = () => backups.replaceChildren(...(state.backups.length
      ? state.backups.map((b) => line(new Date(b.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), `${b.reason}. ${RB.count(games(b.items), 'game')}.`,
        h('button.btn', { onclick: () => RB.act(root, 'restore', { at: b.at }, 'Went back to that backup.') }, 'Restore')))
      : [line('No backups yet', 'One is made every day you change something, and before big changes.')]));

    const clear = h('button.btn.danger', { onclick: () => {
      if (!clear.dataset.sure) {
        clear.dataset.sure = '1';
        clear.textContent = `Delete ${RB.count(games(state.items), 'game')}?`;
        return;
      }
      delete clear.dataset.sure;
      clear.textContent = 'Delete all';
      RB.act(root, 'clear', {}, 'Deleted everything.');
    } }, 'Delete all');

    const favorites = h('button.btn', { onclick: () => RB.addFavorites(root, favorites) }, 'Add');
    const refresh = () => {
      showSync();
      showBackups();
    };
    refresh();
    RB.onSettingsChange = refresh;

    RB.dialog(root, 'Settings', [
      h('div.group', null,
        toggle('showOnHome', 'Show on the Roblox home page', 'Your bookmarks sit above everything else.'),
        toggle('newTab', 'Open games in a new tab', 'Keeps the page you are on.'),
        toggle('tidyNames', 'Shorten game names', 'Hides tags like [UPDATE] and emoji.'),
        syncRow),
      h('div.group', null,
        h('h3', null, 'Your bookmarks'),
        line('Roblox favorites', 'Adds the games you favorited on Roblox, in their own folder.', favorites),
        line('Save to a file', 'A copy you can keep or move anywhere.', h('button.btn', { onclick: () => exportFile(state.items) }, 'Export')),
        line('Add from a file', 'Works with files from older versions too.', h('button.btn', { onclick: () => file.click() }, 'Import')),
        file),
      h('div.group', null, h('h3', null, 'Backups'), backups),
      h('div.group', null, h('h3', null, 'Start over'), line('Delete all bookmarks', 'A backup is made first.', clear)),
    ], () => (RB.onSettingsChange = null));
  };
})();
