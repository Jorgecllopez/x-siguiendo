// Instagram sin lo que te meten por la cara:
// - Inicio: solo cuentas que sigues (feed "Siguiendo"), sin publicaciones sugeridas.
// - Reels: solo la pestaña de amigos si existe; si no, fuera de los reels generales.
// - Explorar: se deja tal cual.
(function () {
  if (window.__limpio) return;
  window.__limpio = true;

  var SUGERIDO = /^(publicaciones sugeridas|suggested posts|sugerencias para ti|suggested for you|sugerencias|suggestions for you)$/i;
  var AL_DIA = /^(ya estás al día|you're all caught up|you’re all caught up)$/i;
  var AMIGOS = /^(amigos|friends)$/i;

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

  // ---------- Reels: solo amigos ----------
  var reelsSince = 0;
  function fixReels() {
    // Solo la pestaña general de reels; un reel suelto (/reel/ID o /reels/ID) se ve normal.
    if (!/^\/reels\/?$/.test(location.pathname)) { reelsSince = 0; return; }
    if (!reelsSince) reelsSince = Date.now();
    var tab = textNodes(AMIGOS)[0];
    if (tab) {
      var clickable = tab.closest('a, button, [role="tab"], [role="button"]') || tab;
      var selected = clickable.getAttribute('aria-selected') === 'true' ||
                     clickable.getAttribute('aria-current') === 'page';
      if (!selected && !clickable.__limpioClicked) { clickable.__limpioClicked = true; clickable.click(); }
      // Oculta las demás pestañas (la de "Para ti" de reels).
      var bar = clickable.parentElement;
      if (bar) for (var i = 0; i < bar.children.length; i++) {
        if (bar.children[i] !== clickable && !bar.children[i].contains(clickable)) hide(bar.children[i]);
      }
      return;
    }
    // Sin pestaña de amigos tras 4 s: los reels generales no, de vuelta a Inicio.
    if (Date.now() - reelsSince > 4000) { reelsSince = 0; location.replace('/?variant=following'); }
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
