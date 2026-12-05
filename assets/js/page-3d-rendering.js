/* 3D product rendering page: still reel, image list with floating preview and tray, colourway switcher,
   card lists, scroll text, sign-off track, FAQ and brief form. Every pick collects into the brief. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function play(v) { if (!v || v.tagName !== 'VIDEO') return; var p = v.play(); if (p && p.catch) p.catch(function () { }); }
  function pause(v) { if (v && v.tagName === 'VIDEO') v.pause(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function track(event, label) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: event, event_label: label });
  }
  function onView(el, fn, options) {
    if (!el || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) { entries.forEach(function (e) { fn(e.isIntersecting, e); }); }, options || { threshold: 0.25 }).observe(el);
  }

  // ---------- Hero: real renders cross-fade while the hero is on screen ----------
  var reel = document.querySelector('[data-pa-reel]');
  if (reel && !reduce) {
    var frames = all('img, video', reel);
    var reelLabel = document.querySelector('[data-pa-reel-label]');
    var shown = 0, reelTimer = null;
    var cut = function (i) {
      var prev = frames[shown], next = frames[i];
      shown = i;
      next.classList.add('is-on');
      prev.classList.remove('is-on');
      if (reelLabel) reelLabel.textContent = next.getAttribute('data-label');
    };
    onView(reel.closest('section'), function (inView) {
      clearInterval(reelTimer);
      if (inView) reelTimer = setInterval(function () { if (!document.hidden) cut((shown + 1) % frames.length); }, 4500);
    }, { threshold: 0.1 });
  }

  // ---------- Brief: picks on the page collect into the form ----------
  var briefField = document.getElementById('contact-shots');
  var form = document.getElementById('render-form');
  var brief = { images: [], request: '' };
  var lastBlock = '';
  function writeBrief() {
    if (!briefField) return;
    var lines = [];
    if (brief.images.length) lines.push('Images: ' + brief.images.join(', '));
    if (brief.request) lines.push('Request: ' + brief.request);
    var text = lines.join('\n');
    var current = briefField.value;
    // Only our own block is ever replaced, so anything the visitor typed stays
    if (lastBlock && current.indexOf(lastBlock) !== -1) briefField.value = current.replace(lastBlock, text).replace(/\n{2,}/g, '\n').trim();
    else if (!current.trim()) briefField.value = text;
    else if (text) briefField.value = current.replace(/\s+$/, '') + '\n' + text;
    lastBlock = text;
    if (form) form.classList.toggle('is-filled', !!text);
  }

  // ---------- Image list: rows, add buttons, tray ----------
  var rows = all('.pa-row');
  var addButtons = all('[data-pa-add]');
  var tray = document.querySelector('[data-pa-tray]');
  var trayCount = document.querySelector('[data-pa-traycount]');
  var trayList = document.querySelector('[data-pa-traylist]');
  var contactInView = false;
  function syncTray() {
    if (!tray) return;
    trayCount.textContent = brief.images.length;
    trayList.textContent = brief.images.join(' · ');
    if (brief.images.length && !contactInView) { tray.hidden = false; requestAnimationFrame(function () { tray.classList.add('is-on'); }); }
    else tray.classList.remove('is-on');
  }
  addButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var picked = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(picked));
      btn.closest('.pa-row').classList.toggle('is-picked', picked);
      brief.images = addButtons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })
        .map(function (b) { return b.getAttribute('data-pa-add'); });
      if (picked) track('image_add', btn.getAttribute('data-pa-add'));
      writeBrief();
      syncTray();
    });
  });
  var sendBtn = document.querySelector('[data-pa-send]');
  if (sendBtn) sendBtn.addEventListener('click', function () { writeBrief(); track('image_list_send', brief.images.join(', ')); });
  onView(document.getElementById('closing-cta'), function (inView) { contactInView = inView; syncTray(); }, { threshold: 0.15 });
  if (tray) tray.addEventListener('transitionend', function () { if (!tray.classList.contains('is-on')) tray.hidden = true; });
  all('[data-rd-request]').forEach(function (a) {
    a.addEventListener('click', function () { brief.request = a.getAttribute('data-rd-request'); writeBrief(); track('cta_request', brief.request); });
  });

  // Floating preview: the hovered row's render follows the cursor (wide screens with a mouse)
  var list = document.querySelector('[data-pa-list]');
  var float = document.querySelector('[data-pa-float]');
  if (list && float && finePointer && !reduce) {
    var media = [].slice.call(float.children);
    var wide = window.matchMedia('(min-width: 1024px)');
    var tx = 0, ty = 0, x = 0, y = 0, sc = 0.8, active = -1, loop = 0;
    var follow = function () {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      sc += ((active > -1 ? 1 : 0.8) - sc) * 0.14;
      float.style.transform = 'translate3d(' + (x + 28).toFixed(1) + 'px,' + (y - float.offsetHeight / 2).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      loop = (active > -1 || Math.abs(sc - 0.8) > 0.01) ? requestAnimationFrame(follow) : 0;
    };
    var show = function (i) {
      if (i === active) return;
      media.forEach(function (m, k) {
        m.classList.toggle('is-on', k === i);
        if (k === i) play(m); else pause(m);
      });
      active = i;
      float.classList.toggle('is-on', i > -1);
      if (!loop) loop = requestAnimationFrame(follow);
    };
    list.addEventListener('mousemove', function (e) {
      if (!wide.matches) return;
      tx = e.clientX; ty = e.clientY;
      if (active === -1) { x = tx; y = ty; }
    });
    rows.forEach(function (row) {
      row.addEventListener('mouseenter', function () { if (wide.matches) show(+row.getAttribute('data-preview')); });
    });
    list.addEventListener('mouseleave', function () { show(-1); });
    window.addEventListener('scroll', function () { if (active > -1) show(-1); }, { passive: true });
  }

  // ---------- Colourways: swatches swap the material; cycles on its own until touched ----------
  var config = document.querySelector('[data-rd-config]');
  if (config) {
    var shots = all('.rd-config__stage img', config);
    var swatches = all('[data-rd-swatch]', config);
    var nameEl = config.querySelector('[data-rd-name]');
    var indexEl = config.querySelector('[data-rd-index]');
    var current = 0, cycle = null, touched = false, mv = null;
    var stage = config.querySelector('.rd-config__stage');
    var pick = function (i, focus) {
      current = i;
      if (mv) mv.variantName = swatches[i].getAttribute('data-variant');
      shots.forEach(function (img, k) { img.classList.toggle('is-on', k === i); });
      swatches.forEach(function (s, k) {
        s.setAttribute('aria-checked', String(k === i));
        s.tabIndex = k === i ? 0 : -1;
      });
      if (nameEl) nameEl.textContent = swatches[i].getAttribute('data-name');
      if (indexEl) indexEl.textContent = pad(i + 1);
      if (focus) swatches[i].focus();
    };
    var stop = function () { touched = true; clearInterval(cycle); };

    // 3D model: loaded only when the section comes near, laid over the stills once it is ready
    var build3d = function () {
      if (!window.customElements.get('model-viewer') && !document.querySelector('script[data-mv]')) {
        var sc = document.createElement('script');
        sc.type = 'module';
        sc.src = '../assets/js/vendor/model-viewer.min.js';
        sc.setAttribute('data-mv', '');
        document.head.appendChild(sc);
      }
      mv = document.createElement('model-viewer');
      mv.setAttribute('src', '../assets/ar-vr/glam-velvet-sofa.glb');
      mv.setAttribute('alt', '3D sofa model. Drag to turn it; the swatches change its fabric.');
      mv.setAttribute('camera-controls', '');
      mv.setAttribute('disable-zoom', '');
      mv.setAttribute('disable-pan', '');
      mv.setAttribute('touch-action', 'pan-y');
      mv.setAttribute('camera-orbit', '-28deg 76deg auto');
      mv.setAttribute('environment-image', 'neutral');
      mv.setAttribute('shadow-intensity', '1');
      mv.setAttribute('shadow-softness', '.8');
      mv.setAttribute('interaction-prompt', 'none');
      mv.setAttribute('variant-name', swatches[current].getAttribute('data-variant'));
      mv.addEventListener('load', function () {
        mv.variantName = swatches[current].getAttribute('data-variant');
        stage.classList.add('is-3d');
      }, { once: true });
      mv.addEventListener('error', function () { mv.remove(); mv = null; });
      mv.addEventListener('pointerdown', function () {
        stop();
        stage.classList.add('is-touched');
        track('colourway_rotate', 'sofa');
      }, { once: true });
      stage.appendChild(mv);
    };
    if (stage && 'IntersectionObserver' in window) {
      var mvIO = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        mvIO.disconnect();
        build3d();
      }, { rootMargin: '400px 0px' });
      mvIO.observe(stage);
    }
    swatches.forEach(function (s, i) {
      s.addEventListener('click', function () { stop(); pick(i); track('colourway_pick', s.getAttribute('data-name')); });
      s.addEventListener('keydown', function (e) {
        var step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        stop();
        pick((i + step + swatches.length) % swatches.length, true);
      });
    });
    if (!reduce) {
      onView(config, function (inView) {
        clearInterval(cycle);
        if (inView && !touched) cycle = setInterval(function () { if (!document.hidden) pick((current + 1) % shots.length); }, 2500);
      }, { threshold: 0.45 });
    }
  }

  // ---------- Card lists: reveal once as they enter the viewport (IntersectionObserver, no scroll listeners) ----------
  var narrow = window.matchMedia('(max-width: 639px)');
  all('[data-rd-cards]').forEach(function (cardList) {
    if (reduce || !('IntersectionObserver' in window)) return;
    var cards = all('.rd-card', cardList);
    var isRos = cardList.classList.contains('rd-cards--ros');
    // Render or shoot: "Render it" and "Shoot it" cards each stagger as their own group
    var groupOf = function (card) { return card.classList.contains('rd-card--shoot') ? 'shoot' : 'render'; };
    cardList.classList.add('is-armed');
    var cardIO = new IntersectionObserver(function (entries) {
      var entering = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      entering.sort(function (a, b) { return cards.indexOf(a) - cards.indexOf(b); });
      var step = isRos ? (narrow.matches ? 0.08 : 0.12) : 0.11;
      var counts = {};
      entering.forEach(function (card) {
        var key = isRos ? groupOf(card) : 'all';
        var n = counts[key] = (counts[key] === undefined ? 0 : counts[key] + 1);
        card.style.setProperty('--d', (n * step).toFixed(2) + 's');
        card.classList.add('is-in');
        cardIO.unobserve(card);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
    // In a sideways swipe row the off-screen cards never cross the viewport, so reveal the whole row together
    var swipeRow = window.matchMedia('(max-width: 1023px)').matches && getComputedStyle(cardList).gridAutoFlow.indexOf('column') === 0;
    if (swipeRow) {
      var rowIO = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        cards.forEach(function (card, n) { card.style.setProperty('--d', (n * 0.08).toFixed(2) + 's'); card.classList.add('is-in'); });
        rowIO.disconnect();
      }, { threshold: 0.2 });
      rowIO.observe(cardList);
    } else {
      cards.forEach(function (c) { cardIO.observe(c); });
    }

    // Tilt and glare are for the Before you send image cards only
    if (isRos || !finePointer) return;
    cards.forEach(function (card) {
      var inner = card.querySelector('.rd-card__in');
      card.addEventListener('pointermove', function (e) {
        var r = inner.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        inner.style.setProperty('--ry', ((px - 0.5) * 10).toFixed(2) + 'deg');
        inner.style.setProperty('--rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
        inner.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        inner.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        inner.style.setProperty('--rx', '0deg');
        inner.style.setProperty('--ry', '0deg');
      });
    });
  });

  // ---------- Render or shoot heading: label, first line, orange line, description; once ----------
  all('[data-rd-head]').forEach(function (head) {
    if (reduce || !('IntersectionObserver' in window)) return;
    head.classList.add('is-armed');
    var headIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        head.classList.add('is-in');
        headIO.disconnect();
      });
    }, { threshold: 0.3, rootMargin: '0px 0px -8% 0px' });
    headIO.observe(head);
  });

  // ---------- Render or shoot gallery: the section pins and the cards move sideways in 3D as you scroll ----------
  var hz = document.querySelector('[data-rd-hz]');
  if (hz && !reduce) {
    var hzCards = all('.rd-hz__card', hz);
    var hzCount = hz.querySelector('[data-rd-hzcount]');
    var hzProg = hz.querySelector('[data-rd-hzprog]');
    var hzLast = hzCards.length - 1, hzActive = -1, hzTicking = false, hzDone = false;
    hz.classList.add('is-armed');
    var hzUpdate = function () {
      hzTicking = false;
      var box = hz.getBoundingClientRect();
      var run = box.height - window.innerHeight;
      var q = run > 0 ? Math.max(0, Math.min(1, -box.top / run)) : 0;
      var p = q * hzLast;
      var w = hzCards[0].offsetWidth;
      hzCards.forEach(function (card, k) {
        var d = k - p, ad = Math.abs(d), sd = d < 0 ? -1 : 1;
        var near = Math.min(ad, 1);
        var x = sd * (near * w * 0.82 + Math.max(ad - 1, 0) * w * 0.42);
        var rot = -sd * near * 42;
        var z = -Math.min(ad, 3) * 180;
        var scale = 1 - near * 0.1;
        card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
        card.style.opacity = ad > 3.2 ? 0 : (1 - Math.min(ad, 3) * 0.22).toFixed(3);
        card.style.filter = 'brightness(' + (1 - near * 0.5).toFixed(3) + ')';
        card.style.zIndex = String(100 - Math.round(ad * 10));
        card.style.setProperty('--f', Math.max(0, 1 - ad * 2).toFixed(3));
      });
      var cur = Math.round(p);
      if (cur !== hzActive) { hzActive = cur; if (hzCount) hzCount.textContent = pad(cur + 1); }
      if (hzProg) hzProg.style.setProperty('--p', q.toFixed(4));
      if (!hzDone && cur === hzLast) { hzDone = true; track('render_or_shoot_gallery', 'complete'); }
    };
    var hzQueue = function () { if (!hzTicking) { hzTicking = true; requestAnimationFrame(hzUpdate); } };
    var hzOn = false;
    onView(hz, function (v) {
      if (v && !hzOn) { window.addEventListener('scroll', hzQueue, { passive: true }); hzOn = true; hzQueue(); }
      else if (!v && hzOn) { window.removeEventListener('scroll', hzQueue); hzOn = false; }
    }, { threshold: 0 });
    window.addEventListener('resize', hzQueue);
    hzUpdate();
  }

  // ---------- Videos that play only while on screen ----------
  all('video[data-pa-inview]').forEach(function (v) {
    if (reduce) return;
    onView(v, function (inView) { if (inView) play(v); else v.pause(); }, { threshold: 0.4 });
  });

  // ---------- One source model: the sentence fills in word by word as you scroll ----------
  var scrub = document.querySelector('[data-pa-scrub]');
  if (scrub && !reduce) {
    var words = scrub.textContent.trim().split(/\s+/);
    scrub.textContent = '';
    var spans = words.map(function (w, i) {
      var s = document.createElement('span');
      s.className = 'pa-w';
      s.textContent = w;
      scrub.appendChild(s);
      if (i < words.length - 1) scrub.appendChild(document.createTextNode(' '));
      return s;
    });
    var queued = false;
    var fill = function () {
      queued = false;
      var r = scrub.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.35 + r.height * 0.5);
      var count = Math.round(Math.max(0, Math.min(1, p)) * spans.length);
      spans.forEach(function (s, i) { s.classList.toggle('is-on', i < count); });
    };
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(fill); } }, { passive: true });
    window.addEventListener('resize', fill);
    fill();
  }

  // ---------- Process: the line draws, then each step is signed off in turn ----------
  var trackEl = document.querySelector('[data-pa-track]');
  if (trackEl) {
    var steps = all('li', trackEl);
    var signAll = function () {
      trackEl.classList.add('is-in');
      steps.forEach(function (li, i) { setTimeout(function () { li.classList.add('is-signed'); }, reduce ? 0 : 350 + i * 380); });
    };
    if ('IntersectionObserver' in window) onView(trackEl, function (on) { if (on) signAll(); }, { threshold: 0.4 });
    else signAll();
  }

  // ---------- FAQ: one answer open at a time ----------
  var faqItems = all('#faq details');
  faqItems.forEach(function (d) {
    d.classList.add('faq-in');
    var s = d.querySelector('summary');
    if (!s) return;
    s.addEventListener('click', function () {
      if (!d.open) faqItems.forEach(function (o) { if (o !== d) o.removeAttribute('open'); });
    });
  });

  // Chennai clock in the closing section
  var clock = document.getElementById('local-time');
  if (clock) {
    var tick = function () {
      try { clock.textContent = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()); }
      catch (e) { clock.textContent = new Date().toLocaleTimeString(); }
    };
    tick(); setInterval(tick, 30000);
  }

  // ---------- Brief form: contact.php, then FormSubmit, then the visitor's mail app ----------
  if (form) {
    var status = document.getElementById('render-form-status');
    var btn = form.querySelector('button[type="submit"]');
    var btnHTML = btn ? btn.innerHTML : '';
    var setStatus = function (msg, ok) {
      status.textContent = msg;
      status.style.color = ok ? '#7FD6A4' : '#FF6A38';
      status.classList.remove('hidden');
    };
    var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements._gotcha && form.elements._gotcha.value) return;
      var name = val('contact-name'), email = val('contact-email'), company = val('contact-company'), phone = val('contact-phone');
      var details =
        'Phone: ' + (phone || '-') + '\n' +
        'What they have: ' + val('contact-input') + '\n' +
        'Where the images will live: ' + (val('contact-placement') || '-') + '\n' +
        'Deadline: ' + (val('contact-deadline') || '-') + '\n' +
        'Image list and notes:\n' + (val('contact-shots') || '-');
      var payload = {
        name: name, email: email, phone: phone || '-', company: company || '-',
        product: '3D product rendering' + (brief.images.length ? ' - ' + brief.images.join(', ') : ''),
        need: details,
        _subject: 'New 3D rendering brief: ' + name + (company ? ' (' + company + ')' : ''),
        _template: 'table', _captcha: 'false'
      };
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      setStatus('Sending your brief...', true);
      var done = function () {
        setStatus("Thank you. Your brief is with us. We'll come back with how we'd build it.", true);
        form.reset();
        lastBlock = '';
        form.classList.remove('is-filled');
        track('brief_sent', payload.product);
      };
      var openMailApp = function () {
        var body = 'Name: ' + name + '\nEmail: ' + email + '\nCompany: ' + (company || '-') + '\n\n' + details;
        window.location.href = 'mailto:business@supermajor.in?subject=' + encodeURIComponent(payload._subject) + '&body=' + encodeURIComponent(body);
        setStatus('Opening your email app to send this to business@supermajor.in.', true);
      };
      var json = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
      fetch('../contact.php', { method: 'POST', headers: json, body: JSON.stringify(payload) })
        .then(function (res) { if (!res.ok) throw new Error('contact.php ' + res.status); return res.json(); })
        .then(function (data) { if (!data || !data.success) throw new Error('contact.php failed'); done(); })
        .catch(function () {
          return fetch('https://formsubmit.co/ajax/business@supermajor.in', { method: 'POST', headers: json, body: JSON.stringify(payload) })
            .then(function (res) { return res.json(); })
            .then(function (data) { if (data && (data.success === true || data.success === 'true')) return done(); throw new Error('FormSubmit failed'); })
            .catch(openMailApp);
        })
        .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = btnHTML; } });
    });
  }
})();
