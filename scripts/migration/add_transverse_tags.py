#!/usr/bin/env python3
"""
Ajoute des tags transverses (thèmes) aux articles via l'Admin API Ghost.

Les articles n'ont qu'un seul tag (leur rubrique). Ce script ajoute jusqu'à N tags de thème
(croisade, prière, jeunesse…) déduits de mots-clés (titre + extraits), sans changer le tag
principal (l'ordre des tags est préservé : le primaire reste en tête).

Idempotent : les thèmes déjà présents ne sont pas réajoutés.

Usage :
  python scripts/migration/add_transverse_tags.py --dry-run --report
  python scripts/migration/add_transverse_tags.py --only <slug>
  python scripts/migration/add_transverse_tags.py
"""
import argparse
import html as html_mod
import json
import os
import re
import sys
import time
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from import_ghost import api, MIG  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # noqa: BLE001
    pass

# Thèmes transverses — l'ordre est la priorité quand le plafond de tags par article est atteint.
TOPICS = [
    {
        "slug": "croisade",
        "name": "Croisade",
        "description": "Croisades d'évangélisation, de salut et de guérison.",
        "rules": [("fold", r"\bcroisades?\b"), ("fold", r"\bcrusades?\b")],
    },
    {
        "slug": "campagne",
        "name": "Campagne",
        "description": "Campagnes d'évangélisation, de salut et de guérison, campagnes de santé.",
        "rules": [("fold", r"\bcampagnes?\b")],
    },
    {
        "slug": "culte",
        "name": "Culte",
        "description": "Cultes de louange, d'adoration et d'actions de grâces.",
        "rules": [("fold", r"\bcultes?\b")],
    },
    {
        "slug": "priere",
        "name": "Prière",
        "description": "Prières, nuits de prière, jeûnes et intercession.",
        # « jeûne » doit être cherché sur le texte brut (le dé-accentuer donnerait « jeune »)
        "rules": [
            ("raw", r"\bpri[eè]res?\b"),
            ("raw", r"\bjeûn\w*\b"),
            ("fold", r"\bprayers?\b"),
            ("fold", r"\bpraying\b"),
            ("fold", r"\bfasting\b"),
            ("fold", r"\bintercession\b"),
        ],
    },
    {
        "slug": "louange",
        "name": "Louange",
        "description": "Louanges, adoration, chorales et productions musicales.",
        "rules": [
            ("fold", r"\blouanges?\b"),
            ("fold", r"\badoration\b"),
            ("fold", r"\bchorale\b"),
            ("fold", r"\bzma\b"),
            ("fold", r"\bmusic academy\b"),
            ("fold", r"\balbums?\b"),
            ("fold", r"\bchants?\b"),
        ],
    },
    {
        "slug": "jeunesse",
        "name": "Jeunesse",
        "description": "Jeunesse, étudiants, UMPJ et activités des jeunes.",
        # « jeune » (jeunesse) vs « jeûne » (prière) : chercher sur le texte brut
        "rules": [
            ("raw", r"\bjeunesse\b"),
            ("raw", r"\bjeunes?\b"),
            ("raw", r"\b[eé]tudiants?\b"),
            ("raw", r"\bumpj\b"),
            ("raw", r"\byouths?\b"),
            ("raw", r"\bstudents?\b"),
        ],
    },
    {
        "slug": "camp",
        "name": "Camps",
        "description": "Camps bibliques, camps des jeunes et séjours à Koumé.",
        "rules": [
            # scope « title » : « camp » dans le titre seulement (trop de mentions de passage dans les extraits)
            ("fold", r"\bcamps?\b", "title"),
            ("fold", r"\bisbc\b"),
        ],
    },
    {
        "slug": "formation",
        "name": "Formation",
        "description": "Formations, écoles d'évangélisation, retraites et réunions de dirigeants.",
        "rules": [
            ("fold", r"\bformations?\b"),
            ("fold", r"\bdirigeants?\b"),
            ("fold", r"\bleaders?\b"),
            ("fold", r"\bcours\b"),
            ("fold", r"\bretraites?\b"),
            ("fold", r"\becole d.?evangelisation\b"),
        ],
    },
    {
        "slug": "sante",
        "name": "Santé",
        "description": "Campagnes de santé, Hope Clinic et prévention.",
        "rules": [
            ("fold", r"\bsante\b", "title"),
            ("fold", r"\bhope clinic\b"),
            ("fold", r"\bdepistage\b"),
            ("fold", r"\bhealth\b"),
        ],
    },
    {
        "slug": "evenement",
        "name": "Événement",
        "description": "Célébrations, cérémonies, festivals et grands rendez-vous.",
        "rules": [
            ("fold", r"\bcelebrations?\b"),
            ("fold", r"\bceremonies?\b"),
            ("fold", r"\bfestivals?\b"),
            ("fold", r"\banniversaires?\b"),
            ("fold", r"\b50 ans\b"),
            ("fold", r"\bconvention\b"),
            ("fold", r"\bcongres\b"),
        ],
    },
]

