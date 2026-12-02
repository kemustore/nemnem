/* ============================================================
   VIOLA — games.js
   Love Quiz · Catch My Heart · Memory Match · Open The Gift
   · How Well Do You Know Me?
   ============================================================ */
(function () {
  'use strict';

  var V = window.VIOLA;
  var S = window.VStorage;

  var panel = null;
  var currentGame = 'quiz';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function saveProgress(game, value) {
    var g = S.get('games', {});
    g[game] = value;
    S.set('games', g);
  }

  function progressOf(game, fallback) {
    var g = S.get('games', {});
    return g[game] != null ? g[game] : fallback;
  }

  /* ============================================================
     1. LOVE QUIZ
     ============================================================ */
  var QUIZ = [
    { q: 'إيه أول حاجة عجبتك فيّ؟', o: ['ضحكتي', 'كلامي', 'طريقتي'], a: 0 },
    { q: 'فين أول مرة قعدنا مع بعض؟', o: ['قهوة', 'حديقة', 'مكان تاني'], a: 1 },
    { q: 'إيه أكتر حاجة بنعملها سوا؟', o: ['نتكلم', 'نضحك', 'كل ده'], a: 2 },
    { q: 'مين بيقول "بحبك" الأول عادة؟', o: ['أنا', 'إنتي', 'الاتنين'], a: 2 },
    { q: 'إيه أحلى هدية جبتها ليكي؟', o: ['ورد', 'كلام', 'وقت'], a: 2 },
    { q: 'إيه أهم حاجة في علاقتنا؟', o: ['الثقة', 'الضحك', 'كل ده'], a: 2 }
  ];

  function gameQuiz() {
    var idx = 0, score = 0;

    function render() {
      if (idx >= QUIZ.length) return result();
      var q = QUIZ[idx];
      panel.innerHTML =
        '<div class="panel">' +
          '<p class="quiz-progress">سؤال ' + (idx + 1) + ' من ' + QUIZ.length + '</p>' +
          '<p class="quiz-q">' + esc(q.q) + '</p>' +
          '<div class="quiz-opts">' +
            q.o.map(function (o, i) { return '<button class="quiz-opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') +
          '</div>' +
        '</div>';

      panel.querySelectorAll('.quiz-opt').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = Number(b.dataset.i);
          var ok = i === q.a;
          b.classList.add(ok ? 'correct' : 'wrong');
          if (ok) score++;
          panel.querySelectorAll('.quiz-opt').forEach(function (x) { x.disabled = true; });
          setTimeout(function () { idx++; render(); }, 620);
        });
      });
    }

    function result() {
      var pct = Math.round((score / QUIZ.length) * 100);
      var msg = pct === 100 ? 'إنتي عارفة كل حاجة! 💜'
        : pct >= 66 ? 'قريب جدًا — قلبك فاهمني 💜'
        : pct >= 33 ? 'مش وحش، لسه في حاجات نكتشفها سوا 💜'
        : 'يلا نتعرف أكتر — أنا هنا 💜';
      saveProgress('quiz', { score: score, total: QUIZ.length, at: Date.now() });
      panel.innerHTML =
        '<div class="panel result-card">' +
          '<p class="quiz-progress">النتيجة</p>' +
          '<div class="result-score">' + score + ' / ' + QUIZ.length + '</div>' +
          '<p>' + esc(msg) + '</p>' +
          '<button class="btn btn-primary" id="quiz-again">العبي تاني</button>' +
        '</div>';
      document.getElementById('quiz-again').addEventListener('click', function () {
        idx = 0; score = 0; render();
      });
      if (window.AnimEngine) window.AnimEngine.confetti(60);
    }

    render();
  }

  /* ============================================================
     2. CATCH MY HEART
     ============================================================ */
  function gameCatch() {
    panel.innerHTML =
      '<div class="panel" style="padding:18px">' +
        '<div class="toolbar" style="margin-bottom:14px">' +
          '<button class="btn btn-primary" id="catch-start">ابدأي (30 ثانية)</button>' +
          '<span class="tag" id="catch-status">جاهزة؟</span>' +
        '</div>' +
        '<div class="catch-area" id="catch-area">' +
          '<div class="catch-hud"><span>💜 <b id="catch-score">0</b></span><span>⏱ <b id="catch-time">30</b></span></div>' +
        '</div>' +
      '</div>';

    var area = document.getElementById('catch-area');
    var scoreEl = document.getElementById('catch-score');
    var timeEl = document.getElementById('catch-time');
    var statusEl = document.getElementById('catch-status');

    var score = 0, time = 30, spawnTimer = null, clockTimer = null, running = false;

    function spawn() {
      if (!running) return;
      var h = document.createElement('div');
      h.className = 'falling-heart';
      h.textContent = Math.random() > 0.75 ? '💖' : '💜';
      h.style.left = (8 + Math.random() * 80) + '%';
      h.style.top = '-40px';
      area.appendChild(h);

      var dur = 2600 + Math.random() * 2200;
      var start = performance.now();

      (function fall(now) {
        if (!h.isConnected) return;
        var p = (now - start) / dur;
        if (p >= 1) { h.remove(); return; }
        h.style.top = (-40 + p * (area.clientHeight + 60)) + 'px';
        if (running) requestAnimationFrame(fall);
      })(start);

      h.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!running) return;
        score++;
        scoreEl.textContent = score;
        h.remove();
        if (window.AnimEngine) window.AnimEngine.spawnHeart();
      });
    }

    function start() {
      running = true;
      score = 0; time = 30;
      scoreEl.textContent = '0';
      timeEl.textContent = '30';
      statusEl.textContent = 'يلا!';
      area.querySelectorAll('.falling-heart').forEach(function (n) { n.remove(); });

      clearInterval(spawnTimer);
      clearInterval(clockTimer);

      spawnTimer = setInterval(spawn, 480);
      clockTimer = setInterval(function () {
        time--;
        timeEl.textContent = time;
        if (time <= 0) end();
      }, 1000);
    }

    function end() {
      running = false;
      clearInterval(spawnTimer);
      clearInterval(clockTimer);
      area.querySelectorAll('.falling-heart').forEach(function (n) { n.remove(); });
      statusEl.textContent = 'خلصت! نتيجتك: ' + score;
      saveProgress('catch', { best: Math.max(score, (progressOf('catch', { best: 0 }).best || 0)), last: score });
      if (window.AnimEngine) window.AnimEngine.confetti(60);
    }

    document.getElementById('catch-start').addEventListener('click', start);
  }

  /* ============================================================
     3. MEMORY MATCHING
     ============================================================ */
  function gameMatch() {
    var SYMBOLS = ['💜', '🌹', '🎵', '🌙', '🦋', '✨', '🎁', '💌'];
    var deck = [];
    var flipped = [];
    var moves = 0;
    var matched = 0;
    var locked = false;

    function build() {
      deck = SYMBOLS.concat(SYMBOLS).map(function (s, i) {
        return { id: i, sym: s, done: false };
      });
      for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      flipped = []; moves = 0; matched = 0; locked = false;
    }

    function render() {
      panel.innerHTML =
        '<div class="panel">' +
          '<div class="toolbar" style="justify-content:center">' +
            '<span class="tag">الحركات: <b id="mm-moves">0</b></span>' +
            '<span class="tag">الأزواج: <b id="mm-pairs">0</b>/8</span>' +
            '<button class="btn btn-ghost btn-sm" id="mm-reset">إعادة</button>' +
          '</div>' +
          '<div class="match-grid" id="mm-grid"></div>' +
        '</div>';

      var grid = document.getElementById('mm-grid');
      deck.forEach(function (c, i) {
        var b = document.createElement('button');
        b.className = 'match-card';
        b.type = 'button';
        b.dataset.i = i;
        b.innerHTML =
          '<div class="match-inner">' +
            '<div class="match-face match-back">💜</div>' +
            '<div class="match-face match-front">' + c.sym + '</div>' +
          '</div>';
        b.addEventListener('click', function () { flip(i, b); });
        grid.appendChild(b);
      });

      document.getElementById('mm-reset').addEventListener('click', function () {
        build(); render();
      });
    }

    function flip(i, node) {
      if (locked || node.classList.contains('flipped') || node.classList.contains('matched')) return;
      node.classList.add('flipped');
      flipped.push({ i: i, node: node });

      if (flipped.length === 2) {
        moves++;
        document.getElementById('mm-moves').textContent = moves;
        var a = flipped[0], b = flipped[1];

        if (deck[a.i].sym === deck[b.i].sym) {
          a.node.classList.add('matched');
          b.node.classList.add('matched');
          matched++;
          document.getElementById('mm-pairs').textContent = matched;
          flipped = [];
          if (matched === SYMBOLS.length) {
            saveProgress('match', { best: moves, at: Date.now() });
            if (window.AnimEngine) window.AnimEngine.confetti(80);
            setTimeout(function () {
              V.toast('خلصتيها في ' + moves + ' حركة! 🎉', 'ok');
            }, 300);
          }
        } else {
          locked = true;
          setTimeout(function () {
            a.node.classList.remove('flipped');
            b.node.classList.remove('flipped');
            flipped = [];
            locked = false;
          }, 760);
        }
      }
    }

    build();
    render();
  }

  /* ============================================================
     4. OPEN THE GIFT
     ============================================================ */
  function gameGift() {
    var SURPRISES = [
      'مفاجأة: إنتي أحلى حاجة في يومي 💜',
      'مفاجأة: بحب ضحكتك أكتر من أي حاجة 💌',
      'مفاجأة: كل يوم معاكي هدية 🎁',
      'مفاجأة: إنتي السبب إني بضحك من قلبي ✨',
      'مفاجأة: لو رجع بيا الزمن هختارك تاني 🌙',
      'مفاجأة: في حاجة حلوة مستنياكي قريب 🦋'
    ];

    panel.innerHTML =
      '<div class="panel" style="text-align:center">' +
        '<p class="muted">اختاري صندوق — واحد بس فيهم فيه المفاجأة الحقيقية 💜</p>' +
        '<div class="gift-row" id="gg-row"></div>' +
        '<p id="gg-msg" style="min-height:60px;font-weight:700"></p>' +
        '<button class="btn btn-ghost" id="gg-reset">العبي تاني</button>' +
      '</div>';

    var row = document.getElementById('gg-row');
    var msg = document.getElementById('gg-msg');

    function build() {
      row.innerHTML = '';
      msg.textContent = '';
      for (var i = 0; i < 3; i++) {
        (function (i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'gift-box';
          b.innerHTML =
            '<div class="gift-body"></div>' +
            '<div class="gift-ribbon-v"></div>' +
            '<div class="gift-ribbon-h"></div>' +
            '<div class="gift-lid"></div>';
          b.addEventListener('click', function () {
            if (row.dataset.done) return;
            row.dataset.done = '1';
            b.classList.add('opened');
            msg.textContent = SURPRISES[Math.floor(Math.random() * SURPRISES.length)];
            if (window.AnimEngine) window.AnimEngine.confetti(90);
            saveProgress('gift', { at: Date.now() });
          });
          row.appendChild(b);
        })(i);
      }
      delete row.dataset.done;
    }

    document.getElementById('gg-reset').addEventListener('click', build);
    build();
  }

  /* ============================================================
     5. HOW WELL DO YOU KNOW ME?
     ============================================================ */
  function gameKnow() {
    var QUESTIONS = [
      { q: 'إيه أكتر حاجة بتضايقني؟', o: ['الصوت العالي', 'التأخير', 'الإهمال'], a: 2 },
      { q: 'إيه حلمي الكبير؟', o: ['عالم خاص بينا', 'سفر', 'بيت'], a: 0 },
      { q: 'إيه أحب وقت ليّا في اليوم؟', o: ['الصبح', 'بعد الضهر', 'بالليل'], a: 2 },
      { q: 'لو زعلت، إيه أحسن حاجة تعمليها؟', o: ['تسيبيني', 'تتكلمي معايا', 'تضحكيني'], a: 1 },
      { q: 'إيه أكتر حاجة بتحسسني إني محبوب؟', o: ['الهدايا', 'الكلام الحلو', 'الاهتمام'], a: 2 }
    ];
    var idx = 0, score = 0;

    function render() {
      if (idx >= QUESTIONS.length) return done();
      var q = QUESTIONS[idx];
      panel.innerHTML =
        '<div class="panel">' +
          '<p class="quiz-progress">تحدي ' + (idx + 1) + ' من ' + QUESTIONS.length + '</p>' +
          '<p class="quiz-q">' + esc(q.q) + '</p>' +
          '<div class="quiz-opts">' +
            q.o.map(function (o, i) { return '<button class="quiz-opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') +
          '</div>' +
        '</div>';
      panel.querySelectorAll('.quiz-opt').forEach(function (b) {
        b.addEventListener('click', function () {
          var ok = Number(b.dataset.i) === q.a;
          b.classList.add(ok ? 'correct' : 'wrong');
          if (ok) score++;
          panel.querySelectorAll('.quiz-opt').forEach(function (x) { x.disabled = true; });
          setTimeout(function () { idx++; render(); }, 640);
        });
      });
    }

    function done() {
      saveProgress('know', { score: score, total: QUESTIONS.length, at: Date.now() });
      panel.innerHTML =
        '<div class="panel result-card">' +
          '<p class="quiz-progress">النتيجة النهائية</p>' +
          '<div class="result-score">' + score + ' / ' + QUESTIONS.length + '</div>' +
          '<p>' + (score === QUESTIONS.length
            ? 'إنتي فاهمة كل حاجة — ده مش سهل 💜'
            : 'لسه في حاجات نكتشفها سوا، وأنا مستمتع بالرحلة 💜') + '</p>' +
          '<button class="btn btn-primary" id="know-again">العبي تاني</button>' +
        '</div>';
      document.getElementById('know-again').addEventListener('click', function () {
        idx = 0; score = 0; render();
      });
      if (window.AnimEngine) window.AnimEngine.confetti(60);
    }

    render();
  }

  /* ============================================================
     TABS + INIT
     ============================================================ */
  var GAMES = {
    quiz: { label: 'Love Quiz', fn: gameQuiz },
    catch: { label: 'Catch My Heart', fn: gameCatch },
    match: { label: 'Memory Matching', fn: gameMatch },
    gift: { label: 'Open The Gift', fn: gameGift },
    know: { label: 'How Well?', fn: gameKnow }
  };

  function mount(key) {
    currentGame = key;
    document.querySelectorAll('.game-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.game === key);
    });
    try { GAMES[key].fn(); }
    catch (e) {
      console.error(e);
      panel.innerHTML = '<div class="empty"><span>⚠️</span>حصل خطأ في تحميل اللعبة.</div>';
    }
  }

  function init() {
    panel = document.getElementById('game-panel');
    if (!panel) return;

    var tabs = document.getElementById('game-tabs');
    tabs.innerHTML = Object.keys(GAMES).map(function (k) {
      return '<button class="game-tab' + (k === 'quiz' ? ' active' : '') + '" data-game="' + k + '">' + GAMES[k].label + '</button>';
    }).join('');

    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('.game-tab');
      if (!b) return;
      mount(b.dataset.game);
    });

    mount('quiz');
  }

  window.ViolaGames = { init: init };

  document.addEventListener('DOMContentLoaded', function () {
    if (document.body.dataset.page === 'games') init();
  });
})();