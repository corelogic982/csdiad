# CSDI Data Sync — Quick Start

## What these scripts do

| Script | Purpose |
|---|---|
| `setup_data.py` | Reads your new NFHS+MoSPI CSV → generates all dashboard files |
| `sync_netlify.py` | Deploys everything to https://melodious-palmier-f9b452.netlify.app |

---

## Step 1 — Put your new data CSV in the project folder

Name it one of these (the script auto-detects):
```
dashboard_panel_2020_2023.csv       ← preferred
data/dashboard_panel_2020_2023.csv
development_new.csv
```

Or set `CSV_PATH_OVERRIDE` at the top of `setup_data.py`.

---

## Step 2 — Generate all dashboard files

```bash
cd "/Users/aaryamdobhal/html vs/personal/project-databse-public/project(frontend)/project.csdi"
python3 setup_data.py
```

This generates:
```
development.csv                              ← backward-compat (used by landing page)
data/
  dashboard_panel_2020_2023.csv             ← full rich dataset
  dashboard_indicator_meta.json             ← 16 indicator definitions
  dashboard_year_summary.json               ← year-level stats + top/bottom 5
  dashboard_state_timeseries.json           ← per-state trend arrays
  dashboard_config.json                     ← dashboard configuration
```

---

## Step 3 — Add your Netlify token

1. Go to: https://app.netlify.com/user/applications#personal-access-tokens
2. Click **New access token** → name it "CSDI sync" → copy the token
3. Open `sync_netlify.py`, find line 18:
   ```python
   NETLIFY_TOKEN = "YOUR_TOKEN_HERE"
   ```
   Replace `YOUR_TOKEN_HERE` with your token.

---

## Step 4 — Deploy

```bash
python3 sync_netlify.py
```

Done. Your live site now has the full NFHS+MoSPI dataset.

---

## What the dashboard receives

The `csdi_dashboard.html` loads `data/dashboard_panel_2020_2023.csv` via `script.js`.
The new CSV has these 16 indicators from NFHS-5 + MoSPI (vs the old 13 proxy indicators):

| New indicator | Source | Direction |
|---|---|---|
| GSDP at current prices | MoSPI | ↑ higher better |
| Improved drinking water | NFHS-5 | ↑ |
| Improved sanitation | NFHS-5 | ↑ |
| Clean cooking fuel | NFHS-5 | ↑ |
| Women literacy | NFHS-5 | ↑ |
| Women 10+ yrs schooling | NFHS-5 | ↑ |
| Institutional births | NFHS-5 | ↑ |
| Children fully vaccinated | NFHS-5 | ↑ |
| Children stunted | NFHS-5 | ↓ lower better |
| Children wasted | NFHS-5 | ↓ |
| Children underweight | NFHS-5 | ↓ |
| Children anaemia | NFHS-5 | ↓ |
| Women anaemia | NFHS-5 | ↓ |
| Women overweight/obese | NFHS-5 | contextual |
| Total unmet need | NFHS-5 | ↓ |
| Composite CSDI score | Derived | ↑ |

The `development.csv` maps these to the old 13 column names so the landing page
and any external embeds continue working unchanged.