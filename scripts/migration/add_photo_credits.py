#!/usr/bin/env python3
"""
Ajoute un crédit photo « © CMFI Douala » sous les images de galerie (images 2-4)
des articles migrés (clés numériques de migration/ghost_map.json), via l'Admin API.

Idempotent : les figures qui ont déjà un <figcaption> sont ignorées.

Usage :
  python scripts/migration/add_photo_credits.py --dry-run
  python scripts/migration/add_photo_credits.py --only 100
  python scripts/migration/add_photo_credits.py
"""
import argparse
import html as html_mod
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from import_ghost import api, MAP_FILE, MIG  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # noqa: BLE001
    pass

CAPTION = "© CMFI Douala"
CAPTION_HTML = f"<figcaption>{CAPTION}</figcaption>"
FIGURE_RE = re.compile(r"<figure\b[^>]*>.*?</figure>", re.S)


def visible_text(html_str):
    text = html_mod.unescape(re.sub(r"<[^>]+>", " ", html_str or ""))
    return re.sub(r"\s+", " ", text).strip()


def add_captions(html_str):
    """Insère le crédit sous chaque figure kg-image-card sans figcaption. Retourne (html, nb ajouté)."""
    if not html_str:
        return html_str, 0
    added = 0

    def repl(match):
        nonlocal added
        block = match.group(0)
        opening = block[: block.find(">") + 1]
        if "kg-image-card" not in opening:
            return block
        if "<img" not in block or "<figcaption" in block:
            return block
        added += 1
        end = block.rfind("</figure>")
        return block[:end] + CAPTION_HTML + block[end:]

    return FIGURE_RE.sub(repl, html_str), added


def get_post(post_id):
    return api(f"posts/{post_id}/", query="?formats=html")["posts"][0]


def transform_post(post):
    """Retourne (nouveau html, nb de légendes ajoutées) et vérifie que rien d'autre ne change."""
    before = post.get("html") or ""
    after, added = add_captions(before)
    if added:
        if after.replace(CAPTION_HTML, "") != before:
            raise RuntimeError("html modifié hors légendes")
        if after.count("<figure") != before.count("<figure"):
            raise RuntimeError("nombre de figures modifié")
    return after, added


def put_html(post, new_html):
    return api(
        f"posts/{post['id']}/",
        method="PUT",
        body={"posts": [{"id": post["id"], "html": new_html, "updated_at": post["updated_at"]}]},
        query="?source=html",
    )


def verify_post(before_post, after_post):
    """Vérifie après re-GET : légendes posées, texte visible et métadonnées inchangés."""
    before_html = before_post.get("html") or ""
    after_html = after_post.get("html") or ""
    expected = before_html.count("kg-image-card")
    got = after_html.count(CAPTION_HTML)
    if expected == 0 or got < expected:
        raise RuntimeError(f"figcaptions incomplètes après PUT ({got}/{expected})")
    for key in ("slug", "title", "published_at", "feature_image"):
        if before_post.get(key) != after_post.get(key):
            raise RuntimeError(f"champ {key} modifié")
    tags_before = sorted(t["slug"] for t in before_post.get("tags") or [])
    tags_after = sorted(t["slug"] for t in after_post.get("tags") or [])
    if tags_before != tags_after:
        raise RuntimeError("tags modifiés")
    if visible_text(after_html.replace(CAPTION, "")) != visible_text(before_html):
        raise RuntimeError("texte visible modifié")


def main():
    parser = argparse.ArgumentParser(description="Crédit photo « © CMFI Douala » sous les images de galerie migrées.")
    parser.add_argument("--dry-run", action="store_true", help="affiche les modifications sans rien écrire")
    parser.add_argument("--only", metavar="SOURCE_ID", help="traite uniquement cet id source (migration/articles/<id>.json)")
    args = parser.parse_args()

    mapping = json.load(open(MAP_FILE, encoding="utf-8"))
    keys = sorted((k for k in mapping if k.isdigit()), key=int)
    if args.only:
        keys = [k for k in keys if k == args.only]
        if not keys:
            print(f"source_id {args.only} introuvable dans ghost_map.json")
            return 1

    print(f"== credits photo : {len(keys)} articles ==")
    updated = skipped = captions = 0
    errors = []

    for i, src in enumerate(keys, 1):
        post_id = mapping[src]["post_id"]
        try:
            post = get_post(post_id)
            new_html, added = transform_post(post)
            if added == 0:
                skipped += 1
                continue
            if args.dry_run:
                updated += 1
                captions += added
                print(f"   [{i}/{len(keys)}] #{src} +{added} (dry-run)")
                continue
            try:
                put_html(post, new_html)
            except Exception:  # noqa: BLE001
                # conflit de version probable : on relit le post puis on réessaie une fois
                time.sleep(1)
                post = get_post(post_id)
                new_html, added = transform_post(post)
                if added == 0:
                    skipped += 1
                    continue
                put_html(post, new_html)
            verify_post(post, get_post(post_id))
            updated += 1
            captions += added
            print(f"   [{i}/{len(keys)}] #{src} +{added}")
            time.sleep(0.3)
        except Exception as e:  # noqa: BLE001
            errors.append({"source_id": src, "post_id": post_id, "error": str(e)})
            print(f"   [{i}/{len(keys)}] #{src} ERREUR: {e}")

    print(
        f"== TERMINE : {updated} articles mis a jour, {skipped} deja faits, "
        f"{captions} legendes ajoutees, {len(errors)} erreurs =="
    )
    if errors:
        out = os.path.join(MIG, "photo_credits_errors.json")
        json.dump(errors, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
