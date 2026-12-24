"""Build device-compatible calendars from Diyanet's public annual table."""
import argparse
import calendar
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
from datetime import date, datetime
from zoneinfo import ZoneInfo
import gzip
import html
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import sys
import time
import unicodedata
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
LOCATIONS = ROOT / "scripts/locations.tsv"
DOWNLOAD = ROOT / "public/download"
RELEASE = ROOT / "public/vakit-surumu.json"
CACHE = Path(os.environ.get("VAKITMATIK_CALENDAR_CACHE", ROOT / ".calendar-work"))
EUROPE = set("""
ALMANYA ANDORRA ARNAVUTLUK AVUSTURYA AZERBAYCAN BELARUS BELCIKA BOSNA_HERSEK
BULGARISTAN CEK_CUMHURIYETI DANIMARKA ERMENISTAN ESTONYA FINLANDIYA FRANSA GURCISTAN
HIRVATISTAN HOLLANDA INGILTERE IRLANDA ISPANYA ISVEC ISVICRE ITALYA IZLANDA KARADAG
KOSOVA KUZEY_KIBRIS LIECHTENSTEIN LITVANYA LUKSEMBURG MACARISTAN MAKEDONYA MALTA
MAN_ADASI MOLDAVYA MONAKO NORVEC POLONYA PORTEKIZ ROMANYA RUSYA SIRBISTAN SLOVAKYA
SLOVENYA SVALBARD UKRAYNA UKRAYNA-KIRIM VATIKAN YUNANISTAN
""".split())
MONTHS = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split()
LABELS = "OCAK SUBAT MART NISAN MAYIS HAZIRAN TEMMUZ AGUSTOS EYLUL EKIM KASIM ARALIK".split()
COLUMNS = ["Miladi Tarih", "Hicri Tarih", "İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"]
CLOCK = re.compile(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]")
ROW = re.compile(rb"           ([0-9]{2})   " + rb"  ".join([rb"(?:[01][0-9]|2[0-3]) [0-5][0-9]"] * 6) + rb"  00 00")


def locations(year=None):
    items = {}
    active = {}
    for line in LOCATIONS.read_text(encoding="utf-8").splitlines():
        ident, filename, *only = line.split("\t")
        p = Path(filename)
        if (not ident.isdecimal() or ident in items or p.is_absolute() or ".." in p.parts
                or p.suffix != ".txt" or only not in ([], ["2026"], ["2027"])):
            raise ValueError(f"Geçersiz konum: {line}")
        items[ident] = p
        if year is None or not only or only[0] == str(year):
            active[ident] = p
    if len(set(items.values())) != len(items):
        raise ValueError("Konum listesi eksik veya çift kayıt içeriyor")
    expected = {None: 8564, 2026: 8505, 2027: 8559}.get(year)
    if expected is not None and len(active) != expected:
        raise ValueError(f"Beklenen konum sayısı {expected}, bulunan {len(active)}")
    return active


def group(path):
    country = path.parts[0]
    if country == "TURKIYE":
        return "turkiye"
    return "avrupa" if country in EUROPE else "dunya"


def page(ident):
    url = f"https://namazvakitleri.diyanet.gov.tr/tr-TR/{ident}"
    request = Request(url, headers={"User-Agent": "Vakitmatik/1.0", "Accept-Encoding": "gzip"})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=25) as resp:
                body = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    body = gzip.decompress(body)
                return html.unescape(body.decode("utf-8-sig"))
        except (HTTPException, OSError) as exc:
            status = getattr(exc, "code", None)
            if attempt == 2 or status in (401, 403, 404):
                raise
            retry = exc.headers.get("Retry-After", "") if isinstance(exc, HTTPError) else ""
            if retry.isdigit() and int(retry) > 120:
                raise
            time.sleep(max(int(retry) if retry.isdigit() else 0, 2 ** (attempt + 1)))


