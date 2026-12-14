#!/usr/bin/env python3
"""
Export non intrusif du contenu du site cmfidouala.com (site PHP actuel).
Utilise uniquement les endpoints publics du site, aucune modification serveur.

Sortie (dossier migration/ à la racine du repo, gitignored) :
  migration/articles/<id>.json   -> un article par fichier (titre, categorie, date, contenu, images...)
  migration/images/<fichier>     -> toutes les images référencées
  migration/videos.json          -> vidéos listées par le site
  migration/categories.json      -> liste des catégories
  migration/carousel.html        -> HTML du carrousel d'accueil (hot news) pour référence
  migration/index.json           -> résumé de l'export
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime

BASE = "https://cmfidouala.com"
FUNCS = BASE + "/admin/admin/functions"
POST_IMG = BASE + "/admin/admin/post/"
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "migration")
ART_DIR = os.path.join(OUT, "articles")
IMG_DIR = os.path.join(OUT, "images")

DELAY = 0.15
UA = "Mozilla/5.0 (compatible; CMFI-content-export/1.0; migration CMS interne)"

MONTHS = {
    "january": "01", "february": "02", "march": "03", "april": "04",
    "may": "05", "june": "06", "july": "07", "august": "08",
    "september": "09", "october": "10", "november": "11", "december": "12",
}


def fetch(url, data=None, retries=3):
    """GET/POST avec retries. Retourne le texte décodé (UTF-8 sinon cp1252)."""
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                data=urllib.parse.urlencode(data).encode() if data else None,
                headers={"User-Agent": UA},
            )
            with urllib.request.urlopen(req, timeout=30) as r:
                raw = r.read()
            try:
                return raw.decode("utf-8")
            except UnicodeDecodeError:
                return raw.decode("cp1252", errors="replace")
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1 + attempt)
    raise RuntimeError(f"ECHEC {url}: {last}")


def fetch_bytes(url, retries=3):
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1 + attempt)
    raise RuntimeError(f"ECHEC {url}: {last}")


def html_unescape(s):
    import html as _html

    return _html.unescape(s)


def parse_date(txt):
    # "September 09, 2026" -> "2026-09-09"
    m = re.search(r"([A-Za-zéû]+)\s+(\d{1,2}),\s*(\d{4})", txt)
    if m:
        mon = m.group(1).lower()
        if mon in MONTHS:
            return f"{m.group(3)}-{MONTHS[mon]}-{int(m.group(2)):02d}"
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", txt)
    if m:
        return m.group(0)
    return ""


def strip_tags(s):
    return html_unescape(re.sub(r"<[^>]+>", "", s)).strip()


def list_all_ids():
    """Énumère tous les IDs d'articles via la pagination publique (6 par page)."""
    ids, seen = [], set()
    offset = 0
    while True:
        html = fetch(f"{FUNCS}/get_post_news_nbr_cat.php?nbre={offset}&categorie=")
        found = re.findall(r'lien="(\d+)"', html)
        if not found:
            break
        for i in found:
            if i not in seen:
                seen.add(i)
                ids.append(int(i))
        print(f"  listing offset={offset}: {len(found)} articles (total {len(ids)})", flush=True)
        if len(found) < 6:
            break
        offset += 6
        time.sleep(DELAY)
    return ids


def parse_article(article_id):
    html = fetch(f"{BASE}/news.php?id={article_id}")
    if 'blog__flex__container__body__struct' not in html:
        return None  # id inexistant

    # images (jusqu'à 4) dans le carrousel d'images
    images = []
    for m in re.finditer(r'admin/admin/post/([^"\']+)', html):
        name = m.group(1)
        if name not in images:
            images.append(name)
        if len(images) == 4:
            break

    title_m = re.search(
        r'blog__flex__container__body__struct__title">\s*(.*?)\s*</div>', html, re.S
    )
    title = strip_tags(title_m.group(1)) if title_m else ""

    tool_m = re.findall(r'<div class="tool">\s*(.*?)\s*</div>', html, re.S)
    views, date, category = "", "", ""
    for t in tool_m:
        t_clean = strip_tags(t)
        if "#" in t_clean:
            category = t_clean
        elif re.search(r"\d{4}", t_clean):
            date = parse_date(t_clean)
        elif re.search(r"\d", t_clean):
            views = re.sub(r"\D", "", t_clean)

    content_m = re.search(
        r'blog__flex__container__body__struct__container link">(.*?)</div>\s*</div>\s*</div>',
        html,
        re.S,
    )
    content = content_m.group(1) if content_m else ""
    content = content.replace("\r\n", "\n").replace("\r", "\n")
    # le contenu du site est du texte brut : on dé-échappe les entités, sans toucher aux tags éventuels
    content = html_unescape(content).strip()

    desc_m = re.search(r'<meta name="description" content="(.*?)"\s*/?>', html, re.S)
    excerpt = html_unescape(desc_m.group(1)).strip() if desc_m else ""
    og_img_m = re.search(r'<meta property="og:image" content="(.*?)"', html)
    og_image = og_img_m.group(1) if og_img_m else ""

    return {
        "source_id": article_id,
        "source_url": f"{BASE}/news.php?id={article_id}",
        "title": title,
        "category": category,
        "date": date,
        "views": int(views) if views else 0,
        "excerpt": excerpt,
        "images": images,
        "og_image": og_image,
        "content_text": content,
        "scraped_at": datetime.now().isoformat(timespec="seconds"),
    }


