// Vormen herkennen: hetzelfde scherm en dezelfde regels als Luisteren, met eigen vragen en niveaus.
const Vormen = Object.assign(Object.create(Luisteren), {
  sleutels: { ronde: 'vorm', niveau: 'vormNiveau', reeks: 'vormReeks' },
  niveaus: () => CONFIG.vormNiveaus,
  aantal: n => staat.vormAantal || n,     // zelf ingesteld gaat voor
  data: null,            // uit plaatjes/vormen.json
  zak: {},               // per soort: vraagvormen die nog niet geweest zijn

  laad() {
    return fetch('plaatjes/vormen.json?v=' + CONFIG.versie).then(r => r.json()).then(d => { this.data = d; });
  },

  // Telkens anders vragen: pas als alle vormen van de vraag geweest zijn, beginnen ze opnieuw.
  vraag(soort, x) {
    if (!this.zak[soort] || !this.zak[soort].length) this.zak[soort] = this.schud(this.data[soort]);
    return this.zak[soort].pop().replace('{x}', x);
  },

  // Achtergronden om haar op het verkeerde been te zetten; het figuur zelf is waar het om gaat.
  ACHTER: ['#fff6f8', '#2b2140', '#bfe3ff', '#ffd0e4', '#ff9f45', '#8d93a1', '#6b3f8f'],

  // Een kaart heet bijvoorbeeld "ster-rood", "ster-rood-klein" of "maan-geel-d90" (gedraaid); het plaatje wordt hier getekend.
  adres(id) {
    const [vorm, kleur, maat] = id.split('-');
    const [licht, donker] = { rood: ['#ff5a54', '#c01420'], blauw: ['#5fb4f0', '#1c4fa8'],
      groen: ['#62d06a', '#177a30'], geel: ['#ffe95a', '#e0a000'] }[kleur];
    const pad = {
      cirkel: '<circle cx="100" cy="100" r="78"/>',
      vierkant: '<rect x="30" y="30" width="140" height="140" rx="6"/>',
      driehoek: '<path d="M100 22L180 168H20z"/>',
      rechthoek: '<rect x="14" y="56" width="172" height="88" rx="6"/>',
      ster: '<path d="M100 16l24 56 60 5-46 40 14 60-52-32-52 32 14-60-46-40 60-5z"/>',
      hart: '<path d="M100 176C40 134 16 104 18 72c2-44 62-58 82-16 20-42 80-28 82 16 2 32-22 62-82 104z"/>',
      ovaal: '<ellipse cx="100" cy="100" rx="56" ry="84"/>',
      ruit: '<path d="M100 14l66 86-66 86-66-86z"/>',
      kruis: '<path d="M74 20h52v54h54v52h-54v54H74v-54H20V74h54z"/>',
      maan: '<path d="M128 18C74 20 34 56 34 102s40 82 94 82c12 0 24-2 34-6-44-10-70-40-70-76s26-68 70-78c-10-4-22-6-34-6z"/>'
    }[vorm];
    const schaal = maat === 'klein' ? .52 : 1;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><linearGradient id="a" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="${licht}"/><stop offset="1" stop-color="${donker}"/></linearGradient>` +
      `<g transform="translate(100 100) rotate(${maat && maat[0] === 'd' ? maat.slice(1) : 0}) scale(${schaal}) translate(-100 -100)" fill="url(#a)" stroke="#3a2418" ` +
      `stroke-width="${6 / schaal}" stroke-linejoin="round">${pad}</g></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  },

  // Elke kaart een eigen kleur erachter.
  achtergronden(kaarten) {
    const zak = [];
    return Object.fromEntries(kaarten.map(k => {
      if (!zak.length) zak.push(...this.schud(this.ACHTER));
      return [k, zak.pop()];
    }));
  },

  // Zoek hetzelfde maantje: de andere maantjes zijn gedraaid of hebben een andere kleur.
  maanBeurt(r) {
    const kleuren = this.schud(Object.keys(this.data.kleuren));
    const standen = this.schud(['', '-d90', '-d180', '-d270']);
    const doel = 'maan-' + kleuren[0] + standen[0];
    const kaarten = [doel, ...standen.slice(1).map(s => 'maan-' + kleuren[0] + s)];
    for (const s of this.schud(kleuren.slice(1).flatMap(k => standen.map(d => 'maan-' + k + d)))) {
      if (kaarten.length >= r.aantal) break;
      kaarten.push(s);
    }
    const zin = this.vraag('zelfde', '');
    const liggen = this.schud(kaarten.slice(0, r.aantal));
    if (!liggen.includes(doel)) liggen[0] = doel;
    return { kaarten: this.schud(liggen), doelen: [doel], zinnen: [zin], tekst: zin, voorbeeld: doel, achter: this.achtergronden(liggen) };
  },

  maakBeurt(r) {
    if (r.soort !== 'maat' && Math.random() < .35) return this.maanBeurt(r);
    const vormen = this.data.vormen.map(v => v[0]), kleuren = Object.keys(this.data.kleuren);
    const nieuweVorm = () => this.schud(vormen.filter(v => !r.gehad.some(g => g.startsWith(v + '-'))))[0] || this.schud(vormen)[0];
    const doelVorm = nieuweVorm(), anders = this.schud(vormen.filter(v => v !== doelVorm));
    const [kleur, ...andereKleuren] = this.schud(kleuren);
    const lid = v => this.data.vormen.find(x => x[0] === v)[1];
    const aantal = r.aantal;
    let doel, kaarten, zin, tekst, voorbeeld = null;

    if (r.soort === 'zelfde' || r.soort === 'zelfde-kleur' || r.soort === 'naam') {
      // Bij 'zelfde' en 'naam' heeft alles dezelfde kleur: alleen de vorm telt.
      const kleurVan = i => r.soort === 'zelfde-kleur' && i ? this.schud(kleuren)[0] : kleur;
      doel = doelVorm + '-' + (r.soort === 'zelfde-kleur' ? andereKleuren[0] : kleur);
      kaarten = [doel, ...anders.slice(0, aantal - 1).map((v, i) => v + '-' + kleurVan(i))];
      // Meer kaarten dan vormen: dezelfde andere vormen nog eens in een andere kleur.
      while (kaarten.length < aantal) {
        const x = this.schud(anders)[0] + '-' + this.schud(kleuren)[0];
        if (!kaarten.includes(x)) kaarten.push(x);
      }
      if (r.soort === 'naam') {
        zin = this.vraag('naam', lid(doelVorm) + ' ' + doelVorm);
        tekst = zin;
      } else {
        voorbeeld = doelVorm + '-' + (r.soort === 'zelfde-kleur' ? andereKleuren[0] : kleur);
        zin = this.vraag('zelfde', '');
        tekst = zin;
      }
    } else {
      // Kleur en eventueel maat: telkens kaarten die op één punt verschillen.
      const groot = r.soort === 'maat' ? this.schud(['grote', 'kleine'])[0] : null;
      const maat = groot === 'kleine' ? '-klein' : '';
      doel = doelVorm + '-' + kleur + maat;
      kaarten = [doel, doelVorm + '-' + andereKleuren[0] + maat, anders[0] + '-' + kleur + maat];
      if (groot) kaarten.push(doelVorm + '-' + kleur + (maat ? '' : '-klein'));
      while (kaarten.length < aantal) {
        const x = this.schud(vormen)[0] + '-' + this.schud(kleuren)[0] + (groot && Math.random() < .5 ? '-klein' : '');
        if (!kaarten.includes(x)) kaarten.push(x);
      }
      const naam = `${lid(doelVorm)} ${groot ? groot + ' ' : ''}${this.data.kleuren[kleur]} ${doelVorm}`;
      zin = this.vraag(groot ? 'maat' : 'kleur', naam);
      tekst = zin;
    }
    return { kaarten: this.schud(kaarten), doelen: [doel], zinnen: [zin], tekst, voorbeeld,
      achter: voorbeeld ? this.achtergronden(kaarten) : null };
  }
});
$('vormen').onclick = () => Vormen.speel();
