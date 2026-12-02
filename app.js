/* ============================================================
   VIOLA — app.js
   Boot, settings, nav injection, theme, toast, modal, countdown
   ============================================================ */
(function () {
  'use strict';

  var V = window.VIOLA = {};
  V.root = document.body.dataset.root || './';
  V.page = document.body.dataset.page || 'home';

  var S = window.VStorage;

  /* ---------------- Settings ---------------- */
  V.settings = S.get('settings', {});

  V.applySettings = function () {
    var s = V.settings || {};
    document.documentElement.dataset.theme = s.theme === 'light' ? 'light' : 'dark';
    if (s.accent) {
      document.documentElement.style.setProperty('--accent', s.accent);
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', s.theme === 'light' ? '#f7f2ff' : '#1a0a2b');
    if (window.AnimEngine) window.AnimEngine.setEnabled(s.effectsEnabled !== false);
  };

  V.saveSettings = function (patch) {
    V.settings = Object.assign({}, V.settings, patch);
    S.set('settings', V.settings);
    V.applySettings();
    document.dispatchEvent(new CustomEvent('viola:settings', { detail: V.settings }));
  };

  /* ---------------- Toast ---------------- */
  var toastStack = null;
  V.toast = function (msg, type) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.id = 'toast-stack';
      document.body.appendChild(toastStack);
    }
    var t = document.createElement('div');
    t.className = 'toast' + (type ? ' ' + type : '');
    t.textContent = msg;
    toastStack.appendChild(t);
    setTimeout(function () {
      t.classList.add('out');
      setTimeout(function () { t.remove(); }, 400);
    }, 2800);
  };

  /* ---------------- Modal / promptForm ---------------- */
  V.promptForm = function (opts) {
    opts = opts || {};
    var fields = opts.fields || [];
    return new Promise(function (resolve) {
      var dlg = document.createElement('dialog');
      dlg.className = 'vmodal';

      var box = document.createElement('form');
      box.className = 'vmodal-box';
      box.setAttribute('method', 'dialog');

      var h = document.createElement('h3');
      h.textContent = opts.title || 'إدخال';
      box.appendChild(h);

      var wrap = document.createElement('div');
      wrap.className = 'vmodal-fields';

      fields.forEach(function (f) {
        var row = document.createElement('div');
        row.className = 'field';

        var lab = document.createElement('label');
        lab.textContent = f.label || f.name;
        lab.setAttribute('for', 'fld_' + f.name);
        row.appendChild(lab);

        var input;
        if (f.type === 'textarea') {
          input = document.createElement('textarea');
          input.rows = f.rows || 5;
        } else if (f.type === 'select') {
          input = document.createElement('select');
          (f.options || []).forEach(function (o) {
            var op = document.createElement('option');
            op.value = o.value;
            op.textContent = o.label;
            input.appendChild(op);
          });
        } else {
          input = document.createElement('input');
          input.type = f.type || 'text';
        }
        input.id = 'fld_' + f.name;
        input.name = f.name;
        input.value = f.value != null ? f.value : (f.type === 'date' ? new Date().toISOString().slice(0, 10) : '');
        if (f.placeholder) input.placeholder = f.placeholder;
        if (f.required) input.required = true;
        row.appendChild(input);
        wrap.appendChild(row);
      });

      box.appendChild(wrap);

      var actions = document.createElement('div');
      actions.className = 'vmodal-actions';

      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'btn btn-ghost';
      cancel.textContent = 'إلغاء';

      var ok = document.createElement('button');
      ok.type = 'submit';
      ok.className = 'btn btn-primary';
      ok.textContent = opts.submitText || 'حفظ';

      actions.appendChild(cancel);
      actions.appendChild(ok);
      box.appendChild(actions);
      dlg.appendChild(box);
      document.body.appendChild(dlg);

      function close(val) {
        try { dlg.close(); } catch (e) { /* ignore */ }
        setTimeout(function () { dlg.remove(); }, 60);
        resolve(val);
      }

      cancel.addEventListener('click', function () { close(null); });
      dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(null); });

      box.addEventListener('submit', function (e) {
        e.preventDefault();
        var out = {};
        fields.forEach(function (f) {
          var node = box.querySelector('#fld_' + f.name);
          out[f.name] = node ? node.value : '';
        });
        close(out);
      });

      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', 'open');

      var first = box.querySelector('input,textarea,select');
      if (first) setTimeout(function () { first.focus(); }, 80);
    });
  };

  /* ---------------- Navigation injection ---------------- */
  function buildNav() {
    var header = document.getElementById('site-nav');
    if (!header) return;

    header.innerHTML =
      '<div class="nav-inner">' +
        '<a class="brand" href="' + V.root + 'index.html" aria-label="VIOLA home">' +
          '<span class="brand-mark">V</span>' +
          '<span class="brand-name">VIOLA</span>' +
        '</a>' +
        '<nav class="nav-links" id="nav-links" aria-label="Main"></nav>' +
        '<div class="nav-actions">' +
          '<button class="icon-btn" id="theme-toggle" aria-label="تبديل الوضع" title="Dark / Light">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6"/></svg>' +
          '</button>' +
          '<button class="icon-btn burger" id="nav-burger" aria-label="القائمة" aria-expanded="false">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>';

    var links = header.querySelector('#nav-links');
    var items = window.VIOLA_NAV || [];

    items.forEach(function (it) {
      var a = document.createElement('a');
      a.className = 'nav-link' + (it.id === V.page ? ' active' : '');
      a.href = V.root + it.href;
      a.innerHTML = (it.icon || '') + '<span>' + it.short + '</span>';
      if (it.id === V.page) a.setAttribute('aria-current', 'page');
      links.appendChild(a);
    });

    // Theme toggle
    var tt = header.querySelector('#theme-toggle');
    tt.addEventListener('click', function () {
      V.saveSettings({ theme: V.settings.theme === 'light' ? 'dark' : 'light' });
      V.toast(V.settings.theme === 'light' ? 'الوضع النهاري ☀️' : 'الوضع الليلي 🌙');
    });

    // Burger / drawer
    var drawer = document.createElement('div');
    drawer.className = 'drawer';
    drawer.innerHTML =
      '<div class="drawer-panel">' +
        '<p class="drawer-title">VIOLA — MENU</p>' +
        '<div id="drawer-links"></div>' +
      '</div>';
    document.body.appendChild(drawer);

    var dl = drawer.querySelector('#drawer-links');
    items.forEach(function (it) {
      var a = document.createElement('a');
      a.className = 'nav-link' + (it.id === V.page ? ' active' : '');
      a.href = V.root + it.href;
      a.innerHTML = (it.icon || '') + '<span>' + it.title + '</span>';
      dl.appendChild(a);
    });

    var burger = header.querySelector('#nav-burger');
    burger.addEventListener('click', function () {
      var open = drawer.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer) {
        drawer.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------------- Footer ---------------- */
  function buildFooter() {
    var f = document.getElementById('site-footer');
    if (!f) return;
    f.className = 'site-footer';
    f.innerHTML =
      '<p class="footer-love">Made with all my love, just for Viola. 💜</p>' +
      '<p class="footer-mini">VIOLA — A WORLD MADE JUST FOR YOU</p>';
  }

  /* ---------------- Back to top ---------------- */
  function buildBackToTop() {
    var b = document.createElement('button');
    b.id = 'to-top';
    b.setAttribute('aria-label', 'العودة للأعلى');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(b);

    b.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', function () {
      b.classList.toggle('show', window.scrollY > 420);
    }, { passive: true });
  }

  /* ---------------- Loader ---------------- */
  function buildLoader() {
    var l = document.createElement('div');
    l.id = 'loader';
    l.innerHTML = '<div class="loader-heart"></div><p class="loader-text">VIOLA</p>';
    document.body.insertBefore(l, document.body.firstChild);

    function hide() {
      setTimeout(function () {
        l.classList.add('hide');
        setTimeout(function () { l.remove(); }, 700);
      }, 520);
    }
    if (document.readyState === 'complete') hide();
    else window.addEventListener('load', hide);
    // safety net
    setTimeout(hide, 4000);
  }

  /* ---------------- Page transitions ---------------- */
  function initTransitions() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (a.origin && a.origin !== location.origin) return;

      // same-page anchor
      if (href.indexOf('#') > -1 && href.split('#')[0] === '') return;

      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(function () { window.location.href = href; }, 320);
    });

    window.addEventListener('pageshow', function () {
      document.body.classList.remove('leaving');
    });
  }

  /* ---------------- Countdown ---------------- */
  function initCountdown() {
    var box = document.getElementById('countdown');
    if (!box) return;

    var yEl = document.getElementById('cd-y');
    var dEl = document.getElementById('cd-d');
    var hEl = document.getElementById('cd-h');
    var mEl = document.getElementById('cd-m');
    var sEl = document.getElementById('cd-s');
    var sinceEl = document.getElementById('cd-since');

    var start = new Date((V.settings.startDate || '2023-02-14') + 'T00:00:00');
    if (isNaN(start.getTime())) start = new Date();

    if (sinceEl) {
      sinceEl.textContent = 'بقالنا مع بعض من ' + start.toLocaleDateString('ar-EG', {
        year: 'numeric', month: 'long', day: 'numeric'
      }) + ' 💜';
    }

    function pad(n) { return String(n).padStart(2, '0'); }

    function tick() {
      var diff = Date.now() - start.getTime();
      if (diff < 0) diff = 0;

      var yearMs = 365.25 * 24 * 3600 * 1000;
      var years = Math.floor(diff / yearMs);
      var rest = diff - years * yearMs;

      var days = Math.floor(rest / 86400000);
      rest -= days * 86400000;
      var hours = Math.floor(rest / 3600000);
      rest -= hours * 3600000;
      var mins = Math.floor(rest / 60000);
      rest -= mins * 60000;
      var secs = Math.floor(rest / 1000);

      yEl.textContent = years;
      dEl.textContent = days;
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ---------------- Hero ---------------- */
  function initHero() {
    var sub = document.getElementById('hero-sub');
    if (sub && sub.dataset.typing && window.AnimEngine) {
      window.AnimEngine.typeText(sub, sub.dataset.typing, 55);
    }
  }

  /* ---------------- Boot ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    V.applySettings();
    buildLoader();
    buildNav();
    buildFooter();
    buildBackToTop();
    initTransitions();

    if (window.AnimEngine) window.AnimEngine.init();

    initCountdown();
    initHero();

    // re-scan reveals after dynamic content
    setTimeout(function () {
      if (window.AnimEngine) window.AnimEngine.initReveal();
    }, 300);
  });

  document.addEventListener('viola:settings', function () {
    if (window.AnimEngine) window.AnimEngine.initReveal();
  });
})();