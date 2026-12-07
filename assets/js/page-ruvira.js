/* Ruvira Offshore case study: scroll scenes. Runs after GSAP, ScrollTrigger and main.min.js (all deferred, in order).
   Without GSAP or with reduced motion, every scene is a plain, readable section. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  // ---------- Numbers count up once ----------
  var nums = $('#rv-nums');
  if (nums && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      all('#rv-nums [data-n]').forEach(function (el) {
        var to = +el.getAttribute('data-n'), suf = el.getAttribute('data-s') || '', t0 = performance.now();
        var step = function (now) {
          var p = Math.min(1, (now - t0) / 1400);
          el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.35 });
    io.observe(nums);
  }

  // ---------- Live screens: the real site, drawn at desktop or phone width and scaled into the device ----------
  var lives = all('.rv-live');
  // The framed site keeps its own scrollbar: draw it that much wider and clip it, so the screen shows only the page
  var sb = (function () { var d = document.createElement('div'); d.style.cssText = 'position:absolute;top:-999px;width:100px;height:100px;overflow:scroll'; document.body.appendChild(d); var w = d.offsetWidth - d.clientWidth; d.remove(); return w; })();
  var fit = function (el) {
    var f = el.querySelector('.rv-live__frame'), vw = +el.getAttribute('data-vw') || 1440, w = el.clientWidth, h = el.clientHeight;
    if (!f || !w) return;
    var k = w / vw;
    f.style.width = (vw + sb + (sb ? 2 : 0)) + 'px';
    f.style.height = Math.ceil(h / k) + 'px';
    f.style.transform = 'scale(' + k + ')';
  };
  var off = function (el) { el.classList.remove('is-on'); var f = el.querySelector('.rv-live__frame'); if (f) f.setAttribute('tabindex', '-1'); };
  lives.forEach(function (el) {
    fit(el);
    var f = el.querySelector('.rv-live__frame'), go = el.querySelector('.rv-live__go');
    if (go) go.addEventListener('click', function () {
      lives.forEach(function (o) { if (o !== el) off(o); });
      el.classList.add('is-on');
      if (f) { f.setAttribute('tabindex', '0'); f.focus({ preventScroll: true }); }
    });
    // Hand the pointer back to the page when the mouse leaves the screen
    el.addEventListener('mouseleave', function (e) { if (e.pointerType !== 'touch') off(el); });
  });
  // On touch screens, a tap outside the screen hands control back
  document.addEventListener('pointerdown', function (e) { lives.forEach(function (el) { if (!el.contains(e.target)) off(el); }); });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function (es) { es.forEach(function (en) { fit(en.target); }); }); lives.forEach(function (el) { ro.observe(el); }); }
  else window.addEventListener('resize', function () { lives.forEach(fit); });

  if (!G || !ST || reduce) return;
  G.registerPlugin(ST);
  document.documentElement.classList.add('rv-js');

  // Reading progress
  G.to('#rv-prog', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  // Story line: words light up as you read
  var line = $('#rv-storyline');
  if (line) line.innerHTML = line.textContent.trim().split(/\s+/).map(function (w) { return '<span class="rv-word">' + w + '</span>'; }).join('');

  var view = $('#rv-view');
  if (view) view.classList.add('is-driven');
  var wall = $('#rv-wall');

  var mm = G.matchMedia();
  mm.add({ big: '(min-width: 821px)', small: '(max-width: 820px)' }, function (ctx) {
    var big = ctx.conditions.big;

    // 1. Hero: circle opens onto the sea, the name flies past, the devices rise
    G.timeline({ scrollTrigger: { trigger: '#rv-hero', start: 'top top', end: '+=160%', pin: true, scrub: 0.7 } })
      .fromTo('#rv-scene', { clipPath: 'circle(9% at 50% 52%)' }, { clipPath: 'circle(110% at 50% 52%)', ease: 'power2.inOut', duration: 1 }, 0)
      .fromTo('#rv-scene-bg', { scale: 1.25 }, { scale: 1, ease: 'none', duration: 1.3 }, 0)
      .fromTo('#rv-giant h1', { scale: 1 }, { scale: big ? 3.2 : 2.4, opacity: 0, ease: 'power2.in', duration: 0.8 }, 0)
      .to('#rv-hmeta', { opacity: 0, y: 30, duration: 0.3 }, 0)
      .fromTo('#rv-devices', { y: 180, rotateX: 28, scale: 0.8, opacity: 0 }, { y: 0, rotateX: 0, scale: 1, opacity: 1, transformPerspective: 1200, ease: 'power3.out', duration: 0.8 }, 0.45)
      .fromTo('#rv-phone', { xPercent: 120, rotate: 16 }, { xPercent: 0, rotate: 5, ease: 'power3.out', duration: 0.7 }, 0.6);

    G.fromTo('#rv-storyline .rv-word', { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#rv-storyline', start: 'top 80%', end: 'bottom 40%', scrub: true } });
    G.from('.rv-facts > div', { y: 40, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.rv-facts', start: 'top 90%' } });

    // 3. Marquee drifts with the scroll
    G.fromTo('#rv-track', { xPercent: 0 }, { xPercent: -35, ease: 'none', scrollTrigger: { trigger: '.rv-marq', start: 'top bottom', end: 'bottom top', scrub: true } });

    // 4. The browser pins and the scroll drives the page inside it
    var long = $('#rv-long');
    if (long && view) {
      G.to(long, { y: function () { return -(long.offsetHeight - view.clientHeight); }, ease: 'none',
        scrollTrigger: { trigger: '#rv-browser', start: big ? 'top 12%' : 'top 18%', end: '+=220%', pin: true, scrub: 0.5, invalidateOnRefresh: true } });
    }

    // 5. Challenge lines rise out of their rules
    all('.rv-line p').forEach(function (p) {
      G.fromTo(p, { yPercent: 110 }, { yPercent: 0, ease: 'power3.out', scrollTrigger: { trigger: p.parentElement, start: 'top 88%', end: 'top 60%', scrub: 0.6 } });
    });

    // 6. Industries: on desktop the section pins and the row travels sideways; on phones it stays a swipe row
    if (wall && big) {
      wall.classList.add('is-pinned');
      var dist = function () { return Math.max(0, wall.scrollWidth - wall.parentElement.clientWidth); };
      G.to(wall, { x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: '#rv-ind', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    }

    // 7. Colours grow from the floor, then the type slides in
    G.fromTo('#rv-stripes > div', { scaleY: 0 }, { scaleY: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '#rv-stripes', start: 'top 85%', end: 'top 25%', scrub: 0.6 } });
    G.fromTo('.rv-aa', { xPercent: -30, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '.rv-typo', start: 'top 90%', end: 'top 50%', scrub: 0.6 } });

    // 8. Feature cards rise in turn
    G.from('#rv-feat > li', { y: 140, opacity: 0, stagger: 0.15, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: '#rv-feat', start: 'top 85%' } });

    // 9. Regions slide up
    G.from('.rv-reg > li', { y: 80, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.rv-reg', start: 'top 85%' } });

    // 10. The laptop and phone rise in, then their screens power on (the phone shows the Ruvira mark first)
    G.from('#rv-devs > div', { y: 90, opacity: 0, stagger: 0.15, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#rv-devs', start: 'top 85%' } });
    var offs = all('#rv-devs .rv-live__off');
    G.set(offs, { opacity: 1 });
    G.to(offs, { opacity: 0, stagger: 0.35, duration: 0.6, delay: 0.7, ease: 'power1.in', scrollTrigger: { trigger: '#rv-devs', start: 'top 70%' } });

    // 12. Next project word grows as it nears; CTA settles in
    G.fromTo('#rv-nextw', { scale: 0.7, xPercent: -10 }, { scale: 1, xPercent: 0, ease: 'none', transformOrigin: 'left center', scrollTrigger: { trigger: '.rv-next', start: 'top bottom', end: 'center center', scrub: true } });
    G.fromTo('.rv-cta h2', { yPercent: 30, opacity: 0.2 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.rv-cta', start: 'top bottom', end: 'top 30%', scrub: true } });

    return function () { if (wall) wall.classList.remove('is-pinned'); };
  });

  // Images and the shared header change the layout after load
  window.addEventListener('load', function () { ST.refresh(); });
  var longImg = $('#rv-long');
  if (longImg && !longImg.complete) longImg.addEventListener('load', function () { ST.refresh(); }, { once: true });
})();
