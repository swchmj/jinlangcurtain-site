/* Image-slot badges for the Jinlang website (2026-12-23, v4).
 * Every content <img> registered in _tools/site_imgslots.py receives a unique
 * data-slot="IMG-nn" plus data-slot-title / data-slot-ratio at build time.
 *
 * Review mode only: badges are created when the page URL carries ?slots=1.
 * Without that parameter this script does nothing at all (zero DOM, zero
 * observers), so normal visitors see only real photographs.
 *
 * In review mode each visible content image shows one orange tag at the
 * top-left of its visible area: "IMG-nn · 中文位置 · 建议比例".
 * - No dependencies; works with the site's strict script-src 'self' CSP.
 * - Re-tracks the image on resize, load, and when slides / reveal states
 *   change class, style, hidden or aria-hidden.
 */
(function () {
  'use strict';

  var TAG = 'imgslt-tag';
  var items = [];
  var rafId = 0;
  var active = true;

  function nearestPositionedHost(img) {
    var imgPos = window.getComputedStyle(img).position;
    if (imgPos === 'absolute' || imgPos === 'fixed') {
      // Its containing block is an ancestor (offsetParent), never force the
      // image's parent to relative: that would move the image itself.
      return img.offsetParent || img.parentElement;
    }
    var parent = img.parentElement;
    if (!parent) return null;
    var pos = window.getComputedStyle(parent).position;
    if (pos === 'static') {
      parent.style.position = 'relative';
    }
    return parent;
  }

  function addBadge(img) {
    var slot = img.getAttribute('data-slot');
    if (!slot) return null;
    var host = nearestPositionedHost(img);
    if (!host) return null;
    var badge = document.createElement('span');
    badge.className = TAG;
    badge.setAttribute('data-for', slot);
    badge.setAttribute('aria-hidden', 'true');
    var title = img.getAttribute('data-slot-title') || '';
    var ratio = img.getAttribute('data-slot-ratio') || '';
    badge.textContent = slot + (title ? ' · ' + title : '') + (ratio ? ' · 建议 ' + ratio : '');
    badge.style.display = 'none';
    host.appendChild(badge);
    return { img: img, host: host, badge: badge };
  }

  function place(item) {
    var img = item.img;
    var host = item.host;
    var badge = item.badge;
    if (!active) {
      badge.style.display = 'none';
      return;
    }
    if (!img.isConnected || !host.isConnected) {
      badge.style.display = 'none';
      return;
    }
    // An inactive hero slide is opacity:0 / visibility:hidden: its photo is
    // not on screen, so neither is its tag.
    var slide = img.closest ? img.closest('.v2-hero-slide') : null;
    if (slide && !slide.classList.contains('is-active')) {
      badge.style.display = 'none';
      return;
    }
    var ir = img.getBoundingClientRect();
    if (ir.width < 2 || ir.height < 2) {
      badge.style.display = 'none';
      return;
    }
    // Visible photo rectangle = intersection of the image box and the host box.
    var hr = host.getBoundingClientRect();
    var visLeft = Math.max(ir.left, hr.left);
    var visRight = Math.min(ir.right, hr.right);
    var visTop = Math.max(ir.top, hr.top);
    var visBottom = Math.min(ir.bottom, hr.bottom);
    if (visRight - visLeft < 2 || visBottom - visTop < 2) {
      badge.style.display = 'none';
      return;
    }
    // Host-local top-left of the visible photo rectangle (+ 8px inset), kept
    // inside that rectangle so tiny images never get a floating tag.
    var pad = 8;
    var avail = Math.max(60, Math.floor(visRight - visLeft - pad * 2));
    // Narrow photo (mobile): clamp the tag to the photo width; if the full
    // text cannot fit on one line it switches to a compact two-line label.
    badge.style.maxWidth = avail + 'px';
    badge.classList.remove('is-compact');
    var oneLineW = badge.scrollWidth;
    if (oneLineW > avail + 1) {
      badge.classList.add('is-compact');
    }
    var bw = badge.offsetWidth;
    var bh = badge.offsetHeight;
    var minX = visLeft - hr.left - host.clientLeft + host.scrollLeft + pad;
    var maxX = visRight - hr.left - host.clientLeft + host.scrollLeft - bw - pad;
    var minY = visTop - hr.top - host.clientTop + host.scrollTop + pad;
    var maxY = visBottom - hr.top - host.clientTop + host.scrollTop - bh - pad;
    var x = maxX < minX ? minX : maxX > minX ? Math.min(minX, maxX) : minX;
    if (maxX < minX) x = visLeft - hr.left - host.clientLeft + host.scrollLeft + 4;
    var y = maxY < minY ? minY : Math.min(minY, maxY);
    if (maxY < minY) y = visTop - hr.top - host.clientTop + host.scrollTop + 4;
    badge.style.display = '';
    badge.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }

  function placeAll() {
    rafId = 0;
    for (var i = 0; i < items.length; i++) place(items[i]);
  }

  function schedule() {
    if (rafId) return;
    rafId = window.requestAnimationFrame(placeAll);
  }

  function init() {
    if (items.length) return;
    var imgs = document.querySelectorAll('img[data-slot]');
    for (var i = 0; i < imgs.length; i++) {
      var item = addBadge(imgs[i]);
      if (!item) continue;
      items.push(item);
      imgs[i].addEventListener('load', schedule);
      imgs[i].addEventListener('error', schedule);
    }
    if (!items.length) return;
    placeAll();

    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('load', schedule);
    window.addEventListener('orientationchange', schedule);

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(schedule);
      for (var j = 0; j < items.length; j++) {
        ro.observe(items[j].img);
        ro.observe(items[j].host);
      }
    }

    if (typeof MutationObserver === 'function') {
      var mo = new MutationObserver(function (mutations) {
        for (var k = 0; k < mutations.length; k++) {
          // Ignore our own inline style updates on badges (prevents a loop).
          var t = mutations[k].target;
          if (t && t.nodeType === 1 && t.classList && t.classList.contains(TAG)) continue;
          schedule();
          return;
        }
      });
      mo.observe(document.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
      });
    }
  }

  function isLocalPreview() {
    var h = window.location.hostname || '';
    return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
  }

  function addToggle() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'imgslt-toggle';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.textContent = active ? '换图标记：开' : '换图标记：关';
    btn.addEventListener('click', function () {
      active = !active;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.textContent = active ? '换图标记：开' : '换图标记：关';
      if (active) {
        init();
        schedule();
      } else {
        for (var i = 0; i < items.length; i++) items[i].badge.style.display = 'none';
      }
    });
    document.body.appendChild(btn);
  }

  function start() {
    var params = null;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) {
      params = null;
    }
    var mode = params ? params.get('slots') : null;
    // 本地预览默认打开标记；上线域名默认关闭。
    // `?slots=1` 强制开，`?slots=0` 强制关（任何环境都可用）。
    var on = mode === '1' || (mode !== '0' && isLocalPreview());
    var showToggle = on || mode !== null || isLocalPreview();
    if (on) {
      active = true;
      init();
    } else {
      active = false;
    }
    if (showToggle) addToggle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
