#!/usr/bin/env python3
"""
CSDI → Netlify Full Sync
─────────────────────────
Deploys ALL project files: development.csv + entire data/ folder.
No npm. No CLI. Pure Python 3.

Setup (one time):
  1. https://app.netlify.com/user/applications#personal-access-tokens
  2. New access token → copy it
  3. Paste below where it says YOUR_TOKEN_HERE
"""

import hashlib, json, os, sys, time
from pathlib import Path
from urllib import request, error

# ─── CONFIG ───────────────────────────────────────────────────────────────────
NETLIFY_TOKEN = "YOUR_TOKEN_HERE"          # ← paste token here
SITE_ID       = "melodious-palmier-f9b452" # ← already filled in

# Files to deploy (relative to this script's directory)
DEPLOY_FILES = [
    "development.csv",          # legacy backward-compatible data
    "data/dashboard_panel_2020_2023.csv",
    "data/dashboard_indicator_meta.json",
    "data/dashboard_year_summary.json",
    "data/dashboard_state_timeseries.json",
    "data/dashboard_config.json",
]

API_BASE = "https://api.netlify.com/api/v1"
ROOT     = Path(__file__).parent

G="\033[32m"; Y="\033[33m"; R="\033[31m"; B="\033[34m"; X="\033[0m"
def ok(s):   print(f"  {G}✓{X}  {s}")
def warn(s): print(f"  {Y}⚠{X}  {s}")
def err(s):  print(f"  {R}✗{X}  {s}")
def info(s): print(f"  {B}·{X}  {s}")

# ─── API ──────────────────────────────────────────────────────────────────────
def api(method, path, body=None, raw_bytes=None, content_type="application/json"):
    url = f"{API_BASE}{path}"
    headers = {
        "Authorization": f"Bearer {NETLIFY_TOKEN}",
        "Content-Type":  content_type,
    }
    data = raw_bytes if raw_bytes is not None else (json.dumps(body).encode() if body else None)
    req  = request.Request(url, data=data, headers=headers, method=method)
    try:
        with request.urlopen(req) as resp:
            raw = resp.read()
            ct  = resp.headers.get("Content-Type","")
            return json.loads(raw) if "json" in ct else {}
    except error.HTTPError as e:
        body_text = e.read().decode()
        raise RuntimeError(f"HTTP {e.code} on {method} {path}: {body_text[:400]}")

# ─── VALIDATION ───────────────────────────────────────────────────────────────
def validate_files():
    print(f"\n{B}── Checking files ──────────────────────────{X}")
    missing = []
    for rel in DEPLOY_FILES:
        p = ROOT / rel
        if not p.exists():
            warn(f"MISSING: {rel}")
            missing.append(rel)
        else:
            size = p.stat().st_size
            ok(f"{rel}  ({size/1024:.1f} KB)")
    if missing:
        print(f"\n  {Y}Run  python3 setup_data.py  first to generate missing files.{X}\n")
        return False
    return True

# ─── FETCH EXISTING FILE LIST ─────────────────────────────────────────────────
def get_current_files():
    print(f"\n{B}── Fetching current site state ─────────────{X}")
    try:
        deploys = api("GET", f"/sites/{SITE_ID}/deploys?per_page=1")
        if not deploys:
            warn("No existing deploys found — will do a full upload")
            return {}
        latest = deploys[0]["id"]
        files  = api("GET", f"/deploys/{latest}/files")
        result = {}
        for f in files:
            if isinstance(f, dict):
                result[f.get("id","") or f.get("path","")] = f.get("sha","")
        info(f"Found {len(result)} files in current deploy")
        return result
    except Exception as e:
        warn(f"Could not fetch existing files: {e}")
        return {}

