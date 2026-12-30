// Luisteren en aanwijzen: de stem noemt een ding, zij tikt het plaatje aan.
const Luisteren = {
  plaatjes: [],          // uit plaatjes/lijst.json; nieuwe komen achteraan
  begonnen: 0,           // wanneer het woord gezegd werd, voor de snelheidsbonus
  wacht: false,          // even geen tikken tussen twee beurten

  laad() {
    return fetch('plaatjes/lijst.json?v=' + CONFIG.versie).then(r => r.json()).then(namen => {
      this.plaatjes = namen;
      namen.forEach(n => { new Image().src = this.adres(n); });
    });
  },
  adres(n) { return 'plaatjes/' + n + '.svg?v=' + CONFIG.versie; },
  schud(a) { return a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]); },

  speel() {
    if (op()) return einde();
    zoekUpdate();
    if (!staat.luister) {
      const aantal = CONFIG.kaarten[Math.min(staat.niveau, CONFIG.kaarten.length - 1)];
      // De te raden dingen van deze ronde, en per beurt de plaatjes eromheen.
      const doelen = this.schud(this.plaatjes).slice(0, CONFIG.beurtenPerRonde);
      staat.luister = { aantal, doelen, beurt: 0, kaarten: null, fouten: 0, hints: 0, hint: false };
    }
    toon('luisterscherm');
    this.beurt();
  },

  beurt() {
    const r = staat.luister, doel = r.doelen[r.beurt];
    if (!r.kaarten) {
      r.kaarten = this.schud([doel, ...this.schud(this.plaatjes.filter(n => n !== doel)).slice(0, r.aantal - 1)]);
    }
    bewaar();
    this.wacht = false;
    $('kaarten').replaceChildren(...r.kaarten.map(n => {
      const knop = document.createElement('button');
      knop.className = 'kaart' + (r.hint && n === doel ? ' wijs' : '');
      knop.dataset.naam = n;
      const img = document.createElement('img');
      img.src = this.adres(n);
      img.alt = '';
      knop.appendChild(img);
      knop.onpointerdown = e => this.tik(e, knop);
      return knop;
    }));
    $('kaarten').style.gridTemplateRows = `repeat(${Math.ceil(r.kaarten.length / 2)}, 1fr)`;
    $('luister-melding').textContent = '';
    this.ververs();
    setTimeout(() => this.noem(), 350);
  },

  // Het woord hardop; staat de stem uit, dan staat het groot geschreven.
  noem() {
    const r = staat.luister;
    if (!r || $('luisterscherm').hidden) return;
    Spraak.zeg(r.doelen[r.beurt], true);
    this.begonnen = this.begonnen || performance.now();
  },

  ververs() {
    const r = staat.luister;
    $('woord').textContent = staat.stem ? 'Waar is het?' : 'Waar is: ' + r.doelen[r.beurt];
    $('luister-score').textContent = 'Score ' + staat.score;
    $('luister-beurten').textContent = '✔'.repeat(r.beurt) + '○'.repeat(r.doelen.length - r.beurt);
    $('luister-credits').textContent = '●'.repeat(staat.credits) + '○'.repeat(Math.max(CONFIG.credits - staat.credits, 0));
    $('luister-hints-over').textContent = Math.max(CONFIG.hintsPerSpel - staat.hintsGebruikt, 0);
  },

  tik(e, knop) {
    e.preventDefault();
    const r = staat.luister;
    if (!r || this.wacht || !e.isPrimary || op() || knop.classList.contains('mis')) return;
    const doel = r.doelen[r.beurt];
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
      return;
    }
    this.wacht = true;
    const snel = CONFIG.snel.find(s => performance.now() - this.begonnen <= s[0] * 1000);
    const punten = CONFIG.puntenPerVerschil + (snel ? snel[1] : 0);
    staat.score += punten;
    this.begonnen = 0;
    r.beurt++;
    r.kaarten = null;
    r.hint = false;
    knop.classList.remove('wijs');
    knop.classList.add('goed');
    $('luister-melding').textContent = doel[0].toUpperCase() + doel.slice(1) + '! +' + punten;
    uitbarsting(e.clientX, e.clientY);
    toontje([660, 880]);
    vierScore(snel ? snel[1] : 0, $('luister-score'));
    bewaar();
    if (r.beurt >= r.doelen.length) return this.klaar();
    this.ververs();
    setTimeout(() => {
      if (staat.luister !== r || $('luisterscherm').hidden) return;
      if (op()) return einde();
      this.beurt();
    }, 1200);
  },

  klaar() {
    const r = staat.luister;
    staat.sterren += 1 + (r.fouten === 0) + (r.hints === 0);
    // Twee keer achter elkaar (bijna) zonder fouten: een plaatje erbij. Veel fouten: eentje minder.
    staat.reeks = r.fouten <= 1 ? staat.reeks + 1 : 0;
    let meer = '';
    if (staat.reeks >= 2 && staat.niveau < CONFIG.kaarten.length - 1) { staat.niveau++; staat.reeks = 0; meer = ' Nu met meer plaatjes.'; }
    else if (r.fouten >= 4 && staat.niveau > 0) staat.niveau--;
    staat.luister = null;
    bewaar();
    $('luister-beurten').textContent = '✔'.repeat(r.doelen.length);
    $('luister-melding').textContent = 'Allemaal gevonden!' + meer;
    toontje([523, 659, 784, 1047]);
    Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('kaarten'));
    setTimeout(() => {
      if ($('luisterscherm').hidden || op()) { if (op()) einde(); return; }
      this.speel();
    }, CONFIG.doorNaMs);
  },

  hint() {
    const r = staat.luister;
    if (!r || this.wacht || r.hint || staat.hintsGebruikt >= CONFIG.hintsPerSpel) return;
    r.hint = true;
    r.hints++;
    staat.hintsGebruikt++;
    bewaar();
    this.ververs();
    for (const knop of $('kaarten').children) knop.classList.toggle('wijs', knop.dataset.naam === r.doelen[r.beurt]);
    this.noem();
  }
};
$('luisteren').onclick = () => Luisteren.speel();
$('nog-eens').onclick = () => Luisteren.noem();
$('luister-hint').onclick = () => Luisteren.hint();
$('luister-stoppen').onclick = () => { Hartje.weg(); start(); };
