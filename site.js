/* Motion and navigation polish. No dependencies, no tracking. */
(function () {
  var doc = document;
  var root = doc.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;

  /* Stagger children of marked containers so blocks arrive in reading order. */
  var groups = doc.querySelectorAll('[data-stagger]');
  Array.prototype.forEach.call(groups, function (group) {
    var kids = group.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
      el.style.setProperty('--d', Math.min(i, 6) * 70 + 'ms');
    }
  });

  var items = doc.querySelectorAll('[data-reveal]');

  function show(el) { el.classList.add('is-in'); }

  if (reduce || !canObserve) {
    Array.prototype.forEach.call(items, show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  }

  /* Safety net: anything already on screen but not revealed by a slow observer still shows. */
  window.addEventListener('load', function () {
    window.setTimeout(function () {
      Array.prototype.forEach.call(items, function (el) {
        if (el.classList.contains('is-in')) return;
        var box = el.getBoundingClientRect();
        if (box.top < window.innerHeight && box.bottom > 0) show(el);
      });
    }, 900);
  });

  /* Reading progress bar. */
  var bar = doc.querySelector('.progress span');

  /* Section indicator in the main navigation. */
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('nav a[href^="#"]'));
  var targets = navLinks.map(function (a) {
    return doc.querySelector(a.getAttribute('href'));
  });

  var ticking = false;
  function frame() {
    var scrollTop = window.pageYOffset || root.scrollTop;
    var span = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (span > 0 ? Math.min(1, Math.max(0, scrollTop / span)) : 0) + ')';

    var current = null;
    targets.forEach(function (section) {
      if (section && section.getBoundingClientRect().top <= window.innerHeight * 0.4) current = section;
    });
    // at the page bottom the last sections are often too short to reach the marker, so pick the one filling most of the screen
    if (targets.length && scrollTop + window.innerHeight >= root.scrollHeight - 4) {
      var best = null;
      var bestHeight = 0;
      targets.forEach(function (section) {
        if (!section) return;
        var box = section.getBoundingClientRect();
        var visible = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
        if (visible > bestHeight) { bestHeight = visible; best = section; }
      });
      if (best) current = best;
    }
    navLinks.forEach(function (a) {
      if (current && a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    ticking = false;
  }
  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(frame);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  frame();

  /* In-page links: smooth scroll, then move focus for keyboard and screen readers. */
  Array.prototype.forEach.call(doc.querySelectorAll('a[href^="#"]'), function (link) {
    link.addEventListener('click', function (event) {
      var id = link.getAttribute('href');
      if (!id || id === '#') return;
      var target = doc.querySelector(id);
      if (!target) return;
      event.preventDefault();
      var behavior = reduce ? 'auto' : 'smooth';
      if (target === doc.body) {
        window.scrollTo({ top: 0, behavior: behavior });
      } else {
        target.scrollIntoView({ behavior: behavior, block: 'start' });
      }
      if (!target.hasAttribute('tabindex') && target !== doc.body) target.setAttribute('tabindex', '-1');
      if (target.focus) {
        try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
      }
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });
})();
