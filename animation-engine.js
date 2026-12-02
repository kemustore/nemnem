/* ============================================================
   VIOLA — animation-engine.js
   Particle canvas, floating hearts, cursor, reveal, typing
   ============================================================ */
(function () {
  'use strict';

  var enabled = true;
  var canvas, ctx, particles = [], rafId = null, w = 0, h = 0;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Canvas particles ---------------- */
  function resize() {
    if (!canvas) return;
    w = canvas.width = Math.floor(window.innerWidth * (window.devicePixelRatio > 1 ? 1 : 1));
    h = canvas.height = Math.floor(window.innerHeight * (window.devicePixelRatio > 1 ? 1 : 1));
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    buildParticles();
  }

  function buildParticles() {
    var count = Math.min(90, Math.floor((window.innerWidth * window.innerHeight) / 22000));
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.9 + 0.5,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        a: Math.random() * 0.6 + 0.18,
        tw: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.6 ? 'pink' : 'lav'
      });
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.tw += 0.016;

      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;
      if (p.y < -20) p.y = h + 20;
      if (p.y > h + 20) p.y = -20;

      var alpha = p.a * (0.65 + 0.35 * Math.sin(p.tw));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.hue === 'pink'
        ? 'rgba(255,182,207,' + alpha + ')'
        : 'rgba(201,167,255,' + alpha + ')';
      ctx.fill();
    }

    // soft connecting lines for nearby particles (very light)
    for (var a = 0; a < particles.length; a++) {
      for (var b = a + 1; b < particles.length; b++) {
        var dx = particles[a].x - particles[b].x;
        var dy = particles[a].y - particles[b].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 11000) {
          ctx.beginPath();
          ctx.moveTo(particles[a].x, particles[a].y);
          ctx.lineTo(particles[b].x, particles[b].y);
          ctx.strokeStyle = 'rgba(201,167,255,' + (0.055 * (1 - d2 / 11000)) + ')';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }

    rafId = requestAnimationFrame(draw);
  }

  function startCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.id = 'fx-canvas';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', debounce(resize, 250));
    if (!reduced) rafId = requestAnimationFrame(draw);
  }

  function stopCanvas() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (canvas) { canvas.remove(); canvas = null; ctx = null; }
  }

  /* ---------------- Floating hearts ---------------- */
  var heartLayer = null, heartTimer = null;

  function startHearts() {
    if (heartLayer) return;
    heartLayer = document.createElement('div');
    heartLayer.id = 'hearts-layer';
    document.body.appendChild(heartLayer);

    heartTimer = setInterval(function () {
      if (!enabled || document.hidden) return;
      spawnHeart();
    }, 2200);
    spawnHeart();
  }

  function spawnHeart() {
    if (!heartLayer) return;
    var el = document.createElement('div');
    el.className = 'f-heart';
    var size = 10 + Math.random() * 16;
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.left = (Math.random() * 100) + 'vw';
    el.style.animationDuration = (9 + Math.random() * 9) + 's';
    el.style.opacity = '0';
    heartLayer.appendChild(el);
    setTimeout(function () { el.remove(); }, 19000);
  }

  function stopHearts() {
    if (heartTimer) clearInterval(heartTimer);
    heartTimer = null;
    if (heartLayer) { heartLayer.remove(); heartLayer = null; }
  }

  /* ---------------- Custom cursor ---------------- */
  var dot, ring, cursorOn = false;

  function startCursor() {
    if (cursorOn || window.matchMedia('(pointer: coarse)').matches) return;
    cursorOn = true;
    dot = document.createElement('div');
    dot.className = 'cursor-dot';
    ring = document.createElement('div');
    ring.className = 'cursor-ring';
    document.body.appendChild(dot);
    document.body.appendChild(ring);
    document.body.classList.add('has-cursor');

    var mx = -100, my = -100, rx = -100, ry = -100;

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    }, { passive: true });

    (function loop() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(loop);
    })();

    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('a,button,.quick-card,.rose,.mem-card,.gift-box,.match-card,input,textarea');
      if (t) ring.classList.add('grow'); else ring.classList.remove('grow');
    });
  }

  /* ---------------- Reveal on scroll ---------------- */
  var revealObserver = null;

  function initReveal() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            revealObserver.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }
    document.querySelectorAll('.reveal:not(.in)').forEach(function (n) {
      revealObserver.observe(n);
    });
  }

  /* ---------------- Typing ---------------- */
  function typeText(node, text, speed) {
    speed = speed || 22;
    if (!node) return Promise.resolve();
    if (node.__typer) clearTimeout(node.__typer);
    node.textContent = '';
    node.classList.add('typing');
    return new Promise(function (resolve) {
      var i = 0;
      function step() {
        if (i >= text.length) {
          node.classList.remove('typing');
          resolve();
          return;
        }
        node.textContent += text.charAt(i);
        i++;
        node.__typer = setTimeout(step, speed);
      }
      step();
    });
  }

  /* ---------------- 3D hover tilt ---------------- */
  function initTilt() {
    document.querySelectorAll('.quick-card, .quick-card').forEach(function (card) {
      if (card.__tilt) return;
      card.__tilt = true;
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100) + '%');
        card.style.setProperty('--my', (py * 100) + '%');
        card.style.transform = 'translateY(-7px) rotateX(' + ((0.5 - py) * 7) + 'deg) rotateY(' + ((px - 0.5) * 7) + 'deg)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* ---------------- Confetti ---------------- */
  function confetti(count) {
    count = count || 70;
    var colors = ['#c9a7ff', '#ffb6cf', '#e8c39e', '#ffffff', '#ff8fb8'];
    for (var i = 0; i < count; i++) {
      (function (i) {
        var c = document.createElement('div');
        c.className = 'confetti';
        c.style.left = (Math.random() * 100) + 'vw';
        c.style.background = colors[Math.floor(Math.random() * colors.length)];
        c.style.setProperty('--dx', (Math.random() * 260 - 130) + 'px');
        c.style.setProperty('--rot', (Math.random() * 900 + 200) + 'deg');
        c.style.animationDuration = (2.4 + Math.random() * 2.2) + 's';
        c.style.animationDelay = (Math.random() * 0.6) + 's';
        document.body.appendChild(c);
        setTimeout(function () { c.remove(); }, 5200);
      })(i);
    }
  }

  /* ---------------- Helpers ---------------- */
  function debounce(fn, ms) {
    var t;
    return function () {
      clearTimeout(t);
      var args = arguments, ctx2 = this;
      t = setTimeout(function () { fn.apply(ctx2, args); }, ms);
    };
  }

  function setEnabled(v) {
    enabled = !!v;
    if (enabled) {
      startCanvas();
      startHearts();
    } else {
      stopCanvas();
      stopHearts();
    }
  }

  function init() {
    startCursor();
    if (enabled) { startCanvas(); startHearts(); }
    initReveal();
    initTilt();
  }

  window.AnimEngine = {
    init: init,
    setEnabled: setEnabled,
    typeText: typeText,
    confetti: confetti,
    initReveal: initReveal,
    initTilt: initTilt,
    spawnHeart: spawnHeart
  };
})();