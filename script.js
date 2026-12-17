(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var qs = function (s, c) { return (c || d).querySelector(s); };
  var qsa = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var hasG = !!(gsap && ST) && !reduce;
  if (!hasG) root.classList.remove('pre');
  var SRC = d.currentScript && d.currentScript.src || '';
  var VER = (function () { var m = SRC.match(/[?&]v=([\w-]+)/); return m ? m[1] : '1'; })();
  /* folder of the site root (script.js lies there) and page prefix for dictionaries: assets/lang/<page>-kk.js */
  var BASE = SRC ? SRC.replace(/script\.js(\?.*)?$/, '') : '';
  var PAGE = root.getAttribute('data-page') || '';
  var WA = '77781440195';

  /* ---------- i18n ---------- */
  var RU = {}, cur = 'ru';
  var langDone, langReady = new Promise(function (r) { langDone = r; });
  var nodes = qsa('[data-i18n]'), attrNodes = qsa('[data-i18n-attr]');
  nodes.forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in RU)) RU[k] = el.innerHTML; });
  attrNodes.forEach(function (el) {
    el._i18n = el.getAttribute('data-i18n-attr').split(';').map(function (p) { var a = p.split(':'); return { attr: a[0].trim(), key: a[1].trim() }; });
    el._i18n.forEach(function (p) { if (!(p.key in RU)) RU[p.key] = el.getAttribute(p.attr); });
  });
  RU['meta.title'] = d.title;
  var mDesc = qs('meta[name="description"]');
  RU['meta.desc'] = mDesc ? mDesc.getAttribute('content') : '';

  function dict(l) { var k = (PAGE ? PAGE.toUpperCase() + '_' : '') + (l === 'kk' ? 'KK' : 'EN'); return l === 'ru' ? RU : window['SITE_' + k]; }
  function apply(l) {
    var D = dict(l) || RU;
    var t = function (k) { return D[k] != null ? D[k] : RU[k]; };
    nodes.forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n')); });
    attrNodes.forEach(function (el) { el._i18n.forEach(function (p) { el.setAttribute(p.attr, plain(t(p.key))); }); });
    d.title = t('meta.title');
    if (mDesc) mDesc.setAttribute('content', t('meta.desc'));
    root.lang = l;
    cur = l;
    qsa('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    if (ST) ST.refresh();
  }
  function setLang(l, save) {
    if (l !== 'kk' && l !== 'en') l = 'ru';
    if (save) { try { localStorage.setItem('tx-lang', l); } catch (e) {} }
    if (l === 'ru' || dict(l)) { apply(l); return; }
    var s = d.createElement('script');
    s.src = BASE + 'assets/lang/' + (PAGE ? PAGE + '-' : '') + l + '.js?v=' + VER;
    s.onload = function () { apply(l); langDone(); };
    s.onerror = function () { apply('ru'); langDone(); };
    d.head.appendChild(s);
  }
  qsa('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.getAttribute('data-lang'), true); }); });
  (function () {
    var p = null, saved = null;
    /* ?lang= in the address wins over the saved choice (ads lead to ?lang=ru) */
    try { p = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    try { saved = localStorage.getItem('tx-lang'); } catch (e) {}
    var ok = function (v) { return v === 'ru' || v === 'kk' || v === 'en'; };
    var l = ok(p) ? p : ok(saved) ? saved : 'ru';
    if (l !== 'ru') setLang(l, false); else langDone();
  })();

  /* ---------- WhatsApp links ---------- */
  var WT = {
    def: 'Здравствуйте! Нужен перевод. Пишу с сайта TranslateXpress Astana.',
    written: 'Здравствуйте! Прошу рассчитать стоимость письменного перевода.\nВид документа: {t}',
    price: 'Здравствуйте! Прошу рассчитать стоимость письменного перевода. Документ отправлю следующим сообщением.',
    oral: 'Здравствуйте! Нужен устный переводчик.\nФормат: {t}\nДата, город и язык:',
    object: 'Здравствуйте! Нужен устный переводчик на объект.\nДата, город и язык:',
    company: 'Здравствуйте! Прошу сообщить условия работы с юридическим лицом: договор, оплата, закрывающие документы.'
  };
  function plain(html) { var x = d.createElement('div'); x.innerHTML = html || ''; return x.textContent.replace(/ /g, ' ').trim(); }
  function waUrl(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }
  qsa('a[data-wa]').forEach(function (a) {
    var tpl = WT[a.getAttribute('data-wa')] || WT.def;
    var tk = a.getAttribute('data-wa-title');
    a.href = waUrl(tpl.replace('{t}', tk ? plain(RU[tk]) : ''));
  });

  /* ---------- menu ---------- */
  var burger = qs('#burger');
  function menu(open) {
    if (!burger) return;
    d.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  }
  if (burger) burger.addEventListener('click', function () { menu(!d.body.classList.contains('menu-open')); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (hasG) {
    gsap.registerPlugin(ST);
    if (window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1 });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }
  function headerH() { var h = qs('#hdr'); return h ? h.offsetHeight : 0; }
  qsa('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = qs(id);
      if (!target) return;
      e.preventDefault();
      menu(false);
      var goal = target;
      if (lenis) lenis.scrollTo(goal, { offset: -headerH() - 8, duration: 1.1 });
      else window.scrollTo({ top: goal.getBoundingClientRect().top + window.pageYOffset - headerH() - 8, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });

  /* ---------- hero scene ---------- */
  var scene = qs('#scene');
  if (scene) (function () {
  /* the engineer's line in the language of the active chip; the interpreter's line stays Russian */
  var codes = ['EN', 'DE', 'IT', 'FR', 'TR', 'ZH', 'ES'], ci = 0;
  var PHR = [
    ['en', 'Check the die temperature before start-up'],
    ['de', 'Vor dem Anfahren die Düsentemperatur prüfen'],
    ['it', 'Controllare la temperatura della filiera prima dell\u2019avvio'],
    ['fr', 'Vérifiez la température de la filière avant le démarrage'],
    ['tr', 'Çalıştırmadan önce kalıp sıcaklığını kontrol edin'],
    ['zh', '启动前请检查模头温度'],
    ['es', 'Compruebe la temperatura de la hilera antes del arranque']
  ];
  var chipBtns = qsa('#codes button'), codeEl = qs('#sc-code'), srcEl = qs('#sc-src');
  var repL = qs('#rep-l'), repR = qs('#rep-r');
  function setCode(i) {
    ci = (i + codes.length) % codes.length;
    chipBtns.forEach(function (b, n) { b.classList.toggle('on', n === ci); });
    codeEl.textContent = codes[ci];
    srcEl.textContent = PHR[ci][1]; srcEl.lang = PHR[ci][0];
  }
  var talk = null;
  if (hasG) {
    var E = 'power2.out';
    var sig = qs('#tl-sig'), ring = qs('#tl-ring'), die = qs('#die-dot'), nods = qsa('.ly-people .nod');
    var tL = qs('.rep__t', repL), tR = qs('.rep__t', repR);
    gsap.set([repL, repR], { autoAlpha: 0, y: 10 });
    talk = gsap.timeline({ repeat: -1, paused: true, delay: 0.9, onRepeat: function () { setCode(ci + 1); } });
    talk
      .set(die, { attr: { fill: '#AE0627' } })
      .to(repL, { autoAlpha: 1, y: 0, duration: 0.4, ease: E })
      .fromTo(tL, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.9, ease: 'none' }, '<')
      .fromTo(sig, { attr: { cx: 1824 }, opacity: 0 }, { attr: { cx: 1850 }, opacity: 1, duration: 0.35, ease: 'power1.in' }, '+=0.25')
      .fromTo(ring, { attr: { r: 11 }, opacity: 0.9 }, { attr: { r: 46 }, opacity: 0, duration: 0.9, ease: E })
      .to(sig, { attr: { cx: 1876 }, opacity: 0, duration: 0.35, ease: 'power1.out' }, '<')
      .to(repR, { autoAlpha: 1, y: 0, duration: 0.4, ease: E }, '<0.15')
      .fromTo(tR, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'none' }, '<')
      .to(nods, { y: 4, duration: 0.22, stagger: 0.09, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '-=0.2')
      .to(die, { attr: { fill: '#00BFD6' }, duration: 0.3 }, '<0.3')
      .to([repL, repR], { autoAlpha: 0, y: -8, duration: 0.4, ease: 'power1.in' }, '+=2.6')
      .set([repL, repR], { y: 10 });
    chipBtns.forEach(function (b, n) {
      b.addEventListener('click', function () { setCode(n); talk.restart(); });
    });

    /* blocks already on screen at start (reload mid-page) are not hidden and re-shown */
    qsa('.rv').forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('rv-skip', 'in'); });
    root.classList.add('anim');
    /* intro: waits for the fonts and the chosen language, so text never reflows on screen */
    var introGo = function () {
      if (introGo.done) return; introGo.done = true;
      var intro = gsap.timeline({ defaults: { ease: E } });
      intro
        .from('.ly-back', { opacity: 0, duration: 0.6 })
        .from(['.ly-far', '.ly-fork', '.ly-rays'], { opacity: 0, y: 18, duration: 0.8 }, 0.1)
        .from('.ly-crane', { opacity: 0, duration: 0.8 }, 0.25)
        .from('.ly-line', { opacity: 0, x: 40, duration: 0.9 }, 0.3)
        .from('.ly-people .per', { opacity: 0, y: 16, duration: 0.6, stagger: 0.08 }, 0.5)
        .from('.ly-tline', { opacity: 0, scaleY: 0, transformOrigin: '50% 0%', duration: 0.9 }, 0.7)
        .from('.ly-front', { opacity: 0, y: 30, duration: 0.9 }, 0.4)
        .from('#codes button', { opacity: 0, y: -8, duration: 0.35, stagger: 0.05 }, 0.9)
        ;
      /* text only fades in, never moves; if the safety timer already showed it, leave it alone */
      if (root.classList.contains('pre')) intro.fromTo('.hero__txt>*', { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.07, ease: 'power1.out' }, 0.05);
      root.classList.remove('pre');
    };
    var fontsReady = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
    Promise.race([
      Promise.all([fontsReady, langReady]),
      new Promise(function (r) { setTimeout(r, 800); })
    ]).then(function () { requestAnimationFrame(introGo); });

    /* depth on scroll and pointer */
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1181px)', function () {
      var far = qs('.ly-far'), mid = qs('.mid'), front = qs('.ly-front'), rays = qs('.ly-rays');
      gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } })
        .to(far, { yPercent: 5, ease: 'none' }, 0)
        .to(rays, { yPercent: 3, ease: 'none' }, 0)
        .to(mid, { yPercent: -1.5, ease: 'none' }, 0)
        .to(front, { yPercent: -9, ease: 'none' }, 0);
      var xFar = gsap.quickTo(far, 'x', { duration: 0.8, ease: 'power3.out' });
      var xMid = gsap.quickTo(mid, 'x', { duration: 0.8, ease: 'power3.out' });
      var xFront = gsap.quickTo(front, 'x', { duration: 0.8, ease: 'power3.out' });
      var onMove = function (e) {
        var k = e.clientX / window.innerWidth - 0.5;
        xFar(k * 14); xMid(k * -8); xFront(k * -34);
      };
      var hero = qs('#hero');
      hero.addEventListener('pointermove', onMove);
      return function () { hero.removeEventListener('pointermove', onMove); };
    });
  } else {
    repL.style.opacity = 1; repR.style.opacity = 1;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      var on = en[0].isIntersecting;
      scene.classList.toggle('is-paused', !on);
      if (talk) { on ? talk.play() : talk.pause(); }
    }, { threshold: 0.05 }).observe(scene);
  } else if (talk) { talk.play(); }
  d.addEventListener('visibilitychange', function () { if (talk && d.hidden) talk.pause(); else if (talk && !scene.classList.contains('is-paused')) talk.play(); });
  })();

  /* ---------- mobile bar: off while the hero buttons themselves are visible ---------- */
  var mbar = qs('#mbar'), heroBtns = qs('.hero__btns');
  if (mbar && heroBtns && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { mbar.classList.toggle('is-off', en[0].isIntersecting && en[0].intersectionRatio > 0.98); }, { threshold: [0, 0.5, 0.99, 1] }).observe(heroBtns);
  }

  /* ---------- reveals ---------- */
  function onceVisible(els, cb, margin) {
    if (!('IntersectionObserver' in window)) { els.forEach(cb); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); cb(x.target); } });
    }, { rootMargin: margin || '0px 0px -12% 0px', threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }
  if (hasG) {
    ST.batch('.rv:not(.rv-skip)', {
      start: 'top 90%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, duration: 0.7, ease: 'power1.out', stagger: 0.06, overwrite: true,
          onStart: function () { batch.forEach(function (el) { el.classList.add('in'); }); } });
      }
    });
    if (qs('#steps')) gsap.fromTo('#steps', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 85%', end: 'top 35%', scrub: 0.6 } });
    if (qs('.ob-bg')) gsap.to('.ob-bg', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '#obekty', start: 'top bottom', end: 'bottom top', scrub: true } });
  } else {
    qsa('.rv').forEach(function (el) { el.classList.add('in'); });
  }
  onceVisible(qsa('.shot'), function (el) { el.classList.add('in'); });
  onceVisible(qsa('#docs'), function (el) { el.classList.add('in'); }, '0px 0px -20% 0px');

  /* ---------- counters ---------- */
  onceVisible(qsa('[data-count]'), function (el) {
    var to = +el.getAttribute('data-count');
    if (!hasG) { el.textContent = to; return; }
    var o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.4, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
  });

  /* ---------- form ---------- */
  var form = qs('#form');
  if (form) {
    var err = qs('#f-err'), ok = qs('#f-ok'), phone = qs('#f-phone');
    phone.addEventListener('input', function () { err.hidden = true; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var digits = (f.phone.value || '').replace(/\D/g, '');
      if (digits.length < 10) { err.hidden = false; phone.focus(); return; }
      err.hidden = true;
      var text = 'Заявка с сайта TranslateXpress Astana' +
        '\nИмя: ' + (f.name.value || '').trim() +
        '\nТелефон: ' + f.phone.value.trim() +
        '\nВид перевода: ' + f.kind.value +
        '\nЗадача: ' + (f.task.value || '').trim() +
        '\nКомментарий: ' + (f.note.value || '').trim();
      window.open(waUrl(text), '_blank', 'noopener');
      ok.hidden = false;
    });
  }
})();
