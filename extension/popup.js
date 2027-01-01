(async () => {
  const { h, icon } = RB;
  const host = document.querySelector('rb-popup');
  const light = matchMedia('(prefers-color-scheme: light)');
  const follow = () => (host.dataset.theme = light.matches ? 'light' : 'dark');
  follow();
  light.addEventListener('change', follow);
  const root = RB.surface(host);

  // On a game page, saving it is one click away.
  let game = null;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    game = tab && (await chrome.tabs.sendMessage(tab.id, { action: 'which-game' }));
  } catch { /* Not a Roblox page. */ }

  const offer = h('div', { hidden: true, style: 'padding: 0 12px 8px' });
  const { state, search } = await RB.mountLibrary(root, { compact: true, intro: offer });
  if (game && !state.items.some((i) => i.universeId === game.universeId || i.placeId === game.placeId)) {
    const button = h('button.btn.primary', { style: 'width: 100%; min-width: 0', onclick: async () => {
      button.disabled = true;
      if (await RB.act(root, 'save', { game }, `Bookmarked ${game.name}.`)) offer.hidden = true;
      else button.disabled = false;
    } }, icon('bookmark'), h('span', { style: 'overflow: hidden; text-overflow: ellipsis' }, `Bookmark ${game.name}`));
    offer.append(button);
    offer.hidden = false;
  }
  search.focus();
})();
