# Roblox Bookmarker

A Chrome extension that keeps your favorite Roblox games at the top of your home page.

- **Save** with the Bookmark button under Play, or by right-clicking any game link.
- **Play** from the home page or from the toolbar popup.
- **See live numbers**: players, likes, and which games just updated.
- **Organize** with folders, pins, notes, drag and drop, sorting and search.
- **Keep everything**: saves as you type, undo, automatic backups, export and import, and sync through your browser account.

It has no server and no tracking. Bookmarks stay in your browser. With sync on, your browser also keeps a copy in your own browser account.

## Try it

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Press **Load unpacked** and choose the `extension` folder.

## How it is put together

| File | Job |
| --- | --- |
| `core.js` | The rules for bookmarks, folders, sorting and sync. No browser code. |
| `background.js` | The only code that saves. Changes run one at a time. Also fetches live numbers. |
| `library.js` | The list: a grid on the home page, rows in the popup. |
| `page.js` | Puts the list and the Bookmark button on Roblox. |
| `settings.js`, `ui.js`, `styles.js`, `icons.js` | Settings, menus and dialogs, looks, icons. |

`original-2.1` is the last version before the rewrite, recovered from the Chrome Web Store.

Adding a new website to `manifest.json` makes Chrome turn the extension off for everyone until they agree to it. Version 3.0 needs no new ones.

## Test

```
node --test tests/core.test.js
python tests/browser_test.py
```

The browser test needs Python with Playwright. It saves games with 2.1, updates to 3.0 in the same browser, and then uses every feature.

## Privacy

See the [privacy policy](PRIVACY.md).
