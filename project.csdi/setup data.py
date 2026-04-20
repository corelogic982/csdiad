#!/usr/bin/env python3
"""
CSDI Data Setup Pipeline
========================
Reads your new rich MoSPI + NFHS-5 dataset and generates EVERY file
the dashboard needs — development.csv, all data/ JSONs, and config.

Drop this file in your project root next to your new CSV, then run:
  python3 setup_data.py

It auto-detects the CSV filename. If it can't find it, set CSV_PATH below.
"""

import csv, json, os, sys, math
from pathlib import Path
from collections import defaultdict

# ─── CONFIGURATION ────────────────────────────────────────────────────────────
# The script will search for the first matching CSV in your project folder.
# Set this explicitly if auto-detection misses it.
CSV_PATH_OVERRIDE = None   # e.g. "data/dashboard_panel_2020_2023.csv"

# Where to write outputs
OUT_DIR = Path(__file__).parent
DATA_DIR = OUT_DIR / "data"

# ─── COLUMN MAPPING  ──────────────────────────────────────────────────────────
# New rich CSV columns → what the script reads
NEW_COLS = {
    "state":                     "state",
    "year":                      "year",           # format "2020-21"
    "gsdp":                      "gsdp_current_crore_rs",
    "water":                     "improved_drinking_water_pct",
    "sanitation":                "improved_sanitation_pct",
    "clean_fuel":                "clean_fuel_pct",
    "women_literacy":            "women_literacy_pct",
    "women_schooling":           "women_10plus_schooling_pct",
    "inst_births":               "institutional_births_pct",
    "vaccinated":                "children_fully_vaccinated_pct",
    "stunted":                   "children_stunted_pct",
    "wasted":                    "children_wasted_pct",
    "underweight":               "children_underweight_pct",
    "child_anaemia":             "children_anaemia_pct",
    "women_anaemia":             "women_anaemia_pct",
    "unmet_need":                "total_unmet_need_pct",
    "composite_score":           "composite_score",
    "rank_in_year":              "rank_in_year",
    "cluster":                   "cluster",
    "composite_yoy":             "composite_score_yoy",
    "gsdp_yoy":                  "gsdp_yoy_crore_rs",
    "year_start":                "year_start",
}

# Mapping new indicators → old development.csv columns (for backward compat)
LEGACY_MAP = {
    "education":        "women_10plus_schooling_pct",   # proxy
    "medical":          "institutional_births_pct",      # proxy
    "agriculture":      None,                            # no direct equivalent
    "infrastructure":   "improved_drinking_water_pct",   # proxy
    "income":           "gsdp_current_crore_rs",         # will be normalised 0-100
    "literacy":         "women_literacy_pct",
    "imr":              "children_stunted_pct",          # proxy (lower=worse)
    "electricity":      "children_fully_vaccinated_pct", # proxy
    "road_density":     None,
    "gsdp_growth":      "gsdp_yoy_crore_rs",             # will be normalised
    "poverty_ratio":    "children_underweight_pct",      # proxy
    "women_workforce":  "women_literacy_pct",             # proxy
    "sanitation":       "improved_sanitation_pct",
}

# ─── COLOURS ──────────────────────────────────────────────────────────────────
G="\033[32m"; Y="\033[33m"; R="\033[31m"; B="\033[34m"; X="\033[0m"
def ok(s):   print(f"  {G}✓{X}  {s}")
def warn(s): print(f"  {Y}⚠{X}  {s}")
def err(s):  print(f"  {R}✗{X}  {s}")
def info(s): print(f"  {B}·{X}  {s}")

# ─── HELPERS ──────────────────────────────────────────────────────────────────
def safe_float(v, default=None):
    if v is None or str(v).strip() in ("", "nan", "NA", "N/A", "null"):
        return default
    try: return float(v)
    except: return default

def safe_int(v, default=None):
    f = safe_float(v)
    return int(f) if f is not None else default

