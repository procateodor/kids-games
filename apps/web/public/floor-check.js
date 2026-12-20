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
  if (isSupportedBrowser()) return;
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
