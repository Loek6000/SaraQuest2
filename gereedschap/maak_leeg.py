"""Maakt leeg.webp, punten.json en controleplaatjes voor een illustratie.

Gebruik: werk/venv/Scripts/python.exe gereedschap/maak_leeg.py 01-huis
"""
import ctypes
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
NAAM = sys.argv[1]
MAP = ROOT / "illustraties" / NAAM
ZIJDE = 512  # vaste invoermaat van het model

if sys.platform == "win32":  # lage prioriteit, zodat de pc bruikbaar blijft
    k = ctypes.windll.kernel32
    k.GetCurrentProcess.restype = ctypes.c_void_p
    k.SetPriorityClass.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    k.SetPriorityClass(k.GetCurrentProcess(), 0x4000)

opties = ort.SessionOptions()
opties.intra_op_num_threads = 4
model = ort.InferenceSession(str(ROOT / "werk" / "model" / "lama_fp32.onnx"), opties,
                             providers=["CPUExecutionProvider"])


def masker_van(veelhoek, maat, groei):
    m = Image.new("L", maat, 0)
    ImageDraw.Draw(m).polygon([tuple(p) for p in veelhoek], fill=255)
    return m.filter(ImageFilter.MaxFilter(groei * 2 + 1)) if groei else m


def verwijder(beeld, masker, vaste_zijde=None):
    x0, y0, x1, y1 = masker.getbbox()
    b, h = beeld.size
    zijde = min(vaste_zijde or max(int(max(x1 - x0, y1 - y0) * 2.2), 384), min(b, h))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    links = min(max(cx - zijde // 2, 0), b - zijde)
    boven = min(max(cy - zijde // 2, 0), h - zijde)
    vak = (links, boven, links + zijde, boven + zijde)
    stuk = beeld.crop(vak).resize((ZIJDE, ZIJDE), Image.LANCZOS)
    gat = masker.crop(vak).resize((ZIJDE, ZIJDE), Image.NEAREST)
    a = np.asarray(stuk, np.float32).transpose(2, 0, 1)[None] / 255
    g = (np.asarray(gat, np.float32)[None, None] > 127).astype(np.float32)
    uit = model.run(None, {"image": a, "mask": g})[0][0]
    uit = Image.fromarray(np.clip(uit.transpose(1, 2, 0), 0, 255).astype(np.uint8))
    nieuw = beeld.copy()
    nieuw.paste(uit.resize((zijde, zijde), Image.LANCZOS), (links, boven))
    return nieuw


def verdonker(beeld, masker):
    """Licht uit: het raam houdt zijn lijnen, maar wordt koel en donker."""
    a = np.asarray(beeld, np.float32)
    helder = (a @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    donker = helder * np.array([0.13, 0.17, 0.28], np.float32) + np.array([6, 10, 22], np.float32)
    return Image.fromarray(np.clip(donker, 0, 255).astype(np.uint8))


def boom_rechts(beeld):
    """De grote boom rechts: eerst de lucht opnieuw opbouwen, daarna LaMa voor het onderste deel.
    Afgesteld op 01-huis."""
    def vlakmasker(punten, waas=0):
        m = masker_van(punten, beeld.size, 0)
        return m.filter(ImageFilter.GaussianBlur(waas)) if waas else m

    def waas(x, r):
        return np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)

    a = np.asarray(beeld, np.float32)
    boven = np.median(a[:141, 1040:1110], axis=1)
    midden = np.median(a[210:285, 872:912], axis=1)
    over = boven[-1] + (midden[0] - boven[-1]) * np.linspace(0, 1, 69)[:, None]
    rijen = np.concatenate([boven, over, midden, np.repeat(midden[-25:].mean(0)[None], 579, 0)])[:864]
    verloop = waas(rijen[:, None], 18)[:, 0]
    toeval = np.random.default_rng(3)
    ruis = waas(toeval.normal(128, 16, (864, 1152)), .8) - 128

    def vlekken(h, b):
        ruw = Image.fromarray((toeval.random((h, b)) * 255).astype(np.uint8))
        return np.asarray(ruw.resize((1152, 864), Image.BICUBIC), np.float32) / 255 - .5

    lucht = a.copy()
    lucht[:480] = verloop[:480, None] + (ruis + vlekken(9, 12) * 22 + vlekken(36, 48) * 9)[:480, :, None]
    lucht = Image.fromarray(np.clip(lucht, 0, 255).astype(np.uint8))
    basis = beeld.copy()
    basis.paste(lucht, (0, 0), vlakmasker([(1010, 150), (1152, 160), (1152, 470), (1040, 480), (975, 440),
                                           (930, 395), (915, 300), (945, 215)], 9))
    wolk = Image.new("L", (230, 120), 0)
    ImageDraw.Draw(wolk).ellipse((25, 25, 205, 95), fill=210)
    basis.paste(beeld.crop((20, 130, 250, 250)), (940, 215), wolk.filter(ImageFilter.GaussianBlur(14)))
    ster = np.asarray(beeld.crop((995, 72, 1025, 102)), np.float32)
    licht = np.clip(ster - np.median(ster, axis=(0, 1)) - 12, 0, 255)
    for px, py in [(1070, 180), (975, 330)]:
        vlak = np.asarray(basis.crop((px, py, px + 30, py + 30)), np.float32) + licht
        basis.paste(Image.fromarray(np.clip(vlak, 0, 255).astype(np.uint8)), (px, py))

    def vul(bron, punten):
        m = vlakmasker(punten)
        uit = bron.copy()
        uit.paste(verwijder(bron, m, 384), (0, 0), vlakmasker(punten, 3))
        return uit

    basis = vul(basis, [(1000, 440), (1152, 420), (1152, 668), (1040, 668), (1062, 600), (1062, 480)])
    return vul(basis, [(915, 370), (955, 385), (990, 430), (990, 455), (940, 440), (915, 400)])


def dakpannen(beeld):
    """Rood dak in plaats van leigrijs."""
    a = np.asarray(beeld, np.float32)
    helder = (a @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    rood = helder * np.array([1.75, 0.68, 0.48], np.float32) + np.array([12, 2, 0], np.float32)
    return Image.fromarray(np.clip(rood, 0, 255).astype(np.uint8))


# Paaltjes van het hekje (links, rechts, boven, onder) en hun kleur.
PAALTJES = [((281, 301, 608, 716), (214, 52, 52)), ((303, 316, 620, 717), (244, 196, 40)),
            ((321, 335, 613, 715), (52, 112, 208)), ((340, 353, 609, 713), (232, 92, 150)),
            ((359, 372, 611, 711), (240, 130, 36)), ((376, 388, 614, 709), (40, 170, 178)),
            ((391, 401, 619, 708), (146, 86, 190)), ((398, 417, 605, 708), (214, 52, 52))]


def bont_hekje(beeld):
    """Verft elk paaltje in een eigen kleur; lijnen en houtnerf blijven, de struiken niet meegeverfd."""
    a = np.asarray(beeld, np.float32)
    helder = a @ np.array([0.3, 0.59, 0.11], np.float32)
    hout = (a[..., 0] > a[..., 1] * 1.08) & (helder > 45)
    uit = a.copy()
    for (x0, x1, y0, y1), kleur in PAALTJES:
        vlak = hout[y0:y1, x0:x1]
        licht = (helder[y0:y1, x0:x1] / 110).clip(0, 1.35)[..., None]
        uit[y0:y1, x0:x1][vlak] = (np.array(kleur, np.float32) * licht).clip(0, 255)[vlak]
    return Image.fromarray(uit.astype(np.uint8))


def paarse_lucht(beeld):
    """Alleen de blauwe beeldpunten worden zacht paars; maan, sterren en bomen blijven."""
    a = np.asarray(beeld, np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gewicht = np.clip((b - np.maximum(r, g * .97)) / 22, 0, 1)[..., None]
    paars = np.stack([r * 1.15 + 34, g * .82, b * .95], axis=2)
    return Image.fromarray(np.clip(a + (paars - a) * gewicht, 0, 255).astype(np.uint8))


def precies(beeld, masker):
    """Trekt het masker strak om het voorwerp (GrabCut binnen de veelhoek)."""
    import cv2
    x0, y0, x1, y1 = masker.getbbox()
    vak = (max(x0 - 30, 0), max(y0 - 30, 0), min(x1 + 30, beeld.width), min(y1 + 30, beeld.height))
    a = np.asarray(beeld.crop(vak))[:, :, ::-1].copy()
    m = np.where(np.asarray(masker.crop(vak)) > 127, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
    cv2.grabCut(a, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    uit = Image.new("L", beeld.size, 0)
    uit.paste(Image.fromarray(np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)), vak[:2])
    return uit


def verf(beeld, masker, deel):
    """Een andere kleur met behoud van lijnen en schaduwen.
    'tinten' [van, tot] in graden en 'verzadigd' beperken welke beeldpunten meedoen; 'licht' [van, tot] ook."""
    a = np.asarray(beeld, np.float32)
    helder = a @ np.array([0.3, 0.59, 0.11], np.float32)
    kies = np.asarray(masker) > 127
    hsv = np.asarray(beeld.convert("HSV"), np.float32)
    if "tinten" in deel:
        h = hsv[..., 0] * 360 / 255
        t0, t1 = deel["tinten"]
        kies = kies & (((h >= t0) & (h <= t1)) if t0 <= t1 else ((h >= t0) | (h <= t1)))
    if "verzadigd" in deel:
        kies = kies & (hsv[..., 1] >= deel["verzadigd"])
    if "onverzadigd" in deel:
        kies = kies & (hsv[..., 1] <= deel["onverzadigd"])
    if "licht" in deel:
        kies = kies & (helder >= deel["licht"][0]) & (helder <= deel["licht"][1])
    midden = max(float(np.median(helder[kies])), 12)
    verhouding = (np.maximum(helder, 1) / midden) ** deel.get("contrast", .85)
    nieuw = np.clip(np.array(deel["naar"], np.float32) * verhouding[..., None], 0, 255)
    vak = Image.fromarray((kies * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    uit = beeld.copy()
    uit.paste(Image.fromarray(nieuw.astype(np.uint8)), (0, 0), vak)
    return uit


# basis.webp is de brontekening zonder naam; het spel tekent de naam zelf.
origineel = Image.open(MAP / "basis.webp").convert("RGB")
leeg = origineel.copy()
delen = json.loads((ROOT / "gereedschap" / "maskers" / f"{NAAM}.json").read_text("utf-8"))
kleuren = {"dak": dakpannen, "lucht": paarse_lucht}
extra_platen = {}
punten = []

# Wat al in de brontekening staat en weg moet (een ingeschilderde naam), gaat er eerst uit.
for deel in [d for d in delen if d["soort"] == "wis"]:
    hard = masker_van(deel["veelhoek"], origineel.size, 3)
    origineel.paste(verwijder(origineel, hard, deel.get("zijde")), (0, 0), hard.filter(ImageFilter.GaussianBlur(2)))
    leeg = origineel.copy()
delen = [d for d in delen if d["soort"] != "wis"]

stickers = [d for d in delen if d["soort"] == "sticker"]
delen = [d for d in delen if d["soort"] != "sticker"]

# Verschillen die elkaar flink overlappen: nooit samen, en elk een eigen onderlaag.
bewerkbaar = [d for d in delen if d["soort"] in ("weg", "kleur", "donker")]
vlakken = []
for d in bewerkbaar:
    vorm = d.get("veelhoek")
    if not vorm:
        x0, y0, x1, y1 = d["ellips"]
        vorm = [[(x0 + x1) / 2 + (x1 - x0) / 2 * np.cos(h), (y0 + y1) / 2 + (y1 - y0) / 2 * np.sin(h)]
                for h in np.linspace(0, 2 * np.pi, 36, endpoint=False)]
    vlakken.append(np.asarray(masker_van(vorm, origineel.size, 0)) > 0)
for i, a in enumerate(bewerkbaar):
    for j in range(i):
        b = bewerkbaar[j]
        if int((vlakken[i] & vlakken[j]).sum()) > .03 * min(int(vlakken[i].sum()), int(vlakken[j].sum())):
            a["eigen"] = True
            for x, y in ((a, b), (b, a)):
                x["niet_samen"] = sorted(set(x.get("niet_samen", [])) | {y["naam"]})

for deel in delen:
    if "ellips" in deel:
        x0, y0, x1, y1 = deel.pop("ellips")
        deel["veelhoek"] = [[round((x0 + x1) / 2 + (x1 - x0) / 2 * np.cos(h)),
                             round((y0 + y1) / 2 + (y1 - y0) / 2 * np.sin(h))]
                            for h in np.linspace(0, 2 * np.pi, 36, endpoint=False)]

    soort, veelhoek = deel["soort"], deel["veelhoek"]
    bron = "leeg.webp"
    if soort in kleuren:
        bron = f"{soort}.webp"
        plaat = origineel.copy()
        plaat.paste(kleuren[soort](origineel), (0, 0),
                    masker_van(veelhoek, origineel.size, 0).filter(ImageFilter.GaussianBlur(1.5)))
        extra_platen[bron] = plaat
    elif soort in ("naam", "erbij"):
        bron = None  # het spel tekent dit zelf: de naam van de speler of iets extra's
    elif soort == "kleur":
        hard = masker_van(veelhoek, origineel.size, 0)
        for vorm in deel.get("behoud", []):
            hard = ImageChops.subtract(hard, masker_van(vorm, origineel.size, 0))
        if deel.get("strak"):
            hard = precies(origineel, hard)
        geverfd = verf(origineel, hard, deel)
        # Alleen de geverfde beeldpunten overnemen, zodat niets anders in de onderste plaat terugkomt.
        anders = ImageChops.difference(geverfd, origineel).convert("L").point(lambda x: 255 if x > 2 else 0)
        if deel.get("eigen"):
            bron = f"{deel['naam']}.webp"
            extra_platen[bron] = origineel.copy()
            extra_platen[bron].paste(geverfd, (0, 0), anders)
        else:
            leeg.paste(geverfd, (0, 0), anders)
    elif soort == "boom-rechts":
        bron = "boom-rechts.webp"  # eigen bestand: het vlak raakt dat van de maan
        extra_platen[bron] = boom_rechts(origineel)
    else:
        weg = soort == "weg"
        groei = deel.get("groei", 3 if weg else 0)
        hard = masker_van(veelhoek, origineel.size, groei)
        if groei > 3:  # een ruime rand mag niet in het voorwerp ernaast happen
            for ander in delen:
                if (ander is not deel and ander.get("soort") == "weg" and not ander.get("vlak")
                        and ander["naam"] not in deel.get("niet_samen", [])):
                    vorm = ander.get("veelhoek")
                    if vorm:
                        hard = ImageChops.subtract(hard, masker_van(vorm, origineel.size, 0))
        if "behoud" in deel:  # hier mag niet aan gekomen worden (bv. de oren van de kat)
            for vorm in deel["behoud"]:
                hard = ImageChops.subtract(hard, masker_van(vorm, origineel.size, 0))
        bewerkt = verwijder(origineel, hard, deel.get("zijde")) if weg else verdonker(origineel, hard)
        for _ in range(deel.get("keer", 1) - 1):  # nog eens, als er een schim van het voorwerp overblijft
            bewerkt = verwijder(bewerkt, hard, deel.get("zijde"))
        zacht = hard.filter(ImageFilter.GaussianBlur(2 if weg else 1))
        if deel.get("eigen"):  # eigen plaat: dit vlak overlapt met iets anders dat ook weg kan
            bron = f"{deel['naam']}.webp"
            extra_platen[bron] = origineel.copy()
            extra_platen[bron].paste(bewerkt, (0, 0), zacht)
        else:
            leeg.paste(bewerkt, (0, 0), zacht)
    xs, ys = [p[0] for p in veelhoek], [p[1] for p in veelhoek]
    punt = {"naam": deel["naam"], "x": min(xs), "y": min(ys),
            "b": max(xs) - min(xs), "h": max(ys) - min(ys), "veelhoek": veelhoek}
    if bron:
        punt["bron"] = bron
    if deel.get("groei", 0) > 3:
        punt["rand"] = deel["groei"]  # zo ver buiten de vorm toont het spel de lege plaat
    for extra in ("woord", "ontwerp", "punt", "groep", "groot", "vlak", "niet_samen"):
        if extra in deel:
            punt[extra] = deel[extra]
    punten.append(punt)
    print("klaar:", deel["naam"], flush=True)

# Stickers komen als laatste in de bovenste plaat; in de lege plaat staan ze niet.
if stickers:
    origineel = origineel.copy()
    for deel in stickers:
        x, y, breed = deel["plek"]
        s = Image.open(ROOT / "gereedschap" / "stickers" / f"{deel['sticker']}.png").convert("RGBA")
        s = s.resize((breed, round(s.height * breed / s.width)), Image.LANCZOS)
        origineel.paste(s, (x, y), s)
        vorm = [[x, y], [x + s.width, y], [x + s.width, y + s.height], [x, y + s.height]]
        punt = {"naam": deel["sticker"] + "-erbij", "woord": deel["woord"], "x": x, "y": y, "b": s.width, "h": s.height,
                "veelhoek": vorm, "bron": "leeg.webp", "groot": True}
        if "niet_samen" in deel:
            punt["niet_samen"] = deel["niet_samen"]
        punten.append(punt)
platen = {"origineel.webp": origineel, "leeg.webp": leeg, **extra_platen}
# Het bonte hekje (01-huis); op leeg.webp is het juist weg.
if NAAM == "01-huis":
    platen = {bestand: plaat if bestand == "leeg.webp" else bont_hekje(plaat) for bestand, plaat in platen.items()}
for bestand, plaat in platen.items():
    plaat.save(MAP / bestand, quality=95, method=6)
for punt in punten:
    if "bron" not in punt or punt["naam"].endswith("-erbij"):   # door het spel getekend of opgeplakt: valt altijd op
        punt["zicht"] = round((punt["b"] * punt["h"] * (.6 if "bron" not in punt else 1)) ** .5)
        continue
    m = np.asarray(masker_van(punt["veelhoek"], origineel.size, punt.get("rand", 3) + 4)) > 0
    anders = np.abs(np.asarray(platen["origineel.webp"], np.int16) - np.asarray(platen[punt["bron"]], np.int16)).max(axis=2)
    punt["zicht"] = round(float((m & (anders > 30)).sum()) ** .5)
(MAP / "punten.json").write_text(json.dumps(
    {"breedte": origineel.width, "hoogte": origineel.height, "onderdelen": punten},
    ensure_ascii=False, separators=(",", ":")), "utf-8")

# Controleplaatjes: elk onderdeel zoals het spel het toont.
controle = ROOT / "werk" / "controle"
controle.mkdir(parents=True, exist_ok=True)


def toon(punt):
    m = masker_van(punt["veelhoek"], origineel.size, punt.get("rand", 3) + 4)
    uit = platen["origineel.webp"].copy()
    if "bron" in punt:
        uit.paste(Image.open(MAP / punt["bron"]).convert("RGB"), (0, 0), m)
    return uit


vel = Image.new("RGB", (1760, 450 * ((len(punten) + 2) // 3)), "white")
tekenaar = ImageDraw.Draw(vel)
for i, p in enumerate(punten):
    ox, oy = (i % 3) * 590, (i // 3) * 450
    tekenaar.text((ox + 6, oy + 4), f"{i + 1}. {p['naam']}", fill="black")
    klein = toon(p)
    klein.thumbnail((570, 430))
    vel.paste(klein, (ox + 6, oy + 18))
vel.crop((0, 0, 1760, vel.height)).save(controle / f"{NAAM}-onderdelen.jpg", quality=90)
