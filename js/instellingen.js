// Instellingen: een paar keuzes per spel, en van speler wisselen. Niveaus gaan vanzelf.
const Instellingen = {
  AANTALLEN: [0, 4, 5, 6, 7, 8, 9, 10, 12],

  // Per regel: naam, mogelijke waarden, hoe de waarde heet, en wat er opnieuw begint als hij verandert.
  regels() {
    return [
      ['Geheugen: bedenktijd', ['level', 10, 15, 20, 30, 60, 0],
        v => v === 'level' ? 'per level' : v ? v + ' seconden' : 'onbeperkt', 'geheugenTijd', 'geheugen'],
      ['Sommen', CONFIG.somNiveaus.map((_, i) => i), v => 'niveau ' + (v + 1), 'somNiveau', 'som'],
      ['Verschillen zoeken', [3, 4, 5, 6], v => v + ' verschillen', 'verschillen', 'ronde'],
      ['Aantal vormen', this.AANTALLEN, v => v ? v + ' figuren' : 'volgt niveau', 'vormAantal', 'vorm']
    ];
  },

  open() {
    toon('instelscherm');
    this.teken();
  },

  teken() {
    const rijen = this.regels().map(([naam, waarden, heet, sleutel, ronde]) => {
      const rij = document.createElement('div');
      rij.className = 'instel';
      const nu = Math.max(waarden.indexOf(staat[sleutel]), 0);
      const knop = (teken, stap) => {
        const k = document.createElement('button');
        k.textContent = teken;
        k.setAttribute('aria-label', naam + (stap > 0 ? ' moeilijker' : ' makkelijker'));
        k.disabled = nu + stap < 0 || nu + stap >= waarden.length;
        k.onclick = () => {
          staat[sleutel] = waarden[nu + stap];
          staat[ronde] = null;                // met de nieuwe instelling opnieuw beginnen
          staat.reeks = staat.somReeks = staat.vormReeks = 0;
          bewaar();
          this.teken();
        };
        return k;
      };
      const midden = document.createElement('p');
      midden.innerHTML = `<span>${naam}</span><strong>${heet(waarden[nu])}</strong>`;
      rij.append(knop('−', -1), midden, knop('+', 1));
      return rij;
    });
    $('instellingen').replaceChildren(...rijen);
  }
};
$('opties').onclick = () => Instellingen.open();
$('instel-klaar').onclick = start;
