// Telefoon en tablet: het spel vult het hele scherm (de knoppenbalk van het toestel is weg),
// en de terugknop gooit je niet zomaar uit het spel. Een browser staat dit pas toe na een tik.
(() => {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const zetVast = () => history.pushState({ vast: true }, '');
  addEventListener('pointerup', () => {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    if (!(history.state && history.state.vast)) zetVast();
  }, true);
  addEventListener('popstate', zetVast);
})();
