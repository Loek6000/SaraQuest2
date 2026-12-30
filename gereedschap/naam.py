"""De naam in de tekeningen: per tekening een eigen ontwerp, over de tekening heen geschilderd."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

TEKST = "Yvonne"
LETTERS = "C:/Windows/Fonts/segoeprb.ttf"
FIJN = 4  # groter tekenen en daarna verkleinen, voor gladde randen


def houten_bord(b, h):
    """Houten naambordje in de stijl van het huis."""
    B, H = b * FIJN, h * FIJN
    laag = Image.new("RGBA", (B, H))
    t = ImageDraw.Draw(laag)
    t.rounded_rectangle((0, 0, B - 1, H - 1), radius=H // 4, fill=(62, 36, 20, 255))
    t.rounded_rectangle((3 * FIJN, 3 * FIJN, B - 3 * FIJN, H - 3 * FIJN), radius=H // 5, fill=(236, 208, 158, 255))
    for x in (8 * FIJN, B - 8 * FIJN):  # spijkertjes
        t.ellipse((x - 2 * FIJN, H / 2 - 2 * FIJN, x + 2 * FIJN, H / 2 + 2 * FIJN), fill=(95, 62, 34, 255))
    grootte = H
    while True:
        letters = ImageFont.truetype(LETTERS, grootte)
        x0, y0, x1, y1 = t.textbbox((0, 0), TEKST, font=letters)
        if x1 - x0 <= B - 26 * FIJN and y1 - y0 <= H - 10 * FIJN:
            break
        grootte -= 2
    t.text(((B - x0 - x1) / 2, (H - y0 - y1) / 2), TEKST, font=letters, fill=(72, 30, 16, 255))
    # korrel, zodat het bij de waterverf past
    a = np.asarray(laag, np.float32).copy()
    ruis = Image.fromarray(np.random.default_rng(5).normal(128, 22, (h, b)).clip(0, 255).astype(np.uint8))
    a[..., :3] += (np.asarray(ruis.resize((B, H), Image.BICUBIC), np.float32) - 128)[..., None] * .7
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA").resize((b, h), Image.LANCZOS)


ONTWERPEN = {"houten-bord": houten_bord}


def schrijf(beeld, deel):
    """Zet de naam in het vak van het onderdeel, met een zachte schaduw."""
    xs, ys = [p[0] for p in deel["veelhoek"]], [p[1] for p in deel["veelhoek"]]
    bord = ONTWERPEN[deel["ontwerp"]](max(xs) - min(xs), max(ys) - min(ys))
    uit = beeld.copy()
    schaduw = Image.new("L", beeld.size, 0)
    schaduw.paste(bord.getchannel("A"), (min(xs) + 2, min(ys) + 4))
    uit.paste((30, 14, 8), (0, 0), schaduw.filter(ImageFilter.GaussianBlur(3)).point(lambda v: v * .6))
    uit.paste(bord, (min(xs), min(ys)), bord)
    return uit
