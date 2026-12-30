"""Verify the published snapshot with the Python standard library."""
from collections import Counter
import csv
import json
from pathlib import Path

site = Path(__file__).resolve().parents[1] / "site"
for file in ("index.html", "brief.html", "style.css", "brief.css", "app.js",
             "funding.js", "mark.svg", "lines.svg", "preview.png"):
    assert (site/file).stat().st_size > 0, file

js = (site/"data.js").read_text()
data = json.loads(js.split("const DATA = ", 1)[1].strip().removesuffix(";"))
rows = data["rows"]
with (site/"ai-at-work.csv").open(newline="") as f:
    exported = list(csv.DictReader(f))
assert len(exported) == len(rows) == len({r["name"] for r in rows}) == 145
assert [r["id"] for r in rows] == list(range(1,146))
assert [Counter(r["role"] for r in rows)[role] for role in data["groups"]["role"]] == [30,78,17,20]
assert sum(r["kind"] == "mismatch" for r in rows) == 6
fields = dict(research_id="id", company="name", industry="industry", primary_workflow="workflow",
              responsibility="role", pricing_model="model", terms="terms", work="work",
              financing_note_unverified="funding", reference_type="kind", reference_url="url",
              largest_eligible_round_usd="roundUSD", round_exclusion="roundExclusion")
for r, record in zip(rows, exported):
    for group, labels in data["groups"].items():
        assert r[group] in labels, (r["id"],group)
    for column, key in fields.items():
        assert record[column] == str(r.get(key) or ""), (r["id"],column)
    assert not r["url"] if r["kind"] == "mismatch" else r["url"].startswith("https://")
    assert bool(r["roundUSD"]) != bool(r["roundExclusion"])
rounds = [r["roundUSD"] for r in rows if r["roundUSD"]]
assert len(rounds) == 73 and sum(rounds) == 2_991_200_000
print("Verified 145 profiles, CSV consistency and 73 selected rounds.")
