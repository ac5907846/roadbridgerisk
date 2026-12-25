"""Write data/study.json, the only data file the web app reads.

Inputs:  02_analysis/01_* to 04_*/results and 06_*/results (the same files the manuscript is built from)
Outputs: 05_web_app/data/study.json   aggregated results only: no answer of a single respondent
Method:  group sizes, the mean rating of each of the 44 risk factors overall and by group with the tests, the
         four components with their factors, loadings and scores by group, the agreement statistics, and the
         project records: the completed projects and, for each factor, the projects whose completion report
         documents it (counts only, no text of a report).
Usage:   python build_data.py
"""
import json
import sys
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
A = HERE.parent / "02_analysis"
sys.path.insert(0, str(A / "00_shared"))
from constants import CATEGORY_OF, COMPONENT_NAME, ITEMS, LABEL, PHASE_OF, SHORT  # noqa: E402

GROUPS = ["Contractor", "Owner", "Consultant", "Public", "Private", "State budget", "Other sources"]


def results(prefix):
    return next(p for p in sorted(A.iterdir()) if p.name.startswith(prefix)) / "results"


def main():
    r1, r2, r3, r4 = (results(p) for p in ("01_", "02_", "03_", "04_"))
    rel = json.load(open(r1 / "reliability.json"))
    ra = json.load(open(r2 / "rank_agreement.json"))
    ad = json.load(open(r3 / "adequacy.json"))
    rob = json.load(open(r4 / "summary.json"))
    prof = pd.read_csv(r1 / "table1_profile.csv")
    t2 = pd.read_csv(r2 / "table2_means_ranks_tests.csv").set_index("item")
    load = pd.read_csv(r3 / "loadings_retained.csv").set_index("item")
    cs = pd.read_csv(r3 / "component_statistics.csv").set_index("component")
    t3 = pd.read_csv(r3 / "table3_components.csv")
    share = t3.groupby("component")["variance_percent"].first()
    r6 = results("06_")
    rec = json.load(open(r6 / "perception_records.json", encoding="utf-8"))
    fr = pd.read_csv(r6 / "factor_records.csv").set_index("item")
    pro = pd.read_csv(r6 / "projects.csv")
    pro = pro[pro["road_or_bridge"]].sort_values(["start", "short_name"]).reset_index(drop=True)
    documented = {f: [i for i, s in enumerate(pro["factors"].fillna("")) if f in s.split()] for f in ITEMS}
    role_n = prof[prof["variable"] == "Project role"].set_index("category")["n"]
    sizes = {"Contractor": int(role_n["Contractor"]), "Owner": int(role_n["Owner or project management unit"]),
             "Public": rel["public_n"], "Private": rel["private_n"], "State budget": rel["state_budget_n"],
             "Other sources": rel["n"] - rel["state_budget_n"]}
    sizes["Consultant"] = rel["n"] - sizes["Contractor"] - sizes["Owner"]

    factors = []
    for f in ITEMS:
        r = t2.loc[f]
        kept = f in load.index
        factors.append({
            "id": f, "short": SHORT[f], "label": LABEL[f], "phase": PHASE_OF[f], "category": CATEGORY_OF[f],
            "mean": round(float(r["mean_overall"]), 3), "sd": round(float(r["sd_overall"]), 3),
            "rank": int(r["rank_overall"]),
            "means": {g: round(float(r[f"mean_{g}"]), 3) for g in GROUPS},
            "p": {k: round(float(r[f"{k}_p"]), 4) for k in ("role", "sector", "capital")},
            "p_adjusted": {k: round(float(r[f"{k}_p_bh"]), 4) for k in ("role", "sector", "capital")},
            "component": load.loc[f, "component"] if kept else None,
            "loading": round(float(load.loc[f, load.loc[f, "component"]]), 3) if kept else None,
            "records": {"n": int(fr.loc[f, "n_projects"]), "share": round(float(fr.loc[f, "share_projects"]), 4),
                        "rank": int(fr.loc[f, "record_rank"]), "delay": int(fr.loc[f, "n_delay"]),
                        "cost_increase": int(fr.loc[f, "n_cost_increase"]),
                        "lenders": {"World Bank": int(fr.loc[f, "n_World Bank"]), "JICA": int(fr.loc[f, "n_JICA"])},
                        "projects": documented[f]}})
    components = []
    for c in sorted(cs.index, key=lambda k: -share[k]):
        r = cs.loc[c]
        components.append({
            "id": c, "name": COMPONENT_NAME[c], "factors": list(t3[t3["component"] == c]["item"]),
            "alpha": round(float(r["cronbach_alpha"]), 3), "variance_percent": round(float(share[c]), 1),
            "mean": round(float(r["mean"]), 3), "means": {g: round(float(r[f"mean_{g}"]), 3) for g in GROUPS},
            "p": {"role": round(float(r["role_p"]), 3), "sector": round(float(r["sector_p"]), 3),
                  "capital": round(float(r["capital_p"]), 3)}})
    cor = rec["correlation"]
    other = [v["rho"] for k, v in cor.items() if k not in ("all effects", "with lower cost")]
    records = {
        "reports": rec["n_reports"], "projects": rec["n_projects"], "lenders": rec["projects_by_funder"],
        "approval_years": rec["approval_years"], "report_years": rec["report_years"],
        "passages_counted": rec["n_passages_counted"], "factors_documented": rec["factors_documented"],
        "median_factors": rec["median_factors_per_project"],
        "rho": cor["all effects"]["rho"], "p": round(cor["all effects"]["p"], 4),
        "rho_min": min(other), "rho_max": max(other),
        "late": rec["time"]["n_late"], "median_delay_months": rec["time"]["median_delay_months"],
        "time_median_percent": round(100 * (rec["time"]["median_ratio"] - 1)),
        "over_cost": rec["cost"]["n_over"], "cost_median_percent": round(100 * rec["cost"]["median_ratio"]),
        "median_share": round(float(fr["share_projects"].median()), 4),
        "median_rating": round(float(fr["survey_mean"].median()), 3),
        "list": [{"name": p.short_name, "lender": p.funder, "year": int(str(p.start)[:4]),
                  "planned_months": int(p.planned_months), "actual_months": int(p.actual_months),
                  "cost_ratio": round(float(p.cost_ratio), 2), "factors": int(p.n_factors)} for p in pro.itertuples()],
    }
    study = {
        "title": "Risk structure of road and bridge projects in Vietnam",
        "n": rel["n"], "n_factors": len(ITEMS), "n_retained": len(load), "sizes": sizes,
        "scale": "Importance of the risk factor on a five-point scale from 1 (very low) to 5 (very high)",
        "survey_period": "April to October 2023",
        "grand_mean": rel["grand_mean"], "alpha": rel["alpha_44_items"],
        "state_budget_percent": rel["state_budget_percent"],
        "views": [{"id": "sector", "x": "Public", "y": "Private", "name": "Public and private sector"},
                  {"id": "role", "x": "Owner", "y": "Contractor", "name": "Owners and contractors"},
                  {"id": "capital", "x": "State budget", "y": "Other sources", "name": "State budget and other capital"},
                  {"id": "records", "kind": "records", "name": "Ratings and project records"}],
        "agreement": {"kendall_w_roles": ra["kendall_w_roles"],
                      "rho": {"sector": ra["spearman"]["Public vs Private"]["rho"],
                              "role": ra["spearman"]["Contractor vs Owner"]["rho"],
                              "capital": ra["spearman"]["State budget vs Other sources"]["rho"]},
                      "unadjusted_below_05": {"role": ra["role_significant_p05"], "sector": ra["sector_significant_p05"],
                                              "capital": ra["capital_significant_p05"]},
                      "adjusted_below_05": {"role": ra["role_significant_after_bh"],
                                            "sector": ra["sector_significant_after_bh"],
                                            "capital": ra["capital_significant_after_bh"]}},
        "structure": {"variance_percent": ad["retained_items"]["variance_explained_percent"],
                      "kmo": ad["retained_items"]["kmo"],
                      "first_component_percent": ad["retained_items"]["first_unrotated_component_percent"],
                      "parallel_analysis_components": rob["parallel_analysis_components"]["retained items"],
                      "bootstrap_resamples": rob["bootstrap_resamples"],
                      "congruence_median_min": min(rob["congruence_median"].values())},
        "records": records, "factors": factors, "components": components,
    }
    out = HERE / "data" / "study.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(study, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"study.json written: {len(factors)} factors, {len(components)} components, {len(records['list'])} projects, "
          f"{out.stat().st_size} bytes")


if __name__ == "__main__":
    main()
