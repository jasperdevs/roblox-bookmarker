"""Real browser test. Run: python tests/browser_test.py
Saves games with version 2.1, swaps in 3.0 in the same profile, then uses every feature.
Roblox pages and game data are saved copies of real answers, so the result never depends on Roblox."""
import hashlib, json, os, pathlib, re, shutil, sys, tempfile
os.environ["PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS"] = "1"  # lets the test answer the extension's own requests
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORK = pathlib.Path(tempfile.mkdtemp(prefix="rbtest"))
SHOTS = WORK / "shots"; SHOTS.mkdir()
EXT = WORK / "ext"
html = (ROOT / "tests/game-page.html").read_text(encoding="utf8")
html = re.sub(r"<script[\s\S]*?</script>", "", html)
html = re.sub(r'data-place-name="[^"]*"', 'data-place-name="[FREE 🎁] Blox Fruits"', html)
html = re.sub(r'(<h1 class="game-name"[^>]*?title=")[^"]*("[^>]*>)[^<]*', r'\1[FREE 🎁] Blox Fruits\2[FREE 🎁] Blox Fruits', html)
# The button Roblox's own script draws.
html = html.replace('id="game-details-play-button-container"', 'id="game-details-play-button-container" style="height:56px;background:#335fff;border-radius:8px"', 1)
GAMES = {"2753915549": ("994732206", "[FREE 🎁] Blox Fruits"), "4924922222": ("1686885941", "Brookhaven 🏡RP"), "920587237": ("383310974", "Adopt Me!"),
         "142823291": ("66654135", "Murder Mystery 2"), "286090429": ("111958650", "Arsenal"), "606849621": ("245662005", "Jailbreak"), "189707": ("65241", "Natural Disaster Survival"),
         "735030788": ("321778215", "Royale High"), "370731277": ("142100000", "<img src=x onerror=window.hacked=1>")}
theme = "dark"

def page_for(place):
    uid, name = GAMES[place]
    esc = name.replace("&", "&amp;").replace("<", "&lt;").replace('"', "&quot;")
    return html.replace("2753915549", place).replace("994732206", uid).replace("[FREE 🎁] Blox Fruits", esc)

def home_page():
    i = html.index('<div class="content" id="content"') if '<div class="content" id="content"' in html else html.index('id="content"') 
    head = html[:html.index('<body')]
    bg = "#121215" if theme == "dark" else "#fff"
    # Roblox's own tile markup and styles, to compare ours with.
    row = "".join(f'''<li class="list-item game-card game-tile"><div class="game-card-container"><a class="game-card-link" href="#"><span class="thumbnail-2d-container game-card-thumb-container"><img src="{next(i["imageUrl"] for i in DATA["icons"] if i["targetId"] == v["id"])}"></span><div class="game-card-name game-name-title">{v["name"]}</div><div class="game-card-info"><span class="info-label icon-votes-gray"></span><span class="info-label vote-percentage-label">92%</span><span class="info-label icon-playing-counts-gray"></span><span class="info-label playing-counts-label">{v["playing"] // 1000}K</span></div></a></div></li>''' for v in DATA["games"][:6])
    return f'''{head}<body class="rbx-body builder-font {theme}-theme" style="background:{bg}"><div class="content" id="content" style="max-width:1120px;margin:20px auto;padding:0 12px">
<div class="game-home-page-container"><div class="container-header"><h2>Continue</h2></div><ul class="hlist games game-cards game-tile-list">{row}</ul></div></div></body></html>'''

def serve(route):
    u = route.request.url
    m = re.match(r"https://www\.roblox\.com/(?:[a-z]{2}/)?(home|games/(\d+))", u)
    if not m: return route.fulfill(status=404, body="")
    route.fulfill(status=200, content_type="text/html; charset=utf-8", body=home_page() if m[1] == "home" else page_for(m[2]).replace("light-theme", f"{theme}-theme"))

