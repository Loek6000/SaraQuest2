// De beginpagina en de spellen: elk spel heeft een eigen score, ranglijst en eigen kansen en hints.
// Een keer spelen loopt van openen tot "Stoppen" (of tot het spel afgelopen is).

// Per knop op de beginpagina: naam, scherm, hoe het spel start, wat er bij "helemaal opnieuw"
// teruggaat naar het begin, en welke uitleg daarbij hoort.
const NIVEAU1 = 'Je begint weer bij niveau 1.';
const SPELLEN = {
  geheugen: { naam: 'Geheugen', scherm: 'geheugenscherm', speel: () => Geheugen.speel(),
    sleutels: [], uitleg: 'Je begint weer bij level 1.' },
  spelen: { naam: 'Zoek de verschillen', scherm: 'spelscherm', speel: () => { plaat = null; speel(); },
    sleutels: ['ronde', 'volgende', 'gezien', 'gebruikt', 'verschillen'], uitleg: 'Je begint weer bij het eerste plaatje.' },
  luisteren: { naam: 'Luisteren', scherm: 'luisterscherm', speel: () => Luisteren.speel(),
    sleutels: ['luister', 'niveau', 'reeks', 'gehoord'], uitleg: NIVEAU1 },
  sommen: { naam: 'Sommen', scherm: 'somscherm', speel: () => Sommen.speel(),
    sleutels: ['som', 'somNiveau', 'somReeks'], uitleg: NIVEAU1 },
  vormen: { naam: 'Vormen', scherm: 'luisterscherm', speel: () => Vormen.speel(),
    sleutels: ['vorm', 'vormNiveau', 'vormReeks', 'vormAantal'], uitleg: NIVEAU1 },
  vierop: { naam: '4 op een rij', scherm: 'vierscherm', speel: () => VierOp.speel(),
    sleutels: ['vier', 'vierNiveau', 'vierReeks', 'vierGewonnen', 'vierVerloren'], uitleg: 'Je begint weer bij niveau 1, met stand 0 - 0.' },
  dammen: { naam: 'Dammen', scherm: 'damscherm', speel: () => Dammen.speel(),
    sleutels: ['dam', 'damNiveau', 'damReeks'], uitleg: NIVEAU1 },
  boter: { naam: 'Boter, kaas en eieren', scherm: 'boterscherm', speel: () => Boter.speel(),
    sleutels: ['boter', 'boterNiveau', 'boterReeks', 'boterBegin'], uitleg: NIVEAU1 },
  kamertje: { naam: 'Kamertje verhuren', scherm: 'kamerscherm', speel: () => Kamertje.speel(),
    sleutels: ['kamer', 'kamerNiveau', 'kamerReeks', 'kamerBegin'], uitleg: NIVEAU1 },
  yahtzee: { naam: 'Yahtzee', scherm: 'yahtzeescherm', speel: () => Yahtzee.speel(),
    sleutels: ['yahtzee'], uitleg: 'Je punten gaan in de ranglijst en je krijgt een leeg scorebriefje.' }
};

let dezeKeer = null;          // de regel die deze keer in de ranglijst kwam

// Zet de score van nu in de ranglijst van dit spel en begin weer bij nul.
function inRanglijst() {
  const score = staat.score;
  staat.score = 0;
  if (score <= 0 || !SPELLEN[staat.spel]) return null;
  const nieuw = { score, datum: vandaag() };
  const lijst = (staat.ranglijsten[staat.spel] || []).concat(nieuw).sort((a, b) => b.score - a.score);
  staat.ranglijsten[staat.spel] = lijst.slice(0, CONFIG.ranglijstLengte);
  return (dezeKeer = nieuw);
}

// Kansen en hints horen bij het spel: bewaar die van het vorige en haal die van dit spel op.
function openSpel(id) {
  inRanglijst();                      // bleef er iets staan omdat het spel zomaar dichtging
  if (SPELLEN[staat.spel]) staat.kansen[staat.spel] = [staat.credits, staat.hintsGebruikt];
  staat.spel = id;
  [staat.credits, staat.hintsGebruikt] = staat.kansen[id] || [CONFIG.credits, 0];
  dezeKeer = null;
  bewaar();
  SPELLEN[id].speel();
}

