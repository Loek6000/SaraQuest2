"""Maakt de gesproken woorden en complimenten als geluidsbestandjes in geluid/.

Gebruik: werk/venv/Scripts/python.exe gereedschap/stem.py     (nodig: pip install edge-tts, en internet)
Draaien na een nieuw woord in punten.json of een nieuw compliment in js/config.js.
De tekst gaat naar de voorleesdienst van Microsoft; het spel zelf heeft daarna geen internet nodig.
"""
import asyncio
import json
import re
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
UIT = ROOT / "geluid"
STEM, TEMPO = "nl-NL-ColetteNeural", "-8%"


def bestandsnaam(tekst):  # zelfde regel als in js/spraak.js
    return re.sub(r"[^a-z]+", "-", tekst.lower()).strip("-") + ".mp3"


def teksten():
    config = (ROOT / "js" / "config.js").read_text("utf-8")
    yield from re.findall(r"'([^']*)'", re.search(r"complimenten: \[(.*?)\]", config, re.S).group(1))
    for punten in (ROOT / "illustraties").glob("*/punten.json"):
        for deel in json.loads(punten.read_text("utf-8"))["onderdelen"]:
            yield deel["woord"]
    yield "Stem aan"


async def main():
    UIT.mkdir(exist_ok=True)
    namen = []
    for tekst in sorted(set(teksten())):
        gesproken = tekst.replace(",", "")  # een komma geeft een hoorbare pauze voor de naam
        await edge_tts.Communicate(gesproken, STEM, rate=TEMPO).save(str(UIT / bestandsnaam(tekst)))
        namen.append(bestandsnaam(tekst))
        print(tekst, flush=True)
    (UIT / "lijst.json").write_text(json.dumps(namen), "utf-8")


asyncio.run(main())
