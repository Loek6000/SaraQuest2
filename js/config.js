// Instelbare waarden.
const CONFIG = {
  complimenten: ['Goed gedaan, Yvonne!', 'Super, Yvonne!', 'Heel goed, Yvonne!', 'Knap hoor, Yvonne!',
    'Geweldig, Yvonne!', 'Fantastisch, Yvonne!', 'Top, Yvonne!', 'Wat goed van jou, Yvonne!',
    'Prachtig, Yvonne!', 'Bravo, Yvonne!', 'Je bent een kei, Yvonne!', 'Mooi zo, Yvonne!'],
  versie: '1.8',            // bij elke update ophogen, ook in versie.json
  credits: 10,
  doorNaMs: 3200,           // zo lang duurt het hartje na een opgeloste puzzel
  tikRustMs: 80,            // korter na elkaar telt niet (twee vingers tegelijk)
  dubbelTikMs: 400,         // nog eens op dezelfde plek binnen deze tijd telt niet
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
