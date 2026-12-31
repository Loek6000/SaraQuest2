// Instelbare waarden.
const CONFIG = {
  complimenten: ['Goed gedaan, {naam}!', 'Super, {naam}!', 'Heel goed, {naam}!', 'Knap hoor, {naam}!',
    'Geweldig, {naam}!', 'Fantastisch, {naam}!', 'Top, {naam}!', 'Wat goed van jou, {naam}!',
    'Prachtig, {naam}!', 'Bravo, {naam}!', 'Je bent een kei, {naam}!', 'Mooi zo, {naam}!'],
  versie: '5.4',
  naamInTekeningen: 'Yvonne',   // staat vast in de plaatjes; de speler heeft een eigen naam voor de score
  kleinsteVerschil: 22,           // zo groot moet een verschil op het scherm minstens zijn (in schermpunten)
  bijgewerkt: '31 december 2026 om 10:44',            // bij elke update ophogen, ook in versie.json
  credits: 10,
  doorNaMs: 3200,           // zo lang duurt het hartje na een opgeloste puzzel
  tikRustMs: 80,            // korter na elkaar telt niet (twee vingers tegelijk)
  dubbelTikMs: 400,         // nog eens op dezelfde plek binnen deze tijd telt niet
  verschillenPerRonde: 4,
  kansOpEenExtra: 0.15,    // heel soms een verschil meer
  // 4 op een rij, twintig kleine stappen: [kans dat de telefoon een winnende zet ziet, kans dat hij jou
  // tegenhoudt, kans dat hij verder zomaar wat doet, hoeveel zetten hij vooruit kijkt].
  vierNiveaus: [[.3, .1, 1, 1], [.4, .2, 1, 1], [.5, .3, 1, 1], [.6, .4, 1, 1], [.7, .5, .9, 1], [.8, .6, .8, 1],
    [.9, .7, .7, 1], [1, .75, .6, 1], [1, .85, .5, 1], [1, .9, .4, 1], [1, 1, .4, 2], [1, 1, .3, 2], [1, 1, .22, 3],
    [1, 1, .15, 3], [1, 1, .1, 4], [1, 1, .06, 4], [1, 1, .03, 5], [1, 1, 0, 5], [1, 1, 0, 6], [1, 1, 0, 7]],
  // Kamertje verhuren, per niveau: [kamers in de breedte, kans dat de telefoon een volle kamer pakt,
  // kans dat hij niets weggeeft, kans dat hij de kleinste rij weggeeft als het moet].
  kamerNiveaus: [[2, .3, 0, 0], [2, .6, .2, 0], [2, .8, .4, .3], [3, .4, .1, 0], [3, .6, .3, 0], [3, .7, .4, .2],
    [3, .85, .6, .3], [3, 1, .7, .5], [3, 1, .85, .7], [4, .7, .4, .2], [4, .85, .6, .3], [4, 1, .7, .5], [4, 1, .85, .7],
    [4, 1, .95, .85], [4, 1, 1, 1], [5, .85, .7, .4], [5, 1, .85, .6], [5, 1, .95, .8], [5, 1, 1, .9], [5, 1, 1, 1]],
  puntenKamer: 200,         // winnen; per niveau komt er 50 bij
  scorebord: 'https://spelscores-default-rtdb.europe-west1.firebasedatabase.app',   // gedeelde Yahtzee-scores
  puntenVierOp: 200,        // winnen; per niveau komt er 50 bij
  // Dammen, per niveau: [kans dat de telefoon zomaar wat doet, hoeveel zetten hij vooruit kijkt].
  // Twintig kleine stapjes: eerst steeds minder vaak zomaar wat, dan steeds een zet verder kijken.
  damNiveaus: [[1, 1], [.85, 1], [.72, 1], [.6, 1], [.5, 1], [.4, 1], [.45, 2], [.35, 2], [.27, 2], [.2, 2],
    [.25, 3], [.18, 3], [.12, 3], [.12, 4], [.07, 4], [.05, 5], [0, 5], [0, 6], [0, 7], [0, 8]],
  // Bingo, twintig niveaus: [vakjes breed, hoogste getal, speelt de telefoon mee, getrokken vakjes wijzen, volle kaart].
  bingoNiveaus: [[3, 10, false, true, false], [3, 15, false, true, false], [3, 20, false, true, false], [3, 30, false, true, false],
    [4, 30, false, true, false], [4, 40, false, true, false], [4, 50, false, true, false], [4, 50, true, true, false],
    [4, 60, true, true, false], [5, 40, true, true, false], [5, 50, true, false, false], [5, 60, true, false, false],
    [5, 75, true, false, false], [3, 40, true, false, true], [4, 40, true, false, true], [4, 50, true, false, true],
    [4, 60, true, false, true], [5, 50, true, false, true], [5, 60, true, false, true], [5, 75, true, false, true]],
  // Boter, kaas en eieren, twintig niveaus: [bordmaat, kans dat de telefoon een winnende zet ziet, kans dat hij
  // jou tegenhoudt, kans dat hij verder zomaar wat doet, hoeveel zetten hij vooruit kijkt].
  boterNiveaus: [[3, .2, 0, 1, 1], [3, .4, .15, 1, 1], [3, .6, .3, 1, 1], [3, .8, .45, 1, 1], [3, 1, .6, .9, 1],
    [3, 1, .7, .7, 2], [3, 1, .75, .6, 2], [4, .5, .1, 1, 1], [4, .7, .2, 1, 1], [4, .9, .3, .9, 1], [4, 1, .4, .8, 1],
    [5, .8, .4, .7, 1], [5, 1, .55, .55, 1], [5, 1, .7, .45, 1], [5, 1, .8, .35, 1], [5, 1, .85, .25, 2], [5, 1, .95, .15, 2],
    [5, 1, 1, .08, 3], [5, 1, 1, .03, 3], [5, 1, 1, 0, 4]],
  puntenBoter: 100,         // winnen; per niveau komt er 25 bij
  puntenBingo: 200,         // winnen; per niveau komt er 50 bij
  puntenDammen: 500,        // winnen; per niveau komt er 100 bij
  margeTabletCm: 1.5,      // tikmarge rond een verschil
  margeTelefoonCm: 0.8,
  pixelsPerCm: 60,         // CSS-pixels per centimeter op tablet en Pixel
  // Luisterspel, per niveau: wat voor vraag en hoeveel plaatjes.
  luisterNiveaus: [['naam', 4], ['naam', 5], ['naam', 6], ['naam', 8], ['lijkt', 6], ['kleur', 6], ['gebruik', 6], ['volgorde', 6]],
  beurtenPerRonde: 6,
  // Vormen, per niveau: wat voor vraag en hoeveel kaarten.
  vormNiveaus: [['zelfde', 4], ['zelfde-kleur', 6], ['naam', 6], ['naam', 8], ['kleur', 9], ['maat', 12]],
  // Sommen, per niveau: [soorten, grootste getal bij erbij en eraf, aantal antwoorden, met plaatjes].
  somNiveaus: [[['tel'], 5, 3, true], [['tel'], 10, 3, true], [['plus'], 5, 3, true], [['plus'], 10, 3, true], [['min'], 10, 3, true],
    [['plus', 'min'], 20, 4, false], [['plus', 'min'], 50, 4, false], [['plus', 'min', 'keer'], 100, 4, false],
    [['plus', 'min', 'keer', 'deel'], 500, 4, false], [['plus', 'min', 'keer', 'deel'], 5000, 4, false]],
  // Keer en delen, per niveau (vanaf niveau 8): [grootste eerste getal, grootste tweede getal].
  somTafels: { 7: [10, 5], 8: [25, 10], 9: [300, 12] },
  hintsPerSpel: 10,         // op = spel afgelopen; na Opnieuw weer vol
  ranglijstLengte: 10,     // tot 30
  puntenPerVerschil: 100,
  snel: [[5, 100], [10, 60], [20, 30]] // [binnen zoveel seconden, extra punten]
};
