// De naam van de speler in de tekeningen: per tekening een eigen ontwerp, met code geschilderd.
const Naam = {
  LETTER: '"Patrick Hand", cursive',
  klaar: {},                       // eerder getekende bordjes
  wacht: null,

  // Vóór het tekenen moet het lettertype binnen zijn.
  laad() {
    this.wacht = this.wacht || new FontFace('Patrick Hand', 'url(lettertype/PatrickHand-Regular.ttf)').load()
      .then(f => { document.fonts.add(f); })
      .catch(() => { this.wacht = null; });
    return this.wacht;
  },

  // Zet de naam in het vak van het onderdeel.
  teken(c, d, naam) {
    const sleutel = [d.ontwerp, d.b, d.h, naam].join('|');
    if (!this.klaar[sleutel]) {
      const los = document.createElement('canvas');
      los.width = d.b; los.height = d.h;
      const g = los.getContext('2d', { willReadFrequently: true });
      this.ontwerpen[d.ontwerp].call(this, g, d.b, d.h, naam);
      this.korrel(g, d.b, d.h);
      this.klaar[sleutel] = los;
    }
    c.save();
    if (d.ontwerp !== 'wolk') {    // een wolk werpt geen schaduw op de lucht
      c.shadowColor = 'rgba(30, 14, 8, .55)';
      c.shadowBlur = 6; c.shadowOffsetX = 2; c.shadowOffsetY = 4;
    }
    c.drawImage(this.klaar[sleutel], d.x, d.y);
    c.restore();
  },

  // Zo groot als past; ook een lange naam blijft binnen het bordje.
  tekst(g, naam, x, y, breed, hoog, kleur) {
    g.font = `100px ${this.LETTER}`;
    const m = g.measureText(naam);
    const maat = 100 * Math.min(breed / m.width, hoog / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    g.font = `${maat}px ${this.LETTER}`;
    const n = g.measureText(naam);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = g.strokeStyle = kleur;
    g.lineWidth = maat / 40; g.lineJoin = 'round';
    const lijn = y + (n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2;
    g.fillText(naam, x, lijn);
    g.strokeText(naam, x, lijn);   // iets steviger
  },

  // Korrel, zodat het bij de waterverf past.
  korrel(g, b, h) {
    const beeld = g.getImageData(0, 0, b, h), p = beeld.data;
    let zaad = 5;
    for (let i = 0; i < p.length; i += 4) {
      zaad = (zaad * 16807) % 2147483647;
      const ruis = (zaad % 23) - 11;
      p[i] += ruis; p[i + 1] += ruis; p[i + 2] += ruis;
    }
    g.putImageData(beeld, 0, 0);
  },

  ovaal(g, x, y, rx, ry, kleur) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = kleur;
    g.fill();
  },

  // Rood halsbandje met een gouden ringetje boven het hangertje.
  ketting(g, b, h, onder) {
    g.beginPath();
    g.ellipse(b / 2, -h * .05, b / 2 - 4, h * .27, 0, Math.PI * .07, Math.PI * .93);
    g.lineWidth = 7; g.strokeStyle = '#c42630'; g.stroke();
    g.beginPath();
    g.ellipse(b / 2, (h * .2 + onder) / 2, 6, (onder - h * .2) / 2, 0, 0, Math.PI * 2);
    g.lineWidth = 3; g.strokeStyle = '#f0c44c'; g.stroke();
  },

  ontwerpen: {
    'houten-bord'(g, b, h, naam) {
      const blok = (x, y, bb, hh, r, kleur) => {
        g.beginPath(); g.roundRect(x, y, bb, hh, r); g.fillStyle = kleur; g.fill();
      };
      blok(0, 0, b, h, h / 4, '#3e2414');
      blok(3, 3, b - 6, h - 6, h / 5, '#ecd09e');
      for (const x of [8, b - 8]) this.ovaal(g, x, h / 2, 2, 2, '#5f3e22');   // spijkertjes
      this.tekst(g, naam, b / 2, h / 2, b - 26, h - 14, '#481e10');
    },

    medaillon(g, b, h, naam) {
      this.ketting(g, b, h, h * .36);
      const boven = h * .31, rx = b / 2 - 1, ry = (h - 1 - boven) / 2, y = boven + ry;
      this.ovaal(g, b / 2, y, rx, ry, '#744a14');
      this.ovaal(g, b / 2, y, rx - 3, ry - 3, '#f0c44c');
      this.ovaal(g, b / 2, y, rx - 8, ry - 8, '#fde496');
      this.tekst(g, naam, b / 2, y, rx * 1.55, ry * .85, '#582c0a');
    },

    hartje(g, b, h, naam) {
      this.ketting(g, b, h, h * .38);
      g.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = i / 100 * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        g[i ? 'lineTo' : 'moveTo'](2 + (x + 16) / 32 * (b - 4), h * .3 + (y + 11.9) / 29 * h * .69);
      }
      g.fillStyle = '#d62c3e'; g.fill();
      g.lineWidth = 4; g.strokeStyle = '#f0c44c'; g.stroke();
      this.tekst(g, naam, b / 2, h * .56, b * .76, h * .24, '#fff6e1');
    },

    wolk(g, b, h, naam) {
      const bollen = [[.5, .5, .36, .36], [.23, .62, .21, .28], [.77, .62, .21, .28], [.36, .36, .19, .3],
        [.65, .38, .2, .3], [.5, .68, .38, .28]];
      for (const [extra, kleur] of [[2, 'rgba(150, 164, 190, .9)'], [-1, '#fffdf8']]) {
        g.filter = 'blur(1px)';
        for (const [x, y, rx, ry] of bollen) this.ovaal(g, x * b, y * h, rx * b + extra, ry * h + extra, kleur);
      }
      g.filter = 'none';
      this.tekst(g, naam, b / 2, h * .56, b * .74, h * .46, '#3c5c9c');
    }
  }
};
