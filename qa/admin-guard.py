"""Unauthenticated visits to every admin route must end on /admin-login."""
import json
from playwright.sync_api import sync_playwright
ROUTES = ["/admin", "/admin-media", "/admin-upload", "/admin-videos", "/admin-content", "/admin-enquiries"]
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1280, "height": 800})
    ctx.add_init_script('globalThis.__QA_SCENARIO__="full"')
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    pg.route("**/api/**", lambda r: r.fulfill(status=401, json={"error": "unauthorised"}))
    for r in ROUTES:
        pg.goto(f"http://127.0.0.1:5299{r}", wait_until="load"); pg.wait_for_timeout(2500)
        url = pg.url.replace("http://127.0.0.1:5299", "")
        body = pg.inner_text("body")[:2000].lower()
        leaked = any(k in body for k in ["upload video", "enquiries", "media placements", "site content"]) and "sign in" not in body and "login" not in url
        ok = url.startswith("/admin-login") and not leaked
        bad += (not ok); print(("PASS" if ok else "FAIL"), r, "->", url)
    print("pageerrors:", errs or "none"); b.close()
print("ALL ADMIN ROUTES GUARDED" if not bad else f"{bad} UNGUARDED")
