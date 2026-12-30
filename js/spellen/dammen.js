// Dammen tegen de telefoon, met de Nederlandse regels. Het kost nooit kansen.
//
// De regels: bord van 10 bij 10, ieder 20 schijven, wit begint. Een schijf loopt schuin vooruit
// en slaat vooruit en achteruit. Slaan moet, en wel zoveel mogelijk. Een dam schuift en slaat over
// de hele diagonaal. Geslagen schijven gaan pas na de hele slag van het bord en mogen niet twee keer
// geslagen worden. Alleen wie op de laatste rij eindigt, krijgt een dam. Wie niet meer kan, verliest.

// Bord: 100 vakken per rij van boven naar beneden. 1 schijf wit, 2 dam wit, -1 en -2 zwart.
// Wit (zij) speelt omhoog, zwart (de telefoon) omlaag.
const Damregels = {
  RICHTINGEN: [[-1, -1], [-1, 1], [1, -1], [1, 1]],

  begin() {
    return Array.from({ length: 100 }, (_, i) => {
      const r = Math.floor(i / 10);
      if (!((r + i % 10) % 2)) return 0;
      return r < 4 ? -1 : r > 5 ? 1 : 0;
    });
  },

  vak(r, k) { return r >= 0 && r < 10 && k >= 0 && k < 10 ? r * 10 + k : -1; },

  // Alle slagen van de schijf op 'van', elk zo ver als hij kan.
  slagen(bord, van, uit) {
    const stuk = bord[van], kant = Math.sign(stuk), dam = Math.abs(stuk) === 2;
    const weg = [], pad = [];
    bord[van] = 0;
    const verder = op => {
      let gevonden = false;
      const r = Math.floor(op / 10), k = op % 10;
      for (const [dr, dk] of this.RICHTINGEN) {
        let n = 1, doel = this.vak(r + dr, k + dk);
        if (dam) while (doel >= 0 && !bord[doel]) { n++; doel = this.vak(r + dr * n, k + dk * n); }
        if (doel < 0 || bord[doel] * kant >= 0 || weg.includes(doel)) continue;
        for (let m = n + 1; ; m++) {
          const land = this.vak(r + dr * m, k + dk * m);
          if (land < 0 || bord[land]) break;
          gevonden = true;
          weg.push(doel); pad.push(land);
          verder(land);
          weg.pop(); pad.pop();
          if (!dam) break;
        }
      }
      if (!gevonden && weg.length) uit.push({ van, pad: pad.slice(), slaat: weg.slice() });
    };
    verder(van);
    bord[van] = stuk;
  },

  // Alle toegestane zetten van een kant (1 wit, -1 zwart).
  zetten(bord, kant) {
    const slagen = [];
    for (let i = 0; i < 100; i++) if (bord[i] * kant > 0) this.slagen(bord, i, slagen);
    if (slagen.length) {
      const meest = Math.max(...slagen.map(z => z.slaat.length));   // meerslag gaat voor
      return slagen.filter(z => z.slaat.length === meest);
    }
    const uit = [];
    for (let i = 0; i < 100; i++) {
      if (bord[i] * kant <= 0) continue;
      const dam = Math.abs(bord[i]) === 2, r = Math.floor(i / 10), k = i % 10;
      for (const [dr, dk] of this.RICHTINGEN) {
        if (!dam && dr !== -kant) continue;
        for (let n = 1; ; n++) {
          const naar = this.vak(r + dr * n, k + dk * n);
          if (naar < 0 || bord[naar]) break;
          uit.push({ van: i, pad: [naar], slaat: [] });
          if (!dam) break;
        }
      }
    }
    return uit;
  },

  // Het bord na een zet.
  doe(bord, z) {
    const na = bord.slice(), naar = z.pad[z.pad.length - 1];
    let stuk = na[z.van];
    na[z.van] = 0;
    for (const s of z.slaat) na[s] = 0;
    if (Math.abs(stuk) === 1 && Math.floor(naar / 10) === (stuk > 0 ? 0 : 9)) stuk *= 2;
    na[naar] = stuk;
    return na;
  },

  // Remise volgens de spelregels. Werkt de tellers in 'spel' bij; spel.bord is al na de zet.
  remise(spel, voor, z) {
    // Na slaan of een zet met een schijf kan een eerdere stand niet meer terugkomen.
    if (z.slaat.length || Math.abs(voor[z.van]) === 1) { spel.stil = 0; spel.standen = []; } else spel.stil++;
    const stand = spel.bord.join('') + spel.beurt;
    spel.standen.push(stand);
    if (spel.standen.filter(s => s === stand).length >= 3) return 'Drie keer dezelfde stand';
    if (spel.stil >= 50) return '25 zetten alleen met dammen';

    // Eindspel tegen een enkele dam: 3 stukken krijgen 16 zetten, 2 of 1 krijgen er 5.
    let klasse = '';
    for (const kant of [1, -1]) {
      const eigen = spel.bord.filter(v => v * kant > 0), ander = spel.bord.filter(v => v * kant < 0);
      if (ander.length === 1 && Math.abs(ander[0]) === 2 && eigen.some(v => Math.abs(v) === 2) && eigen.length <= 3) {
        klasse = kant + (eigen.length === 3 ? ':drie' : ':weinig');
      }
    }
    if (klasse !== spel.klasse) { spel.klasse = klasse; spel.eind = 0; } else if (klasse) spel.eind++;
    if (klasse && spel.eind >= (klasse.endsWith('drie') ? 32 : 10)) return 'Te lang tegen één dam';
    return null;
  },

  // Hoe goed staat het voor 'kant'.
  waarde(bord, kant) {
    let som = 0;
    for (let i = 0; i < 100; i++) {
      const v = bord[i];
      if (!v) continue;
      const r = Math.floor(i / 10), k = i % 10;
      let w;
      if (Math.abs(v) === 2) w = 320;
      else {
        const op = v > 0 ? 9 - r : r;            // hoe ver naar de overkant
        w = 100 + op * op * .6 + (op === 0 ? 8 : 0) + (k > 1 && k < 8 ? 3 : 0);
      }
      som += v * kant > 0 ? w : -w;
    }
    return som;
  },

  // Zoekt vooruit; op de diepte nul wordt een slagenwisseling eerst uitgespeeld.
  zoek(bord, kant, diep, a, b, eind) {
    if (performance.now() > eind) throw 'tijd';
    const zetten = this.zetten(bord, kant);
    if (!zetten.length) return -100000 - diep;
    if (diep <= 0 && !zetten[0].slaat.length) return this.waarde(bord, kant);
    for (const z of zetten) {
      a = Math.max(a, -this.zoek(this.doe(bord, z), -kant, diep - 1, -b, -a, eind));
      if (a >= b) break;
    }
    return a;
  },

  // Kiest de zet van de telefoon: met kans 'toeval' zomaar wat, anders 'diepte' zetten vooruit.
  kies(bord, kant, toeval, diepte, tijd = 1500) {
    const zetten = this.zetten(bord, kant);
    const willekeurig = lijst => lijst[Math.floor(Math.random() * lijst.length)];
    if (zetten.length < 2 || Math.random() < toeval) return willekeurig(zetten);
    const eind = performance.now() + tijd;
    let keus = willekeurig(zetten);
    try {
      for (let diep = 1; diep <= diepte; diep++) {
        let beste = -Infinity, goede = [];
        for (const z of zetten) {
          const w = -this.zoek(this.doe(bord, z), -kant, diep - 1, -Infinity, -beste + 1, eind);
          if (w > beste) { beste = w; goede = [z]; } else if (w === beste) goede.push(z);
        }
        keus = willekeurig(goede);
      }
    } catch (e) { if (e !== 'tijd') throw e; }
    return keus;
  }
};