for _t in TOPICS:
    _t["compiled"] = [
        (rule[0], re.compile(rule[1]), rule[2] if len(rule) > 2 else "text") for rule in _t["rules"]
    ]
TOPIC_BY_SLUG = {t["slug"]: t for t in TOPICS}


def fold_text(value):
    """Minuscules sans accents (pour la correspondance de mots-clés)."""
    nfd = unicodedata.normalize("NFD", value or "")
    return "".join(c for c in nfd if unicodedata.category(c) != "Mn").lower()


def post_text(post):
    title = post.get("title") or ""
    excerpt = html_mod.unescape(re.sub(r"<[^>]+>", " ", post.get("custom_excerpt") or post.get("excerpt") or ""))
    text = f"{title}\n{excerpt}"
    return {
        "raw": text.lower(),
        "fold": fold_text(text),
        "title_raw": title.lower(),
        "title_fold": fold_text(title),
    }


def match_topics(post):
    texts = post_text(post)
    matched = []
    for topic in TOPICS:
        for mode, pattern, scope in topic["compiled"]:
            key = mode if scope == "text" else f"title_{mode}"
            if pattern.search(texts[key]):
                matched.append(topic["slug"])
                break
    return matched


def public_tags(post):
    return [t for t in (post.get("tags") or []) if t.get("visibility") == "public"]


def fetch_posts(only_slug=None):
    out, page = [], 1
    while True:
        if only_slug:
            res = api("posts/", query="?limit=1&include=tags&filter=slug:'%s'" % only_slug.replace("'", "\\'"))
        else:
            res = api("posts/", query=f"?limit=100&page={page}&include=tags")
        out.extend(res.get("posts") or [])
        if only_slug:
            break
        pages = ((res.get("meta") or {}).get("pagination") or {}).get("pages", 1)
        if page >= pages:
            break
        page += 1
    return out


def ensure_topic_tag(topic):
    """Retourne l'objet tag Ghost du thème (créé ou complété avec sa description)."""
    found = api("tags/", query="?filter=slug:'%s'&limit=1" % topic["slug"])
    tags = found.get("tags") or []
    if not tags:
        created = api("tags/", method="POST", body={"tags": [{
            "name": topic["name"],
            "slug": topic["slug"],
            "description": topic["description"],
        }]})
        return created["tags"][0]
    tag = tags[0]
    if (tag.get("description") or "") != topic["description"]:
        updated = api(f"tags/{tag['id']}/", method="PUT", body={"tags": [{
            "id": tag["id"],
            "updated_at": tag["updated_at"],
            "description": topic["description"],
        }]})
        tag = updated["tags"][0]
    return tag


