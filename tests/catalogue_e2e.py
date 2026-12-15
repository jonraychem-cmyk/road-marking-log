import re
"""Catalogue picker: regulars, search, groups, stars, counters, Annað, and
vörunúmer + unit landing at the end of each Log row."""
import json, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:4173/"
PROJ = [{
    "id": 211, "name": "Krónan Test", "region": "Suðurland", "subRegion": "Reykjavík",
    "assignedCars": ["Sprinter"], "client": "Krónan", "notes": "", "finished": False, "onHold": False,
    "drawings": [], "contacts": [], "checklist": [], "projectType": "oneoff",
    "locations": [{"id": 212, "name": "Krónan Test", "workItems": [], "address": "", "_auto": True}],
}]
posts = []

def handle(route, request):
    if request.method == "GET":
        body = json.dumps(PROJ) if "getProjects" in request.url else "[]"
        return route.fulfill(status=200, content_type="application/json", body=body)
    posts.append(json.loads(request.post_data or "{}"))
    return route.fulfill(status=200, body="ok")

results = []
def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail else ""))

def logs():
    return [p["row"] for p in posts if p.get("type") == "log"]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 900})
    ctx.route("**/script.google.com/**", handle)
    ctx.add_init_script("""
      if (!sessionStorage.getItem('seeded')) {
        localStorage.clear();
        localStorage.setItem('rml_auth','1'); localStorage.setItem('rml_undo_ms','0');
        localStorage.setItem('rml_workmode','211');
        localStorage.setItem('rml_worktypes', JSON.stringify(['Bílastæðalínur','Línumálun gamla']));
        sessionStorage.setItem('seeded','1');
      }
    """)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1200)

    open_picker = lambda: (pg.get_by_role("button", name="+ Skrá vinnu").first.click(), pg.wait_for_timeout(200))

    # 0. First open asks who you are; "Seinna" skips for now
    open_picker()
    check("first open shows setup", pg.get_by_text("Hvað gerir þú mest?").count() > 0)
    pg.get_by_role("button", name="Seinna").click(); pg.wait_for_timeout(100)
    pg.get_by_role("button", name="Hætta við").click()

    # 1. Regulars show, Bílastæðalínur logs hl10 in metres
    open_picker()
    for name in ["Bílastæðalínur", "Gular línur 10 cm", "Blár bakgrunnur heilmálun", "Hjólastólamerki", "Þríhyrningar"]:
        check(f"regular shown: {name}", pg.get_by_role("button", name=name).count() > 0)
    pg.get_by_role("button", name="Bílastæðalínur").first.click()
    check("amount screen shows catalogue name + code", pg.get_by_text("Hvítar línur 10 cm · hl10").count() > 0)
    pg.get_by_placeholder("t.d. 150").fill("120,5")
    pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(700)
    r = logs()[-1]
    check("log row: type and label", r[5] == "Bílastæðalínur" and r[6] == "Bílastæðalínur: 120,5 m", f"{r[5]} | {r[6]}")
    check("log row: vörunúmer at the end", r[9] == "hl10", str(r[9:]))
    check("log row: unit at the end", r[10] == "m")
    check("log row: quantity is a real number", r[7] == 120.5 and isinstance(r[7], float), repr(r[7]))
    check("log row: old columns unchanged", r[1] == "Krónan Test" and r[4] == "Krónan Test" and len(r) == 11)

    # 2. Search by code finds both methods of the same marking
    open_picker()
    pg.get_by_placeholder("Leita… nafn eða vörunúmer").fill("hjólastól")
    pg.wait_for_timeout(200)
    check("search: finds painted hjst", pg.get_by_text("hjst").count() > 0)
    check("search: finds premark EFTL10911", pg.get_by_text("EFTL10911").count() > 0)
    pg.get_by_placeholder("Leita… nafn eða vörunúmer").fill("EFTL10911")
    pg.wait_for_timeout(200)
    pg.locator("button:has-text('Hjólastólamerki')").first.click()
    pg.get_by_placeholder("t.d. 4").fill("3")
    pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(700)
    r = logs()[-1]
    check("premark logged with its own code", r[9] == "EFTL10911" and r[10] == "stk" and r[6] == "Hjólastólamerki: 3 stk", str(r[6:]))

    # 3. Fleiri → group → star an item → it becomes a regular
    open_picker()
    pg.get_by_role("button", name="Fleiri… ∨").click()
    pg.get_by_role("button", name="Mössun 12 ∨").click()
    row = pg.locator("div", has=pg.get_by_role("button", name="Akgreinaör")).last
    row.get_by_role("button", name="☆").click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Hætta við").click()
    open_picker()
    check("starred item now in Algengt", pg.locator("div:has-text('Algengt') ~ div button:has-text('Akgreinaör')").count() > 0
          or pg.get_by_role("button", name="Akgreinaör").count() > 0)
    check("stars persist", "tor54" in pg.evaluate("localStorage.getItem('rml_regulars')"))

    # 4. Legacy types stay available, without a code
    pg.get_by_role("button", name="Fleiri… ∨").click()
    pg.get_by_role("button", name=re.compile(r"^Annað \d")).click()
    check("legacy: own custom type kept under Annað", pg.get_by_role("button", name="Línumálun gamla").count() > 0)
    pg.get_by_role("button", name=re.compile(r"^Gangbrautir \d")).click()
    check("Gangbrautir category holds painted, mössun and premark", all(pg.get_by_text(t).count() > 0 for t in ["Gangbrautir", "Gangbraut 50×50"]) and pg.locator("text=tgbr").count() > 0)
    pg.get_by_role("button", name=re.compile(r"^Línur \d")).click()
    pg.get_by_role("button", name=re.compile(r"^Formerking")).first.click()
    pg.get_by_placeholder("t.d. 150").fill("40")
    pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(700)
    r = logs()[-1]
    check("legacy logs in metres, empty code", r[6] == "Formerking: 40 m" and r[9] == "", str(r[6:]))

    # 4b. Painted gangbraut: size required, size lands in the size column
    open_picker()
    pg.get_by_placeholder("Leita… nafn eða vörunúmer").fill("gangbraut")
    pg.get_by_role("button", name=re.compile(r"^Gangbraut(stencil|málun)?[^0-9]*enginn kóði")).first.click()
    pg.get_by_placeholder("t.d. 4").fill("3")
    pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(300)
    n_before = len(logs())
    pg.get_by_role("button", name="50×260").click()
    pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(700)
    r = logs()[-1]
    check("gangbraut needs a size, then logs size + count", r[6] == "Gangbraut 50×260: 3 stk" and r[8] == "50×260" and r[7] == 3, str(r[5:]))

    # 4c. Favourites per person, set up through the first-time screen
    new_person = lambda name, roles: (pg.locator("button", has_text=re.compile("Hver ert|👤")).first.click(),
        pg.get_by_role("button", name="+ Nýr starfsmaður").click(), pg.get_by_placeholder("t.d. Jón").fill(name),
        [pg.get_by_role("button", name=r).click() for r in roles], pg.get_by_role("button", name="Klárt").click(), pg.wait_for_timeout(200))
    tile = lambda n: pg.get_by_role("button", name=re.compile("^" + n)).count() > 0
    open_picker()
    new_person("Siggi", [])
    check("Siggi (no role) inherits phone's stars", tile("Akgreinaör"))
    pg.get_by_placeholder("Leita… nafn eða vörunúmer").fill("tor54")
    pg.locator("button[title=\"Taka af algengum\"]").first.click()
    pg.get_by_placeholder("Leita… nafn eða vörunúmer").fill("")
    check("Siggi's unstar applies to Siggi", not tile("Akgreinaör"))
    new_person("Jón", ["Mössun", "Premark"])
    check("Jón's tiles come from his roles", tile("10 cm línur") and tile("Akgreinaör") and tile("Hjólastólamerki") and not tile("Gulir kantar"))
    pg.locator("button", has_text="👤").first.click(); pg.get_by_role("button", name="Siggi", exact=True).click(); pg.wait_for_timeout(200)
    check("switching back to Siggi restores his tiles", tile("Gulir kantar") and not tile("Akgreinaör"))
    pg.get_by_role("button", name="Hætta við").click()

    # 5. Annað
    open_picker()
    pg.get_by_role("button", name="Annað…").click()
    pg.get_by_placeholder("t.d. Instavolt primark logo").fill("Instavolt logo")
    pg.get_by_placeholder("t.d. 4").fill("2")
    pg.get_by_role("button", name="Bæta við").click(); pg.wait_for_timeout(700)
    r = logs()[-1]
    check("Annað logs description", r[6] == "Instavolt logo x 2")

    # 6. Counters: Þríhyrningar and Ferningar keep separate sessions
    open_picker()
    pg.get_by_role("button", name="Þríhyrningar").first.click(); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="7", exact=True).click(); pg.wait_for_timeout(100)
    tri = pg.evaluate("localStorage.getItem('rml_triangle_session')")
    fer = pg.evaluate("localStorage.getItem('rml_ferningar_session')")
    check("Þríhyrningar counter uses its own session", tri and '"count":7' in tri and not fer, f"tri={tri} fer={fer}")
    pg.get_by_role("button", name="Lokið · 7").click(); pg.wait_for_timeout(700)
    r = logs()[-1]
    check("counter result carries vörunúmer", r[9] == "TLFX100108" and r[10] == "stk", str(r[5:]))

    open_picker()
    pg.get_by_role("button", name="Ferningar 50×50").first.click(); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="4", exact=True).click(); pg.wait_for_timeout(100)
    fer = pg.evaluate("localStorage.getItem('rml_ferningar_session')")
    check("Ferningar uses the ferningar session", fer and '"count":4' in fer, f"fer={fer}")
    pg.get_by_role("button", name="Lokið · 4").click(); pg.wait_for_timeout(700)
    check("Ferningar carries EFTL10466", logs()[-1][9] == "EFTL10466")

    # 7. Nothing went wrong
    check("no JavaScript errors", not errs, "; ".join(errs)[:200])
    pg.get_by_role("button", name="+ Skrá vinnu").first.click(); pg.wait_for_timeout(200)
    pg.screenshot(path="picker.png", full_page=True)
    b.close()

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