DATA = json.loads((ROOT / "tests/roblox-data.json").read_text(encoding="utf8"))
refused = []
def api(route):
    u = route.request.url
    want = re.search(r"universeIds=([\d,]+)", u); want = want[1].split(",") if want else []
    if not refused:  # Roblox turns the first request away, as it really does when busy
        refused.append(u); return route.fulfill(status=429, body="{}")
    if "/votes" in u: data = [v for v in DATA["votes"] if str(v["id"]) in want]
    elif "/icons" in u: data = [v for v in DATA["icons"] if str(v["targetId"]) in want]
    elif "/favorite/" in u: data = [{"id": 5000 + n, "name": f"Favorite {n}", "rootPlace": {"id": 6000 + n}} for n in range(3)] + [{"id": 994732206, "name": "Blox Fruits", "rootPlace": {"id": 2753915549}}]
    else: data = [v for v in DATA["games"] if str(v["id"]) in want]
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": data, "nextPageCursor": None}))

# Roblox's pictures and styles are downloaded once and kept, so a slow server cannot stall the test.
CACHE = pathlib.Path(tempfile.gettempdir()) / "rb-test-files"; CACHE.mkdir(exist_ok=True)
def asset(route):
    f = CACHE / hashlib.sha256(route.request.url.encode()).hexdigest()
    if not f.exists():
        try:
            r = route.fetch(timeout=8000)
            if r.status != 200: return route.fulfill(status=r.status, body="")
            f.with_suffix(".type").write_text(r.headers.get("content-type", "")); part = f.with_suffix(f".{os.getpid()}"); part.write_bytes(r.body()); part.replace(f)
        except Exception: return route.abort()
    route.fulfill(status=200, content_type=f.with_suffix(".type").read_text(), headers={"access-control-allow-origin": "*"}, body=f.read_bytes())

def start(p):
    c = p.chromium.launch_persistent_context(str(WORK / "profile"), headless=True, channel="chromium", viewport={"width": 1280, "height": 900},
        args=[f"--disable-extensions-except={EXT}", f"--load-extension={EXT}"])
    c.route(re.compile(r"https://[a-z0-9.]+\.rbxcdn\.com/"), asset)
    c.route("https://www.roblox.com/**", serve)
    c.route(re.compile(r"https://(games|thumbnails)\.roblox\.com/"), api)
    return c

checks = 0
def ok(cond, what):
    global checks
    if not cond: raise AssertionError(what)
    checks += 1; print("ok  ", what, flush=True)

