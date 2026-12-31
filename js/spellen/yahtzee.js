// Yahtzee: vijf dobbelstenen, drie worpen per beurt, dertien regels om in te vullen.
// Een regel waar ze niets voor heeft, kan ze wegstrepen; met "Terug" is een keuze nog te herstellen.
const Yahtzee = {
  BOVEN: ['Enen', 'Tweeën', 'Drieën', 'Vieren', 'Vijven', 'Zessen'],
  // naam, korte uitleg, punten uit de worp (t = hoe vaak elk oog voorkomt, som = alle ogen samen)
  ONDER: [
    ['3 gelijke', 'alles tellen', (t, som) => Math.max(...t) >= 3 ? som : 0],
    ['4 gelijke', 'alles tellen', (t, som) => Math.max(...t) >= 4 ? som : 0],
    ['Full House', '3 + 2 · 25', t => t.includes(3) && t.includes(2) ? 25 : 0],
    ['Kleine straat', '4 op rij · 30', t => Yahtzee.rij(t) >= 4 ? 30 : 0],
    ['Grote straat', '5 op rij · 40', t => Yahtzee.rij(t) >= 5 ? 40 : 0],
    ['YAHTZEE', '5 gelijke · 50', t => t.includes(5) ? 50 : 0],
    ['Kans', 'alles tellen', (t, som) => som]
  ],
  YAHTZEE: 11,
  OGEN: [[], [5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]],
  timer: null,
  rolt: false,
  terugNaar: null,         // de stand van vóór de laatste keuze

  nieuw() {
    return { stenen: [1, 2, 3, 4, 5], vast: [false, false, false, false, false], worp: 0, vakken: Array(13).fill(null), extra: 0, klaar: false };
  },

  speel() {
    zoekUpdate();
    if (!staat.yahtzee || staat.yahtzee.klaar) staat.yahtzee = this.nieuw();
    this.stilzetten();
    this.terugNaar = null;
    bewaar();
    toon('yahtzeescherm');
    this.teken();
  },

  stilzetten() {
    clearInterval(this.timer);
    this.rolt = false;
  },

  // Langste reeks opeenvolgende ogen.
  rij(t) {
    let lang = 0, beste = 0;
    for (const n of t) { lang = n ? lang + 1 : 0; beste = Math.max(beste, lang); }
    return beste;
  },

  // Wat levert deze worp op regel i op?
  punten(spel, i) {
    const t = [1, 2, 3, 4, 5, 6].map(oog => spel.stenen.filter(s => s === oog).length);
    if (i < 6) return t[i] * (i + 1);
    // Een tweede Yahtzee telt ook als Full House en als straat.
    if (t.includes(5) && spel.vakken[this.YAHTZEE] !== null && i >= 8 && i <= 10) return [25, 30, 40][i - 8];
    return this.ONDER[i - 6][2](t, spel.stenen.reduce((a, b) => a + b, 0));
  },

  bovenSom(spel) { return spel.vakken.slice(0, 6).reduce((a, b) => a + (b || 0), 0); },
  bonus(spel) { return this.bovenSom(spel) >= 63 ? 35 : 0; },
  totaal(spel) { return spel.vakken.reduce((a, b) => a + (b || 0), 0) + this.bonus(spel) + spel.extra; },

  // Een klein duwtje: elke steen die rolt valt soms op het oog dat ze vasthoudt (houdt ze niets vast, dan op een
  // gezamenlijk oog). Zo komt Yahtzee ongeveer twee keer zo vaak voor als met eerlijke stenen.
  DUWTJE: .07,
  worpVan(spel) {
    const los = () => 1 + Math.floor(Math.random() * 6);
    const vast = spel.stenen.filter((s, i) => spel.vast[i]);
    const aantal = oog => vast.filter(s => s === oog).length;
    const doel = vast.length ? vast.reduce((a, b) => aantal(b) > aantal(a) ? b : a) : los();
    return spel.stenen.map((s, i) => spel.vast[i] ? s : Math.random() < this.DUWTJE ? doel : los());
  },

  gooi() {
    const spel = staat.yahtzee;
    if (this.rolt || spel.klaar || spel.worp >= 3 || spel.vast.every(Boolean)) return;
    this.terugNaar = null;
    const uitslag = this.worpVan(spel);
    spel.worp++;
    spel.stenen = uitslag;
    bewaar();                                    // de uitslag staat vast, ook als ze nu stopt
    this.rolt = true;
    let stap = 0;
    this.timer = setInterval(() => {
      if (++stap < 7) {
        toontje([240 + Math.random() * 200]);
        this.tekenStenen(uitslag.map((s, i) => spel.vast[i] ? s : 1 + Math.floor(Math.random() * 6)));
        return;
      }
      this.stilzetten();
      this.teken();
      if (this.punten(spel, this.YAHTZEE)) { toontje([523, 659, 784, 1047]); uitbarsting(innerWidth / 2, innerHeight / 4); }
    }, 80);
    this.teken();
  },

  houd(i) {
    const spel = staat.yahtzee;
    if (this.rolt || spel.klaar || !spel.worp || spel.worp >= 3) return;
    spel.vast[i] = !spel.vast[i];
    toontje([spel.vast[i] ? 660 : 440]);
    bewaar();
    this.teken();
  },

  kies(i) {
    const spel = staat.yahtzee;
    if (this.rolt || spel.klaar || !spel.worp || spel.vakken[i] !== null) return;
    this.terugNaar = JSON.stringify(spel);
    const punten = this.punten(spel, i);
    if (spel.stenen.every(s => s === spel.stenen[0]) && spel.vakken[this.YAHTZEE] === 50) spel.extra += 100;
    spel.vakken[i] = punten;
    spel.worp = 0;
    spel.vast = [false, false, false, false, false];
    toontje(punten ? [660, 880] : [220]);
    if (spel.vakken.every(v => v !== null)) return this.klaar();
    bewaar();
    this.teken();
  },

  terug() {
    if (!this.terugNaar || this.rolt) return;
    staat.yahtzee = JSON.parse(this.terugNaar);
    this.terugNaar = null;
    bewaar();
    this.teken();
  },

  // Halverwege opnieuw beginnen: de punten van dit briefje blijven, net als bij een vol briefje.
  rondAf() {
    const spel = staat.yahtzee;
    if (!spel || spel.klaar || this.totaal(spel) <= 0) return;
    const totaal = this.totaal(spel);
    spel.klaar = true;
    staat.yahtzeeBeste = Math.max(staat.yahtzeeBeste, totaal);
    const lijst = (staat.ranglijsten.yahtzee || []).concat({ score: totaal, datum: vandaag() }).sort((a, b) => b.score - a.score);
    staat.ranglijsten.yahtzee = lijst.slice(0, CONFIG.ranglijstLengte);
    this.gedeeld = Scorebord.zetKlaar(totaal);
  },

  klaar() {
    const spel = staat.yahtzee, totaal = this.totaal(spel);
    spel.klaar = true;
    this.terugNaar = null;
    const record = totaal > staat.yahtzeeBeste;
    staat.yahtzeeBeste = Math.max(staat.yahtzeeBeste, totaal);
    staat.score = totaal;
    inRanglijst();                               // elk vol scorebriefje telt apart
    this.gedeeld = Scorebord.zetKlaar(totaal);
    staat.sterren++;
    bewaar();
    this.teken();
    $('yz-knop-tekst').textContent = 'Nog een keer';
    $('yz-worp').textContent = (record ? 'Nieuw record: ' : 'Klaar: ') + totaal + ' punten';
    toontje([523, 659, 784, 1047]);
    Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('yz-kaart'));
  },

  steen(oog, i) {
    const vakjes = Array.from({ length: 9 }, (_, v) => this.OGEN[oog].includes(v + 1) ? '<i></i>' : '<s></s>').join('');
    return `<b class="kleur${i}">${vakjes}</b>`;
  },

  tekenStenen(stenen) {
    const spel = staat.yahtzee;
    $('yz-stenen').querySelectorAll('button').forEach((knop, i) => {
      knop.innerHTML = this.steen(stenen[i], i) + `<span>${spel.vast[i] ? '🔒 Vast' : 'Houden'}</span>`;
    });
  },

  // Eén regel op het scorebriefje.
  regel(i, naam, uitleg, kanBeste) {
    const spel = staat.yahtzee, waarde = spel.vakken[i];
    const rij = document.createElement('button');
    rij.className = 'yz-regel';
    let rechts = '<em></em>';
    if (waarde !== null) {
      rij.classList.add(waarde ? 'vol' : 'streep');
      rechts = `<em>${waarde || '✕'}</em>`;
    } else if (spel.worp && !this.rolt) {
      const p = this.punten(spel, i);
      rij.classList.add(p ? 'kan' : 'nul');
      if (p && i === kanBeste) rij.classList.add('beste');
      rechts = `<em>${p ? '+' + p : '✕'}</em>`;
    }
    rij.innerHTML = `<span>${i < 6 ? this.steen(i + 1, i % 5) : ''}<strong>${naam}</strong>${uitleg ? `<small>${uitleg}</small>` : ''}</span>${rechts}`;
    rij.onclick = () => this.kies(i);
    return rij;
  },

  teken() {
    const spel = staat.yahtzee;
    const gegooid = spel.worp > 0 && !this.rolt;
    $('yz-stenen').classList.toggle('wacht', !spel.worp && !spel.klaar);
    $('yz-stenen').classList.toggle('rolt', this.rolt);
    this.tekenStenen(spel.stenen);
    $('yz-stenen').querySelectorAll('button').forEach((knop, i) => knop.classList.toggle('vast', spel.vast[i]));

    const over = 3 - spel.worp;
    const beurt = Math.min(spel.vakken.filter(v => v !== null).length + 1, 13);
    $('yz-knop-tekst').textContent = 'Dobbelen';
    $('yz-worp').textContent = (over === 3 ? 'Gooi maar!' : over ? 'Nog ' + over + ' keer' : 'Kies nu een regel') + ' · beurt ' + beurt + ' van 13';
    $('yz-gooi').disabled = !spel.klaar && (this.rolt || !over || spel.vast.every(Boolean));

    // De regel met de meeste punten licht op.
    let beste = -1, meeste = 0;
    if (gegooid) spel.vakken.forEach((v, i) => {
      const p = v === null ? this.punten(spel, i) : 0;
      if (p > meeste) { meeste = p; beste = i; }
    });
    const kop = tekst => Object.assign(document.createElement('h2'), { textContent: tekst });
    const boven = this.BOVEN.map((naam, i) => this.regel(i, naam, '', beste));
    const bonus = document.createElement('p');
    bonus.id = 'yz-bonus';
    bonus.innerHTML = this.bonus(spel) ? '<strong>🎁 Bonus +35</strong>' :
      `<strong>🎁 Bonus 35</strong><small>${this.bovenSom(spel)} van 63</small>`;
    $('yz-boven').replaceChildren(kop('Boven'), ...boven, bonus);
    $('yz-onder').replaceChildren(kop('Onder'), ...this.ONDER.map(([naam, uitleg], i) => this.regel(i + 6, naam, uitleg, beste)));
    $('yz-totaal').textContent = 'Totaal ' + this.totaal(spel);
    $('yz-terug').disabled = !this.terugNaar;
  },

  stop() {
    Hartje.weg();
    this.stilzetten();
    start();
  }
};

$('yz-stenen').replaceChildren(...[0, 1, 2, 3, 4].map(i => {
  const knop = document.createElement('button');
  knop.setAttribute('aria-label', 'dobbelsteen ' + (i + 1));
  knop.onclick = () => Yahtzee.houd(i);
  return knop;
}));
$('yahtzee').onclick = () => Yahtzee.speel();
$('yz-gooi').onclick = () => {
  if (staat.yahtzee.klaar) { Hartje.weg(); Yahtzee.speel(); } else Yahtzee.gooi();
};
$('yz-terug').onclick = () => Yahtzee.terug();
$('yz-stoppen').onclick = () => Yahtzee.stop();
