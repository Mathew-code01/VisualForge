"""Screenshot driver for the QA harness.
usage: python3 qa/shoot.py <scenario> <label> <width>x<height> <route[,route...]> [--full] [--reduced]
"""
import json, sys, re
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 5299
scenario, label, size, routes = sys.argv[1:5]
full = "--full" in sys.argv
reduced = "--reduced" in sys.argv
w, h = map(int, size.split("x"))
out = Path("/tmp/shots"); out.mkdir(exist_ok=True)

# placements mirror qa/fixtures.js
PLACEMENTS = {
 "homeHero": {"videoId": "fx-03", "enabled": True},
 "homeShowcase": {"videoIds": ["fx-01","fx-04","fx-06","fx-08"], "enabled": True},
 "homeSecondary": {"videoId": "", "enabled": True},
 "servicesHero": {"videoId": "fx-05", "enabled": True},
 "aboutFeature": {"videoId": "fx-02", "enabled": True},
 "contactFeature": {"videoId": "fx-07", "enabled": True},
}
EMPTY = {k: ({"videoIds": [], "enabled": True} if k == "homeShowcase" else {"videoId": "", "enabled": True}) for k in PLACEMENTS}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce" if reduced else "no-preference",
                        has_touch=w < 700, is_mobile=w < 700)
    ctx.add_init_script(f"globalThis.__QA_SCENARIO__ = {json.dumps(scenario)};")
    page = ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(f"[{m.type}] {m.text[:200]}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: logs.append(f"[pageerror] {str(e)[:200]}"))
    page.on("requestfailed", lambda r: logs.append(f"[reqfail] {r.url[:90]}") if "localhost:3000" not in r.url else None)
    body = EMPTY if scenario == "empty" else PLACEMENTS
    page.route("**/api/media-placements", lambda r: r.fulfill(json={"placements": body}))
    page.route("**/api/content", lambda r: r.fulfill(status=404, json={}))
    page.route("**/player.vimeo.com/**", lambda r: r.abort())
    for route in routes.split(","):
        page.goto(f"http://127.0.0.1:{PORT}{route}", wait_until="load", timeout=30000)
        page.wait_for_timeout(2500)
        if full:  # scroll through so in-view reveals fire, then return to top
            total = page.evaluate("document.documentElement.scrollHeight")
            y = 0
            while y < total:
                page.evaluate(f"window.scrollTo(0,{y})"); page.wait_for_timeout(350); y += int(h*0.7)
            page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(900)
        name = re.sub(r"[^a-z0-9]+", "-", (route.strip("/") or "home").lower()).strip("-")
        path = out / f"{label}-{scenario}-{name}-{w}.png"
        page.screenshot(path=str(path), full_page=full)
        overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        print(f"{path.name} scrollH={page.evaluate('document.documentElement.scrollHeight')} hOverflow={overflow}")
    print("\n".join(sorted(set(logs))[:12]) or "(no console errors/warnings)")
    b.close()