def main():
    ap = argparse.ArgumentParser(description="Tags transverses (thèmes) sur les articles")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--report", action="store_true", help="écrit migration/transverse_tags_report.json")
    ap.add_argument("--only", metavar="SLUG", help="un seul article (slug)")
    ap.add_argument("--max", type=int, default=4, help="tags transverses max par article (défaut 4)")
    ap.add_argument("--include-untagged", action="store_true", help="traiter aussi les articles sans aucun tag")
    args = ap.parse_args()

    posts = fetch_posts(args.only)
    if not posts:
        print("aucun article trouvé")
        return 1

    print(f"== tags transverses : {len(posts)} articles ==")
    plan = []  # (post, slugs_to_add)
    stats = {t["slug"]: 0 for t in TOPICS}
    matched_any = 0
    unmatched = []

    for post in posts:
        tags = public_tags(post)
        existing = {t["slug"] for t in tags}
        if not tags and not args.include_untagged:
            continue
        existing_transverse = existing & set(TOPIC_BY_SLUG)
        matched = [s for s in match_topics(post) if s not in existing]
        allowed = max(0, args.max - len(existing_transverse))
        to_add = matched[:allowed]
        if to_add:
            plan.append((post, to_add))
            for s in to_add:
                stats[s] += 1
        if matched or existing_transverse:
            matched_any += 1
        else:
            unmatched.append(post.get("slug"))

    print(f"articles avec au moins un thème : {matched_any}/{len(posts)} ; à mettre à jour : {len(plan)}")
    print("répartition des ajouts :", ", ".join(f"{k} {v}" for k, v in sorted(stats.items(), key=lambda kv: -kv[1]) if v))
    print(f"sans thème : {len(unmatched)}")

    if args.dry_run:
        for post, to_add in plan[:15]:
            print(f"   {post['slug']}  +{','.join(to_add)}")
        if len(plan) > 15:
            print(f"   … et {len(plan) - 15} autres")
        if args.report:
            report = {
                "posts": [{"slug": p["slug"], "add": add} for p, add in plan],
                "stats": stats,
                "unmatched": unmatched,
            }
            path = os.path.join(MIG, "transverse_tags_report.json")
            json.dump(report, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            print(f"rapport écrit : {path}")
        return 0

    # Application
    tag_cache = {}
    updated = skipped = 0
    errors = []
    for i, (post, to_add) in enumerate(plan, 1):
        try:
            new_tag_ids = []
            for slug in to_add:
                if slug not in tag_cache:
                    tag_cache[slug] = ensure_topic_tag(TOPIC_BY_SLUG[slug])
                new_tag_ids.append(tag_cache[slug]["id"])

            existing = post.get("tags") or []
            primary_before = (post.get("primary_tag") or {}).get("slug") or (public_tags(post)[0]["slug"] if public_tags(post) else None)
            payload_tags = [{"id": t["id"]} for t in existing] + [{"id": tid} for tid in new_tag_ids]

            def do_put(p, tags_payload):
                return api(
                    f"posts/{p['id']}/",
                    method="PUT",
                    body={"posts": [{"id": p["id"], "tags": tags_payload, "updated_at": p["updated_at"]}]},
                )

            try:
                do_put(post, payload_tags)
            except Exception:  # noqa: BLE001
                time.sleep(1)
                fresh = api(f"posts/{post['id']}/", query="?include=tags")["posts"][0]
                fresh_existing = fresh.get("tags") or []
                fresh_slugs = {t["slug"] for t in fresh_existing}
                fresh_add = [tid for slug, tid in ((s, tag_cache[s]["id"]) for s in to_add) if slug not in fresh_slugs]
                if not fresh_add:
                    skipped += 1
                    continue
                payload_tags = [{"id": t["id"]} for t in fresh_existing] + [{"id": tid} for tid in fresh_add]
                do_put(fresh, payload_tags)

            check = api(f"posts/{post['id']}/", query="?include=tags")["posts"][0]
            check_slugs = {t["slug"] for t in check.get("tags") or []}
            primary_after = (check.get("primary_tag") or {}).get("slug") or None
            if primary_before and primary_after != primary_before:
                raise RuntimeError(f"tag principal modifié ({primary_before} -> {primary_after})")
            missing = [s for s in to_add if s not in check_slugs]
            if missing:
                raise RuntimeError(f"tags absents après PUT: {missing}")
            updated += 1
            print(f"   [{i}/{len(plan)}] {post['slug']} +{','.join(to_add)}")
            time.sleep(0.25)
        except Exception as e:  # noqa: BLE001
            errors.append({"slug": post.get("slug"), "error": str(e)})
            print(f"   [{i}/{len(plan)}] {post.get('slug')} ERREUR: {e}")

    print(f"== TERMINE : {updated} articles mis a jour, {skipped} deja a jour, {len(errors)} erreurs ==")
    if errors:
        json.dump(errors, open(os.path.join(MIG, "transverse_tags_errors.json"), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=2)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
