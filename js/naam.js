// Met code geschilderd: de naam van de speler (per tekening een eigen ontwerp) en dingen die erbij komen.
const Naam = {
  LETTER: '"Chewy", cursive',
  klaar: {},                       // eerder getekende bordjes
  wacht: null,

  // Vóór het tekenen moet het lettertype binnen zijn.
  laad() {
    this.wacht = this.wacht || new FontFace('Chewy', 'url(lettertype/Chewy-Regular.ttf)').load()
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
    if (!['wolk', 'graffiti', 'gravure', 'strandbal', 'luchtballon', 'opschrift', 'neon', 'mat'].includes(d.ontwerp)) {   // niet op de lucht of plat op straat
      c.shadowColor = 'rgba(30, 14, 8, .55)';
      c.shadowBlur = 6; c.shadowOffsetX = 2; c.shadowOffsetY = 4;
    }
    c.drawImage(this.klaar[sleutel], d.x, d.y);
    c.restore();
  },

  // Speelse letters: elke letter een eigen kleur, een beetje scheef en op en neer. Past altijd in het vak.
  tekst(g, naam, x, y, breed, hoog, kleuren, rand, dik = .14) {
    const letters = [...naam];
    g.font = `100px ${this.LETTER}`;
    const breedtes = letters.map(l => g.measureText(l).width * 1.04);
    const totaal = breedtes.reduce((a, b) => a + b, 0);
    const maat = 100 * Math.min(breed / totaal, hoog / 92);
    g.save();
    g.font = `${maat}px ${this.LETTER}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    let links = x - totaal * maat / 200;
    const plek = letters.map((l, i) => {
      const b = breedtes[i] * maat / 100, p = [l, links + b / 2, y + Math.sin(i * 2.1 + .6) * maat * .09,
        Math.sin(i * 1.7 + 1) * .2, kleuren[i % kleuren.length]];
      links += b;
      return p;
    });
    const elk = doe => plek.forEach(([l, px, py, draai, kleur]) => {
      g.save(); g.translate(px, py); g.rotate(draai); doe(l, kleur); g.restore();
    });
    if (rand) {
      g.strokeStyle = rand; g.lineWidth = maat * dik;
      elk(l => g.strokeText(l, 0, 0));
    }
    elk((l, kleur) => {
      g.fillStyle = kleur; g.fillText(l, 0, 0);
      g.save();                       // een glimlichtje op de bovenkant van elke letter
      g.beginPath(); g.rect(-maat, -maat, maat * 2, maat * .82); g.clip();
      g.fillStyle = 'rgba(255, 255, 255, .28)'; g.fillText(l, 0, 0);
      g.restore();
    });
    g.restore();
  },

  lijnen(g, punten, kleur, lijn = '#3a2418', dik = 4) {
    g.beginPath();
    punten.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    g.closePath();
    g.lineJoin = 'round';
    g.fillStyle = kleur; g.fill();
    g.lineWidth = dik; g.strokeStyle = lijn; g.stroke();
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
    // Gouden letters aan een ringetje, voor aan een ketting.
    hanger(g, b, h, naam) {
      g.beginPath(); g.ellipse(b / 2, h * .16, 5, h * .14, 0, 0, Math.PI * 2);
      g.lineWidth = 4; g.strokeStyle = '#a8842f'; g.stroke();
      this.tekst(g, naam, b / 2, h * .63, b * .96, h * .66, ['#ffe6a3', '#f3cf74'], '#6e4f14', .17);
    },

    // Een gouden naamplaatje met de naam erin gegraveerd.
    gravure(g, b, h, naam) {
      const goud = g.createRadialGradient(b * .4, h * .3, 4, b / 2, h / 2, b * .6);
      goud.addColorStop(0, '#fff0ae'); goud.addColorStop(.6, '#f6c84c'); goud.addColorStop(1, '#dc9f2a');
      g.beginPath(); g.roundRect(3, 3, b - 6, h - 6, h * .42);
      g.fillStyle = goud; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#a86c18'; g.stroke();
      for (const x of [11, b - 11]) this.ovaal(g, x, h / 2, 3, 3, '#fffdf2');
      this.tekst(g, naam, b / 2, h / 2 + 3, b * .76, h * .76, ['#7a3f0c'], '#ffe9a8', .1);
    },

    // Gouden plaatje dat aan een bestaand kettinkje hangt.
    plaatje(g, b, h, naam) {
      this.ovaal(g, b / 2, h / 2, b / 2 - 1, h / 2 - 1, '#744a14');
      this.ovaal(g, b / 2, h / 2, b / 2 - 4, h / 2 - 4, '#f7d568');
      this.tekst(g, naam, b / 2, h / 2 + 2, b * .76, h * .7, ['#c0182f', '#1c4fa0', '#1f7a34', '#7a2f9e'], '#fffdf4');
    },

    // Alleen letters, voor een plaatje dat al getekend is.
    opschrift(g, b, h, naam) {
      this.tekst(g, naam, b / 2, h / 2 + 2, b * .92, h * .84, ['#8a1538', '#5a2a82', '#14508c', '#166b34'], '#fff3c4');
    },

    spandoek(g, b, h, naam) {
      g.beginPath(); g.moveTo(b - 30, h * .5); g.lineTo(b - 2, h * .06);
      g.lineWidth = 3; g.strokeStyle = '#4a3020'; g.stroke();
      this.lijnen(g, [[2, 6], [b * .5, 14], [b - 30, 6], [b - 30, h - 8], [b * .5, h - 2], [2, h - 8], [24, h / 2]], '#fff4dc', '#b5202e', 5);
      this.tekst(g, naam, b * .48, h / 2 + 2, b * .72, h * .68, ['#c0182f', '#1c62b0', '#1f8a3c', '#d96a00'], '#ffffff');
    },

    vlag(g, b, h, naam) {
      g.fillStyle = '#5a3a1e'; g.fillRect(4, 4, 9, h - 6);
      this.ovaal(g, 8, 8, 8, 8, '#f0c44c');
      this.lijnen(g, [[13, 14], [b * .4, 4], [b * .72, 18], [b - 3, 10], [b - 3, h * .68], [b * .72, h * .76], [b * .4, h * .62], [13, h * .72]], '#f57c1f', '#8a3c08', 4);
      this.tekst(g, naam, b * .53, h * .4, b * .76, h * .46, ['#ffffff', '#fff3a8', '#e4f8ff'], '#7a2a08');
    },

    wegwijzer(g, b, h, naam) {
      this.lijnen(g, [[b * .44, h * .2], [b * .56, h * .2], [b * .57, h - 3], [b * .43, h - 3]], '#8a5a30', '#3a2418', 4);
      this.lijnen(g, [[3, 6], [b - 28, 6], [b - 3, h * .25], [b - 28, h * .44], [3, h * .44]], '#ecd09e', '#3e2414', 5);
      this.tekst(g, naam, (b - 18) / 2, h * .26, b - 42, h * .34, ['#c0182f', '#1c62b0', '#1f8a3c', '#7a2f9e'], '#fff8e6');
    },

    mat(g, b, h, naam) {
      g.beginPath(); g.moveTo(b * .1, 4); g.lineTo(b * .98, 4); g.lineTo(b * .9, h - 4); g.lineTo(2, h - 4); g.closePath();
      g.lineJoin = 'round'; g.fillStyle = '#2f6f8f'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#f2d9a0'; g.stroke();
      this.tekst(g, naam, b / 2, h / 2 + 2, b * .7, h * .68, ['#ffffff', '#ffe27a', '#ffc2d4', '#c8ffd4'], '#12303f');
    },

    neon(g, b, h, naam) {
      g.beginPath(); g.roundRect(5, 5, b - 10, h - 10, 18);
      g.fillStyle = 'rgba(14, 10, 24, .75)'; g.fill();
      g.shadowColor = '#ff3fa4'; g.shadowBlur = 14; g.lineWidth = 4; g.strokeStyle = '#ff7ac4'; g.stroke();
      g.shadowColor = '#35e8ff';
      this.tekst(g, naam, b / 2, h / 2 + 2, b * .82, h * .66, ['#aef6ff', '#ffd1ec', '#fff7a8'], '#1aa6c8', .06);
      g.shadowBlur = 0;
    },

    'houten-bord'(g, b, h, naam) {
      const blok = (x, y, bb, hh, r, kleur) => {
        g.beginPath(); g.roundRect(x, y, bb, hh, r); g.fillStyle = kleur; g.fill();
      };
      blok(0, 0, b, h, h / 4, '#3e2414');
      blok(3, 3, b - 6, h - 6, h / 5, '#ecd09e');
      for (const x of [8, b - 8]) this.ovaal(g, x, h / 2, 2, 2, '#5f3e22');   // spijkertjes
      this.tekst(g, naam, b / 2, h / 2 + 2, b - 30, h - 6, ['#c0182f', '#1c62b0', '#1f8a3c', '#d96a00', '#7a2f9e'], '#fff8e6');
    },

    medaillon(g, b, h, naam) {
      this.ketting(g, b, h, h * .36);
      const boven = h * .31, rx = b / 2 - 1, ry = (h - 1 - boven) / 2, y = boven + ry;
      this.ovaal(g, b / 2, y, rx, ry, '#744a14');
      this.ovaal(g, b / 2, y, rx - 3, ry - 3, '#f0c44c');
      this.ovaal(g, b / 2, y, rx - 8, ry - 8, '#fde496');
      this.tekst(g, naam, b / 2, y + 2, rx * 1.7, ry * 1.15, ['#c0182f', '#1c4fa0', '#1f7a34', '#7a2f9e'], '#fffdf4');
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
      this.tekst(g, naam, b / 2, h * .57, b * .82, h * .36, ['#fff6c8', '#ffffff', '#c9f4ff', '#d8ffd0'], '#6d0d1e');
    },

    wolk(g, b, h, naam) {
      const bollen = [[.5, .5, .36, .36], [.23, .62, .21, .28], [.77, .62, .21, .28], [.36, .36, .19, .3],
        [.65, .38, .2, .3], [.5, .68, .38, .28]];
      for (const [extra, kleur] of [[2, 'rgba(150, 164, 190, .9)'], [-1, '#fffdf8']]) {
        g.filter = 'blur(1px)';
        for (const [x, y, rx, ry] of bollen) this.ovaal(g, x * b, y * h, rx * b + extra, ry * h + extra, kleur);
      }
      g.filter = 'none';
      this.tekst(g, naam, b / 2, h * .57, b * .8, h * .62, ['#e8323c', '#f28c00', '#1f9e44', '#1c74d0', '#8a3fbf', '#d92f86'], '#24406e');
    },

    // Graffiti op de straatstenen: een witte spuitwaas, dikke letters met een schaduwrand en druppels.
    graffiti(g, b, h, naam) {
      g.save();
      g.filter = 'blur(9px)';
      for (let i = 0; i < 9; i++) this.ovaal(g, b * (.1 + i * .1), h * (.5 + (i % 2 ? .08 : -.05)), b * .085, h * .34, 'rgba(255, 252, 244, .6)');
      g.restore();
      const kleuren = ['#16b8b0', '#f6851f', '#ec3f93', '#ffd21f', '#8b4fd0', '#35a853'];
      this.tekst(g, naam, b / 2 + 7, h * .5 + 8, b * .9, h * .86, ['#1d1a1f'], '#1d1a1f', .24);
      this.tekst(g, naam, b / 2, h * .5, b * .9, h * .86, kleuren, '#1d1a1f', .15);
      for (const [x, y, lang, i] of [[.2, .72, .17, 0], [.47, .76, .2, 2], [.73, .7, .24, 1], [.86, .66, .14, 3]]) {
        g.strokeStyle = kleuren[i]; g.lineCap = 'round'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(x * b, y * h); g.lineTo(x * b, (y + lang) * h); g.stroke();
        this.ovaal(g, x * b, (y + lang) * h, 5, 6, kleuren[i]);
      }
    },

    luchtballon(g, b, h) {
      const mx = b / 2, r = b * .46, cy = r + 4;
      for (const [x0, x1] of [[mx - r * .5, mx - b * .1], [mx + r * .5, mx + b * .1], [mx, mx]]) {
        g.beginPath(); g.moveTo(x0, cy + r * .8); g.lineTo(x1, h * .82);
        g.lineWidth = 3; g.strokeStyle = '#4a3020'; g.stroke();
      }
      g.save();
      g.beginPath();
      g.moveTo(mx - b * .12, h * .72);
      g.bezierCurveTo(mx - r * .6, h * .62, mx - r, cy + r * .5, mx - r, cy);
      g.arc(mx, cy, r, Math.PI, 0);
      g.bezierCurveTo(mx + r, cy + r * .5, mx + r * .6, h * .62, mx + b * .12, h * .72);
      g.closePath();
      g.clip();
      const banen = ['#e8323c', '#ffd21f', '#2b7fd4', '#fff4dc', '#2b7fd4', '#ffd21f', '#e8323c'];
      banen.forEach((kleur, i) => { g.fillStyle = kleur; g.fillRect(mx - r + i * r * 2 / 7, 0, r * 2 / 7 + 1, h); });
      this.ovaal(g, mx - r * .4, cy - r * .45, r * .22, r * .36, 'rgba(255, 255, 255, .35)');
      g.restore();
      g.beginPath();
      g.moveTo(mx - b * .12, h * .72);
      g.bezierCurveTo(mx - r * .6, h * .62, mx - r, cy + r * .5, mx - r, cy);
      g.arc(mx, cy, r, Math.PI, 0);
      g.bezierCurveTo(mx + r, cy + r * .5, mx + r * .6, h * .62, mx + b * .12, h * .72);
      g.closePath();
      g.lineWidth = 4; g.strokeStyle = '#5a2a18'; g.stroke();
      this.lijnen(g, [[mx - b * .15, h * .82], [mx + b * .15, h * .82], [mx + b * .12, h - 3], [mx - b * .12, h - 3]], '#b07a3c');
    },

    ballon(g, b, h) {
      const mx = b / 2, rx = b * .44, ry = h * .34;
      g.beginPath(); g.moveTo(mx, ry * 2); g.bezierCurveTo(mx + b * .25, h * .78, mx - b * .25, h * .86, mx + b * .05, h - 3);
      g.lineWidth = 3; g.strokeStyle = '#3a2418'; g.stroke();
      this.ovaal(g, mx, ry + 3, rx + 3, ry + 3, '#7c0f1c');
      this.ovaal(g, mx, ry + 3, rx, ry, '#e8323c');
      this.ovaal(g, mx - rx * .4, ry * .6, rx * .18, ry * .28, 'rgba(255, 255, 255, .65)');
      this.lijnen(g, [[mx - 9, ry * 2 + 14], [mx + 9, ry * 2 + 14], [mx, ry * 2 + 3]], '#e8323c', '#7c0f1c', 3);
    },

    strandbal(g, b, h) {
      const mx = b / 2, r = Math.min(b, h) * .45, my = h - r - 6;
      this.ovaal(g, mx + 4, h - 7, r * .9, 6, 'rgba(60, 35, 15, .35)');
      ['#e8323c', '#fff4dc', '#2b7fd4', '#ffd21f', '#35a853', '#fff4dc'].forEach((kleur, i) => {
        g.beginPath(); g.moveTo(mx - r * .25, my - r * .35);
        g.arc(mx, my, r, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.closePath();
        g.fillStyle = kleur; g.fill();
      });
      g.beginPath(); g.arc(mx, my, r, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#3a2418'; g.stroke();
      this.ovaal(g, mx - r * .25, my - r * .35, r * .16, r * .16, '#e8323c');
      this.ovaal(g, mx - r * .5, my - r * .5, r * .14, r * .2, 'rgba(255, 255, 255, .6)');
    },

    vlinder(g, b, h) {
      for (const kant of [-1, 1]) {
        g.save(); g.translate(b / 2, h / 2); g.scale(kant, 1);
        for (const [x, y, rx, ry, draai, kleur] of [[.24, -.16, .25, .3, -.5, '#f6851f'], [.19, .22, .18, .22, .5, '#ffc21f']]) {
          g.beginPath(); g.ellipse(x * b, y * h, rx * b, ry * h, draai, 0, Math.PI * 2);
          g.fillStyle = kleur; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1c10'; g.stroke();
          this.ovaal(g, x * b * 1.15, y * h * 1.1, b * .06, h * .08, '#fff4dc');
        }
        g.beginPath(); g.moveTo(3, -h * .25); g.quadraticCurveTo(b * .08, -h * .42, b * .16, -h * .44);
        g.lineWidth = 3; g.strokeStyle = '#3a1c10'; g.stroke();
        this.ovaal(g, b * .16, -h * .44, 4, 4, '#3a1c10');
        g.restore();
      }
      this.ovaal(g, b / 2, h / 2, b * .045, h * .32, '#3a1c10');
    }
  }
};
