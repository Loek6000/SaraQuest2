// Bingo. Zij trekt zelf de ballen, in haar eigen tempo; het kost nooit kansen.
// Vanaf een bepaald niveau speelt de telefoon mee met een eigen kaart.
const Bingo = {
  EEN: ['', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien',
    'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'],
  TIEN: ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig'],
  timer: null,

  // Het getal in woorden, voor de stem.
  woord(n) {
    if (n < 20) return this.EEN[n];
    const e = n % 10, t = this.TIEN[Math.floor(n / 10)];
    return e ? this.EEN[e] + (this.EEN[e].endsWith('e') ? 'ën' : 'en') + t : t;
  },

  niveau() {
    const [maat, hoogste, telefoon, help, vol] = CONFIG.bingoNiveaus[staat.bingoNiveau];
    return { maat, hoogste, telefoon, help, vol };
  },

  schud(n) {
    const a = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },

  // Een kaart per rij; 0 is het vrije vak in het midden van een grote kaart.
  kaart(maat, hoogste) {
    const getallen = this.schud(hoogste).slice(0, maat * maat).sort((a, b) => a - b);
    const uit = Array.from({ length: maat * maat }, (_, i) => getallen[(i % maat) * maat + Math.floor(i / maat)]); // oplopend per kolom
    if (maat === 5) uit[12] = 0;
    return uit;
  },

  nieuw() {
    const n = this.niveau();
    return { kaart: this.kaart(n.maat, n.hoogste), ander: n.telefoon ? this.kaart(n.maat, n.hoogste) : null,
      ballen: this.schud(n.hoogste), getrokken: 0, af: [], klaar: false };
  },

  // De rijen die samen bingo geven (of de volle kaart).
  lijnen(maat, vol) {
    const n = [...Array(maat).keys()];
    if (vol) return [[...Array(maat * maat).keys()]];
    return [...n.map(r => n.map(k => r * maat + k)), ...n.map(k => n.map(r => r * maat + k)),
      n.map(i => i * maat + i), n.map(i => i * maat + maat - 1 - i)];
  },

  speel() {
    zoekUpdate();
    if (!staat.bingo || staat.bingo.klaar) { staat.bingo = this.nieuw(); bewaar(); }
    toon('bingoscherm');
    clearTimeout(this.timer);
    this.meld(staat.bingo.getrokken ? 'Verder maar!' : 'Trek een bal!');
    this.teken();
  },

  meld(tekst) { $('bingo-melding').textContent = tekst; },

  bal(getal, extra = '') {
    const b = document.createElement('b');
    b.className = 'bal kleur' + Math.min(Math.floor((getal - 1) / 15), 4) + extra;
    const s = document.createElement('span');
    s.textContent = getal;
    b.appendChild(s);
    return b;
  },

  teken(rolt) {
    const spel = staat.bingo, n = this.niveau(), maat = Math.sqrt(spel.kaart.length);
    const uit = spel.ballen.slice(0, spel.getrokken), nu = uit[uit.length - 1];
    $('bingo-bal').replaceChildren(nu ? this.bal(nu, rolt ? ' rolt' : '') : document.createElement('b'));
    $('bingo-vorige').replaceChildren(...uit.slice(-7, -1).reverse().map(g => this.bal(g)));
    const kaart = $('bingo-kaart');
    kaart.style.setProperty('--maat', maat);
    kaart.replaceChildren(...spel.kaart.map((g, i) => {
      const vak = document.createElement('button');
      const af = !g || spel.af.includes(g);
      vak.textContent = g || '★';
      vak.className = (af ? 'af' : '') + (n.help && !af && uit.includes(g) ? ' wijs' : '');
      vak.onpointerdown = e => this.tik(e, i);
      return vak;
    }));
    $('bingo-ander').textContent = spel.ander ? 'De telefoon mist nog ' + this.mist(spel.ander, v => !v || uit.includes(v), maat, n.vol) : '';
    $('bingo-volgende').textContent = spel.klaar ? '↻ Nieuwe kaart' : 'Volgende bal';
    $('bingo-score').textContent = 'Score ' + staat.score;
    $('bingo-niveau').textContent = 'Niveau ' + (staat.bingoNiveau + 1) + ' van ' + CONFIG.bingoNiveaus.length;
  },

  // Hoeveel vakjes er nog nodig zijn voor bingo.
  mist(kaart, heeft, maat, vol) {
    return Math.min(...this.lijnen(maat, vol).map(l => l.filter(i => !heeft(kaart[i])).length));
  },

  volgende() {
    const spel = staat.bingo;
    if (spel.klaar) return this.opnieuw();
    if (spel.getrokken >= spel.ballen.length) return this.meld('Alle ballen zijn eruit. Kijk je kaart na!');
    const getal = spel.ballen[spel.getrokken++];
    Spraak.zeg(this.woord(getal), true);
    toontje([440, 590]);
    this.meld(String(getal));
    const uit = spel.ballen.slice(0, spel.getrokken), n = this.niveau();
    if (spel.ander && !this.mist(spel.ander, v => !v || uit.includes(v), Math.sqrt(spel.ander.length), n.vol)) {
      // Heeft zij met deze bal ook nog bingo kunnen halen, dan mag ze eerst.
      const zij = this.mist(spel.kaart, v => !v || uit.includes(v), Math.sqrt(spel.kaart.length), n.vol);
      if (zij) this.verloren();
    }
    bewaar();
    this.teken(true);
  },

  tik(e, i) {
    e.preventDefault();
    const spel = staat.bingo, getal = spel.kaart[i];
    if (!e.isPrimary || spel.klaar || !getal || spel.af.includes(getal)) return;
    if (!spel.ballen.slice(0, spel.getrokken).includes(getal)) {
      this.meld('Die is er nog niet');
      toontje([220]);
      return;
    }
    spel.af.push(getal);
    toontje([660, 880]);
    const n = this.niveau();
    if (this.mist(spel.kaart, v => !v || spel.af.includes(v), Math.sqrt(spel.kaart.length), n.vol)) {
      this.meld('Goed zo!');
      bewaar();
      this.teken();
    } else this.gewonnen();
  },

  gewonnen() {
    const spel = staat.bingo, niveau = staat.bingoNiveau, punten = CONFIG.puntenBingo + niveau * 50;
    spel.klaar = true;
    staat.score += punten;
    staat.sterren += 1 + Math.floor(niveau / 7);
    staat.bingoReeks = 0;
    this.teken();
    if (staat.vanzelf && niveau < CONFIG.bingoNiveaus.length - 1) staat.bingoNiveau++;
    bewaar();
    this.meld('BINGO! +' + punten);
    Spraak.zeg('Bingo', true);
    toontje([523, 659, 784, 1047]);
    Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('bingo-kaart'));
    this.timer = setTimeout(() => {
      if (staat.bingo !== spel || $('bingoscherm').hidden) return;
      this.opnieuw();
      this.meld('Niveau ' + (staat.bingoNiveau + 1) + '. Trek een bal!');
    }, CONFIG.doorNaMs + 300);
  },

  // Drie keer achter elkaar verloren: een stapje terug.
  verloren() {
    staat.bingo.klaar = true;
    staat.bingoReeks++;
    if (staat.vanzelf && staat.bingoNiveau > 0 && staat.bingoReeks >= 3) { staat.bingoNiveau--; staat.bingoReeks = 0; }
    this.meld('De telefoon heeft bingo. Nog een keer?');
  },

  opnieuw() {
    Hartje.weg();
    staat.bingo = null;
    bewaar();
    this.speel();
  },

  stop() {
    Hartje.weg();
    clearTimeout(this.timer);
    start();
  }
};
$('bingo').onclick = () => Bingo.speel();
$('bingo-volgende').onclick = () => Bingo.volgende();
$('bingo-stoppen').onclick = () => Bingo.stop();
// Op de bal tikken: nog eens horen.
$('bingo-bal').onclick = () => {
  const spel = staat.bingo;
  if (spel && spel.getrokken) Spraak.zeg(Bingo.woord(spel.ballen[spel.getrokken - 1]), true);
};
