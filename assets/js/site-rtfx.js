/* site-rtfx.js — R+T-style interaction layer (2026-12-24).
 * Home page only: adds the section rail on the right and marks <html> for
 * proximity scroll snapping (CSS). No dependencies, CSP clean.
 */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  var LABELS = {
    'v2-hero': 'Home',
    'v2-intro': 'Approach',
    'v2-metrics': 'At a glance',
    'v2-systems': 'Systems',
    'v5-factory': 'Factory',
    'v2-partners': 'Partners',
    'v5-expo': 'Exhibitions',
    'v2-ethos': 'Why Jinlang',
    'v2-notes': 'Guides',
    'v2-cta': 'Contact'
  };
  var LABELS_ZH = {
    'v2-hero': '首页',
    'v2-intro': '进朗的方法',
    'v2-metrics': '进朗一览',
    'v2-systems': '五大系统',
    'v5-factory': '走进车间',
    'v2-partners': '合作伙伴',
    'v5-expo': '展会现场',
    'v2-ethos': '为什么选择进朗',
    'v2-notes': '买家笔记',
    'v2-cta': '联系我们'
  };

  function railLabel(sec, i, zh) {
    var keys = Object.keys(LABELS);
    for (var k = 0; k < keys.length; k++) {
      if (sec.classList.contains(keys[k])) return (zh ? LABELS_ZH : LABELS)[keys[k]];
    }
    var h = sec.querySelector('h1, h2');
    if (!h) return (zh ? '区块 ' : 'Section ') + (i + 1);
    var text = (h.textContent || '').replace(/\s+/g, ' ').trim();
    text = text.replace(/[.\u2026\s]+$/, '');
    var words = text.split(' ');
    if (words.length > 3) text = words.slice(0, 3).join(' ');
    return text;
  }

  function homeRail() {
    var home = document.querySelector('.v2-home');
    if (!home) return;
    var sections = [];
    for (var i = 0; i < home.children.length; i++) {
      if (home.children[i].tagName === 'SECTION') sections.push(home.children[i]);
    }
    if (sections.length < 3) return;

    document.documentElement.classList.add('rtfx-home');
    var zh = /zh-edition/.test(document.body.className) || /^zh/i.test(document.documentElement.lang || '');

    var nav = document.createElement('nav');
    nav.className = 'rtfx-dots';
    nav.setAttribute('aria-label', 'Page sections');
    var dots = [];

    sections.forEach(function (sec, i) {
      if (!sec.id) sec.id = 'rtfx-section-' + (i + 1);
      var label = railLabel(sec, i, zh);
      var a = document.createElement('a');
      a.href = '#' + sec.id;
      a.setAttribute('data-label', label);
      a.setAttribute('aria-label', label);
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.history && history.replaceState) {
          history.replaceState(null, '', '#' + sec.id);
        }
      });
      nav.appendChild(a);
      dots.push(a);
    });
    document.body.appendChild(nav);

    function setActive(idx) {
      for (var k = 0; k < dots.length; k++) {
        dots[k].classList.toggle('is-active', k === idx);
      }
    }
    setActive(0);

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var idx = sections.indexOf(e.target);
          if (idx >= 0) setActive(idx);
        });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      sections.forEach(function (s) { io.observe(s); });
    }
  }

  ready(homeRail);
})();
