"""Puts our tiles next to Roblox's own and lists every style that differs. Run: python tests/compare.py [light]"""
import pathlib, re, runpy, sys, tempfile
from playwright.sync_api import sync_playwright
src = (pathlib.Path(__file__).parent / "browser_test.py").read_text(encoding="utf8").split("checks = 0")[0]
ns = {"__file__": str(pathlib.Path(__file__).resolve().parent / "browser_test.py")}
exec(compile(src, "browser_test.py", "exec"), ns)
ns["theme"] = "light" if "light" in sys.argv else "dark"; ns["refused"].append("x")
import shutil; shutil.copytree(ns["ROOT"] / "extension", ns["EXT"])
PROPS = ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "color", "borderRadius", "height"]
with sync_playwright() as p:
    c = ns["start"](p); sw = c.service_workers[0] if c.service_workers else c.wait_for_event("serviceworker")
    sw.evaluate("async (gs) => { for (const g of gs.reverse()) await actions.save({game: {name: g.name, universeId: g.id, placeId: g.rootPlaceId}}); }", ns["DATA"]["games"][:6])
    g = c.new_page(); g.goto("https://www.roblox.com/home"); g.wait_for_timeout(2500)
    read = """(props) => { const r = document.querySelector('rb-bookmarks').shadowRoot, q = (a, b) => [r.querySelector(a), document.querySelector(b)];
      const pairs = { heading: q('.crumb', '.container-header h2'), picture: q('.tile .cover', '.game-card-thumb-container'), name: q('.tile .name', '.game-card-name'), stat: q('.tile .meta span', '.vote-percentage-label'), icon: q('.tile .meta .icon', '.icon-votes-gray') };
      return Object.entries(pairs).map(([k, els]) => [k, ...els.map(e => e && Object.fromEntries(props.map(p => [p, getComputedStyle(e)[p]])))]); }"""
    for name, ours, theirs in g.evaluate(read, PROPS):
        print(name, {k: (ours[k], theirs[k]) for k in PROPS if ours[k] != theirs[k]} if theirs and ours else "MISSING")
    gap = g.evaluate("() => { const r = document.querySelector('rb-bookmarks').shadowRoot, y = (e, s) => e.querySelector(s).getBoundingClientRect(); const d = (e, a, b, c) => [y(e, b).top - y(e, a).bottom, (y(e, c).top + y(e, c).height / 2) - y(e, a).bottom].map(Math.round); return [d(r, '.cover', '.name', '.meta .icon'), d(document, '.game-card-thumb-container', '.game-card-name', '.icon-votes-gray')]; }")
    print("below the picture (ours, Roblox): name, icon", gap)
    out = ns["SHOTS"] / f"compare-{ns['theme']}.png"; g.set_viewport_size({"width": 1180, "height": 640}); g.wait_for_timeout(300); g.screenshot(path=out); print(out); c.close()