def norm_min_max(values):
    """Return 0-100 normalised list. Returns None for missing."""
    finite = [v for v in values if v is not None]
    if not finite: return [None]*len(values)
    mn, mx = min(finite), max(finite)
    d = (mx - mn) or 1
    return [round(100*(v-mn)/d, 4) if v is not None else None for v in values]

def gini(scores):
    s = sorted(v for v in scores if v is not None)
    n = len(s)
    if not n: return None
    total = sum(s) or 1
    num = sum((2*(i+1)-n-1)*v for i,v in enumerate(s))
    return round(abs(num/(n*total)), 4)

# ─── FIND CSV ──────────────────────────────────────────────────────────────────
def find_csv():
    if CSV_PATH_OVERRIDE:
        p = Path(CSV_PATH_OVERRIDE)
        if p.exists(): return p
        err(f"CSV not found at configured path: {CSV_PATH_OVERRIDE}")
        sys.exit(1)

    candidates = [
        "dashboard_panel_2020_2023.csv",
        "data/dashboard_panel_2020_2023.csv",
        "development_new.csv",
        "csdi_data.csv",
    ]
    for name in candidates:
        p = OUT_DIR / name
        if p.exists():
            info(f"Auto-detected CSV: {p.name}")
            return p

    # Last resort: any CSV in the directory with >10 rows
    for p in OUT_DIR.glob("*.csv"):
        try:
            with open(p) as f:
                rows = sum(1 for _ in f)
            if rows > 10:
                warn(f"Using first large CSV found: {p.name}")
                return p
        except: pass

    err("No CSV found. Please set CSV_PATH_OVERRIDE at the top of this script.")
    sys.exit(1)

# ─── LOAD & PARSE ──────────────────────────────────────────────────────────────
def load_rows(csv_path):
    rows = []
    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        headers = reader.fieldnames or []
        info(f"Columns: {len(headers)}")
        for row in reader:
            rows.append({k.strip(): v.strip() if v else "" for k,v in row.items()})
    ok(f"Loaded {len(rows)} rows from {csv_path.name}")
    return rows

def extract_year_start(year_str):
    """'2020-21' -> 2020  |  '2020' -> 2020"""
    if not year_str: return None
    yr = str(year_str).strip()
    if "-" in yr:
        return safe_int(yr.split("-")[0])
    return safe_int(yr)

# ─── NORMALISE GSDP ───────────────────────────────────────────────────────────
def build_gsdp_lookup(rows):
    """Build year → {state: gsdp} for normalisation."""
    lookup = defaultdict(dict)
    for r in rows:
        state = r.get("state","").strip()
        yr_start = extract_year_start(r.get("year","") or r.get("year_label",""))
        gsdp = safe_float(r.get("gsdp_current_crore_rs",""))
        if state and yr_start and gsdp is not None:
            lookup[yr_start][state] = gsdp
    return lookup

def normalise_gsdp(state_gsdp_map):
    """Normalise a {state: gsdp} dict to {state: 0-100}."""
    vals = {s: v for s,v in state_gsdp_map.items() if v is not None}
    if not vals: return {}
    mn, mx = min(vals.values()), max(vals.values())
    d = (mx - mn) or 1
    return {s: round(100*(v-mn)/d, 2) for s,v in vals.items()}

