"""Export the data the demos run on, and the answers the original projects give for it.

    python scripts/export-demo-data.py <folder that holds the amended, linecheck and resurvey clones>

Writes src/data/*.json, which the site ships, and tests/fixtures/*.json, which hold the original
Python code's own answers. The unit tests check the TypeScript ports against those.
Needs: pip install pymupdf
"""

from __future__ import annotations

import dataclasses
import json
import sys
from pathlib import Path

SOURCES = Path(sys.argv[1]).resolve()
SITE = Path(__file__).resolve().parent.parent
DATA, FIXTURES = SITE / "src/data", SITE / "tests/fixtures"


def write(path: Path, value) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{path.relative_to(SITE)}  {path.stat().st_size / 1024:.0f} KB")


def linecheck() -> None:
    sys.path.insert(0, str(SOURCES / "linecheck"))
    from linecheck.harness import load_attempts, load_questions
    from linecheck.pages import load_folder
    from linecheck.verify import verify

    fixtures = SOURCES / "linecheck/fixtures"
    questions = load_questions(fixtures / "questions.json")
    attempts = load_attempts(fixtures / "attempts.json")
    clients = {q.client: load_folder(fixtures / "clients" / q.client) for q in questions}

    def page(p):
        return {"doc": p.doc, "page": p.number, "form": p.form, "formName": p.form_name, "year": p.year,
                "amended": p.amended, "prepared": p.prepared,
                "rows": [[r.line, r.label, r.amount_text, r.value] for r in p.rows.values()]}

    def verdict(v):
        return {"status": v.status, "checks": [[c.name, c.ok, c.detail, c.citation] for c in v.checks]}

    write(DATA / "linecheck.json", {
        "questions": [{"id": q.id, "client": q.client, "prompt": q.prompt, "year": q.year,
                       "targets": [dataclasses.asdict(t) for t in q.targets], "combine": q.combine,
                       "invariant": q.invariant, "gold": q.gold} for q in questions],
        "attempts": {k: [{"answer": a.answer, "mode": a.mode, "citations": [dataclasses.asdict(c) for c in a.citations]}
                         for a in v] for k, v in attempts.items()},
        "pages": {k: [page(p) for p in v] for k, v in clients.items()},
    })

    # Every scripted attempt, then each one again with its answer, value, line or page knocked off by a little.
    cases = []
    for q in questions:
        for a in attempts[q.id]:
            variants = [a]
            if a.answer is not None:
                variants.append(dataclasses.replace(a, answer=a.answer + 100))
            for i, c in enumerate(a.citations):
                for change in ({"value": c.value + 500}, {"line": "99"}, {"line": "7"}, {"page": 1}, {"page": 40},
                               {"value": -c.value - 1}):
                    moved = list(a.citations)
                    moved[i] = dataclasses.replace(c, **change)
                    variants.append(dataclasses.replace(a, citations=tuple(moved)))
                variants.append(dataclasses.replace(a, citations=a.citations + (c,)))
            for v in variants:
                cases.append({"question": q.id, "answer": v.answer,
                              "citations": [dataclasses.asdict(c) for c in v.citations],
                              "expected": verdict(verify(q, v, clients[q.client]))})
    write(FIXTURES / "linecheck.json", cases)


