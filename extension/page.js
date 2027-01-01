// Runs on roblox.com: the home page section, the Bookmark button, and right-click saving.
(() => {
  const RB = globalThis.RB;
  const { h, icon } = RB;
  const PATH = location.pathname.replace(/^\/[a-z]{2}(-[a-z]+)?(?=\/)/i, '');
  const isHome = /^\/home\/?$/i.test(PATH);
  const isGame = /^\/games\/\d+/i.test(PATH);

  function makeHost(name) {
    const host = document.createElement(name);
    const root = RB.surface(host);
    const follow = () => {
      const c = document.body.classList;
      let light = c.contains('light-theme');
      if (!light && !c.contains('dark-theme')) {
        // No theme named yet: go by how bright the page is.
        const [r, g, b, a = 1] = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || []).map(Number);
        light = a === 0 || r + g + b > 380;
      }
      host.dataset.theme = light ? 'light' : 'dark';
    };
    follow();
    new MutationObserver(follow).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return { host, root };
  }

  // Roblox redraws its pages, so put the element back whenever it goes missing.
  function keepIn(host, findPlace) {
    const check = () => {
      if (host.isConnected) return;
      findPlace()?.(host);
    };
    check();
    let queued = false;
    new MutationObserver(() => {
      if (queued || host.isConnected) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        check();
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  function gameFrom(doc) {
    const data = doc.querySelector('#game-detail-meta-data, [data-universe-id][data-place-id]')?.dataset;
    if (!data) return null;
    const placeId = RB.digits(data.rootPlaceId) || RB.digits(data.placeId);
    const universeId = RB.digits(data.universeId);
    const name = data.placeName || doc.querySelector('.game-name')?.textContent.trim() || '';
    return placeId && universeId ? { placeId, universeId, name } : null;
  }

  // ---- Home page ----

  async function home() {
    const { host, root } = makeHost('rb-bookmarks');
    host.style.cssText = 'margin: 0 0 24px';
    const started = Date.now();
    const find = () => {
      const box = document.querySelector('.game-home-page-container');
      if (box) return (el) => box.prepend(el);
      // If Roblox renames its container, still show up at the top of the page.
      const content = Date.now() - started > 6000 && document.querySelector('#content, main');
      return content ? (el) => content.prepend(el) : null;
    };
    keepIn(host, find);
    setTimeout(() => {
      if (!host.isConnected) find()?.(host);
    }, 6500);
    await RB.mountLibrary(root);
  }

  // ---- Game page ----

  async function game() {
    const info = gameFrom(document);
    if (!info) return;
    const { host, root } = makeHost('rb-save');
    const row = h('div.save');
    root.append(row);
    let state = null;
    let busy = false;

    const saved = () => state.items.find((i) => i.type === 'game' && (i.universeId === info.universeId || i.placeId === info.placeId));
    const save = async (parentId = null) => {
      if (busy) return null;
      busy = true;
      const reply = await RB.act(root, 'save', { game: info, parentId });
      busy = false;
      return reply;
    };

    function draw() {
      if (!state) return;
      const item = saved();
      const folder = item?.parentId && state.items.find((i) => i.id === item.parentId);
      const side = h('button.btn.side', { title: 'Folder and note', 'aria-label': 'Folder and note', 'aria-haspopup': 'menu', onclick: () => {
        const now = saved();
        RB.menu(root, side, [
          now && { label: now.note ? 'Edit note' : 'Add a note', icon: 'note', run: () => RB.noteDialog(root, now) },
          now && '-',
          ...RB.folderChoices(state.items, {
            current: now ? now.parentId : undefined,
            pick: async (parentId) => {
              if (now) await RB.act(root, 'place', { ids: [now.id], parentId });
              else await save(parentId);
            },
            create: () => RB.folderDialog(root, { ids: now ? [now.id] : [] }, async (id) => {
              if (!now) await save(id);
            }),
          }),
        ]);
      } }, icon('down'));
      const focused = root.activeElement?.classList.contains('main');
      const main = h(`button.btn.main${item ? '.on' : ''}`, { 'aria-pressed': String(!!item), onclick: async () => {
        const now = saved();
        if (!now) await save();
        else await RB.act(root, 'remove', { ids: [now.id] }, 'Bookmark removed.');
      } }, icon(item ? 'bookmarkOn' : 'bookmark'), h('span', null, item ? (folder ? `Saved in ${folder.name}` : 'Bookmarked') : 'Bookmark'));
      row.replaceChildren(main, side);
      if (focused) main.focus();
    }

    keepIn(host, () => {
      const play = document.querySelector('#game-details-play-button-container');
      if (play) return (el) => play.after(el);
      const title = document.querySelector('.game-title-container');
      return title ? (el) => title.append(el) : null;
    });
    state = await RB.openStore(draw);
    draw();
    if (state.error) RB.toast(root, state.error);
  }

  // ---- Right-click a game link, and questions from the popup ----

  let messages = null;
  function say(text) {
    if (!messages) {
      messages = makeHost('rb-messages');
      document.body.append(messages.host);
    }
    RB.toast(messages.root, text);
  }

  async function saveLink(url) {
    const placeId = RB.placeIdFromUrl(url);
    if (!placeId) return say('That link is not a game.');
    say('Saving…');
    let info = null;
    try {
      const res = await fetch(`/games/${placeId}`, { signal: AbortSignal.timeout(15_000) });
      if (res.ok) info = gameFrom(new DOMParser().parseFromString(await res.text(), 'text/html'));
    } catch { /* Explained below. */ }
    if (!info) return say('Roblox did not answer, so that was not saved. Open the game and press Bookmark.');
    const reply = await RB.send('save', { game: info });
    say(!reply.ok ? reply.error : reply.already ? 'You already saved that one.' : `Bookmarked ${info.name}.`);
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (message.action === 'save-link') saveLink(message.url);
    if (message.action === 'which-game') reply(isGame ? gameFrom(document) : null);
  });

  const userId = document.querySelector('meta[name="user-data"]')?.dataset.userid;
  if (RB.digits(userId)) RB.send('user', { userId });

  if (isHome) home();
  else if (isGame) game();
})();
