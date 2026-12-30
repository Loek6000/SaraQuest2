"""Knipt voorwerpen uit de eigen tekeningen, om als extra (duidelijk) verschil in andere plaatjes te plakken.

Gebruik: werk/venv/Scripts/python.exe gereedschap/stickers.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
UIT = ROOT / "gereedschap" / "stickers"


def P(s):
    return [tuple(int(a) for a in p.split(",")) for p in s.split()]


# naam: (tekening, omtrek ruim om het voorwerp heen)
STICKERS = {
    "paraplu": ("13-regenboog", P("62,250 70,185 95,135 145,103 150,90 165,103 232,105 282,132 312,148 282,185 242,185 212,188 220,232 248,282 262,285 266,306 245,322 215,308 210,282 225,278 236,298 250,295 232,285 205,240 186,198 150,218 105,228")),
    "brievenbus": ("13-regenboog", P("878,512 902,482 905,395 935,362 936,347 958,347 965,358 995,356 997,332 1028,335 1030,355 1078,372 1098,400 1098,468 1072,488 1044,488 1043,628 1006,628 1008,535 962,544 885,552")),
    "beer": ("10-tulpen", P("480,490 492,450 515,448 530,462 560,455 590,462 605,448 632,455 630,490 622,520 640,540 665,560 682,590 670,600 650,590 660,640 668,660 712,668 718,690 690,715 665,720 640,700 600,715 590,750 560,765 540,745 545,720 500,715 465,700 458,665 475,650 495,640 478,590 488,540 500,525")),
    "vliegtuig": ("06-schip", P("262,73 292,73 332,106 425,102 520,73 575,88 568,108 508,132 524,150 517,172 488,175 450,162 412,156 382,177 332,174 326,162 282,157 282,143 322,138 315,116 268,93")),
    "hond": ("14-park", P("692,752 702,722 735,708 755,688 815,683 862,703 888,740 912,765 908,788 870,795 830,778 790,782 775,798 705,796 694,778")),
    "poes": ("14-park", P("897,620 910,622 920,637 934,634 943,622 949,648 944,678 976,712 990,742 974,753 940,750 918,725 910,690 896,668 892,642")),
}


def knip(bron, omtrek):
    beeld = np.array(Image.open(ROOT / "illustraties" / bron / "origineel.webp").convert("RGB"))[:, :, ::-1].copy()
    vorm = Image.new("L", (beeld.shape[1], beeld.shape[0]), 0)
    ImageDraw.Draw(vorm).polygon(omtrek, fill=255)
    vorm = np.array(vorm)
    ruim = cv2.dilate(vorm, np.ones((25, 25), np.uint8))
    kern = cv2.erode(vorm, np.ones((23, 23), np.uint8))
    masker = np.full(vorm.shape, cv2.GC_BGD, np.uint8)
    masker[ruim > 0] = cv2.GC_PR_BGD
    masker[vorm > 0] = cv2.GC_PR_FGD
    masker[kern > 0] = cv2.GC_FGD
    cv2.grabCut(beeld, masker, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    voor = np.isin(masker, [cv2.GC_FGD, cv2.GC_PR_FGD]).astype(np.uint8) * 255
    voor = cv2.morphologyEx(voor, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    alfa = Image.fromarray(voor).filter(ImageFilter.GaussianBlur(.8))
    plaat = Image.fromarray(beeld[:, :, ::-1]).convert("RGBA")
    plaat.putalpha(alfa)
    return plaat.crop(alfa.point(lambda v: 255 if v > 40 else 0).getbbox())


if __name__ == "__main__":
    UIT.mkdir(exist_ok=True)
    vel = Image.new("RGB", (1600, 800), (90, 200, 255))
    for i, (naam, (bron, omtrek)) in enumerate(STICKERS.items()):
        s = knip(bron, omtrek)
        s.save(UIT / f"{naam}.png")
        klein = s.copy()
        klein.thumbnail((390, 390))
        vel.paste(klein, ((i % 4) * 400, (i // 4) * 400), klein)
    vel.save(ROOT / "werk" / "controle" / "stickers.jpg", quality=92)