// Het scherm na het spelen: wat ze nu haalde en de ranglijst van dit spel.
function uitslag(titel, reden, nieuw) {
  const lijst = staat.ranglijsten[staat.spel] || [];
  const plek = lijst.indexOf(nieuw);
  $('terug-spel').hidden = true;
  $('opnieuw').hidden = false;
  $('eind-titel').textContent = titel;
  $('eind-spel').textContent = SPELLEN[staat.spel].naam;
  $('eind-reden').textContent = reden;
  $('eind-score').textContent = nieuw ? nieuw.score : '';
  $('eind-score').hidden = !nieuw;
  $('eind-plek').textContent = plek >= 0 ? `Plek ${plek + 1} in de ranglijst!` : '';
  ranglijst(lijst, nieuw);
  toon('eindscherm');
  pasLijst('eindscherm', 10);
  if (staat.spel === 'yahtzee') Scorebord.toon(Yahtzee.gedeeld);
}

// Na "Stoppen" of "Menu". Deze keer niets gehaald: dan gewoon de beginpagina.
function naSpel() {
  const nieuw = inRanglijst();
  bewaar();
  // Bij Yahtzee staat een vol briefje al in de ranglijst: dan de scores van iedereen.
  if (staat.spel === 'yahtzee') { if (dezeKeer) uitslag('Goed gespeeld!', '', dezeKeer); return; }
  if (!nieuw) return;
  uitslag('Goed gespeeld!', '', nieuw);
  // Per ongeluk op Menu? Terug naar de partij, met de punten. Geheugen begint altijd van voren.
  if (staat.spel === 'geheugen') return;
  $('terug-spel').hidden = false;
  $('opnieuw').hidden = true;
  $('terug-spel').onclick = () => {
    const lijst = staat.ranglijsten[staat.spel], plek = lijst.indexOf(nieuw);
    if (plek >= 0) lijst.splice(plek, 1);
    staat.score = nieuw.score;
    dezeKeer = null;
    bewaar();
    SPELLEN[staat.spel].speel();
  };
}

/* ---------- helemaal opnieuw ---------- */
// Anders dan "Opnieuw", dat alleen een nieuwe partij op hetzelfde niveau begint.
// De ranglijsten en de records blijven altijd.
const VanVoren = {
  doen: null,

  zet(sleutels) {
    const begin = Opslag.standaard();
    for (const k of sleutels) staat[k] = begin[k];
  },

  vraag(titel, uitleg, doen) {
    this.doen = doen;
    $('van-voren-titel').textContent = titel;
    $('van-voren-uitleg').textContent = uitleg;
    $('van-voren-melding').hidden = false;
  },

  dicht() {
    this.doen = null;
    $('van-voren-melding').hidden = true;
  },

  spel() {
    if (test) return;
    const s = SPELLEN[staat.spel];
    this.vraag(s.naam + ' helemaal opnieuw?', s.uitleg, () => {
      Hartje.weg();
      klok();
      inRanglijst();                                   // de score van nu gaat niet verloren
      if (staat.spel === 'yahtzee') Yahtzee.rondAf();
      this.zet(s.sleutels.concat('credits', 'hintsGebruikt'));
      dezeKeer = null;
      bewaar();
      s.speel();
    });
  },

  alles() {
    this.vraag('Alles helemaal opnieuw?', 'Elk spel begint weer bij het begin. De ranglijsten blijven.', () => {
      inRanglijst();
      Yahtzee.rondAf();
      this.zet(Opslag.eigen().filter(k => !['ranglijst', 'ranglijsten', 'records', 'yahtzeeBeste', 'stats', 'gedeeld'].includes(k)));
      plaat = null;
      bewaar();
      start();
    });
  }
};

for (const [id, s] of Object.entries(SPELLEN)) $(id).onclick = () => openSpel(id);
for (const id of ['stoppen', 'luister-stoppen', 'som-stoppen', 'vier-stoppen', 'dam-stoppen', 'boter-stoppen', 'kamer-stoppen', 'yz-stoppen', 'gh-stoppen']) {
  const stop = $(id).onclick;
  $(id).onclick = e => { stop(e); naSpel(); };
}
for (const scherm of new Set(Object.values(SPELLEN).map(s => s.scherm))) {
  if (scherm === 'vierscherm' || scherm === 'spelscherm' || scherm === 'somscherm') continue;   // daar niet nodig
  const knop = document.createElement('button');
  knop.className = 'stil van-voren';
  knop.textContent = '⏮ Begin';
  knop.setAttribute('aria-label', 'dit spel helemaal opnieuw beginnen');
  knop.onclick = () => VanVoren.spel();
  $(scherm).appendChild(knop);
}
$('opnieuw').onclick = () => openSpel(staat.spel);
$('naar-spellen').onclick = start;
$('eind-begin').onclick = () => VanVoren.spel();
$('alles-opnieuw').onclick = () => VanVoren.alles();
$('van-voren-ja').onclick = () => { const doen = VanVoren.doen; VanVoren.dicht(); if (doen) doen(); };
$('van-voren-nee').onclick = () => VanVoren.dicht();
