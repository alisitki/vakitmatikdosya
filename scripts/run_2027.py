"""Start the 2027 Vakitmatik release manually, or rehearse without publishing."""
import argparse
from datetime import datetime
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
URL = "https://github.com/alisitki/vakitmatikdosya.git"
TZ = ZoneInfo("Europe/Istanbul")


def run(rehearse, regions):
    if not rehearse and datetime.now(TZ).year not in (2026, 2027):
        sys.exit("2027 yayını henüz açılmadı. Salt okunur prova için --prova kullanın.")
    work = ROOT / ".calendar-work"
    work.mkdir(exist_ok=True)
    with (work / "release.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            sys.exit("Başka bir yayın çalışması devam ediyor.")
        env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GH_PROMPT_DISABLED="1",
                   VAKITMATIK_CALENDAR_CACHE=str(work), PYTHONUNBUFFERED="1")
        git = ["git", "-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"]
        with TemporaryDirectory(prefix="vakitmatik-yayin-") as temp:
            def command(*args):
                subprocess.run(args, cwd=temp, env=env, check=True)

            # Reuse local Git objects but start from the current published branch.
            command(*git, "clone", "--quiet", "--no-checkout", "--no-hardlinks", str(ROOT), ".")
            command(*git, "remote", "set-url", "origin", URL)
            command(*git, "fetch", "--quiet", "origin", "main")
            command(*git, "checkout", "--quiet", "--detach", "FETCH_HEAD")
            command(*git, "push", "--dry-run", "origin", "HEAD:main")
            script = "scripts/prayer_calendar.py"
            verify = "scripts/verify_site.py"
            release_path = Path(temp) / "public/vakit-surumu.json"
            if rehearse:
                year = str(json.loads(release_path.read_text())["year"])
                command(sys.executable, "scripts/test_prayer_calendar.py")
                command(sys.executable, script, year, "turkiye", "--sample", "9206", "9220", "9809", "11021")
                for region in ("turkiye", "avrupa", "dunya"):
                    command(sys.executable, verify, region, "--wait", "300")
                return
            for region in regions:
                command(sys.executable, script, "2027", region, "--apply")
                command(*git, "add", "-A", "--", "public/download", "public/vakit-surumu.json", "archive/2026")
                diff = subprocess.run([*git, "diff", "--cached", "--quiet"], cwd=temp, env=env)
                if diff.returncode == 1:
                    command(*git, "commit", "--quiet", "-m", f"2027 namaz vakitleri ({region})")
                    command(*git, "push", "origin", "HEAD:main")
                else:
                    diff.check_returncode()
                command(sys.executable, verify, region, "--wait", "720")
            release = json.loads(release_path.read_text())
            print(f"{release['available']}/{release['total']} konum yayında.")
            if release["available"] < release["total"]:
                print(f"Eksik kayıtlar: {work}/2027/*-errors.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prova", action="store_true", help="Yayın yapmadan canlı dosyaları kontrol et")
    parser.add_argument("--bolge", choices=["turkiye", "avrupa", "dunya"], action="append")
    args = parser.parse_args()
    run(args.prova, args.bolge or ["turkiye", "avrupa"])