with sync_playwright() as p:
    shutil.copytree(ROOT / "original-2.1", EXT)
    c = start(p); g = c.new_page()
    for path in ["2753915549/a", "2753915549/a?from=home", "920587237/b"]:
        g.goto(f"https://www.roblox.com/games/{path}"); g.locator(".rbx-bookmark-btn").click(); g.wait_for_timeout(200)
    g.goto("https://www.roblox.com/home"); g.wait_for_timeout(600)
    ok(g.locator(".rbx-game-card").count() == 3, "version 2.1 saved one game twice (the old bug)")
    g.screenshot(path=SHOTS / "0-old.png"); c.close()

    shutil.rmtree(EXT); shutil.copytree(ROOT / "extension", EXT)
    c = start(p); errors = []
    sw = c.service_workers[0] if c.service_workers else c.wait_for_event("serviceworker")
    ext_id = sw.url.split("/")[2]
    g = c.new_page(); g.on("pageerror", lambda e: errors.append(str(e))); g.on("console", lambda m: errors.append(m.text) if m.type == "error" and "extension" in (m.location or {}).get("url", "") else None)
    stored = lambda: sw.evaluate("chrome.storage.local.get(['library','settings','backups','syncState','live','bookmarkedGames'])")
    names = lambda: g.locator("rb-bookmarks .tile .name").all_inner_texts()
    tile = lambda text: g.locator("rb-bookmarks .tile", has_text=text)
    def pick(t, label):
        t.hover(); t.locator(".more").click(); g.locator(".menu .label", has_text=label).first.click()

    g.goto("https://www.roblox.com/home"); expect(g.locator("rb-bookmarks .tile")).to_have_count(2)
    ok(len(stored()["bookmarkedGames"]) == 3, "upgrade: both games came over, old data still kept as a spare")
    expect(g.locator("rb-bookmarks .tile img")).to_have_count(2, timeout=15000)
    expect(tile("Blox Fruits")).to_contain_text("%", timeout=15000)
    ok(bool(refused) and "K" in tile("Blox Fruits").inner_text(), "live numbers show, even after Roblox turns a request away")

    for place in ["4924922222", "142823291", "286090429", "606849621", "189707", "735030788", "370731277"]:
        g.goto(f"https://www.roblox.com/games/{place}/x?y=1"); g.locator("rb-save .main").click(); expect(g.locator("rb-save .main")).to_have_text("Bookmarked")
    ok(True, "Bookmark button saves seven more games")
    g.goto("https://www.roblox.com/de/games/4924922222/anders"); expect(g.locator("rb-save .main")).to_have_text("Bookmarked")
    ok(True, "same game from a German link is already bookmarked")
    g.screenshot(path=SHOTS / "1-game-dark.png")
    g.reload(); expect(g.locator("rb-save .main")).to_have_text("Bookmarked"); ok(True, "still saved after a reload")
    g.evaluate("document.querySelector('rb-save').remove()"); expect(g.locator("rb-save .main")).to_be_visible(); ok(True, "button comes back if Roblox redraws the page")

    g.goto("https://www.roblox.com/home"); expect(g.locator("rb-bookmarks .foot button")).to_have_text("Show all 9") if g.locator("rb-bookmarks .foot button").count() else None
    g.wait_for_timeout(2500)
    ok(len(names()) == 9 and not g.evaluate("window.hacked"), "all nine show, and HTML in a game name stays text")
    g.screenshot(path=SHOTS / "2-home-dark.png")
    before = names()

    # Folder, drag in, drag out
    g.locator("rb-bookmarks .tools button").last.click(); g.locator(".menu .label", has_text="New folder").click()
    g.locator("dialog .emoji").click(); g.locator("dialog input").nth(1).fill("fire"); g.locator(".emojis button").first.click()
    g.screenshot(path=SHOTS / "3-folder-dialog.png")
    g.locator("dialog input").first.fill("Chill games"); g.keyboard.press("Enter"); expect(tile("Chill games")).to_have_count(1)
    for n in ["Adopt Me", "Brookhaven", "Royale"]:
        tile(n).first.drag_to(tile("Chill games")); expect(tile(n)).to_have_count(0)
    ok("3 games" in tile("Chill games").inner_text(), "drag games into a folder")
    g.wait_for_timeout(300); g.screenshot(path=SHOTS / "4-folder-tile.png")
    tile("Chill games").locator(".open").click(); expect(g.locator("rb-bookmarks .tile")).to_have_count(3)
    tile("Adopt Me").drag_to(g.locator("rb-bookmarks button.crumb", has_text="Bookmarks")); expect(g.locator("rb-bookmarks .tile")).to_have_count(2)
    ok(True, "drag a game back out of a folder")
    g.locator("rb-bookmarks button.crumb").click(); expect(tile("Adopt Me")).to_have_count(1)

    pick(tile("Murder"), "Move to folder"); g.locator(".menu .label", has_text="Chill games").click(); expect(tile("Murder")).to_have_count(0); g.locator(".toast button").click(); expect(tile("Murder")).to_have_count(1)
    ok(True, "move to a folder from the menu, and undo it")

    # Reorder
    games = [n for n in names() if "Chill" not in n]
    a = g.locator("rb-bookmarks .tile").nth(1); z = g.locator("rb-bookmarks .tile").nth(4); first = a.locator(".name").inner_text()
    bb = z.bounding_box(); a.drag_to(z, target_position={"x": bb["width"] - 10, "y": 60}); g.wait_for_timeout(400)
    ok([n for n in names() if "Chill" not in n].index(first) == 3, "drag to reorder")
    g.reload(); g.wait_for_timeout(800); ok([n for n in names() if "Chill" not in n].index(first) == 3, "the new order is saved")

    # Notes save without pressing anything
    pick(tile("Arsenal"), "Add a note"); g.locator("dialog textarea").fill("code: NEWYEAR"); expect(g.locator("dialog .status")).to_have_text("Saved")
    g.screenshot(path=SHOTS / "5-note.png"); g.locator("dialog textarea").type(" 2027"); g.keyboard.press("Escape"); g.wait_for_timeout(400)
    ok(any(i.get("note") == "code: NEWYEAR 2027" for i in stored()["library"]["items"]), "notes save while typing and when closed early")
    pick(tile("Jailbreak"), "Pin"); g.wait_for_timeout(300); ok("Jailbreak" in names()[1], "pinned game goes first")

    # Search, sort
    s = g.locator("rb-bookmarks input[type=search]"); s.fill("newyear"); expect(g.locator("rb-bookmarks .tile")).to_have_count(1); ok("Arsenal" in names()[0], "search finds notes")
    s.fill("chill royale"); expect(g.locator("rb-bookmarks .tile")).to_have_count(1); ok(True, "search finds games inside folders"); s.fill("")
    g.locator("rb-bookmarks .tools button").first.click(); g.screenshot(path=SHOTS / "6-sort.png"); g.locator(".menu .label", has_text="Name, A to Z").click(); g.wait_for_timeout(300)
    plain = [re.sub(r"\[[^\]]*\]|[^\w\s!<=>.]", "", n).strip().lower() for n in names()[2:]]
    print("     ", names()); ok("Jailbreak" in names()[1] and [x for x in plain if x[0].isalpha()] == sorted(x for x in plain if x[0].isalpha()), "sort by name keeps pins first")

    # Remove and undo
    n0 = len(names()); pick(tile("Murder"), "Remove"); expect(tile("Murder")).to_have_count(0); g.screenshot(path=SHOTS / "7-undo.png"); g.locator(".toast button").click(); expect(tile("Murder")).to_have_count(1)
    ok(len(names()) == n0, "undo brings a removed game back")

    # Select several
    g.locator("rb-bookmarks .tools button").last.click(); g.locator(".menu .label", has_text="Select games").click()
    tile("Murder").click(); tile("Arsenal").click(); g.screenshot(path=SHOTS / "8-select.png")
    g.locator("rb-bookmarks .tools button", has_text="Move").click(); g.locator(".menu .label", has_text="Chill games").click(); g.wait_for_timeout(400)
    ok("4 games" in tile("Chill games").inner_text(), "move several games at once")

    # Two tabs at once
    g2 = c.new_page(); g2.goto("https://www.roblox.com/home"); g2.wait_for_timeout(500)
    sw.evaluate("Promise.all(Array.from({length:20},(_, n)=>actions.save({game:{name:'Rush '+n,universeId:900+n,placeId:800+n}})))")
    g.wait_for_timeout(500); ok(sum(i["name"].startswith("Rush") for i in stored()["library"]["items"]) == 20, "twenty saves at the same moment all stick")
    ok(g2.locator("rb-bookmarks .tile", has_text="Rush 1").count() > 0 or "Show all" in g2.locator("rb-bookmarks .foot").inner_text(), "other tabs update by themselves"); g2.close()
    sw.evaluate("actions.remove({ids:Array.from({length:20},(_, n)=>'g'+(900+n))})"); g.wait_for_timeout(300)

    # Settings, export, import, backups
    g.locator("rb-bookmarks .tools button").last.click(); g.locator(".menu .label", has_text="Settings").click(); g.wait_for_timeout(300); g.screenshot(path=SHOTS / "9-settings.png")
    with g.expect_download() as d: g.locator("dialog button", has_text="Export").click()
    out = WORK / "export.json"; d.value.save_as(out); data = json.loads(out.read_text(encoding="utf8")); total = len(data["items"]); order = names()
    clear = g.locator("dialog .danger"); clear.click(); clear.click(); g.wait_for_timeout(400); ok(stored()["library"]["items"] == [], "delete all works, after asking twice")
    g.locator("dialog input[type=file]").set_input_files(out); g.wait_for_timeout(500); ok(len(stored()["library"]["items"]) == total, "import brings everything back from a file"); ok(names() == order, "and in the same order")
    sw.evaluate("actions.clear()"); g.wait_for_timeout(300); g.locator("dialog button", has_text="Restore").first.click(); g.wait_for_timeout(500)
    ok(len(stored()["library"]["items"]) == total, "a backup brings everything back")
    legacy = WORK / "legacy.json"; legacy.write_text(json.dumps([{"name": "Legacy", "url": "https://www.roblox.com/games/77/L", "placeId": "77", "universeId": "78"}]))
    g.locator("dialog input[type=file]").set_input_files(legacy); g.wait_for_timeout(400); ok(len(stored()["library"]["items"]) == total + 1, "files from version 2.1 still import")
    g.locator("dialog input[data-setting=tidyNames]").click(); g.keyboard.press("Escape"); g.wait_for_timeout(300); ok(any(n == "Blox Fruits" for n in names()), "short names work")

    # Favorites
    sw.evaluate("chrome.storage.local.set({userId:'156'})"); r = sw.evaluate("actions.favorites()"); print("     favorites:", r); ok(r.get("added") == 3, "Roblox favorites import")
    sw.evaluate("chrome.storage.local.get('library').then(d=>actions.removeFolder({id:d.library.items.find(i=>i.name==='Roblox favorites').id,withGames:true}))")

    # Sync storage
    g.wait_for_timeout(2500); sync = sw.evaluate("chrome.storage.sync.get(null)")
    have = sum(len(v["i"]) for v in sync.values()); ok(have == len(stored()["library"]["items"]) and stored()["syncState"]["ok"], "everything is in the synced copy")
    sw.evaluate("chrome.storage.local.remove(['library','bookmarkedGames']).then(()=>syncNow())"); g.wait_for_timeout(500); ok(len(stored()["library"]["items"]) == have, "a wiped computer gets everything back from sync")

    # Right-click saving
    sw.evaluate("chrome.tabs.query({}).then(ts=>Promise.all(ts.map(t=>chrome.tabs.sendMessage(t.id,{action:'save-link',url:'https://www.roblox.com/games/370731277/x'}).catch(()=>{}))))")
    expect(g.locator("rb-messages .toast")).to_contain_text("already saved"); ok(True, "right-click on a game link")

    # Popup
    q = c.new_page(); q.set_viewport_size({"width": 400, "height": 600}); q.emulate_media(color_scheme="dark"); q.on("pageerror", lambda e: errors.append("popup " + str(e)))
    q.goto(f"chrome-extension://{ext_id}/popup.html"); q.wait_for_timeout(1500); q.screenshot(path=SHOTS / "10-popup-dark.png"); ok(q.locator(".tile").count() > 4, "popup lists everything")
    q.locator(".tile", has_text="Jailbreak").locator(".more").click(); q.locator(".menu .label", has_text="note").click(); q.locator("dialog textarea").fill("closed right away"); q.goto("about:blank"); q.wait_for_timeout(500)
    ok(any(i.get("note") == "closed right away" for i in stored()["library"]["items"]), "a note survives closing the popup mid-word"); q.goto(f"chrome-extension://{ext_id}/popup.html"); q.wait_for_timeout(800)
    q.emulate_media(color_scheme="light"); q.wait_for_timeout(200); q.locator(".tile").nth(2).locator(".more").click(); q.screenshot(path=SHOTS / "11-popup-menu-light.png"); q.close()

    # Light theme, narrow window
    theme = "light"; g.goto("https://www.roblox.com/home"); g.wait_for_timeout(1200); tile("Blox Fruits").hover(); g.wait_for_timeout(200); g.screenshot(path=SHOTS / "12-home-light.png")
    g.set_viewport_size({"width": 480, "height": 900}); g.wait_for_timeout(500); g.screenshot(path=SHOTS / "13-home-narrow.png")
    g.set_viewport_size({"width": 1280, "height": 900}); g.goto("https://www.roblox.com/games/2753915549/x"); g.wait_for_timeout(600); g.locator("rb-save .side").click(); g.wait_for_timeout(200); g.screenshot(path=SHOTS / "14-game-light.png")
    print("errors:", errors); ok(not errors, "no script errors")
    c.close()
print(f"\n{checks} checks passed. Pictures: {SHOTS}")
