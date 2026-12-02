from pathlib import Path
import io
import fitz
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "artworks"

# Explicit image numbers supplied by the project owner. PDF image numbers are 1-based.
# Only cards whose character mapping is clear are changed; layered cutout assets are
# deliberately left alone because they need separate foreground/background handling.
MAPPINGS = {
    "Karten_03.pdf": {
        20: 3,                 # Big Mac
        16: 13,                # Beetlejuice
        15: 17,                # SpongeBob
        55: 15, 60: 16, 66: 19, 81: 18, 120: 17, 126: 16, 135: 19,
        14: 20, 155: 20,       # Pumping Monkey
    },
    "Karten_04.pdf": {
        14: 1, 155: 1,         # Pumping Monkey
        13: 2, 53: 3, 118: 2, 154: 3,  # Michael Schloter
        11: 9, 51: 10, 67: 9, 82: 10, 97: 9, 116: 10, 127: 9, 136: 10,  # Kanye / Ye
        10: 15, 62: 16, 77: 17, 101: 18, 122: 19, 132: 20,  # Playboi Carti, last six
    },
    "Karten_05.pdf": {
        6: 17, 75: 18, 90: 17,  # Tim gi Oh
        5: 20,                  # IShowSpeed (last two source images)
    },
    "Karten_06.pdf": {
        4: 1, 74: 2, 89: 1, 153: 2,  # ApoRed
        3: 3,                       # Tung Tung Tung Sahur
        43: 4, 108: 4,              # Drip Drip Drip Sahur
    },
}

def _near(a, b, tol=16):
    return max(abs(int(x) - int(y)) for x, y in zip(a, b)) <= tol

def trim_uniform_frame(im):
    im = im.convert("RGB")
    w, h = im.size
    px = im.load()
    # Find only continuous, nearly uniform outer rows/columns. This removes
    # letterbox/border strips without trimming internal content.
    left, top, right, bottom = 0, 0, w, h
    max_x, max_y = int(w * 0.16), int(h * 0.16)

    def row_is_frame(y):
        ref = px[0, y]
        return sum(_near(px[x, y], ref) for x in range(w)) >= w * 0.992

    def col_is_frame(x):
        ref = px[x, 0]
        return sum(_near(px[x, y], ref) for y in range(h)) >= h * 0.992

    while top < max_y and top < h // 3 and row_is_frame(top):
        top += 1
    while bottom > h - max_y and bottom > 2 * h // 3 and row_is_frame(bottom - 1):
        bottom -= 1
    while left < max_x and left < w // 3 and col_is_frame(left):
        left += 1
    while right > w - max_x and right > 2 * w // 3 and col_is_frame(right - 1):
        right -= 1

    # Ignore tiny trims; they are more likely to be natural image edges.
    if (left + (w - right) < w * 0.006) and (top + (h - bottom) < h * 0.006):
        return im
    if right - left < w * 0.55 or bottom - top < h * 0.55:
        return im
    return im.crop((left, top, right, bottom))

def extract_page(pdf_path, image_number):
    doc = fitz.open(pdf_path)
    idx = image_number - 1
    if idx < 0 or idx >= len(doc):
        raise IndexError(f"{pdf_path.name}: image {image_number} not present (pages={len(doc)})")
    page = doc[idx]
    images = page.get_images(full=True)
    if images:
        payload = doc.extract_image(images[0][0])["image"]
        return Image.open(io.BytesIO(payload)).convert("RGB")
    pix = page.get_pixmap(matrix=fitz.Matrix(3, 3), alpha=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)

def main():
    changed = []
    for pdf_name, card_pages in MAPPINGS.items():
        pdf_path = ROOT / pdf_name
        if not pdf_path.exists():
            print(f"SKIP missing source PDF: {pdf_name}")
            continue
        for card_id, image_number in card_pages.items():
            target = ART / f"{card_id:03d}_art.webp"
            if not target.exists():
                print(f"SKIP missing target asset: {target.relative_to(ROOT)}")
                continue
            image = trim_uniform_frame(extract_page(pdf_path, image_number))
            # Keep source proportions, cap huge uploads, and use WebP to match the
            # repository's existing artwork format.
            image.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
            image.save(target, "WEBP", quality=93, method=6)
            changed.append(str(target.relative_to(ROOT)))
            print(f"UPDATED {target.relative_to(ROOT)} <= {pdf_name} image {image_number} ({image.width}x{image.height})")
    print(f"Updated {len(changed)} artwork files.")
    if not changed:
        raise SystemExit("No artwork files were updated; check PDF and asset paths.")

if __name__ == "__main__":
    main()
