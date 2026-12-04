"""Recette Chromium + PostgreSQL jetables. Aucun appel réseau sortant de Chromium."""
import argparse
import contextlib
import functools
import hashlib
import http.client
import http.server
import json
import os
import re
import shutil
import socket
import subprocess
import tempfile
import threading
import time
import uuid
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

WEB = Path(__file__).resolve().parents[1]
PIN = json.loads((WEB / "scripts/android-release.json").read_text())
SIZE = PIN["bytes"]
APK_PATH = "/downloads/" + PIN["fileName"]
MIME = "application/vnd.android.package-archive"
CUT = 6580000


class Files(http.server.SimpleHTTPRequestHandler):
    mode = "complete"
    def log_message(self, *_):
        pass

    def do_GET(self):
        if urlsplit(self.path).path != APK_PATH:
            return super().do_GET()
        match = re.fullmatch(r"bytes=(\d+)-", self.headers.get("Range", ""))
        start = int(match[1]) if match else 0
        self.send_response(206 if match else 200)
        self.send_header("Content-Type", MIME)
        self.send_header("Content-Disposition", 'attachment; filename="' + PIN["fileName"] + '"')
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(SIZE - start))
        if match:
            self.send_header("Content-Range", f"bytes {start}-{SIZE-1}/{SIZE}")
        self.end_headers()
        if self.mode == "pending":
            time.sleep(2)
        stop = CUT if self.mode == "cut" and not match else SIZE
        try:
            if start == 0:
                self.wfile.write(b"PK\x03\x04")
                start = 4
            while start < stop:
                count = min(65536, stop - start)
                self.wfile.write(bytes(count))
                start += count
        except (BrokenPipeError, ConnectionResetError):
            pass


def uid():
    return str(uuid.uuid4())


@contextlib.contextmanager
def database(args):
    with tempfile.TemporaryDirectory(prefix="funnel-pg-") as tmp:
        data = Path(tmp) / "data"
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", 0))
            port = str(probe.getsockname()[1])
        def pg(name, *argv, **opts):
            return subprocess.run([str(args.pg_bin / name), *map(str, argv)], check=True,
                                  capture_output=True, text=True, **opts)
        pg("initdb", "-D", data, "-A", "trust", "-U", "fixture", "--no-locale", "-E", "UTF8")
        try:
            pg("pg_ctl", "-D", data, "-l", Path(tmp)/"postgres.log", "-o",
               f"-c unix_socket_directories= -c listen_addresses=127.0.0.1 -p {port}", "-w", "start")
        except subprocess.CalledProcessError as exc:
            raise RuntimeError((Path(tmp)/"postgres.log").read_text() + exc.stderr) from exc
        conn = ["-XAtq", "-v", "ON_ERROR_STOP=1", "-h", "127.0.0.1", "-p", port, "-U", "fixture", "-d", "postgres"]
        def sql(query, **params):
            variables = [arg for k,v in params.items() for arg in ("-v", k+"="+str(v))]
            try:
                return pg("psql", *conn, *variables, input=query).stdout.strip()
            except subprocess.CalledProcessError as exc:
                raise RuntimeError(exc.stderr[-2000:]) from exc
        def file(path):
            try:
                pg("psql", *conn, "-f", path)
            except subprocess.CalledProcessError as exc:
                raise RuntimeError(exc.stderr[-2000:]) from exc
        try:
            root = args.server / "supabase"
            file(root / "tests/fixtures/full_schema_bootstrap.sql")
            for migration in sorted((root/"migrations").glob("*.sql")):
                if migration.name.endswith(".down.sql"):
                    continue
                file(migration)
                if migration.name.startswith("0002_"):
                    file(root/"seed/0001_seed_currencies_plans.sql")
            for test in ("abidjan_pilot", "pilot_attribution", "confirmed_favorite", "pilot_distribution"):
                file(root/"tests"/(test+".sql"))
            versions = ("0100_pilot_attribution", "0101_confirmed_favorite", "0102_pilot_distribution")
            for version in reversed(versions):
                file(root/"migrations"/(version+".down.sql"))
            for version in versions:
                file(root/"migrations"/(version+".sql"))
            yield sql
        finally:
            pg("pg_ctl","-D",data,"-w","stop","-m","fast")


