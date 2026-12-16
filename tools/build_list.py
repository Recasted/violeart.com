"""Builds artworks.json and sitemap.xml from the pictures in art/paintings and art/drawings.

GitHub runs this automatically every time you upload something, so you never
need to run it yourself.

Picture file names become the captions on the website:
    "Lavender Dusk - Oil on canvas - 80 x 60 cm - 2026.jpg"
    -> title: Lavender Dusk, medium: Oil on canvas, size: 80 x 60 cm, year: 2026
A number at the start ("01 ", "02 ") only sets the order and is not shown.
"""
import datetime
import json
import os
import re
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDERS = {"paintings": "painting", "drawings": "drawing"}
EXTS = {".jpg", ".jpeg", ".png", ".webp"}
SITE = "https://violeart.com"


def parse(filename):
    stem = os.path.splitext(filename)[0].replace("_", " ")
    order = None
    m = re.match(r"^(\d+)[\s.\-]+", stem)
    if m:
        order = int(m.group(1))
        stem = stem[m.end():]
    parts = [p.strip() for p in re.split(r"\s+-\s+", stem) if p.strip()]
    info = {"title": parts[0] if parts else stem, "medium": "", "size": "", "year": ""}
    for p in parts[1:]:
        if re.fullmatch(r"(19|20)\d\d", p):
            info["year"] = p
        elif re.search(r"\d\s*[x×]\s*\d|\bcm\b|\bmm\b|\bin\b|^A\d$", p, re.I):
            info["size"] = p
        else:
            info["medium"] = (info["medium"] + ", " + p) if info["medium"] else p
    return order, info


def main():
    items = []
    for folder, category in FOLDERS.items():
        path = os.path.join(ROOT, "art", folder)
        if not os.path.isdir(path):
            continue
        for name in os.listdir(path):
            if os.path.splitext(name)[1].lower() not in EXTS:
                continue
            order, info = parse(name)
            info["category"] = category
            info["image"] = "art/" + folder + "/" + urllib.parse.quote(name)
            items.append((order if order is not None else 9999, -int(info["year"] or 0), info["title"].lower(), info))
    items.sort(key=lambda t: (t[0], t[1], t[2]))
    artworks = [t[3] for t in items]
    if not artworks:
        # no art uploaded yet: show famous public-domain paintings as placeholders
        with open(os.path.join(ROOT, "tools", "placeholders.json"), encoding="utf-8") as f:
            json.dump(json.load(f), open(os.path.join(ROOT, "artworks.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("no artwork found, using placeholders")
        return

    with open(os.path.join(ROOT, "artworks.json"), "w", encoding="utf-8") as f:
        json.dump(artworks, f, ensure_ascii=False, indent=1)

    # sitemap with image entries so Google Images can find each artwork
    today = datetime.date.today().isoformat()
    esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    imgs = "".join(
        f"\n    <image:image><image:loc>{SITE}/{a['image']}</image:loc>"
        f"<image:title>{esc(a['title'])} by Viole</image:title></image:image>"
        for a in artworks
    )
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
        f"  <url>\n    <loc>{SITE}/</loc>\n    <lastmod>{today}</lastmod>{imgs}\n  </url>\n</urlset>\n"
    )
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(sitemap)
    print(f"{len(artworks)} artworks listed")


if __name__ == "__main__":
    main()
