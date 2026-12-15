"""Simplified work mode: big button, Í dag totals, Afturkalla before send,
Upplýsingar panel, ⋯ menu split, Lokið with confirmation."""
import json, re, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:4173/"
PROJ = [{"id": 301, "name": "Bónus Test", "region": "Suðurland", "subRegion": "", "assignedCars": ["Sprinter"],
         "client": "", "notes": "Byrja við innkeyrslu", "finished": False, "onHold": False, "drawings": [],
         "contacts": [], "checklist": [], "projectType": "oneoff",
         "locations": [{"id": 302, "name": "Bónus Test", "workItems": [], "address": "Smáratorg 1", "_auto": True}]}]
posts, saved = [], []
def handle(route, req):
    if req.method == "GET":
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(PROJ) if "getProjects" in req.url else "[]")
    d = json.loads(req.post_data or "{}"); posts.append(d)
    return route.fulfill(status=200, body="ok")
results = []
def check(n, c, d=""):
    results.append(bool(c)); print(("PASS " if c else "FAIL ") + n + (f"  [{d}]" if d else ""))
logs = lambda: [p["row"] for p in posts if p.get("type") == "log"]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    ctx.route("**/script.google.com/**", handle)
    ctx.add_init_script("""if (!sessionStorage.getItem('s')) { localStorage.clear(); localStorage.setItem('rml_auth','1');
      localStorage.setItem('rml_workmode','301'); localStorage.setItem('rml_fav_person','Jón'); localStorage.setItem('rml_undo_ms','2000');
      sessionStorage.setItem('s','1'); }""")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("dialog", lambda d: d.accept())
    pg.goto(URL); pg.wait_for_timeout(1200)

    def log(name, amount):
        pg.get_by_role("button", name="+ Skrá vinnu").click()
        pg.get_by_role("button", name=re.compile("^" + name)).first.click()
        pg.locator("input[inputmode=decimal]").fill(str(amount))
        pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(200)

    big = pg.get_by_role("button", name="+ Skrá vinnu")
    box = big.bounding_box()
    check("big button sits at the bottom of the screen", box and box["y"] > 700 and box["height"] >= 56, str(box))
    check("notes hidden until Upplýsingar", pg.get_by_text("Byrja við innkeyrslu").count() == 0)
    check("Lokið not in the header", pg.get_by_role("button", name="✓ Lokið").count() == 0)

    log("Bílastæðalínur", 120)
    check("toast with Afturkalla", pg.get_by_role("button", name="Afturkalla").count() > 0 and pg.get_by_text("✓ Bílastæðalínur: 120 m").count() > 0)
    check("held: not sent during undo window", len(logs()) == 0)
    pg.wait_for_timeout(2600)
    check("sent after the undo window", len(logs()) == 1 and logs()[0][6] == "Bílastæðalínur: 120 m")

    log("Blár ferningur", 4)
    pg.get_by_role("button", name="Afturkalla").click(); pg.wait_for_timeout(2600)
    check("Afturkalla: never reaches the sheet", len(logs()) == 1)
    check("Afturkalla: gone from the list", pg.get_by_text("Allar skráningar (1)").count() > 0)

    log("Bílastæðalínur", 30); log("Blár ferningur", 3)
    check("Í dag totals", pg.get_by_text("150 m · 3 stk").count() > 0)
    pg.wait_for_timeout(2600)

    pg.get_by_role("button", name=re.compile("^Upplýsingar")).click()
    check("Upplýsingar shows notes and Rata", pg.get_by_text("Byrja við innkeyrslu").count() > 0 and pg.get_by_role("button", name="Rata").count() > 0)
    pg.get_by_role("button", name="Meira").click()
    pg.get_by_placeholder("Nafn").fill("Bakvið"); pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(200)
    check("⋯ split: location chips above the button", pg.get_by_role("button", name="Bakvið").count() > 0)
    log("Bílastæðalínur", 10)
    pg.wait_for_timeout(2600)
    check("logs go to the chosen location", logs()[-1][4] == "Bakvið", str(logs()[-1][4]))

    pg.get_by_role("button", name="✓ Ljúka verkefni").click()
    check("Lokið asks first", pg.get_by_text("Ertu viss?").count() > 0)
    pg.get_by_role("button", name="Nei").click()
    check("Nei keeps it open", pg.get_by_role("button", name="✓ Ljúka verkefni").count() > 0)
    pg.screenshot(path="tests/workmode.png", full_page=True)
    check("no JS errors", not errs, "; ".join(errs)[:200])
    b.close()
print(f"\n{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)
