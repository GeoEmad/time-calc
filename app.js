(function () {
  'use strict';

  var T = {
    ar: {
      title: 'حاسبة الوقت', docTitle: 'حاسبة الوقت',
      a: 'الوقت الأول', b: 'الوقت الثاني', op: 'العملية',
      add: 'جمع +', sub: 'طرح −', result: 'النتيجة',
      reset: 'إعادة ضبط', hist: 'آخر الحسابات', empty: 'لا توجد حسابات محفوظة بعد.',
      install: 'تثبيت التطبيق',
      h: 'ساعة', m: 'دقيقة', s: 'ثانية',
      tomorrow: 'غدًا', yesterday: 'أمس',
      between: 'الوقت بينهما', firstEarlier: 'الوقت الأول أسبق',
      duration: function (n, unit) {
        if (unit === 'h') return n === 1 ? 'ساعة' : n === 2 ? 'ساعتين' : n <= 10 ? 'ساعات' : 'ساعة';
        if (unit === 'm') return n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? 'دقائق' : 'دقيقة';
        return n === 1 ? 'ثانية' : n === 2 ? 'ثانيتين' : n <= 10 ? 'ثوانٍ' : 'ثانية';
      },
      after: function (n) { return 'بعد ' + n + ' أيام'; },
      before: function (n) { return 'قبل ' + n + ' أيام'; },
      crossed: 'تجاوز منتصف الليل',
      am: 'ص', pm: 'م',
      ios: 'للتثبيت على الآيفون: اضغط زر المشاركة في سفاري ثم «إضافة إلى الشاشة الرئيسية».'
    },
    en: {
      title: 'Time Calc', docTitle: 'Time Calc',
      a: 'First time', b: 'Second time', op: 'Operation',
      add: 'Add +', sub: 'Subtract −', result: 'Result',
      reset: 'Reset', hist: 'Recent calculations', empty: 'No saved calculations yet.',
      install: 'Install app',
      h: 'hr', m: 'min', s: 'sec',
      tomorrow: 'tomorrow', yesterday: 'yesterday',
      between: 'Time between', firstEarlier: 'First time is earlier',
      duration: function (n, unit) { return unit === 'h' ? 'hr' : unit === 'm' ? 'min' : 'sec'; },
      after: function (n) { return n + ' days later'; },
      before: function (n) { return n + ' days earlier'; },
      crossed: 'crossed midnight',
      am: 'AM', pm: 'PM',
      ios: 'To install on iPhone: tap Share in Safari, then “Add to Home Screen”.'
    }
  };

  var DEF = { a: [3, 35, 0], b: [0, 53, 0], op: 'sub' };
  var HKEY = 'timecalc.history.v1';
  var state = { op: 'sub', lang: 'ar', deferred: null };
  var $ = function (id) { return document.getElementById(id); };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function readVal(el) {
    var d = (el.value || '').replace(/[^0-9]/g, '').slice(0, 2);
    return d === '' ? 0 : parseInt(d, 10);
  }
  function clampNum(n, max) { return Math.min(max, Math.max(0, n || 0)); }
  function readTime(ids) {
    var h = clampNum(readVal($(ids[0])), 23), m = clampNum(readVal($(ids[1])), 59), s = clampNum(readVal($(ids[2])), 59);
    return { h: h, m: m, s: s, sec: h * 3600 + m * 60 + s };
  }
  function split(sec) { return { h: Math.floor(sec / 3600), m: Math.floor((sec % 3600) / 60), s: sec % 60 }; }
  function fmt(sec) { var p = split(sec); return pad(p.h) + ':' + pad(p.m) + ':' + pad(p.s); }
  function fmtDuration(sec) { var p = split(sec); return p.h + ':' + pad(p.m) + ':' + pad(p.s); }
  function durationText(sec, L) {
    var p = split(sec), parts = [];
    if (p.h) parts.push(p.h + ' ' + L.duration(p.h, 'h'));
    if (p.m) parts.push(p.m + ' ' + L.duration(p.m, 'm'));
    if (p.s || !parts.length) parts.push(p.s + ' ' + L.duration(p.s, 's'));
    return parts.join(' ');
  }
  function fmt12(sec, L) {
    var p = split(sec), h = p.h % 12; if (h === 0) h = 12;
    return h + ':' + pad(p.m) + ':' + pad(p.s) + ' ' + (p.h < 12 ? L.am : L.pm);
  }
  function dayLabel(days, L) {
    if (days === 1) return L.tomorrow;
    if (days === -1) return L.yesterday;
    if (days > 1) return L.after(days);
    if (days < -1) return L.before(-days);
    return '';
  }

  function current() {
    var a = readTime(['aH', 'aM', 'aS']);
    var b = readTime(['bH', 'bM', 'bS']);
    if (state.op === 'sub') {
      var gap = Math.abs(a.sec - b.sec);
      return { a: a, b: b, op: state.op, total: gap, days: 0, rem: gap, earlier: a.sec < b.sec };
    }
    var total = a.sec + b.sec;
    var days = Math.floor(total / 86400);
    return { a: a, b: b, op: state.op, total: total, days: days, rem: total - days * 86400, earlier: false };
  }

  function setDetail(eq, note) {
    var el = $('detail');
    el.textContent = '';
    var s1 = document.createElement('span');
    s1.className = 'eq';
    s1.setAttribute('dir', 'ltr');
    s1.textContent = eq;
    el.appendChild(s1);
    if (note) {
      var s2 = document.createElement('span');
      s2.className = 'nt';
      s2.textContent = ' · ' + note;
      el.appendChild(s2);
    }
  }

  function render() {
    var L = T[state.lang], r = current();
    var isSub = r.op === 'sub';
    var day = !isSub && r.days !== 0 ? dayLabel(r.days, L) : '';
    $('lblResult').textContent = isSub ? L.between : L.result;
    $('resultCard').classList.toggle('is-duration', isSub);
    $('out24').textContent = isSub ? durationText(r.rem, L) : fmt(r.rem);
    var t12 = $('out12');
    t12.textContent = isSub ? fmtDuration(r.rem) : fmt12(r.rem, L);
    t12.style.direction = 'ltr';
    $('detail').style.direction = state.lang === 'ar' ? 'rtl' : 'ltr';
    setDetail(fmt(r.a.sec) + ' ' + (r.op === 'add' ? '+' : '−') + ' ' + fmt(r.b.sec), isSub ? (r.earlier ? L.firstEarlier : '') : (r.days !== 0 ? L.crossed : ''));
    var dn = $('dayNote');
    if (day) { dn.textContent = day; dn.hidden = false; } else { dn.hidden = true; dn.textContent = ''; }
    var label = isSub ? L.between + ': ' + durationText(r.rem, L) + ' (' + fmtDuration(r.rem) + ')' + (r.earlier ? ', ' + L.firstEarlier : '') : L.result + ': ' + fmt(r.rem) + (day ? ' ' + day : '');
    $('resultCard').setAttribute('aria-label', label);
  }

  function applyLang(lang) {
    state.lang = lang;
    var L = T[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = L.docTitle;
    $('langAr').classList.toggle('on', lang === 'ar');
    $('langEn').classList.toggle('on', lang === 'en');
    $('langAr').setAttribute('aria-pressed', String(lang === 'ar'));
    $('langEn').setAttribute('aria-pressed', String(lang === 'en'));
    var map = { appTitle: 'title', lblA: 'a', lblB: 'b', lblOp: 'op', opAdd: 'add', opSub: 'sub', lblResult: 'result', reset: 'reset', lblHist: 'hist', install: 'install' };
    for (var id in map) { if ($(id)) $(id).textContent = L[map[id]]; }
    var units = [L.h, L.m, L.s];
    document.querySelectorAll('.time-row').forEach(function (row) {
      row.querySelectorAll('.tf span').forEach(function (sp, i) { sp.textContent = units[i]; });
      row.querySelectorAll('input').forEach(function (inp, i) { inp.setAttribute('aria-label', units[i]); });
    });
    $('iosHint').textContent = L.ios;
    renderHistory();
    render();
    try { localStorage.setItem('timecalc.lang', lang); } catch (e) {}
  }

  function setOp(op) {
    state.op = op;
    $('opAdd').classList.toggle('on', op === 'add');
    $('opSub').classList.toggle('on', op === 'sub');
    $('opAdd').setAttribute('aria-pressed', String(op === 'add'));
    $('opSub').setAttribute('aria-pressed', String(op === 'sub'));
    render();
  }

  // ---- history -----------------------------------------------------------
  function loadHistory() {
    try {
      var raw = localStorage.getItem(HKEY);
      var v = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(v)) return [];
      return v.filter(function (x) { return x && typeof x === 'object' && Array.isArray(x.a) && Array.isArray(x.b) && typeof x.t === 'number'; }).slice(0, 8);
    } catch (e) { return []; }
  }
  function saveHistory(items) {
    try { localStorage.setItem(HKEY, JSON.stringify(items.slice(0, 8))); } catch (e) {}
  }
  function entryFor(r) {
    return { a: [r.a.h, r.a.m, r.a.s], b: [r.b.h, r.b.m, r.b.s], op: r.op, t: r.total };
  }
  function entryText(e) {
    var L = T[state.lang];
    var a = e.a[0] * 3600 + e.a[1] * 60 + e.a[2];
    var b = e.b[0] * 3600 + e.b[1] * 60 + e.b[2];
    var op = e.op || 'sub';
    var t = op === 'add' ? (typeof e.t === 'number' ? e.t : a + b) : Math.abs(a - b);
    var days = op === 'add' ? Math.floor(t / 86400) : 0;
    var res = op === 'add' ? fmt(t - days * 86400) + (dayLabel(days, L) ? ' · ' + dayLabel(days, L) : '') : durationText(t, L);
    var note = op === 'sub' && a < b ? L.firstEarlier : '';
    return { eq: fmt(a) + ' ' + (op === 'add' ? '+' : '−') + ' ' + fmt(b), res: res, note: note };
  }
  function renderHistory() {
    var L = T[state.lang], ul = $('histList'), items = loadHistory();
    ul.textContent = '';
    if (!items.length) {
      var li0 = document.createElement('li');
      li0.className = 'empty';
      li0.textContent = L.empty;
      ul.appendChild(li0);
      return;
    }
    items.forEach(function (e) {
      var t = entryText(e), li = document.createElement('li');
      var eq = document.createElement('span'); eq.className = 'eq'; eq.textContent = t.eq;
      var rv = document.createElement('span'); rv.className = 'rv'; rv.textContent = t.res + (t.note ? ' · ' + t.note : '');
      li.appendChild(eq); li.appendChild(rv); ul.appendChild(li);
    });
  }
  var histTimer = null;
  function queueHistory() {
    if (histTimer) clearTimeout(histTimer);
    histTimer = setTimeout(function () {
      histTimer = null;
      var items = loadHistory(), e = entryFor(current());
      if (items.length && JSON.stringify(items[0]) === JSON.stringify(e)) return;
      items.unshift(e);
      saveHistory(items);
      renderHistory();
    }, 1200);
  }

  // ---- input handling ----------------------------------------------------
  function wireInput(el, max, nextId) {
    el.addEventListener('input', function (ev) {
      var clean = el.value.replace(/[^0-9]/g, '').slice(0, 2);
      if (clean !== el.value) el.value = clean;
      render();
      if (clean.length === 2 && ev.inputType === 'insertText' && nextId) {
        var nx = $(nextId); if (nx) { nx.focus(); nx.select(); }
      }
      queueHistory();
    });
    el.addEventListener('focus', function () { el.select(); });
    el.addEventListener('blur', function () {
      el.value = pad(clampNum(parseInt(el.value || '0', 10), max));
      render();
    });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') el.blur(); });
  }

  function reset() {
    $('aH').value = pad(DEF.a[0]); $('aM').value = pad(DEF.a[1]); $('aS').value = pad(DEF.a[2]);
    $('bH').value = pad(DEF.b[0]); $('bM').value = pad(DEF.b[1]); $('bS').value = pad(DEF.b[2]);
    setOp(DEF.op);
    render();
  }

  // ---- install -----------------------------------------------------------
  function wireInstall() {
    var btn = $('install');
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.deferred = e;
      btn.hidden = false;
      btn.textContent = T[state.lang].install;
    });
    window.addEventListener('appinstalled', function () {
      state.deferred = null;
      btn.hidden = true;
    });
    btn.addEventListener('click', function () {
      if (state.deferred) {
        var p = state.deferred;
        state.deferred = null;
        p.prompt();
        if (p.userChoice) p.userChoice.then(function () { btn.hidden = true; });
      } else {
        $('iosHint').hidden = false;
      }
    });
    var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (standalone) btn.hidden = true;
    else if (isIOS) { btn.hidden = false; $('iosHint').hidden = false; }
  }

  function init() {
    wireInput($('aH'), 23, 'aM'); wireInput($('aM'), 59, 'aS'); wireInput($('aS'), 59, null);
    wireInput($('bH'), 23, 'bM'); wireInput($('bM'), 59, 'bS'); wireInput($('bS'), 59, null);
    $('opAdd').addEventListener('click', function () { setOp('add'); queueHistory(); });
    $('opSub').addEventListener('click', function () { setOp('sub'); queueHistory(); });
    $('reset').addEventListener('click', reset);
    $('langAr').addEventListener('click', function () { applyLang('ar'); });
    $('langEn').addEventListener('click', function () { applyLang('en'); });

    var saved = 'ar';
    try { saved = localStorage.getItem('timecalc.lang') || 'ar'; } catch (e) {}
    applyLang(saved === 'en' ? 'en' : 'ar');
    setOp(DEF.op);
    wireInstall();
    renderHistory();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