# ─── BUILD DEPLOY MANIFEST ────────────────────────────────────────────────────
def build_manifest(existing_files):
    print(f"\n{B}── Building file manifest ──────────────────{X}")
    uploads = {}  # sha → (deploy_path, bytes, content_type)
    manifest = dict(existing_files)  # start with all existing files

    def content_type_for(path_str):
        if path_str.endswith(".csv"):  return "text/csv; charset=utf-8"
        if path_str.endswith(".json"): return "application/json; charset=utf-8"
        if path_str.endswith(".html"): return "text/html; charset=utf-8"
        if path_str.endswith(".js"):   return "application/javascript"
        if path_str.endswith(".css"):  return "text/css"
        return "application/octet-stream"

    for rel in DEPLOY_FILES:
        p = ROOT / rel
        if not p.exists(): continue
        content = p.read_bytes()
        sha     = hashlib.sha1(content).hexdigest()
        deploy_path = f"/{rel}"
        manifest[deploy_path] = sha
        uploads[sha] = (deploy_path, content, content_type_for(rel))
        info(f"{rel}  sha:{sha[:10]}…  ({len(content)/1024:.1f} KB)")

    # Also include a sync metadata file
    meta = json.dumps({
        "last_synced": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "files_deployed": len(DEPLOY_FILES),
        "by": "sync_netlify.py v2"
    }, indent=2).encode()
    meta_sha = hashlib.sha1(meta).hexdigest()
    manifest["/data_meta.json"] = meta_sha
    uploads[meta_sha] = ("/data_meta.json", meta, "application/json")

    return manifest, uploads

# ─── DEPLOY ───────────────────────────────────────────────────────────────────
def deploy():
    print(f"\n{B}── Creating deploy ──────────────────────────{X}")

    existing = get_current_files()
    manifest, uploads = build_manifest(existing)

    info(f"Total manifest entries: {len(manifest)}")
    deploy_resp = api("POST", f"/sites/{SITE_ID}/deploys", body={"files": manifest})
    deploy_id   = deploy_resp["id"]
    required    = deploy_resp.get("required", [])
    info(f"Deploy ID: {deploy_id[:8]}…  |  Files Netlify needs: {len(required)}")

    uploaded = 0
    print(f"\n{B}── Uploading changed files ─────────────────{X}")
    for sha in required:
        if sha in uploads:
            path, content, ctype = uploads[sha]
            info(f"Uploading  {path}  ({len(content)/1024:.1f} KB)…")
            api("PUT", f"/deploys/{deploy_id}/files{path}",
                raw_bytes=content, content_type=ctype)
            uploaded += 1
            print(f"  {G}✓{X}  {path}")
        else:
            warn(f"SHA {sha[:10]} needed but not in local files")

    # Poll for live status
    print(f"\n{B}── Waiting for deploy to go live ───────────{X}")
    for attempt in range(40):
        time.sleep(3)
        status = api("GET", f"/deploys/{deploy_id}")
        state  = status.get("state","")
        info(f"Attempt {attempt+1}: {state}")
        if state == "ready":
            ssl_url = status.get("ssl_url") or f"https://{SITE_ID}.netlify.app"
            print(f"\n  {G}✓  Deploy live!{X}")
            ok(f"URL: {ssl_url}")
            ok(f"Uploaded {uploaded} file(s)  ·  {len(required)-uploaded} already cached")
            ok(f"data/ folder synced with {len([f for f in DEPLOY_FILES if 'data/' in f])} rich dataset files")
            return True
        elif state == "error":
            err(f"Deploy failed: {status.get('error_message','unknown error')}")
            return False

    warn("Deploy submitted but taking longer — check Netlify dashboard")
    return True

# ─── MAIN ─────────────────────────────────────────────────────────────────────
def main():
    print(f"\n{B}╔════════════════════════════════════════════╗{X}")
    print(f"{B}║   CSDI Netlify Full Sync  v2               ║{X}")
    print(f"{B}║   Site: {SITE_ID}  ║{X}")
    print(f"{B}╚════════════════════════════════════════════╝{X}")

    if NETLIFY_TOKEN == "YOUR_TOKEN_HERE":
        err("Add your Netlify token first!")
        print(f"""
  {Y}Steps:{X}
  1. Go to: https://app.netlify.com/user/applications#personal-access-tokens
  2. Click "New access token" → name it "CSDI sync" → copy token
  3. Open sync_netlify.py, replace YOUR_TOKEN_HERE with your token
  4. Run again: python3 sync_netlify.py
""")
        sys.exit(1)

    if not validate_files():
        sys.exit(1)

    success = deploy()
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()