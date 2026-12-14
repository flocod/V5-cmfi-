#!/usr/bin/env python3
"""
Importe le contenu exporté (migration/) vers Ghost CMS via l'Admin API.

Prérequis :
  - migration/articles/*.json, migration/images/, migration/videos.json (scrape_site.py)
  - GHOST_ADMIN_API_KEY dans .env.migration (format id:secret d'une intégration custom)

Usage :
  python scripts/migration/import_ghost.py
"""
import base64
import glob
import hashlib
import hmac
import html as html_mod
import json
import mimetypes
import os
import re
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MIG = os.path.join(ROOT, "migration")
ART = os.path.join(MIG, "articles")
IMG = os.path.join(MIG, "images")
MAP_FILE = os.path.join(MIG, "ghost_map.json")

DELAY = 0.25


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
    env.update({k: v for k, v in os.environ.items() if k.startswith("GHOST_")})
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


ACCEPT = {"v6.0": True}


def api(path, method="GET", body=None, query=""):
    url = f"{BASE}/ghost/api/admin/{path.lstrip('/')}{query}"
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Authorization": "Ghost " + jwt_token(), "Content-Type": "application/json"}
    if ACCEPT["v6.0"]:
        headers["Accept-Version"] = "v6.0"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:400]
        if e.code == 406 and ACCEPT["v6.0"]:
            ACCEPT["v6.0"] = False  # version d'API inconnue -> sans en-tête
            return api(path, method, body, query)
        raise RuntimeError(f"{method} {path} -> HTTP {e.code}: {detail}")


