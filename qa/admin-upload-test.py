"""End-to-end admin upload test with mocked network (Publitio, Vimeo tus, Firestore stub).
Proves what the admin UI would SAVE and that the film then appears on the public Work page.
Does NOT prove real Publitio/Vimeo/Firestore behaviour."""
import hashlib, json, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from common import placements

MEDIA = Path(__file__).parent / "public" / "qa-media"
fails = []
def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))
    if not cond: fails.append(name)

def new_page(p, w=1280, h=900):
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width": w, "height": h})
    ctx.add_init_script('globalThis.__QA_SCENARIO__="full"; globalThis.__QA_ADMIN__=true;')
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
    pg.route("**/api/media-placements", lambda r: r.fulfill(json={"placements": placements()}))
    pg.route("**/api/content", lambda r: r.fulfill(status=404, json={}))
    pg.route("**/api/**", lambda r: r.fallback())
    return b, pg, errs

def pick(pg, name, data, mime="video/webm"):
    pg.set_input_files('input[type=file]', {"name": name, "mimeType": mime, "buffer": data})
    pg.wait_for_selector(".queue-card", timeout=20000); pg.wait_for_timeout(1500)

def spa_goto(pg, path):
    """Client-side navigation (keeps the stub's in-memory Firestore) via the History API."""
    pg.evaluate("(p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }", path)
    pg.wait_for_timeout(2500)

def writes(pg): return pg.evaluate("globalThis.__QA_WRITES__ || []")

