#!/usr/bin/env python3
"""
Analyse le dump SQL phpMyAdmin (migration/db/u828566673_cmfidoualav3.sql) :
- compte les lignes de chaque table,
- vérifie la cohérence des articles avec l'export scrapé (migration/articles),
- extrait les abonnés newsletter -> migration/newsletter_members.json,
- extrait hot_news -> migration/hot_news.json.
Aucune donnée personnelle n'est affichée (emails jamais imprimés).
"""
import glob
import json
import os
import re
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MIG = os.path.join(ROOT, "migration")


def load_sql():
    files = glob.glob(os.path.join(MIG, "db", "*.sql"))
    if not files:
        raise SystemExit("Dump SQL introuvable dans migration/db/")
    return open(files[0], encoding="utf-8", errors="replace").read()


def mysql_unescape(s):
    s = s.replace("''", "'")
    out = []
    i = 0
    while i < len(s):
        c = s[i]
        if c == "\\" and i + 1 < len(s):
            nxt = s[i + 1]
            mapping = {"0": "\0", "b": "\b", "n": "\n", "r": "\r", "t": "\t", "Z": "\x1a",
                       "\\": "\\", "'": "'", '"': '"'}
            out.append(mapping.get(nxt, nxt))
            i += 2
        else:
            out.append(c)
            i += 1
    return "".join(out)


def parse_tuples(blob):
    """Découpe une liste VALUES (...),(...) en lignes [valeur, ...]."""
    i, n = 0, len(blob)
    while i < n:
        if blob[i] != "(":
            i += 1
            continue
        i += 1
        row, cur, instr, quoted = [], [], False, False
        while i < n:
            c = blob[i]
            if instr:
                if c == "\\" and i + 1 < n:
                    cur.append(c + blob[i + 1]); i += 2; continue
                if c == "'":
                    if i + 1 < n and blob[i + 1] == "'":
                        cur.append("''"); i += 2; continue
                    instr = False; i += 1; continue
                cur.append(c); i += 1; continue
            if c == "'":
                instr = True; quoted = True; i += 1; continue
            if c == ",":
                row.append(("'" + "".join(cur) + "'") if quoted else "".join(cur).strip())
                cur, quoted = [], False; i += 1; continue
            if c == ")":
                row.append(("'" + "".join(cur) + "'") if quoted else "".join(cur).strip())
                yield row; i += 1; break
            cur.append(c); i += 1


def value(raw):
    if raw == "NULL":
        return None
    if raw.startswith("'") and raw.endswith("'"):
        return mysql_unescape(raw[1:-1])
    return raw


def insert_rows(sql, table):
    rows = []
    cols = None
    pattern = re.compile(r"INSERT INTO `" + table + r"`\s*(\(([^)]*)\))?\s*VALUES(.*?);\s*\n", re.S)
    for m in pattern.finditer(sql):
        if m.group(2):
            cols = [c.strip().strip("`") for c in m.group(2).split(",")]
        for tuple_vals in parse_tuples(m.group(3)):
            vals = [value(v) for v in tuple_vals]
            if cols and len(cols) == len(vals):
                rows.append(dict(zip(cols, vals)))
            else:
                rows.append({f"col{i}": v for i, v in enumerate(vals)})
    return rows


def main():
    sql = load_sql()
    tables = re.findall(r"CREATE TABLE `([a-zA-Z_]+)`", sql)
    print("Tables du dump :", ", ".join(tables))

    counts = {}
    for t in tables:
        counts[t] = len(insert_rows(sql, t))
    print("\nLignes par table :")
    for t, c in counts.items():
        print(f"  {t:16s} {c}")

    # cohérence articles
    news = insert_rows(sql, "news")
    db_ids = {str(r.get("id")) for r in news}
    scraped = set()
    for f in glob.glob(os.path.join(MIG, "articles", "*.json")):
        scraped.add(os.path.basename(f).replace(".json", ""))
    print(f"\nArticles : base={len(news)} | exportés={len(scraped)}")
    missing = db_ids - scraped
    extra = scraped - db_ids
    if missing:
        print("  IDs présents en base mais NON exportés :", sorted(missing)[:20])
    if extra:
        print("  IDs exportés absents de la base (supprimés entre-temps ?) :", sorted(extra)[:20])
    if not missing and not extra:
        print("  OK — correspondance parfaite base / export")

    # newsletter (sans afficher les emails)
    newsletter = insert_rows(sql, "newsletter")
    members = [
        {"name": r.get("nom") or "", "email": r.get("email") or ""}
        for r in newsletter
        if r.get("email") and "@" in str(r.get("email"))
    ]
    json.dump(members, open(os.path.join(MIG, "newsletter_members.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print(f"\nNewsletter : {len(newsletter)} lignes, {len(members)} emails valides "
          f"-> migration/newsletter_members.json")

    # hot_news
    hot = insert_rows(sql, "hot_news")
    json.dump(hot, open(os.path.join(MIG, "hot_news.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"hot_news : {len(hot)} lignes -> migration/hot_news.json")

    # catégories / vidéos (toutes les vidéos de la base, pas seulement les 4 du site)
    cats = insert_rows(sql, "category")
    vids = insert_rows(sql, "videos")
    json.dump(cats, open(os.path.join(MIG, "categories_db.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    videos_all = [
        {"source_id": int(v["id"]), "title": (v.get("titre") or "").strip(), "url": (v.get("url") or "").strip()}
        for v in vids
        if v.get("titre") or v.get("url")
    ]
    json.dump(videos_all, open(os.path.join(MIG, "videos_all.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print(f"category : {len(cats)} lignes | videos : {len(vids)} lignes -> migration/videos_all.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
