/* Below the browser floor (doc 11 §D.5): classic ES5 script, loaded before the module bundle.
   It is a separate file because the Content-Security-Policy forbids inline scripts.
   The floor is Chrome and Edge 111, Safari 16.4, Firefox 128 (D-160). Two things the styles cannot do without mark it:
   `color-mix()` (Chrome 111) and registered custom properties (Safari 16.4, Firefox 128). */
(function () {
  function isSupportedBrowser() {
    try {
      return !!(window.CSS && CSS.supports && CSS.supports('height', '1dvh') && CSS.supports('translate', '0') &&
        CSS.supports('color', 'color-mix(in srgb, red, blue)') && typeof CSS.registerProperty === 'function' &&
        typeof HTMLScriptElement !== 'undefined' && 'noModule' in HTMLScriptElement.prototype &&
        window.ResizeObserver && window.Promise && Promise.allSettled);
    } catch (_e) {
      return false;
    }
  }
  /* The app's own script did not come (a publish has just taken its file from the host, or the net was cut): the page is
     loaded again, once, past the browser's own copy; after that it says so, instead of its loading picture for ever (D-279). */
  function onLost(e) {
    var s = e.target, root = document.getElementById('root'), state = history.state || {}, again;
    if (!s || s.tagName !== 'SCRIPT' || s.type !== 'module') return;
    if (!(new Date().getTime() - state.poianaStart < 60000)) {
      again = {};
      for (var k in state) again[k] = state[k];
      again.poianaStart = new Date().getTime();
      try { history.replaceState(again, ''); location.reload(); return; } catch (_e) { /* then it says so */ }
    }
    if (!root) return;
    root.innerHTML = '<div role="alert" style="font:700 22px/1.5 sans-serif;margin:30vh auto;padding:24px;max-width:480px;text-align:center">' +
      '<p>Hopa, ceva n-a mers.</p><button type="button" style="min-height:56px;padding:0 24px;border:0;border-radius:16px;background:#58CC02;color:#fff;font:inherit">Reîncarcă pagina</button></div>';
    root.querySelector('button').addEventListener('click', function () { location.reload(); });
  }
  if (isSupportedBrowser()) { window.addEventListener('error', onLost, true); return; }
  window.__poianaUnsupported = true;
  function show() {
    var root = document.getElementById('root');
    if (!root) return;
    root.innerHTML =
      '<div style="font-family:sans-serif;max-width:560px;margin:15vh auto;padding:32px;background:#fff;border-radius:40px;' +
      'color:#241F47;font-size:22px;line-height:1.5;text-align:center">' +
      'Browserul acestui dispozitiv este prea vechi pentru Poiana. Deschide jocurile în Chrome sau Edge, pe un laptop conectat la tablă.' +
      '</div>';
    document.body.style.background = '#FFF9EE';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
