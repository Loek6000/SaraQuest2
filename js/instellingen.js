// Instellingen: per spel zelf de moeilijkheid kiezen, en van speler wisselen.
const Instellingen = {
  AANTALLEN: [0, 4, 5, 6, 7, 8, 9, 10, 12],

  // Per regel: naam, mogelijke waarden, hoe de waarde heet, en wat er opnieuw begint als hij verandert.
  regels() {
    const stappen = lijst => lijst.map((_, i) => i);
    return [
      ['Geheugen: bedenktijd', ['level', 10, 15, 20, 30, 60, 0],
        v => v === 'level' ? 'per level' : v ? v + ' seconden' : 'onbeperkt', 'geheugenTijd', 'geheugen'],
      ['Verschillen zoeken', [3, 4, 5, 6], v => v + ' verschillen', 'verschillen', 'ronde'],
      ['Luisteren', stappen(CONFIG.luisterNiveaus), v => 'niveau ' + (v + 1), 'niveau', 'luister'],
      ['Sommen', stappen(CONFIG.somNiveaus), v => 'niveau ' + (v + 1), 'somNiveau', 'som'],
      ['Vormen', stappen(CONFIG.vormNiveaus), v => 'niveau ' + (v + 1), 'vormNiveau', 'vorm'],
      ['Aantal vormen', this.AANTALLEN, v => v ? v + ' figuren' : 'volgt niveau', 'vormAantal', 'vorm'],
      ['4 op een rij', stappen(CONFIG.vierNiveaus), v => 'niveau ' + (v + 1), 'vierNiveau', 'vier'],
      ['Dammen', stappen(CONFIG.damNiveaus), v => 'niveau ' + (v + 1), 'damNiveau', 'dam'],
      ['Bingo', stappen(CONFIG.bingoNiveaus), v => 'niveau ' + (v + 1), 'bingoNiveau', 'bingo'],
      ['Boter, kaas en eieren', stappen(CONFIG.boterNiveaus), v => 'niveau ' + (v + 1), 'boterNiveau', 'boter'],
      ['Kamertje verhuren', stappen(CONFIG.kamerNiveaus), v => 'niveau ' + (v + 1), 'kamerNiveau', 'kamer']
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
    $('vanzelf').textContent = 'Vanzelf moeilijker: ' + (staat.vanzelf ? 'aan' : 'uit');
  }
};
$('opties').onclick = () => Instellingen.open();
$('vanzelf').onclick = () => { staat.vanzelf = !staat.vanzelf; bewaar(); Instellingen.teken(); };
$('instel-klaar').onclick = start;
