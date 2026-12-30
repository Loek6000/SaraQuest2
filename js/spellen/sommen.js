// Simpele sommen: tellen, erbij en eraf, met plaatjes die je kunt tellen.
const Sommen = {
  WOORD: ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'],
  DINGEN: ['appel', 'banaan', 'bal', 'tomaat', 'beker', 'sleutel', 'boek'],
  begonnen: 0,
  wacht: false,
  zinnen: null,          // uit plaatjes/telzinnen.json
  zak: [],               // vraagvormen die nog niet geweest zijn

  laad() {
    return fetch('plaatjes/telzinnen.json?v=' + CONFIG.versie).then(r => r.json()).then(z => { this.zinnen = z; });
  },

  // Telkens anders vragen: pas als alle vormen geweest zijn, beginnen ze opnieuw.
  telvraag(ding) {
    if (!this.zak.length) {
      this.zak = this.zinnen.met.concat(this.zinnen.los).map(z => [Math.random(), z]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
    }
    return this.zak.pop().replace('{x}', this.zinnen.meervoud[ding]);
  },

  niveau() { return Math.min(staat.somNiveau, CONFIG.somNiveaus.length - 1); },
  kies(a) { return a[Math.floor(Math.random() * a.length)]; },
  tussen(van, tot) { return van + Math.floor(Math.random() * (tot - van + 1)); },

  speel() {
    if (op()) return einde();
    zoekUpdate();
    if (!staat.som || staat.som.stand !== this.niveau()) {
      staat.som = { stand: this.niveau(), beurt: 0, nu: null, fouten: 0, hints: 0, hint: false, gehad: [] };
    }
    toon('somscherm');
    this.beurt();
  },

  // Eén som volgens het niveau, met het goede antwoord en een paar andere om uit te kiezen.
  maakSom(r) {
    const [soort, grens, keuzes, metPlaatjes] = CONFIG.somNiveaus[r.stand];
    let a, b, teken, uit;
    for (let poging = 0; poging < 30; poging++) {
      teken = soort === 'beide' ? this.kies(['plus', 'min']) : soort;
      if (teken === 'tel') { a = this.tussen(1, grens); b = 0; uit = a; }
      else if (teken === 'plus') { uit = this.tussen(2, grens); a = this.tussen(1, uit - 1); b = uit - a; }
      else { a = this.tussen(2, grens); b = this.tussen(1, a - 1); uit = a - b; }
      if (!r.gehad.includes(teken + a + '-' + b)) break;
    }
    const antwoorden = [uit];
    while (antwoorden.length < keuzes) {
      // Antwoorden in de buurt, zodat tellen echt nodig is.
      const x = this.tussen(Math.max(uit - 3, 1), Math.max(uit + 3, keuzes + 1));
      if (x <= 10 && !antwoorden.includes(x)) antwoorden.push(x);
    }
    const ding = this.kies(this.DINGEN);
    return { teken, a, b, uit, antwoorden: antwoorden.sort((x, y) => x - y), ding, metPlaatjes, mis: [],
      vraag: teken === 'tel' ? this.telvraag(ding) : null };
  },

  zin(s) { return s.teken === 'tel' ? s.vraag || 'Tel ze eens.' : `${this.WOORD[s.a]} ${s.teken} ${this.WOORD[s.b]}`; },

  beurt() {
    const r = staat.som;
    if (!r.nu) r.nu = this.maakSom(r);
    bewaar();
    this.wacht = false;
    const s = r.nu;
    $('som-antwoorden').replaceChildren(...s.antwoorden.map(n => {
      const knop = document.createElement('button');
      knop.className = 'antwoord' + (s.mis.includes(n) ? ' mis' : '');
      knop.textContent = n;
      knop.onpointerdown = e => this.tik(e, knop, n);
      return knop;
    }));
    $('som-melding').textContent = '';
    this.teken();
    this.ververs();
    setTimeout(() => this.noem(), 350);
  },

  // De plaatjes om te tellen. Bij eraf zijn er een paar doorgestreept; een hint zet er nummers bij.
  teken() {
    const r = staat.som, s = r.nu;
    const groep = (aantal, weg = 0, vanaf = 0) => {
      const vak = document.createElement('div');
      vak.className = 'groep';
      for (let i = 0; i < aantal; i++) {
        const ding = document.createElement('figure');
        const doorgestreept = i >= aantal - weg;
        if (doorgestreept) ding.className = 'eraf';
        const img = document.createElement('img');
        img.src = Luisteren.adres(s.ding);
        img.alt = '';
        ding.appendChild(img);
        if (r.hint && !doorgestreept) ding.dataset.nr = vanaf + i + 1;
        vak.appendChild(ding);
      }
      return vak;
    };
    const veld = $('som-plaatjes');
    veld.replaceChildren();
    veld.classList.toggle('veel', (s.teken === 'min' ? s.a : s.a + s.b) > 6);   // weinig dingen: groot
    if (!s.metPlaatjes && !r.hint) return;
    if (s.teken === 'min') veld.append(groep(s.a, s.b));
    else {
      veld.append(groep(s.a));
      if (s.b) veld.append(Object.assign(document.createElement('b'), { textContent: '+' }), groep(s.b, 0, s.a));
    }
  },

  noem() {
    const r = staat.som;
    if (!r || !r.nu || $('somscherm').hidden) return;
    Spraak.zeg(this.zin(r.nu), true);
    this.begonnen = this.begonnen || performance.now();
  },

  ververs() {
    const r = staat.som, s = r.nu;
    $('som-vraag').textContent = !s ? '' : s.teken === 'tel' ? s.vraag || 'Tel ze eens.' : `${s.a} ${s.teken === 'plus' ? '+' : '−'} ${s.b} =`;
    $('som-score').textContent = 'Score ' + staat.score;
    $('som-beurten').textContent = '✔'.repeat(r.beurt) + '○'.repeat(Math.max(CONFIG.beurtenPerRonde - r.beurt, 0));
    $('som-credits').textContent = '●'.repeat(staat.credits) + '○'.repeat(Math.max(CONFIG.credits - staat.credits, 0));
    $('som-hints-over').textContent = Math.max(CONFIG.hintsPerSpel - staat.hintsGebruikt, 0);
  },

  tik(e, knop, n) {
    e.preventDefault();
    const r = staat.som;
    if (!r || !r.nu || this.wacht || !e.isPrimary || op() || r.nu.mis.includes(n)) return;
    if (n !== r.nu.uit) {
      staat.credits--;
      r.fouten++;
      r.nu.mis.push(n);
      knop.classList.add('mis');
      $('som-melding').textContent = 'Tel nog eens';
      toontje([220]);
      bewaar();
      this.ververs();
      if (op()) { this.wacht = true; setTimeout(() => { if (op()) einde(); }, 900); }
      return;
    }
    this.wacht = true;
    const snel = CONFIG.snel.find(s => performance.now() - this.begonnen <= s[0] * 1000);
    const punten = CONFIG.puntenPerVerschil + (snel ? snel[1] : 0);
    staat.score += punten;
    this.begonnen = 0;
    const s = r.nu;
    r.gehad.push(s.teken + s.a + '-' + s.b);
    r.beurt++;
    r.hint = false;
    r.nu = null;
    knop.classList.add('goed');
    Spraak.zeg(this.WOORD[n], true);
    $('som-melding').textContent = 'Goed! +' + punten;
    uitbarsting(e.clientX, e.clientY);
    toontje([660, 880]);
    vierScore(snel ? snel[1] : 0, $('som-score'));
    bewaar();
    $('som-score').textContent = 'Score ' + staat.score;
    $('som-beurten').textContent = '✔'.repeat(r.beurt) + '○'.repeat(Math.max(CONFIG.beurtenPerRonde - r.beurt, 0));
    if (r.beurt >= CONFIG.beurtenPerRonde) return this.klaar();
    setTimeout(() => {
      if (staat.som !== r || $('somscherm').hidden) return;
      if (op()) return einde();
      this.beurt();
    }, 1600);
  },

  klaar() {
    const r = staat.som;
    staat.sterren += 1 + (r.fouten === 0) + (r.hints === 0);
    staat.somReeks = r.fouten <= 1 ? staat.somReeks + 1 : 0;
    let meer = '';
    if (staat.somReeks >= 2 && this.niveau() < CONFIG.somNiveaus.length - 1) { staat.somNiveau++; staat.somReeks = 0; meer = ' Nu iets moeilijker.'; }
    else if (r.fouten >= 4 && staat.somNiveau > 0) staat.somNiveau--;
    staat.som = null;
    bewaar();
    $('som-melding').textContent = 'Allemaal goed!' + meer;
    toontje([523, 659, 784, 1047]);
    Hartje.toon(CONFIG.doorNaMs, Spraak.compliment().replace('{naam}', staat.naam), $('som-plaatjes'));
    setTimeout(() => {
      if ($('somscherm').hidden || op()) { if (op()) einde(); return; }
      this.speel();
    }, CONFIG.doorNaMs);
  },

  hint() {
    const r = staat.som;
    if (!r || !r.nu || this.wacht || r.hint || staat.hintsGebruikt >= CONFIG.hintsPerSpel) return;
    r.hint = true;
    r.hints++;
    staat.hintsGebruikt++;
    bewaar();
    this.teken();
    this.ververs();
    this.noem();
  }
};
$('sommen').onclick = () => Sommen.speel();
$('som-nog-eens').onclick = () => Sommen.noem();
$('som-hint').onclick = () => Sommen.hint();
$('som-stoppen').onclick = () => { Hartje.weg(); start(); };
function toonSomNiveau() { $('test-somniveau').textContent = 'Somniveau ' + (Sommen.niveau() + 1); }
$('test-somniveau').onclick = () => {
  staat.somNiveau = (Sommen.niveau() + 1) % CONFIG.somNiveaus.length;
  staat.somReeks = 0;
  staat.som = null;
  bewaar();
  toonSomNiveau();
};