def parse_year(source, ident, year):
    identity = re.search(r"\bvar\s+ilceId\s*=\s*(\d+)\s*;", source)
    if not identity or identity[1] != ident:
        raise ValueError(f"Diyanet farklı bir konum döndürdü ({ident})")
    table = re.search(r'<table\b[^>]*\bid="yourTable"[^>]*>(.*?)</table>', source, re.S)
    if not table or re.findall(r"<th\b[^>]*>\s*([^<]+?)\s*</th>", table[1]) != COLUMNS:
        raise ValueError("Yıllık tablo veya sütun sırası tanınmadı")
    angle = re.search(r'Kıble Açısı</div>\s*<div[^>]*>\s*(\d+)\s*</div>', source)
    if not angle or not 0 <= int(angle[1]) <= 360:
        raise ValueError("Kıble açısı eksik")
    days = {}
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table[1], re.S):
        cells = [cell.strip() for cell in re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.S)]
        if not cells:
            continue
        parts = cells[0].split()
        if len(parts) < 3 or not parts[2].isdecimal():
            raise ValueError(f"Tarih okunamadı: {cells[0]}")
        if int(parts[2]) != year:
            continue
        d = date(year, MONTHS.index(parts[1]) + 1, int(parts[0]))
        if d in days or len(cells) != 8 or not all(CLOCK.fullmatch(v) for v in cells[2:]):
            raise ValueError(f"{d}: altı geçerli saat veya benzersiz tarih yok: {cells[2:]}")
        days[d] = cells[2:]
    expected = (date(year + 1, 1, 1) - date(year, 1, 1)).days
    if len(days) != expected:
        raise ValueError(f"{year}: {len(days)}/{expected} gün")
    return days, int(angle[1])


def render(year, name, days, angle):
    # Preserve the byte layout and labels understood by the legacy Windows uploader.
    first = ["                               T.C.              ",
             "                         CUMHURBA�KANLI�I                  ",
             "                     D�YANET ��LER� BA�KANLI�I             ",
             f"              PUSULA KIBLE SEMTi (KUZEYDEN)  {angle} Derece"]
    blocks = []
    for month, label in enumerate(LABELS, start=1):
        lines = first.copy() if month == 1 else []
        lines.extend([f"                              {name}           ",
                      f"                             {year} - {label}",
                      "           GUN  �MSAK  GUNES  ��LE   �K�ND� AK�AM  YATSI  K.SAT",
                      "           ---  -----  -----  ----   ------ -----  -----  -----"])
        for day in range(1, calendar.monthrange(year, month)[1] + 1):
            clocks = "  ".join(v.replace(":", " ") for v in days[date(year, month, day)])
            lines.append(f"           {day:02}   {clocks}  00 00")
        blocks.append("\r\n".join(lines) + "\x12\r\n\r\n")
    return "".join(blocks).encode("utf-8")


def verify(data, year, name):
    blocks = data.split(b"\x12\r\n\r\n")
    if len(blocks) != 13 or blocks[-1]:
        raise ValueError("TXT ay sonları eksik")
    for month, block in enumerate(blocks[:-1], 1):
        lines = block.split(b"\r\n")
        offset = 4 if month == 1 else 0
        if lines[offset:offset + 2] != [f"                              {name}           ".encode(),
                                       f"                             {year} - {LABELS[month-1]}".encode()]:
            raise ValueError("TXT dosyasındaki konum, yıl veya ay yanlış")
        rows = lines[offset + 4:]
        if len(rows) != calendar.monthrange(year, month)[1]:
            raise ValueError(f"{month}. ay eksik")
        for day, row in enumerate(rows, 1):
            match = ROW.fullmatch(row)
            if not match or int(match[1]) != day:
                raise ValueError(f"TXT satırı hatalı: {year}-{month}-{day}")


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + ".tmp")
    temp.write_bytes(data)
    temp.replace(path)


def collect(ident, filename, year, cachedir):
    cached = cachedir / f"{ident}.txt"
    if cached.exists():
        try:
            verify(cached.read_bytes(), year, filename.stem)
            return cached
        except ValueError:
            pass
    days, angle = parse_year(page(ident), ident, year)
    data = render(year, filename.stem, days, angle)
    verify(data, year, filename.stem)
    write(cached, data)
    return cached


