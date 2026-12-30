"""Knipt de twee figuurtjes (die tegen de camera leunen) uit het voorbeeldplaatje van de gebruiker."""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
bron = np.array(Image.open(ROOT / "werk" / "poppetjes-bron.png").convert("RGB")).astype(int)
stuk = bron[76:280, 255:605]
licht = ((stuk.min(axis=2) > 193) & (stuk.max(axis=2) - stuk.min(axis=2) < 40)).astype(np.uint8)
_, vlekken = cv2.connectedComponents(licht, connectivity=4)
rand = set(np.concatenate([vlekken[0], vlekken[-1], vlekken[:, 0], vlekken[:, -1]])) - {0}
voor = ~np.isin(vlekken, list(rand))
voor[222 - 76:] &= ~((stuk[222 - 76:].min(axis=2) > 172) & (np.ptp(stuk[222 - 76:], axis=2) < 52))   # schaduw en wit tussen de benen
y, x = np.mgrid[76:280, 255:605]
voor &= (x - 428.5) ** 2 + (y - 130) ** 2 > 38.5 ** 2          # de getekende camera zelf niet
_, delen, info, _ = cv2.connectedComponentsWithStats(voor.astype(np.uint8), connectivity=8)
for naam, kant in (("pop-links", slice(0, 173)), ("pop-rechts", slice(173, None))):
    helft = np.zeros_like(delen)
    helft[:, kant] = delen[:, kant]
    grootste = np.bincount(helft.ravel())[1:].argmax() + 1
    masker = Image.fromarray(((helft == grootste) * 255).astype(np.uint8))
    plaat = Image.fromarray(stuk.astype(np.uint8)).convert("RGBA")
    maat = (plaat.width * 3, plaat.height * 3)
    plaat = plaat.resize(maat, Image.LANCZOS)
    plaat.putalpha(masker.resize(maat, Image.BICUBIC).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)))
    plaat = plaat.crop(plaat.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox())
    plaat.save(ROOT / "plaatjes" / f"{naam}.webp", quality=92, method=6)
    print(naam, [round(v / 3) for v in plaat.size])
