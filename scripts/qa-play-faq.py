"""Recette locale de dist avec Chromium et Playwright, sans contact externe."""
import functools
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import tempfile
import threading
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
release = json.loads((root / "scripts/android-release.json").read_text())
apk = "/downloads/" + release["fileName"]
help_path = "/aide/telechargement"
direct = "Télécharger l’APK"


class Site(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        if urlsplit(self.path).path == help_path:
            self.path = help_path + ".html"
        return super().do_GET()


def check(page, origin, width):
    page.set_viewport_size({"width": width, "height": 850})
    page.goto(origin + "/", wait_until="domcontentloaded")
    hero = page.locator("#telecharger")
    play = hero.get_by_role("link", name="Voir sur Google Play")
    expect(play).to_be_visible()
    for link in page.locator("a[href*='play.google.com']").all():
        target = urlsplit(link.get_attribute("href"))
        assert (target.scheme, target.netloc, target.path) == ("https", "play.google.com", "/store/apps/details")
        assert parse_qs(target.query)["id"] == ["com.upgraders.spawt"]
    assert not page.locator("a[download], a[href*='.apk']").count()
    help_link = hero.get_by_role("link", name="Problème de téléchargement ?")
    help_link.focus()
    help_link.press("Enter")
    expect(page).to_have_url(origin + help_path)
    expect(page.get_by_role("heading", level=1)).to_be_focused()
    for mode in ("navigation", "reload"):
        if mode == "reload":
            page.reload(wait_until="domcontentloaded")
        button = page.get_by_role("link", name=direct)
        expect(button).to_be_visible()
        expect(button).to_have_attribute("href", apk)
        assert page.locator("a[download]").count() == 1
        assert not page.locator("dialog, form, details[open]").count()
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if mode == "reload" and os.getenv("QA_ARTIFACTS"):
            page.screenshot(path=str(Path(os.environ["QA_ARTIFACTS"]) / f"faq-{width}.png"),full_page=True)
    with page.expect_download() as pending:
        button.click()
    item = pending.value
    assert item.suggested_filename == release["fileName"]
    assert item.path().stat().st_size == release["bytes"]
    assert hashlib.sha256(item.path().read_bytes()).hexdigest() == release["sha256"]
    page.locator("summary").first.press("Enter")
    expect(page.locator("details[open]")).to_have_count(1)
    page.get_by_role("article").get_by_role("link", name="Accueil").click()
    expect(play).to_be_visible()
    print(width, "px • Play, FAQ, clavier, accès direct, fichier vérifié et retour OK")


with tempfile.TemporaryDirectory() as tmp:
    dist = Path(tmp) / "dist"
    shutil.copytree(root / "dist", dist)
    (dist / "downloads").mkdir(exist_ok=True)
    shutil.copyfile(Path(os.environ["ANDROID_OUTPUT_DIR"]) / release["fileName"], dist / apk[1:])
    with ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Site, directory=str(dist))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("QA_CHROMIUM"), headless=True)
            for width in (320, 390, 768, 1440):
                page = browser.new_page(reduced_motion="reduce")
                page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
                check(page, origin, width)
                page.close()
            browser.close()
        server.shutdown()