def resurvey() -> None:
    sys.path.insert(0, str(SOURCES / "resurvey"))
    import collections

    from resurvey import checks, evaluate, treatments

    snapshot = json.loads((SOURCES / "resurvey/data/brookline.json").read_text(encoding="utf-8"))
    surveys = [checks.Survey(s["id"], int(s["id"]), s.get("date")) for s in snapshot["surveys"]]
    prev, now = surveys[-2:]
    ids = collections.Counter(s["id"] for s in snapshot["segments"])
    rated = [s for s in snapshot["segments"]
             if s["scores"].get(prev.id) is not None and s["scores"].get(now.id) is not None]

    points = [p for s in rated for line in s["geometry"] for p in line]
    west, east = min(p[0] for p in points), max(p[0] for p in points)
    south, north = min(p[1] for p in points), max(p[1] for p in points)
    squash = 0.7385  # cos(42.33 degrees): a degree of longitude is shorter than one of latitude here
    scale = 1000 / ((east - west) * squash)

    def path(lines):
        out = []
        for line in lines:
            xy = []
            for lon, lat in line:
                q = [round((lon - west) * squash * scale, 1), round((north - lat) * scale, 1)]
                if not xy or q != xy[-1]:
                    xy.append(q)
            out.append(xy)
        return out

    def utility(s):
        return checks._utility(s, prev.year, now.year)

    write(DATA / "resurvey.json", {
        "prev": {"id": prev.id, "year": prev.year}, "now": {"id": now.id, "year": now.year},
        "years": checks.elapsed_years(prev, now), "height": round((north - south) * scale, 1),
        "segments": [{
            "name": s["name"], "area": s["area_sy"], "was": s["scores"][prev.id],
            "again": (s.get("rescored") or {}).get(prev.id), "now": s["scores"][now.id],
            "work": [[treatments.kind(w["treatment"]), w["treatment"], w["year"], w.get("after_survey")]
                     for w in checks._work_in(s, prev.year)],
            "unreadable": checks._unreadable(s, prev.year), "utility": utility(s),
            "copies": ids[s["id"]] if s["id"] else 0, "adjusted": evaluate.labels(s)[0], "line": path(s["geometry"]),
        } for s in rated]})

    def answers(cfg):
        verdicts = checks.run(snapshot, cfg)
        score = evaluate.score(snapshot, verdicts)
        return verdicts, {"flagged": score.flagged, "status": score.by_status, "adjusted": score.adjusted,
                          "caught": score.all_checks.adjusted_flagged,
                          "caughtIndependent": score.independent_checks_only.adjusted_flagged}

    base = checks.Config()
    verdicts, summary = answers(base)
    fixture = {"default": {**summary, "segments": [
        [v.name, v.status, [f.check for f in v.findings], [f.detail for f in v.findings], round(v.signed_cost_delta, 2),
         round(v.plan_score, 4), v.cliff_edge] for v in verdicts]}, "configs": []}
    for change in ({"gain_tolerance": 2.0}, {"gain_tolerance": 5.0}, {"gain_tolerance": 12.0}, {"gain_tolerance": 20.0},
                   {"drop_noise": 0.0}, {"drop_noise": 12.0}, {"rescore_tolerance": 5.0}, {"rescore_tolerance": 30.0},
                   {"gain_tolerance": 4.0, "drop_noise": 9.0, "rescore_tolerance": 22.0}):
        fixture["configs"].append({"change": change, **answers(dataclasses.replace(base, **change))[1]})
    write(FIXTURES / "resurvey.json", fixture)


def amended() -> None:
    sys.path.insert(0, str(SOURCES / "amended"))
    from amended.facts import differences

    cases = []
    for policy in ("8f", "10a"):
        report = json.loads((SOURCES / f"amended/report/{policy}.json").read_text(encoding="utf-8"))
        for c in report["changes"]:
            if not (c.get("old") and c.get("new")) or c["status"] in ("same", "moved"):
                continue
            old, new = c["old"]["text"], c["new"]["text"]
            if max(len(old), len(new)) <= 260 and "|" not in old + new:
                cases.append([old, new])
    edits = [("30", "27"), ("must", "should"), ("shall", "may"), (" not ", " "), ("six", "nine"), ("days", "weeks"),
             ("one", "two"), ("is ", "is not "), ("year", "month")]
    for old, new in list(cases):
        for a, b in edits:
            if a in new:
                cases.append([old, new.replace(a, b, 1)])
    cases += [
        ["The payor shall not refuse without cause.", "The payor shall refuse without cause."],
        ["Bill 97153 for up to 8 units.", "Bill 97155 for up to 8 units."],
        ["Children aged 3 to 5 years", "Children aged 3 to 6 years"],
        ["Submit within 30 days", "Submit within 30 calendar days"],
        ["Covers 21 years", "Covers 21"],
    ]
    write(FIXTURES / "amended.json", [[old, new, differences(old, new)] for old, new in cases])


if __name__ == "__main__":
    linecheck()
    resurvey()
    amended()
