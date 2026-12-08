/* Services hub (d-services.html) on the works/mitsuba.html layout. Reveals come from case-study.js and works-anim.js;
   this file adds the studio clock, play-in-view films, a one-open FAQ, the colourway picker and the click-to-load 3D and 360. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  // ---------- Chennai clock in the closing section ----------
  var clock = document.getElementById('local-time');
  function tick() {
    if (!clock) return;
    try { clock.textContent = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()); }
    catch (e) { clock.textContent = new Date().toLocaleTimeString(); }
  }
  tick(); setInterval(tick, 30000);

  // ---------- Films play only while on screen (never with reduced motion) ----------
  var vids = all('video[data-play-inview]');
  if (reduce) vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });
  else if (vids.length && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { var pr = e.target.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else e.target.pause();
      });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  // ---------- FAQ: one answer open at a time ----------
  var faqs = all('#faq details');
  faqs.forEach(function (d) {
    d.addEventListener('toggle', function () { if (d.open) faqs.forEach(function (o) { if (o !== d) o.open = false; }); });
  });

  // ---------- Sticky service chips: mark the group in the middle of the screen ----------
  var chips = all('[data-dsv-chip]');
  var groupSecs = all('[data-dsv-group]');
  if (chips.length && groupSecs.length && 'IntersectionObserver' in window) {
    var bar = chips[0].parentElement;
    var mark = function (id) {
      chips.forEach(function (c) {
        var on = id && c.getAttribute('href') === '#' + id;
        c.classList.toggle('is-on', !!on);
        if (on) {
          c.setAttribute('aria-current', 'true');
          if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: bar.scrollLeft + c.getBoundingClientRect().left - bar.getBoundingClientRect().left - parseFloat(getComputedStyle(bar).paddingLeft), behavior: reduce ? 'auto' : 'smooth' });
        } else c.removeAttribute('aria-current');
      });
    };
    var seen = {};
    var gio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var cur = null;
      groupSecs.forEach(function (s) { if (seen[s.id]) cur = s.id; });
      mark(cur);
    }, { rootMargin: '-40% 0px -55% 0px' });
    groupSecs.forEach(function (s) { gio.observe(s); });

    // Hide the bar after the last group (it would otherwise ride over the rest of the page)
    var chipBar = document.querySelector('[data-dsv-chips]');
    var lastGroup = groupSecs[groupSecs.length - 1];
    var craf = 0;
    var past = function () {
      craf = 0;
      if (chipBar && lastGroup) chipBar.classList.toggle('is-past', lastGroup.getBoundingClientRect().bottom < chipBar.offsetHeight + 80);
    };
    window.addEventListener('scroll', function () { if (!craf) craf = requestAnimationFrame(past); }, { passive: true });
    past();
  }

  // ---------- Colourway: the fabric cycles on its own until someone picks one ----------
  var fabricImg = document.querySelector('[data-dsv-fabric-img]');
  var fabricBtns = all('[data-dsv-fabric]');
  var names = { 'champagne': 'champagne', 'navy': 'navy', 'gray': 'gray', 'black': 'black', 'pale-pink': 'pale pink' };
  var fabricTimer = null, picked = false, fi = 0;
  function setFabric(i) {
    fi = i;
    var f = fabricBtns[i].getAttribute('data-dsv-fabric');
    fabricBtns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
    if (!fabricImg) return;
    fabricImg.style.opacity = '0.35';
    var next = new Image();
    next.onload = function () {
      fabricImg.src = next.src;
      fabricImg.alt = 'Demo sofa in ' + names[f] + ', one of five fabrics rendered from one model';
      fabricImg.style.opacity = '1';
    };
    next.src = 'assets/ar-vr/sofa-' + f + '.webp';
  }
  fabricBtns.forEach(function (b, i) {
    b.addEventListener('click', function () { picked = true; clearInterval(fabricTimer); setFabric(i); });
  });
  if (fabricImg && fabricBtns.length && !reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      clearInterval(fabricTimer);
      if (!entries[0].isIntersecting || picked) return;
      fabricBtns.forEach(function (b) { new Image().src = 'assets/ar-vr/sofa-' + b.getAttribute('data-dsv-fabric') + '.webp'; });
      fabricTimer = setInterval(function () { if (!picked) setFabric((fi + 1) % fabricBtns.length); }, 2600);
    }, { threshold: 0.5 }).observe(fabricImg);
  }

  // ---------- 3D: nothing loads until the click. Then the poster becomes a live model ----------
  // data-dsv-3d = the .glb path; data-ar adds "view in your room" on phones; data-variants = the starting fabric
  // (adds fabric swatches); data-demo marks a stand-in model.
  var VARIANTS = [['Champagne', '#D8C3A1'], ['Navy', '#1E3577'], ['Gray', '#8E8E8E'], ['Black', '#1d1d1f'], ['Pale Pink', '#E8C4C4']];
  function loadModelViewer() {
    if (window.customElements.get('model-viewer') || document.querySelector('script[data-mv]')) return;
    var sc = document.createElement('script');
    sc.type = 'module';
    sc.src = 'assets/js/vendor/model-viewer.min.js';
    sc.setAttribute('data-mv', '');
    document.head.appendChild(sc);
  }
  function setLabel(btn, text) { btn.lastChild.textContent = text; }
  function badge(media, text) {
    var b = media.querySelector('.dsv-badge');
    if (b) b.lastChild.textContent = text;
  }

  all('[data-dsv-3d]').forEach(function (btn) {
    var label = btn.lastChild.textContent;
    btn.addEventListener('click', function () {
      var media = btn.closest('.dsv-card__media');
      if (!media || media.querySelector('model-viewer')) return;
      loadModelViewer();
      btn.disabled = true;
      setLabel(btn, 'Loading 3D…');
      var start = btn.getAttribute('data-variants');
      var mv = document.createElement('model-viewer');
      mv.setAttribute('src', btn.getAttribute('data-dsv-3d'));
      mv.setAttribute('alt', btn.getAttribute('data-alt') || '3D model. Drag to turn it.');
      mv.setAttribute('camera-controls', '');
      if (!btn.hasAttribute('data-zoom')) mv.setAttribute('disable-zoom', '');
      mv.setAttribute('disable-pan', '');
      mv.setAttribute('touch-action', btn.hasAttribute('data-zoom') ? 'none' : 'pan-y');
      mv.setAttribute('camera-orbit', '-28deg 76deg auto');
      mv.setAttribute('environment-image', btn.getAttribute('data-env') || 'neutral');
      mv.setAttribute('shadow-intensity', '1');
      mv.setAttribute('shadow-softness', '.8');
      mv.setAttribute('interaction-prompt', 'none');
      if (start) mv.setAttribute('variant-name', start);
      if (btn.hasAttribute('data-ar')) {
        mv.setAttribute('ar', '');
        mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
        var arBtn = document.createElement('button');
        arBtn.type = 'button';
        arBtn.slot = 'ar-button';
        arBtn.className = 'dsv-ar-btn';
        arBtn.textContent = 'View in your room';
        mv.appendChild(arBtn);
      }

      var sw = null;
      if (start && !btn.hasAttribute('data-no-swatches')) {
        sw = document.createElement('div');
        sw.className = 'dsv-swatches';
        sw.setAttribute('role', 'group');
        sw.setAttribute('aria-label', 'Fabric');
        VARIANTS.forEach(function (v) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'dsv-sw';
          b.style.setProperty('--c', v[1]);
          b.setAttribute('aria-pressed', String(v[0] === start));
          var t = document.createElement('span');
          t.className = 'sr-only';
          t.textContent = v[0];
          b.appendChild(t);
          b.addEventListener('click', function () {
            mv.variantName = v[0];
            all('.dsv-sw', sw).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
          });
          sw.appendChild(b);
        });
      }

      mv.addEventListener('load', function () {
        if (start) mv.variantName = start;
        media.classList.add('is-3d');
        if (sw) media.appendChild(sw);
        if (btn.hasAttribute('data-demo')) badge(media, 'Demo model');
        media.dispatchEvent(new CustomEvent('dsv:model', { detail: mv }));
      }, { once: true });
      mv.addEventListener('error', function () {
        mv.remove();
        btn.disabled = false;
        setLabel(btn, label);
      }, { once: true });
      media.insertBefore(mv, media.firstChild);
    });
  });

  // ---------- Configurator: fabric and light pickers. Before the model loads they change the poster; after, the live model ----------
  all('[data-dsv-config]').forEach(function (cfg) {
    var stage = cfg.querySelector('.dsv-config__stage');
    var poster = cfg.querySelector('[data-dsv-config-poster]');
    var btn3d = cfg.querySelector('[data-dsv-3d]');
    var fabs = all('[data-dsv-variant]', cfg), lights = all('[data-dsv-light]', cfg);
    var mv = null;
    stage.addEventListener('dsv:model', function (e) {
      mv = e.detail;
      var on = lights.filter(function (l) { return l.getAttribute('aria-pressed') === 'true'; })[0];
      if (on && on.getAttribute('data-tone') !== 'daylight') mv.environmentImage = on.getAttribute('data-dsv-light');
    });
    fabs.forEach(function (f) {
      f.addEventListener('click', function () {
        var v = f.getAttribute('data-dsv-variant');
        fabs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === f)); });
        if (btn3d) btn3d.setAttribute('data-variants', v);
        if (mv) { mv.variantName = v; return; }
        poster.style.opacity = '.35';
        var im = new Image();
        im.onload = function () { poster.src = im.src; poster.alt = 'Demo sofa in ' + v.toLowerCase() + '. Open it in 3D to turn it, recolour it and place it in your room.'; poster.style.opacity = '1'; };
        im.src = f.getAttribute('data-poster');
      });
    });
    lights.forEach(function (l) {
      l.addEventListener('click', function () {
        lights.forEach(function (o) { o.setAttribute('aria-pressed', String(o === l)); });
        var tone = l.getAttribute('data-tone');
        cfg.setAttribute('data-tone', tone);
        // Daylight uses model-viewer's neutral studio light; the others use the matching light map
        var env = tone === 'daylight' ? 'neutral' : l.getAttribute('data-dsv-light');
        if (btn3d) btn3d.setAttribute('data-env', env);
        if (mv) mv.environmentImage = env;
      });
    });
  });

  // ---------- 360: on click, load the turntable frames; drag (or arrow keys) to spin ----------
  all('[data-dsv-360]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var media = btn.closest('.dsv-card__media');
      var poster = media && media.querySelector('img');
      if (!media || !poster || media.classList.contains('is-360')) return;
      var base = btn.getAttribute('data-dsv-360');
      var n = +btn.getAttribute('data-frames') || 36;
      var frames = [], loaded = 0;
      btn.disabled = true;
      setLabel(btn, 'Loading 0%');
      var src = function (i) { return base + (i < 10 ? '0' : '') + i + '.webp'; };
      for (var i = 0; i < n; i++) {
        var im = new Image();
        im.onload = im.onerror = function () {
          loaded++;
          setLabel(btn, 'Loading ' + Math.round(loaded / n * 100) + '%');
          if (loaded === n) ready();
        };
        im.src = src(i);
        frames.push(im);
      }

      function ready() {
        var cur = 0;
        var show = function (i) { cur = ((i % n) + n) % n; poster.src = frames[cur].src; };
        media.classList.add('is-360');
        btn.hidden = true;
        poster.setAttribute('draggable', 'false');

        var stage = document.createElement('div');
        stage.className = 'dsv-360';
        stage.tabIndex = 0;
        stage.setAttribute('role', 'slider');
        stage.setAttribute('aria-label', '360 degree view. Drag or use the arrow keys to turn it.');
        stage.setAttribute('aria-valuemin', '0');
        stage.setAttribute('aria-valuemax', '350');
        var hint = document.createElement('span');
        hint.className = 'dsv-360__hint';
        hint.textContent = 'Drag to spin';
        stage.appendChild(hint);
        media.appendChild(stage);
        var setValue = function () { stage.setAttribute('aria-valuenow', String(cur * (360 / n))); stage.setAttribute('aria-valuetext', cur * (360 / n) + ' degrees'); };

        // One full turn per stage width
        var x0 = null, f0 = 0;
        stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; f0 = cur; stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); hint.style.opacity = '0'; });
        stage.addEventListener('pointermove', function (e) {
          if (x0 === null) return;
          show(f0 - Math.round((e.clientX - x0) / stage.clientWidth * n));
          setValue();
        });
        var end = function () { x0 = null; stage.classList.remove('is-dragging'); };
        stage.addEventListener('pointerup', end);
        stage.addEventListener('pointercancel', end);
        stage.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + (e.key === 'ArrowRight' ? 1 : -1)); setValue(); }
        });

        // One slow turn on open, so it is clear the product spins
        if (!reduce) {
          var k = 0;
          var spin = setInterval(function () {
            if (x0 !== null || ++k > n) { clearInterval(spin); return; }
            show(k); setValue();
          }, 45);
        }
        setValue();
      }
    });
  });

  // ---------- Pipeline: hover (or tap) a step to preview it with its film ----------
  all('[data-dsv-steps]').forEach(function (list) {
    var section = list.closest('section');
    var peek = section && section.querySelector('[data-dsv-peek]');
    if (!peek) return;
    var home = peek.parentElement;
    var media = peek.querySelector('.dsv-peek__media');
    var steps = all('.dsv-step', list);
    var wide = window.matchMedia('(hover: hover) and (min-width: 1024px)');
    var current = null;

    steps.forEach(function (s) {
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.src = s.getAttribute('data-peek-video');
      media.appendChild(v);
      s._peekVideo = v;
      // Size the card to the film's own shape, so the whole frame shows
      v.addEventListener('loadedmetadata', function () { if (v.videoWidth) { v._ratio = v.videoWidth + ' / ' + v.videoHeight; if (v.classList.contains('is-on')) media.style.aspectRatio = v._ratio; } });
      s.setAttribute('aria-expanded', 'false');
    });

    // Desktop: the card rides beside the mouse pointer (eased), flipping left near the right edge
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function aim(x, y) {
      var w = peek.offsetWidth, h = peek.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var nx = x + 28;
      if (nx + w > vw - 16) nx = x - 28 - w;
      tx = Math.max(16, nx);
      ty = Math.max(84, Math.min(vh - h - 16, y - h / 2));
    }
    function draw() { peek.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; }
    function loop() {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; draw();
      raf = (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) ? requestAnimationFrame(loop) : 0;
    }
    function follow() { if (reduce) { cx = tx; cy = ty; draw(); } else if (!raf) raf = requestAnimationFrame(loop); }
    function snap() { cx = tx; cy = ty; draw(); }

    function show(s, e) {
      if (current === s) return;
      var opening = !current;
      if (current) { current.classList.remove('is-on'); current.setAttribute('aria-expanded', 'false'); current._peekVideo.pause(); current._peekVideo.classList.remove('is-on'); }
      current = s;
      s.classList.add('is-on'); s.setAttribute('aria-expanded', 'true');
      list.classList.add('is-peeking');
      if (wide.matches) {
        if (peek.parentElement !== document.body) document.body.appendChild(peek);
        peek.classList.add('is-follow');
        if (e && e.clientX != null) aim(e.clientX, e.clientY);
        else { var r = s.getBoundingClientRect(); tx = Math.max(16, r.left - peek.offsetWidth - 24); ty = Math.max(84, Math.min(window.innerHeight - peek.offsetHeight - 16, r.top)); }
        if (opening) snap(); else follow();
      } else { peek.classList.remove('is-follow'); peek.style.transform = ''; s.appendChild(peek); }
      peek.classList.add('is-on');
      var v = s._peekVideo;
      v.classList.add('is-on');
      if (v._ratio) media.style.aspectRatio = v._ratio;
      if (reduce) { v.preload = 'metadata'; v.load(); }
      else { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    }

    function hide() {
      if (!current) return;
      current.classList.remove('is-on'); current.setAttribute('aria-expanded', 'false');
      current._peekVideo.pause(); current._peekVideo.classList.remove('is-on');
      current = null;
      list.classList.remove('is-peeking');
      peek.classList.remove('is-on');
      if (!wide.matches) { peek.classList.remove('is-follow'); peek.style.transform = ''; if (peek.parentElement !== home) home.appendChild(peek); }
    }

    list.addEventListener('pointermove', function (e) {
      if (!wide.matches || e.pointerType === 'touch' || !current) return;
      aim(e.clientX, e.clientY); follow();
    });

    steps.forEach(function (s) {
      s.addEventListener('pointerenter', function (e) { if (wide.matches && e.pointerType !== 'touch') show(s, e); });
      s.addEventListener('focus', function () { if (wide.matches) show(s); });
      s.addEventListener('click', function (e) {
        if (wide.matches) return;
        if (peek.contains(e.target) && current === s) return;
        if (current === s) hide(); else show(s);
      });
      s.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { hide(); }
        else if ((e.key === 'Enter' || e.key === ' ') && !wide.matches) { e.preventDefault(); if (current === s) hide(); else show(s); }
      });
    });
    list.addEventListener('pointerleave', function () { if (wide.matches) hide(); });
    list.addEventListener('focusout', function (e) { if (wide.matches && !list.contains(e.relatedTarget)) hide(); });
    var onChange = function () { hide(); peek.classList.remove('is-follow'); peek.style.transform = ''; if (peek.parentElement !== home) home.appendChild(peek); };
    if (wide.addEventListener) wide.addEventListener('change', onChange); else if (wide.addListener) wide.addListener(onChange);
  });

  // ---------- Quick brief: services picked in the dropdown become the email subject and body ----------
  all('[data-dsv-pick]').forEach(function (box) {
    var dd = box.querySelector('[data-pick-dd]');
    var btn = box.querySelector('[data-pick-btn]');
    var menu = box.querySelector('[data-pick-menu]');
    var val = box.querySelector('[data-pick-val]');
    var boxes = all('input[type="checkbox"]', menu);
    var go = box.querySelector('[data-pick-go]');
    var label = box.querySelector('[data-pick-label]');
    var note = box.querySelector('[data-pick-note]');
    var base = 'mailto:business@supermajor.in';

    function setOpen(open) {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function update() {
      var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      var subject = picked.length ? 'Project enquiry: ' + picked.join(', ') : 'Project enquiry';
      var body = 'Hi Super Major,\n\nWe need: ' + picked.join(', ') + '\nProduct:\nWhere it will be used:\nTimeline:\n\nThanks,';
      go.href = base + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      go.classList.toggle('is-ready', picked.length > 0);
      btn.classList.toggle('has-value', picked.length > 0);
      val.textContent = picked.length ? picked.join(', ') : 'Select services';
      label.textContent = picked.length ? 'Send brief · ' + picked.length + ' picked' : 'Send a brief';
      note.textContent = picked.length ? 'Opens your email with this filled in.' : 'Pick one or more, then send.';
    }
    btn.addEventListener('click', function () { setOpen(menu.hidden); });
    boxes.forEach(function (b) { b.addEventListener('change', update); });
    document.addEventListener('pointerdown', function (e) { if (!menu.hidden && !dd.contains(e.target)) setOpen(false); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); } });
    dd.addEventListener('focusout', function (e) { if (!menu.hidden && e.relatedTarget && !dd.contains(e.relatedTarget)) setOpen(false); });
    update();
  });
})();
