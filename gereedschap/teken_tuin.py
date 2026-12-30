"""Tekent zelf een zoekplaatje (tuin). Elk los ding kan eruit, dus zonder sporen.

Gebruik: werk/venv/Scripts/python.exe gereedschap/teken_tuin.py
"""
import json
import math
import random
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

MAP = Path(__file__).resolve().parent.parent / "illustraties" / "14-tuin"
L = 'stroke="#4a3426" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'
toeval = random.Random(7)


def rond(x, y, r, kleur, rand=L):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{kleur}" {rand}/>'


def vlak(d, kleur, rand=L):
    return f'<path d="{d}" fill="{kleur}" {rand}/>'


def blok(x, y, b, h, kleur, r=4):
    return f'<rect x="{x}" y="{y}" width="{b}" height="{h}" rx="{r}" fill="{kleur}" {L}/>'


def bloem(x, y, kleur, s=1.0):
    blaadjes = "".join(rond(x + 14 * s * math.cos(h), y + 14 * s * math.sin(h), 11 * s, kleur, 'stroke="#4a3426" stroke-width="2"')
                       for h in [i * math.pi / 3 for i in range(6)])
    return (f'<path d="M{x} {y} q6 {28*s} 0 {52*s}" fill="none" stroke="#3f7d34" stroke-width="5"/>'
            + blaadjes + rond(x, y, 9 * s, "#ffd23f", 'stroke="#4a3426" stroke-width="2"'))


def achtergrond():
    d = ['<rect width="1152" height="864" fill="url(#lucht)"/>',
         vlak("M0 470 Q200 380 430 455 T860 440 T1152 430 V864 H0Z", "#a9d577", ""),
         vlak("M0 540 Q300 500 600 545 T1152 525 V864 H0Z", "url(#gras)", "")]
    for _ in range(420):
        x, y = toeval.randint(0, 1150), toeval.randint(560, 860)
        d.append(f'<path d="M{x} {y} l-5 -12 M{x} {y} l1 -15 M{x} {y} l7 -11" stroke="#5c9a3c" stroke-width="2.5" fill="none" opacity=".7"/>')
    for x in range(10, 1152, 52):                                    # schutting
        d.append(vlak(f"M{x} 560 V440 l17 -20 17 20 V560Z", "#e8c48f"))
    d += [blok(0, 462, 1152, 14, "#d3a76c"), blok(0, 522, 1152, 14, "#d3a76c")]
    d.append(vlak("M520 864 C560 760 500 700 590 640 S650 570 640 552 L690 552 C730 600 650 650 680 720 S800 800 790 864Z", "#e6d3ae"))
    return "".join(d)


# Elk ding: (bestandsnaam, woord, vak [x, y, b, h], tekening)
def huis():
    return (blok(760, 250, 320, 300, "#f6d9a8") + vlak("M730 265 L920 120 L1110 265Z", "#c8503c")
            + blok(880, 405, 90, 145, "#3f79a8") + rond(952, 480, 6, "#ffd23f"))


def raam():
    return (blok(790, 310, 74, 72, "#9fd8f2") + '<path d="M827 310v72M790 346h74" stroke="#4a3426" stroke-width="4"/>'
            + blok(782, 382, 90, 14, "#c8503c"))


def boom():
    return (vlak("M135 640 C160 520 150 430 120 360 L215 360 C185 440 185 540 215 640Z", "#9a6b43")
            + "".join(rond(x, y, r, "#4f9a45") for x, y, r in [(100, 270, 95), (240, 260, 100), (170, 190, 105), (175, 330, 90)]))