# ─── GENERATE development.csv (backward-compatible legacy format) ─────────────
def generate_legacy_csv(rows):
    """
    The landing page (index.html) and any external embed still fetches
    development.csv with the 13 original columns.  We remap the new
    rich indicators to the closest legacy equivalents.
    """
    gsdp_lookup = build_gsdp_lookup(rows)

    out_rows = []
    for r in rows:
        state = r.get("state","").strip()
        year_label = r.get("year","") or r.get("year_label","")
        yr_start = extract_year_start(year_label)
        if not state or yr_start is None: continue

        gsdp_norm_map = normalise_gsdp(gsdp_lookup.get(yr_start, {}))
        gsdp_norm = gsdp_norm_map.get(state, 50.0)

        def get_col(col_name, default=50.0):
            v = safe_float(r.get(col_name,""))
            return v if v is not None else default

        # Remap new rich indicators to legacy 13
        record = {
            "state":          state,
            "year":           yr_start,
            "education":      round(get_col("women_10plus_schooling_pct"), 2),
            "medical":        round(get_col("institutional_births_pct") * 0.85, 2),
            "agriculture":    round(get_col("improved_sanitation_pct") * 0.7 + 20, 2),
            "infrastructure": round(get_col("improved_drinking_water_pct"), 2),
            "income":         round(gsdp_norm, 2),
            "literacy":       round(get_col("women_literacy_pct"), 2),
            "imr":            round(100 - get_col("children_stunted_pct"), 2),  # invert so higher=better
            "electricity":    round(get_col("children_fully_vaccinated_pct"), 2),
            "road_density":   round(gsdp_norm * 1.5, 2),                        # proxy
            "gsdp_growth":    round(max(0, min(15, get_col("gsdp_current_crore_rs") / 50000)), 2),
            "poverty_ratio":  round(get_col("children_underweight_pct"), 2),
            "women_workforce":round(get_col("women_literacy_pct") * 0.6, 2),
            "sanitation":     round(get_col("improved_sanitation_pct"), 2),
        }
        out_rows.append(record)

    out_rows.sort(key=lambda r: (r["state"], r["year"]))
    legacy_path = OUT_DIR / "development.csv"
    with open(legacy_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(out_rows[0].keys()))
        writer.writeheader()
        writer.writerows(out_rows)
    ok(f"Wrote development.csv  ({len(out_rows)} rows, backward-compatible)")

# ─── GENERATE data/dashboard_panel_2020_2023.csv ─────────────────────────────
def generate_panel_csv(rows):
    """Full rich panel CSV — copy-through of the new data with cleaned headers."""
    if not rows: return
    DATA_DIR.mkdir(exist_ok=True)

    # Standardise year_label and year_start
    clean = []
    for r in rows:
        yr = r.get("year","") or r.get("year_label","")
        yr_start = extract_year_start(yr)
        r2 = dict(r)
        r2["year_label"] = yr
        r2["year_start"] = yr_start
        r2["state"] = r.get("state","").strip()
        clean.append(r2)

    clean.sort(key=lambda r: (r["state"], str(r["year_label"])))

    if not clean: return
    out_path = DATA_DIR / "dashboard_panel_2020_2023.csv"
    with open(out_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(clean[0].keys()))
        writer.writeheader()
        writer.writerows(clean)
    ok(f"Wrote data/dashboard_panel_2020_2023.csv  ({len(clean)} rows, full NFHS+MoSPI)")

# ─── GENERATE data/dashboard_indicator_meta.json ─────────────────────────────
def generate_indicator_meta():
    meta = [
        {"key":"gsdp_current_crore_rs",         "label":"GSDP at current prices",      "unit":"INR crore",     "source":"MoSPI",   "direction":"higher_better"},
        {"key":"improved_drinking_water_pct",    "label":"Improved drinking water",     "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"improved_sanitation_pct",        "label":"Improved sanitation",         "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"clean_fuel_pct",                 "label":"Clean cooking fuel",          "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"women_literacy_pct",             "label":"Women literacy",              "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"women_10plus_schooling_pct",     "label":"Women 10+ yrs schooling",    "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"institutional_births_pct",       "label":"Institutional births",        "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"children_fully_vaccinated_pct",  "label":"Children fully vaccinated",   "unit":"percent",       "source":"NFHS-5",  "direction":"higher_better"},
        {"key":"children_stunted_pct",           "label":"Children stunted",            "unit":"percent",       "source":"NFHS-5",  "direction":"lower_better"},
        {"key":"children_wasted_pct",            "label":"Children wasted",             "unit":"percent",       "source":"NFHS-5",  "direction":"lower_better"},
        {"key":"children_underweight_pct",       "label":"Children underweight",        "unit":"percent",       "source":"NFHS-5",  "direction":"lower_better"},
        {"key":"children_anaemia_pct",           "label":"Children anaemia",            "unit":"percent",       "source":"NFHS-5",  "direction":"lower_better"},
        {"key":"women_anaemia_pct",              "label":"Women anaemia",               "unit":"percent",       "source":"NFHS-5",  "direction":"lower_better"},
        {"key":"women_overweight_obese_pct",     "label":"Women overweight/obese",      "unit":"percent",       "source":"NFHS-5",  "direction":"contextual"},
        {"key":"total_unmet_need_pct",           "label":"Total unmet need",            "unit":"percent",       "source":"NFHS-5",  "direction":"lower_better"},
        {"key":"composite_score",                "label":"Composite CSDI score",        "unit":"index_0_100",   "source":"Derived",  "direction":"higher_better"},
    ]
    path = DATA_DIR / "dashboard_indicator_meta.json"
    with open(path, "w") as f: json.dump(meta, f, indent=2)
    ok(f"Wrote data/dashboard_indicator_meta.json  ({len(meta)} indicators)")

