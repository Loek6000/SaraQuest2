// Alles staat onder één vaste naam. Deze naam nooit wijzigen.
const Opslag = {
  SLEUTEL: 'saraquest.v1',
  standaard() {
    return {
      spelers: {},        // de gegevens van de andere spelers, per naam
      naam: '', score: 0, credits: CONFIG.credits, sterren: 0,
      spel: '',           // het spel dat open is (of het laatst open was); score, credits en hints horen daarbij
      kansen: {},         // per ander spel: [credits, gebruikte hints]
      ranglijsten: {},    // per spel de beste keren
      ranglijst: [],      // de oude gezamenlijke lijst; niet meer in beeld
      volgende: 0,        // plek in de reeks illustraties
      stats: {},          // per spel voor de gezamenlijke ranglijst: score, niveau, keer, seconden
      gedeeld: {},        // wat daarvan al verstuurd is
      toestel: '',        // onzichtbaar nummer: twee mensen met dezelfde naam blijven zo apart
      teVersturen: [],    // Yahtzee-scores die nog naar het gedeelde bord moeten
      stem: true,         // woorden en complimenten hardop
      gezien: [],         // wat al eens voorgeschoteld is; nieuw gaat voor
      ronde: null,        // lopende puzzel
      luister: null,      // lopende ronde van het luisterspel
      niveau: 0, reeks: 0, // luisterspel: moeilijkheid, en goede rondes op rij
      gehoord: [],        // luisterspel: wat al eens gevraagd is; nieuw gaat voor
      som: null, somNiveau: 0, somReeks: 0,
      vorm: null, vormNiveau: 0, vormReeks: 0, vormAantal: 0,
      vier: null, vierNiveau: 0, vierReeks: 0, vierGewonnen: 0, vierVerloren: 0,
      dam: null, damNiveau: 0, damReeks: 0,
      boter: null, boterNiveau: 0, boterReeks: 0, boterBegin: 1,
      yahtzee: null, yahtzeeBeste: 0,
      kamer: null, kamerNiveau: 0, kamerReeks: 0, kamerBegin: 1,
      geheugenNiveau: 0,  // level waarop het geheugenspel begint
      geheugenTijd: 'level', // bedenktijd per druk: 'level', seconden, of 0 voor onbeperkt
      verschillen: 4, vanzelf: true,
      gebruikt: {},       // per illustratie: eerder gekozen combinaties
      records: {},        // per illustratie: beste tijd in seconden
      hintsGebruikt: 0
    };
  },
  // Wat van één speler is; de stem geldt voor iedereen.
  eigen() { return Object.keys(this.standaard()).filter(k => !['naam', 'spelers', 'stem', 'teVersturen', 'toestel'].includes(k)); },
  spelers(staat) { return [staat.naam, ...Object.keys(staat.spelers)].filter(Boolean); },
  wissel(staat, naam) {
    const gelijk = n => n.toLowerCase() === naam.toLowerCase();
    if (staat.naam && gelijk(staat.naam)) return;
    if (staat.naam) staat.spelers[staat.naam] = Object.fromEntries(this.eigen().map(k => [k, staat[k]]));
    const bekend = Object.keys(staat.spelers).find(gelijk);
    const nieuw = this.standaard();
    Object.assign(staat, Object.fromEntries(this.eigen().map(k => [k, nieuw[k]])), staat.spelers[bekend],
      { naam: bekend || naam });
    delete staat.spelers[bekend];
  },
  laad() {
    try {
      return Object.assign(this.standaard(), JSON.parse(localStorage.getItem(this.SLEUTEL)) || {});
    } catch (e) {
      return this.standaard();
    }
  },
  bewaar(staat) {
    try { localStorage.setItem(this.SLEUTEL, JSON.stringify(staat)); } catch (e) { /* geen ruimte */ }
  }
};
