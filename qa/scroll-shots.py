"""Viewport screenshots at chosen progress through a section.
usage: python3 qa/scroll-shots.py <scenario> <label> <WxH> <css-selector> <p1,p2,...> [--reduced]"""
import json, sys
from playwright.sync_api import sync_playwright
scenario, label, size, sel, ps = sys.argv[1:6]
w, h = map(int, size.split("x")); reduced = "--reduced" in sys.argv
P = {"homeHero": {"videoId": "fx-03", "enabled": True}, "homeShowcase": {"videoIds": ["fx-01","fx-04","fx-06","fx-08"], "enabled": True},
     "homeSecondary": {"videoId": "", "enabled": True}, "servicesHero": {"videoId": "fx-05", "enabled": True},
     "aboutFeature": {"videoId": "fx-02", "enabled": True}, "contactFeature": {"videoId": "fx-07", "enabled": True}}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce" if reduced else "no-preference", has_touch=w < 700, is_mobile=w < 700)
    ctx.add_init_script(f"globalThis.__QA_SCENARIO__ = {json.dumps(scenario)};")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.route("**/api/media-placements", lambda r: r.fulfill(json={"placements": P}))
    pg.route("**/api/content", lambda r: r.fulfill(status=404, json={}))
    pg.goto("http://127.0.0.1:5299/", wait_until="load"); pg.wait_for_timeout(2500)
    box = pg.evaluate("""(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {top:r.top+scrollY, h:r.height}}""", sel)
    if not box: print("selector not found:", sel); sys.exit(1)
    print("section", box)
    for frac in [float(x) for x in ps.split(",")]:
        y = box["top"] + (box["h"] - h) * frac if box["h"] > h else box["top"] - 60
        pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(1400)
        name = f"/tmp/shots/{label}-{sel.strip('.#')}-{int(frac*100):03d}-{w}.png"
        pg.screenshot(path=name); print(name)
    print("pageerrors:", errs or "none")
    b.close()
