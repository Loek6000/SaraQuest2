// Sommen in tien niveaus: 1 t/m 5 tellen, erbij en eraf met plaatjes; daarna zonder plaatjes, steeds groter,
// met keer en delen. Zonder stem en zonder praatjes: alleen de som.
const Sommen = {
  DINGEN: ['appel', 'banaan', 'bal', 'tomaat', 'beker', 'sleutel', 'boek'],
  TEKEN: { plus: '+', min: '−', keer: '×', deel: '÷' },
  begonnen: 0,
  wacht: false,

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
    const [soorten, grens, keuzes, metPlaatjes] = CONFIG.somNiveaus[r.stand];
    let teken, a, b, uit;
    for (let poging = 0; poging < 30; poging++) {
      teken = this.kies(soorten);
      if (teken === 'tel') { a = this.tussen(1, grens); b = 0; uit = a; }
      else if (teken === 'plus') { uit = this.tussen(Math.max(2, Math.ceil(grens / 3)), grens); a = this.tussen(1, uit - 1); b = uit - a; }
      else if (teken === 'min') { a = this.tussen(Math.max(2, Math.ceil(grens / 3)), grens); b = this.tussen(1, a - 1); uit = a - b; }
      else {
        const [groot, klein] = CONFIG.somTafels[r.stand];
        const x = this.tussen(2, groot), y = this.tussen(2, klein);
        if (teken === 'keer') { a = x; b = y; uit = x * y; }
        else { a = x * y; b = y; uit = x; }
      }
      if (!r.gehad.includes(teken + a + '-' + b)) break;
    }
    // Andere antwoorden dicht in de buurt, zodat rekenen echt nodig is.
    const missers = uit <= 20 ? [-3, -2, -1, 1, 2, 3] : [-100, -10, -2, -1, 1, 2, 10, 100].concat(teken === 'keer' ? [-a, a, -b, b] : []);
    const antwoorden = [uit];
    while (antwoorden.length < keuzes) {
      const x = uit + this.kies(missers) * (antwoorden.length > 6 ? 2 : 1);
      if (x > 0 && !antwoorden.includes(x)) antwoorden.push(x);
      else if (uit < 3) antwoorden.push(...[1, 2, 3, 4, 5].filter(n => !antwoorden.includes(n)).slice(0, 1));
    }
    return { teken, a, b, uit, antwoorden: antwoorden.sort((x, y) => x - y), ding: this.kies(this.DINGEN), metPlaatjes, mis: [] };
  },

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
    this.begonnen = performance.now();
  },

  // De plaatjes om te tellen (niveau 1 t/m 5). Bij eraf zijn er een paar doorgestreept; een hint zet er nummers bij.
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
    if (!s.metPlaatjes) return;
    if (s.teken === 'min') veld.append(groep(s.a, s.b));
    else {
      veld.append(groep(s.a));
      if (s.b) veld.append(Object.assign(document.createElement('b'), { textContent: '+' }), groep(s.b, 0, s.a));
    }
  },

  ververs() {
    const r = staat.som, s = r.nu;
    $('som-vraag').textContent = !s || s.teken === 'tel' ? '' : `${s.a} ${this.TEKEN[s.teken]} ${s.b} =`;
    $('som-niveau').textContent = 'Niveau ' + (r.stand + 1);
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
      $('som-melding').textContent = 'Nog eens proberen';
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
    const s = r.nu;
    r.gehad.push(s.teken + s.a + '-' + s.b);
    r.beurt++;
    r.hint = false;
    r.nu = null;
    knop.classList.add('goed');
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
    if (staat.vanzelf && staat.somReeks >= 2 && this.niveau() < CONFIG.somNiveaus.length - 1) { staat.somNiveau++; staat.somReeks = 0; meer = ' Nu iets moeilijker.'; }
    else if (staat.vanzelf && r.fouten >= 4 && staat.somNiveau > 0) staat.somNiveau--;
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

  // Met plaatjes: er komen nummers bij. Zonder plaatjes: twee verkeerde antwoorden vallen af.
  hint() {
    const r = staat.som;
    if (!r || !r.nu || this.wacht || r.hint || staat.hintsGebruikt >= CONFIG.hintsPerSpel) return;
    r.hint = true;
    r.hints++;
    staat.hintsGebruikt++;
    if (!r.nu.metPlaatjes) {
      const fout = r.nu.antwoorden.filter(n => n !== r.nu.uit && !r.nu.mis.includes(n));
      r.nu.mis.push(...fout.slice(0, 2));
      [...$('som-antwoorden').children].forEach((k, i) => k.classList.toggle('mis', r.nu.mis.includes(r.nu.antwoorden[i])));
    }
    bewaar();
    this.teken();
    this.ververs();
  }
};
$('sommen').onclick = () => Sommen.speel();
$('som-hint').onclick = () => Sommen.hint();
$('som-stoppen').onclick = () => { Hartje.weg(); start(); };
