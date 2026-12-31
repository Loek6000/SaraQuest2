const $ = id => document.getElementById(id);
const boven = $('boven'), onder = $('onder');
let staat = Opslag.laad();
staat.stem = true;               // bij het openen staat de stem altijd aan
staat.vanzelf = true;            // niveaus gaan vanzelf omhoog; kiezen kan niet
let illustraties = [], plaat = null, hint = null, laatsteTik = 0, laatsteX = 0, laatsteY = 0, klokStart = 0;
let test = null;                 // testmodus: door de tekeningen bladeren zonder te spelen

const bewaar = () => Opslag.bewaar(staat);
// Het spel is afgelopen: geen kansen meer, of de laatste hint is gebruikt en opgevolgd.
// Alleen de spellen met kansen en hints kennen dit; elk heeft zijn eigen voorraad.
const RONDE = { spelen: 'ronde', luisteren: 'luister', sommen: 'som', vormen: 'vorm' };
const op = () => !!RONDE[staat.spel] && (staat.credits <= 0 ||
  (staat.hintsGebruikt >= CONFIG.hintsPerSpel && !(staat[RONDE[staat.spel]] && staat[RONDE[staat.spel]].hint)));
const vandaag = () => new Date().toLocaleDateString('nl-NL');

// Hoeveel er nog te gaan zijn: een groot getal dat klopt, en rood bij de laatste.
function toonNog(el, n, erachter = '') {
  el.innerHTML = n ? `Nog <b class="teller${n === 1 ? ' laatste' : ''}">${n}</b>${erachter}` : 'Klaar!';
}

function toon(scherm) {
  for (const s of document.querySelectorAll('.scherm')) s.hidden = s.id !== scherm;
  $('lava').hidden = ['spelscherm', 'luisterscherm', 'somscherm', 'vierscherm', 'damscherm', 'boterscherm', 'kamerscherm', 'yahtzeescherm', 'geheugenscherm'].includes(scherm); // tijdens het spelen een rustige achtergrond
}

/* ---------- tijd telt alleen zolang het spel in beeld is ---------- */
function klok() {
  const nu = performance.now();
  if (klokStart && staat.ronde && !staat.ronde.klaar) {
    const s = (nu - klokStart) / 1000;
    staat.ronde.tijd += s;
    staat.ronde.sinds += s;
  }
  klokStart = !document.hidden && !$('spelscherm').hidden && !test ? nu : 0;
}
document.addEventListener('visibilitychange', () => {
  klok(); bewaar();
  if (!document.hidden) zoekUpdate();
});
addEventListener('pagehide', () => { klok(); bewaar(); });

/* ---------- geluid ---------- */
let geluid = null;
function toontje(tonen) {
  try {
    geluid = geluid || new AudioContext();
    geluid.resume();
    tonen.forEach((hz, i) => {
      const o = geluid.createOscillator(), g = geluid.createGain(), t = geluid.currentTime + i * .11;
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.12, t + .02);
      g.gain.exponentialRampToValueAtTime(.001, t + .35);
      o.connect(g).connect(geluid.destination);
      o.start(t); o.stop(t + .4);
    });
  } catch (e) { /* zonder geluid verder */ }
}

function uitbarsting(x, y) {
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('span');
    s.textContent = '★';
    s.style.cssText = `position:fixed;left:${x}px;top:${y}px;color:#ffd479;font-size:22px;pointer-events:none;z-index:9`;
    document.body.appendChild(s);
    const h = i * Math.PI / 6;
    s.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 },
      { transform: `translate(${Math.cos(h) * 70}px,${Math.sin(h) * 70}px)`, opacity: 0 }],
      { duration: 700, easing: 'ease-out' }).onfinish = () => s.remove();
  }
}

// De score springt groter; bij een snelheidsbonus sprankelt het, hoe sneller hoe meer.
function vierScore(bonus, el = $('score')) {
  el.animate([{ transform: 'scale(1)' }, { transform: `scale(${bonus ? 1.45 : 1.15})` }, { transform: 'scale(1)' }],
    { duration: bonus ? 1100 : 400, easing: 'ease-out' });
  if (!bonus) return;
  const vak = el.getBoundingClientRect();
  for (let i = 0; i < bonus / 5; i++) {
    const s = document.createElement('span');
    s.className = 'sprankel';
    s.textContent = '✦';
    s.style.left = vak.left + Math.random() * (vak.width + 30) + 'px';
    s.style.top = vak.top + Math.random() * vak.height + 'px';
    document.body.appendChild(s);
    s.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 },
      { transform: 'translate(-50%,-90%) scale(1.5) rotate(90deg)', opacity: 1, offset: .5 },
      { transform: 'translate(-50%,-150%) scale(.3) rotate(180deg)', opacity: 0 }],
      { duration: 800, delay: Math.random() * 500, fill: 'backwards' }).onfinish = () => s.remove();
  }
}

