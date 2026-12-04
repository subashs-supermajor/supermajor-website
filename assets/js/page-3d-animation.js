/* 3D product animation page: hero reel, shot list with floating preview, storyboard, scroll text, approvals, scope switch, FAQ and brief form. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function play(v) { if (!v) return; var p = v.play(); if (p && p.catch) p.catch(function () { }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function track(event, label) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: event, event_label: label });
  }
  function onView(el, fn, options) {
    if (!el || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) { entries.forEach(function (e) { fn(e.isIntersecting, e); }); }, options || { threshold: 0.25 }).observe(el);
  }

  // ---------- Hero: the reel cuts between five real shots while it is on screen ----------
  var reel = document.querySelector('[data-pa-reel]');
  if (reel && !reduce) {
    var clips = all('video', reel);
    var reelLabel = document.querySelector('[data-pa-reel-label]');
    var shown = 0, reelTimer = null;
    var cut = function (i) {
      var prev = clips[shown];
      var next = clips[i];
      shown = i;
      next.currentTime = 0;
      play(next);
      next.classList.add('is-on');
      prev.classList.remove('is-on');
      setTimeout(function () { if (prev !== clips[shown]) prev.pause(); }, 1250);
      if (reelLabel) reelLabel.textContent = next.getAttribute('data-label');
    };
    onView(reel.closest('section'), function (inView) {
      clearInterval(reelTimer);
      if (inView) {
        play(clips[shown]);
        reelTimer = setInterval(function () { if (!document.hidden) cut((shown + 1) % clips.length); }, 5000);
      } else {
        clips.forEach(function (v) { v.pause(); });
      }
    }, { threshold: 0.1 });
  }

  // ---------- Brief: picks on the page collect into the form ----------
  var briefField = document.getElementById('contact-shots');
  var form = document.getElementById('film-form');
  var brief = { shots: [], request: '', scope: '' };
  var lastBlock = '';
  function writeBrief() {
    if (!briefField) return;
    var lines = [];
    if (brief.shots.length) lines.push('Shots: ' + brief.shots.join(', '));
    if (brief.request) lines.push('Request: ' + brief.request);
    if (brief.scope) lines.push('Scope: ' + brief.scope);
    var text = lines.join('\n');
    var current = briefField.value;
    // Only our own block is ever replaced, so anything the visitor typed stays
    if (lastBlock && current.indexOf(lastBlock) !== -1) briefField.value = current.replace(lastBlock, text).replace(/\n{2,}/g, '\n').trim();
    else if (!current.trim()) briefField.value = text;
    else if (text) briefField.value = current.replace(/\s+$/, '') + '\n' + text;
    lastBlock = text;
    if (form) form.classList.toggle('is-filled', !!text);
  }

  // ---------- Shot list: rows, add buttons, tray ----------
  var rows = all('.pa-row');
  var addButtons = all('[data-pa-add]');
  var tray = document.querySelector('[data-pa-tray]');
  var trayCount = document.querySelector('[data-pa-traycount]');
  var trayList = document.querySelector('[data-pa-traylist]');
  var contactInView = false;
  function syncTray() {
    if (!tray) return;
    trayCount.textContent = brief.shots.length;
    trayList.textContent = brief.shots.join(' · ');
    if (brief.shots.length && !contactInView) { tray.hidden = false; requestAnimationFrame(function () { tray.classList.add('is-on'); }); }
    else tray.classList.remove('is-on');
  }
  addButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var picked = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(picked));
      btn.closest('.pa-row').classList.toggle('is-picked', picked);
      brief.shots = addButtons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })
        .map(function (b) { return b.getAttribute('data-pa-add'); });
      if (picked) track('shot_add', btn.getAttribute('data-pa-add'));
      writeBrief();
      syncTray();
    });
  });
  var sendBtn = document.querySelector('[data-pa-send]');
  if (sendBtn) sendBtn.addEventListener('click', function () { writeBrief(); track('shot_list_send', brief.shots.join(', ')); });
  onView(document.getElementById('closing-cta'), function (inView) { contactInView = inView; syncTray(); }, { threshold: 0.15 });

  // Chennai clock in the closing section
  var clock = document.getElementById('local-time');
  var tick = function () {
    if (!clock) return;
    try { clock.textContent = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()); }
    catch (e) { clock.textContent = new Date().toLocaleTimeString(); }
  };
  tick(); setInterval(tick, 30000);
  if (tray) tray.addEventListener('transitionend', function () { if (!tray.classList.contains('is-on')) tray.hidden = true; });
  all('[data-pa-request]').forEach(function (a) {
    a.addEventListener('click', function () { brief.request = a.getAttribute('data-pa-request'); writeBrief(); });
  });

  // Floating preview: the hovered row's clip follows the cursor (wide screens with a mouse)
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
        if (m.tagName === 'VIDEO') { if (k === i) play(m); else m.pause(); }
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

  // ---------- Storyboard: a 30-second cut of five beats, built from real clips ----------
  var board = document.querySelector('[data-pa-board]');
  if (board) {
    var BEATS = [
      { clip: 'launch', from: 0, dur: 3, name: 'Hook', what: 'The product enters. Silhouette, then light. One reason to keep watching.' },
      { clip: 'turn', from: 0, dur: 7, name: 'Hero', what: 'A clean move around the full form. Materials read.' },
      { clip: 'feature', from: 0, dur: 10, name: 'Features', what: 'Two or three feature shots. One idea each.' },
      { clip: 'inside', from: 0, dur: 6, name: 'Inside', what: 'An exploded or mechanism shot. What is under the surface.' },
      { clip: 'launch', from: 6.9, dur: 4, name: 'Close', what: 'The hero angle returns. Logo. Done.' }
    ];
    var TOTAL = 30, starts = [], acc = 0;
    BEATS.forEach(function (b) { starts.push(acc); acc += b.dur; });
    var vids = {};
    all('video[data-clip]', board).forEach(function (v) { vids[v.getAttribute('data-clip')] = v; });
    var beatBtns = all('[data-pa-beat]', board);
    var fills = beatBtns.map(function (b) { return b.querySelector('.pa-beat__bar i'); });
    var whatEl = board.querySelector('[data-pa-beatwhat]');
    var timecode = board.querySelector('[data-pa-timecode]');
    var endcard = board.querySelector('[data-pa-endcard]');
    var toggle = board.querySelector('[data-pa-toggle]');
    var toggleIcon = board.querySelector('[data-pa-toggleicon]');
    var t = 0, beat = 0, playing = false, userPaused = false, last = 0, raf = 0, loaded = false;

    var setWhat = function (b) {
      whatEl.textContent = '';
      var strong = document.createElement('b');
      strong.textContent = b.name;
      whatEl.appendChild(strong);
      whatEl.appendChild(document.createTextNode(b.what));
    };
    var beatAt = function (time) { for (var i = BEATS.length - 1; i >= 0; i--) { if (time >= starts[i]) return i; } return 0; };
    var showBeat = function (i, seek) {
      var b = BEATS[i];
      var v = vids[b.clip];
      Object.keys(vids).forEach(function (k) { if (vids[k] !== v) { vids[k].classList.remove('is-on'); vids[k].pause(); } });
      v.classList.add('is-on');
      if (seek || i !== beat) { try { v.currentTime = b.from + (t - starts[i]); } catch (e) { } }
      if (playing) play(v); else v.pause();
      beat = i;
      setWhat(b);
      beatBtns.forEach(function (btn, k) {
        btn.classList.toggle('is-on', k === i);
        if (k === i) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current');
      });
    };
    var paint = function () {
      fills.forEach(function (f, i) {
        var p = Math.max(0, Math.min(1, (t - starts[i]) / BEATS[i].dur));
        f.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      });
      if (timecode) timecode.textContent = '00:' + pad(Math.floor(t)) + ' / 00:30';
      endcard.classList.toggle('is-on', t >= 28);
    };
    var tick = function (now) {
      if (!playing) return;
      t += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (t >= TOTAL) { t = 0; showBeat(0, true); }
      var i = beatAt(t);
      if (i !== beat) showBeat(i, true);
      paint();
      raf = requestAnimationFrame(tick);
    };
    var preload = function () {
      if (loaded) return;
      loaded = true;
      Object.keys(vids).forEach(function (k) { vids[k].preload = 'auto'; vids[k].load(); });
    };
    var setPlaying = function (on) {
      playing = on;
      if (toggle) toggle.setAttribute('aria-label', on ? 'Pause the storyboard' : 'Play the storyboard');
      if (toggleIcon) toggleIcon.setAttribute('icon', on ? 'solar:pause-bold' : 'solar:play-bold');
      cancelAnimationFrame(raf);
      if (on) { preload(); showBeat(beat, true); last = performance.now(); raf = requestAnimationFrame(tick); }
      else { Object.keys(vids).forEach(function (k) { vids[k].pause(); }); }
    };
    if (toggle) {
      toggle.addEventListener('click', function () {
        userPaused = playing;
        setPlaying(!playing);
        track('storyboard_toggle', playing ? 'play' : 'pause');
      });
    }
    beatBtns.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        t = starts[i];
        showBeat(i, true);
        paint();
        userPaused = false;
        if (!playing) setPlaying(true);
        track('storyboard_beat', BEATS[i].name);
      });
    });
    onView(board, function (on) {
      if (on) preload();
      if (reduce) return;
      if (on && !userPaused) setPlaying(true);
      else if (!on && playing) setPlaying(false);
    }, { threshold: 0.35 });
    paint();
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

  // ---------- Approvals: the line draws, then each scene is signed off in turn ----------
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

  // ---------- Scope: one switch moves the highlight between the two columns ----------
  var scope = document.querySelector('[data-pa-scope]');
  if (scope) {
    var sideBtns = all('[data-pa-side]', scope);
    var setSide = function (side) {
      scope.setAttribute('data-side', side);
      sideBtns.forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-pa-side') === side)); });
    };
    sideBtns.forEach(function (b) {
      b.addEventListener('click', function () { setSide(b.getAttribute('data-pa-side')); track('scope_side', b.textContent.trim()); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        var other = sideBtns[(sideBtns.indexOf(b) + 1) % sideBtns.length];
        setSide(other.getAttribute('data-pa-side'));
        other.focus();
      });
    });
    var plan = scope.querySelector('[data-pa-plan]');
    if (plan) plan.addEventListener('click', function () {
      var side = scope.getAttribute('data-side');
      var label = scope.querySelector('[data-pa-side="' + side + '"]').textContent.trim();
      var cells = all('tbody tr', scope).map(function (tr) {
        return tr.querySelector('th').textContent.trim() + ': ' + tr.querySelector('.pa-col-' + side).textContent.trim();
      });
      brief.scope = label + ' (' + cells.join('; ') + ')';
      writeBrief();
      track('scope_plan', label);
    });
  }

  // ---------- FAQ: one answer open at a time ----------
  var faqItems = all('#faq details');
  faqItems.forEach(function (d) {
    var s = d.querySelector('summary');
    if (!s) return;
    s.addEventListener('click', function () {
      if (!d.open) faqItems.forEach(function (o) { if (o !== d) o.removeAttribute('open'); });
    });
  });

  // ---------- Brief form: contact.php, then FormSubmit, then the visitor's mail app ----------
  if (form) {
    var status = document.getElementById('film-form-status');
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
        'The model: ' + val('contact-input') + '\n' +
        'Deadline: ' + (val('contact-deadline') || '-') + '\n' +
        'The point: ' + (val('contact-point') || '-') + '\n' +
        'Shot list and notes:\n' + (val('contact-shots') || '-');
      var payload = {
        name: name, email: email, phone: phone || '-', company: company || '-',
        product: '3D product animation' + (brief.shots.length ? ' - ' + brief.shots.join(', ') : ''),
        need: details,
        _subject: 'New animation brief: ' + name + (company ? ' (' + company + ')' : ''),
        _template: 'table', _captcha: 'false'
      };
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      setStatus('Sending your brief...', true);
      var done = function () {
        setStatus("Thank you. Your brief is with us. We'll reply with a scoped plan, scene by scene.", true);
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
