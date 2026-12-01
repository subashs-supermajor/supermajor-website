document.addEventListener('DOMContentLoaded', function () {
  var rows = [].slice.call(document.querySelectorAll('[data-every-stage-row]'));
  function show(row) { row.style.opacity = '1'; row.style.transform = 'translateY(0)'; }
  if (!('IntersectionObserver' in window)) { rows.forEach(show); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      show(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.18 });
  rows.forEach(function (r) { io.observe(r); });
});

document.addEventListener('DOMContentLoaded', function () {
  var videos = [].slice.call(document.querySelectorAll('video[data-inview]'));
  if (!videos.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        var p = e.target.play();
        if (p && p.catch) p.catch(function () { });
      } else {
        e.target.pause();
      }
    });
  }, { threshold: 0.25 });
  videos.forEach(function (v) { io.observe(v); });
});

// FAQ: one answer open at a time. The answer shows and hides natively; the icon and row
// highlight transition off the single [open] attribute, so they always move in sync.
document.addEventListener('DOMContentLoaded', function () {
  var items = [].slice.call(document.querySelectorAll('#faq details'));
  if (!items.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  items.forEach(function (d) {
    var summary = d.querySelector('summary');
    if (!summary) return;
    summary.addEventListener('click', function () {
      if (!d.open) items.forEach(function (o) { if (o !== d) o.removeAttribute('open'); });
    });
  });

  // FAQ scroll reveal: each item slides up into view as the section is scrolled to
  if (reduce) {
    items.forEach(function (d) { d.classList.add('faq-in'); });
  } else if ('IntersectionObserver' in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = items.indexOf(e.target);
        setTimeout(function () { e.target.classList.add('faq-in'); }, i * 70);
        revealIO.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
    items.forEach(function (d) { revealIO.observe(d); });
  } else {
    items.forEach(function (d) { d.classList.add('faq-in'); });
  }
});

document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('render-form');
  if (!form) return;
  var status = document.getElementById('render-form-status');
  var btn = form.querySelector('button[type="submit"]');
  var btnText = btn ? btn.innerHTML : '';

  function setStatus(msg, ok) {
    status.textContent = msg;
    status.style.color = ok ? '#7FD6A4' : '#FF6A38';
    status.classList.remove('hidden');
  }

  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.elements._gotcha && form.elements._gotcha.value) return;

    var name = val('contact-name');
    var email = val('contact-email');
    var company = val('contact-company');
    var phone = val('contact-phone');
    var images = val('contact-images');
    var details =
      'Phone: ' + (phone || '-') + '\n' +
      'What they have: ' + val('contact-input') + '\n' +
      'Images they need: ' + (images || '-') + '\n' +
      'Where the images will live: ' + (val('contact-placement') || '-') + '\n' +
      'Deadline: ' + (val('contact-deadline') || '-');

    var payload = {
      name: name,
      email: email,
      phone: phone || '-',
      company: company || '-',
      product: '3D product rendering' + (images ? ' - ' + images : ''),
      need: details,
      _subject: 'New 3D rendering brief: ' + name + (company ? ' (' + company + ')' : ''),
      _template: 'table',
      _captcha: 'false'
    };

    if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
    setStatus('Sending your brief...', true);

    function done() {
      setStatus("Thank you! Your brief has been sent. We'll come back with how we'd build it.", true);
      form.reset();
    }

    function openMailApp() {
      var body = 'Name: ' + name + '\nEmail: ' + email + '\nCompany: ' + (company || '-') + '\n\n' + details;
      window.location.href = 'mailto:business@supermajor.in?subject=' +
        encodeURIComponent(payload._subject) + '&body=' + encodeURIComponent(body);
      setStatus('Opening your email app to send this to business@supermajor.in.', true);
    }

    var json = { 'Content-Type': 'application/json', 'Accept': 'application/json' };

    // 1. Site mail script, 2. FormSubmit relay, 3. the visitor's own mail app
    fetch('../contact.php', { method: 'POST', headers: json, body: JSON.stringify(payload) })
      .then(function (res) {
        if (!res.ok) throw new Error('contact.php ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.success) throw new Error('contact.php failed');
        done();
      })
      .catch(function () {
        return fetch('https://formsubmit.co/ajax/business@supermajor.in', { method: 'POST', headers: json, body: JSON.stringify(payload) })
          .then(function (res) { return res.json(); })
          .then(function (data) {
            if (data && (data.success === true || data.success === 'true')) return done();
            throw new Error('FormSubmit failed');
          })
          .catch(openMailApp);
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.innerHTML = btnText; }
      });
  });
});
