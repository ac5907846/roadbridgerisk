"""Check that data/study.json agrees with the results files and that the page has what it needs.

Inputs:  data/study.json, 02_analysis/*/results, the files of the app
Outputs: prints PASS or the list of problems; exit code 1 if any
Method:  every mean of every factor is compared with table2_means_ranks_tests.csv; the components with
         component_statistics.csv; the text files are scanned for the style rules (dash characters, the banned
         word, a leading zero in a visible text); the JavaScript files are parsed by node.
Usage:   python tests/verify.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import pandas as pd

APP = Path(__file__).resolve().parents[1]
A = APP.parent / "02_analysis"
DASHES = ((chr(0x2014), "em dash"), (chr(0x2013), "en dash"), (chr(0x2212), "minus sign"))


def results(prefix):
    return next(p for p in sorted(A.iterdir()) if p.name.startswith(prefix)) / "results"


def main():
    problems = []
    study = json.load(open(APP / "data" / "study.json", encoding="utf-8"))
    t2 = pd.read_csv(results("02_") / "table2_means_ranks_tests.csv").set_index("item")
    cs = pd.read_csv(results("03_") / "component_statistics.csv").set_index("component")
    if len(study["factors"]) != len(t2):
        problems.append("number of factors")
    for f in study["factors"]:
        r = t2.loc[f["id"]]
        if abs(f["mean"] - r["mean_overall"]) > 0.0006 or f["rank"] != int(r["rank_overall"]):
            problems.append(f"mean or rank of {f['id']}")
        for g, v in f["means"].items():
            if abs(v - r[f"mean_{g}"]) > 0.0006:
                problems.append(f"mean of {f['id']} for {g}")
    for c in study["components"]:
        if abs(c["mean"] - cs.loc[c["id"], "mean"]) > 0.0006:
            problems.append(f"component {c['id']}")
    files = list(APP.glob("*.html")) + list(APP.glob("js/*.js")) + list(APP.glob("css/*.css")) + [APP / "data" / "study.json"]
    for path in files:
        text = path.read_text(encoding="utf-8")
        for ch, name in DASHES:
            if ch in text:
                problems.append(f"{name} in {path.name}")
        if re.search("corp" + "us", text, re.I):
            problems.append(f"banned word in {path.name}")
    for path in APP.glob("js/*.js"):
        run = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
        if run.returncode:
            problems.append(f"syntax of {path.name}: {run.stderr.strip()[:200]}")
        visible = re.findall(r"text: '([^']*)'", path.read_text(encoding="utf-8"))
        if any(re.search(r"(?<![\d.])0\.\d", v) for v in visible):
            problems.append(f"leading zero in a visible text of {path.name}")
    print("PASS" if not problems else "\n".join(problems))
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