/* ---------- schermen ---------- */
// Nooit een regel van de scorelijst die half achter de knoppen valt.
function pasLijst(scherm, hooguit) {
  const lijst = $(scherm).querySelector('.ranglijst');
  while (lijst.lastElementChild && (lijst.children.length > hooguit || lijst.scrollHeight > lijst.clientHeight + 1)) lijst.lastElementChild.remove();
}

function ranglijst(regels, nieuw) {
  const lijst = document.querySelector('.ranglijst');
  lijst.innerHTML = '';
  regels.forEach((r, i) => {
    const li = document.createElement('li');
    if (r === nieuw) li.className = 'nieuw';
    li.innerHTML = `<span>${i + 1}.</span><span>${r.score}</span><span>${r.datum}</span>`;
    lijst.appendChild(li);
  });
}

function start() {
  klok();
  if (!staat.naam) { naamscherm(); return; }
  $('groet').textContent = 'Dag ' + staat.naam + '!';
  toonStem();
  toon('startscherm');
  zoekUpdate();
}

// Staat er online een andere versie, dan komt er een melding over het scherm heen.
// Na "Later" blijft de knop "Nieuwe versie" staan en komt de melding na vijf minuten terug.
let uitgesteldTot = 0;
function zoekUpdate() {
  $('versie').innerHTML = `versie ${CONFIG.versie} · ${CONFIG.bijgewerkt} · <span class="handtekening">Loek K.</span>`;
  fetch('versie.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json())
    .then(v => {
      const oud = v.versie !== CONFIG.versie;
      for (const knop of document.querySelectorAll('.nieuwe-versie')) knop.hidden = !oud;
      $('update-melding').hidden = !oud || Date.now() < uitgesteldTot;
    })
    .catch(() => { /* geen internet */ });
}

// Maakt beide tekeningen zo groot als past, zonder bijsnijden.
function pasMaat() {
  const vak = $('tekeningen');
  if (!vak.clientHeight) return;
  const vorm = boven.width / boven.height;
  const b = Math.floor(Math.min(vak.clientWidth, (vak.clientHeight - 8) / 2 * vorm));
  for (const c of [boven, onder]) { c.style.width = b + 'px'; c.style.height = Math.floor(b / vorm) + 'px'; }
}
new ResizeObserver(pasMaat).observe($('tekeningen'));

async function speel() {
  if (op()) return einde();
  zoekUpdate();
  // Een bewaarde ronde van een tekening die uit het spel is gehaald, vervalt.
  if (staat.ronde && !illustraties.includes(staat.ronde.id)) staat.ronde = null;
  // Regel voor alle spellen: wat er nieuw bij is gekomen, ziet ze als eerste.
  const rij = illustraties.slice().reverse();                  // nieuwste vooraan
  if (staat.ronde && !staat.gezien.includes(staat.ronde.id)) staat.gezien.push(staat.ronde.id);
  const nieuw = rij.find(i => !staat.gezien.includes(i));
  // Een halve puzzel wijkt alleen als er sinds het begin ervan tekeningen bij zijn gekomen.
  if (nieuw && staat.ronde && staat.ronde.aantal !== illustraties.length) staat.ronde = null;
  const id = staat.ronde ? staat.ronde.id : nieuw || rij[staat.volgende % rij.length];
  if (!staat.gezien.includes(id)) staat.gezien.push(id);
  if (!plaat || plaat.id !== id) plaat = await Verschillen.laad(id);
  // Een bewaarde ronde met een onderdeel dat niet meer bestaat, begint opnieuw.
  if (staat.ronde && ((!plaat.punten.vast && staat.ronde.weg.length > staat.verschillen + 1) ||
      !staat.ronde.weg.every(n => Verschillen.deel(plaat, n)))) staat.ronde = null;
  if (!staat.ronde) {
    const eerder = staat.gebruikt[id] || [];
    const aantal = staat.verschillen + (Math.random() < CONFIG.kansOpEenExtra ? 1 : 0);
    // Bij een kant-en-klaar paar zoek je alles wat erin verschilt.
    const weg = plaat.punten.vast ? plaat.punten.onderdelen.map(o => o.naam)
      : Verschillen.kies(plaat.punten.onderdelen, eerder, aantal, plaat.punten.breedte);
    staat.gebruikt[id] = eerder.concat([weg]).slice(-30);
    staat.ronde = { id, aantal: illustraties.length, weg, gevonden: [], tijd: 0, sinds: 0, fouten: 0, hints: 0, klaar: false };
    bewaar();
  }
  hint = staat.ronde.hint || null;
  toon('spelscherm');
  klok();
  $('melding').textContent = staat.ronde.klaar ? 'Alles gevonden!' : '';
  ververs();
  pasMaat();
  if (staat.ronde.klaar) straksVerder();
  if (hint) requestAnimationFrame(beweeg);
}

// Tijdens een hint wipt de pijl.
function beweeg(nu) {
  if (!hint || !staat.ronde || $('spelscherm').hidden) return;
  Verschillen.teken(plaat, staat.ronde, boven, onder, staat.naam, hint, nu);
  requestAnimationFrame(beweeg);
}

function ververs() {
  const r = staat.ronde;
  Verschillen.teken(plaat, r, boven, onder, staat.naam, hint);
  $('score').textContent = 'Score ' + staat.score;
  const nog = r.weg.length - r.gevonden.length;
  toonNog($('nog'), nog, ' te vinden');
  $('gevonden').textContent = '✔'.repeat(r.gevonden.length) + '○'.repeat(r.weg.length - r.gevonden.length);
  $('credits').textContent = '●'.repeat(staat.credits) + '○'.repeat(Math.max(CONFIG.credits - staat.credits, 0));
  const over = Math.max(CONFIG.hintsPerSpel - staat.hintsGebruikt, 0);
  $('hints-over').textContent = over;
  $('hint').hidden = r.klaar;
}

/* ---------- tikken ---------- */
function tik(e) {
  e.preventDefault();
  const r = staat.ronde, nu = performance.now();
  // Twee aanrakingen tegelijk of vlak na elkaar tellen als één tik.
  if (test || !e.isPrimary || !r || r.klaar || op() || nu - laatsteTik < CONFIG.tikRustMs) return;
  // Dubbeltikken op dezelfde plek kost geen tweede kans; elders tikken mag meteen.
  if (nu - laatsteTik < CONFIG.dubbelTikMs && Math.hypot(e.clientX - laatsteX, e.clientY - laatsteY) < 30) return;
  laatsteTik = nu;
  laatsteX = e.clientX;
  laatsteY = e.clientY;
  klok();
  const vak = e.currentTarget.getBoundingClientRect();
  const schaal = e.currentTarget.width / vak.width;
  const cm = Math.min(innerWidth, innerHeight) >= 600 ? CONFIG.margeTabletCm : CONFIG.margeTelefoonCm;
  const uit = Verschillen.tik(plaat, r, (e.clientX - vak.left) * schaal, (e.clientY - vak.top) * schaal,
    cm * CONFIG.pixelsPerCm * schaal);

  if (uit.naam) {
    const snel = CONFIG.snel.find(s => r.sinds <= s[0]);
    const punten = CONFIG.puntenPerVerschil + (snel ? snel[1] : 0);
    staat.score += punten;
    r.gevonden.push(uit.naam);
    r.sinds = 0;
    if (hint === uit.naam) hint = r.hint = null;
    const woord = Verschillen.deel(plaat, uit.naam).woord;
    Spraak.zeg(woord, true);
    $('melding').textContent = woord[0].toUpperCase() + woord.slice(1) + '! +' + punten;
    uitbarsting(e.clientX, e.clientY);
    toontje([660, 880]);
    vierScore(snel ? snel[1] : 0);
    if (r.gevonden.length === r.weg.length) klaar();
  } else if (uit.extra !== undefined) {
    staat.score += CONFIG.puntenPerVerschil;
    (r.extra = r.extra || []).push(uit.extra);
    $('melding').textContent = 'Extra! +' + CONFIG.puntenPerVerschil;
    uitbarsting(e.clientX, e.clientY);
    toontje([660, 880]);
    vierScore(0);
  } else if (uit.mis) {
    staat.credits--;
    r.fouten++;
    $('melding').textContent = 'Kijk nog eens';
    toontje([220]);
  }
  bewaar();
  ververs();
  if (op()) setTimeout(() => { if (op()) einde(); }, r.klaar ? CONFIG.doorNaMs : 900);
}

function klaar() {
  const r = staat.ronde;
  r.klaar = true;
  const oud = staat.records[r.id];
  const record = oud !== undefined && r.tijd < oud;
  if (oud === undefined || r.tijd < oud) staat.records[r.id] = r.tijd;
  const sterren = 1 + (r.fouten === 0) + (r.hints === 0);
  staat.sterren += sterren;
  $('melding').textContent = (record ? 'Nieuw record! ' : 'Alles gevonden! ') + '★'.repeat(sterren);
  toontje([523, 659, 784, 1047]);
  straksVerder();
}

// Na een afgeronde puzzel vanzelf naar de volgende. Niet als ze intussen op Stoppen drukte
// of als het spel afgelopen is (dan komt het eindscherm).
function straksVerder() {
  const r = staat.ronde;
  const tekst = Spraak.compliment().replace('{naam}', staat.naam);
  Hartje.toon(CONFIG.doorNaMs, tekst);
  setTimeout(() => {
    if (staat.ronde !== r || $('spelscherm').hidden || op()) return;
    staat.volgende++;
    staat.ronde = null;
    speel();
  }, CONFIG.doorNaMs);
}

// Geen kansen of hints meer in dit spel: de score gaat in de ranglijst en de voorraad is weer vol.
function einde() {
  const reden = (staat.credits <= 0 ? 'Al je kansen zijn op.' : 'Al je hints zijn op.') + ' Probeer het nog een keer!';
  const ronde = RONDE[staat.spel];
  hint = null;
  if (ronde === 'ronde' && staat.ronde) staat.volgende++;
  staat[ronde] = null;
  inRanglijst();
  staat.credits = CONFIG.credits;
  staat.hintsGebruikt = 0;
  bewaar();
  uitslag('Het spel is afgelopen', reden, dezeKeer);
}

/* ---------- testmodus ---------- */
// Aan of uit: drie keer op het versienummer tikken.
let versieTikken = [];
$('versie').onclick = () => {
  versieTikken = versieTikken.filter(t => performance.now() - t < 1500).concat(performance.now());
  if (versieTikken.length < 3) return;
  versieTikken = [];
  $('test-knop').hidden = !$('test-knop').hidden;
};
async function toonTest(nr, alles) {
  const id = illustraties[(nr + illustraties.length) % illustraties.length];
  plaat = await Verschillen.laad(id);
  const delen = plaat.punten.onderdelen;
  const weg = alles || plaat.punten.vast ? delen.map(d => d.naam) : Verschillen.kies(delen, [], staat.verschillen);
  test = { nr: illustraties.indexOf(id), alles: !!alles };
  toon('spelscherm');
  $('strook').hidden = true;
  $('teststrook').hidden = false;
  $('nog').textContent = 'Test: plaatje ' + (test.nr + 1) + ' van ' + illustraties.length;
  $('test-info').textContent = alles ? 'Alle ' + weg.length + ' dingen zijn onderaan weg.' : 'Weg: ' + weg.join(', ');
  $('test-alles').textContent = alles ? 'Gewoon' : 'Alles';
  // Groene ringen om de verschillen; bij "Alles" zonder ringen, om de lege plekken goed te zien.
  Verschillen.teken(plaat, { weg, gevonden: alles ? [] : weg }, boven, onder, staat.naam);
  pasMaat();
}
function stopTest() {
  test = null;
  $('strook').hidden = false;
  $('teststrook').hidden = true;
  plaat = null;
  start();
}
$('test-knop').onclick = () => toonTest(illustraties.length - 1);
$('test-volgende').onclick = () => toonTest(test.nr + 1);
$('test-vorige').onclick = () => toonTest(test.nr - 1);
$('test-andere').onclick = () => toonTest(test.nr);
$('test-alles').onclick = () => toonTest(test.nr, !test.alles);
$('test-stop').onclick = stopTest;

// Haalde de telefoon bij het openen ongemerkt een nieuwe versie op, dan wordt dat ook gemeld.
function meldBijgewerkt() {
  let vorige = null;
  try {
    vorige = localStorage.getItem('saraquest.versie');
    localStorage.setItem('saraquest.versie', CONFIG.versie);
  } catch (e) { return; }
  if (vorige === CONFIG.versie || !staat.naam) return;
  $('bijgewerkt-versie').innerHTML = `Nu versie ${CONFIG.versie}<br>${CONFIG.bijgewerkt}<br><span class="handtekening">Loek K.</span>`;
  $('bijgewerkt-melding').hidden = false;
}
$('bijgewerkt-ok').onclick = () => { $('bijgewerkt-melding').hidden = true; };

/* ---------- knoppen ---------- */
boven.addEventListener('pointerdown', tik);
onder.addEventListener('pointerdown', tik);
addEventListener('contextmenu', e => e.preventDefault());

// Elke speler heeft een eigen score, ranglijst en puzzel; wie al eens speelde, kan op de naam tikken.
function naamscherm() {
  $('naam').value = '';
  $('spelers').replaceChildren(...Opslag.spelers(staat).map(n => {
    const knop = document.createElement('button');
    knop.textContent = n;
    knop.onclick = () => kies(n);
    return knop;
  }));
  toon('naamscherm');
}
function kies(naam) {
  Opslag.wissel(staat, naam);
  bewaar();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  start();
}
$('naam-klaar').onclick = () => {
  const naam = $('naam').value.trim();
  if (naam) kies(naam[0].toUpperCase() + naam.slice(1));
};
$('andere-speler').onclick = naamscherm;
$('spelen').onclick = speel;
function toonStem() {
  $('stem').textContent = staat.stem ? '🔊 Stem aan' : '🔇 Stem uit';
  $('stem').setAttribute('aria-pressed', staat.stem);
}
$('stem').onclick = () => {
  staat.stem = !staat.stem;
  bewaar();
  toonStem();
  if (staat.stem) Spraak.zeg('Stem aan', true);
  else Spraak.stil();
};
const vernieuw = () => { klok(); bewaar(); location.reload(); };
for (const knop of document.querySelectorAll('.nieuwe-versie')) knop.onclick = vernieuw;
$('update-nu').onclick = vernieuw;
$('update-later').onclick = () => { uitgesteldTot = Date.now() + 300000; $('update-melding').hidden = true; };
// Ook als ze lang doorspeelt of het spel open laat staan.
setInterval(() => { if (!document.hidden) zoekUpdate(); }, 20000);
$('stoppen').onclick = () => {
  Hartje.weg();
  klok();
  if (staat.ronde && staat.ronde.klaar) { staat.volgende++; staat.ronde = null; }
  bewaar();
  start();
};
$('hint').onclick = () => {
  const r = staat.ronde;
  if (!r || r.klaar || hint) return;
  if (staat.hintsGebruikt >= CONFIG.hintsPerSpel) return;
  const open = r.weg.filter(n => !r.gevonden.includes(n));
  hint = open[Math.floor(Math.random() * open.length)];
  r.hint = hint;
  Spraak.zeg(Verschillen.deel(plaat, hint).woord, true);
  staat.hintsGebruikt++;
  r.hints++;
  const af = Math.min(staat.score, CONFIG.puntenPerHint);
  staat.score -= af;
  $('melding').textContent = af ? 'Hint: −' + af : '';
  bewaar();
  ververs();
  requestAnimationFrame(beweeg);
};

// Fonkelingen over de lava.
for (let i = 0; i < 28; i++) {
  const f = document.createElement('b');
  f.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;font-size:${10 + Math.random() * 18}px;` +
    `animation-duration:${2 + Math.random() * 3}s;animation-delay:${-Math.random() * 5}s`;
  f.textContent = '✦';
  $('lava').appendChild(f);
}

addEventListener('DOMContentLoaded', () => fetch('illustraties/manifest.json?v=' + CONFIG.versie).then(r => r.json()).then(m => {
  illustraties = m.illustraties;   // volgorde van toevoegen: nieuwe komen achteraan
  return Promise.all([Luisteren.laad(), Vormen.laad()]).then(start).then(meldBijgewerkt);
}));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
