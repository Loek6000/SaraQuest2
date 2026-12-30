// Woorden hardop, met vooraf gemaakte geluidsbestandjes (gereedschap/stem.py).
const Spraak = {
  zak: [], laatste: '', rij: [], klaar: {}, bezig: false,
  audio: new Audio(),

  bestand(tekst) { return tekst.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') + '.mp3'; },

  // Alles vooraf ophalen: dan klinkt het meteen, ook zonder internet.
  laad() {
    fetch('geluid/lijst.json?v=' + CONFIG.versie).then(r => r.json()).then(namen => namen.forEach(n =>
      fetch('geluid/' + n + '?v=' + CONFIG.versie).then(r => r.ok && r.blob())
        .then(b => { if (b) this.klaar[n] = URL.createObjectURL(b); })
        .catch(() => { /* dan zonder dit woord */ })
    )).catch(() => { /* zonder stem verder */ });
  },

  zeg(tekst, afbreken) {
    if (!staat.stem) return;
    if (afbreken) this.stil();                  // bij snel tikken niet achterlopen
    const url = this.klaar[this.bestand(tekst)];
    if (!url) return;
    this.rij.push(url);
    if (!this.bezig) this.volgende();
  },

  volgende() {
    const url = this.rij.shift();
    this.bezig = !!url;
    if (!url) return;
    this.audio.src = url;
    this.audio.play().catch(e => { if (e.name !== 'AbortError') this.bezig = false; });
  },

  stil() {
    this.rij = [];
    this.bezig = false;
    this.audio.pause();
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
Spraak.audio.onended = () => Spraak.volgende();
Spraak.laad();
