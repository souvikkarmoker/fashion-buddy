#!/usr/bin/env python3
"""Convert static JPG/PNG site assets to WebP and update textual references."""
from pathlib import Path
from PIL import Image

ROOT = Path.cwd()
EXTS = {".jpg", ".jpeg", ".png"}
SKIP_DIRS = {".git", ".github", "node_modules", ".venv"}
converted = {}

for p in ROOT.rglob("*"):
    if not p.is_file() or p.suffix.lower() not in EXTS:
        continue
    if any(part in SKIP_DIRS for part in p.parts):
        continue
    try:
        with Image.open(p) as im:
            target = p.with_suffix(".webp")
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
            im.save(target, "WEBP", quality=82, method=6)
        converted[p.relative_to(ROOT).as_posix()] = target.relative_to(ROOT).as_posix()
        converted[p.name] = target.name
    except Exception as e:
        print(f"Skipped {p}: {e}")

# Rewrite references in HTML, CSS, JS, JSON, XML, Markdown and text files.
text_exts = {".html", ".htm", ".css", ".js", ".json", ".xml", ".md", ".txt"}
for p in ROOT.rglob("*"):
    if not p.is_file() or p.suffix.lower() not in text_exts:
        continue
    if any(part in SKIP_DIRS for part in p.parts):
        continue
    try:
        old = p.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        continue
    new = old
    for src, dst in converted.items():
        new = new.replace(src, dst)
    if new != old:
        p.write_text(new, encoding="utf-8")

print(f"Converted/referenced {len(set(converted.values()))} image assets")
