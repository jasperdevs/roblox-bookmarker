// One stylesheet for the home page section, the game page button and the popup.
// It lives inside a shadow root, so Roblox's styles and these never mix.
(() => {
  const RB = (globalThis.RB ||= {});
  RB.css = `
:host {
  all: initial;
  display: block;
  font-family: "Builder Sans", "Helvetica Neue", Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 1.4;
  color: var(--text);
  /* Roblox's own colors, read from the page. The second value is used in the popup. */
  --text: var(--color-content-emphasis, #f7f7f8);
  --body: var(--color-content-default, #d5d7dd);
  --muted: var(--color-content-muted, #bcbec8);
  --bg: var(--color-surface-0, #121215);
  --pop: var(--color-surface-100, #191a1f);
  --field: var(--color-shift-200, rgba(208, 217, 251, .08));
  --surface: var(--color-action-standard-background, rgba(208, 217, 251, .12));
  --hover: var(--color-state-hover, rgba(208, 217, 251, .08));
  --line: var(--color-stroke-default, rgba(208, 217, 251, .12));
  --media: var(--color-over-media-0, rgba(18, 18, 21, .92));
  --accent: var(--color-action-emphasis-background, #335fff);
  --link: var(--color-content-link, #528bff);
  --danger: var(--color-action-alert-foreground, #f04433);
  --contrast: var(--color-system-contrast, #f7f7f8);
  --inverse: #202227;
  --scrim: var(--color-common-backdrop, rgba(10, 10, 14, .75));
  --shadow: 0 0 8px 0 rgba(0, 0, 0, .3);
  color-scheme: dark;
}
:host([data-theme="light"]) {
  --text: var(--color-content-emphasis, #202227);
  --body: var(--color-content-default, #494d5a);
  --muted: var(--color-content-muted, #6a6f81);
  --bg: var(--color-surface-0, #ffffff);
  --pop: var(--color-surface-100, #f7f7f8);
  --field: var(--color-shift-200, rgba(27, 37, 75, .08));
  --surface: var(--color-action-standard-background, rgba(27, 37, 75, .12));
  --hover: var(--color-state-hover, rgba(27, 37, 75, .08));
  --line: var(--color-stroke-default, rgba(27, 37, 75, .12));
  --media: var(--color-over-media-0, rgba(255, 255, 255, .92));
  --link: var(--color-content-link, #1446ff);
  --danger: var(--color-action-alert-foreground, #d91c15);
  --contrast: var(--color-system-contrast, #202227);
  --inverse: #f7f7f8;
  --scrim: var(--color-common-backdrop, rgba(10, 10, 14, .5));
  --shadow: 0 0 8px 0 rgba(0, 0, 0, .1);
  color-scheme: light;
}
:host([hidden]), [hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
button, input, textarea { font: inherit; color: inherit; }
button { border: 0; background: none; padding: 0; cursor: pointer; }
h2, h3, p { margin: 0; }
:focus-visible { outline: 2px solid var(--link); outline-offset: 2px; }
.icon { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; display: block; }
.i-play, .filled .icon { fill: currentColor; }

/* Buttons */
.btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 36px; padding: 0 12px; border-radius: 8px; background: var(--surface); font-size: 14px; line-height: 1; font-weight: 600; white-space: nowrap; }
.btn:not(:disabled):hover::after, .act:hover::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: var(--hover); pointer-events: none; }
.btn.primary { background: var(--accent); color: #f7f7f8; }
.btn.danger { color: var(--danger); }
.btn.square { width: 36px; padding: 0; }
.btn:disabled { opacity: .5; cursor: default; }

/* Header */
.head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; min-height: 36px; }
.crumbs { display: flex; align-items: center; gap: 4px; min-width: 0; flex: 1 1 200px; font-size: 20px; line-height: 28px; font-weight: 700; }
.crumb { padding: 4px 6px; margin-left: -6px; border-radius: 8px; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; }
button.crumb { color: var(--muted); }
button.crumb:hover { color: var(--text); background: var(--hover); }
.crumbs .icon { color: var(--muted); }
.crumbs .total { color: var(--muted); font-weight: 500; font-size: 14px; margin-left: 4px; }
.tools { display: flex; align-items: center; gap: 8px; }
.search { position: relative; display: flex; align-items: center; }
.search .icon { position: absolute; left: 10px; color: var(--muted); pointer-events: none; }
.search input { width: 220px; height: 36px; padding: 0 12px 0 36px; border: 1px solid var(--line); border-radius: 8px; background: var(--field); outline: none; }
.search input::placeholder, textarea::placeholder, .field::placeholder { color: var(--muted); opacity: 1; }
.search input:focus { border-color: var(--link); }
.search input::-webkit-search-cancel-button { filter: grayscale(1); }

/* Grid of games */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px 14px; }
.tile { position: relative; min-width: 0; border-radius: 8px; }
.tile > .open { display: block; width: 100%; text-align: left; color: inherit; text-decoration: none; border-radius: 8px; }
.cover { position: relative; aspect-ratio: 1; border-radius: 8px; overflow: hidden; background: var(--surface); }
.cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cover .letter { width: 100%; height: 100%; display: grid; place-items: center; font-size: 48px; font-weight: 700; color: var(--muted); }
.compact .cover .letter { font-size: 20px; }
.cover::after { content: ""; position: absolute; inset: 0; pointer-events: none; }
.tile:hover .cover::after, .tile:focus-within .cover::after { background: var(--hover); }
.name { margin: 6px 0 4px; font-weight: 700; font-size: 16px; line-height: 22.4px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.meta { display: flex; align-items: center; gap: 12px; color: var(--body); font-size: 12px; line-height: 18px; font-weight: 500; white-space: nowrap; overflow: hidden; }
.meta span { display: inline-flex; align-items: center; gap: 3px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.meta .icon { width: 16px; height: 16px; padding: 1px; color: var(--muted); }
.note { margin-top: 2px; color: var(--muted); font-size: 12px; line-height: 18px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.badge { position: absolute; left: 8px; bottom: 8px; height: 24px; padding: 0 8px; border-radius: 999px; background: var(--media); color: var(--text); font-size: 12px; line-height: 24px; font-weight: 600; z-index: 1; }
.pinned { position: absolute; top: 8px; left: 8px; width: 28px; height: 28px; border-radius: 999px; background: var(--media); color: var(--text); display: grid; place-items: center; z-index: 1; }
.pinned .icon { width: 15px; height: 15px; fill: currentColor; }
.act { position: absolute; z-index: 2; width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; background: var(--media); color: var(--text); opacity: 0; transition: opacity .12s; text-decoration: none; }
.tile:hover .act, .tile:focus-within .act, .act[aria-expanded="true"] { opacity: 1; }
.act.more { top: 8px; right: 8px; }
.act.play { right: 8px; top: calc(100cqw - 40px); background: var(--accent); color: #f7f7f8; }
.act.play .icon { width: 17px; height: 17px; }
.grid .tile { container-type: inline-size; }

/* Folders show what is inside them */
.folder .cover { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 6px; padding: 10px; }
.folder .cover img, .folder .cover i { width: 100%; height: 100%; min-height: 0; border-radius: 4px; background: var(--surface); display: block; }
.folder .cover.none { display: grid; grid-template: 1fr / 1fr; place-items: center; color: var(--muted); }
.folder .cover.none .icon { width: 40px; height: 40px; stroke-width: 1.5; }

/* Dragging and selecting */
.tile.dragging { opacity: .4; }
.tile.into .cover { box-shadow: 0 0 0 3px var(--link); }
.tile.before::before, .tile.after::before { content: ""; position: absolute; top: 0; height: 100cqw; width: 4px; border-radius: 2px; background: var(--link); z-index: 3; }
.tile.before::before { left: -9px; }
.tile.after::before { right: -9px; }
.crumb.into { background: var(--accent); color: #fff; }
.tick { position: absolute; top: 8px; right: 8px; width: 26px; height: 26px; border-radius: 7px; border: 2px solid #fff; background: rgba(12, 12, 16, .6); color: transparent; display: grid; place-items: center; z-index: 2; pointer-events: none; }
.tile[aria-selected="true"] .tick { background: var(--accent); color: #fff; }
.tile[aria-selected="true"] .cover { box-shadow: 0 0 0 3px var(--accent); }
.selecting .act { display: none; }

.foot { display: flex; justify-content: center; margin-top: 14px; }
.empty { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 24px; border-radius: 8px; background: var(--color-shift-100, var(--field)); }
.empty strong { font-size: 16px; }
.empty p { color: var(--body); max-width: 60ch; }
.empty .btn { margin-top: 12px; }

/* Menus, dialogs and messages sit above everything on the page */
.menu { position: fixed; inset: auto; margin: 0; padding: 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--pop); color: var(--text); box-shadow: var(--shadow); min-width: 200px; max-width: 300px; max-height: min(420px, calc(100vh - 16px)); overflow-y: auto; }
.menu button, .menu a { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 40px; padding: 8px; border-radius: 8px; text-align: left; color: inherit; text-decoration: none; }
.menu :is(button, a):hover, .menu :is(button, a):focus-visible { background: var(--hover); outline: none; }
.menu .icon { color: var(--muted); }
.menu .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.menu .danger, .menu .danger .icon { color: var(--danger); }
.menu hr { border: 0; border-top: 1px solid var(--line); margin: 6px 4px; }
.menu .on .icon.i-check { color: var(--link); }

dialog { border: 1px solid var(--line); border-radius: 16px; padding: 0; background: var(--pop); color: var(--text); box-shadow: var(--shadow); width: min(460px, calc(100vw - 24px)); max-height: min(680px, calc(100vh - 24px)); overflow: hidden; }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgba(10, 10, 14, .7); }
.d-head { display: flex; align-items: center; gap: 12px; padding: 16px 16px 12px 20px; }
.d-head h2 { flex: 1; font-size: 20px; line-height: 28px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.d-head .btn { background: none; }
.d-body { padding: 0 20px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; }
.d-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.d-foot .status { flex: 1; color: var(--muted); font-size: 13px; }
.field { width: 100%; height: 40px; padding: 0 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--field); outline: none; }
textarea.field { height: auto; min-height: 140px; padding: 10px 12px; resize: vertical; line-height: 1.45; }
.field:focus { border-color: var(--link); }
.row { display: flex; gap: 8px; align-items: center; }
.emoji { width: 40px; height: 40px; flex: none; font-size: 20px; border: 1px solid var(--line); border-radius: 8px; display: grid; place-items: center; background: var(--field); }
.emojis { display: grid; grid-template-columns: repeat(auto-fill, minmax(36px, 1fr)); gap: 2px; max-height: 200px; overflow-y: auto; }
.emojis button { height: 36px; font-size: 20px; border-radius: 7px; }
.emojis button:hover { background: var(--hover); }

.group { display: flex; flex-direction: column; gap: 2px; }
.group h3 { font-size: 13px; font-weight: 600; color: var(--muted); margin: 8px 0 4px; }
.setting { display: flex; align-items: center; gap: 16px; padding: 8px 0; cursor: pointer; }
.setting .what { flex: 1; min-width: 0; }
.setting .what b { display: block; font-weight: 600; }
.setting .what small { display: block; color: var(--muted); font-size: 13px; }
.setting .btn { flex: none; }
.setting input { appearance: none; flex: none; width: 42px; height: 24px; margin: 0; border-radius: 12px; background: rgba(128, 136, 160, .5); position: relative; cursor: pointer; transition: background-color .15s; }
.setting input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform .15s; }
.setting input:checked { background: var(--accent); }
.setting input:checked::after { transform: translateX(18px); }
.problem { color: var(--danger); }

.toast { position: fixed; inset: auto auto 24px 50%; transform: translateX(-50%); margin: 0; padding: 8px 8px 8px 16px; border: 0; border-radius: 8px; background: var(--contrast); color: var(--inverse); font-size: 14px; font-weight: 500; box-shadow: var(--shadow); align-items: center; gap: 12px; max-width: min(520px, calc(100vw - 24px)); min-height: 48px; }
.toast:popover-open { display: flex; }
.toast .btn { height: 32px; background: rgba(128, 136, 160, .22); color: inherit; }

/* Popup: the same list as compact rows */
.compact .head { position: sticky; top: 0; z-index: 5; background: var(--bg); margin: 0; padding: 12px 12px 8px; gap: 8px; }
.compact .tools { order: -1; width: 100%; }
.compact .search { flex: 1; }
.compact .search input { width: 100%; }
.compact .crumbs { font-size: 16px; }
.compact .grid { display: flex; flex-direction: column; gap: 0; padding: 0 6px 8px; }
.compact .tile { container-type: normal; }
.compact .tile > .open { display: grid; grid-template-columns: 48px 1fr; column-gap: 12px; align-content: center; padding: 6px 84px 6px 6px; min-height: 60px; border-radius: 8px; }
.compact .tile:hover > .open, .compact .tile:focus-within > .open { background: var(--hover); }
.compact .cover { width: 48px; height: 48px; border-radius: 8px; grid-row: 1 / span 3; align-self: center; }
.compact .tile:hover .cover::after, .compact .tile:focus-within .cover::after { background: transparent; }
.compact .name { margin: 0; align-self: end; -webkit-line-clamp: 1; }
.compact .meta { margin: 2px 0 0; align-self: start; }
.compact .note { display: none; }
.compact .badge { display: none; }
.compact .pinned { top: 8px; left: 8px; width: 20px; height: 20px; border-radius: 6px; }
.compact .pinned .icon { width: 12px; height: 12px; }
.compact .act { top: 50%; transform: translateY(-50%); }
.compact .act.play { right: 46px; top: 50%; opacity: 1; }
.compact .act.more { top: 50%; right: 8px; background: transparent; color: var(--muted); opacity: 1; }
.compact .act.more:hover { background: var(--hover); color: var(--text); }
.compact .folder .cover { gap: 2px; padding: 4px; }
.compact .folder .cover :is(img, i) { border-radius: 3px; }
.compact .folder .cover.none .icon { width: 22px; height: 22px; stroke-width: 2; }
.compact .tick { top: 50%; right: 16px; transform: translateY(-50%); border-color: var(--muted); background: transparent; }
.compact .tile[aria-selected="true"] .cover { box-shadow: none; }
.compact .tile.before::before, .compact .tile.after::before { left: 6px; right: 6px; width: auto; height: 3px; top: -1px; }
.compact .tile.after::before { top: auto; bottom: -1px; }
.compact .empty { margin: 4px 12px 12px; }

/* Game page */
.save { display: flex; gap: 2px; margin-top: 8px; }
.save .btn { height: 48px; font-size: 16px; }
.save .main { flex: 1; min-width: 0; border-radius: 8px 2px 2px 8px; }
.save .main span { overflow: hidden; text-overflow: ellipsis; }
.save .side { width: 48px; border-radius: 2px 8px 8px 2px; }
.save .on .icon { fill: currentColor; color: var(--link); }

@media (max-width: 640px) { .tools { width: 100%; } .search { flex: 1; } .search input { width: 100%; } .sort-name { display: none; } }
@media (hover: none) { .act { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;
})();
