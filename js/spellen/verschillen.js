// Zoek de verschillen: kiest onderdelen, tekent beide platen en beoordeelt een tik.
const Verschillen = {
  async laad(id) {
    const map = 'illustraties/' + id + '/';
    const beeld = src => new Promise((ok, fout) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fout;
      img.src = map + src + '?v=' + CONFIG.versie;
    });
    const punten = await fetch(map + 'punten.json?v=' + CONFIG.versie).then(r => r.json());
    const namen = ['origineel.webp', ...new Set(punten.onderdelen.map(o => o.bron).concat((punten.namen || []).map(n => n.schoon)).filter(Boolean))];
    const beelden = {};
    await Promise.all([Naam.laad(), ...namen.map(async n => { beelden[n] = await beeld(n); })]);
    return { id, beelden, punten };
  },

  // Zoveel mogelijk onderdelen die de vorige keer niet weg waren, minstens 3 grote,
  // hooguit 2 ramen, en niets dat elkaar in de weg zit.
  // breed = de maat van een tekening; de schaal is die waarop ze op dit scherm staat.
  // Wat hier te klein of te vaag zou zijn, doet niet mee (op een tablet dus meer dan op een telefoon).
  kies(alle, eerder, aantal, breed) {
    const schaal = Math.min(innerWidth - 16, innerHeight * .35 * 4 / 3) / (breed || 1152);
    const op_zicht = alle.slice().sort((a, b) => (b.zicht || 0) - (a.zicht || 0));
    const goed = op_zicht.filter(o => (o.zicht || 999) * schaal >= CONFIG.kleinsteVerschil);
    const onderdelen = goed.length >= aantal + 1 ? goed : op_zicht.slice(0, aantal + 2);
    const vorige = eerder[eerder.length - 1] || [];
    const gehad = new Set(eerder.map(c => c.join()));
    const schud = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    const botst = (a, b) => (a.niet_samen || []).includes(b.naam) || (b.niet_samen || []).includes(a.naam);
    let beste = [];
    for (let poging = 0; poging < 60; poging++) {
      const rij = schud(onderdelen.filter(o => !vorige.includes(o.naam)))
        .concat(schud(onderdelen.filter(o => vorige.includes(o.naam))));
      const keuze = [];
      const probeer = o => {
        if (keuze.length >= aantal || keuze.includes(o) || keuze.some(k => botst(k, o))) return;
        if (o.groep && keuze.filter(k => k.groep === o.groep).length >= 2) return;
        keuze.push(o);
      };
      rij.filter(o => o.groot).forEach(o => { if (keuze.length < 3) probeer(o); });
      rij.forEach(probeer);
      const namen = keuze.map(o => o.naam).sort();
      if (namen.length >= beste.length) beste = namen;
      if (namen.length === aantal && !gehad.has(namen.join())) break;
    }
    return beste;
  },

  deel(plaat, naam) { return plaat.punten.onderdelen.find(o => o.naam === naam); },

  pad(c, veelhoek) {
    c.beginPath();
    veelhoek.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    c.closePath();
  },

  // Het stukje van een onderdeel, iets ruimer dan de veelhoek.
  stukje(plaat, d) {
    plaat.stukjes = plaat.stukjes || {};
    if (!plaat.stukjes[d.naam]) {
      const los = document.createElement('canvas');
      los.width = plaat.punten.breedte;
      los.height = plaat.punten.hoogte;
      const c = los.getContext('2d');
      this.pad(c, d.veelhoek);
      c.lineWidth = d.rand ? d.rand * 2 + 8 : 14; c.lineJoin = 'round';
      c.fill(); c.stroke();
      if (d.rand) {                 // niets wegnemen van het voorwerp ernaast
        c.globalCompositeOperation = 'destination-out';
        for (const ander of plaat.punten.onderdelen) {
          if (ander === d || ander.ontwerp || ander.vlak || (d.niet_samen || []).includes(ander.naam)) continue;
          this.pad(c, ander.veelhoek);
          c.fill();
        }
      }
      c.globalCompositeOperation = 'source-in';
      c.drawImage(plaat.beelden[d.bron], 0, 0);
      plaat.stukjes[d.naam] = los;
    }
    return plaat.stukjes[d.naam];
  },

  teken(plaat, ronde, boven, onder, speler, hint, fase) {
    for (const canvas of [boven, onder]) {
      // Niet elke tekening heeft dezelfde vorm.
      if (canvas.width !== plaat.punten.breedte || canvas.height !== plaat.punten.hoogte) {
        canvas.width = plaat.punten.breedte;
        canvas.height = plaat.punten.hoogte;
      }
      const c = canvas.getContext('2d');
      c.drawImage(plaat.beelden['origineel.webp'], 0, 0);
      // Waar een naam in de tekening zelf stond: eerst schoonmaken, straks komt die van de speler erop.
      for (const n of plaat.punten.namen || []) {
        if (!n.schoon) continue;
        this.uitsnede(c, plaat.beelden[n.schoon], n.veelhoek);
        for (const v of n.voor || []) this.uitsnede(c, plaat.beelden['origineel.webp'], this.vorm(plaat, v));
      }
      // Een kant-en-klaar paar (vast): het onderste plaatje komt er in zijn geheel te staan.
      if (canvas === onder && plaat.punten.vast) c.drawImage(plaat.beelden[plaat.punten.vast], 0, 0);
      else if (canvas === onder) {
        for (const naam of ronde.weg) {
          const d = this.deel(plaat, naam);
          if (!d.ontwerp) c.drawImage(this.stukje(plaat, d), 0, 0);
        }
      }
      for (const n of plaat.punten.namen || []) {
        if (canvas === boven || !ronde.weg.includes(n.uit)) Naam.teken(c, n, speler);
      }
      // Een kat die vóór de naam zit, blijft ervoor.
      for (const n of plaat.punten.namen || []) {
        for (const v of n.voor || []) {
          if (canvas === boven || !ronde.weg.includes(v)) this.uitsnede(c, plaat.beelden['origineel.webp'], this.vorm(plaat, v));
        }
      }
      // Het bordje met de naam van de speler; onder ontbreekt het als dat een verschil is.
      for (const d of plaat.punten.onderdelen) {
        if (d.ontwerp && (canvas === boven || !ronde.weg.includes(d.naam))) Naam.teken(c, d, speler);
      }
      for (const naam of ronde.gevonden) this.rand(c, this.deel(plaat, naam), '#3ddc62');
      for (const i of ronde.extra || []) {
        const [a, b, x, y] = plaat.punten.stil[i];
        this.rand(c, { x: a, y: b, b: x - a, h: y - b }, '#3ddc62');
      }
      if (hint) {
        const d = this.deel(plaat, hint);
        this.rand(c, d, '#ffcc33', [26, 18]);
        this.pijl(c, d, fase || 0);
      }
    }
  },

  // Iets wat voor een naam zit: de naam van een onderdeel, of zelf al een veelhoek.
  vorm(plaat, v) { return typeof v === 'string' ? this.deel(plaat, v).veelhoek : v; },

  // Alleen het stuk binnen de veelhoek van een ander plaatje overnemen.
  uitsnede(c, beeld, veelhoek) {
    c.save();
    this.pad(c, veelhoek);
    c.clip();
    c.drawImage(beeld, 0, 0);
    c.restore();
  },

  // Cirkel om een klein verschil, omlijning om een groot vlak.
  rand(c, d, kleur, streepjes) {
    c.save();
    if (d.vlak) this.pad(c, d.veelhoek);
    else {
      c.beginPath();
      c.ellipse(d.x + d.b / 2, d.y + d.h / 2, d.b / 2 * 1.2 + 8, d.h / 2 * 1.2 + 8, 0, 0, Math.PI * 2);
    }
    c.setLineDash(streepjes || []);
    c.lineJoin = 'round';
    c.lineWidth = 16; c.strokeStyle = 'rgba(0,0,0,.55)'; c.stroke();
    c.lineWidth = 9; c.strokeStyle = kleur; c.stroke();
    c.restore();
  },

  midden(d) { return d.punt || [d.x + d.b / 2, d.y + d.h / 2]; },

  // Grote, wippende pijl die naar het verschil wijst.
  pijl(c, d, fase) {
    const [x, y] = this.midden(d);
    const omlaag = y > 300;
    const punt = (omlaag ? -1 : 1) * (18 + Math.abs(Math.sin(fase / 260)) * 30);
    c.save();
    c.translate(x, y + punt);
    if (!omlaag) c.scale(1, -1);
    c.beginPath();
    [[0, 0], [-75, -90], [-30, -90], [-30, -210], [30, -210], [30, -90], [75, -90]]
      .forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 18; c.strokeStyle = '#1c130b'; c.stroke();
    c.fillStyle = '#ffd21f'; c.fill();
    c.restore();
  },

  afstand(x, y, veelhoek) {
    let binnen = false, kort = Infinity;
    for (let i = 0, j = veelhoek.length - 1; i < veelhoek.length; j = i++) {
      const [ax, ay] = veelhoek[j], [bx, by] = veelhoek[i];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) binnen = !binnen;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      kort = Math.min(kort, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    }
    return binnen ? 0 : kort;
  },

  // x, y in beeldpunten van de tekening; marge ook. Geeft {naam} of {mis} of {niets}.
  tik(plaat, ronde, x, y, marge) {
    let beste = null, oud = false;
    for (const naam of ronde.weg) {
      const d = this.deel(plaat, naam);
      const ver = this.afstand(x, y, d.veelhoek);
      if (ver > (d.vlak ? marge * .25 : marge)) continue;   // grote vlakken zijn zelf al ruim
      if (ronde.gevonden.includes(naam)) { oud = true; continue; }
      const [mx, my] = this.midden(d);
      const maat = ver * 10000 + Math.hypot(x - mx, y - my);
      if (!beste || maat < beste.maat) beste = { naam, maat };
    }
    if (beste) return { naam: beste.naam };
    // Kleine dingetjes die wel anders zijn maar niet meetellen, kosten geen kans.
    // Wat ook anders is maar niet hoeft: goed gerekend als extra vondst, één keer.
    const extra = (plaat.punten.stil || []).findIndex(([a, b, c, d]) =>
      x >= a - marge / 2 && x <= c + marge / 2 && y >= b - marge / 2 && y <= d + marge / 2);
    if (extra >= 0 && !(ronde.extra || []).includes(extra)) return { extra };
    return oud || extra >= 0 ? { niets: true } : { mis: true };
  }
};
