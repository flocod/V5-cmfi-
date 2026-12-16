#!/usr/bin/env python3
"""
Préchauffe les audios « Écouter l'article » en appelant la route /api/audio/{lang}/{slug}
du site (à lancer sur le VPS, bibliothèque standard uniquement).

Usage :
  python3 scripts/audio/prewarm.py --lang both
  python3 scripts/audio/prewarm.py --lang fr --limit 10
  python3 scripts/audio/prewarm.py --only slug-1,slug-2

La route plafonne l'attente à ~80 s puis répond 503 + Retry-After (la génération continue
en arrière-plan) : le script attend puis réessaie.
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request


def load_env(path):
    env = {}
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env[k.strip()] = v.strip()
    for k in ("GHOST_API_URL", "GHOST_CONTENT_API_KEY"):
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


def ghost_slugs(env, limit):
    base = env["GHOST_API_URL"].rstrip("/") + "/ghost/api/content/posts/"
    key = env["GHOST_CONTENT_API_KEY"]
    slugs, page, pages = [], 1, 1
    while page <= pages:
        query = urllib.parse.urlencode({"key": key, "limit": 100, "page": page, "fields": "slug"})
        with urllib.request.urlopen(f"{base}?{query}", timeout=60) as r:
            data = json.load(r)
        slugs.extend(p["slug"] for p in data.get("posts") or [])
        pages = int((data.get("meta") or {}).get("pagination", {}).get("pages", 1) or 1)
        if limit and len(slugs) >= limit:
            break
        page += 1
    return slugs[:limit] if limit else slugs


def fetch_audio(url, timeout):
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            while r.read(64 * 1024):
                pass
            return r.status, r.headers
    except urllib.error.HTTPError as e:
        return e.code, e.headers


def main():
    ap = argparse.ArgumentParser(description="Préchauffage des audios d'articles")
    ap.add_argument("--env-file", default="/opt/cmfi-web/.env")
    ap.add_argument("--base", default="http://127.0.0.1:3010", help="base URL du site (boucle locale)")
    ap.add_argument("--lang", choices=["fr", "en", "both"], default="both")
    ap.add_argument("--only", default="", help="slugs séparés par des virgules")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--retries", type=int, default=8)
    ap.add_argument("--timeout", type=int, default=900)
    args = ap.parse_args()

    env = load_env(args.env_file)
    if args.only:
        slugs = [s.strip() for s in args.only.split(",") if s.strip()]
    else:
        if not env.get("GHOST_API_URL") or not env.get("GHOST_CONTENT_API_KEY"):
            print("GHOST_API_URL / GHOST_CONTENT_API_KEY introuvables", file=sys.stderr)
            return 1
        slugs = ghost_slugs(env, args.limit)

    langs = ["fr", "en"] if args.lang == "both" else [args.lang]
    print(f"== prewarm audio : {len(slugs)} articles x {len(langs)} langue(s) ==", flush=True)
    ok = fail = 0
    t0 = time.time()
    for i, slug in enumerate(slugs, 1):
        for lang in langs:
            url = f"{args.base}/api/audio/{lang}/{urllib.parse.quote(slug)}"
            done = False
            for _attempt in range(1, args.retries + 1):
                try:
                    status, headers = fetch_audio(url, args.timeout)
                except Exception as e:  # noqa: BLE001
                    print(f"[{i}/{len(slugs)}] {lang}/{slug} erreur: {e}", flush=True)
                    time.sleep(5)
                    continue
                if status == 200:
                    ok += 1
                    done = True
                    print(f"[{i}/{len(slugs)}] {lang}/{slug} OK ({time.time() - t0:.0f}s)", flush=True)
                    break
                if status == 503:
                    try:
                        wait = int(headers.get("Retry-After") or 20)
                    except ValueError:
                        wait = 20
                    print(f"[{i}/{len(slugs)}] {lang}/{slug} 503, nouvel essai dans {wait}s", flush=True)
                    time.sleep(wait)
                    continue
                print(f"[{i}/{len(slugs)}] {lang}/{slug} HTTP {status}", flush=True)
                break
            if not done:
                fail += 1
    print(f"== TERMINE : {ok} OK, {fail} echecs, {time.time() - t0:.0f}s ==", flush=True)
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