def parse_videos():
    html = fetch(f"{FUNCS}/get_post_video.php")
    vids = []
    # chaque bloc : <div class="last_news_video ..." item="ID"> ... <div class="img" src="URL">
    for block in re.split(r'(?=<div class="last_news_video)', html):
        id_m = re.search(r'item="(\d+)"', block)
        if not id_m:
            continue
        src_m = re.search(r'<div class="img" src="([^"]*)"', block)
        title_m = re.search(r'<div class="text">\s*(.*?)\s*</div>', block, re.S)
        vids.append(
            {
                "source_id": int(id_m.group(1)),
                "url": html_unescape(src_m.group(1)) if src_m else "",
                "title": strip_tags(title_m.group(1)) if title_m else "",
            }
        )
    return vids


def parse_categories():
    html = fetch(f"{FUNCS}/get_category_front.php")
    tags = re.findall(r'tag="([^"]+)"', html)
    out, seen = [], set()
    for t in tags:
        if t not in seen:
            seen.add(t)
            out.append(t)
    return out


def main():
    os.makedirs(ART_DIR, exist_ok=True)
    os.makedirs(IMG_DIR, exist_ok=True)

    print("== Catégories ==", flush=True)
    categories = parse_categories()
    json.dump(categories, open(os.path.join(OUT, "categories.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print("  ", categories, flush=True)

    print("== Vidéos ==", flush=True)
    videos = parse_videos()
    json.dump(videos, open(os.path.join(OUT, "videos.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print(f"   {len(videos)} vidéos", flush=True)

    print("== Carrousel accueil (hot news) ==", flush=True)
    try:
        carousel = fetch(f"{BASE}/assets/carousel.php")
        open(os.path.join(OUT, "carousel.html"), "w", encoding="utf-8").write(carousel)
        print("   carousel.html sauvegardé", flush=True)
    except Exception as e:  # noqa: BLE001
        print("   carousel non récupéré:", e, flush=True)

    print("== Énumération des articles ==", flush=True)
    ids = list_all_ids()
    print(f"   {len(ids)} articles trouvés", flush=True)

    print("== Détail des articles ==", flush=True)
    articles, errors = [], []
    for n, aid in enumerate(ids, 1):
        try:
            art = parse_article(aid)
            if art is None:
                print(f"   [{n}/{len(ids)}] id={aid} introuvable, ignoré", flush=True)
            else:
                articles.append(art)
                json.dump(art, open(os.path.join(ART_DIR, f"{aid}.json"), "w", encoding="utf-8"),
                          ensure_ascii=False, indent=2)
                print(f"   [{n}/{len(ids)}] id={aid} « {art['title'][:60]} »", flush=True)
        except Exception as e:  # noqa: BLE001
            errors.append({"id": aid, "error": str(e)})
            print(f"   [{n}/{len(ids)}] id={aid} ERREUR: {e}", flush=True)
        time.sleep(DELAY)

    print("== Téléchargement des images ==", flush=True)
    all_imgs, img_errors = [], []
    for art in articles:
        for name in art["images"]:
            if name and name not in all_imgs:
                all_imgs.append(name)
    for n, name in enumerate(all_imgs, 1):
        dest = os.path.join(IMG_DIR, os.path.basename(name))
        if os.path.exists(dest):
            continue
        try:
            data = fetch_bytes(POST_IMG + urllib.parse.quote(name))
            open(dest, "wb").write(data)
            if n % 25 == 0:
                print(f"   {n}/{len(all_imgs)} images", flush=True)
        except Exception as e:  # noqa: BLE001
            img_errors.append({"image": name, "error": str(e)})
            print(f"   image {name} ERREUR: {e}", flush=True)
        time.sleep(0.05)

    summary = {
        "scraped_at": datetime.now().isoformat(timespec="seconds"),
        "articles": len(articles),
        "categories": categories,
        "videos": len(videos),
        "images_ok": len(all_imgs) - len(img_errors),
        "images_errors": len(img_errors),
        "article_errors": errors,
        "image_errors": img_errors,
    }
    json.dump(summary, open(os.path.join(OUT, "index.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print("== TERMINÉ ==", flush=True)
    print(json.dumps({k: v for k, v in summary.items() if not isinstance(v, list)}, indent=2), flush=True)


if __name__ == "__main__":
    sys.exit(main())
