// Alles staat onder één vaste naam. Deze naam nooit wijzigen.
const Opslag = {
  SLEUTEL: 'saraquest.v1',
  standaard() {
    return {
      naam: '', score: 0, credits: CONFIG.credits, sterren: 0, ranglijst: [],
      volgende: 0,        // plek in de reeks illustraties
      stem: true,         // woorden en complimenten hardop
      gezien: [],         // wat al eens voorgeschoteld is; nieuw gaat voor
      ronde: null,        // lopende puzzel
      gebruikt: {},       // per illustratie: eerder gekozen combinaties
      records: {},        // per illustratie: beste tijd in seconden
      hintsGebruikt: 0
    };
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
