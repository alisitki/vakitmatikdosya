"""Install the 2027 calendar run in the current macOS user's launchd session."""
import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import sys

base = Path.home() / "Library/Application Support/VakitmatikCalendar/2027"
base.mkdir(mode=0o700, parents=True, exist_ok=True)
source = Path(__file__).with_name("run_2027.py")
worker = base / source.name
shutil.copy2(source, worker)
label = "tr.vakitmatik.takvim-2027"
config = {
    "Label": label,
    "ProgramArguments": ["/usr/bin/caffeinate", "-i", shutil.which("python3"), "-u", str(worker)],
    "EnvironmentVariables": {"PATH": "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"},
    "RunAtLoad": True,
    "StartCalendarInterval": [{"Hour": h, "Minute": 17} for h in (0, 6, 12, 18)],
    "StandardOutPath": str(base / "calendar.log"),
    "StandardErrorPath": str(base / "calendar.log"),
}
agents = Path.home() / "Library/LaunchAgents"
agents.mkdir(exist_ok=True)
plist = agents / f"{label}.plist"
target = f"gui/{os.getuid()}"
if plist.exists():
    if plistlib.loads(plist.read_bytes()) == config and subprocess.run(
            ["launchctl", "print", f"{target}/{label}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
        sys.exit("Takvim görevi zaten yüklü")
    subprocess.run(["launchctl", "bootout", f"{target}/{label}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
plist.write_bytes(plistlib.dumps(config))
subprocess.run(["launchctl", "bootstrap", target, str(plist)], check=True)
print(plist)
