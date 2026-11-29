// office-toc.js — floating ≡ button for the office mini-toc.
// The panel (#office-toc-panel) is written at build by eleventy/office_toc.js:
// every office title of the page with its row of part links. This script adds
// the button, opens and closes the panel, and marks the office in view.
// Jumps themselves are handled by navigation.js (opens folds, scrolls).
(function () {
  var panel = document.getElementById('office-toc-panel');
  if (!panel) return;

  var wrap = document.createElement('div');
  wrap.className = 'float-button office-toc-button';
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'float-button-glyph';
  button.setAttribute('aria-label', 'Оглавление службы');
  button.setAttribute('aria-expanded', 'false');
  // Tabler "menu-2" and "x" (MIT, tabler.io); line weight in style.css.
  var LIST = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l16 0"/><path d="M4 12l16 0"/><path d="M4 18l16 0"/></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';
  // Both glyphs stay in the button; swapping innerHTML would detach the
  // tapped svg and the outside-click handler would close the panel again.
  button.innerHTML = LIST + CLOSE;
  var glyphs = button.querySelectorAll('svg');
  glyphs[1].style.display = 'none';
  panel.parentNode.removeChild(panel);
  wrap.appendChild(panel);
  wrap.appendChild(button);
  document.body.appendChild(wrap);

  var offices = Array.prototype.map.call(panel.querySelectorAll('[data-office]'), function (el) {
    return { el: el, fold: document.getElementById(el.getAttribute('data-office')) };
  });

  // The office in view: the last one whose title is above the upper third
  // of the screen and whose end is still below the top.
  function markCurrent() {
    var line = window.innerHeight / 3;
    var current = null;
    offices.forEach(function (o) {
      o.el.classList.remove('current');
      if (!o.fold) return;
      var r = o.fold.getBoundingClientRect();
      if (r.top <= line && r.bottom > 0) current = o;
    });
    if (current) current.el.classList.add('current');
    return current;
  }

  function setOpen(open) {
    panel.hidden = !open;
    glyphs[0].style.display = open ? 'none' : '';
    glyphs[1].style.display = open ? '' : 'none';
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      var current = markCurrent();
      panel.scrollTop = current ? current.el.offsetTop - panel.offsetTop : 0;
    }
  }

  button.addEventListener('click', function () { setOpen(panel.hidden); });
  panel.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !wrap.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) setOpen(false);
  });
})();
