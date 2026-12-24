/* Jinlang Curtain & Hardware — progressive interactions (no dependencies) */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Current year in footer */
  $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* Sticky header shadow */
  var header = $(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Mobile navigation + accessible mega menus */
  var navToggle = $(".nav-toggle-btn");
  var siteNav = $("#siteNav");
  function closeMenus(except) {
    $$(".has-menu.is-open").forEach(function (li) {
      if (li !== except) {
        li.classList.remove("is-open");
        var b = $(".nav-link", li);
        if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  }
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var open = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("nav-open", open);
      if (!open) closeMenus(null);
    });
  }
  $$(".has-menu > .nav-link").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      // On desktop the mega panel is reachable by hover; the button toggles it for keyboard/touch.
      var li = btn.parentElement;
      e.preventDefault();
      var willOpen = !li.classList.contains("is-open");
      closeMenus(willOpen ? li : null);
      li.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest && !e.target.closest(".has-menu")) closeMenus(null);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openTrigger = $(".has-menu.is-open > .nav-link");
    var restoreTrigger = openTrigger && openTrigger.parentElement.contains(document.activeElement);
    closeMenus(null);
    if (restoreTrigger) openTrigger.focus();
    if (siteNav && siteNav.classList.contains("is-open") && navToggle) {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open menu");
      document.body.classList.remove("nav-open");
      navToggle.focus();
    }
  });
  $$(".mega a").forEach(function (a) {
    a.addEventListener("click", function () {
      closeMenus(null);
      if (siteNav && siteNav.classList.contains("is-open") && navToggle) {
        siteNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open menu");
        document.body.classList.remove("nav-open");
      }
    });
  });

  /* Hero carousel */
  var hero = $("[data-hero]");
  if (hero) {
    var slides = $$(".hero-slide", hero);
    var dots = $$(".hero-dot", hero);
    var cur = Math.max(0, slides.findIndex(function (s) { return s.classList.contains("is-active"); }));
    var timer = null;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === cur;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
        // Keep hidden slides out of tab order
        s.querySelectorAll("a, button").forEach(function (el) {
          if (on) el.removeAttribute("tabindex");
          else el.setAttribute("tabindex", "-1");
        });
      });
      dots.forEach(function (d, k) {
        d.classList.toggle("is-active", k === cur);
        d.setAttribute("aria-current", k === cur ? "true" : "false");
      });
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      stop();
      if (!reduce && slides.length > 1) timer = setInterval(function () { show(cur + 1); }, 7000);
    }
    dots.forEach(function (d, k) {
      d.addEventListener("click", function () { show(k); start(); });
    });
    var prev = $(".hero-prev", hero), next = $(".hero-next", hero);
    if (prev) prev.addEventListener("click", function () { show(cur - 1); start(); });
    if (next) next.addEventListener("click", function () { show(cur + 1); start(); });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", function (e) {
      if (!hero.contains(e.relatedTarget)) start();
    });
    hero.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { show(cur - 1); start(); }
      if (e.key === "ArrowRight") { show(cur + 1); start(); }
    });
    show(cur);
    start();
  }

  /* Scene rail */
  $$("[data-rail]").forEach(function (wrap) {
    var track = $(".scene-track", wrap);
    var p = $(".scene-prev", wrap), n = $(".scene-next", wrap);
    if (!track) return;
    function step() {
      var card = $(".scene-card", track);
      return card ? card.getBoundingClientRect().width + 24 : 420;
    }
    function state() {
      var max = track.scrollWidth - track.clientWidth - 2;
      if (p) p.disabled = track.scrollLeft <= 2;
      if (n) n.disabled = track.scrollLeft >= max;
    }
    if (p) p.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (n) n.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    track.addEventListener("scroll", function () {
      window.clearTimeout(track._t);
      track._t = window.setTimeout(state, 80);
    }, { passive: true });
    window.addEventListener("resize", state);
    state();
  });

  /* Enquiry form: prefill from ?product= / ?series=, then compose a mailto */
  var form = $("#enquiryForm");
  var statusBox = $("#formStatus");
  if (form) {
    var params = new URLSearchParams(window.location.search);
    var wantProduct = params.get("product") || "";
    var wantSeries = params.get("series") || "";
    var note = $("#enquiryPrefill");
    var seriesSel = form.querySelector('[name="series"]');
    var productSel = form.querySelector('[name="product"]');
    var seriesAliases = {
      roman: "Roman blind headrails",
      drapery: "Drapery tracks",
      motorised: "Motorised tracks",
      partition: "Partition & cubicle tracks",
      partitions: "Partition & cubicle tracks"
    };
    if (seriesSel && wantSeries) {
      var seriesWanted = seriesAliases[wantSeries.toLowerCase()] || wantSeries;
      var seriesOpt = Array.prototype.find.call(seriesSel.options, function (o) {
        return o.value.toLowerCase() === seriesWanted.toLowerCase();
      });
      if (seriesOpt) seriesSel.value = seriesOpt.value;
    }
    var productApplied = false;
    // "multi" is the range-level CTA placeholder, not a model or product name.
    if (productSel && wantProduct && !/^(multi|multiple|all)$/i.test(wantProduct)) {
      if (productSel.tagName === "INPUT") {
        productSel.value = wantProduct;
      } else {
        var prodOpt = Array.prototype.find.call(productSel.options, function (o) {
          return o.value.toLowerCase() === wantProduct.toLowerCase() ||
            o.textContent.toLowerCase().indexOf(wantProduct.toLowerCase()) !== -1;
        });
        if (prodOpt) productSel.value = prodOpt.value;
      }
      productApplied = true;
      if (note) {
        note.innerHTML = "Product interest added from the catalogue: <strong></strong>. Add quantity or destination port to help us quote accurately.";
        note.querySelector("strong").textContent = wantProduct;
        note.classList.add("is-visible");
      }
    }
    var wantInterest = params.get("interest") || "";
    var interestSel = form.querySelector('[name="interest"]');
    if (interestSel && wantInterest) {
      var interestOpt = Array.prototype.find.call(interestSel.options, function (o) {
        return o.value.toLowerCase() === wantInterest.toLowerCase();
      });
      if (interestOpt) interestSel.value = interestOpt.value;
    }
    if (note && wantInterest && !productApplied) {
      var interestLabels = {
        catalogue: "Current catalogue edition",
        samples: "Sample box",
        oem: "OEM / ODM cooperation",
        spares: "Spare parts / accessories",
        quotation: "Product quotation",
        support: "Order or product support",
        other: "Something else"
      };
      note.innerHTML = "Request type: <strong></strong>. Tell us your requirement below.";
      note.querySelector("strong").textContent = interestLabels[wantInterest] || wantInterest;
      note.classList.add("is-visible");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var subject = "Product inquiry — " + (name || "Jinlang website visitor");
      var lines = [];
      lines.push("Name: " + name);
      lines.push("Company: " + String(data.get("company") || ""));
      lines.push("Email: " + email);
      lines.push("Country / market: " + String(data.get("country") || ""));
      lines.push("WhatsApp or phone: " + String(data.get("phone") || ""));
      lines.push("I am a: " + String(data.get("role") || ""));
      lines.push("Series: " + String(data.get("series") || ""));
      lines.push("Product / model: " + String(data.get("product") || ""));
      lines.push("Request type: " + String(data.get("interest") || wantInterest || ""));
      lines.push("Estimated quantity: " + String(data.get("quantity") || ""));
      lines.push("Destination port: " + String(data.get("port") || ""));
      lines.push("Target delivery: " + String(data.get("delivery") || ""));
      lines.push("Drawing / specification link: " + String(data.get("drawing") || ""));
      lines.push("");
      lines.push("Requirement:");
      lines.push(String(data.get("message") || "").trim());
      lines.push("");
      lines.push("— Prepared with the enquiry form at jinlangcurtain.com");
      var mailto = "mailto:info@jinlangcurtain.com?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(lines.join("\r\n"));
      if (statusBox) {
        statusBox.classList.add("is-visible");
        statusBox.classList.remove("is-error");
        statusBox.innerHTML = "";
        var p1 = document.createElement("p");
        p1.textContent = "Your email app should open now with the inquiry ready to send. If it does not open, ";
        var a = document.createElement("a");
        a.href = mailto;
        a.textContent = "click here to open it";
        var p2 = document.createTextNode(", or copy your requirement to info@jinlangcurtain.com. Nothing is sent until you press Send in your email app.");
        statusBox.appendChild(p1);
        statusBox.appendChild(a);
        statusBox.appendChild(p2);
      }
      window.location.href = mailto;
    });
  }
})();
