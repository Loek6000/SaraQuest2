// 4 op een rij, tegen de telefoon. Een vrolijk spel tussendoor: het kost nooit kansen.
const VierOp = {
  BREED: 7, HOOG: 6,
  bezig: false,
  kolom: 3,                // hierboven hangt haar steen

  speel() {
    zoekUpdate();
    if (!staat.vier || staat.vier.klaar) staat.vier = { bord: Array(this.BREED * this.HOOG).fill(0), klaar: false };
    toon('vierscherm');
    this.stilzetten();
    this.bezig = false;
    this.kolom = 3;
    this.teken();
    this.meld('Jij mag!');
    // Gestopt of herladen voordat de telefoon had gezet? Dan is die nu eerst.
    const stenen = wie => staat.vier.bord.filter(v => v === wie).length;
    if (stenen(1) > stenen(2)) this.denk();
  },

  stilzetten() {
    clearTimeout(this.timer);
    clearTimeout(this.hartTimer);
    $('vier-winst').hidden = true;
  },

  meld(tekst) { $('vier-melding').textContent = tekst; },

  // Het bord staat per rij, van boven naar beneden: 0 leeg, 1 zij, 2 de telefoon.
  vrij(bord, kolom) {
    for (let rij = this.HOOG - 1; rij >= 0; rij--) if (!bord[rij * this.BREED + kolom]) return rij * this.BREED + kolom;
    return -1;
  },
  kolommen(bord) { return [3, 2, 4, 1, 5, 0, 6].filter(k => !bord[k]); },   // midden eerst

  // Geeft de vier winnende vakjes, of null.
  winst(bord, wie) {
    const B = this.BREED, H = this.HOOG;
    for (let r = 0; r < H; r++) {
      for (let k = 0; k < B; k++) {
        for (const [dr, dk] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const vakken = [0, 1, 2, 3].map(i => [r + dr * i, k + dk * i]);
          if (vakken.every(([y, x]) => y >= 0 && y < H && x >= 0 && x < B && bord[y * B + x] === wie)) return vakken.map(([y, x]) => y * B + x);
        }
      }
    }
    return null;
  },

  // Hoe goed staat het bord voor de telefoon: tel de kansrijke rijtjes van vier.
  waarde(bord) {
    const B = this.BREED, H = this.HOOG;
    let som = 0;
    for (let r = 0; r < H; r++) {
      for (let k = 0; k < B; k++) {
        for (const [dr, dk] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          if (r + dr * 3 >= H || k + dk * 3 < 0 || k + dk * 3 >= B) continue;
          let zij = 0, ik = 0;
          for (let i = 0; i < 4; i++) {
            const v = bord[(r + dr * i) * B + k + dk * i];
            if (v === 1) zij++; else if (v === 2) ik++;
          }
          if (!zij) som += [0, 1, 6, 40, 0][ik];
          if (!ik) som -= [0, 1, 6, 50, 0][zij];
        }
      }
    }
    return som;
  },

  zoek(bord, diep, wie, a, b) {
    const zetten = this.kolommen(bord);
    if (!zetten.length) return 0;
    if (!diep) return this.waarde(bord);
    let beste = wie === 2 ? -Infinity : Infinity;
    for (const k of zetten) {
      const vak = this.vrij(bord, k);
      bord[vak] = wie;
      const w = this.winst(bord, wie) ? (wie === 2 ? 1 : -1) * (100000 + diep) : this.zoek(bord, diep - 1, 3 - wie, a, b);
      bord[vak] = 0;
      if (wie === 2) { beste = Math.max(beste, w); a = Math.max(a, w); } else { beste = Math.min(beste, w); b = Math.min(b, w); }
      if (a >= b) break;
    }
    return beste;
  },

  // Hoe sterk hangt van het niveau af; zie CONFIG.vierNiveaus.
  kies(bord) {
    const zetten = this.kolommen(bord);
    const [winKans, blokKans, toevalKans, diep] = CONFIG.vierNiveaus[staat.vierNiveau];
    const toeval = () => zetten[Math.floor(Math.random() * zetten.length)];
    const wint = wie => zetten.find(k => {
      const vak = this.vrij(bord, k);
      bord[vak] = wie;
      const w = this.winst(bord, wie);
      bord[vak] = 0;
      return w;
    });
    const direct = wint(2), blok = wint(1);
    if (direct !== undefined && Math.random() < winKans) return direct;
    if (blok !== undefined && Math.random() < blokKans) return blok;
    if (Math.random() < toevalKans) return toeval();
    let beste = -Infinity, keus = [];
    for (const k of zetten) {
      const vak = this.vrij(bord, k);
      bord[vak] = 2;
      const w = this.winst(bord, 2) ? Infinity : this.zoek(bord, diep, 1, -Infinity, Infinity);
      bord[vak] = 0;
      if (w > beste) { beste = w; keus = [k]; } else if (w === beste) keus.push(k);
    }
    return keus[Math.floor(Math.random() * keus.length)];
  },

  teken(nieuw, winnaars) {
    const bord = staat.vier.bord;
    $('vier-bord').replaceChildren(...Array.from({ length: this.BREED }, (_, k) => {
      const kolom = document.createElement('button');
      kolom.className = 'kolom';
      kolom.setAttribute('aria-label', 'kolom ' + (k + 1));
      const pijl = document.createElement('u'), buis = document.createElement('span');
      if (k === this.kolom) pijl.className = 'hier';
      kolom.append(pijl, buis);
      for (let r = 0; r < this.HOOG; r++) {
        const i = r * this.BREED + k, vak = document.createElement('i');
        if (bord[i]) vak.className = 'steen' + bord[i];
        if (i === nieuw) { vak.classList.add('valt'); vak.style.setProperty('--van', -(r + 1) * 110 + '%'); }
        if (winnaars && winnaars.includes(i)) vak.classList.add('wint');
        buis.appendChild(vak);
      }
      kolom.onpointerdown = e => this.tik(e, k);
      return kolom;
    }));
    $('vier-naam').textContent = staat.naam;
    $('vier-stand').textContent = staat.vierGewonnen + ' - ' + staat.vierVerloren;
    $('vier-score').textContent = '🏆 ' + staat.score;
    $('vier-niveau').textContent = 'Niveau ' + (staat.vierNiveau + 1) + ' van ' + CONFIG.vierNiveaus.length;
  },

  tik(e, kolom) {
    e.preventDefault();
    const spel = staat.vier;
    if (!e.isPrimary || this.bezig || spel.klaar) return;
    const vak = this.vrij(spel.bord, kolom);
    if (vak < 0) return;
    this.bezig = true;
    this.kolom = kolom;
    if (this.zet(vak, 1)) return;
    this.denk();
  },

  // De telefoon is aan de beurt.
  denk() {
    const spel = staat.vier;
    this.bezig = true;
    this.meld('Even denken...');
    this.timer = setTimeout(() => {
      if (staat.vier !== spel || $('vierscherm').hidden) return;
      if (this.zet(this.vrij(spel.bord, this.kies(spel.bord)), 2)) return;
      this.bezig = false;
      this.meld('Jij mag!');
    }, 700);
  },

  // Legt een steen; geeft true als het spel daarmee klaar is.
  zet(vak, wie) {
    const spel = staat.vier;
    spel.bord[vak] = wie;
    const rij = this.winst(spel.bord, wie);
    const vol = !this.kolommen(spel.bord).length;
    spel.klaar = !!rij || vol;
    // Winnen: een niveau hoger. Drie keer achter elkaar verliezen: een stapje terug.
    const niveau = staat.vierNiveau, punten = CONFIG.puntenVierOp + niveau * 50;
    if (rij && wie === 1) {
      staat.score += punten;
      staat.sterren += 1 + Math.floor(niveau / 7);
      staat.vierReeks = 0;
      staat.vierGewonnen++;
      if (staat.vanzelf && niveau < CONFIG.vierNiveaus.length - 1) staat.vierNiveau++;
    } else if (rij) {
      staat.vierReeks++;
      staat.vierVerloren++;
      if (staat.vanzelf && niveau > 0 && staat.vierReeks >= 3) { staat.vierNiveau--; staat.vierReeks = 0; }
    }
    this.teken(vak, rij);
    toontje(wie === 1 ? [520] : [330]);
    bewaar();
    if (!spel.klaar) return false;
    this.bezig = false;
    if (rij && wie === 1) {
      this.meld('Gewonnen! +' + punten);
      $('vier-winst').hidden = false;
      toontje([523, 659, 784, 1047]);
      // Eerst even de vier op een rij bekijken, dan het hartje.
      this.hartTimer = setTimeout(() => {
        if (staat.vier !== spel || $('vierscherm').hidden) return;
        Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('vier-bord'));
      }, 1400);
      // Vanzelf door naar de volgende partij.
      this.timer = setTimeout(() => {
        if (staat.vier !== spel || $('vierscherm').hidden) return;
        this.opnieuw();
        this.meld('Niveau ' + (staat.vierNiveau + 1) + '. Jij mag!');
      }, CONFIG.doorNaMs + 1700);
    } else {
      this.meld(rij ? 'De telefoon heeft vier' : 'Gelijkspel!');
    }
    return true;
  },

  opnieuw() {
    Hartje.weg();
    staat.vier = null;
    bewaar();
    this.speel();
  },

  stop() {
    Hartje.weg();
    this.stilzetten();
    start();
  }
};
$('vierop').onclick = () => VierOp.speel();
$('vier-opnieuw').onclick = () => VierOp.opnieuw();
$('vier-stoppen').onclick = () => VierOp.stop();
