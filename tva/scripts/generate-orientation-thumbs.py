from PIL import Image, ImageOps
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, "public", "unwritten-timeline")
OUT_DIR = os.path.join(ROOT, "public", "orientation")
os.makedirs(OUT_DIR, exist_ok=True)

SLUGS = [
    "01-connections",
    "02-forgotten-dreams",
    "03-knowledge",
    "04-learning",
    "05-creativity",
    "06-exploration",
    "07-wellness",
    "08-mindfulness",
    "09-relationships",
    "10-personal-growth",
    "11-passion",
    "12-experiences",
]

TILE_W, TILE_H = 256, 192
atlas = Image.new("RGB", (TILE_W * 4, TILE_H * 3), (12, 10, 8))

for idx, slug in enumerate(SLUGS):
    src_path = os.path.join(SRC_DIR, f"{slug}.webp")
    im = Image.open(src_path).convert("RGB")
    thumb = ImageOps.fit(im, (TILE_W, TILE_H), method=Image.Resampling.LANCZOS, centering=(0.5, 0.45))

    thumb_path = os.path.join(OUT_DIR, f"{slug}-thumb.webp")
    q = 82
    thumb.save(thumb_path, "WEBP", quality=q, method=6)
    while os.path.getsize(thumb_path) > 20 * 1024 and q > 52:
        q -= 6
        thumb.save(thumb_path, "WEBP", quality=q, method=6)

    col = idx % 4
    row = idx // 4
    atlas.paste(thumb, (col * TILE_W, row * TILE_H))
    print(f"{slug}-thumb.webp: {os.path.getsize(thumb_path)} B (q={q})")

atlas_path = os.path.join(OUT_DIR, "possibilities-atlas.webp")
atlas.save(atlas_path, "WEBP", quality=84, method=6)
print(f"possibilities-atlas.webp: {os.path.getsize(atlas_path)} B")
