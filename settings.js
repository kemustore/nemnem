/* ============================================================
   VIOLA — settings.js
   Theme, accent, name, start date, toggles, password, backup
   ============================================================ */
(function () {
  'use strict';

  var V = window.VIOLA;
  var S = window.VStorage;

  var COLORS = [
    { name: 'Lavender', value: '#c9a7ff' },
    { name: 'Soft Pink', value: '#ffb6cf' },
    { name: 'Rose Gold', value: '#e8c39e' },
    { name: 'Deep Purple', value: '#9a6bff' },
    { name: 'Aqua', value: '#8fe3e0' },
    { name: 'Sunset', value: '#ffa07a' }
  ];

  function init() {
    var page = document.body.dataset.page;
    if (page !== 'settings') return;

    var s = V.settings;

    /* ------- Basic inputs ------- */
    var nameInput = document.getElementById('set-name');
    var dateInput = document.getElementById('set-date');
    var passInput = document.getElementById('set-password');

    if (nameInput) nameInput.value = s.name || 'ڤيولا';
    if (dateInput) dateInput.value = s.startDate || '2026-12-01';
    if (passInput) passInput.value = s.secretPassword || 'violet';

    if (nameInput) {
      nameInput.addEventListener('change', function () {
        V.saveSettings({ name: nameInput.value.trim() || 'ڤيولا' });
        V.toast('اتغير الاسم 💜', 'ok');
      });
    }

    if (dateInput) {
      dateInput.addEventListener('change', function () {
        if (!dateInput.value) return;
        V.saveSettings({ startDate: dateInput.value });
        V.toast('اتغير تاريخ البداية 💜', 'ok');
      });
    }

    if (passInput) {
      passInput.addEventListener('change', function () {
        var val = passInput.value.trim();
        if (val.length < 3) {
          V.toast('كلمة السر لازم 3 حروف على الأقل', 'err');
          passInput.value = s.secretPassword || 'violet';
          return;
        }
        V.saveSettings({ secretPassword: val });
        V.toast('اتغيرت كلمة السر 🔐', 'ok');
      });
    }

    /* ------- Theme ------- */
    var themeBtn = document.getElementById('set-theme');
    if (themeBtn) {
      themeBtn.textContent = (s.theme === 'light') ? 'تحويل للوضع الليلي' : 'تحويل للوضع النهاري';
      themeBtn.addEventListener('click', function () {
        var next = V.settings.theme === 'light' ? 'dark' : 'light';
        V.saveSettings({ theme: next });
        themeBtn.textContent = next === 'light' ? 'تحويل للوضع الليلي' : 'تحويل للوضع النهاري';
      });
    }

    /* ------- Accent swatches ------- */
    var sw = document.getElementById('set-colors');
    if (sw) {
      sw.innerHTML = COLORS.map(function (c) {
        return '<button class="swatch' + (s.accent === c.value ? ' active' : '') +
          '" style="background:' + c.value + '" data-color="' + c.value +
          '" title="' + c.name + '" aria-label="' + c.name + '"></button>';
      }).join('');

      sw.addEventListener('click', function (e) {
        var b = e.target.closest('.swatch');
        if (!b) return;
        V.saveSettings({ accent: b.dataset.color });
        sw.querySelectorAll('.swatch').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        V.toast('اتغير اللون 🎨', 'ok');
      });
    }

    /* ------- Toggles ------- */
    var musicToggle = document.getElementById('set-music');
    var fxToggle = document.getElementById('set-fx');

    function syncToggle(el, on) {
      if (!el) return;
      el.classList.toggle('on', !!on);
      el.setAttribute('aria-checked', on ? 'true' : 'false');
    }

    syncToggle(musicToggle, s.musicEnabled !== false);
    syncToggle(fxToggle, s.effectsEnabled !== false);

    if (musicToggle) {
      musicToggle.addEventListener('click', function () {
        var next = !(V.settings.musicEnabled !== false);
        V.saveSettings({ musicEnabled: next });
        syncToggle(musicToggle, next);
        V.toast(next ? 'الموسيقى مفعّلة 🎵' : 'الموسيقى متوقفة', 'ok');
      });
    }

    if (fxToggle) {
      fxToggle.addEventListener('click', function () {
        var next = !(V.settings.effectsEnabled !== false);
        V.saveSettings({ effectsEnabled: next });
        syncToggle(fxToggle, next);
        V.toast(next ? 'المؤثرات مفعّلة ✨' : 'المؤثرات متوقفة', 'ok');
      });
    }

    /* ------- Content management ------- */
    var clearLetters = document.getElementById('btn-clear-letters');
    if (clearLetters) {
      clearLetters.addEventListener('click', function () {
        if (!window.confirm('هتمسح كل الرسايل؟ مش هينفع ترجع.')) return;
        S.set('letters', []);
        V.toast('اتمسحت كل الرسايل');
      });
    }

    var clearMemories = document.getElementById('btn-clear-memories');
    if (clearMemories) {
      clearMemories.addEventListener('click', function () {
        if (!window.confirm('هتمسح كل الذكريات والصور؟')) return;
        S.listFiles().then(function (ids) {
          ids.forEach(function (id) { S.deleteFile(id); });
          S.set('memories', []);
          V.toast('اتمسحت الذكريات');
        });
      });
    }

    var resetReasons = document.getElementById('btn-reset-reasons');
    if (resetReasons) {
      resetReasons.addEventListener('click', function () {
        if (!window.confirm('هترجع الأسباب للافتراضي؟')) return;
        S.set('reasons', JSON.parse(JSON.stringify(S.DEFAULTS.reasons)));
        V.toast('رجعت الأسباب الافتراضية');
      });
    }

    /* ------- Export / Import ------- */
    var exportBtn = document.getElementById('btn-export');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var data = S.exportAll();
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'viola-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
        V.toast('اتعمل نسخة احتياطية 💾', 'ok');
      });
    }

    var importInput = document.getElementById('import-file');
    if (importInput) {
      importInput.addEventListener('change', function () {
        var f = importInput.files && importInput.files[0];
        importInput.value = '';
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var obj = JSON.parse(reader.result);
            S.importAll(obj);
            V.toast('تم الاستيراد — إعادة تحميل...', 'ok');
            setTimeout(function () { location.reload(); }, 900);
          } catch (e) {
            V.toast('الملف غير صالح', 'err');
          }
        };
        reader.readAsText(f);
      });
    }

    /* ------- Reset all ------- */
    var resetAll = document.getElementById('btn-reset-all');
    if (resetAll) {
      resetAll.addEventListener('click', function () {
        if (!window.confirm('هتمسح كل حاجة وترجع من الأول. متأكدة؟')) return;
        if (!window.confirm('آخر تأكيد — كل الرسايل والذكريات هتتمسح.')) return;
        S.resetAll();
        V.toast('اتمسح كل حاجة — إعادة تحميل', 'ok');
        setTimeout(function () { location.reload(); }, 900);
      });
    }
  }

  window.ViolaSettings = { init: init };
  document.addEventListener('DOMContentLoaded', init);
})();
