/* ============================================================
   VIOLA — pages.js
   Letters, Memories, Reasons, Garden, Gifts, Future, Secret
   ============================================================ */
(function () {
  'use strict';

  var V = window.VIOLA;
  var S = window.VStorage;
  var pages = {};

  /* ---------------- Helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtDate(d) {
    if (!d) return '';
    var dt = new Date(d + (d.length === 10 ? 'T00:00:00' : ''));
    if (isNaN(dt.getTime())) return d;
    try {
      return dt.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) {
      return dt.toLocaleDateString();
    }
  }

  function emptyState(icon, text) {
    return '<div class="empty"><span>' + icon + '</span>' + esc(text) + '</div>';
  }

  function confirmDelete(msg) {
    return window.confirm(msg || 'متأكد إنك عايز تمسح؟');
  }

  /* ============================================================
     LETTERS
     ============================================================ */
  pages.letters = function () {
    var listEl = document.getElementById('letter-list');
    var countEl = document.getElementById('letter-count');
    var newBtn = document.getElementById('letter-new');
    if (!listEl) return;

    var letters = S.get('letters', []);

    function save() { S.set('letters', letters); }

    function render() {
      listEl.innerHTML = '';
      if (!letters.length) {
        listEl.innerHTML = emptyState('✉️', 'مفيش رسايل لسه — ابدأ بأول رسالة.');
      }
      if (countEl) countEl.textContent = letters.length + ' رسالة';

      letters.forEach(function (l, idx) {
        var card = document.createElement('article');
        card.className = 'letter reveal';
        card.dataset.id = l.id;
        card.innerHTML =
          '<h3 class="letter-title">' + esc(l.title) + '</h3>' +
          '<p class="letter-date">' + esc(fmtDate(l.date)) + '</p>' +
          '<div class="letter-content"><div class="letter-body" data-body></div></div>' +
          '<div class="letter-foot">' +
            '<button class="btn btn-ghost btn-sm" data-open>افتحي الرسالة</button>' +
            '<button class="icon-btn" data-edit title="تعديل">✎</button>' +
            '<button class="icon-btn btn-danger" data-del title="حذف">✕</button>' +
          '</div>';

        var openBtn = card.querySelector('[data-open]');
        var body = card.querySelector('[data-body]');

        openBtn.addEventListener('click', function () {
          var isOpen = card.classList.toggle('open');
          openBtn.textContent = isOpen ? 'اقفلي الرسالة' : 'افتحي الرسالة';
          if (isOpen) {
            if (window.AnimEngine) window.AnimEngine.typeText(body, l.body, 16);
            else body.textContent = l.body;
            setTimeout(function () {
              card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 180);
          } else {
            body.textContent = '';
          }
        });

        card.querySelector('[data-edit]').addEventListener('click', function () {
          V.promptForm({
            title: 'تعديل الرسالة',
            fields: [
              { name: 'title', label: 'العنوان', value: l.title, required: true },
              { name: 'date', label: 'التاريخ', type: 'date', value: l.date },
              { name: 'body', label: 'نص الرسالة', type: 'textarea', rows: 7, value: l.body }
            ],
            submitText: 'حفظ'
          }).then(function (res) {
            if (!res) return;
            l.title = res.title || l.title;
            l.date = res.date || l.date;
            l.body = res.body || l.body;
            save(); render();
            V.toast('اتعدلت الرسالة ✎');
          });
        });

        card.querySelector('[data-del]').addEventListener('click', function () {
          if (!confirmDelete('تمسح الرسالة دي؟')) return;
          letters.splice(idx, 1);
          save(); render();
          V.toast('اتمسحت الرسالة');
        });

        listEl.appendChild(card);
      });

      if (window.AnimEngine) window.AnimEngine.initReveal();
    }

    if (newBtn) {
      newBtn.addEventListener('click', function () {
        V.promptForm({
          title: 'رسالة جديدة',
          fields: [
            { name: 'title', label: 'عنوان الرسالة', required: true, placeholder: 'مثلاً: رسالة الصبح' },
            { name: 'date', label: 'التاريخ', type: 'date' },
            { name: 'body', label: 'نص الرسالة', type: 'textarea', rows: 7, placeholder: 'اكتبي اللي في قلبك...' }
          ],
          submitText: 'أضيفي'
        }).then(function (res) {
          if (!res || !res.title) return;
          letters.unshift({
            id: S.uid('l'),
            title: res.title,
            date: res.date || new Date().toISOString().slice(0, 10),
            body: res.body || ''
          });
          save(); render();
          V.toast('اتضافت رسالة جديدة 💌', 'ok');
          if (window.AnimEngine) window.AnimEngine.confetti(40);
        });
      });
    }

    render();
  };

  /* ============================================================
     MEMORIES
     ============================================================ */
  pages.memories = function () {
    var gridEl = document.getElementById('mem-grid');
    var tlEl = document.getElementById('mem-timeline');
    var fileInput = document.getElementById('mem-file');
    var addBtn = document.getElementById('mem-add');
    if (!gridEl) return;

    var memories = S.get('memories', []);
    var urlCache = {};

    function save() { S.set('memories', memories); }

    function getURL(id) {
      if (urlCache[id]) return Promise.resolve(urlCache[id]);
      return S.getFile(id).then(function (blob) {
        if (!blob) return '';
        var url = URL.createObjectURL(blob);
        urlCache[id] = url;
        return url;
      });
    }

    function sortMemories() {
      memories.sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
    }

    function render() {
      sortMemories();
      gridEl.innerHTML = '';
      tlEl.innerHTML = '';

      if (!memories.length) {
        gridEl.innerHTML = emptyState('🖼️', 'لسه مفيش ذكريات — ضيفي أول صورة.');
        return;
      }

      memories.forEach(function (m, idx) {
        var card = document.createElement('div');
        card.className = 'mem-card reveal';
        card.innerHTML =
          '<div style="width:100%;height:100%;background:rgba(255,255,255,.05)"></div>' +
          '<button class="mem-del" title="حذف">✕</button>' +
          '<div class="mem-meta"><h3>' + esc(m.title || 'ذكرى') + '</h3>' +
          '<p>' + esc(fmtDate(m.date)) + '</p></div>';

        var holder = card.querySelector('div');
        if (m.img) {
          getURL(m.img).then(function (url) {
            if (url) {
              holder.innerHTML = '';
              var img = document.createElement('img');
              img.src = url;
              img.alt = m.title || 'ذكرى';
              img.loading = 'lazy';
              holder.appendChild(img);
            }
          });
        }

        card.addEventListener('click', function (e) {
          if (e.target.closest('.mem-del')) return;
          openLightbox(idx);
        });

        card.querySelector('.mem-del').addEventListener('click', function (e) {
          e.stopPropagation();
          if (!confirmDelete('تمسح الذكرى دي؟')) return;
          if (m.img) S.deleteFile(m.img);
          memories.splice(idx, 1);
          save(); render();
          V.toast('اتمسحت الذكرى');
        });

        gridEl.appendChild(card);

        var item = document.createElement('div');
        item.className = 'tl-item reveal';
        item.innerHTML =
          '<p class="tl-date">' + esc(fmtDate(m.date)) + '</p>' +
          '<h3 class="tl-title">' + esc(m.title || 'ذكرى') + '</h3>' +
          '<p class="tl-desc">' + esc(m.desc || '') + '</p>';
        tlEl.appendChild(item);
      });

      if (window.AnimEngine) window.AnimEngine.initReveal();
    }

    /* Lightbox */
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML =
      '<button class="lb-close" aria-label="إغلاق">✕</button>' +
      '<button class="lb-nav lb-prev" aria-label="السابق">‹</button>' +
      '<button class="lb-nav lb-next" aria-label="التالي">›</button>' +
      '<div style="display:grid;place-items:center"><img alt=""><p class="lightbox-cap"></p></div>';
    document.body.appendChild(lb);

    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('.lightbox-cap');
    var lbIndex = 0;

    function openLightbox(i) {
      if (!memories.length) return;
      lbIndex = i;
      var m = memories[lbIndex];
      getURL(m.img).then(function (url) {
        lbImg.src = url || '';
      });
      lbCap.textContent = (m.title || '') + ' — ' + fmtDate(m.date);
      lb.classList.add('open');
    }

    function closeLb() { lb.classList.remove('open'); }

    lb.querySelector('.lb-close').addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    lb.querySelector('.lb-prev').addEventListener('click', function () {
      lbIndex = (lbIndex - 1 + memories.length) % memories.length;
      openLightbox(lbIndex);
    });
    lb.querySelector('.lb-next').addEventListener('click', function () {
      lbIndex = (lbIndex + 1) % memories.length;
      openLightbox(lbIndex);
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') lb.querySelector('.lb-next').click();
      if (e.key === 'ArrowRight') lb.querySelector('.lb-prev').click();
    });

    /* Add memory */
    function addMemory(blobFile) {
      return S.putFile(blobFile).then(function (imgId) {
        V.promptForm({
          title: 'ذكرى جديدة',
          fields: [
            { name: 'title', label: 'عنوان الذكرى', required: true, placeholder: 'مثلاً: أول خروجة' },
            { name: 'date', label: 'التاريخ', type: 'date' },
            { name: 'desc', label: 'الوصف', type: 'textarea', rows: 3 }
          ],
          submitText: 'حفظ'
        }).then(function (res) {
          if (!res) { S.deleteFile(imgId); return; }
          memories.push({
            id: S.uid('m'),
            img: imgId,
            title: res.title || 'ذكرى',
            date: res.date || new Date().toISOString().slice(0, 10),
            desc: res.desc || ''
          });
          save(); render();
          V.toast('اتضافت ذكرى جديدة 🖼️', 'ok');
          if (window.AnimEngine) window.AnimEngine.confetti(45);
        });
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var files = Array.prototype.slice.call(fileInput.files || []);
        fileInput.value = '';
        files.forEach(function (f) {
          if (!/^image\//.test(f.type)) { V.toast('الملف مش صورة', 'err'); return; }
          addMemory(f);
        });
      });
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        V.promptForm({
          title: 'ذكرى بدون صورة',
          fields: [
            { name: 'title', label: 'عنوان الذكرى', required: true },
            { name: 'date', label: 'التاريخ', type: 'date' },
            { name: 'desc', label: 'الوصف', type: 'textarea', rows: 3 }
          ],
          submitText: 'حفظ'
        }).then(function (res) {
          if (!res) return;
          memories.push({
            id: S.uid('m'),
            img: null,
            title: res.title || 'ذكرى',
            date: res.date || new Date().toISOString().slice(0, 10),
            desc: res.desc || ''
          });
          save(); render();
          V.toast('اتضافت الذكرى');
        });
      });
    }

    render();
  };

  /* ============================================================
     REASONS
     ============================================================ */
  pages.reasons = function () {
    var stage = document.getElementById('reason-stage');
    var numEl = document.getElementById('reason-number');
    var textEl = document.getElementById('reason-text');
    var nextBtn = document.getElementById('reason-next');
    var manageBtn = document.getElementById('reason-manage');
    var manager = document.getElementById('reasons-manager');
    var counterEl = document.getElementById('reason-counter');
    if (!stage) return;

    var reasons = S.get('reasons', []);
    var current = -1;

    function save() { S.set('reasons', reasons); }

    function showNext() {
      if (!reasons.length) {
        textEl.textContent = 'لسه مفيش أسباب — ضيفي أول سبب من الإدارة.';
        numEl.textContent = '';
        return;
      }
      var next = Math.floor(Math.random() * reasons.length);
      if (reasons.length > 1 && next === current) next = (next + 1) % reasons.length;
      current = next;

      numEl.textContent = 'REASON #' + (current + 1);
      textEl.classList.remove('pop');
      void textEl.offsetWidth;
      textEl.textContent = reasons[current];
      textEl.classList.add('pop');

      if (window.AnimEngine && V.settings.effectsEnabled !== false) {
        window.AnimEngine.spawnHeart();
        window.AnimEngine.confetti(14);
      }
      if (counterEl) counterEl.textContent = (current + 1) + ' / ' + reasons.length;
    }

    function renderManager() {
      if (!manager) return;
      manager.innerHTML = '';
      reasons.forEach(function (r, i) {
        var row = document.createElement('div');
        row.className = 'rm-item';
        row.innerHTML = '<span>' + esc(r) + '</span><button class="rm-del" title="حذف">✕</button>';
        row.querySelector('.rm-del').addEventListener('click', function () {
          if (!confirmDelete('تمسح السبب ده؟')) return;
          reasons.splice(i, 1);
          save(); renderManager();
          if (current >= reasons.length) current = -1;
          V.toast('اتمسح السبب');
        });
        manager.appendChild(row);
      });
      if (!reasons.length) manager.innerHTML = emptyState('⭐', 'مفيش أسباب.');
    }

    if (nextBtn) nextBtn.addEventListener('click', showNext);

    if (manageBtn) {
      manageBtn.addEventListener('click', function () {
        var open = manager.style.display !== 'none';
        manager.style.display = open ? 'none' : 'grid';
        manageBtn.textContent = open ? 'إدارة الأسباب' : 'إخفاء الإدارة';
      });
    }

    var addReasonBtn = document.getElementById('reason-add');
    if (addReasonBtn) {
      addReasonBtn.addEventListener('click', function () {
        V.promptForm({
          title: 'سبب جديد',
          fields: [{ name: 'text', label: 'السبب', type: 'textarea', rows: 3, required: true }],
          submitText: 'أضيفي'
        }).then(function (res) {
          if (!res || !res.text) return;
          reasons.unshift(res.text);
          save(); renderManager();
          V.toast('اتضاف سبب جديد ⭐', 'ok');
        });
      });
    }

    if (manager) manager.style.display = 'none';
    renderManager();
    showNext();
  };

  /* ============================================================
     GARDEN
     ============================================================ */
  pages.garden = function () {
    var grid = document.getElementById('rose-grid');
    var msgEl = document.getElementById('garden-msg');
    if (!grid) return;

    var messages = S.get('garden', []);

    function roseSVG(i) {
      return '<svg viewBox="0 0 100 125" aria-hidden="true">' +
        '<path d="M50 118 C50 90 50 78 50 62" stroke="#3f8f52" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M50 92 C38 84 30 76 30 66 C30 60 35 57 40 60 C46 64 49 70 50 78" fill="#3f8f52" opacity=".9"/>' +
        '<path d="M50 84 C62 76 70 68 70 58 C70 52 65 49 60 52 C54 56 51 62 50 70" fill="#3f8f52" opacity=".9"/>' +
        '<g class="petal" fill="url(#rg' + i + ')">' +
          '<circle cx="50" cy="44" r="17"/>' +
          '<circle cx="38" cy="40" r="13"/>' +
          '<circle cx="62" cy="40" r="13"/>' +
          '<circle cx="42" cy="30" r="12"/>' +
          '<circle cx="58" cy="30" r="12"/>' +
          '<circle cx="50" cy="24" r="11"/>' +
        '</g>' +
        '<circle cx="50" cy="38" r="7" fill="#ffd9ea" opacity=".85" class="spark"/>' +
        '<defs><radialGradient id="rg' + i + '" cx="45%" cy="30%">' +
          '<stop offset="0%" stop-color="#ffd0e4"/>' +
          '<stop offset="55%" stop-color="#ff8fb8"/>' +
          '<stop offset="100%" stop-color="#b83f7a"/>' +
        '</radialGradient></defs>' +
      '</svg>';
    }

    grid.innerHTML = '';
    var roseCount = Math.max(9, messages.length);

    for (var i = 0; i < roseCount; i++) {
      (function (i) {
        var btn = document.createElement('button');
        btn.className = 'rose';
        btn.type = 'button';
        btn.setAttribute('aria-label', 'وردة رقم ' + (i + 1));
        btn.innerHTML = roseSVG(i);
        btn.addEventListener('click', function () {
          btn.classList.toggle('bloomed');
          if (btn.classList.contains('bloomed')) {
            var text = messages[i % messages.length] || 'وردة من غير رسالة... لسه.';
            if (msgEl) {
              msgEl.innerHTML = '<span class="pop">' + esc(text) + '</span>';
            }
            if (window.AnimEngine) {
              window.AnimEngine.spawnHeart();
              window.AnimEngine.confetti(18);
            }
          } else if (msgEl) {
            msgEl.innerHTML = '<span class="muted">اضغطي على وردة عشان تعرفي سرها 🌹</span>';
          }
        });
        grid.appendChild(btn);
      })(i);
    }

    // Butterflies
    for (var b = 0; b < 6; b++) {
      (function (b) {
        var fly = document.createElement('div');
        fly.className = 'butterfly';
        fly.textContent = b % 2 ? '🦋' : '🕊️';
        fly.style.left = (8 + Math.random() * 82) + '%';
        fly.style.top = (10 + Math.random() * 70) + '%';
        fly.style.animationDelay = (Math.random() * 4) + 's';
        fly.style.animationDuration = (5 + Math.random() * 5) + 's';
        fly.style.opacity = '0.85';
        grid.parentElement.appendChild(fly);
      })(b);
    }

    if (msgEl) msgEl.innerHTML = '<span class="muted">اضغطي على وردة عشان تعرفي سرها 🌹</span>';
  };

  /* ============================================================
     GIFTS
     ============================================================ */
  pages.gifts = function () {
    var row = document.getElementById('gift-row');
    var msgEl = document.getElementById('gift-message');
    var addBtn = document.getElementById('gift-add');
    var listEl = document.getElementById('gift-list');
    if (!row) return;

    var gifts = S.get('gifts', []);
    function save() { S.set('gifts', gifts); }

    function render() {
      row.innerHTML = '';
      gifts.forEach(function (g, i) {
        var box = document.createElement('button');
        box.type = 'button';
        box.className = 'gift-box';
        box.setAttribute('aria-label', g.title || 'هدية');
        box.innerHTML =
          '<div class="gift-body"></div>' +
          '<div class="gift-ribbon-v"></div>' +
          '<div class="gift-ribbon-h"></div>' +
          '<div class="gift-lid"></div>';

        box.addEventListener('click', function () {
          box.classList.toggle('opened');
          if (box.classList.contains('opened')) {
            if (msgEl) {
              msgEl.innerHTML =
                '<strong>' + esc(g.title || 'هدية') + '</strong><br><br>' +
                '<span>' + esc(g.message || '') + '</span>';
              msgEl.style.display = 'block';
              msgEl.classList.remove('gift-message');
              void msgEl.offsetWidth;
              msgEl.classList.add('gift-message');
            }
            if (window.AnimEngine) {
              window.AnimEngine.confetti(90);
              window.AnimEngine.spawnHeart();
            }
          }
        });

        row.appendChild(box);
      });

      if (!gifts.length && msgEl) msgEl.style.display = 'none';
    }

    function renderList() {
      if (!listEl) return;
      listEl.innerHTML = '';
      if (!gifts.length) {
        listEl.innerHTML = emptyState('🎁', 'مفيش هدايا لسه.');
        return;
      }
      gifts.forEach(function (g, i) {
        var card = document.createElement('div');
        card.className = 'gift-card reveal';
        card.innerHTML =
          '<h3>' + esc(g.title || 'هدية') + '</h3>' +
          '<p class="gift-msg">' + esc(g.message || '') + '</p>' +
          '<div style="display:flex;gap:8px">' +
            '<button class="btn btn-ghost btn-sm" data-toggle>عرض / إخفاء</button>' +
            '<button class="btn btn-ghost btn-sm btn-danger" data-del>حذف</button>' +
          '</div>';
        var msgNode = card.querySelector('.gift-msg');
        msgNode.style.display = 'none';
        card.querySelector('[data-toggle]').addEventListener('click', function () {
          msgNode.style.display = msgNode.style.display === 'none' ? 'block' : 'none';
        });
        card.querySelector('[data-del]').addEventListener('click', function () {
          if (!confirmDelete('تمسح الهدية دي؟')) return;
          gifts.splice(i, 1);
          save(); render(); renderList();
          V.toast('اتمسحت الهدية');
        });
        listEl.appendChild(card);
      });
      if (window.AnimEngine) window.AnimEngine.initReveal();
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        V.promptForm({
          title: 'هدية جديدة',
          fields: [
            { name: 'title', label: 'عنوان الهدية', required: true, placeholder: 'هدية رقم ٤' },
            { name: 'message', label: 'الرسالة جوه الهدية', type: 'textarea', rows: 4 }
          ],
          submitText: 'أضيفي'
        }).then(function (res) {
          if (!res || !res.title) return;
          gifts.push({ id: S.uid('g'), title: res.title, message: res.message || '' });
          save(); render(); renderList();
          V.toast('اتضافت هدية جديدة 🎁', 'ok');
        });
      });
    }

    render();
    renderList();
  };

  /* ============================================================
     FUTURE
     ============================================================ */
  pages.future = function () {
    var wrap = document.getElementById('dream-list');
    var addBtn = document.getElementById('dream-add');
    var progressEl = document.getElementById('dream-progress');
    if (!wrap) return;

    var dreams = S.get('dreams', []);
    function save() { S.set('dreams', dreams); }

    function render() {
      wrap.innerHTML = '';
      if (!dreams.length) {
        wrap.innerHTML = emptyState('🌠', 'مفيش أحلام لسه — ضيفي أول حلم.');
      }
      dreams.forEach(function (d, i) {
        var row = document.createElement('div');
        row.className = 'dream reveal' + (d.done ? ' done' : '');
        row.innerHTML =
          '<button class="dream-check" aria-label="تم">✓</button>' +
          '<div class="dream-body">' +
            '<p class="dream-text">' + esc(d.text) + '</p>' +
            (d.note ? '<p class="dream-note">' + esc(d.note) + '</p>' : '') +
          '</div>' +
          '<button class="dream-del" title="حذف">✕</button>';

        row.querySelector('.dream-check').addEventListener('click', function () {
          d.done = !d.done;
          save(); render();
          if (d.done && window.AnimEngine) window.AnimEngine.confetti(50);
        });

        row.querySelector('.dream-del').addEventListener('click', function () {
          if (!confirmDelete('تمسح الحلم ده؟')) return;
          dreams.splice(i, 1);
          save(); render();
          V.toast('اتمسح الحلم');
        });

        wrap.appendChild(row);
      });

      if (progressEl) {
        var done = dreams.filter(function (d) { return d.done; }).length;
        progressEl.textContent = done + ' من ' + dreams.length + ' حلم اتحقق 💜';
      }

      if (window.AnimEngine) window.AnimEngine.initReveal();
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        V.promptForm({
          title: 'حلم جديد',
          fields: [
            { name: 'text', label: 'الحلم', required: true, placeholder: 'مثلاً: نزور مكان معين سوا' },
            { name: 'note', label: 'ملاحظة (اختياري)', type: 'textarea', rows: 2 }
          ],
          submitText: 'أضيفي'
        }).then(function (res) {
          if (!res || !res.text) return;
          dreams.push({ id: S.uid('d'), text: res.text, note: res.note || '', done: false });
          save(); render();
          V.toast('اتضاف حلم جديد 🌠', 'ok');
        });
      });
    }

    render();
  };

  /* ============================================================
     SECRET ROOM
     ============================================================ */
  pages.secret = function () {
    var door = document.getElementById('door');
    var input = document.getElementById('secret-pass');
    var btn = document.getElementById('secret-enter');
    var content = document.getElementById('secret-content');
    var hint = document.getElementById('secret-hint');
    if (!door || !input || !btn) return;

    var unlocked = false;
    var notes = S.get('secret', []);

    function renderContent() {
      content.innerHTML = '';
      notes.forEach(function (n) {
        var d = document.createElement('div');
        d.className = 'secret-note';
        d.textContent = n;
        content.appendChild(d);
      });
      if (!notes.length) {
        content.innerHTML = '<div class="empty"><span>🔐</span>الغرفة فاضية... لسه.</div>';
      }
    }

    function unlock() {
      unlocked = true;
      door.classList.add('open');
      content.style.display = 'grid';
      renderContent();
      if (window.AnimEngine) {
        window.AnimEngine.confetti(110);
        window.AnimEngine.spawnHeart();
      }
      V.toast('أهلاً بيكي في الغرفة السرية 💜', 'ok');
      btn.disabled = true;
      input.disabled = true;
      setTimeout(function () {
        content.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 800);
    }

    function attempt() {
      var pass = String(input.value || '').trim();
      var correct = String(V.settings.secretPassword || 'violet');
      if (pass === correct) {
        unlock();
      } else {
        door.classList.add('shake');
        setTimeout(function () { door.classList.remove('shake'); }, 600);
        V.toast('كلمة السر غلط — حاولي تاني', 'err');
        input.value = '';
        input.focus();
      }
    }

    btn.addEventListener('click', attempt);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') attempt();
    });

    if (hint) {
      hint.textContent = 'تلميح: كلمة السر بتتغير من صفحة الإعدادات (افتراضيًا: violet).';
    }

    content.style.display = 'none';
  };

  /* ============================================================
     DISPATCH
     ============================================================ */
  document.addEventListener('DOMContentLoaded', function () {
    var fn = pages[V.page];
    if (typeof fn === 'function') {
      try { fn(); }
      catch (err) { console.error('[VIOLA] page init error:', V.page, err); }
    }
  });

  window.ViolaPages = pages;
})();