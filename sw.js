// Werkt zonder internet: eerst het net proberen, anders de bewaarde kopie.
const KAST = 'saraquest';
const BESTANDEN = ['./', 'index.html', 'css/stijl.css', 'js/config.js', 'js/opslag.js', 'js/app.js', 'js/hartje.js', 'js/spraak.js',
  'js/spellen/verschillen.js', 'manifest.webmanifest', 'iconen/icoon-192.png', 'iconen/icoon-512.png',
  'illustraties/manifest.json', 'geluid/lijst.json', 'illustraties/01-huis/origineel.webp',
  'illustraties/01-huis/basis.webp',
  'illustraties/01-huis/leeg.webp',
  'illustraties/01-huis/dak.webp', 'illustraties/01-huis/boom-rechts.webp', 'illustraties/01-huis/lucht.webp', 'illustraties/01-huis/punten.json'];

async function bewaarAlles() {
  const geluiden = await (await fetch('geluid/lijst.json', { cache: 'reload' })).json();
  const alles = BESTANDEN.concat(geluiden.map(g => 'geluid/' + g));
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
