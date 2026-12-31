// Telefoon en tablet: het spel vult het hele scherm (de knoppenbalk van het toestel is weg).
// In een spel gooit de terugknop je er niet uit; in het hoofdmenu kun je er wel mee weg.
// Een browser staat dit pas toe na een tik.
// Als geïnstalleerde app is het vanzelf schermvullend, zonder adresbalk en zonder melding van de browser.
(() => {
  let vraag = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); vraag = e; $('installeer').hidden = false; });
  addEventListener('appinstalled', () => { $('installeer').hidden = true; });
  $('installeer').onclick = () => { if (vraag) vraag.prompt(); vraag = null; $('installeer').hidden = true; };

  if (!matchMedia('(pointer: coarse)').matches) return;
  const inMenu = () => !$('startscherm').hidden;
  const zetVast = () => history.pushState({ vast: true }, '');
  // Op 'click' en niet eerder: anders verschuift de knop onder je vinger en mist de eerste tik.
  addEventListener('click', e => {
    if (e.target.id === 'installeer') return;
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen && !matchMedia('(display-mode: fullscreen)').matches) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    setTimeout(() => { if (!inMenu() && !(history.state && history.state.vast)) zetVast(); });
  }, true);
  addEventListener('popstate', () => {
    if (inMenu()) history.back();         // in het hoofdmenu: gewoon weg
    else zetVast();
  });
})();
