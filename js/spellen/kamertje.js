// Kamertje verhuren. Om de beurt een streepje; wie het vierde streepje van een kamer zet, verhuurt hem
// en mag nog een keer. De streepjes staan in één rij: eerst alle liggende, dan alle staande.
const Kamertje = {
  timer: null,
  bezig: false,

  speel() {
    zoekUpdate();
    if (!staat.kamer || staat.kamer.klaar) staat.kamer = this.nieuw();
    bewaar();
    toon('kamerscherm');
    clearTimeout(this.timer);
    this.teken();
    if (staat.kamer.beurt === 1) {
      this.bezig = false;
      this.meld('Jij mag!');
    } else this.denk();
  },

  nieuw() {
    const maat = CONFIG.kamerNiveaus[staat.kamerNiveau][0];
    return { maat, lijnen: Array(2 * maat * (maat + 1)).fill(0), kamers: Array(maat * maat).fill(0),
      beurt: staat.kamerBegin, begin: staat.kamerBegin, klaar: false };
  },

  meld(tekst) { $('kamer-melding').textContent = tekst; },

  // De vier streepjes rond kamer k: boven, onder, links, rechts.
  rond(maat, k) {
    const rij = Math.floor(k / maat), kol = k % maat, links = maat * (maat + 1) + rij * (maat + 1) + kol;
    return [rij * maat + kol, (rij + 1) * maat + kol, links, links + 1];
  },
  zijden(spel, k) { return this.rond(spel.maat, k).filter(i => spel.lijnen[i]).length; },
  aan(spel, i) { return spel.kamers.map((_, k) => k).filter(k => this.rond(spel.maat, k).includes(i)); },

  // Zet een streepje en geeft het aantal kamers dat daarmee vol is.
  leg(spel, i, wie) {
    spel.lijnen[i] = wie;
    const vol = this.aan(spel, i).filter(k => this.zijden(spel, k) === 4);
    for (const k of vol) spel.kamers[k] = wie;
    return vol.length;
  },

  // Hoeveel kamers de ander achter elkaar kan pakken na dit streepje.
  weggeven(spel, i) {
    const proef = { maat: spel.maat, lijnen: spel.lijnen.slice(), kamers: spel.kamers.slice() };
    this.leg(proef, i, 2);
    let aantal = 0;
    for (;;) {
      const k = proef.kamers.findIndex((v, k) => !v && this.zijden(proef, k) === 3);
      if (k < 0) return aantal;
      aantal += this.leg(proef, this.rond(proef.maat, k).find(j => !proef.lijnen[j]), 1);
    }
  },

  // Hoe sterk hangt van het niveau af; zie CONFIG.kamerNiveaus.
  kies(spel) {
    const [, pakKans, veiligKans, slimKans] = CONFIG.kamerNiveaus[staat.kamerNiveau];
    const vrij = spel.lijnen.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    const toeval = lijst => lijst[Math.floor(Math.random() * lijst.length)];
    const pakken = vrij.filter(i => this.aan(spel, i).some(k => this.zijden(spel, k) === 3));
    if (pakken.length && Math.random() < pakKans) return toeval(pakken);
    // Veilig: geen kamer met drie streepjes achterlaten.
    const veilig = vrij.filter(i => this.aan(spel, i).every(k => this.zijden(spel, k) < 2));
    if (veilig.length) return Math.random() < veiligKans ? toeval(veilig) : toeval(vrij);
    if (Math.random() >= slimKans) return toeval(vrij);
    const kost = vrij.map(i => this.weggeven(spel, i)), minste = Math.min(...kost);
    return toeval(vrij.filter((_, n) => kost[n] === minste));
  },

  // Waar een streepje ligt, in vakjes vanaf de linker bovenhoek: het midden, en of het ligt of staat.
  plek(maat, i) {
    const liggend = maat * (maat + 1);
    if (i < liggend) return { x: i % maat + .5, y: Math.floor(i / maat), ligt: true };
    return { x: (i - liggend) % (maat + 1), y: Math.floor((i - liggend) / (maat + 1)) + .5, ligt: false };
  },

  tel(wie) { return staat.kamer.kamers.filter(v => v === wie).length; },

  teken(nieuw) {
    const spel = staat.kamer, maat = spel.maat, pct = v => v / maat * 100 + '%';
    const maak = (klas, stijl, tekst = '') => {
      const e = document.createElement('i');
      e.className = klas;
      e.textContent = tekst;
      Object.assign(e.style, stijl);
      return e;
    };
    const veld = $('kamer-veld');
    veld.style.setProperty('--maat', maat);
    veld.replaceChildren(
      ...spel.kamers.map((v, k) => v ? maak('kamer van' + v, { left: pct(k % maat), top: pct(Math.floor(k / maat)) },
        v === 1 ? staat.naam[0] : '📱') : null).filter(Boolean),
      ...spel.lijnen.map((v, i) => {
        const p = this.plek(maat, i);
        return maak(`lijn ${p.ligt ? 'ligt' : 'staat'} van${v}${i === nieuw ? ' nieuw' : ''}`, { left: pct(p.x), top: pct(p.y) });
      }),
      ...Array.from({ length: (maat + 1) ** 2 }, (_, s) =>
        maak('stip', { left: pct(s % (maat + 1)), top: pct(Math.floor(s / (maat + 1))) })));
    $('kamer-stand').textContent = `${staat.naam} ${this.tel(1)} · Telefoon ${this.tel(2)}`;
    $('kamer-score').textContent = 'Score ' + staat.score;
    $('kamer-niveau').textContent = 'Niveau ' + (staat.kamerNiveau + 1) + ' van ' + CONFIG.kamerNiveaus.length;
  },

  // Ergens op het bord tikken kiest het dichtstbijzijnde vrije streepje; precies mikken hoeft niet.
  tik(e) {
    e.preventDefault();
    const spel = staat.kamer;
    if (!e.isPrimary || this.bezig || !spel || spel.klaar || spel.beurt !== 1) return;
    const vak = $('kamer-veld').getBoundingClientRect();
    const x = (e.clientX - vak.left) / vak.width * spel.maat, y = (e.clientY - vak.top) / vak.height * spel.maat;
    let beste = -1, afstand = .6;
    spel.lijnen.forEach((v, i) => {
      const p = this.plek(spel.maat, i), a = Math.hypot(p.x - x, p.y - y);
      if (!v && a < afstand) { beste = i; afstand = a; }
    });
    if (beste < 0) return;
    this.bezig = true;
    this.zet(beste, 1);
  },

  // Zet een streepje en regelt wie daarna aan de beurt is.
  zet(i, wie) {
    const spel = staat.kamer, vol = this.leg(spel, i, wie);
    if (!vol) spel.beurt = 3 - wie;
    spel.klaar = spel.kamers.every(Boolean);
    toontje(vol ? (wie === 1 ? [660, 880] : [300, 240]) : [wie === 1 ? 520 : 330]);
    if (spel.klaar) this.uitslag();
    this.teken(i);
    bewaar();
    if (spel.klaar) return;
    if (spel.beurt === 2) return this.denk(vol);
    this.bezig = false;
    this.meld(vol ? 'Kamer verhuurd! Nog een keer.' : 'Jij mag!');
  },

  denk(nogEens) {
    const spel = staat.kamer;
    this.bezig = true;
    this.meld(nogEens ? 'De telefoon mag nog een keer' : 'Even denken...');
    this.timer = setTimeout(() => {
      if (staat.kamer !== spel || $('kamerscherm').hidden) return;
      this.zet(this.kies(spel), 2);
    }, 800);
  },

  uitslag() {
    const spel = staat.kamer, niveau = staat.kamerNiveau, punten = CONFIG.puntenKamer + niveau * 50;
    const zij = this.tel(1), ik = this.tel(2);
    this.bezig = true;
    staat.kamerBegin = 3 - spel.begin;          // de volgende keer begint de ander
    if (zij > ik) {
      staat.score += punten;
      staat.sterren++;
      staat.kamerReeks = 0;
      if (staat.vanzelf && niveau < CONFIG.kamerNiveaus.length - 1) staat.kamerNiveau++;
      this.meld('Gewonnen! +' + punten);
      toontje([523, 659, 784, 1047]);
      Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('kamer-veld'));
    } else if (ik > zij) {
      // Drie keer achter elkaar verloren: een stapje terug.
      staat.kamerReeks++;
      if (staat.vanzelf && niveau > 0 && staat.kamerReeks >= 3) { staat.kamerNiveau--; staat.kamerReeks = 0; }
      this.meld('De telefoon wint');
    } else this.meld('Gelijkspel!');
    // Vanzelf door naar de volgende partij.
    this.timer = setTimeout(() => {
      if (staat.kamer !== spel || $('kamerscherm').hidden) return;
      this.opnieuw();
    }, CONFIG.doorNaMs + 1000);
  },

  opnieuw() {
    Hartje.weg();
    clearTimeout(this.timer);
    staat.kamer = null;
    this.speel();
  },

  stop() {
    Hartje.weg();
    clearTimeout(this.timer);
    start();
  }
};
$('kamer-bord').onpointerdown = e => Kamertje.tik(e);        // ook de rand telt, voor de buitenste streepjes
$('kamer-opnieuw').onclick = () => Kamertje.opnieuw();
$('kamer-stoppen').onclick = () => Kamertje.stop();
