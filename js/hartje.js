// Beloning na een opgeloste puzzel: een toverstokje tekent een hart met straaltjes en lichtjes.
const Hartje = {
  toon(duur) {
    this.weg();
    const c = document.createElement('canvas');
    c.id = 'hartje';
    const d = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * d;
    c.height = innerHeight * d;
    document.body.appendChild(c);
    const g = c.getContext('2d');
    g.scale(d, d);

    const vak = $('tekeningen').getBoundingClientRect();
    const mx = vak.left + vak.width / 2, my = vak.top + vak.height / 2;
    const s = Math.min(vak.width, vak.height) * .8 / 32;
    const punt = t => [mx + s * 16 * Math.sin(t) ** 3,
      my - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2)];

    const vonken = [];
    const vonk = (x, y, kracht) => {
      const h = Math.random() * Math.PI * 2, v = Math.random() * kracht;
      vonken.push({ x, y, vx: Math.cos(h) * v, vy: Math.sin(h) * v, start: performance.now(),
        maat: 4 + Math.random() * 9, kleur: ['#fff', '#ffe08a', '#ff9ec4', '#ffd1e3'][Math.floor(Math.random() * 4)] });
    };
    const ster = (x, y, r, kleur, draai) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const h = draai + i * Math.PI / 4, straal = i % 2 ? r * .25 : r;
        g[i ? 'lineTo' : 'moveTo'](x + Math.cos(h) * straal, y + Math.sin(h) * straal);
      }
      g.fillStyle = kleur;
      g.fill();
    };

    const begin = performance.now();
    let vorige = begin, geknald = false;
    const beeld = nu => {
      if (!c.isConnected) return;
      const t = (nu - begin) / duur;           // 0 tot 1
      const stap = Math.min((nu - vorige) / 1000, .05);
      vorige = nu;
      if (t >= 1) return c.remove();
      const getekend = Math.min(t / .6, 1);    // eerst tekenen, daarna kloppen en stralen
      const na = Math.max(t - .6, 0) / .4;

      g.clearRect(0, 0, innerWidth, innerHeight);
      g.globalAlpha = t > .88 ? (1 - t) / .12 : 1;
      g.fillStyle = `rgba(40, 0, 18, ${Math.min(t * 3, .5)})`;
      g.fillRect(0, 0, innerWidth, innerHeight);

      g.save();
      const klop = 1 + Math.sin(na * Math.PI * 3) * .07 * (1 - na);
      g.translate(mx, my); g.scale(klop, klop); g.translate(-mx, -my);
      if (na > 0) {                            // straaltjes rondom en een zachte vulling
        g.strokeStyle = 'rgba(255, 224, 138, .7)';
        g.lineCap = 'round';
        g.lineWidth = 5;
        for (let i = 0; i < 16; i++) {
          const h = i * Math.PI / 8 + na * .5, a = s * (19 + na * 3), b = a + s * (i % 2 ? 3 : 6) * Math.sin(na * Math.PI);
          g.beginPath();
          g.moveTo(mx + Math.cos(h) * a, my + Math.sin(h) * a);
          g.lineTo(mx + Math.cos(h) * b, my + Math.sin(h) * b);
          g.stroke();
        }
      }
      g.beginPath();
      const stappen = Math.ceil(90 * getekend);
      for (let i = 0; i <= stappen; i++) {
        const [x, y] = punt(Math.PI * 2 * getekend * i / stappen);
        g[i ? 'lineTo' : 'moveTo'](x, y);
      }
      if (na > 0) {
        g.fillStyle = `rgba(255, 45, 110, ${Math.min(na * 3, .65)})`;
        g.fill();
      }
      g.lineJoin = g.lineCap = 'round';
      for (const [breed, kleur] of [[22, 'rgba(255, 80, 150, .3)'], [12, '#ff4f8b'], [4, '#fff3f8']]) {
        g.lineWidth = breed; g.strokeStyle = kleur; g.stroke();
      }
      g.restore();

      const [px, py] = punt(Math.PI * 2 * getekend);
      if (getekend < 1) {
        vonk(px, py, 90);
        vonk(px, py, 90);
      } else if (!geknald) {
        geknald = true;
        for (let i = 0; i < 60; i++) vonk(...punt(i / 60 * Math.PI * 2), 170);
      }
      for (const v of vonken) {
        const oud = (nu - v.start) / 800;
        if (oud >= 1) continue;
        v.x += v.vx * stap;
        v.y += (v.vy + oud * 60) * stap;
        ster(v.x, v.y, v.maat * (1 - oud), v.kleur, oud * 3);
      }

      if (t < .72) {                           // het toverstokje, met een ster als punt
        const x = px, y = py, lang = s * 13;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + lang * .65, y + lang * .76);
        g.lineWidth = 11; g.strokeStyle = '#2a1408'; g.stroke();
        g.lineWidth = 6; g.strokeStyle = '#c98b3c'; g.stroke();
        ster(x, y, s * 3.6, 'rgba(255, 224, 138, .55)', nu / 200);
        ster(x, y, s * 2.4, '#fff7c2', -nu / 150);
      }
      this.lint(g, mx, my - s * 2, vak.width, Math.min(t * 12, 1)); // bovenop, altijd leesbaar
      requestAnimationFrame(beeld);
    };
    requestAnimationFrame(beeld);
  },

  // Lint met het compliment dwars over het hart; staat er meteen en blijft tot het eind.
  lint(g, x, y, ruimte, op) {
    g.save();
    g.translate(x, y);
    g.scale(.7 + op * .3, .7 + op * .3);
    g.rotate(-.05);
    g.font = 'bold 34px Georgia, "Noto Serif", serif';
    const past = Math.min(1, (ruimte - 92) / g.measureText(CONFIG.compliment).width);
    g.font = `bold ${Math.floor(34 * past)}px Georgia, "Noto Serif", serif`;
    const b = g.measureText(CONFIG.compliment).width / 2 + 18, h = 34;
    for (const kant of [-1, 1]) {            // de uiteinden van het lint
      g.beginPath();
      [[b - 6, -h + 14], [b + 24, -h + 14], [b + 12, 14], [b + 24, h + 14], [b - 6, h + 14]]
        .forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](kant * px, py));
      g.fillStyle = '#c99a2e';
      g.fill();
    }
    g.fillStyle = '#fff1b8';
    g.fillRect(-b, -h, b * 2, h * 2);
    g.lineWidth = 3; g.strokeStyle = '#c99a2e';
    g.strokeRect(-b + 5, -h + 5, b * 2 - 10, h * 2 - 10);
    g.fillStyle = '#8a0030';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(CONFIG.compliment, 0, 2);
    g.restore();
  },

  weg() {
    const c = document.getElementById('hartje');
    if (c) c.remove();
  }
};
