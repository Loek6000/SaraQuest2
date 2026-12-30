// Instelbare waarden.
const CONFIG = {
  versie: '1.4',            // bij elke update ophogen, ook in versie.json
  credits: 10,
  doorNaMs: 1200,           // zo lang blijft een afgeronde puzzel staan
  verschillenPerRonde: 4,
  kansOpVijf: 0.15,        // heel soms een verschil meer
  margeTabletCm: 1.5,      // tikmarge rond een verschil
  margeTelefoonCm: 0.8,
  pixelsPerCm: 60,         // CSS-pixels per centimeter op tablet en Pixel
  hintsPerSpel: 10,         // op = spel afgelopen; na Opnieuw weer vol
  ranglijstLengte: 10,     // tot 30
  puntenPerVerschil: 100,
  snel: [[5, 100], [10, 60], [20, 30]] // [binnen zoveel seconden, extra punten]
};
