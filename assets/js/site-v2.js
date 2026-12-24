/*! Jinlang v2 — first-party progressive enhancement. No dependencies. */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------------------------------------------------------------------
     1. Hero — three real interiors, restrained fade / slow settle. Native JS.
     --------------------------------------------------------------------- */
  var hero = $('[data-hero]');
  if (hero) {
    var slides = $$('.v2-hero-slide', hero);
    var tabs = $$('.v2-hero-tab', hero);
    var currentEl = $('[data-slide-current]', hero);
    var progress = $('.v2-hero-progress i', hero);
    var current = 0;
    var interval = 6500;
    var pausedByHover = false, pausedByFocus = false, pausedByHidden = false;

    if (!reduce) { hero.style.setProperty('--v2-hero-ms', interval + 'ms'); }

    function paint(index) {
      current = ((index % slides.length) + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        var on = i === current;
        s.classList.toggle('is-active', on);
        if (on) { s.removeAttribute('aria-hidden'); } else { s.setAttribute('aria-hidden', 'true'); }
      });
      tabs.forEach(function (t, i) {
        var on = i === current;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
      });
      if (currentEl) { currentEl.textContent = ('0' + (current + 1)).slice(-2); }
      restartProgress();
    }

    function restartProgress() {
      if (reduce || !progress) { return; }
      hero.classList.remove('is-playing', 'is-paused');
      hero.style.setProperty('--v2-hero-ms', interval + 'ms');
      // restart the CSS animation from zero
      void progress.offsetWidth;
      if (!pausedByHover && !pausedByFocus && !pausedByHidden) {
        hero.classList.add('is-playing');
      }
    }

    tabs.forEach(function (t, i) {
      t.setAttribute('role', 'tab');
      t.addEventListener('click', function () { paint(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') { return; }
        e.preventDefault();
        var next = (current + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        paint(next);
        tabs[next].focus();
      });
    });
    $$('.v2-hero-ctrl', hero).forEach(function (b) {
      b.addEventListener('click', function () {
        paint(current + parseInt(b.getAttribute('data-slide-dir'), 10));
      });
    });
    if (progress && !reduce) {
      progress.addEventListener('animationend', function () {
        if (pausedByHover || pausedByFocus || pausedByHidden || document.hidden) { return; }
        paint(current + 1);
      });
    }
    hero.addEventListener('pointerenter', function () {
      pausedByHover = true; hero.classList.add('is-paused');
    });
    hero.addEventListener('pointerleave', function () {
      pausedByHover = false;
      if (!pausedByFocus && !pausedByHidden) { hero.classList.remove('is-paused'); }
    });
    // Touch devices: pointerenter may stick; tapping a tab still works.
    hero.addEventListener('focusin', function () {
      pausedByFocus = true; hero.classList.add('is-paused');
    });
    hero.addEventListener('focusout', function (e) {
      if (e.relatedTarget && hero.contains(e.relatedTarget)) { return; }
      pausedByFocus = false;
      if (!pausedByHover && !pausedByHidden) { hero.classList.remove('is-paused'); }
    });
    document.addEventListener('visibilitychange', function () {
      pausedByHidden = document.hidden;
      if (document.hidden) { hero.classList.add('is-paused'); }
      else if (!pausedByHover && !pausedByFocus) { hero.classList.remove('is-paused'); }
    });
    hero.addEventListener('keydown', function (e) {
      if (e.target && (e.target.closest('a, button, input, textarea, select'))) { return; }
      if (e.key === 'ArrowRight') { paint(current + 1); }
      if (e.key === 'ArrowLeft') { paint(current - 1); }
    });
    paint(0);
  }

  /* ---------------------------------------------------------------------
     2. Search disclosure: dismiss on outside click / Escape.
     --------------------------------------------------------------------- */
  var search = $('.v2-search');
  if (search) {
    document.addEventListener('click', function (e) {
      if (search.open && !search.contains(e.target)) { search.open = false; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && search.open) { search.open = false; var sum = $('summary', search); if (sum) { sum.focus(); } }
    });
    search.addEventListener('toggle', function () {
      if (search.open) { var inp = $('input', search); if (inp && window.innerWidth > 680) { setTimeout(function () { inp.focus(); }, 60); } }
    });
  }

  /* ---------------------------------------------------------------------
     3. Scoped scroll reveal. Core content is visible by default. Only after
        IntersectionObserver is confirmed do we opt elements into the motion
        state — and never under prefers-reduced-motion.
     --------------------------------------------------------------------- */
  var revealTargets = [
    '.v2-intro-copy', '.v2-intro-visual',
    '.v2-systems .v2-section-head', '.v2-systems-grid',
    '.v2-metrics-top', '.v2-metrics-grid',
    '.v2-partners-head', '.v2-partners-wall', '.v2-partners-foot',
    '.v2-ethos-left', '.v2-ethos-list',
    '.v2-notes .v2-section-head', '.v2-notes-grid',
    '.v2-cta-copy', '.v2-cta-side',
    '.v2-footer-brand', '.v2-footer-contact', '.v2-footer-cta', '.v2-footer-social'
  ];
  if (!reduce && 'IntersectionObserver' in window) {
    var queued = [];
    revealTargets.forEach(function (sel) {
      $$(sel).forEach(function (el) {
        el.classList.add('v2-reveal');
        queued.push(el);
      });
    });
    if (queued.length) {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('v2-in-view');
            ro.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      docEl.classList.add('v2-motion-ready');
      queued.forEach(function (el) { ro.observe(el); });
      // Safety net: if anything goes wrong, make everything visible.
      window.setTimeout(function () {
        queued.forEach(function (el) {
          if (!el.classList.contains('v2-in-view') && el.getBoundingClientRect().top < window.innerHeight * 0.92) {
            el.classList.add('v2-in-view');
          }
        });
      }, 900);
    }
  }

  /* ---------------------------------------------------------------------
     4. Metrics — count up once, only when visible and allowed by the user's
        motion preference. Without JS the final figures are already in HTML.
     --------------------------------------------------------------------- */
  // 1997 is a fixed calendar year, never a quantity. Keep it out of the
  // counter engine even if a future template accidentally adds data-count.
  var counters = $$('[data-count]').filter(function (el) {
    return el.getAttribute('data-count') !== '1997' && !el.hasAttribute('data-static');
  });
  if (counters.length && !reduce && 'IntersectionObserver' in window && window.requestAnimationFrame) {
    function animate(el) {
      if (el.dataset.counted === '1') { return; }
      el.dataset.counted = '1';
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      var duration = 900;
      var start = null;
      function frame(ts) {
        if (start === null) { start = ts; }
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) { window.requestAnimationFrame(frame); }
        else { el.textContent = String(target); }
      }
      el.textContent = '0';
      window.requestAnimationFrame(frame);
    }
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          co.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });
    counters.forEach(function (el) { co.observe(el); });
    // Do not run behind a pre-loader; if user prefers no transition we skipped.
  }

  /* ---------------------------------------------------------------------
     5. Footer email capture → RFQ page with email pre-filled by main.js.
        The form is a convenience hand-off, not an email subscription.
     --------------------------------------------------------------------- */
  var footerForm = $('#rtFooterForm');
  if (footerForm) {
    var emailInput = $('#rtFooterEmail', footerForm);
    var note = $('.rt-form-note', footerForm.parentNode);
    var isZh = (docEl.getAttribute('lang') || '').toLowerCase().indexOf('zh') === 0;
    function setNote(msg, bad) {
      if (!note) { return; }
      note.textContent = msg;
      note.classList.toggle('is-invalid', !!bad);
    }
    footerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = (emailInput.value || '').trim();
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 160;
      if (!valid) {
        emailInput.setAttribute('aria-invalid', 'true');
        setNote(isZh ? '请输入有效的邮箱地址，例如 name@company.com。' : 'Please enter a valid email address, for example name@company.com.', true);
        emailInput.focus();
        return;
      }
      emailInput.removeAttribute('aria-invalid');
      setNote(isZh ? '信息已收到，正在前往询价表单…' : 'Thank you — taking you to the RFQ form…', false);
      var dest = '/contact/rfq/?email=' + encodeURIComponent(value) + '#enquiryForm';
      window.location.href = dest;
    });
    if (emailInput) {
      emailInput.addEventListener('input', function () {
        if (emailInput.getAttribute('aria-invalid') === 'true') {
          emailInput.removeAttribute('aria-invalid');
          setNote(isZh ? '您的邮箱仅用于本次询价跟进。' : 'We use your email only to follow up on this enquiry.', false);
        }
      });
    }
  }

  /* ---------------------------------------------------------------------
     6. Close mobile navigation after tapping an in-page anchor or changing
        viewport to desktop; all menu open/close already lives in main.js.
     --------------------------------------------------------------------- */
  var nav = $('#siteNav');
  if (nav) {
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a || window.innerWidth > 1024) { return; }
      var href = a.getAttribute('href') || '';
      // only close for plain links; has-menu is handled by main.js
      if (href && href !== '#') {
        nav.classList.remove('is-open');
        document.body.classList.remove('nav-open');
        var btn = $('.nav-toggle-btn');
        if (btn) { btn.setAttribute('aria-expanded', 'false'); }
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024 && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        document.body.classList.remove('nav-open');
        var b = $('.nav-toggle-btn');
        if (b) { b.setAttribute('aria-expanded', 'false'); }
      }
    });
  }

  /* ---------------------------------------------------------------------
     7. Desktop sticky header: after leaving the top, tuck the brand bar away
        and show a compact 65px black nav with the logo and JINLANG wordmark.
        The change is immediate, so reduced-motion users are not animated.
     --------------------------------------------------------------------- */
  var header = $('#siteHeader');
  if (header) {
    var headerQueued = false;
    function syncHeader() {
      headerQueued = false;
      var compact = window.scrollY > 64 && window.innerWidth > 1024;
      header.classList.toggle('is-compact', compact);
    }
    window.addEventListener('scroll', function () {
      if (!headerQueued) {
        headerQueued = true;
        window.requestAnimationFrame(syncHeader);
      }
    }, { passive: true });
    window.addEventListener('resize', syncHeader);
    syncHeader();
  }

  /* ---------------------------------------------------------------------
     8. Inner pages + homepage v5 sections: the same one-time entrance the
        homepage already uses (opacity + 18px rise). Applied only when
        IntersectionObserver is available and the visitor allows motion, so
        no-JS and reduced-motion users always see everything at rest.
        Grids get a staggered rise (--jl-i * 70ms); the hero copy enters
        first so the headline is never the last thing to appear.
     --------------------------------------------------------------------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var rise = function (el) {
      if (!el || el.classList.contains('v2-reveal') || el.classList.contains('v2-stagger')) { return; }
      el.classList.add('v2-reveal');
    };
    var rises = document.querySelectorAll(
      'section.page-hero > .wrap > div:first-child,' +
      'section.page-section > .wrap > .section-head,' +
      'section.page-section > .wrap > .cat-grid,' +
      'section.page-section > .wrap > .feature-grid,' +
      'section.page-section > .wrap > .gallery-grid,' +
      'section.page-section > .wrap > .resource-grid,' +
      'section.page-section > .wrap > .glossary-grid,' +
      'section.cta-band > .wrap > .cta-band-grid,' +
      '.two-col,.article-block,' +
      'section.v5-factory .v2-section-head,section.v5-factory .v5-factory-grid,section.v5-factory .v5-factory-gallery,' +
      'section.v5-expo .v2-section-head,section.v5-expo .v5-expo-grid'
    );
    for (var ri = 0; ri < rises.length; ri++) { rise(rises[ri]); }
    // grids whose children rise one after another
    var grids = document.querySelectorAll(
      'section.page-section > .wrap > .cat-grid,section.page-section > .wrap > .feature-grid,' +
      'section.page-section > .wrap > .gallery-grid,section.page-section > .wrap > .resource-grid,' +
      'section.page-section > .wrap > .glossary-grid,' +
      'section.v5-factory .v5-factory-grid,section.v5-expo .v5-expo-grid'
    );
    for (var gi = 0; gi < grids.length; gi++) {
      var g = grids[gi];
      g.classList.remove('v2-reveal');
      g.classList.add('v2-stagger');
      var kids = g.children;
      for (var ki = 0; ki < kids.length; ki++) {
        kids[ki].style.setProperty('--jl-i', Math.min(ki, 9));
      }
    }
    var jlRise = document.querySelectorAll('.v2-reveal, .v2-stagger');
    if (jlRise.length) {
      docEl.classList.add('v2-motion-ready');
      // anything already on screen at load enters in the same frame
      var vh0 = window.innerHeight || document.documentElement.clientHeight;
      var firstScreen = [];
      for (var fi = 0; fi < jlRise.length; fi++) {
        var r0 = jlRise[fi].getBoundingClientRect();
        if (r0.top < vh0 * 0.96 && r0.bottom > 0) { firstScreen.push(jlRise[fi]); }
      }
      // enter after one paint so the transition/stagger actually plays
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          for (var fi2 = 0; fi2 < firstScreen.length; fi2++) { firstScreen[fi2].classList.add('v2-in-view'); }
        });
      });
      var jlIO = new IntersectionObserver(function (entries) {
        for (var ei = 0; ei < entries.length; ei++) {
          if (entries[ei].isIntersecting) {
            entries[ei].target.classList.add('v2-in-view');
            jlIO.unobserve(entries[ei].target);
          }
        }
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      for (var oi = 0; oi < jlRise.length; oi++) {
        if (!jlRise[oi].classList.contains('v2-in-view')) { jlIO.observe(jlRise[oi]); }
      }
      // safety net: a target never left hidden if the observer misses it
      window.setTimeout(function () {
        var vh = window.innerHeight || document.documentElement.clientHeight;
        for (var si = 0; si < jlRise.length; si++) {
          var rr = jlRise[si].getBoundingClientRect();
          if (rr.top < vh && rr.bottom > 0) { jlRise[si].classList.add('v2-in-view'); }
        }
      }, 1600);
    }
  }
})();
