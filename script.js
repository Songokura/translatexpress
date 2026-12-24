(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var qs = function (s, c) { return (c || d).querySelector(s); };
  var qsa = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SRC = d.currentScript && d.currentScript.src || '';
  var VER = (function () { var m = SRC.match(/[?&]v=([\w-]+)/); return m ? m[1] : '1'; })();
  /* folder of the site root (script.js lies there) and page prefix for dictionaries: assets/lang/<page>-kk.js */
  var BASE = SRC ? SRC.replace(/script\.js(\?.*)?$/, '') : '';
  var PAGE = root.getAttribute('data-page') || '';
  var WA = '77781440195';

  /* ---------- i18n ---------- */
  var RU = {}, cur = 'ru';
  var nodes = qsa('[data-i18n]'), attrNodes = qsa('[data-i18n-attr]');
  nodes.forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in RU)) RU[k] = el.innerHTML; });
  attrNodes.forEach(function (el) {
    el._i18n = el.getAttribute('data-i18n-attr').split(';').map(function (p) { var a = p.split(':'); return { attr: a[0].trim(), key: a[1].trim() }; });
    el._i18n.forEach(function (p) { if (!(p.key in RU)) RU[p.key] = el.getAttribute(p.attr); });
  });
  RU['meta.title'] = d.title;
  var mDesc = qs('meta[name="description"]');
  RU['meta.desc'] = mDesc ? mDesc.getAttribute('content') : '';

  function plain(html) { var x = d.createElement('div'); x.innerHTML = html || ''; return x.textContent.replace(/\u00a0/g, ' ').trim(); }
  function dict(l) { var k = (PAGE ? PAGE.toUpperCase() + '_' : '') + (l === 'kk' ? 'KK' : 'EN'); return l === 'ru' ? RU : window['SITE_' + k]; }
  function apply(l) {
    var D = dict(l) || RU;
    var t = function (k) { return D[k] != null ? D[k] : RU[k]; };
    nodes.forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n')); });
    attrNodes.forEach(function (el) { el._i18n.forEach(function (p) { el.setAttribute(p.attr, plain(t(p.key))); }); });
    d.title = plain(t('meta.title'));
    if (mDesc) mDesc.setAttribute('content', plain(t('meta.desc')));
    root.lang = l;
    cur = l;
    status();
    qsa('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
  }
  function setLang(l, save) {
    if (l !== 'kk' && l !== 'en') l = 'ru';
    if (save) { try { localStorage.setItem('tx-lang', l); } catch (e) {} }
    if (l === 'ru' || dict(l)) { apply(l); return; }
    var s = d.createElement('script');
    s.src = BASE + 'assets/lang/' + (PAGE ? PAGE + '-' : '') + l + '.js?v=' + VER;
    s.onload = function () { apply(l); };
    s.onerror = function () { apply('ru'); };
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
    if (l !== 'ru') setLang(l, false);
  })();

  function waUrl(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }

  /* ---------- quick quote: the choice goes into a ready WhatsApp message ---------- */
  var qWa = qs('#q-wa'), qLang = qs('#q-lang'), chips = qsa('.chip');
  function quote() {
    var c = chips.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0], lang = 'Язык: ' + qLang.value + '. ';
    qWa.href = waUrl(c.hasAttribute('data-oral')
      ? 'Здравствуйте! Нужен устный переводчик. ' + lang + 'Подскажите, пожалуйста, стоимость. Дату и место напишу следующим сообщением.'
      : 'Здравствуйте! Нужен перевод. Документ: ' + c.getAttribute('data-doc') + '. ' + lang + 'Подскажите, пожалуйста, стоимость и срок. Фото документа отправлю следующим сообщением.');
  }
  if (qWa) {
    chips.forEach(function (b) { b.addEventListener('click', function () { chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); quote(); }); });
    qLang.addEventListener('change', quote);
    quote(); status();
  }
  /* working hours by Astana time (UTC+5) */
  function status() {
    var box = qs('#q-st'); if (!box) return;
    var t = new Date(Date.now() + 5 * 36e5), day = t.getUTCDay(), h = t.getUTCHours();
    var from = day === 6 ? 10 : 9, to = day === 6 ? 18 : 20, on = day !== 0 && h >= from && h < to;
    box.classList.toggle('is-on', on);
    box.textContent = on ? qs('#q-st-on').textContent + ' ' + to + ':00' : qs('#q-st-off').textContent;
  }

  /* ---------- menu ---------- */
  var burger = qs('#burger');
  function menu(open) {
    if (!burger) return;
    d.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
  }
  if (burger) burger.addEventListener('click', function () { menu(!d.body.classList.contains('menu-open')); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  qsa('a[href^="#"]').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1200) menu(false); });

  /* ---------- mobile bar: off while the hero buttons themselves are visible ---------- */
  var mbar = qs('#mbar'), heroBtns = qs('.hero__btns');
  if (mbar && heroBtns && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { mbar.classList.toggle('is-off', en[0].isIntersecting && en[0].intersectionRatio > 0.98); }, { threshold: [0, 0.5, 0.99, 1] }).observe(heroBtns);
  }

  /* ---------- decoration: strokes are drawn when a block comes into view; the content itself is always visible ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('fx');
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); x.target.classList.add('in'); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    qsa('.h2, .steps, .ph').forEach(function (el) { io.observe(el); });
  }

  /* ---------- Google Ads conversions: each type once per session ---------- */
  var CV = { tel: 'adfICID-jtAdEPS4v7pF', wa: 'XLLHCIP-jtAdEPS4v7pF', form: '5ArdCIb-jtAdEPS4v7pF' }, sentCv = {};
  function conv(kind) {
    if (typeof window.gtag !== 'function' || sentCv[kind]) return;
    if (!/(^|\.)translatexpress\.kz$/.test(location.hostname)) return;
    try { if (sessionStorage.getItem('cv-' + kind)) return; sessionStorage.setItem('cv-' + kind, '1'); } catch (e) {}
    sentCv[kind] = 1;
    window.gtag('event', 'conversion', { send_to: 'AW-18644720756/' + CV[kind], value: 1, currency: 'USD', transport_type: 'beacon' });
  }
  window.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/^tel:/i.test(h)) conv('tel');
    else if (/wa\.me|whatsapp/i.test(h) && a.id !== 'f-ok-wa') conv('wa');
  }, true);

  /* ---------- form: the request goes to LeadBot, WhatsApp is only offered afterwards ---------- */
  var form = qs('#form');
  if (form) {
    var err = qs('#f-err'), okBox = qs('#f-ok'), failBox = qs('#f-fail'), phone = qs('#f-phone'), send = qs('#f-send');
    var okWa = qs('#f-ok-wa'), failWa = qs('#f-fail-wa'), busy = false;
    phone.addEventListener('input', function () { err.hidden = true; phone.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var f = form.elements;
      var digits = (f.phone.value || '').replace(/\D/g, '');
      if (digits.length < 10) { err.hidden = false; phone.setAttribute('aria-invalid', 'true'); phone.focus(); return; }
      err.hidden = true; failBox.hidden = true;
      var data = {
        'Имя': (f.name.value || '').trim(),
        'Телефон': f.phone.value.trim(),
        'Что нужно': f.kind.value,
        'Язык и задача': (f.task.value || '').trim()
      };
      var lines = Object.keys(data).filter(function (k) { return data[k]; }).map(function (k) { return k + ': ' + data[k]; }).join('\n');
      busy = true; send.disabled = true; form.setAttribute('aria-busy', 'true');
      var done = false;
      function finish(res) {
        if (done) return; done = true;
        busy = false; send.disabled = false; form.removeAttribute('aria-busy');
        if (res && res.ok) {
          conv('form');
          okWa.href = waUrl('Здравствуйте! Оставил(а) заявку на сайте TranslateXpress Astana.\n' + lines + (res.code ? '\nКод заявки: ' + (String(res.code).charAt(0) === '#' ? '' : '#') + res.code : '') + '\nФото документа отправлю следующим сообщением.');
          form.hidden = true; okBox.hidden = false; okBox.focus();
        } else {
          failWa.href = waUrl('Здравствуйте! Заявка с сайта TranslateXpress Astana.\n' + lines);
          failBox.hidden = false; failBox.focus();
        }
      }
      var timer = setTimeout(function () { finish(null); }, 8000);
      var stop = function (res) { clearTimeout(timer); finish(res); };
      try {
        if (!window.LeadBot || typeof window.LeadBot.submit !== 'function') { stop(null); return; }
        Promise.resolve(window.LeadBot.submit(data, { el: form, label: 'Заявка' })).then(stop, function () { stop(null); });
      } catch (x) { stop(null); }
    });
  }
})();
