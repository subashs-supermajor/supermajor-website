/* Exploded view animation page: the order rules light up with scroll, the part list writes itself in, and the closing email carries the picked reveals.
   Works alongside page-3d-animation.js, which runs the hero reel, reveal list, tray, scope switch, FAQ and clock. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function track(event, label) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: event, event_label: label });
  }

  // ---------- The order: the rule nearest the middle of the screen is lit; the film caption follows ----------
  var order = document.querySelector('[data-ex-order]');
  if (order && !reduce) {
    var rules = all('.ex-rule', order);
    var capNum = order.querySelector('[data-ex-rulenum]');
    var current = -1, queued = false, seenAll = false;
    order.classList.add('is-armed');
    var light = function () {
      queued = false;
      var mid = window.innerHeight * 0.5, best = 0, bestDist = Infinity;
      rules.forEach(function (r, i) {
        var b = r.getBoundingClientRect();
        var d = Math.abs(b.top + b.height / 2 - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (best === current) return;
      current = best;
      rules.forEach(function (r, i) { r.classList.toggle('is-on', i === best); });
      if (capNum) capNum.textContent = pad(best + 1);
      if (!seenAll && best === rules.length - 1) { seenAll = true; track('exploded_rules_seen', 'all'); }
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(light); } };
    var listening = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var on = entries[0].isIntersecting;
        if (on && !listening) { window.addEventListener('scroll', queue, { passive: true }); listening = true; queue(); }
        else if (!on && listening) { window.removeEventListener('scroll', queue); listening = false; }
      }, { threshold: 0 }).observe(order);
    }
    window.addEventListener('resize', queue);
    light();
  }

  // ---------- Part list: rows are written in one by one, then the approval stamp lands ----------
  var sheet = document.querySelector('[data-ex-sheet]');
  if (sheet && !reduce && 'IntersectionObserver' in window) {
    all('tbody tr', sheet).forEach(function (tr, i) { tr.style.setProperty('--d', (i * 0.09).toFixed(2) + 's'); });
    sheet.classList.add('is-armed');
    var sheetIO = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      sheet.classList.add('is-in');
      sheetIO.disconnect();
    }, { threshold: 0.25 });
    sheetIO.observe(sheet);
  }

  // ---------- Closing email: carries the reveals picked on the page ----------
  var mail = document.querySelector('#closing-cta a[href^="mailto:"][data-track-label*="Brief"]');
  if (mail) {
    var base = mail.getAttribute('href').split('&body=')[0];
    mail.addEventListener('click', function () {
      var picked = all('[data-pa-add][aria-pressed="true"]').map(function (b) { return b.getAttribute('data-pa-add'); });
      var body = 'Hi Super Major,\n\nWe would like an exploded view animation.\n' +
        (picked.length ? 'Reveals: ' + picked.join(', ') + '\n' : '') +
        'Product:\nWhat the viewer should understand about the inside:\nCAD format:\n';
      mail.setAttribute('href', base + '&body=' + encodeURIComponent(body));
    });
  }
})();
