"""Download public, server-rendered IGP tables. Python 3.10+, curl."""
import csv
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

BASE = Path(__file__).resolve().parent / "dist" / "data"
POINTS = dict(A=20, B=17.5, C=15, D=12.5, E=10, S=5, U=0)
MISSING = {"New Programme", "", "NA", "—", "-", "N.A.", "N/A"}

class Table(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows, self.cell = [], None
    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.rows.append([])
        if tag in ("td", "th"):
            self.cell = []
    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.rows[-1].append("".join(self.cell).strip())
            self.cell = None

def parse(page, uni, url):
    table = Table()
    table.feed(page)
    header, sub, *rows = table.rows
    years = [int(ay[:4]) for ay in header[3:]]
    assert sub == ["Grade","RP90(old)","RP70(new)","GPA","Intake"] * len(years)
    for row in rows:
        assert len(row) == 3 + len(sub)
        for i, year in enumerate(years):
            grade, rp90, rp70, gpa, places = row[3+i*5:8+i*5]
            yield dict(university=uni, programme=row[1], faculty=row[2], year=year,
                       grade=grade, source_rp90=rp90, source_rp70=rp70, gpa=gpa, intake=places, source=url)

def scores(grade):
    if grade in MISSING:
        return None, None
    if not re.fullmatch("[A-ESU]{3}/[A-ESU]", grade):
        raise ValueError(grade)
    h2 = sum(POINTS[g] for g in grade[:3])
    # GP and PW at C on the old scale. Only GP at C in the 70-point comparison.
    return h2 + POINTS[grade[-1]] / 2 + 15, h2 + 7.5

def clean(raw):
    def number(key, cast):
        value = raw[key]
        return None if value in MISSING else cast(value.replace(",", ""))
    rp90, rp70 = scores(raw["grade"])
    return dict(uni=raw["university"], name=raw["programme"].removesuffix("NEW").rstrip("*").strip(),
                faculty=raw["faculty"], year=raw["year"], grade=raw["grade"] if rp90 else None,
                rp90=rp90, rp70=rp70, gpa=number("gpa",float), intake=number("intake",int), source=raw["source"])

def csv_file(name, rows):
    with (BASE / name).open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)

def main():
    raw = []
    if "--offline" in sys.argv:
        with (BASE / "raw.csv").open(encoding="utf-8") as f:
            raw = [dict(r, year=int(r["year"])) for r in csv.DictReader(f)]
    else:
        for uni in ("NUS","NTU","SMU"):
            url = f"https://sgschoolkaki.com/{uni.lower()}-igp-historical"
            if len(sys.argv) > 1:
                page = (Path(sys.argv[1])/f"intake-{uni.lower()}.html").read_text()
            else:
                page = subprocess.check_output(["curl","-fsSL","--max-time","45",url]).decode()
            raw.extend(parse(page, uni, url))
    rows = [clean(r) for r in raw]
    assert len({(r["uni"],r["name"],r["year"]) for r in rows}) == len(rows)
    assert all(r["gpa"] is None or 0 <= r["gpa"] <= 4 for r in rows)
    observed = [r for r in rows if any(r[k] is not None for k in ["rp90","gpa","intake"])]
    BASE.mkdir(exist_ok=True)
    csv_file("raw.csv", raw)
    csv_file("igp.csv", observed)
    (BASE/"igp.json").write_text(json.dumps(observed, ensure_ascii=False, indent=1)+"\n")
    print(len(raw),"cells,",len(observed),"observed,",sum(bool(r["grade"]) for r in rows),"grade profiles")
    for r, orig in zip(rows,raw):
        if r["rp90"] and float(orig["source_rp90"]) != r["rp90"]:
            print("Check archive RP90:",orig)

if __name__ == "__main__":
    main()