def run(args):
    results = {"fixture": "synthetic APK with pinned build 60 size; local RPC/SQL, no Android runtime"}
    routes = {
        "pilot_campaign_touch": ["p_visit_key","p_action","p_source","p_medium","p_campaign","p_creative"],
        "pilot_download_received": ["p_visit_key","p_build","p_bytes"],
        "pilot_download_status_v1": ["p_visit_key","p_build","p_status"],
    }
    serve = functools.partial(Files, directory=WEB/"dist")
    with database(args) as sql, http.server.ThreadingHTTPServer(("127.0.0.1",0),serve) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        port = server.server_address[1]
        local = f"http://127.0.0.1:{port}"
        browser = pw.chromium.launch(executable_path=args.chromium, args=["--disable-background-networking"])
        place, staff = uid(), uid()
        sql("""INSERT INTO public.places(id,name,lat,lng,descriptive_address,neighborhood,city,cuisine,is_published)
          VALUES(:'p','Lieu de recette',5.3,-4,'','Cocody','Abidjan','{}',true);
          INSERT INTO auth.users(id) VALUES(:'s');
          INSERT INTO public.spawt_staff(id,email,display_name,role,is_active) VALUES(:'s','staff@example.invalid','Fixture','admin',true);""", p=place,s=staff)
        def report():
            return json.loads(sql("""BEGIN; SET LOCAL ROLE authenticated; SET LOCAL request.jwt.claim.sub=:'s';
              SELECT public.admin_pilot_funnel(now()-interval '1 hour',now()+interval '1 hour'); ROLLBACK;""",s=staff))
        def run_case(source, query, behavior):
            steps = []
            ctx = browser.new_context(user_agent="Mozilla/5.0 (Linux; Android 14) Chrome/130.0",service_workers="block")
            page = ctx.new_page()
            def route(req):
                url = urlsplit(req.request.url)
                if url.netloc == f"127.0.0.1:{port}":
                    return req.continue_()
                name = url.path.rsplit("/",1)[-1]
                if url.path.startswith("/rest/v1/rpc/") and name in routes:
                    if req.request.method == "OPTIONS":
                        return req.fulfill(status=204, headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"})
                    if behavior == "offline":
                        return req.fulfill(status=503,body="offline")
                    params = req.request.post_data_json
                    keys = routes[name]
                    assert set(params)==set(keys)
                    query = "SELECT public."+name+"("+",".join(":'"+k+"'" for k in keys)+");"
                    value = sql("SET ROLE anon; "+query,**params)
                    steps.append((name, params))
                    return req.fulfill(status=200,body=value or "null",content_type="application/json",headers={"Access-Control-Allow-Origin":"*"})
                req.abort()
            ctx.route("**/*",route)
            page.goto(local+"/?"+query+"#telecharger",wait_until="domcontentloaded")
            hero = page.locator("#telecharger")
            native = hero.get_by_role("link",name="Télécharger l’APK")
            assert native.get_attribute("href")==APK_PATH
            expect(hero).to_contain_text("62,5 Mo")
            if behavior in ("native","offline"):
                with page.expect_download() as pending:
                    native.click()
                assert pending.value.failure() is None
                if behavior=="offline":
                    expect(page.get_by_text("Ton code est momentanément indisponible.",exact=False)).to_be_visible()
                    results["RPC indisponible"] = "téléchargement natif terminé"
                    ctx.close()
                    return
                expected = "pilot_download_status_v1"
            else:
                Files.mode = {"cut":"cut","cancel":"pending"}.get(behavior,"complete")
                hero.get_by_role("button",name="Télécharger avec vérification dans cet onglet").click()
                if behavior=="cancel":
                    page.get_by_role("button",name="Annuler",exact=True).click()
                expected = "pilot_download_received" if behavior=="complete" else "pilot_download_status_v1"
            expect(page.get_by_label("Code de reprise")).to_be_visible()
            for _ in range(200):
                page.wait_for_timeout(50)
                if any(n==expected for n,_ in steps):
                    break
            assert any(n==expected for n,_ in steps), (source,behavior,steps)
            key = next(p["p_visit_key"] for n,p in steps if n=="pilot_campaign_touch")
            assert all(p["p_visit_key"]==key for n,p in steps)
            assert all(p["p_source"]==source for n,p in steps if n=="pilot_campaign_touch")
            if behavior!="complete":
                state={"native":"native_unmeasurable","cut":"interrupted","cancel":"cancelled"}[behavior]
                assert any(p.get("p_status")==state for _,p in steps)
                assert sql("SELECT count(*) FROM pilot_private.download_receipts r JOIN pilot_private.journeys j ON r.journey=j.id WHERE j.visit_key=:'key';",key=key)=="0"
            else:
                assert [p["p_bytes"] for n,p in steps if n==expected]==[SIZE]
            if behavior in ("native","complete","cut"):
                person, install, event = uid(),uid(),uid()
                code = page.get_by_label("Code de reprise").inner_text()
                link = page.get_by_role("link",name="Ouvrir SPAWT après installation").get_attribute("href")
                credential = link.rsplit("/",1)[1] if source=="meta" else code
                sql("""INSERT INTO auth.users(id) VALUES(:'person');
                   INSERT INTO public.spawters(id,phone_e164,display_name) VALUES(:'person', :'phone','Fixture');
                   SELECT public.pilot_app_open(:'install',gen_random_uuid(),now(),now(),false,now());
                   SET ROLE authenticated; SET request.jwt.claim.sub=:'person';
                   SELECT public.pilot_bind_install(:'install');
                   SELECT public.pilot_claim(:'install',:'cred');""",person=person,install=install,
                    phone="+2257700200"+str(len(results)),cred=credential)
                def counter():
                    data=report()
                    item=next(o for o in data["origins"] if o["origin"]==source)
                    return [item["active_people"],item["viewers"],item["savers"]]
                before=counter()
                at=sql("SELECT clock_timestamp()::text;")
                def save():
                    return sql("""SET ROLE authenticated; SET request.jwt.claim.sub=:'person';
                        SELECT public.pilot_saved_place(:'install',:'event',:'place',:'at',true);""",
                        person=person,install=install,event=event,place=place,at=at)
                save()
                first=counter()
                save()
                again=counter()
                assert before==[0,0,0] and first==again==[1,0,1],(source,before,first,again)
                results[source]={"transfert":behavior,"active_views_savers":[before,first,again],"reprise":"lien" if source=="meta" else "code"}
            else:
                results[behavior]="état reçu, aucun transfert complet enregistré"
            ctx.close()
            Files.mode="complete"
        run_case("meta","utm_source=meta","native")
        run_case("tiktok","utm_source=tiktok&utm_content=pancakes_v2","complete")
        run_case("unknown","","cut")
        run_case("instagram","utm_source=ig","cancel")
        run_case("facebook","utm_source=fb","offline")
        # Exercise an interrupted connection, then an explicit HTTP Range request on the same file.
        Files.mode="cut"
        conn=http.client.HTTPConnection("127.0.0.1",port)
        conn.request("GET",APK_PATH)
        try:
            conn.getresponse().read()
            raise AssertionError("coupure attendue")
        except http.client.IncompleteRead as exc:
            prefix=exc.partial
        conn.close()
        assert len(prefix)==CUT
        Files.mode="complete"
        conn=http.client.HTTPConnection("127.0.0.1",port)
        conn.request("GET",APK_PATH,headers={"Range":f"bytes={CUT}-"})
        resp=conn.getresponse()
        assert resp.status==206 and resp.getheader("Content-Range")==f"bytes {CUT}-{SIZE-1}/{SIZE}"
        body=prefix+resp.read()
        assert hashlib.sha256(body).digest()==hashlib.sha256(b"PK\x03\x04"+bytes(SIZE-4)).digest()
        results["Range local"]={"interruption":CUT,"total":len(body),"integrite":True}
        results["rapport final"]={k:report()[k] for k in ["active","viewers","savers","download_receipts","activation_rule"]}
        distribution = {row["channel"]: row for row in report()["distribution_channels"]}
        assert distribution["site_direct"]["favorite_adds"] == 3, distribution
        results["distribution web liée"] = distribution["site_direct"]
        browser.close()
        server.shutdown()
    print(json.dumps(results,ensure_ascii=False,indent=2))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server",required=True,type=Path)
    parser.add_argument("--pg-bin",required=True,type=Path)
    parser.add_argument("--chromium",default=shutil.which("chromium"))
    run(parser.parse_args())
