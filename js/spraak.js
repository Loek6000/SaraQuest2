// Woorden hardop, met de ingebouwde stem van het toestel. Zonder stem gaat het spel gewoon door.
const Spraak = {
  zak: [], laatste: '',

  zeg(tekst, afbreken) {
    if (!window.speechSynthesis || !staat.stem) return;
    if (afbreken) speechSynthesis.cancel();     // bij snel tikken niet achterlopen
    const u = new SpeechSynthesisUtterance(tekst);
    u.lang = 'nl-NL';
    u.rate = .9;
    const stem = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-') === 'nl-NL');
    if (stem) u.voice = stem;
    speechSynthesis.speak(u);
  },

  // Elke keer een ander compliment; pas als ze allemaal geweest zijn, beginnen ze opnieuw.
  compliment() {
    if (!this.zak.length) {
      this.zak = CONFIG.complimenten.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
      if (this.zak[this.zak.length - 1] === this.laatste) this.zak.reverse();
    }
    this.laatste = this.zak.pop();
    return this.laatste;
  }
};
if (window.speechSynthesis) speechSynthesis.getVoices();   // alvast laden
