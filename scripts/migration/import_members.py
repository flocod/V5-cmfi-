#!/usr/bin/env python3
"""
Importe les abonnés newsletter (migration/newsletter_members.json, extraits du dump SQL)
comme membres Ghost (tag « newsletter »). Idempotent : ignore les emails déjà présents.
Aucun email n'est affiché.
"""
import base64
import hashlib
import hmac
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MIG = os.path.join(ROOT, "migration")

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass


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
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read()
        return json.loads(raw) if raw else {}


def main():
    if not ADMIN_KEY:
        print("ERREUR : GHOST_ADMIN_API_KEY absent")
        return 1
    members = json.load(open(os.path.join(MIG, "newsletter_members.json"), encoding="utf-8"))
    print(f"== {len(members)} abonnés newsletter à importer ==")

    # emails déjà présents dans Ghost
    existing = set()
    page = 1
    while True:
        res = api("members/", query=f"?limit=100&page={page}&fields=email")
        for m in res.get("members", []):
            existing.add(m["email"].lower())
        p = res.get("meta", {}).get("pagination", {})
        if not p.get("next"):
            break
        page = p["next"]
    print(f"   membres déjà présents dans Ghost : {len(existing)}")

    ok = dup = bad = failed = 0
    errors = []
    for i, m in enumerate(members, 1):
        email = (m.get("email") or "").strip().lower()
        if not email or "@" not in email:
            bad += 1
            continue
        if email in existing:
            dup += 1
            continue
        name = (m.get("name") or "").strip()
        try:
            api("members/", method="POST", body={"members": [{
                "email": email,
                **({"name": name} if name else {}),
                "labels": [{"name": "newsletter"}],
            }]})
            existing.add(email)
            ok += 1
            if ok % 20 == 0:
                print(f"   {ok} importés...")
            time.sleep(0.12)
        except Exception as e:  # noqa: BLE001
            failed += 1
            errors.append({"index": i, "error": str(e)[:200]})
    print(f"== TERMINÉ : {ok} importés, {dup} déjà présents, {bad} invalides, {failed} erreurs ==")
    if errors:
        json.dump(errors, open(os.path.join(MIG, "member_import_errors.json"), "w", encoding="utf-8"), indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
