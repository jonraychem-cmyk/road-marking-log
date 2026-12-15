import json, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:4173/"
PROJ = [{
    "id": 111, "name": "Bílakjallari Test", "region": "Suðurland", "subRegion": "Reykjavík",
    "assignedCars": ["Sprinter"], "client": "", "notes": "", "finished": False, "onHold": False,
    "drawings": [], "contacts": [], "checklist": [], "projectType": "oneoff",
    "locations": [{"id": 112, "name": "Bílakjallari Test", "workItems": [], "address": "", "_auto": True}],
}]

state = {"signal": True, "posts": [], "sheet_projects": json.loads(json.dumps(PROJ))}

def handle(route, request):
    if not state["signal"]:
        return route.abort("internetdisconnected")
    if request.method == "GET":
        if "getProjects" in request.url:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(state["sheet_projects"]))
        return route.fulfill(status=200, content_type="application/json", body="[]")
    body = json.loads(request.post_data or "{}")
    state["posts"].append(body)
    if body.get("type") == "saveProjects":
        state["sheet_projects"] = body["projects"]
    return route.fulfill(status=200, body="ok")

results = []
def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail else ""))

def ls(page, key):
    return page.evaluate(f"() => JSON.parse(localStorage.getItem('{key}') || 'null')")

def log_meters(page, metres):
    page.get_by_role("button", name="+ Skrá vinnu").first.click()
    page.get_by_role("button", name="Bílastæðalínur").first.click()
    page.get_by_placeholder("t.d. 150").fill(str(metres))
    page.get_by_role("button", name="Bæta við").first.click()
    page.wait_for_timeout(400)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = browser.new_context()
    ctx.route("**/script.google.com/**", handle)
    ctx.add_init_script("""
      if (!sessionStorage.getItem('seeded')) {
        localStorage.clear();
        localStorage.setItem('rml_auth','1'); localStorage.setItem('rml_fav_person','Test');
        localStorage.setItem('rml_workmode','111');
        sessionStorage.setItem('seeded','1');
      }
    """)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    # ── 1. Normal, with signal ────────────────────────────────────────────────
    page.goto(URL); page.wait_for_timeout(1200)
    check("opens in work mode", page.get_by_text("Í vinnslu").count() > 0)
    log_meters(page, 120)
    page.wait_for_timeout(800)
    logs = [x for x in state["posts"] if x.get("type") == "log"]
    check("with signal: log reaches sheet", len(logs) == 1 and "120 m" in json.dumps(logs[0], ensure_ascii=False))
    check("with signal: outbox empty", ls(page, "rml_outbox") in (None, []))
    check("with signal: projects saved & clean", not (ls(page, "rml_projects_mirror") or {}).get("dirty"))
    check("with signal: no amber badge", page.get_by_text("bíða").count() == 0 and page.get_by_text("bíður").count() == 0)

    # ── 2. Basement: signal drops, log twice ──────────────────────────────────
    state["signal"] = False
    before = len(state["posts"])
    log_meters(page, 45)
    log_meters(page, 30)
    page.wait_for_timeout(600)
    ob = ls(page, "rml_outbox") or []
    check("no signal: nothing reached sheet", len(state["posts"]) == before)
    check("no signal: 2 logs waiting in outbox, in order",
          len(ob) == 2 and "45 m" in json.dumps(ob[0], ensure_ascii=False) and "30 m" in json.dumps(ob[1], ensure_ascii=False))
    check("no signal: projects marked unsent", (ls(page, "rml_projects_mirror") or {}).get("dirty") is True)
    check("no signal: badge shows 2 waiting", page.get_by_text("2 bíða").count() > 0)

    # ── 3. App reloads while still underground ────────────────────────────────
    page.reload(); page.wait_for_timeout(1500)
    check("reload without signal: app still opens (not blank)", page.get_by_text("Í vinnslu").count() > 0)
    check("reload without signal: still 2 waiting", len(ls(page, "rml_outbox") or []) == 2)
    page.get_by_text("Skráning").first.click() if page.get_by_text("3 skráningar").count() == 0 else None
    page.wait_for_timeout(300)
    check("reload without signal: all 3 entries still in project",
          page.get_by_text("3 skráningar").count() > 0)
    log_meters(page, 15)     # keep working after reload
    check("reload without signal: can still log (3 waiting)", len(ls(page, "rml_outbox") or []) == 3)

    # ── 4. Back above ground, but sheet still has the OLD version ─────────────
    old_sheet = json.dumps(state["sheet_projects"], ensure_ascii=False)
    state["signal"] = True
    page.reload(); page.wait_for_timeout(2500)
    check("signal back: stale sheet did NOT overwrite phone",
          page.get_by_text("4 skráningar").count() > 0)
    logs = [x for x in state["posts"] if x.get("type") == "log"]
    check("signal back: all 4 logs reached sheet", len(logs) == 4,
          f"{len(logs)} logs")
    order = [json.dumps(l, ensure_ascii=False) for l in logs]
    check("signal back: sent in the order they were done",
          ["120 m" in order[0], "45 m" in order[1], "30 m" in order[2], "15 m" in order[3]] == [True]*4 if len(order) == 4 else False)
    sheet_items = sum(len(l["workItems"]) for pr in state["sheet_projects"] for l in pr["locations"])
    check("signal back: sheet projects now have all 4 entries", sheet_items == 4, f"{sheet_items} on sheet")
    check("signal back: outbox empty", ls(page, "rml_outbox") in (None, []))
    check("signal back: projects clean", not (ls(page, "rml_projects_mirror") or {}).get("dirty"))
    check("signal back: badge gone", page.get_by_text("bíða").count() == 0 and page.get_by_text("óvistaðar").count() == 0)

    # ── 5. Signal drops & returns without reload (online event path) ─────────
    ctx.set_offline(True); state["signal"] = False
    log_meters(page, 8)
    check("offline event: 1 waiting", len(ls(page, "rml_outbox") or []) == 1)
    state["signal"] = True; ctx.set_offline(False)
    page.wait_for_timeout(2000)
    check("online event: sent automatically", ls(page, "rml_outbox") in (None, []))

    check("no JavaScript errors", not errors, "; ".join(errors)[:200])
    page.screenshot(path="final.png", full_page=True)
    browser.close()

failed = [n for n, ok in results if not ok]
print(f"\n{len(results)-len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
