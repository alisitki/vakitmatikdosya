import calendar
from contextlib import redirect_stdout, redirect_stderr
from datetime import date, datetime, timedelta
from io import StringIO
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import prayer_calendar as pc


def annual(year, ident):
    rows = []
    d = date(year, 1, 1)
    while d.year == year:
        cells = [f"{d.day:02} {pc.MONTHS[d.month - 1]} {year}", "Hicri", "06:05", "07:45", "12:31", "15:10", "17:20", "18:55"]
        rows.append("<tr>" + "".join(f"<td>{v}</td>" for v in cells) + "</tr>")
        d += timedelta(days=1)
    return (f'<script>var ilceId = {ident};</script>Kıble Açısı</div><div>155</div>'
            '<table id="yourTable"><tr>' + "".join(f"<th>{c}</th>" for c in pc.COLUMNS) +
            "</tr>" + "".join(rows) + "</table>")


class CalendarTests(unittest.TestCase):
    def test_directory_rollover(self):
        previous = pc.locations(2026)
        current = pc.locations(2027)
        self.assertEqual(len(previous), 8505)
        self.assertEqual(len(current), 8607)
        self.assertEqual(len({p.parts[0] for p in current.values()}), 208)
        self.assertEqual(sum(pc.group(p) == "turkiye" for p in current.values()), 869)
        self.assertEqual(sum(pc.group(p) == "avrupa" for p in current.values()), 4494)
        self.assertEqual(sum(pc.group(p) == "dunya" for p in current.values()), 3244)
        self.assertEqual(set(current.values()) - set(previous.values()),
                         {p for i, p in current.items() if i not in previous})
        self.assertEqual({p for p in previous.values() if pc.group(p) == "turkiye"},
                         {p for p in current.values() if pc.group(p) == "turkiye"})
        self.assertIn("10003", previous)
        self.assertNotIn("10003", current)
        self.assertNotIn("33417", previous)
        self.assertEqual(current["33417"], Path("KUZEY_KIBRIS/GEÇİTKALE.txt"))
        self.assertEqual(current["33334"], Path("DANIMARKA/KALUNDBORG.txt"))
        self.assertIn("33392", previous)
        self.assertNotIn("33392", current)
        self.assertNotIn("15170", previous)
        self.assertEqual(current["15170"], Path("LETONYA/RIGA.txt"))
        self.assertEqual(current["9009"], Path("ABD/VIRGINIA/RICHMOND.txt"))
        self.assertEqual(current["12264"], Path("MYANMAR/YANGON.txt"))

    def test_exact_dates_times_identity_and_legacy_layout(self):
        for year in (2027, 2028):
            page = annual(year, "9206")
            days, angle = pc.parse_year(page, "9206", year)
            data = pc.render(year, "ANKARA", days, angle)
            pc.verify(data, year, "ANKARA")
            self.assertEqual(len(days), 366 if calendar.isleap(year) else 365)
            self.assertEqual(data.count(b"\x12"), 12)
            for invalid in (page.replace("17:20", "1.00:", 1),
                            page.replace("02 Ocak", "01 Ocak", 1),
                            page.replace("ilceId = 9206", "ilceId = 9220"),
                            page.replace(str(year), str(year - 1))):
                with self.assertRaises(ValueError):
                    pc.parse_year(invalid, "9206", year)

    def test_annual_table_takes_precedence(self):
        annual_page = annual(2027, "9206")
        monthly = annual_page.replace('id="yourTable"', 'aria-describedby="table-caption-monthly"')
        page = monthly.replace("06:05", "05:05", 1) + annual_page
        with tempfile.TemporaryDirectory() as cache, patch.object(pc, "page", return_value=page):
            result = pc.collect("9206", Path("TURKIYE/ANKARA/ANKARA.txt"), 2027, Path(cache))
            self.assertIn(b"01   06 05  07 45", result.read_bytes())
            self.assertNotIn(b"01   05 05  07 45", result.read_bytes())

    def test_release_order_and_retry(self):
        items = {"9206": Path("TURKIYE/ANKARA/ANKARA.txt"), "9220": Path("TURKIYE/ANKARA/POLATLI.txt"),
                 "11021": Path("ALMANYA/BADEN/MANNHEIM.txt"), "20072": Path("ABD/ALASKA/GALENA.txt")}
        bad = {"9220", "20072"}
        def source(ident):
            page = annual(2027, ident)
            return page.replace("17:20", "1.00:", 1) if ident in bad else page
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            with patch.multiple(pc, DOWNLOAD=base / "public/download", RELEASE=base / "release.json", CACHE=base / "cache"), \
                 patch.object(pc, "locations", return_value=items), patch.object(pc, "page", side_effect=source), \
                 patch.object(pc, "datetime") as clock, redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                clock.now.return_value = datetime(2027, 1, 1)
                pc.RELEASE.write_text('{"year":2026,"available":4,"total":4}')
                for filename in items.values():
                    pc.write(pc.DOWNLOAD / filename, b"2026 - OCAK")
                with self.assertRaises(ValueError):
                    pc.update(2027, "turkiye", None, True)
                self.assertEqual(json.loads(pc.RELEASE.read_text())["year"], 2026)
                self.assertTrue(all((pc.DOWNLOAD / p).read_bytes() == b"2026 - OCAK" for p in items.values()))
                bad.remove("9220")
                pc.update(2027, "turkiye", None, True)
                self.assertEqual(json.loads(pc.RELEASE.read_text())["available"], 2)
                self.assertEqual((pc.DOWNLOAD / items["11021"]).read_bytes(), b"2026 - OCAK")
                self.assertEqual((base / "archive/2026" / items["9220"]).read_bytes(), b"2026 - OCAK")
                pc.update(2027, "avrupa", None, True)
                pc.update(2027, "dunya", None, True)
                self.assertEqual(json.loads(pc.RELEASE.read_text())["available"], 3)
                bad.clear()
                pc.update(2027, "dunya", None, True)
                self.assertEqual(json.loads(pc.RELEASE.read_text())["available"], 4)
                with patch.object(pc, "page", side_effect=AssertionError("already published")):
                    pc.update(2027, "turkiye", None, True)


if __name__ == "__main__":
    unittest.main()
