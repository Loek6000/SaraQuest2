"""Zet in punten.json waar de naam van de speler komt op de vier tekeningen met een ingeschilderde naam,
en maakt voor de muur (08) een schone versie zonder die naam.

Gebruik: werk/venv/Scripts/python.exe gereedschap/namen.py
"""
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MUUR = [(165, 318), (240, 312), (285, 283), (345, 292), (380, 312), (430, 326), (485, 336), (545, 325), (600, 303),
        (715, 312), (738, 345), (748, 420), (762, 470), (738, 502), (712, 540), (700, 565), (690, 600), (698, 640),
        (722, 652), (690, 668), (600, 668), (578, 700), (540, 702), (520, 722), (470, 722), (440, 695), (385, 718),
        (330, 695), (335, 662), (280, 652), (248, 622), (215, 595), (210, 565), (148, 535), (152, 470), (188, 440), (162, 398)]


# Het lapjeskatje op de straat zit voor de naam en blijft altijd staan.
LAPJESKAT = [(913, 593), (925, 610), (950, 613), (980, 601), (979, 630), (979, 665), (997, 682), (1020, 695), (1038, 720),
             (1049, 750), (1050, 783), (1057, 803), (1047, 817), (1017, 824), (983, 818), (967, 805), (957, 813), (938, 808),
             (930, 770), (922, 737), (910, 710), (913, 673), (905, 653), (905, 630), (912, 610)]


def muur():
    model = ort.InferenceSession(str(ROOT / "werk" / "model" / "lama_fp32.onnx"), providers=["CPUExecutionProvider"])
    pad = ROOT / "illustraties" / "08-muur"
    beeld = Image.open(pad / "origineel.webp").convert("RGB")
    masker = Image.new("L", beeld.size, 0)
    ImageDraw.Draw(masker).polygon(MUUR, fill=255)
    vak = (20, 0, 884, 864)
    a = np.asarray(beeld.crop(vak).resize((512, 512), Image.LANCZOS), np.float32).transpose(2, 0, 1)[None] / 255
    g = (np.asarray(masker.crop(vak).resize((512, 512), Image.NEAREST), np.float32)[None, None] > 127).astype(np.float32)
    uit = model.run(None, {"image": a, "mask": g})[0][0]
    uit = Image.fromarray(np.clip(uit.transpose(1, 2, 0), 0, 255).astype(np.uint8)).resize((864, 864), Image.LANCZOS)
    heel = beeld.copy()
    heel.paste(uit, vak[:2])
    schoon = beeld.copy()
    schoon.paste(heel, (0, 0), masker.filter(ImageFilter.GaussianBlur(2)))
    schoon.save(pad / "schoon.webp", quality=95, method=6)


def zet(tekening, **naam):
    pad = ROOT / "illustraties" / tekening / "punten.json"
    punten = json.loads(pad.read_text("utf-8"))
    if "uit" in naam:  # het verschil dat de naam weghaalt
        naam["veelhoek"] = next(o for o in punten["onderdelen"] if o["naam"] == naam["uit"])["veelhoek"]
    punten["namen"] = [naam]
    pad.write_text(json.dumps(punten, ensure_ascii=False, separators=(",", ":")), "utf-8")


muur()
zet("05-straat", ontwerp="graffiti", x=185, y=585, b=715, h=230, schoon="haar-naam.webp", uit="haar-naam", voor=["kat", LAPJESKAT])
zet("07-strand", ontwerp="hanger", x=658, y=622, b=124, h=68, schoon="haar-naam.webp", uit="haar-naam")
zet("08-muur", ontwerp="graffiti", x=165, y=340, b=590, h=330, schoon="schoon.webp", veelhoek=MUUR)
zet("13-regenboog", ontwerp="gravure", x=522, y=690, b=164, h=74)
