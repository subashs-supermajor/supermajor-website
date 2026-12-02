/* Services hub: studio clock, videos, one-model story, service index, fit picker, proof rail and FAQ. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !reduce && !!(window.gsap && window.ScrollTrigger);
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function play(v) { if (!v || reduce) return; var p = v.play(); if (p && p.catch) p.catch(function () { }); }

  // Chennai clock in the closing section
  var clock = document.getElementById('local-time');
  function tick() {
    if (!clock) return;
    try {
      clock.textContent = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());
    } catch (e) { clock.textContent = new Date().toLocaleTimeString(); }
  }
  tick(); setInterval(tick, 30000);

  // Inline videos play only while on screen (never for reduced motion)
  var vids = all('video[data-play-inview]');
  if (vids.length && !reduce && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) play(e.target); else e.target.pause();
      });
    }, { threshold: 0.4 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  // Layered media that wipes from one frame to the next; only the visible layer's video plays
  function layerStack(root) {
    var layers = all('[data-sx-layer]', root);
    var current = 0, inView = false;
    function syncVideos() {
      layers.forEach(function (l, n) {
        var v = l.querySelector('video');
        if (!v) return;
        if (n === current && inView) play(v); else v.pause();
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        syncVideos();
      }, { threshold: 0.2 }).observe(root);
    }
    return function show(i) {
      if (i === current || !layers[i]) return;
      layers.forEach(function (l, n) { l.classList.remove('is-prev'); if (n !== i) l.classList.remove('is-on'); });
      layers[current].classList.add('is-prev');
      layers[i].classList.add('is-on');
      current = i;
      syncVideos();
    };
  }

  // Hero: copy drifts up slower than the page, the film eases in
  var hero = document.getElementById('service-hero');
  if (hero && hasGsap) {
    var heroCopy = hero.querySelector('[data-reveal-group]');
    var heroVideo = hero.querySelector('video');
    var heroScroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    if (heroCopy) gsap.to(heroCopy, { yPercent: 14, ease: 'none', scrollTrigger: heroScroll });
    if (heroVideo) gsap.fromTo(heroVideo, { scale: 1 }, { scale: 1.08, ease: 'none', scrollTrigger: heroScroll });
  }

  // Video section: card rises up from below and scales smoothly on scroll
  var vidSec = document.querySelector('[data-sx-vidsec]');
  var vidCard = document.querySelector('[data-sx-vidcard]');
  if (vidSec && vidCard && hasGsap) {
    gsap.fromTo(
      vidCard,
      { y: 90, scale: 0.72, opacity: 0.45 },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: vidSec,
          start: 'top 85%',
          end: 'center center',
          scrub: 0.5
        }
      }
    );
  }

  // Service index: the sticky panel follows the service in the middle of the screen
  var index = document.querySelector('[data-sx-index]');
  var fabricTimer = null, fabricPicked = false;
  var fabrics = ['navy', 'champagne', 'gray', 'black', 'pale-pink'];
  var fabricNames = { 'navy': 'navy', 'champagne': 'champagne', 'gray': 'gray', 'black': 'black', 'pale-pink': 'pale pink' };
  var swatches = all('[data-fabric]');
  var fabricImgs = all('[data-sx-fabric-img]');
  function setFabric(name) {
    fabricImgs.forEach(function (img) {
      img.src = 'assets/ar-vr/sofa-' + name + '.webp';
      if (img.alt) img.alt = 'Demo sofa in ' + fabricNames[name] + ', one of five configurable fabrics';
    });
    swatches.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fabric') === name)); });
  }
  swatches.forEach(function (b) {
    b.addEventListener('click', function () {
      fabricPicked = true;
      clearInterval(fabricTimer);
      setFabric(b.getAttribute('data-fabric'));
    });
  });
  function cycleFabrics(on) {
    clearInterval(fabricTimer);
    if (!on || fabricPicked || reduce) return;
    fabrics.forEach(function (f) { new Image().src = 'assets/ar-vr/sofa-' + f + '.webp'; });
    var k = 0;
    fabricTimer = setInterval(function () { k = (k + 1) % fabrics.length; setFabric(fabrics[k]); }, 1800);
  }

  if (index) {
    var items = all('[data-sx-item]', index);
    var panel = index.querySelector('[data-sx-panel]');
    var showPanel = layerStack(panel);
    var panelNum = panel.querySelector('[data-sx-slate-num]');
    var panelLabel = panel.querySelector('[data-sx-slate-label]');
    var wide = window.matchMedia('(min-width: 1024px)');
    var active = 0;
    var activate = function (i) {
      if (i === active || i < 0) return;
      active = i;
      items.forEach(function (it, k) { it.classList.toggle('is-on', k === i); });
      showPanel(i);
      panelNum.textContent = pad(i + 1) + ' / ' + pad(items.length);
      panelLabel.textContent = items[i].getAttribute('data-sx-slate');
      cycleFabrics(i === 4);
    };
    if ('IntersectionObserver' in window) {
      var iio = new IntersectionObserver(function (entries) {
        if (!wide.matches) return;
        entries.forEach(function (e) { if (e.isIntersecting) activate(items.indexOf(e.target)); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      items.forEach(function (it) { iio.observe(it); });
    } else {
      index.classList.add('is-static');
    }
    items.forEach(function (it, i) {
      it.addEventListener('mouseenter', function () { if (wide.matches) activate(i); });
      it.addEventListener('focusin', function () { if (wide.matches) activate(i); });
    });
    panel.addEventListener('click', function () {
      var link = items[active].querySelector('[data-sx-link]');
      if (link) link.click();
    });
  }

  // Find your fit: three answers point to one service
  var fit = document.querySelector('[data-sx-fit]');
  if (fit) {
    var SERVICES = {
      looks: ['3D Product Rendering Services', 'services/3d-product-rendering', 'Studio stills from one model, in every colourway, angle and crop.'],
      works: ['3D Product Animation Services', 'services/product-animation', 'A launch film or exploded view that shows the parts and how they move.'],
      'try': ['AR Product Visualization & 3D Configurators', 'services/ar-vr-experiences', 'A 3D viewer, AR view or configurator that buyers use on the product page.'],
      variants: ['Gen AI Product Content', 'services/generative-ai', 'Scenes and backgrounds explored fast around a CAD-accurate model. A person approves every frame.']
    };
    var HAVE = {
      cad: 'CAD gives us the most accurate model to start from.',
      photos: 'We model from photos or sketches and check proportions with you.',
      sample: 'A physical sample works too. We model from it.',
      idea: 'A sketch or reference images are enough to start the model.'
    };
    var WHERE = {
      store: 'Marketplace crops and white-background stills come from the same model.',
      social: 'Short cut-downs for ads and social come from the same model.',
      launch: 'Film and stills can be ready before the product ships.',
      page: 'The same model can also run in a web 3D viewer or AR view on your page.'
    };
    var result = fit.querySelector('[data-sx-fit-result]');
    var wait = fit.querySelector('[data-sx-fit-wait]');
    var out = fit.querySelector('[data-sx-fit-out]');
    var nameEl = fit.querySelector('[data-sx-fit-name]');
    var whyEl = fit.querySelector('[data-sx-fit-why]');
    var linkEl = fit.querySelector('[data-sx-fit-link]');
    var value = function (q) { var el = fit.querySelector('input[name="fit-' + q + '"]:checked'); return el ? el.value : ''; };
    fit.addEventListener('change', function () {
      var have = value('have'), need = value('need'), where = value('where');
      var answered = [have, need, where].filter(Boolean).length;
      if (answered < 3) {
        wait.textContent = answered + ' of 3 answered. ' + (need ? 'Nearly there.' : 'The second question decides the service.');
        return;
      }
      var s = SERVICES[need];
      nameEl.textContent = s[0];
      whyEl.textContent = s[2] + ' ' + HAVE[have] + ' ' + WHERE[where];
      linkEl.href = s[1];
      linkEl.textContent = 'See ' + s[0];
      linkEl.setAttribute('data-track-label', 'Services: Find your fit, ' + s[0]);
      wait.hidden = true;
      out.hidden = false;
      result.classList.remove('is-new');
      void result.offsetWidth;
      result.classList.add('is-new');
    });
  }

  // Cursor label over media, mouse only
  if (finePointer && !reduce) {
    var cursor = document.createElement('div');
    cursor.className = 'sx-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursor);
    all('[data-sx-cursor]').forEach(function (el) {
      el.addEventListener('pointerenter', function () { cursor.textContent = el.getAttribute('data-sx-cursor'); cursor.classList.add('is-on'); });
      el.addEventListener('pointerleave', function () { cursor.classList.remove('is-on'); });
      el.addEventListener('pointermove', function (e) { cursor.style.transform = 'translate3d(' + (e.clientX + 16) + 'px,' + (e.clientY + 16) + 'px,0)'; });
    });
  }

  // Proof: arrows step one card, buttons disable at either end
  var proofRail = document.querySelector('[data-rail]');
  if (proofRail) {
    var cards = all('.svc-card', proofRail);
    var prev = document.querySelector('[data-rail-prev]');
    var next = document.querySelector('[data-rail-next]');
    var nearest = function () {
      var best = 0, dist = Infinity;
      cards.forEach(function (c, i) {
        var d = Math.abs(c.offsetLeft - proofRail.scrollLeft);
        if (d < dist) { dist = d; best = i; }
      });
      return best;
    };
    var go = function (i) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      proofRail.scrollTo({ left: cards[i].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    };
    var sync = function () {
      if (prev) prev.disabled = proofRail.scrollLeft <= 2;
      if (next) next.disabled = proofRail.scrollLeft + proofRail.clientWidth >= proofRail.scrollWidth - 2;
    };
    if (prev) prev.addEventListener('click', function () { go(nearest() - 1); });
    if (next) next.addEventListener('click', function () { go(nearest() + 1); });
    var queued = false;
    proofRail.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; sync(); });
    }, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  }

  // FAQ: one answer open at a time. The answer shows and hides natively; the icon and row
  // highlight transition off the single [open] attribute, so they always move in sync.
  var faqDetails = all('#faq details');
  faqDetails.forEach(function (d) {
    var summary = d.querySelector('summary');
    if (!summary) return;
    summary.addEventListener('click', function () {
      if (!d.open) faqDetails.forEach(function (o) { if (o !== d) o.removeAttribute('open'); });
    });
  });

  // FAQ scroll reveal: each item slides up into view as the section is scrolled to
  if (reduce) {
    faqDetails.forEach(function (d) { d.classList.add('faq-in'); });
  } else if ('IntersectionObserver' in window) {
    var faqRevealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = faqDetails.indexOf(e.target);
        setTimeout(function () { e.target.classList.add('faq-in'); }, i * 70);
        faqRevealIO.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
    faqDetails.forEach(function (d) { faqRevealIO.observe(d); });
  } else {
    faqDetails.forEach(function (d) { d.classList.add('faq-in'); });
  }

  // Orbit showcase: scroll-driven center scaling text + circular orbiting cards (desktop >= 1024px)
  var orbit = document.querySelector('[data-sx-orbit]');
  if (orbit && hasGsap && window.matchMedia('(min-width: 1024px)').matches) {
    var orbitCenter = orbit.querySelector('[data-sx-orbit-center]');
    var orbitRing = orbit.querySelector('[data-sx-orbit-ring]');
    var orbitCards = all('[data-sx-orbit-card]', orbit);
    var totalOrbit = orbitCards.length;

    function layoutOrbit(progress) {
      var rect = orbitRing.getBoundingClientRect();
      var rx = Math.min(rect.width * 0.37, 430);
      var ry = Math.min(rect.height * 0.35, 290);
      var rScale = 0.28 + progress * 0.72;
      var spin = progress * 0.55;
      if (orbitCenter) {
        var cScale = 0.58 + progress * 0.54;
        var cAlpha = Math.min(1, 0.55 + progress * 0.45);
        orbitCenter.style.transform = 'scale(' + cScale.toFixed(3) + ')';
        orbitCenter.style.opacity = cAlpha.toFixed(3);
      }
      orbitCards.forEach(function (card, idx) {
        var angle = (idx / totalOrbit) * Math.PI * 2 - Math.PI / 2 + spin;
        var x = Math.cos(angle) * rx * rScale;
        var y = Math.sin(angle) * ry * rScale;
        var cardScale = 0.58 + progress * 0.42;
        var cardAlpha = Math.min(1, 0.15 + progress * 1.15);
        card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + cardScale.toFixed(3) + ')';
        card.style.opacity = cardAlpha.toFixed(3);
      });
    }

    layoutOrbit(0);
    ScrollTrigger.create({
      trigger: orbit.closest('section'),
      start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * 1.35); },
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) { layoutOrbit(self.progress); }
    });
  }

  // 3-line clamp + "Know more" toggle for service descriptions exceeding 3 lines
  var knowMoreBtns = all('[data-sx-knowmore]');
  function syncKnowMore() {
    knowMoreBtns.forEach(function (btn) {
      var copy = btn.previousElementSibling;
      if (!copy) return;
      var wasExpanded = copy.classList.contains('is-expanded');
      copy.classList.remove('is-expanded');
      copy.classList.add('is-clamped');
      var overflows = copy.scrollHeight > copy.clientHeight + 2;
      btn.hidden = !overflows;
      if (wasExpanded && overflows) {
        copy.classList.remove('is-clamped');
        copy.classList.add('is-expanded');
      }
    });
  }
  knowMoreBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var copy = btn.previousElementSibling;
      if (!copy) return;
      var expanded = copy.classList.toggle('is-expanded');
      copy.classList.toggle('is-clamped', !expanded);
      btn.setAttribute('aria-expanded', String(expanded));
      btn.innerHTML = expanded
        ? 'Show less <iconify-icon icon="lucide:minus" aria-hidden="true"></iconify-icon>'
        : 'Know more <iconify-icon icon="lucide:plus" aria-hidden="true"></iconify-icon>';
    });
  });
  syncKnowMore();
  window.addEventListener('resize', syncKnowMore, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncKnowMore);

  // Pinned sections change the page height once images arrive
  if (hasGsap) window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