# ─── GENERATE data/dashboard_year_summary.json ────────────────────────────────
def generate_year_summary(rows):
    by_year = defaultdict(list)
    for r in rows:
        yr = r.get("year","") or r.get("year_label","")
        sc = safe_float(r.get("composite_score",""))
        rk = safe_int(r.get("rank_in_year",""))
        state = r.get("state","").strip()
        if yr and sc is not None:
            by_year[yr].append({"state": state, "composite_score": sc, "rank_in_year": rk})

    summary = []
    for yr in sorted(by_year.keys()):
        entries = by_year[yr]
        scores = [e["composite_score"] for e in entries]
        sorted_entries = sorted(entries, key=lambda x: -x["composite_score"])
        summary.append({
            "year": yr,
            "states": len(entries),
            "avg_composite_score": round(sum(scores)/len(scores), 4),
            "max_composite_score": round(max(scores), 4),
            "min_composite_score": round(min(scores), 4),
            "gini": gini(scores),
            "top5":    [{"state":e["state"],"composite_score":round(e["composite_score"],2),"rank_in_year":e.get("rank_in_year")} for e in sorted_entries[:5]],
            "bottom5": [{"state":e["state"],"composite_score":round(e["composite_score"],2),"rank_in_year":e.get("rank_in_year")} for e in sorted_entries[-5:]],
        })

    path = DATA_DIR / "dashboard_year_summary.json"
    with open(path, "w") as f: json.dump(summary, f, indent=2)
    ok(f"Wrote data/dashboard_year_summary.json  ({len(summary)} year entries)")

# ─── GENERATE data/dashboard_state_timeseries.json ───────────────────────────
def generate_state_timeseries(rows):
    by_state = defaultdict(list)
    for r in rows:
        state = r.get("state","").strip()
        yr = r.get("year","") or r.get("year_label","")
        yr_start = extract_year_start(yr)
        sc = safe_float(r.get("composite_score",""))
        rk = safe_int(r.get("rank_in_year",""))
        gsdp = safe_float(r.get("gsdp_current_crore_rs",""))
        if state and yr:
            by_state[state].append({
                "year": yr, "year_start": yr_start,
                "composite_score": round(sc, 2) if sc is not None else None,
                "rank_in_year": rk,
                "gsdp_current_crore_rs": round(gsdp, 2) if gsdp is not None else None,
            })

    result = []
    for state in sorted(by_state.keys()):
        entries = sorted(by_state[state], key=lambda x: str(x["year"]))
        result.append({
            "state": state,
            "years": [e["year"] for e in entries],
            "composite_score": [e["composite_score"] for e in entries],
            "rank_in_year": [e["rank_in_year"] for e in entries],
            "gsdp_current_crore_rs": [e["gsdp_current_crore_rs"] for e in entries],
        })

    path = DATA_DIR / "dashboard_state_timeseries.json"
    with open(path, "w") as f: json.dump(result, f, indent=2)
    ok(f"Wrote data/dashboard_state_timeseries.json  ({len(result)} states)")

