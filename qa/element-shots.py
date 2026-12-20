"""Element screenshots after scrolling through the page (fires reveals).
usage: python3 qa/element-shots.py <scenario> <label> <WxH> <route> <sel1,sel2,...>"""
import json, sys
from playwright.sync_api import sync_playwright
scenario, label, size, route, sels = sys.argv[1:6]
w, h = map(int, size.split("x"))
P = {"homeHero": {"videoId": "fx-03", "enabled": True}, "homeShowcase": {"videoIds": ["fx-01","fx-04","fx-06","fx-08"], "enabled": True},
     "homeSecondary": {"videoId": "", "enabled": True}, "servicesHero": {"videoId": "fx-05", "enabled": True},
     "aboutFeature": {"videoId": "fx-02", "enabled": True}, "contactFeature": {"videoId": "fx-07", "enabled": True}}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": w, "height": h}, has_touch=w < 700, is_mobile=w < 700)
    ctx.add_init_script(f"globalThis.__QA_SCENARIO__ = {json.dumps(scenario)};")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.route("**/api/media-placements", lambda r: r.fulfill(json={"placements": P}))
    pg.route("**/api/content", lambda r: r.fulfill(status=404, json={}))
    pg.goto(f"http://127.0.0.1:5299{route}", wait_until="load"); pg.wait_for_timeout(2000)
    total = pg.evaluate("document.documentElement.scrollHeight"); y = 0
    while y < total:
        pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(300); y += int(h * 0.6)
    for sel in sels.split(","):
        loc = pg.locator(sel).first
        if loc.count() == 0: print("missing", sel); continue
        loc.scroll_into_view_if_needed(); pg.wait_for_timeout(1200)
        name = f"/tmp/shots/{label}-{sel.strip('.#').replace(' ','_')}-{w}.png"
        loc.screenshot(path=name); print(name, loc.bounding_box()["height"])
    print("pageerrors:", errs or "none"); b.close()
