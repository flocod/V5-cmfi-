#!/usr/bin/env python3
"""
Importe TOUTES les vidéos de migration/videos_all.json (143) comme posts Ghost
tagués `videos`. Idempotent via migration/ghost_map.json (clé `video-<id>`).
"""
import base64
import hashlib
import hmac
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MIG = os.path.join(ROOT, "migration")
MAP_FILE = os.path.join(MIG, "ghost_map.json")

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


def parse_video_url(url):
    yt = re.search(r"(?:youtube\.com/(?:embed/|watch\?v=)|youtu\.be/)([\w-]{6,})", url or "")
    if yt:
        return f"https://www.youtube.com/embed/{yt.group(1)}", f"https://img.youtube.com/vi/{yt.group(1)}/hqdefault.jpg"
    if url and "soundcloud" in url:
        return url, None
    return "", None


def slugify(text):
    import unicodedata
    s = unicodedata.normalize("NFKD", text)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s[:60].rstrip("-")


def main():
    if not ADMIN_KEY:
        print("ERREUR : GHOST_ADMIN_API_KEY absent")
        return 1
    videos = json.load(open(os.path.join(MIG, "videos_all.json"), encoding="utf-8"))
    mapping = json.load(open(MAP_FILE, encoding="utf-8")) if os.path.exists(MAP_FILE) else {}
    print(f"== {len(videos)} vidéos à importer ==")
    ok = skipped = 0
    errors = []
    for i, v in enumerate(videos):
        src = f"video-{v['source_id']}"
        if src in mapping:
            skipped += 1
            continue
        try:
            title = (v.get("title") or "").strip().replace("\n", " ") or f"Vidéo {v['source_id']}"
            embed, thumb = parse_video_url(v.get("url", ""))
            if embed:
                html = (
                    f'<figure class="kg-card kg-embed-card"><iframe width="100%" height="360" src="{embed}" '
                    'frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; '
                    'gyroscope; picture-in-picture" allowfullscreen></iframe></figure>'
                )
            else:
                html = "<p>Vidéo à intégrer (source d'origine indisponible).</p>"
            slug = slugify(title) or f"video-{v['source_id']}"
            res = api("posts/?source=html", method="POST", body={"posts": [{
                "title": title,
                "slug": slug,
                "html": html,
                "status": "published",
                "published_at": f"2022-06-01T10:{i % 60:02d}:00.000Z",
                "tags": [{"name": "videos"}],
                "visibility": "public",
                **({"feature_image": thumb} if thumb else {}),
            }]})
            post = res["posts"][0]
            mapping[src] = {"post_id": post["id"], "slug": post["slug"]}
            json.dump(mapping, open(MAP_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            ok += 1
            if ok % 10 == 0:
                print(f"   {ok} vidéos importées...")
            time.sleep(0.12)
        except Exception as e:  # noqa: BLE001
            errors.append({"source_id": v.get("source_id"), "error": str(e)})
            print(f"   vidéo {v.get('source_id')} ERREUR: {e}")
    print(f"== TERMINÉ : {ok} importées, {skipped} déjà présentes, {len(errors)} erreurs ==")
    if errors:
        json.dump(errors, open(os.path.join(MIG, "video_import_errors.json"), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
