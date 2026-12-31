// Geheugen: het eerste SaraQuest-spel. Vier knoppen lichten na elkaar op; zij drukt ze in dezelfde volgorde na.
// Tien levels van elk 3 beurten: level 1 begint met 1 kleur, level 2 met 2, enzovoort; elke beurt komt er een bij.
const Geheugen = (() => {
  const PLATEN = ['1-amsterdam', '2-pc', '3-ps4-ps5-xbox', '4-ps1-ps2-ps3', '5-arcade'];
  // doel = lengte waarmee het level gehaald is (0 = geen einde), denktijd = seconden per druk
  const LEVELS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20].map((denktijd, n, alle) =>
    ({ plaat: PLATEN[n % PLATEN.length], start: n + 1, doel: n + 1 < alle.length ? n + 3 : 0, denktijd }));
  const TEMPO = { aan: 650, uit: 300 };     // in elk level gelijk: het gaat om onthouden, niet om snelheid
  // d = de vorm van de knop, opgemeten in de plaat (op alle platen gelijk)
  const KLEUREN = [
    { naam: 'rood', toets: 'q', toon: 310, d: 'M417 526.2Q417 510.2 401 511.3A238 238 0 0 0 190.6 710Q188.5 726 204.5 726L291.9 726Q307.9 726 311 710A123.5 123.5 0 0 1 401 621.1Q417 618.2 417 602.2Z' },
    { naam: 'blauw', toets: 'w', toon: 415, d: 'M446.5 527.2Q446.5 510.2 463.5 511.4A238 238 0 0 1 672.8 709Q675 726 658 726L573 726Q556 726 552.7 709A124 124 0 0 0 463.5 621.3Q446.5 618.2 446.5 601.2Z' },
    { naam: 'groen', toets: 'a', toon: 209, d: 'M416 960.8Q416 978.8 398 977.3A238 238 0 0 1 190.7 773Q188.9 755 206.9 755L288.5 755Q306.5 755 310.7 773A123 123 0 0 0 398 855.3Q416 858.4 416 876.4Z' },
    { naam: 'geel', toets: 's', toon: 252, d: 'M446 962.3Q446 979.3 463 978A241 241 0 0 0 674.7 771.5Q676.5 754.5 659.5 754.5L572.8 754.5Q555.8 754.5 552.2 771.5A123 123 0 0 1 463 857Q446 859.9 446 876.9Z' }
  ];

  // fase: 'klaar' (wacht op START of VERDER), 'kijken', 'drukken' of 'bezig'
  let fase = 'klaar', levelNr = 0, reeks = [], pos = 0, nieuwSpel = true, kans = true, scoreVoorBeurt = 0;
  let spel = 0;             // telt op bij elk verlaten of opnieuw: wat nog liep, stopt daarmee
  let klok = 0, audio = null;

  $('gh-bord').innerHTML = `
    <defs>
      <linearGradient id="gh-vboven" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07121b"/><stop offset="1" stop-color="#07121b" stop-opacity="0"/></linearGradient>
      <linearGradient id="gh-vrechts" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07121b" stop-opacity="0"/><stop offset="1" stop-color="#07121b"/></linearGradient>
    </defs>
    <image class="gh-plaat" width="864" height="1152"/>
    <rect id="gh-fadeboven" x="-1" y="-1" width="866" height="130" fill="url(#gh-vboven)"/>
    <rect id="gh-faderechts" x="735" y="-1" width="130" height="1154" fill="url(#gh-vrechts)"/>
    ${KLEUREN.map((k, i) => `<g class="gh-kleur" role="button" tabindex="0" aria-label="${k.naam}">
      <clipPath id="gh-c${i}"><path d="${k.d}"/></clipPath>
      <path class="gh-dof" d="${k.d}"/>
      <g class="gh-licht"><g clip-path="url(#gh-c${i})"><image class="gh-plaat" width="864" height="1152"/></g></g>
      <path class="gh-rand" d="${k.d}"/></g>`).join('')}
    <g id="gh-start" role="button" tabindex="0" aria-label="Start"><circle cx="433" cy="739" r="94" fill="#1d1e21"/>
      <text x="433" y="724" text-anchor="middle" font-size="54">Sara</text>
      <text x="433" y="770" text-anchor="middle" font-size="54">Quest</text>
      <text id="gh-starttekst" x="433" y="806" text-anchor="middle" font-size="24">START</text>
      <text id="gh-tijd" x="433" y="808" text-anchor="middle" font-size="28"></text></g>
    <text id="gh-level" x="32" y="56" font-size="38"></text>
    <text id="gh-score" x="832" y="56" text-anchor="end" font-size="38"></text>
    <text id="gh-melding" x="432" y="1086" text-anchor="middle" font-size="32" aria-live="polite"></text>
    <g id="gh-stippen"></g>`;
  const knoppen = [...document.querySelectorAll('.gh-kleur')];

  const meld = t => { $('gh-melding').textContent = t; };
  const startknop = t => { $('gh-starttekst').textContent = t; $('gh-start').setAttribute('aria-label', t || 'Bezig'); };
  const stil = () => document.hidden || [...document.querySelectorAll('.melding-venster')].some(v => !v.hidden);

  // Wachten; wat bij een verlaten spel hoort komt nooit meer terug.
  const wacht = ms => {
    const mijn = spel;
    return new Promise(r => setTimeout(() => { if (mijn === spel) r(); }, ms));
  };

  // Het beeld past zich aan het scherm aan; de knoppenschijf staat in de plaat rond (431, 758) en is 590 breed.
  function zet(id, x, y, anker, maat) {
    const t = $(id);
    t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('text-anchor', anker); t.setAttribute('font-size', maat);
  }
  function indeling() {
    if ($('geheugenscherm').hidden) return;
    const liggend = innerHeight < 560 && innerWidth / innerHeight > 1.35, staand = !liggend && innerWidth < 600;
    const vak = $('gh-bord').getBoundingClientRect(), a = vak.width / Math.max(vak.height, 1);
    let x0 = 0, y0 = 0, vb = 864, vh = 1152;
    if (liggend) {            // telefoon op zijn kant: schijf links, tekst rechts
      vh = 610; vb = vh * a; x0 = 126; y0 = 453;
      const m = (740 + x0 + vb) / 2;
      zet('gh-level', m, y0 + 105, 'middle', 46);
      zet('gh-score', m, y0 + 165, 'middle', 46);
      zet('gh-melding', m, y0 + 275, 'middle', 28);
      $('gh-stippen').setAttribute('transform', `translate(${m - 432} ${y0 + 325 - 1116})`);
    } else {
      if (staand) {           // telefoon rechtop: schijf zo breed als het scherm, zijkanten van de plaat vallen weg
        vh = Math.max(720, 610 / a); vb = vh * a; x0 = 431 - vb / 2; y0 = 1152 - vh;
      }
      const rand = staand ? 24 : 32;
      // Onder de knop "Begin" rechtsboven.
      zet('gh-level', x0 + rand, y0 + 90, 'start', 38);
      zet('gh-score', x0 + vb - rand, y0 + 90, 'end', 38);
      zet('gh-melding', 432, 1086, 'middle', 32);
      $('gh-stippen').removeAttribute('transform');
    }
    $('gh-fadeboven').style.display = y0 < 0 ? '' : 'none';
    $('gh-faderechts').style.display = liggend ? '' : 'none';
    $('gh-bord').setAttribute('viewBox', `${x0} ${y0} ${vb} ${vh}`);
  }
  addEventListener('resize', indeling);

  // Telefoons staan geluid pas toe na een tik; daarom wordt dit bij START aangeroepen.
  function geluidKlaar() {
    try {
      audio = audio || new AudioContext();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch (e) { /* geen geluid */ }
  }
  function klank(hz, ms) {
    try {
      geluidKlaar();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime, eind = t + ms / 1000;
      o.type = 'triangle'; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.22, t + .01);
      g.gain.setValueAtTime(.22, Math.max(t + .01, eind - .03));
      g.gain.linearRampToValueAtTime(0, eind);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(eind);
    } catch (e) { /* zonder geluid kan het spel gewoon door */ }
  }

  function teken() {
    const L = LEVELS[levelNr];
    for (const p of document.querySelectorAll('.gh-plaat')) p.setAttribute('href', 'plaatjes/geheugen/' + L.plaat + '.webp');
    $('gh-level').textContent = 'Level ' + (levelNr + 1);
    $('gh-score').textContent = 'Score ' + staat.score;
    $('gh-stippen').innerHTML = L.doel
      ? Array.from({ length: L.doel }, (_, k) =>
        `<circle class="gh-stip${k < reeks.length ? ' vol' : ''}" r="10" cy="1116" cx="${432 + (k - (L.doel - 1) / 2) * 34}"/>`).join('')
      : `<text x="432" y="1124" text-anchor="middle" font-size="26">Reeks: ${reeks.length}</text>`;
  }

  const uitTimers = [];
  function doof() {
    knoppen.forEach((k, i) => { clearTimeout(uitTimers[i]); k.classList.remove('aan'); });
  }
  function flits(i, ms) {
    clearTimeout(uitTimers[i]);
    knoppen[i].classList.add('aan');
    klank(KLEUREN[i].toon, ms);
    uitTimers[i] = setTimeout(() => knoppen[i].classList.remove('aan'), ms);
  }

  function stopKlok() { clearInterval(klok); $('gh-tijd').textContent = ''; }
  // De bedenktijd begint bij elke druk opnieuw en staat stil zolang er een melding over het scherm ligt.
  function startKlok() {
    stopKlok();
    const sec = staat.geheugenTijd === 'level' ? LEVELS[levelNr].denktijd : +staat.geheugenTijd;
    if (!sec) return;
    let over = sec * 1000, vorige = performance.now();
    const tik = () => {
      const nu = performance.now();
      if (!stil()) over -= nu - vorige;
      vorige = nu;
      if (over <= 0) { fout('De tijd is om.'); return; }
      $('gh-tijd').textContent = Math.ceil(over / 1000);
    };
    klok = setInterval(tik, 100);
    tik();
  }

  // Willekeurige kleur, maar nooit drie keer dezelfde achter elkaar: dat is verwarrend.
  function kleurErbij() {
    let i;
    do i = Math.floor(Math.random() * 4); while (i === reeks[reeks.length - 1] && i === reeks[reeks.length - 2]);
    reeks.push(i);
  }

  async function ronde(opnieuw) {
    fase = 'kijken';
    if (opnieuw) staat.score = scoreVoorBeurt;
    else { kleurErbij(); scoreVoorBeurt = staat.score; }
    bewaar();
    teken();
    meld('Kijk goed...');
    await wacht(1000);
    for (let n = 0; n < reeks.length; ) {
      if (stil()) {           // reeks niet missen: daarna opnieuw van voren laten zien
        while (stil()) await wacht(200);
        await wacht(700);
        n = 0;
      }
      flits(reeks[n], TEMPO.aan);
      await wacht(TEMPO.aan + TEMPO.uit);
      n = stil() ? 0 : n + 1;
    }
    pos = 0; fase = 'drukken';
    meld('Jouw beurt!');
    startKlok();
  }

  function begin() {
    if (fase !== 'klaar') return;
    geluidKlaar();
    if (nieuwSpel) { levelNr = staat.geheugenNiveau; staat.score = 0; nieuwSpel = false; }
    reeks = []; kans = true;
    while (reeks.length < LEVELS[levelNr].start - 1) kleurErbij();
    startknop('');
    ronde(false);
  }

  function druk(i) {
    if (fase !== 'drukken') return;
    if (i !== reeks[pos]) { fout('Verkeerde kleur!'); return; }
    flits(i, 220);
    staat.score += 10 * (levelNr + 1);
    bewaar();
    $('gh-score').textContent = 'Score ' + staat.score;
    if (++pos < reeks.length) { startKlok(); return; }
    stopKlok();
    if (reeks.length === LEVELS[levelNr].doel) levelGehaald(); else ronde(false);
  }

  async function levelGehaald() {
    fase = 'bezig';
    meld(`Level ${levelNr + 1} gehaald!`);
    await wacht(350);
    for (const hz of [262, 330, 392, 523]) { klank(hz, 130); await wacht(140); }
    await wacht(900);
    levelNr++; reeks = [];
    teken();
    meld('Klaar voor het volgende level?');
    startknop('VERDER');
    fase = 'klaar';
  }

  async function fout(tekst) {
    const goed = reeks[pos];
    fase = 'bezig';
    stopKlok();
    meld(`${tekst} Het was ${KLEUREN[goed].naam}.`);
    klank(140, 500);
    await wacht(700);
    knoppen[goed].classList.add('aan');
    await wacht(1500);
    knoppen[goed].classList.remove('aan');
    if (kans) {               // per level een herkansing met dezelfde reeks
      kans = false;
      meld('Geeft niet, kijk nog een keer.');
      await wacht(1800);
      ronde(true);
      return;
    }
    meld('Einde spel.');
    await wacht(1200);
    const nieuw = inRanglijst();
    bewaar();
    verlaat();
    uitslag('Het spel is afgelopen', tekst + ' Probeer het nog een keer!', nieuw);
  }

  function verlaat() {
    spel++;
    stopKlok();
    doof();
    fase = 'klaar';
    nieuwSpel = true;
  }

  function speel() {
    zoekUpdate();
    verlaat();
    levelNr = staat.geheugenNiveau; reeks = [];
    toon('geheugenscherm');
    indeling();
    teken();
    startknop('START');
    meld('Onthoud de kleuren en druk ze na');
  }

  knoppen.forEach((k, i) => k.addEventListener('pointerdown', e => { if (e.button === 0) druk(i); }));
  $('gh-start').addEventListener('click', begin);
  document.addEventListener('keydown', e => {
    if ($('geheugenscherm').hidden || e.repeat || e.ctrlKey || e.altKey || e.metaKey || stil()) return;
    const i = KLEUREN.findIndex(k => k.toets === e.key.toLowerCase());
    if (i >= 0) { druk(i); return; }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = document.activeElement, k = knoppen.indexOf(el);
    if (k >= 0 && fase === 'drukken') { e.preventDefault(); druk(k); }
    else if (!el || el.tagName !== 'BUTTON') { e.preventDefault(); begin(); }
  });

  return {
    speel,
    level: () => levelNr + 1,
    stop() { verlaat(); start(); }
  };
})();
$('geheugen').onclick = () => Geheugen.speel();
$('gh-stoppen').onclick = () => Geheugen.stop();
