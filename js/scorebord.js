// Het gedeelde scorebord van Yahtzee (Firebase): elk vol scorebriefje gaat erheen, met naam en datum.
// Zonder internet blijft een score wachten tot een volgende keer.
const Scorebord = {
  bezig: false,

  zetKlaar(score) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    staat.teVersturen.push({ id, naam: staat.naam.slice(0, 20), score, datum: vandaag() });
    bewaar();
    this.verstuur();
    return id;
  },

  adres(pad) { return CONFIG.scorebord + '/yahtzee' + pad + '.json'; },

  async verstuur() {
    if (this.bezig) return;
    this.bezig = true;
    try {
      while (staat.teVersturen.length) {
        const { id, ...regel } = staat.teVersturen[0];
        const antwoord = await fetch(this.adres('/' + id), { method: 'PUT', body: JSON.stringify(regel) });
        // Geweigerd (4xx) betekent: staat er al, of klopt niet. Nog eens proberen helpt dan niet.
        if (antwoord.status >= 500) break;
        staat.teVersturen.shift();
        bewaar();
      }
    } catch (e) { /* geen internet: later nog eens */ }
    this.bezig = false;
  },

  // Vervangt op het ranglijstscherm de eigen lijst door het gedeelde bord. Lukt dat niet, dan blijft de eigen lijst staan.
  async toon(eigen) {
    try {
      await this.verstuur();
      const antwoord = await fetch(this.adres(''), { cache: 'no-store' });
      if (!antwoord.ok) return;
      const alle = Object.entries(await antwoord.json() || {}).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.score - a.score);
      if (!alle.length || $('eindscherm').hidden || staat.spel !== 'yahtzee') return;
      // Namen komen van internet: alleen als tekst neerzetten.
      document.querySelector('.ranglijst').replaceChildren(...alle.slice(0, CONFIG.ranglijstLengte).map((r, i) => {
        const li = document.createElement('li');
        if (r.id === eigen) li.className = 'nieuw';
        li.append(...[i + 1 + '.', r.naam, r.score, r.datum].map(t => Object.assign(document.createElement('span'), { textContent: t })));
        return li;
      }));
      const plek = alle.findIndex(r => r.id === eigen);
      $('eind-plek').textContent = plek >= 0 ? `Plek ${plek + 1} van iedereen!` : 'Scores van iedereen';
      pasLijst('eindscherm', CONFIG.ranglijstLengte);
    } catch (e) { /* geen internet */ }
  }
};
addEventListener('online', () => Scorebord.verstuur());
addEventListener('DOMContentLoaded', () => Scorebord.verstuur());
