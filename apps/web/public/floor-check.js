/* Below the browser floor (doc 11 §D.5): classic ES5 script, loaded before the module bundle.
   It is a separate file because the Content-Security-Policy forbids inline scripts. */
(function () {
  function isSupportedBrowser() {
    try {
      return !!(window.CSS && CSS.supports && CSS.supports('height', '1dvh') && CSS.supports('translate', '0') &&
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
