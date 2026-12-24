/* Jinlang 2026 homepage experience — reveals, carousels, footer email hand-off.
   Progressive enhancement only: the header/menu/form prefill logic stays in main.js. */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var body = document.body || document.documentElement;
  var supportsReveal = "IntersectionObserver" in window;

  /* "rt-js" enables the enhanced carousel layout; "rt-motion" enables hidden
     pre-reveal states and entrance motion. Neither is added without the
     feature it controls, so core copy can never depend on a failed observer. */
  if (supportsReveal) body.classList.add("rt-js");
  if (!reduceMotion && supportsReveal) body.classList.add("rt-motion");

  /* Reveal on scroll ------------------------------------------------------ */
  var revealItems = $$(".rt-reveal");
  if (!body.classList.contains("rt-motion")) {
    revealItems.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    try {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
      revealItems.forEach(function (el) { revealObserver.observe(el); });
      /* Scroll-jumps (End key, scrollbar drag, deep anchors) can skip sections
         completely. Anything already at or above the viewport's 94% line is
         treated as passed, so skipped copy never stays at opacity 0. */
      var revealPassed = 0;
      function revealBehind() {
        if (revealPassed) return;
        revealPassed = window.requestAnimationFrame(function () {
          revealPassed = 0;
          var limit = (window.innerHeight || document.documentElement.clientHeight) * 0.94;
          revealItems.forEach(function (el) {
            if (!el.classList.contains("is-visible") && el.getBoundingClientRect().top < limit) {
              el.classList.add("is-visible");
              revealObserver.unobserve(el);
            }
          });
        });
      }
      window.addEventListener("scroll", revealBehind, { passive: true });
      window.addEventListener("resize", revealBehind, { passive: true });
      revealBehind();
    } catch (err) {
      body.classList.remove("rt-motion");
      revealItems.forEach(function (el) { el.classList.add("is-visible"); });
    }
  }

  /* Hero carousel --------------------------------------------------------- */
  var hero = $("[data-rt-hero]");
  if (hero) {
    var slides = $$(".rt-slide", hero);
    var heroDots = $$(".rt-hero-dot", hero);
    var currentLabel = $("[data-rt-hero-current]", hero);
    var current = 0;
    var timer = null;
    var paused = false;

    function showSlide(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, k) {
        var on = k === current;
        slide.classList.toggle("is-active", on);
        slide.setAttribute("aria-hidden", on ? "false" : "true");
        if ("inert" in slide) {
          if (on) slide.removeAttribute("inert"); else slide.setAttribute("inert", "");
        }
      });
      heroDots.forEach(function (dot, k) {
        dot.classList.toggle("is-active", k === current);
        dot.setAttribute("aria-current", k === current ? "true" : "false");
      });
      if (currentLabel) currentLabel.textContent = String(current + 1).padStart(2, "0");
    }
    function stopHero() { if (timer) { window.clearInterval(timer); timer = null; } }
    function startHero() {
      stopHero();
      if (!reduceMotion && !paused && slides.length > 1) {
        timer = window.setInterval(function () { showSlide(current + 1); }, 5000);
      }
    }
    function stepHero(direction) { showSlide(current + direction); startHero(); }

    heroDots.forEach(function (dot, k) {
      dot.addEventListener("click", function () { showSlide(k); startHero(); });
    });
    var prevHero = $(".rt-hero-prev", hero);
    var nextHero = $(".rt-hero-next", hero);
    if (prevHero) prevHero.addEventListener("click", function () { stepHero(-1); });
    if (nextHero) nextHero.addEventListener("click", function () { stepHero(1); });
    hero.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); stepHero(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); stepHero(1); }
    });
    hero.addEventListener("mouseenter", function () { paused = true; stopHero(); });
    hero.addEventListener("mouseleave", function () { paused = false; startHero(); });
    hero.addEventListener("focusin", function () { paused = true; stopHero(); });
    hero.addEventListener("focusout", function (e) {
      if (!hero.contains(e.relatedTarget)) { paused = false; startHero(); }
    });
    showSlide(0);
    startHero();
  }

  /* Horizontal card rails (product range + events) ------------------------ */
  $$("[data-rt-rail-wrap]").forEach(function (wrap, railIndex) {
    var track = $("[data-rt-rail-track]", wrap);
    if (!track) return;
    var prev = $("[data-rt-prev]", wrap);
    var next = $("[data-rt-next]", wrap);
    var dotsBox = $("[data-rt-dots]", wrap);
    var items = $$(":scope > .rt-range-card, :scope > .rt-act-card", track);
    if (items.length === 0) items = $$(".rt-range-card, .rt-act-card", track);
    var pages = 1;
    var page = 0;
    var railTimer = null;
    var railPaused = false;

    function metrics() {
      var first = items[0];
      var style = window.getComputedStyle(track);
      var gap = parseFloat(style.columnGap || style.gap || "0") || 0;
      var step = first ? first.getBoundingClientRect().width + gap : track.clientWidth;
      var perView = Math.max(1, Math.round((track.clientWidth + gap) / Math.max(step, 1)));
      var totalPages = Math.max(1, Math.ceil(items.length / perView));
      return { max: Math.max(0, track.scrollWidth - track.clientWidth), perView: perView, step: step, total: totalPages };
    }
    function targets(info) {
      var list = [];
      for (var i = 0; i < info.total; i++) list.push(Math.min(info.max, i * info.perView * info.step));
      list[list.length - 1] = info.max;
      return list;
    }
    function buildDots() {
      if (!dotsBox) return;
      dotsBox.removeAttribute("aria-hidden");
      dotsBox.setAttribute("role", "group");
      dotsBox.setAttribute("aria-label", track.getAttribute("aria-label") || "Carousel pages");
      dotsBox.innerHTML = "";
      for (var i = 0; i < pages; i++) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "rt-rail-dot";
        dot.setAttribute("aria-label", "Go to page " + (i + 1) + " of " + pages);
        dot.addEventListener("click", (function (targetIndex) {
          return function () { goTo(targetIndex, true); };
        })(i));
        dotsBox.appendChild(dot);
      }
    }
    function paint() {
      if (!dotsBox) return;
      $$(".rt-rail-dot", dotsBox).forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === page);
        dot.setAttribute("aria-current", i === page ? "true" : "false");
      });
      if (prev) prev.disabled = page <= 0;
      if (next) next.disabled = page >= pages - 1;
    }
    function syncFromScroll() {
      var info = metrics();
      if (info.total !== pages) { pages = info.total; page = Math.min(page, pages - 1); buildDots(); }
      if (info.max <= 1) { page = 0; paint(); return; }
      var positions = targets(info);
      var nearest = 0;
      var distance = Infinity;
      positions.forEach(function (x, i) {
        var d = Math.abs(track.scrollLeft - x);
        if (d < distance) { distance = d; nearest = i; }
      });
      page = nearest;
      paint();
    }
    function goTo(index, byUser) {
      var info = metrics();
      if (info.total !== pages) { pages = info.total; page = Math.min(page, pages - 1); buildDots(); }
      page = Math.max(0, Math.min(pages - 1, index));
      var x = targets(info)[page] || 0;
      // Immediate positioning is deliberate: smooth scrolling combined with
      // CSS scroll-snap can stall the rail at its start on some engines.
      track.scrollLeft = x;
      paint();
      if (byUser) restartRail();
    }
    function stopRail() { if (railTimer) { window.clearInterval(railTimer); railTimer = null; } }
    function restartRail() {
      stopRail();
      if (!reduceMotion && !railPaused && pages > 1) {
        railTimer = window.setInterval(function () {
          var info = metrics();
          goTo(page >= info.total - 1 ? 0 : page + 1, false);
        }, 4500 + railIndex * 350);
      }
    }
    if (prev) prev.addEventListener("click", function () { goTo(page - 1, true); });
    if (next) next.addEventListener("click", function () { goTo(page + 1, true); });
    var scrollTick = false;
    track.addEventListener("scroll", function () {
      if (scrollTick) return;
      scrollTick = true;
      window.requestAnimationFrame(function () { scrollTick = false; syncFromScroll(); });
    }, { passive: true });
    wrap.addEventListener("mouseenter", function () { railPaused = true; stopRail(); });
    wrap.addEventListener("mouseleave", function () { railPaused = false; restartRail(); });
    wrap.addEventListener("focusin", function () { railPaused = true; stopRail(); });
    wrap.addEventListener("focusout", function (e) {
      if (!wrap.contains(e.relatedTarget)) { railPaused = false; restartRail(); }
    });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" && document.activeElement === track) { e.preventDefault(); goTo(page + 1, true); }
      if (e.key === "ArrowLeft" && document.activeElement === track) { e.preventDefault(); goTo(page - 1, true); }
    });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        var info = metrics();
        if (info.total !== pages) { pages = info.total; page = Math.min(page, pages - 1); buildDots(); paint(); }
        restartRail();
      }, 160);
    });

    // First layout pass after styles settle.
    window.requestAnimationFrame(function () {
      var info = metrics();
      pages = info.total;
      page = 0;
      buildDots();
      paint();
      restartRail();
    });
  });

  /* Footer email hand-off to the RFQ form -------------------------------- */
  var footerForm = $("#rtFooterForm");
  if (footerForm) {
    var footerEmail = $("#rtFooterEmail", footerForm);
    var errorNode = null;
    function setFooterError(message) {
      if (!errorNode) {
        errorNode = document.createElement("p");
        errorNode.className = "rt-form-error";
        errorNode.setAttribute("role", "alert");
        footerForm.insertAdjacentElement("afterend", errorNode);
      }
      errorNode.textContent = message || "";
      footerForm.classList.toggle("is-invalid", Boolean(message));
      if (footerEmail) {
        footerEmail.classList.toggle("is-invalid", Boolean(message));
        if (message) footerEmail.setAttribute("aria-invalid", "true");
        else footerEmail.removeAttribute("aria-invalid");
      }
    }
    if (footerEmail) footerEmail.addEventListener("input", function () { if (errorNode && errorNode.textContent) setFooterError(""); });
    footerForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = footerEmail ? footerEmail.value.trim() : "";
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      if (!valid) {
        setFooterError(email ? "Please check the email address and try again." : "Please enter your business email.");
        if (footerEmail) footerEmail.focus();
        return;
      }
      setFooterError("");
      window.location.href = "/contact/rfq/?email=" + encodeURIComponent(email);
    });
  }

  /* Prefill the RFQ email when arriving from the footer hand-off ---------- */
  var rfqEmail = $("#f-email");
  if (rfqEmail && !rfqEmail.value) {
    var query = new URLSearchParams(window.location.search);
    var wantedEmail = query.get("email");
    if (wantedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wantedEmail)) {
      rfqEmail.value = wantedEmail;
      rfqEmail.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  /* Back to top ----------------------------------------------------------- */
  $$("[data-rt-top], .rt-to-top").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var topTarget = document.getElementById("top") || document.body;
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      if (topTarget && typeof topTarget.focus === "function") {
        if (!topTarget.hasAttribute("tabindex")) topTarget.setAttribute("tabindex", "-1");
        window.setTimeout(function () { topTarget.focus({ preventScroll: true }); }, reduceMotion ? 0 : 300);
      }
    });
  });

  /* Header solid state (main.js covers .site-header; this is a safety net) - */
  var rtHeader = $(".rt-header");
  if (rtHeader) {
    var onHeaderScroll = function () { rtHeader.classList.toggle("is-stuck", window.scrollY > 12); };
    onHeaderScroll();
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
  }
})();