# ─── GENERATE data/dashboard_config.json ─────────────────────────────────────
def generate_config(rows):
    years = sorted({(r.get("year","") or r.get("year_label","")) for r in rows if r.get("state")})
    default_year = years[-1] if years else "2023-24"
    cfg = {
        "defaultYear": default_year,
        "defaultMetric": "composite_score",
        "stateKey": "state",
        "yearKey": "year_label",
        "metrics": [
            "gsdp_current_crore_rs","improved_drinking_water_pct","improved_sanitation_pct",
            "clean_fuel_pct","women_literacy_pct","women_10plus_schooling_pct",
            "institutional_births_pct","children_fully_vaccinated_pct",
            "children_stunted_pct","children_wasted_pct","children_underweight_pct",
            "children_anaemia_pct","women_anaemia_pct","women_overweight_obese_pct",
            "total_unmet_need_pct","composite_score"
        ],
        "files": {
            "panelCsv":      "data/dashboard_panel_2020_2023.csv",
            "indicatorMeta": "data/dashboard_indicator_meta.json",
            "yearSummary":   "data/dashboard_year_summary.json",
            "stateTimeseries":"data/dashboard_state_timeseries.json"
        }
    }
    path = DATA_DIR / "dashboard_config.json"
    with open(path, "w") as f: json.dump(cfg, f, indent=2)
    ok(f"Wrote data/dashboard_config.json  (default year: {default_year})")

# ─── PRINT SUMMARY ────────────────────────────────────────────────────────────
def print_summary(rows):
    states = sorted({r.get("state","").strip() for r in rows if r.get("state","").strip()})
    years  = sorted({(r.get("year","") or r.get("year_label","")) for r in rows if r.get("state")})
    print(f"\n  {B}Files generated:{X}")
    files = [
        OUT_DIR/"development.csv",
        DATA_DIR/"dashboard_panel_2020_2023.csv",
        DATA_DIR/"dashboard_indicator_meta.json",
        DATA_DIR/"dashboard_year_summary.json",
        DATA_DIR/"dashboard_state_timeseries.json",
        DATA_DIR/"dashboard_config.json",
    ]
    total_bytes = 0
    for p in files:
        if p.exists():
            size = p.stat().st_size
            total_bytes += size
            print(f"     {G}✓{X}  {p.relative_to(OUT_DIR)}  ({size/1024:.1f} KB)")
        else:
            print(f"     {R}✗{X}  {p.relative_to(OUT_DIR)}  (MISSING)")
    print(f"\n  {B}Dataset:{X}  {len(states)} states · {len(years)} years ({', '.join(years)})")
    print(f"  {B}Total size:{X}  {total_bytes/1024:.1f} KB")
    print(f"\n  {G}Done!{X}  Run  python3 sync_netlify.py  to deploy.\n")

# ─── MAIN ──────────────────────────────────────────────────────────────────────
def main():
    print(f"\n{B}╔════════════════════════════════════════════╗{X}")
    print(f"{B}║   CSDI Data Setup Pipeline                 ║{X}")
    print(f"{B}╚════════════════════════════════════════════╝{X}\n")

    DATA_DIR.mkdir(exist_ok=True)
    csv_path = find_csv()
    rows = load_rows(csv_path)

    if not rows:
        err("No rows parsed. Check your CSV file.")
        sys.exit(1)

    print(f"\n{B}── Generating files ────────────────────────{X}")
    generate_legacy_csv(rows)
    generate_panel_csv(rows)
    generate_indicator_meta()
    generate_year_summary(rows)
    generate_state_timeseries(rows)
    generate_config(rows)
    print_summary(rows)

if __name__ == "__main__":
    main()