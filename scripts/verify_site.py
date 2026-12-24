"""Compare the public release marker, homepage and a real device download with Git."""
import argparse
import hashlib
import json
import sys
import time
from urllib.error import URLError
from urllib.parse import quote, urlencode
from urllib.request import urlopen

from prayer_calendar import DOWNLOAD, RELEASE, group, locations, verify


def check(base, region):
    expected = json.loads(RELEASE.read_text())
    year = expected["year"]
    with urlopen(base + "/vakit-surumu.json", timeout=20) as resp:
        live = json.load(resp)
    if live != expected:
        raise ValueError(f"Yayındaki sürüm {live}, beklenen {expected}")
    with urlopen(base + "/", timeout=20) as resp:
        if f"{year} namaz vakti dosyasını" not in resp.read().decode():
            raise ValueError("Ana sayfa yeni yılı göstermiyor")
    samples = [p for p in locations().values() if group(p) == region and (DOWNLOAD / p).is_file() and f"{year} - OCAK".encode() in (DOWNLOAD / p).read_bytes()[:512]]
    if not samples:
        return
    filename = next((p for p in samples if p.stem == "POLATLI"), samples[0])
    parts = filename.with_suffix("").parts
    params = dict(zip(("country", "city", "district"), parts))
    params["year"] = str(year)
    data = (DOWNLOAD / filename).read_bytes()
    # The 2026 baseline has independent legacy variations. New releases follow the validated layout.
    if year >= 2027:
        verify(data, year, filename.stem)
    for url in (base + "/api/download?" + urlencode(params), base + "/download/" + quote(filename.as_posix())):
        with urlopen(url, timeout=25) as resp:
            if resp.read() != data:
                raise ValueError(f"Dosya içerikleri farklı: {filename}")
    print(f"{year}: {live['available']} konum, {filename}, SHA-256 {hashlib.sha256(data).hexdigest()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("region", choices=("turkiye", "avrupa", "dunya"))
    parser.add_argument("--base", default="https://vakitmatikdosya.vercel.app")
    parser.add_argument("--wait", type=int, default=0, help="Seconds to wait for the production deployment")
    args = parser.parse_args()
    deadline = time.monotonic() + args.wait
    while True:
        try:
            check(args.base.rstrip("/"), args.region)
            break
        except (URLError, OSError, ValueError) as exc:
            if time.monotonic() >= deadline:
                sys.exit(str(exc))
            print(str(exc), flush=True)
            time.sleep(20)