def update(year, region, sample, apply):
    items = locations(year)
    state = json.loads(RELEASE.read_text())
    current = state["year"]
    if apply and (year not in (current, current + 1) or datetime.now(ZoneInfo("Europe/Istanbul")).year + 1 < year):
        raise ValueError("Yayın yılı geçersiz")
    if apply and year != current and region != "turkiye":
        raise ValueError("İlk yayın Türkiye ile yapılır")
    selected = {i: p for i, p in items.items() if group(p) == region}
    if sample:
        selected = {i: items[i] for i in sample}
    cache = CACHE / str(year)
    already = set()
    if current == year and apply:
        for ident, filename in selected.items():
            try:
                verify((DOWNLOAD / filename).read_bytes(), year, filename.stem)
                already.add(ident)
            except (FileNotFoundError, ValueError):
                continue
    todo = {i: p for i, p in selected.items() if i not in already}
    if not todo:
        print(f"{region}: {len(already)} konum zaten yayında")
        return
    if year != current and region == "turkiye" and not sample:
        # If the annual tab hasn't rolled over, avoid thousands of pointless requests.
        collect("9206", items["9206"], year, cache)
    failures = {}
    ready = {}
    # Keep enough time for validation and deployment before the hosted runner expires.
    deadline = time.monotonic() + 4 * 60 * 60
    remaining = iter(todo.items())
    with ThreadPoolExecutor(max_workers=4) as pool:
        pending = {}
        while True:
            while len(pending) < 4 and time.monotonic() < deadline:
                item = next(remaining, None)
                if item is None:
                    break
                i, p = item
                pending[pool.submit(collect, i, p, year, cache)] = i
            if not pending:
                break
            finished, _ = wait(pending, return_when=FIRST_COMPLETED)
            for future in finished:
                i = pending.pop(future)
                try:
                    ready[i] = future.result()
                except (HTTPException, OSError, ValueError, EOFError) as exc:
                    failures[i] = f"{items[i]}: {exc}"
                n = len(ready) + len(failures)
                if n % 250 == 0:
                    print(f"{region}: {n}/{len(todo)} işlendi", flush=True)
    for i, p in remaining:
        failures[i] = f"{p}: sonraki çalıştırmada devam edilecek"
    cache.mkdir(parents=True, exist_ok=True)
    (cache / f"{region}-errors.json").write_text(json.dumps(failures, ensure_ascii=False, indent=2))
    print(f"{region}: {len(ready)} hazır, {len(already)} yayında, {len(failures)} eksik", flush=True)
    for reason in list(failures.values())[:15]:
        print(reason, file=sys.stderr)
    if failures and (region == "turkiye" or sample):
        raise ValueError("Seçilen konumların tümü henüz hazır değil")
    if not apply or not ready:
        return
    # Only performed in a release checkout. Git publishes the validated files and marker together.
    inventory = {Path(unicodedata.normalize("NFC", p.relative_to(DOWNLOAD).as_posix()))
                 for p in DOWNLOAD.rglob("*.txt")}
    if inventory - set(locations().values()):
        raise ValueError("Yayında konum listesinde bulunmayan dosyalar var")
    for i, cached in ready.items():
        path = DOWNLOAD / items[i]
        if path.is_file():
            previous = path.read_bytes()
            if b"2026 - OCAK" in previous[:512] and year == 2027:
                write(DOWNLOAD.parent.parent / "archive/2026" / items[i], previous)
        write(path, cached.read_bytes())
    available = 0
    for filename in items.values():
        path = DOWNLOAD / filename
        if not path.is_file():
            continue
        data = path.read_bytes()
        if f"{year} - OCAK".encode() in data[:512]:
            verify(data, year, filename.stem)
            available += 1
    release = {"year": year, "available": available, "total": len(items)}
    write(RELEASE, (json.dumps(release, indent=2) + "\n").encode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("year", type=int)
    parser.add_argument("region", choices=["turkiye", "avrupa", "dunya"])
    parser.add_argument("--sample", nargs="+", metavar="DIYANET_ID")
    parser.add_argument("--apply", action="store_true", help="Install a validated release into a clean deployment checkout")
    args = parser.parse_args()
    if args.sample and args.apply:
        parser.error("Örnek deneme yayın yapamaz")
    update(args.year, args.region, args.sample, args.apply)
