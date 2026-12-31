// De gezamenlijke ranglijst (Firebase): per spel apart, per naam op een toestel één regel.
// Bijgehouden: hoogste score, hoogste niveau waarop punten zijn gehaald, hoe vaak en hoe lang gespeeld.
const Stand = {
  // Het niveau waarop nu gespeeld wordt; spellen zonder niveaus staan er niet bij.
  NIVEAU: {
    geheugen: () => Geheugen.level(), luisteren: () => staat.niveau + 1, sommen: () => staat.somNiveau + 1,
    vormen: () => staat.vormNiveau + 1, vierop: () => staat.vierNiveau + 1, dammen: () => staat.damNiveau + 1,
    boter: () => staat.boterNiveau + 1, kamertje: () => staat.kamerNiveau + 1
  },
  RUST_MS: 120000,            // zo lang niets aanraken telt niet meer als spelen
  vorige: null,               // wat er een tel geleden speelde
  aangeraakt: 0,
  bezig: false,
  laatst: 0,
  kijk: 'geheugen',           // het spel en de sortering op het ranglijstscherm
  op: 'score',
  alles: null,

  cijfers(spel) {
    return staat.stats[spel] || (staat.stats[spel] = { score: 0, niveau: 0, keer: 0, seconden: 0 });
  },

  // Het spel dat nu in beeld is, of niets.
  speelt() {
    const s = SPELLEN[staat.spel];
    return s && staat.naam && !test && !document.hidden && !$(s.scherm).hidden ? staat.spel : null;
  },

  // Elke seconde: tijd en beste score bijwerken.
  tel() {
    const spel = this.speelt();
    if (!spel) { this.vorige = null; return this.verstuur(true); }
    const c = this.cijfers(spel), niveau = this.NIVEAU[spel] ? this.NIVEAU[spel]() : 0;
    const v = this.vorige && this.vorige.spel === spel && this.vorige.naam === staat.naam ? this.vorige : null;
    if (performance.now() - this.aangeraakt < this.RUST_MS) c.seconden++;
    // Punten erbij: dan telt het niveau van vlak daarvoor, niet het nieuwe waar ze net in komt.
    // Yahtzee telt op het briefje; dat totaal wordt pas een score als het briefje klaar is.
    const punten = spel === 'yahtzee' && staat.yahtzee ? Yahtzee.totaal(staat.yahtzee) : staat.score;
    if (v && punten > v.punten) {
      c.niveau = Math.max(c.niveau, v.niveau);
      if (!v.geteld) { c.keer++; v.geteld = true; }
    }
    c.score = Math.max(c.score, spel === 'yahtzee' ? staat.yahtzeeBeste : staat.score);
    this.vorige = { spel, naam: staat.naam, niveau, punten, geteld: v ? v.geteld : false };
    bewaar();
    this.verstuur(false);
  },

  sleutel() {
    if (!staat.toestel) { staat.toestel = Math.random().toString(36).slice(2, 10); bewaar(); }
    const naam = staat.naam.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 20);
    return staat.toestel + '-' + (naam || 'x');
  },

  // Stuurt wat nog niet (of anders) op het bord staat. Zonder internet: later nog eens.
  async verstuur(rustig) {
    if (this.bezig || !staat.naam || performance.now() - this.laatst < (rustig ? 5000 : 20000)) return;
    this.bezig = true;
    this.laatst = performance.now();
    try {
      for (const [spel, c] of Object.entries(staat.stats)) {
        const lijst = staat.ranglijsten[spel] || [];
        const score = Math.max(c.score, lijst[0] ? lijst[0].score : 0);
        if (!score || !SPELLEN[spel]) continue;
        const regel = { naam: staat.naam.slice(0, 20), score, niveau: c.niveau, keer: Math.max(c.keer, 1), seconden: c.seconden };
        const tekst = JSON.stringify(regel);
        if (staat.gedeeld[spel] === tekst) continue;
        const antwoord = await fetch(`${CONFIG.scorebord}/stand/${spel}/${this.sleutel()}.json`, { method: 'PUT', body: tekst });
        if (!antwoord.ok) break;
        staat.gedeeld[spel] = tekst;
        bewaar();
      }
    } catch (e) { /* geen internet */ }
    this.bezig = false;
  },

  /* ---------- het scherm ---------- */
  async open() {
    toon('standscherm');
    this.alles = null;
    this.teken('Even ophalen...');
    this.laatst = 0;
    await this.verstuur(true);
    try {
      const antwoord = await fetch(`${CONFIG.scorebord}/stand.json`, { cache: 'no-store' });
      if (!antwoord.ok) return this.teken('De gezamenlijke ranglijst is nog niet aangezet.');
      this.alles = await antwoord.json() || {};
      this.teken();
    } catch (e) { this.teken('Geen internet. Probeer het straks nog eens.'); }
  },

  tijd(s) {
    const min = Math.round(s / 60);
    if (s < 60) return '<1 min';
    return min < 60 ? min + ' min' : Math.floor(min / 60) + ' u ' + (min % 60) + ' m';
  },

  teken(melding) {
    $('stand-spellen').replaceChildren(...Object.entries(SPELLEN).map(([id, s]) => {
      const knop = document.createElement('button');
      knop.textContent = s.naam;
      knop.className = id === this.kijk ? 'gekozen' : '';
      knop.onclick = () => { this.kijk = id; this.op = 'score'; this.teken(melding); };
      return knop;
    }));
    const metNiveau = !!this.NIVEAU[this.kijk];
    const kolommen = [['naam', 'Naam'], ['score', 'Score'], ...(metNiveau ? [['niveau', 'Niveau']] : []), ['keer', 'Keer'], ['seconden', 'Tijd']];
    const kop = document.createElement('tr');
    kop.append(...kolommen.map(([sleutel, naam]) => {
      const th = document.createElement('th');
      th.textContent = naam + (sleutel === this.op ? ' ▾' : '');
      if (sleutel !== 'naam') th.onclick = () => { this.op = sleutel; this.teken(melding); };
      return th;
    }));
    const eigen = staat.toestel && this.sleutel();
    const regels = Object.entries((this.alles && this.alles[this.kijk]) || {})
      .sort((a, b) => (b[1][this.op] || 0) - (a[1][this.op] || 0) || b[1].score - a[1].score);
    // Namen komen van internet: alleen als tekst neerzetten.
    $('stand-tabel').replaceChildren(kop, ...regels.map(([id, r]) => {
      const tr = document.createElement('tr');
      if (id === eigen) tr.className = 'ik';
      tr.append(...kolommen.map(([sleutel]) => Object.assign(document.createElement('td'),
        { textContent: sleutel === 'seconden' ? this.tijd(r.seconden || 0) : r[sleutel] || (sleutel === 'naam' ? '?' : '–') })));
      return tr;
    }));
    $('stand-melding').textContent = melding || (regels.length ? '' : 'Nog niemand heeft hier punten gehaald.');
  }
};
addEventListener('pointerdown', () => { Stand.aangeraakt = performance.now(); }, true);
addEventListener('DOMContentLoaded', () => setInterval(() => Stand.tel(), 1000));
$('stand-knop').onclick = () => Stand.open();
$('stand-terug').onclick = () => start();
