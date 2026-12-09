"""Run from the macOS LaunchAgent, with a persistent validated-file cache."""
from datetime import datetime
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zoneinfo import ZoneInfo

BASE = Path.home() / "Library/Application Support/VakitmatikCalendar/2027"
URL = "https://github.com/alisitki/vakitmatikdosya.git"
TZ = ZoneInfo("Europe/Istanbul")


def run():
    BASE.mkdir(parents=True, exist_ok=True)
    lock = (BASE / "run.lock").open("a")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        return
    now = datetime.now(TZ)
    readiness = BASE / "readiness.json"
    complete = BASE / "complete.json"
    if now.year > 2027 or complete.exists():
        return
    if now.year < 2027 and readiness.exists():
        return
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GH_PROMPT_DISABLED="1",
               VAKITMATIK_CALENDAR_CACHE=str(BASE / "cache"), PYTHONUNBUFFERED="1")
    git = ["git", "-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"]
    print(f"{now.isoformat()}: 2027 takvim işlemi başladı", flush=True)
    with TemporaryDirectory(prefix="release-", dir=BASE) as temp:
        def command(*args):
            subprocess.run(args, cwd=temp, env=env, check=True)

        command(*git, "clone", "--quiet", "--depth=1", "--branch", "main", URL, ".")
        command(*git, "push", "--dry-run", "origin", "HEAD:main")
        script = "scripts/prayer_calendar.py"
        verify = "scripts/verify_site.py"
        release_path = Path(temp) / "public/vakit-surumu.json"
        if now.year < 2027:
            year = str(json.loads(release_path.read_text())["year"])
            command(sys.executable, "scripts/test_prayer_calendar.py")
            command(sys.executable, script, year, "turkiye", "--sample", "9206", "9220", "9809", "11021")
            command(sys.executable, verify, "turkiye", "--wait", "600")
            readiness.write_text(json.dumps({"confirmed": now.isoformat(), "year": int(year)}))
            return

        for region in ("turkiye", "avrupa", "dunya"):
            command(sys.executable, script, "2027", region, "--apply")
            command(*git, "add", "-A", "--", "public/download", "public/vakit-surumu.json")
            diff = subprocess.run([*git, "diff", "--cached", "--quiet"], cwd=temp, env=env)
            if diff.returncode == 1:
                command(*git, "commit", "--quiet", "-m", f"2027 namaz vakitleri ({region})")
                command(*git, "push", "origin", "HEAD:main")
            else:
                diff.check_returncode()
            command(sys.executable, verify, region, "--wait", "720")
        release = json.loads(release_path.read_text())
        if release["year"] == 2027 and release["available"] == release["total"]:
            complete.write_text(json.dumps({"confirmed": datetime.now(TZ).isoformat(), **release}))
        print(release, flush=True)


if __name__ == "__main__":
    run()