def upload_image(path):
    """Upload multipart d'une image vers Ghost. Retourne l'URL absolue."""
    boundary = "----cmfi" + uuid.uuid4().hex
    fname = os.path.basename(path)
    ctype = mimetypes.guess_type(fname)[0] or "application/octet-stream"
    content = open(path, "rb").read()
    parts = []
    parts.append(f"--{boundary}\r\n".encode())
    parts.append(f'Content-Disposition: form-data; name="file"; filename="{fname}"\r\n'.encode())
    parts.append(f"Content-Type: {ctype}\r\n\r\n".encode())
    parts.append(content)
    parts.append(f"\r\n--{boundary}--\r\n".encode())
    data = b"".join(parts)

    req = urllib.request.Request(
        f"{BASE}/ghost/api/admin/images/upload/",
        data=data,
        headers={
            "Authorization": "Ghost " + jwt_token(),
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Accept-Version": "v6.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        body = json.loads(r.read())
    rel = body["images"][0]["url"]
    return rel if rel.startswith("http") else BASE + rel


def repair(text):
    """Répare le double encodage UTF-8<->cp1252 présent dans quelques contenus."""
    if not isinstance(text, str) or not text:
        return text
    if "Ã" in text or "Â" in text or "�" in text:
        try:
            fixed = text.encode("cp1252").decode("utf-8")
            if "Ã" not in fixed and "�" not in fixed:
                return fixed
        except Exception:  # noqa: BLE001
            pass
    return text


def plain(text, limit=200):
    text = re.sub(r"<[^>]+>", " ", repair(text or ""))
    text = html_mod.unescape(re.sub(r"\s+", " ", text)).strip()
    return text[:limit].rstrip()


def build_html(article, gallery_urls):
    title = repair(article.get("title", ""))
    text = repair(article.get("content_text", ""))
    if re.search(r"<(p|br|div|h[1-6]|ul|ol|li|img)\b", text, re.I):
        body = text
    else:
        blocks = [b.strip() for b in re.split(r"\n\s*\n", text) if b.strip()]
        paras = []
        for b in blocks:
            b = html_mod.escape(b).replace("\n", "<br>")
            paras.append(f"<p>{b}</p>")
        body = "\n".join(paras)
    for url in gallery_urls:
        body += (
            f'\n<figure class="kg-card kg-image-card"><img src="{url}" '
            f'alt="{html_mod.escape(title)}" loading="lazy"></figure>'
        )
    return body or "<p></p>"


VIDEO_TAG = "videos"


def ensure_tag(name):
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    found = api("tags/", query=f"?filter=slug:'{slug}'")
    if found.get("tags"):
        return found["tags"][0]
    created = api("tags/", method="POST", body={"tags": [{"name": name, "slug": slug}]})
    return created["tags"][0]


def slug_exists(slug):
    res = api("posts/", query=f"?filter=slug:'{slug}'&limit=1")
    return bool(res.get("posts"))


def ensure_slug(base_slug):
    slug = base_slug
    n = 1
    while slug_exists(slug):
        n += 1
        slug = f"{base_slug}-{n}"
    return slug


def main():
    if not ADMIN_KEY or ":" not in ADMIN_KEY:
        print("ERREUR : GHOST_ADMIN_API_KEY absent de .env.migration (format id:secret).")
        return 1

    os.makedirs(IMG, exist_ok=True)
    mapping = json.load(open(MAP_FILE, encoding="utf-8")) if os.path.exists(MAP_FILE) else {}
    image_cache = {}

    files = sorted(glob.glob(os.path.join(ART, "*.json")))
    print(f"== {len(files)} articles à importer vers {BASE} ==")
    ok, skipped, errors = 0, 0, []

    for idx, f in enumerate(files, 1):
        article = json.load(open(f, encoding="utf-8"))
        src = str(article["source_id"])
        if src in mapping:
            skipped += 1
            continue
        try:
            title = repair(article["title"]).strip() or f"Article {src}"
            category = repair(article.get("category", "")).strip().lstrip("#")
            tag_name = category or "Actualité"

            # images : upload (cache par nom de fichier)
            image_urls = []
            for name in article.get("images", []):
                if not name:
                    continue
                if name in image_cache:
                    image_urls.append(image_cache[name])
                    continue
                local = os.path.join(IMG, os.path.basename(name))
                if not os.path.exists(local):
                    print(f"   ! image manquante: {name}")
                    continue
                url = upload_image(local)
                image_cache[name] = url
                image_urls.append(url)

            feature_image = image_urls[0] if image_urls else (article.get("og_image") or None)
            if feature_image and feature_image.startswith("/"):
                feature_image = BASE + feature_image

            # titre -> slug
            base_slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60] or f"article-{src}"
            slug = ensure_slug(base_slug)

            published = article.get("date") or "2020-01-01"
            body = {
                "posts": [
                    {
                        "title": title,
                        "slug": slug,
                        "html": build_html(article, image_urls[1:]),
                        "status": "published",
                        "published_at": f"{published}T12:00:00.000Z",
                        "tags": [{"name": tag_name}],
                        "custom_excerpt": plain(article.get("content_text"), 185),
                        "meta_description": plain(article.get("content_text"), 160),
                        "visibility": "public",
                        **({"feature_image": feature_image} if feature_image else {}),
                    }
                ]
            }
            res = api("posts/?source=html", method="POST", body=body)
            post = res["posts"][0]
            mapping[src] = {"post_id": post["id"], "slug": post["slug"]}
            json.dump(mapping, open(MAP_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            ok += 1
            print(f"   [{idx}/{len(files)}] #{src} « {title[:60]} » -> {post['slug']}")
            time.sleep(DELAY)
        except Exception as e:  # noqa: BLE001
            errors.append({"source_id": src, "error": str(e)})
            print(f"   [{idx}/{len(files)}] #{src} ERREUR: {e}")

    # --- vidéos ---
    videos_file = os.path.join(MIG, "videos.json")
    if os.path.exists(videos_file):
        videos = json.load(open(videos_file, encoding="utf-8"))
        print(f"== {len(videos)} vidéos ==")
        ensure_tag(VIDEO_TAG)
        for i, v in enumerate(videos):
            src = f"video-{v['source_id']}"
            if src in mapping:
                continue
            try:
                url = v.get("url", "")
                yt = re.search(r"(?:youtube\.com/(?:embed/|watch\?v=)|youtu\.be/)([\w-]{6,})", url)
                if yt:
                    vid = yt.group(1)
                    embed = f"https://www.youtube.com/embed/{vid}"
                    thumb = f"https://img.youtube.com/vi/{vid}/hqdefault.jpg"
                elif "soundcloud" in url:
                    embed = url if url.startswith("http") else ""
                    thumb = None
                else:
                    embed, thumb = "", None
                title = repair(v.get("title", "")).strip() or f"Vidéo {v['source_id']}"
                html = (
                    f'<figure class="kg-card kg-embed-card"><iframe width="100%" height="360" '
                    f'src="{embed}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; '
                    f'encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>'
                    if embed
                    else "<p>Vidéo à intégrer.</p>"
                )
                slug = ensure_slug(f"video-{re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')[:50]}")
                body = {
                    "posts": [
                        {
                            "title": title,
                            "slug": slug,
                            "html": html,
                            "status": "published",
                            "published_at": f"2024-01-0{min(i + 1, 9)}T10:00:00.000Z",
                            "tags": [{"name": VIDEO_TAG}],
                            "visibility": "public",
                            **({"feature_image": thumb} if thumb else {}),
                        }
                    ]
                }
                res = api("posts/?source=html", method="POST", body=body)
                mapping[src] = {"post_id": res["posts"][0]["id"], "slug": slug}
                json.dump(mapping, open(MAP_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
                print(f"   vidéo #{v['source_id']} « {title[:50]} »")
                time.sleep(DELAY)
            except Exception as e:  # noqa: BLE001
                errors.append({"source_id": src, "error": str(e)})
                print(f"   vidéo #{v['source_id']} ERREUR: {e}")

    print("== TERMINÉ ==")
    print(f"importés: {ok} | ignorés (déjà importés): {skipped} | erreurs: {len(errors)}")
    if errors:
        json.dump(errors, open(os.path.join(MIG, "import_errors.json"), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=2)
        print("détails: migration/import_errors.json (relancer le script réessaiera)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