DINGEN = [
    ("zon", "zon", [455, 30, 150, 150], rond(530, 105, 52, "#ffd23f") + "".join(
        f'<path d="M{530+64*math.cos(h):.0f} {105+64*math.sin(h):.0f}L{530+74*math.cos(h):.0f} {105+74*math.sin(h):.0f}" stroke="#f0a020" stroke-width="9" stroke-linecap="round"/>'
        for h in [i * math.pi / 6 for i in range(12)])),
    ("wolk", "wolk", [640, 30, 230, 100], vlak("M665 118 C630 115 640 70 680 75 C690 30 765 25 780 68 C815 45 860 65 845 95 C875 100 870 122 840 118Z", "#ffffff")),
    ("appels", "appels", [60, 180, 230, 200], "".join(
        rond(x, y, 23, "#e23b32") + f'<path d="M{x} {y-22}q2 -12 10 -16" {L} fill="none"/>' for x, y in [(95, 260), (190, 215), (250, 290), (150, 345)])),
    ("vogel", "vogel", [292, 190, 142, 90], vlak("M320 240 C330 195 390 200 400 225 L428 222 L404 242 C400 275 340 275 320 240Z", "#3f9be0")
        + vlak("M345 232 C360 215 385 228 380 250Z", "#2a6fb0") + rond(388, 222, 4, "#222", "")
        + vlak("M322 244 L298 258 L332 262Z", "#2a6fb0")),
    ("vlieger", "vlieger", [300, 30, 140, 160], vlak("M370 35 L430 95 L370 165 L312 95Z", "#f25c54") + vlak("M370 35 L430 95 L370 95Z", "#ffd23f")
        + vlak("M370 95 L370 165 L312 95Z", "#4db6ac") + f'<path d="M370 165 q-18 10 0 20" {L} fill="none"/>'),
    ("deurmat", "mat", [865, 550, 125, 45], vlak("M878 553 H972 L988 590 H866Z", "#8e5aa8")),
    ("fiets", "fiets", [935, 600, 210, 150], '<g transform="translate(0 30)">' + "".join(
        f'<circle cx="{x}" cy="672" r="44" fill="none" stroke="#333" stroke-width="10"/>' for x in (985, 1095))
        + '<path d="M985 672 L1025 610 L1075 610 L1095 672 M1025 610 L1045 672 L1075 610 M985 672 H1045 M1020 592 H1045 M1025 610 L1030 592 M1075 610 L1065 580 L1085 578" fill="none" stroke="#e23b32" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>'),
    ("gieter", "gieter", [225, 620, 180, 120], '<g transform="translate(-25 0)">' + blok(285, 650, 90, 85, "#4db6ac", 10) + vlak("M375 690 L420 645 L432 655 L380 715Z", "#4db6ac")
        + '<path d="M290 652 C295 610 365 610 370 652 M285 665 C250 665 250 720 285 718" fill="none" stroke="#2f7d74" stroke-width="10" stroke-linecap="round"/></g>'),
    ("kat", "kat", [420, 560, 200, 210], vlak("M560 745 C610 745 600 680 570 690", "none", 'stroke="#f08c2e" stroke-width="18" fill="none" stroke-linecap="round"')
        + vlak("M455 760 C440 690 465 650 505 650 C550 650 572 695 560 760Z", "#f08c2e")
        + vlak("M462 600 L466 562 L492 585 Q505 580 520 585 L546 562 L550 600 C570 640 545 668 506 668 C467 668 442 640 462 600Z", "#f7a54a")
        + rond(486, 618, 8, "#2d4a1e", "") + rond(526, 618, 8, "#2d4a1e", "") + vlak("M498 634 H514 L506 644Z", "#d9607a", "")
        + '<path d="M478 640l-32 -4M478 648l-30 8M534 640l32 -4M534 648l30 8" stroke="#4a3426" stroke-width="2.5"/>'
        + blok(468, 735, 28, 30, "#f7a54a", 12) + blok(516, 735, 28, 30, "#f7a54a", 12)),
    ("bal", "bal", [700, 660, 130, 130], rond(765, 725, 55, "#ffffff") + vlak("M765 670 C725 690 725 760 765 780 C805 760 805 690 765 670Z", "#e23b32")
        + vlak("M710 725 C730 705 800 705 820 725 C800 745 730 745 710 725Z", "#3f79a8") + rond(765, 725, 13, "#ffd23f")),
    ("bloemen", "bloemen", [30, 690, 200, 160], bloem(70, 740, "#ff6f91", 1.3) + bloem(135, 775, "#ffffff", 1.2) + bloem(190, 730, "#b07cf0", 1.3)),
    ("bloempot", "plant", [650, 440, 100, 130], bloem(680, 470, "#f25c54") + bloem(722, 462, "#ff9f1c")
        + vlak("M660 515 H742 L730 570 H672Z", "#c96f3b") + blok(655, 505, 92, 18, "#d98a55")),
    ("vlinder", "vlinder", [590, 250, 120, 100], "".join(
        f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{k}" {L}/>' for x, y, rx, ry, k in
        [(622, 280, 28, 24, "#ff9f1c"), (678, 280, 28, 24, "#ff9f1c"), (628, 320, 20, 18, "#ffd23f"), (672, 320, 20, 18, "#ffd23f")])
        + blok(644, 265, 12, 72, "#4a3426", 6)),
]


def svg(zonder=()):
    los = "".join(t for n, _, _, t in DINGEN if n not in zonder and n not in ("appels",))
    appels = "" if "appels" in zonder else DINGEN[2][3]
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="864">'
            '<defs><linearGradient id="lucht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fc4ee"/><stop offset=".6" stop-color="#e4f5ff"/></linearGradient>'
            '<linearGradient id="gras" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc457"/><stop offset="1" stop-color="#5f9e3a"/></linearGradient></defs>'
            + achtergrond() + huis() + ("" if "raam" in zonder else raam()) + boom() + appels + los + "</svg>")


def main():
    MAP.mkdir(parents=True, exist_ok=True)
    onderdelen = DINGEN + [("raam", "raam", [778, 305, 98, 96], "")]
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        pagina = browser.new_page(viewport={"width": 1152, "height": 864})

        def plaat(zonder):
            global toeval
            toeval = random.Random(7)   # zelfde gras in beide platen
            pagina.set_content('<body style="margin:0">' + svg(zonder))
            return Image.open(BytesIO(pagina.screenshot())).convert("RGB")

        vol = plaat(())
        leeg = plaat([n for n, *_ in onderdelen])
        browser.close()
    for naam, beeld in [("basis", vol), ("origineel", vol), ("leeg", leeg)]:
        beeld.save(MAP / f"{naam}.webp", quality=95, method=6)

    def vak(x, y, b, h):
        return {"x": x, "y": y, "b": b, "h": h, "veelhoek": [[x, y], [x + b, y], [x + b, y + h], [x, y + h]]}

    punten = [{"naam": n, "woord": w, **vak(*v), "bron": "leeg.webp", "groot": True} for n, w, v, _ in onderdelen]
    punten.append({"naam": "naambord", "woord": "naambordje", **vak(235, 440, 190, 76), "groot": True, "ontwerp": "houten-bord"})
    (MAP / "punten.json").write_text(json.dumps({"breedte": 1152, "hoogte": 864, "onderdelen": punten},
                                                ensure_ascii=False, separators=(",", ":")), "utf-8")


main()
