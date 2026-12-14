#!/usr/bin/env python3
"""
Corrige les slugs des posts importés (translittération correcte des accents)
et supprime le post de démonstration « Coming soon » de Ghost.

À lancer APRÈS import_ghost.py :
  python scripts/migration/fix_slugs.py
"""
import base64
import hashlib
import hmac
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MAP_FILE = os.path.join(ROOT, "migration", "ghost_map.json")


def load_env():
    env = {}
    for name in (".env.migration", ".env.local"):
        path = os.path.join(ROOT, name)
        if os.path.exists(path):
            for line in open(path, encoding="utf-8"):
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env.setdefault(k.strip(), v.strip())
    return env


ENV = load_env()
BASE = ENV.get("GHOST_API_URL", "https://cms.cmfidouala.com").rstrip("/")
ADMIN_KEY = ENV.get("GHOST_ADMIN_API_KEY", "")


def jwt_token():
    kid, secret = ADMIN_KEY.split(":")
    now = int(time.time())

    def b64(data):
        return base64.urlsafe_b64encode(data).rstrip(b"=")

    header = b64(json.dumps({"alg": "HS256", "typ": "JWT", "kid": kid}, separators=(",", ":")).encode())
    payload = b64(json.dumps({"iat": now, "exp": now + 300, "aud": "/admin/"}, separators=(",", ":")).encode())
    sig = b64(hmac.new(bytes.fromhex(secret), header + b"." + payload, hashlib.sha256).digest())
    return (header + b"." + payload + b"." + sig).decode()


def api(path, method="GET", body=None, query=""):
    url = f"{BASE}/ghost/api/admin/{path.lstrip('/')}{query}"
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Authorization": "Ghost " + jwt_token(), "Content-Type": "application/json", "Accept-Version": "v6.0"}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} -> HTTP {e.code}: {e.read().decode(errors='replace')[:300]}")


def slugify(text):
    s = unicodedata.normalize("NFKD", text)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s[:70].rstrip("-")


def slug_taken(slug, exclude_id=None):
    res = api("posts/", query=f"?filter=slug:'{slug}'&limit=all")
    return any(p["id"] != exclude_id for p in res.get("posts", []))


def main():
    if not ADMIN_KEY:
        print("ERREUR : GHOST_ADMIN_API_KEY absent de .env.migration")
        return 1
    mapping = json.load(open(MAP_FILE, encoding="utf-8"))
    print(f"== correction des slugs ({len(mapping)} entrées) ==")
    fixed = 0
    errors = []
    for src, entry in mapping.items():
        try:
            post = api(f"posts/{entry['post_id']}/")["posts"][0]
            desired = slugify(post["title"])
            if not desired:
                continue
            if post["slug"] == desired:
                continue
            candidate = desired
            n = 1
            while slug_taken(candidate, exclude_id=post["id"]):
                n += 1
                candidate = f"{desired}-{n}"
            api(
                f"posts/{post['id']}/",
                method="PUT",
                body={"posts": [{"id": post["id"], "slug": candidate, "updated_at": post["updated_at"]}]},
            )
            mapping[src]["slug"] = candidate
            fixed += 1
            print(f"   {post['slug']}  ->  {candidate}")
            time.sleep(0.15)
        except Exception as e:  # noqa: BLE001
            errors.append({"source_id": src, "error": str(e)})
            print(f"   {src} ERREUR: {e}")
    json.dump(mapping, open(MAP_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # suppression du post de démonstration de Ghost
    try:
        res = api("posts/", query="?filter=slug:'coming-soon'&limit=all")
        for p in res.get("posts", []):
            api(f"posts/{p['id']}/", method="DELETE")
            print(f"   post de démo supprimé: {p['title']}")
    except Exception as e:  # noqa: BLE001
        print(f"   (suppression coming-soon ignorée: {e})")

    print(f"== TERMINÉ : {fixed} slugs corrigés, {len(errors)} erreurs ==")
    if errors:
        json.dump(errors, open(os.path.join(ROOT, "migration", "slug_errors.json"), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
