// Boter, kaas en eieren. Zij heeft het kruisje, de telefoon het rondje; om en om mag een van beide beginnen.
// De eerste niveaus op 3 bij 3 (drie op een rij), daarna 4 bij 4, 5 bij 5 en 6 bij 6 (vier op een rij).
const Boter = {
  timer: null,
  bezig: false,

  speel() {
    zoekUpdate();
    if (!staat.boter || staat.boter.klaar) staat.boter = this.nieuw();
    bewaar();
    toon('boterscherm');
    clearTimeout(this.timer);
    this.teken();
    if (staat.boter.beurt === 1) {
      this.bezig = false;
      this.meld('Jij mag!');
    } else this.denk();
  },

  maat() { return CONFIG.boterNiveaus[staat.boterNiveau][0]; },

  nieuw() {
    const maat = this.maat();
    return { bord: Array(maat * maat).fill(0), beurt: staat.boterBegin, begin: staat.boterBegin, klaar: false };
  },

  meld(tekst) { $('boter-melding').textContent = tekst; },

  // Alle rijtjes die winnen, per bordmaat.
  lijnen(maat) {
    this.bewaard = this.bewaard || {};
    if (!this.bewaard[maat]) {
      const rij = maat === 3 ? 3 : 4, uit = [];
      for (let r = 0; r < maat; r++) {
        for (let k = 0; k < maat; k++) {
          for (const [dr, dk] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
            const vakken = Array.from({ length: rij }, (_, i) => [r + dr * i, k + dk * i]);
            if (vakken.every(([y, x]) => y >= 0 && y < maat && x >= 0 && x < maat)) uit.push(vakken.map(([y, x]) => y * maat + x));
          }
        }
      }
      this.bewaard[maat] = uit;
    }
    return this.bewaard[maat];
  },

  winst(bord, wie) { return this.lijnen(Math.sqrt(bord.length)).find(l => l.every(i => bord[i] === wie)) || null; },
  vrij(bord) { return bord.map((v, i) => v ? -1 : i).filter(i => i >= 0); },

  // Hoe goed staat het voor de telefoon: tel de rijtjes die nog open zijn.
  waarde(bord) {
    let som = 0;
    for (const l of this.lijnen(Math.sqrt(bord.length))) {
      let zij = 0, ik = 0;
      for (const i of l) if (bord[i] === 1) zij++; else if (bord[i] === 2) ik++;
      if (!zij) som += [0, 1, 6, 40, 0][ik];
      if (!ik) som -= [0, 1, 6, 50, 0][zij];
    }
    return som;
  },

  // Op de grote borden alleen vakken naast een teken, en die bij het midden eerst: dat scheelt veel rekenen.
  zinnig(bord) {
    const vrij = this.vrij(bord), maat = Math.sqrt(bord.length), mid = (maat - 1) / 2;
    if (maat < 5) return vrij;
    const afstand = i => Math.abs((i % maat) - mid) + Math.abs(Math.floor(i / maat) - mid);
    const buur = i => bord.some((w, j) => w && Math.abs((i % maat) - (j % maat)) <= 1 && Math.abs(Math.floor(i / maat) - Math.floor(j / maat)) <= 1);
    const dicht = vrij.filter(buur);
    return (dicht.length ? dicht : vrij).sort((x, y) => afstand(x) - afstand(y));
  },

  zoek(bord, diep, wie, a, b) {
    if (performance.now() > this.stopOm) throw 'tijd';
    const zetten = this.zinnig(bord);
    if (!zetten.length) return 0;
    if (!diep) return this.waarde(bord);
    let beste = wie === 2 ? -Infinity : Infinity;
    for (const i of zetten) {
      bord[i] = wie;
      const w = this.winst(bord, wie) ? (wie === 2 ? 1 : -1) * (100000 + diep) : this.zoek(bord, diep - 1, 3 - wie, a, b);
      bord[i] = 0;
      if (wie === 2) { beste = Math.max(beste, w); a = Math.max(a, w); } else { beste = Math.min(beste, w); b = Math.min(b, w); }
      if (a >= b) break;
    }
    return beste;
  },

  // Hoe sterk hangt van het niveau af; zie CONFIG.boterNiveaus.
  kies(bord) {
    const [, winKans, blokKans, toevalKans, diep] = CONFIG.boterNiveaus[staat.boterNiveau];
    const zetten = this.vrij(bord);
    const toeval = lijst => lijst[Math.floor(Math.random() * lijst.length)];
    const wint = wie => zetten.find(i => {
      bord[i] = wie;
      const w = this.winst(bord, wie);
      bord[i] = 0;
      return w;
    });
    const direct = wint(2), blok = wint(1);
    if (direct !== undefined && Math.random() < winKans) return direct;
    if (blok !== undefined && Math.random() < blokKans) return blok;
    if (Math.random() < toevalKans) return toeval(zetten);
    // Steeds een zet verder vooruit, zolang de tijd het toelaat; een afgebroken ronde telt niet.
    this.stopOm = performance.now() + 1500;
    let keus = zetten;
    for (let d = 1; d <= diep; d++) {
      const kopie = bord.slice();
      try {
        let beste = -Infinity, nu = [];
        for (const i of this.zinnig(kopie)) {
          kopie[i] = 2;
          const w = this.winst(kopie, 2) ? Infinity : this.zoek(kopie, d, 1, -Infinity, Infinity);
          kopie[i] = 0;
          if (w > beste) { beste = w; nu = [i]; } else if (w === beste) nu.push(i);
        }
        keus = nu;
      } catch (e) {
        if (e !== 'tijd') throw e;
        break;
      }
    }
    return toeval(keus);
  },

  teken(nieuw, winnaars) {
    const spel = staat.boter, maat = Math.sqrt(spel.bord.length), veld = $('boter-bord');
    veld.style.setProperty('--maat', maat);
    veld.replaceChildren(...spel.bord.map((v, i) => {
      const vak = document.createElement('button');
      vak.setAttribute('aria-label', 'vak ' + (i + 1));
      if (v) {
        const teken = document.createElement('b');
        teken.className = (v === 1 ? 'kruis' : 'rond') + (i === nieuw ? ' nieuw' : '');
        vak.appendChild(teken);
      }
      if (winnaars && winnaars.includes(i)) vak.className = 'wint';
      vak.onpointerdown = e => this.tik(e, i);
      return vak;
    }));
    $('boter-uitleg').textContent = (maat === 3 ? 'Drie' : 'Vier') + ' op een rij';
    $('boter-score').textContent = 'Score ' + staat.score;
    $('boter-niveau').textContent = 'Niveau ' + (staat.boterNiveau + 1) + ' van ' + CONFIG.boterNiveaus.length;
  },

  tik(e, i) {
    e.preventDefault();
    const spel = staat.boter;
    if (!e.isPrimary || this.bezig || spel.klaar || spel.beurt !== 1 || spel.bord[i]) return;
    this.bezig = true;
    if (this.zet(i, 1)) return;
    this.denk();
  },

  denk() {
    const spel = staat.boter;
    this.bezig = true;
    this.meld(this.vrij(spel.bord).length === spel.bord.length ? 'De telefoon begint' : 'Even denken...');
    this.timer = setTimeout(() => {
      if (staat.boter !== spel || $('boterscherm').hidden) return;
      if (this.zet(this.kies(spel.bord), 2)) return;
      this.bezig = false;
      this.meld('Jij mag!');
    }, 700);
  },

  // Zet een teken; geeft true als de partij daarmee klaar is.
  zet(i, wie) {
    const spel = staat.boter;
    spel.bord[i] = wie;
    spel.beurt = 3 - wie;
    const rij = this.winst(spel.bord, wie);
    spel.klaar = !!rij || !this.vrij(spel.bord).length;
    toontje(wie === 1 ? [520] : [330]);
    if (spel.klaar) this.uitslag(rij ? wie : 0);
    this.teken(i, rij);
    bewaar();
    return spel.klaar;
  },

  uitslag(winnaar) {
    const spel = staat.boter, niveau = staat.boterNiveau, punten = CONFIG.puntenBoter + niveau * 25;
    staat.boterBegin = 3 - spel.begin;          // de volgende keer begint de ander
    if (winnaar === 1) {
      staat.score += punten;
      staat.sterren++;
      staat.boterReeks = 0;
      if (staat.vanzelf && niveau < CONFIG.boterNiveaus.length - 1) staat.boterNiveau++;
      this.meld('Gewonnen! +' + punten);
      toontje([523, 659, 784, 1047]);
      Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('boter-bord'));
    } else if (winnaar === 2) {
      // Drie keer achter elkaar verloren: een stapje terug.
      staat.boterReeks++;
      if (staat.vanzelf && niveau > 0 && staat.boterReeks >= 3) { staat.boterNiveau--; staat.boterReeks = 0; }
      this.meld('De telefoon wint');
    } else this.meld('Gelijkspel!');
    // Vanzelf door naar de volgende partij.
    this.timer = setTimeout(() => {
      if (staat.boter !== spel || $('boterscherm').hidden) return;
      this.opnieuw();
    }, CONFIG.doorNaMs + 300);
  },

  opnieuw() {
    Hartje.weg();
    clearTimeout(this.timer);
    staat.boter = null;
    this.speel();
  },

  stop() {
    Hartje.weg();
    clearTimeout(this.timer);
    start();
  }
};
$('boter').onclick = () => Boter.speel();
$('boter-opnieuw').onclick = () => Boter.opnieuw();
$('boter-stoppen').onclick = () => Boter.stop();
