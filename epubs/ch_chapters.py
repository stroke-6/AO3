"""Build json/ch-chapters.json: kanji images + title colours per Crimson Horizons chapter.

  python ch_chapters.py                 # fetch from AO3
  python ch_chapters.py --html page.html  # use a saved full-work page
"""
import argparse
import html
import json
import os
import re
from html.parser import HTMLParser

from ao3_epub import http_get

WORK_ID = 52616674
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "json", "ch-chapters.json")


COLOR_BASE = {"red", "strongred", "redsup", "summaryred"}
VOID = {"img", "br", "hr", "wbr", "input", "meta", "link", "source"}


def text_of(fragment):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


class Marks(HTMLParser):
    """Outermost coloured elements in order, minus centred titles and kanji."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.marks, self.cur = [], [], None

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            if tag == "img" and self.cur:
                self.cur["img"] = True
            return
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        centered = (a.get("align") or "").lower() == "center"
        self.stack.append((tag, centered))
        if self.cur is None and COLOR_BASE & set(cls):
            in_centered_p = any(t == "p" and c for t, c in self.stack)
            title = tag == "strong" and "strongred" in cls and in_centered_p
            self.cur = {"depth": len(self.stack), "cls": cls, "text": "", "skip": title}

    def handle_endtag(self, tag):
        if tag in VOID or not self.stack:
            return
        while self.stack:
            t, _ = self.stack.pop()
            if self.cur and len(self.stack) < self.cur["depth"]:
                c, self.cur = self.cur, None
                text = re.sub(r"\s+", " ", c["text"]).strip()
                if text and not c["skip"] and not c.get("img"):
                    self.marks.append({"text": text, "cls": c["cls"]})
            if t == tag:
                break

    def handle_data(self, data):
        if self.cur:
            self.cur["text"] += data


def parse(page):
    parts = re.split(r'<div class="chapter" id="chapter-(\d+)"', page)
    chapters = {}
    for i in range(1, len(parts), 2):
        idx, body = int(parts[i]), parts[i + 1]
        kanji = [html.unescape(m.group(1)) for img in re.finditer(r"<img\b[^>]*>", body)
                 if re.search(r'class="[^"]*\bkanji\b', img.group(0))
                 for m in [re.search(r'src="([^"]+)"', img.group(0))] if m]
        titles = []
        for p in re.finditer(r'<p\b[^>]*align="center"[^>]*>(.*?)</p>', body, re.S):
            for m in re.finditer(r'<strong class="strongred([^"]*)">(.*?)</strong>', p.group(1), re.S):
                text = text_of(m.group(2))
                if "<img" not in m.group(2) and len(text) > 1:
                    titles.append({"text": text, "cls": m.group(1).split()})
        num = next((m.group(1) for t in titles for m in [re.match(r"(\d+)\s*[—–-]", t["text"])] if m), str(idx))
        mp = Marks()
        mp.feed(body)
        chapters[num] = {"ao3": idx, "kanji": kanji, "titles": titles, "marks": mp.marks}
    return chapters


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--html")
    ap.add_argument("--out", default=OUT)
    args = ap.parse_args()
    if args.html:
        with open(args.html, encoding="utf-8") as f:
            page = f.read()
    else:
        page = http_get("https://archiveofourown.org/works/{}?view_full_work=true&view_adult=true".format(WORK_ID))
    chapters = parse(page)
    if not chapters:
        raise SystemExit("no chapters found")
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump({"work": WORK_ID, "chapters": chapters}, f, ensure_ascii=False, indent=1)
    print("{} chapters -> {}".format(len(chapters), os.path.abspath(args.out)))


if __name__ == "__main__":
    main()