with sync_playwright() as p:
    portrait = (MEDIA / "vf-005.webm").read_bytes()

    # ---- A: small portrait film -> Publitio, matched from the library by filename
    b, pg, errs = new_page(p)
    pub_calls = []
    def publitio(route):
        pub_calls.append(route.request.headers.get("authorization"))
        route.fulfill(json={"success": True, "id": "pub-qa-1", "platform": "publitio", "url": "/qa-media/vf-005.webm", "thumbnail": ""})
    pg.route("**/api/uploadPublitio", publitio)
    pg.goto("http://127.0.0.1:5299/admin-upload"); pg.wait_for_timeout(1500)
    check("A0 admin page renders for an admin session", pg.locator("input[type=file]").count() == 1)
    pick(pg, "Celebrationsng.mp4", portrait)
    check("A1 title prefilled from library", pg.input_value('input[placeholder="Video title"]') == "Celebrations — Four Fridays")
    check("A2 client prefilled", pg.input_value('input[aria-label="Client or brand"]') == "Celebrations")
    check("A3 category prefilled", pg.locator(".queue-card select").first.input_value() == "Commercial")
    check("A4 measured as Vertical (360x640)", pg.locator('input[name^="orientation-"][checked], .chip.is-on:has-text("Vertical")').count() >= 1 and "360x640" in pg.inner_text(".queue-extras"))
    dims = pg.evaluate("""() => new Promise(res => { const i = document.querySelector('.queue-card__thumb img'); const f=()=>res({w:i.naturalWidth,h:i.naturalHeight,src:i.src.slice(0,22)}); i.complete?f():i.onload=f; })""")
    check("A5 poster is a JPEG that keeps the portrait shape", dims["src"].startswith("data:image/jpeg") and dims["h"] > dims["w"], str(dims))
    check("A6 'Show on' defaults include Work", pg.locator('.chip.is-on:has-text("Work archive")').count() == 1)
    check("A7 route hint says direct upload", "directly to Publitio" in pg.inner_text(".queue-extras__route"))
    pg.fill('input[placeholder="Video title"]', "QA Upload Test — Portrait")
    pg.get_by_role("button", name=re.compile(r"Sync \d+ to Big Day")).click()
    pg.wait_for_function("(globalThis.__QA_WRITES__||[]).length>=1", timeout=30000)
    w = writes(pg)[0]
    check("A8 request carried the admin bearer token", pub_calls and pub_calls[0] == "Bearer qa-token")
    check("A9 saved doc: shape + client + status",
          w["orientation"] == "portrait" and w["width"] == 360 and w["height"] == 640 and w["client"] == "Celebrations" and w["status"] == "active",
          json.dumps({k: w.get(k) for k in ("orientation", "width", "height", "client", "status")}))
    check("A10 saved doc: accent, library key, platform, poster",
          w["accent"] == "#f23535" and w["libraryKey"] == "VF-005" and w["platform"] == "publitio" and str(w["thumbnail"]).startswith("data:image/jpeg"))
    check("A11 saved doc is visible on Work", w["pageVisibility"]["work"] is True)
    pg.wait_for_timeout(1500)
    spa_goto(pg, "/work")
    pg.get_by_role("button", name="Load more films").click() if pg.get_by_role("button", name=re.compile("Load more")).count() else None
    pg.wait_for_timeout(500)
    card = pg.locator('.work-card:has-text("QA Upload Test — Portrait")')
    check("A12 the published film appears on the public Work page", card.count() == 1)
    check("A13 ...inside the Vertical group at 9:16", card.count() == 1 and pg.locator('.work-grid--portrait .work-card:has-text("QA Upload Test")').count() == 1)
    check("A14 no page errors", not errs, str(errs))
    b.close()

    # ---- B: 101 MB file -> Vimeo tus in chunks, with an injected failure
    b, pg, errs = new_page(p)
    big = portrait + b"\0" * (101 * 1024 * 1024 - len(portrait))
    state = {"offset": 0, "patches": 0, "failed_once": False, "data": bytearray()}
    CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*",
            "Access-Control-Expose-Headers": "Upload-Offset, Tus-Resumable", "Tus-Resumable": "1.0.0"}
    def tus(route):
        r = route.request
        if r.method == "OPTIONS": return route.fulfill(status=204, headers=CORS)
        if r.method == "HEAD": return route.fulfill(status=200, headers={**CORS, "Upload-Offset": str(state["offset"])})
        state["patches"] += 1
        claimed = int(r.headers.get("upload-offset", "-1"))
        if state["patches"] == 4 and not state["failed_once"]:
            state["failed_once"] = True
            return route.fulfill(status=500, headers=CORS)
        if claimed != state["offset"]: return route.fulfill(status=409, headers=CORS)
        state["data"] += r.post_data_buffer; state["offset"] = len(state["data"])
        return route.fulfill(status=204, headers={**CORS, "Upload-Offset": str(state["offset"])})
    pg.route("https://qa-tus.invalid/**", tus)
    pg.route("**/api/uploadVimeo", lambda r: r.fulfill(json={"uploadUrl": "https://qa-tus.invalid/upload/1", "vimeoId": "999001"}))
    pg.goto("http://127.0.0.1:5299/admin-upload"); pg.wait_for_timeout(1200)
    import os; os.makedirs("/tmp/qa-big", exist_ok=True); big_path = "/tmp/qa-big/Zidex Tech.mp4"; open(big_path, "wb").write(big)
    pg.set_input_files('input[type=file]', big_path); pg.wait_for_selector(".queue-card", timeout=60000); pg.wait_for_timeout(2500)
    check("B1 library prefill works for a large file", pg.input_value('input[placeholder="Video title"]') == "Zidex Technologies — HydroSync")
    check("B2 route hint says Vimeo, resumable", "Vimeo" in pg.inner_text(".queue-extras__route") and "chunks" in pg.inner_text(".queue-extras__route"))
    # The fixtures already contain Zidex, so the form's duplicate guard would (rightly) refuse a second copy.
    pg.fill('input[placeholder="Video title"]', "QA Large Film via Vimeo")
    pg.get_by_role("button", name=re.compile(r"Sync \d+ to Big Day")).click()
    pg.wait_for_function("(globalThis.__QA_WRITES__||[]).length>=1", timeout=120000)
    w = writes(pg)[0]
    check("B3 file arrived byte-identical despite a failed chunk", hashlib.sha256(bytes(state["data"])).hexdigest() == hashlib.sha256(big).hexdigest(),
          f"received {len(state['data'])} of {len(big)}")
    check("B4 the failure really happened and the upload resumed", state["failed_once"] and state["patches"] == 14, f"patches={state['patches']}")
    check("B5 saved doc points at Vimeo", w["platform"] == "vimeo" and w["resourceId"] == "999001" and w["url"].endswith("999001"))
    check("B6 no page errors", not errs, str(errs))
    b.close()

    # ---- C: draft stays hidden; D: duplicate is blocked; E: empty ticks warn
    b, pg, errs = new_page(p)
    pg.route("**/api/uploadPublitio", lambda r: r.fulfill(json={"success": True, "id": "pub-qa-2", "platform": "publitio", "url": "/qa-media/vf-005.webm", "thumbnail": ""}))
    pg.goto("http://127.0.0.1:5299/admin-upload"); pg.wait_for_timeout(1200)
    pick(pg, "Baby Diary Insta.mp4", (MEDIA / "vf-004.webm").read_bytes())
    pg.locator('.queue-extras .chip:has-text("Draft (hidden)")').click()
    for label in ["Work archive"]:
        pg.locator(f'.queue-extras .chip:has-text("{label}")').click()
    pg.locator('.queue-extras .chip:has-text("Published")').first.click()
    check("E1 published + nothing ticked shows the legacy-visibility warning", "still appears on Home and Work" in pg.inner_text(".queue-extras"))
    pg.locator('.queue-extras .chip:has-text("Draft (hidden)")').click()
    pg.fill('input[placeholder="Video title"]', "QA Draft Film")
    pg.get_by_role("button", name=re.compile(r"Sync \d+ to Big Day")).click()
    pg.wait_for_function("(globalThis.__QA_WRITES__||[]).length>=1", timeout=30000)
    check("C1 draft is saved with status=draft", writes(pg)[0]["status"] == "draft")
    pg.wait_for_timeout(1200)
    spa_goto(pg, "/work")
    check("C2 the draft does NOT appear on the public Work page", pg.locator('.work-card:has-text("QA Draft Film")').count() == 0)
    b.close()

    b, pg, errs = new_page(p)
    pg.goto("http://127.0.0.1:5299/admin-upload"); pg.wait_for_timeout(1200)
    pick(pg, "VIDEO AD 4.mp4", (MEDIA / "vf-011.webm").read_bytes())
    check("D1 duplicate is flagged on the card", "Duplicate of VF-010" in pg.inner_text(".queue-card"))
    pg.locator(".queue-card select").first.select_option("Promotional Video")
    pg.get_by_role("button", name=re.compile(r"Sync \d+ to Big Day")).click(); pg.wait_for_timeout(1500)
    check("D2 publishing the duplicate is refused", "duplicate of VF-010" in pg.inner_text("body") and len(writes(pg)) == 0)
    b.close()

print("\nALL ADMIN UPLOAD CHECKS PASSED" if not fails else f"\n{len(fails)} FAILED: {fails}")
sys.exit(1 if fails else 0)
