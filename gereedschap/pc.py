"""Speelt het spel op de pc: een kleine webserver alleen voor deze computer."""
import functools
import http.server
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POORT = 8765  # niet wijzigen: de scores horen bij dit adres
ADRES = f"http://127.0.0.1:{POORT}/"


class Stil(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".webp": "image/webp"}

    def log_message(self, *args):
        pass


def open_venster():
    # Venster in de vorm van een telefoon.
    subprocess.Popen(f'start "" msedge --app={ADRES} --window-size=600,1050 --window-position=40,0', shell=True)


try:
    server = http.server.ThreadingHTTPServer(("127.0.0.1", POORT), functools.partial(Stil, directory=str(ROOT)))
except OSError:  # draait al
    open_venster()
else:
    open_venster()
    print("SaraQuest draait. Sluit dit venster als je klaar bent met spelen.")
    server.serve_forever()
