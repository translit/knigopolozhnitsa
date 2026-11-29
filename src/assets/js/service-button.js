// service-button.js — Typikon -> service book button.
// Reads #service-links (day anchor id -> [{ url, label }], injected at build on
// Typikon pages) and shows a fixed book button for the day anchor in the URL hash.
// One service: the button is a plain link. Several: it opens a list of them.
// A later hash that is not a day anchor (heading links) keeps the current day.
// Opening a day's fold also switches the button to that day.
(function () {
  var data = document.getElementById('service-links');
  if (!data) return;
  var links;
  try { links = JSON.parse(data.textContent); } catch (e) { return; }

  var wrap = document.createElement('div');
  wrap.className = 'float-button';
  wrap.hidden = true;
  var list = document.createElement('div');
  list.className = 'float-button-list';
  list.hidden = true;
  var button = document.createElement('a');
  button.className = 'float-button-glyph';
  // Tabler "book" (MIT, tabler.io); line weight in style.css.
  button.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0"/><path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0"/><path d="M3 6l0 13"/><path d="M12 6l0 13"/><path d="M21 6l0 13"/>' +
    '</svg>';
  wrap.appendChild(list);
  wrap.appendChild(button);
  document.body.appendChild(wrap);

  function show(id) {
    var entries = links[id];
    if (!entries) return;
    list.hidden = true;
    list.textContent = '';
    if (entries.length === 1) {
      button.href = entries[0].url;
      button.title = entries[0].label;
    } else {
      button.removeAttribute('href');
      button.removeAttribute('title');
      entries.forEach(function (e) {
        var a = document.createElement('a');
        a.href = e.url;
        a.textContent = e.label;
        list.appendChild(a);
      });
    }
    wrap.hidden = false;
  }

  button.addEventListener('click', function (e) {
    if (button.hasAttribute('href')) return;
    e.preventDefault();
    list.hidden = !list.hidden;
  });
  document.addEventListener('click', function (e) {
    if (!wrap.contains(e.target)) list.hidden = true;
  });

  function fromHash() {
    show(decodeURIComponent(location.hash.slice(1)));
  }
  window.addEventListener('hashchange', fromHash);
  // toggle does not bubble: listen in the capture phase.
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d.tagName !== 'DETAILS' || !d.open) return;
    var a = d.querySelector(':scope > summary a[id]');
    if (a && links[a.id]) show(a.id);
  }, true);
  fromHash();
})();