const Dammen = {
  bezig: false,
  keus: null,        // de gekozen schijf: { van, zetten, stappen }
  timer: null,
  zeker: null,       // Opnieuw vraagt bij een lopende partij eerst of het echt moet

  nieuw() {
    return { bord: Damregels.begin(), beurt: 1, klaar: false, stil: 0, eind: 0, klasse: '', standen: [], laatste: null, terug: [] };
  },

  speel() {
    zoekUpdate();
    if (!staat.dam || staat.dam.klaar) { staat.dam = this.nieuw(); bewaar(); }
    toon('damscherm');
    clearTimeout(this.timer);
    this.bezig = false;
    this.keus = null;
    this.vraagAf();
    this.teken();
    if (staat.dam.beurt === 1) this.jouwBeurt();
    else this.denk();
  },

  meld(tekst) { $('dam-melding').textContent = tekst; },

  jouwBeurt() {
    this.bezig = false;
    this.zetten = Damregels.zetten(staat.dam.bord, 1);
    this.meld(this.zetten[0].slaat.length ? 'Jij mag. Slaan!' : 'Jij mag!');
    this.teken();
  },

  // Het bord op het scherm. Tijdens een meerslag staat de schijf alvast op de tussenplek.
  teken() {
    const spel = staat.dam, vakken = this.vakken();
    let bord = spel.bord;
    const keus = this.keus, mag = !this.bezig && !spel.klaar && spel.beurt === 1;
    if (keus && keus.stappen.length) {
      bord = bord.slice();
      bord[keus.stappen[keus.stappen.length - 1]] = bord[keus.van];
      bord[keus.van] = 0;
    }
    // Bij de eerste niveaus stralen de schijven die kunnen zetten; bij slaan moet altijd.
    const straal = mag && !keus && this.zetten && (staat.damNiveau < 8 || this.zetten[0].slaat.length)
      ? new Set(this.zetten.map(z => z.van)) : new Set();
    const nu = keus ? (keus.stappen.length ? keus.stappen[keus.stappen.length - 1] : keus.van) : -1;
    const doelen = new Set(), geslagen = new Set();
    if (keus) {
      const n = keus.stappen.length;
      for (const z of keus.zetten) { doelen.add(z.pad[n]); doelen.add(z.pad[z.pad.length - 1]); }
      for (const z of keus.zetten) z.slaat.slice(0, n).forEach(s => geslagen.add(s));
    }
    const laatste = spel.laatste;
    vakken.forEach((vak, i) => {
      if (!vak.classList.contains('donker')) return;
      const v = bord[i];
      vak.classList.toggle('van', !!laatste && (i === laatste.van || i === laatste.naar));
      vak.classList.toggle('doel', doelen.has(i) && !v);
      vak.replaceChildren();
      if (!v) return;
      const stuk = document.createElement('b');
      stuk.className = (v > 0 ? 'wit' : 'zwart') + (Math.abs(v) === 2 ? ' dam' : '') +
        (straal.has(i) ? ' straalt' : '') + (i === nu ? ' gekozen' : '') + (geslagen.has(i) ? ' geslagen' : '');
      vak.appendChild(stuk);
    });
    $('dam-niveau').textContent = 'Niveau ' + (staat.damNiveau + 1) + ' van ' + CONFIG.damNiveaus.length;
    $('dam-score').textContent = 'Score ' + staat.score;
    $('dam-terug').disabled = !spel.terug.length || spel.klaar;
  },

  vakken() {
    const bord = $('dam-bord');
    if (!bord.children.length) {
      for (let i = 0; i < 100; i++) {
        const donker = (Math.floor(i / 10) + i % 10) % 2 === 1;
        const vak = document.createElement('div');
        vak.className = donker ? 'donker' : 'licht';
        if (donker) vak.onpointerdown = e => this.tik(e, i);
        bord.appendChild(vak);
      }
    }
    return [...bord.children];
  },

  tik(e, i) {
    e.preventDefault();
    const spel = staat.dam;
    if (!e.isPrimary || this.bezig || spel.klaar || spel.beurt !== 1) return;
    this.vraagAf();
    const keus = this.keus;

    // Een doelvak van de gekozen schijf: de volgende sprong, of meteen de eindplek.
    if (keus && !spel.bord[i]) {
      const n = keus.stappen.length;
      let over = keus.zetten.filter(z => z.pad[n] === i);
      if (!over.length || over.every(z => z.pad.length === n + 1)) {
        const eind = keus.zetten.filter(z => z.pad[z.pad.length - 1] === i);
        // Meteen doen mag alleen als er maar één manier van slaan naar dat vak is.
        if (new Set(eind.map(z => z.slaat.slice().sort().join())).size === 1) return this.zet(eind[0], n);
      }
      if (over.length) {
        keus.stappen.push(i);
        keus.zetten = over;
        toontje([520]);
        this.teken();
        return;
      }
    }

    // Een andere schijf kiezen kan zolang er nog niet gesprongen is.
    if (keus && keus.stappen.length) return this.meld('Sla verder!');
    const zetten = this.zetten.filter(z => z.van === i);
    this.keus = zetten.length ? { van: i, zetten, stappen: [] } : null;
    if (zetten.length) this.meld(zetten[0].slaat.length ? 'Sla maar!' : 'Waarheen?');
    else if (spel.bord[i] > 0) this.meld(this.zetten[0].slaat.length ? 'Slaan moet eerst' : 'Die kan niet');
    this.teken();
  },

  // Voert een zet uit en laat de schijf er sprong voor sprong naartoe glijden.
  zet(z, vanafStap = 0) {
    const spel = staat.dam, wie = spel.beurt, voor = spel.bord, naar = z.pad[z.pad.length - 1];
    if (wie === 1) {
      spel.terug.push(JSON.stringify({ bord: voor, stil: spel.stil, eind: spel.eind, klasse: spel.klasse, standen: spel.standen, laatste: spel.laatste }));
      spel.terug = spel.terug.slice(-5);
    }
    spel.bord = Damregels.doe(voor, z);
    spel.beurt = -wie;
    spel.laatste = { van: z.van, naar };
    const remise = Damregels.remise(spel, voor, z);
    const vast = !Damregels.zetten(spel.bord, -wie).length;
    spel.klaar = vast || !!remise;
    this.keus = null;
    this.bezig = true;
    if (spel.klaar) this.uitslag(vast ? wie : 0, remise);
    bewaar();
    this.teken();

    const vakken = this.vakken(), maat = vakken[0].offsetWidth;
    const plek = i => [(i % 10) * maat, Math.floor(i / 10) * maat];
    const route = [z.van, ...z.pad].slice(vanafStap), [ex, ey] = plek(naar);
    const stuk = vakken[naar].firstChild;
    const duur = 340 * (route.length - 1);
    stuk.animate(route.map(i => ({ transform: `translate(${plek(i)[0] - ex}px, ${plek(i)[1] - ey}px)` })),
      { duration: duur, easing: 'ease-in-out' });
    // De geslagen schijven verdwijnen pas na de hele slag.
    for (const s of z.slaat) {
      const oud = document.createElement('b');
      oud.className = (voor[s] > 0 ? 'wit' : 'zwart') + (Math.abs(voor[s]) === 2 ? ' dam' : '') + ' verdwijnt';
      oud.style.animationDelay = duur + 'ms';
      vakken[s].appendChild(oud);
    }
    toontje(z.slaat.length ? [wie === 1 ? 660 : 300, wie === 1 ? 880 : 240] : [wie === 1 ? 520 : 330]);

    this.timer = setTimeout(() => {
      if (staat.dam !== spel || $('damscherm').hidden) return;
      if (spel.klaar) return this.feest();
      if (spel.beurt === 1) this.jouwBeurt();
      else this.denk();
    }, duur + 300);
  },

  // Punten en het niveau; meteen bij de laatste zet, zodat het ook telt als ze snel op Stoppen drukt.
  uitslag(winnaar, remise) {
    const spel = staat.dam, niveau = staat.damNiveau, hoogste = CONFIG.damNiveaus.length - 1;
    if (winnaar === 1) {
      const punten = CONFIG.puntenDammen + niveau * 100;
      staat.score += punten;
      staat.sterren += 3;
      staat.damReeks = 0;
      if (staat.vanzelf && niveau < hoogste) staat.damNiveau++;
      spel.uitslag = 'Gewonnen! +' + punten;
    } else if (winnaar === -1) {
      // Drie keer achter elkaar verloren: een stapje terug.
      staat.damReeks++;
      if (staat.vanzelf && niveau > 0 && staat.damReeks >= 3) { staat.damNiveau--; staat.damReeks = 0; }
      spel.uitslag = 'De telefoon wint. Nog een keer?';
    } else {
      spel.uitslag = 'Gelijkspel! ' + remise;
    }
    spel.won = winnaar === 1;
  },

  // Na winst begint vanzelf de volgende partij, een niveau hoger.
  feest() {
    const spel = staat.dam;
    this.meld(spel.uitslag);
    this.teken();
    if (!spel.won) return;
    toontje([523, 659, 784, 1047]);
    Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('dam-bord'));
    this.timer = setTimeout(() => {
      if (staat.dam !== spel || $('damscherm').hidden) return;
      this.speel();
      this.meld('Niveau ' + (staat.damNiveau + 1) + '. Jij mag!');
    }, CONFIG.doorNaMs + 300);
  },

  // De telefoon is aan de beurt.
  denk() {
    const spel = staat.dam;
    this.bezig = true;
    this.meld('Even denken...');
    this.teken();
    this.timer = setTimeout(() => {
      if (staat.dam !== spel || $('damscherm').hidden) return;
      const [toeval, diepte] = CONFIG.damNiveaus[staat.damNiveau];
      this.zet(Damregels.kies(spel.bord, -1, toeval, diepte));
    }, 500);
  },

  // Haalt haar laatste zet (en het antwoord daarop) terug.
  terug() {
    const spel = staat.dam;
    if (spel.klaar || !spel.terug.length) return;
    clearTimeout(this.timer);
    this.vraagAf();
    Object.assign(spel, JSON.parse(spel.terug.pop()), { beurt: 1 });
    this.keus = null;
    bewaar();
    this.jouwBeurt();
  },

  vraagAf() {
    clearTimeout(this.zeker);
    this.zeker = null;
    $('dam-opnieuw').textContent = '↻ Opnieuw';
  },

  opnieuw() {
    const spel = staat.dam;
    if (!spel.klaar && spel.terug.length && !this.zeker) {
      $('dam-opnieuw').textContent = 'Zeker?';
      this.zeker = setTimeout(() => this.vraagAf(), 4000);
      return;
    }
    this.vraagAf();
    Hartje.weg();
    clearTimeout(this.timer);
    staat.dam = null;
    bewaar();
    this.speel();
  },

  stop() {
    Hartje.weg();
    clearTimeout(this.timer);
    this.vraagAf();
    start();
  }
};
$('dammen').onclick = () => Dammen.speel();
$('dam-terug').onclick = () => Dammen.terug();
$('dam-opnieuw').onclick = () => Dammen.opnieuw();
$('dam-stoppen').onclick = () => Dammen.stop();
