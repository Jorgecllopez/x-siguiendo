// Instagram sin lo que te meten por la cara:
// - Inicio: solo cuentas que sigues (feed "Siguiendo"), sin publicaciones sugeridas.
// - Reels: sin pestaña de Reels; un reel suelto (de un amigo o de un mensaje) se ve normal.
// - Explorar: se deja tal cual.
(function () {
  if (window.__limpio) return;
  window.__limpio = true;

  var SUGERIDO = /^(publicaciones sugeridas|suggested posts|sugerencias para ti|suggested for you|sugerencias|suggestions for you)$/i;
  var AL_DIA = /^(ya estás al día|you're all caught up|you’re all caught up)$/i;

  function hide(el) { if (el) el.style.setProperty('display', 'none', 'important'); }

  function textNodes(re, root) {
    var out = [], nodes = (root || document).querySelectorAll('span, h2, h3, h4, div, a, button');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.children.length > 2) continue;
      var t = (n.textContent || '').trim();
      if (t.length < 40 && re.test(t)) out.push(n);
    }
    return out;
  }

  // ---------- Inicio: siempre el feed "Siguiendo" ----------
  function fixHome() {
    if (location.pathname !== '/') return;
    if (!/[?&]variant=following\b/.test(location.search)) {
      location.replace('/?variant=following');
      return;
    }
    // Todo lo que venga después de "Ya estás al día" o "Publicaciones sugeridas", fuera.
    var markers = textNodes(AL_DIA).concat(textNodes(SUGERIDO));
    if (!markers.length) return;
    var first = markers[0];
    for (var m = 1; m < markers.length; m++) {
      if (markers[m].compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) first = markers[m];
    }
    var arts = document.querySelectorAll('article');
    for (var i = 0; i < arts.length; i++) {
      if (first.compareDocumentPosition(arts[i]) & Node.DOCUMENT_POSITION_FOLLOWING) hide(arts[i]);
    }
    // Bloques de "Sugerencias para ti" (cuentas recomendadas) en medio del feed.
    textNodes(SUGERIDO).forEach(function (n) {
      var box = n.closest('article') || n.parentElement && n.parentElement.parentElement;
      if (box && box !== document.body) hide(box);
    });
  }

  // ---------- Reels: fuera la pestaña; un reel suelto sí se puede ver ----------
  function fixReels() {
    // Oculta el botón de Reels de la barra de navegación.
    var links = document.querySelectorAll('a[href="/reels/"], a[href^="/reels/?"], a[href="/reels"]');
    for (var i = 0; i < links.length; i++) {
      var el = links[i], p = el.parentElement;
      // Si el enlace va envuelto en su propio contenedor, oculta el contenedor para no dejar hueco.
      while (p && p.children.length === 1 && p !== document.body) { el = p; p = p.parentElement; }
      hide(el);
    }
    // Si llegas a la pestaña general de Reels por otro camino, de vuelta a Inicio.
    if (/^\/reels\/?$/.test(location.pathname)) location.replace('/?variant=following');
  }

  function fix() {
    try { fixHome(); } catch (e) {}
    try { fixReels(); } catch (e) {}
  }

  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; fix(); }, 80);
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(fix, 700);
  fix();
})();
