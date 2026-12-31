// Werkt zonder internet: eerst het net proberen, anders de bewaarde kopie.
const KAST = 'saraquest';
const BESTANDEN = ['./', 'index.html', 'css/stijl.css', 'js/config.js', 'js/opslag.js', 'js/app.js', 'js/hartje.js', 'js/spraak.js',
  'js/naam.js', 'js/spellen/verschillen.js', 'js/spellen/luisteren.js', 'js/spellen/sommen.js', 'js/spellen/vormen.js', 'js/spellen/vierop.js', 'js/spellen/dammen.js', 'js/spellen/boter.js', 'js/spellen/yahtzee.js', 'js/spellen/kamertje.js', 'js/spellen/geheugen.js',
  'plaatjes/geheugen/1-amsterdam.webp', 'plaatjes/geheugen/2-pc.webp', 'plaatjes/geheugen/3-ps4-ps5-xbox.webp',
  'plaatjes/geheugen/4-ps1-ps2-ps3.webp', 'plaatjes/geheugen/5-arcade.webp', 'js/instellingen.js', 'js/menu.js', 'js/ranglijst.js', 'js/volscherm.js', 'js/scorebord.js', 'plaatjes/vormen.json', 'plaatjes/lijst.json', 'plaatjes/telzinnen.json', 'lettertype/Chewy-Regular.ttf', 'manifest.webmanifest',
  'iconen/icoon-192.png', 'iconen/icoon-512.png', 'illustraties/manifest.json', 'geluid/lijst.json'];

// De plaatjes van elke tekening: wat punten.json noemt.
async function tekeningen() {
  const lees = async b => (await fetch(b, { cache: 'reload' })).json();
  const { illustraties } = await lees('illustraties/manifest.json');
  const per = await Promise.all(illustraties.map(async id => {
    const map = 'illustraties/' + id + '/';
    const punten = await lees(map + 'punten.json');
    const platen = punten.onderdelen.map(o => o.bron).concat((punten.namen || []).map(n => n.schoon)).filter(Boolean);
    return ['punten.json', 'origineel.webp', ...new Set(platen)].map(b => map + b);
  }));
  return per.flat();
}

async function bewaarAlles() {
  const geluiden = await (await fetch('geluid/lijst.json', { cache: 'reload' })).json();
  const p = await (await fetch('plaatjes/lijst.json', { cache: 'reload' })).json();
  const plaatjes = p.dingen.map(d => d.id).concat(Object.keys(p.kleurdingen).flatMap(d => Object.keys(p.kleuren).map(k => d + '-' + k)));
  const alles = BESTANDEN.concat(plaatjes.map(n => 'plaatjes/' + n + '.svg'), await tekeningen(), geluiden.map(g => 'geluid/' + g));
  const kast = await caches.open(KAST);
  await kast.addAll(alles.map(b => new Request(b, { cache: 'reload' })));
}

self.addEventListener('install', e => e.waitUntil(bewaarAlles().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(antwoord => {
      const kopie = antwoord.clone();
      if (antwoord.ok && !e.request.url.includes('versie.json')) caches.open(KAST).then(k => k.put(e.request.url.split('?')[0], kopie));
      return antwoord;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
