// Luisteren en aanwijzen: de stem noemt een ding, zij tikt het plaatje aan.
let actief = null;          // welk spel nu het luisterscherm gebruikt
const Luisteren = {
  sleutels: { ronde: 'luister', niveau: 'niveau', reeks: 'reeks' },
  niveaus: () => CONFIG.luisterNiveaus,
  dingen: [],            // uit plaatjes/lijst.json; nieuwe komen achteraan
  kleuren: {}, kleurdingen: {},
  begonnen: 0,           // wanneer de vraag gesteld werd, voor de snelheidsbonus
  wacht: false,          // even geen tikken tussen twee beurten

  laad() {
    return fetch('plaatjes/lijst.json?v=' + CONFIG.versie).then(r => r.json()).then(l => {
      Object.assign(this, l);
      const namen = this.dingen.map(d => d.id)
        .concat(Object.keys(this.kleurdingen).flatMap(d => Object.keys(this.kleuren).map(k => d + '-' + k)));
      namen.forEach(n => { new Image().src = this.adres(n); });
    });
  },
  adres(n) { return 'plaatjes/' + n + '.svg?v=' + CONFIG.versie; },
  schud(a) { return a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]); },
  ding(id) { return this.dingen.find(d => d.id === id); },
  lid(id) { return this.ding(id).lid + ' ' + id; },
  niveau() { return Math.min(staat[this.sleutels.niveau], this.niveaus().length - 1); },

  // Wat ze nog niet gehoord heeft komt eerst (nieuwste vooraan), daarna willekeurig.
  volgorde(ids) {
    const nieuw = ids.filter(i => !staat.gehoord.includes(i)).reverse();
    return nieuw.concat(this.schud(ids.filter(i => staat.gehoord.includes(i))));
  },

  speel() {
    if (op()) return einde();
    zoekUpdate();
    if (!staat[this.sleutels.ronde] || staat[this.sleutels.ronde].stand !== this.niveau()) {
      const stand = this.niveau();
      const [soort, aantal] = this.niveaus()[stand];
      staat[this.sleutels.ronde] = { stand, soort, aantal, beurt: 0, nu: null, fouten: 0, hints: 0, hint: false, gehad: [] };
    }
    actief = this;
    toon('luisterscherm');
    this.beurt();
  },

  // Eén vraag: welke kaarten liggen er, welke moet ze (in volgorde) aantikken en wat zegt de stem.
  maakBeurt(r) {
    const alle = this.dingen.map(d => d.id);
    const nog = ids => this.volgorde(ids).filter(i => !r.gehad.includes(i));
    const vul = (kaarten, niet = []) => {
      for (const i of this.schud(alle)) if (kaarten.length < r.aantal && !kaarten.includes(i) && !niet.includes(i)) kaarten.push(i);
      return this.schud(kaarten);
    };
    if (r.soort === 'kleur') {
      const kleuren = Object.keys(this.kleuren), dingen = Object.keys(this.kleurdingen);
      const [ding, ...anderDing] = this.schud(dingen), [kleur, ...anderKleur] = this.schud(kleuren);
      const doel = ding + '-' + kleur;
      // Hetzelfde ding in andere kleuren en andere dingen in dezelfde kleur: beide woorden tellen.
      const kaarten = [doel, ...anderKleur.slice(0, 2).map(k => ding + '-' + k), ...anderDing.slice(0, 2).map(d => d + '-' + kleur)];
      while (kaarten.length < r.aantal) {
        const x = this.schud(dingen)[0] + '-' + this.schud(kleuren)[0];
        if (!kaarten.includes(x)) kaarten.push(x);
      }
      const zin = `${this.kleurdingen[ding]} ${this.kleuren[kleur]} ${ding}`;
      return { kaarten: this.schud(kaarten), doelen: [doel], zinnen: [zin], tekst: 'Waar is ' + zin + '?' };
    }
    if (r.soort === 'gebruik') {
      const doel = nog(this.dingen.filter(d => d.vraag).map(d => d.id))[0];
      const d = this.ding(doel);
      return { kaarten: vul([doel], d.niet), doelen: [doel], zinnen: [d.vraag], tekst: d.vraag };
    }
    if (r.soort === 'volgorde') {
      const [een, twee] = nog(alle);
      return { kaarten: vul([een, twee]), doelen: [een, twee], zinnen: ['Eerst ' + this.lid(een), 'dan ' + this.lid(twee)],
        tekst: `Eerst ${this.lid(een)}, dan ${this.lid(twee)}` };
    }
    if (r.soort === 'lijkt') {          // alleen paren die op elkaar lijken
      const doel = nog(this.dingen.filter(d => d.lijkt).map(d => d.id))[0];
      const kaarten = [doel, this.ding(doel).lijkt];
      for (const d of this.schud(this.dingen.filter(x => x.lijkt))) {
        if (kaarten.length >= r.aantal) break;
        if (!kaarten.includes(d.id) && !kaarten.includes(d.lijkt)) kaarten.push(d.id, d.lijkt);
      }
      return { kaarten: this.schud(kaarten), doelen: [doel], zinnen: [doel], tekst: 'Waar is ' + this.lid(doel) + '?' };
    }
    const doel = nog(alle)[0];
    return { kaarten: vul([doel]), doelen: [doel], zinnen: [doel], tekst: 'Waar is ' + this.lid(doel) + '?' };
  },

  beurt() {
    const r = staat[this.sleutels.ronde];
    if (!r.nu) r.nu = Object.assign(this.maakBeurt(r), { stap: 0 });
    bewaar();
    this.wacht = false;
    const nu = r.nu;
    $('kaarten').replaceChildren(...nu.kaarten.map(n => {
      const knop = document.createElement('button');
      knop.className = 'kaart' + (nu.doelen.indexOf(n) >= 0 && nu.doelen.indexOf(n) < nu.stap ? ' goed' : '');
      knop.dataset.naam = n;
      const img = document.createElement('img');
      img.src = this.adres(n);
      img.alt = '';
      knop.appendChild(img);
      knop.onpointerdown = e => this.tik(e, knop);
      return knop;
    }));
    $('kaarten').style.gridTemplateRows = `repeat(${Math.ceil(nu.kaarten.length / 2)}, 1fr)`;
    $('voorbeeld').hidden = !nu.voorbeeld;
    if (nu.voorbeeld) $('voorbeeld').firstElementChild.src = this.adres(nu.voorbeeld);
    $('luister-melding').textContent = '';
    this.wijs();
    this.ververs();
    setTimeout(() => this.noem(), 350);
  },

  // Na een hint licht de kaart op die nu aan de beurt is.
  wijs() {
    const r = staat[this.sleutels.ronde];
    for (const knop of $('kaarten').children) knop.classList.toggle('wijs', r.hint && knop.dataset.naam === r.nu.doelen[r.nu.stap]);
  },

  // De vraag hardop; staat de stem uit, dan staat hij geschreven bovenaan.
  noem() {
    const r = staat[this.sleutels.ronde];
    if (!r || !r.nu || $('luisterscherm').hidden) return;
    r.nu.zinnen.forEach((z, i) => Spraak.zeg(z, i === 0));
    this.begonnen = this.begonnen || performance.now();
  },

  ververs() {
    const r = staat[this.sleutels.ronde];
    const vraag = { volgorde: 'Eerst, en dan', gebruik: 'Welke is het?', zelfde: 'Zoek dezelfde', 'zelfde-kleur': 'Zoek dezelfde' }[r.soort] || 'Waar is het?';
    $('woord').textContent = staat.stem || !r.nu ? vraag : r.nu.tekst;
    $('luister-score').textContent = 'Score ' + staat.score;
    $('luister-beurten').textContent = '✔'.repeat(r.beurt) + '○'.repeat(Math.max(CONFIG.beurtenPerRonde - r.beurt, 0));
    $('luister-credits').textContent = '●'.repeat(staat.credits) + '○'.repeat(Math.max(CONFIG.credits - staat.credits, 0));
    $('luister-hints-over').textContent = Math.max(CONFIG.hintsPerSpel - staat.hintsGebruikt, 0);
  },

  tik(e, knop) {
    e.preventDefault();
    const r = staat[this.sleutels.ronde];
    if (!r || !r.nu || this.wacht || !e.isPrimary || op() || knop.classList.contains('mis') || knop.classList.contains('goed')) return;
    const nu = r.nu, doel = nu.doelen[nu.stap];
    if (knop.dataset.naam !== doel) {
      staat.credits--;
      r.fouten++;
      knop.classList.add('mis');
      $('luister-melding').textContent = 'Kijk nog eens';
      toontje([220]);
      bewaar();
      this.ververs();
      if (op()) { this.wacht = true; setTimeout(() => { if (op()) einde(); }, 900); }
      else setTimeout(() => this.noem(), 500);
      // Bij twee dingen na elkaar mag de verkeerde volgorde daarna alsnog goed getikt worden.
      if (nu.doelen.includes(knop.dataset.naam)) setTimeout(() => knop.classList.remove('mis'), 500);
      return;
    }
    const snel = CONFIG.snel.find(s => performance.now() - this.begonnen <= s[0] * 1000);
    const punten = CONFIG.puntenPerVerschil + (snel ? snel[1] : 0);
    staat.score += punten;
    nu.stap++;
    r.hint = false;
    knop.classList.remove('wijs');
    knop.classList.add('goed');
    $('luister-melding').textContent = '+' + punten;
    uitbarsting(e.clientX, e.clientY);
    toontje([660, 880]);
    vierScore(snel ? snel[1] : 0, $('luister-score'));
    bewaar();
    this.ververs();
    if (nu.stap < nu.doelen.length) return;          // nu het tweede ding nog
    this.wacht = true;
    this.begonnen = 0;
    r.beurt++;
    r.gehad.push(...nu.doelen);
    for (const d of nu.doelen) if (!staat.gehoord.includes(d)) staat.gehoord.push(d);
    r.nu = null;
    bewaar();
    if (r.beurt >= CONFIG.beurtenPerRonde) return this.klaar();
    this.ververs();
    setTimeout(() => {
      if (staat[this.sleutels.ronde] !== r || $('luisterscherm').hidden) return;
      if (op()) return einde();
      this.beurt();
    }, 1200);
  },

  klaar() {
    const r = staat[this.sleutels.ronde];
    staat.sterren += 1 + (r.fouten === 0) + (r.hints === 0);
    // Twee keer achter elkaar (bijna) zonder fouten: een plaatje erbij. Veel fouten: eentje minder.
    staat[this.sleutels.reeks] = r.fouten <= 1 ? staat[this.sleutels.reeks] + 1 : 0;
    let meer = '';
    if (staat[this.sleutels.reeks] >= 2 && this.niveau() < this.niveaus().length - 1) { staat[this.sleutels.niveau]++; staat[this.sleutels.reeks] = 0; meer = ' Nu iets moeilijker.'; }
    else if (r.fouten >= 4 && staat[this.sleutels.niveau] > 0) staat[this.sleutels.niveau]--;
    staat[this.sleutels.ronde] = null;
    bewaar();
    $('luister-beurten').textContent = '✔'.repeat(CONFIG.beurtenPerRonde);
    $('luister-melding').textContent = 'Allemaal gevonden!' + meer;
    toontje([523, 659, 784, 1047]);
    Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('kaarten'));
    setTimeout(() => {
      if ($('luisterscherm').hidden || actief !== this || op()) { if (op()) einde(); return; }
      this.speel();
    }, CONFIG.doorNaMs);
  },

  hint() {
    const r = staat[this.sleutels.ronde];
    if (!r || !r.nu || this.wacht || r.hint || staat.hintsGebruikt >= CONFIG.hintsPerSpel) return;
    r.hint = true;
    r.hints++;
    staat.hintsGebruikt++;
    bewaar();
    this.ververs();
    this.wijs();
    this.noem();
  }
};
$('luisteren').onclick = () => Luisteren.speel();
$('nog-eens').onclick = () => actief.noem();
$('luister-hint').onclick = () => actief.hint();
$('luister-stoppen').onclick = () => { Hartje.weg(); start(); };
// In de testmodus: het niveau kiezen zonder het te hoeven halen.
function toonNiveau() { $('test-niveau').textContent = 'Luisterniveau ' + (Luisteren.niveau() + 1); }
$('test-niveau').onclick = () => {
  staat.niveau = (Luisteren.niveau() + 1) % CONFIG.luisterNiveaus.length;
  staat.reeks = 0;
  staat.luister = null;
  bewaar();
  toonNiveau();
};
