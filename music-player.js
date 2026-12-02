/* ============================================================
   VIOLA — music-player.js
   Offline player: synthesized tracks + local MP3 files
   ============================================================ */
(function () {
  'use strict';

  var V = window.VIOLA;
  var S = window.VStorage;

  var ctx = null;
  var gainNode = null;
  var sourceNode = null;
  var audioEl = null;
  var bufferCache = {};
  var playlist = [];
  var currentIndex = -1;
  var isPlaying = false;
  var startedAt = 0;
  var offset = 0;
  var duration = 0;
  var rafId = null;
  var volume = 0.7;

  /* ---------------- Presets ---------------- */
  var PRESETS = {
    viola: {
      bpm: 72,
      base: 220,
      notes: [
        [0, 1], [3, 1], [7, 1.5], [5, 0.5],
        [3, 1], [0, 1], [-2, 2],
        [0, 1], [5, 1], [8, 1.5], [7, 0.5],
        [5, 1], [3, 1], [0, 2],
        [7, 1], [8, 1], [10, 1.5], [8, 0.5],
        [7, 1], [5, 1], [3, 2],
        [0, 1], [3, 1], [5, 1], [7, 1],
        [5, 2], [0, 2]
      ]
    },
    waltz: {
      bpm: 96,
      base: 196,
      notes: [
        [0, 1], [4, 1], [7, 1],
        [9, 1], [7, 1], [4, 1],
        [2, 1], [5, 1], [9, 1],
        [7, 1], [4, 1], [2, 1],
        [0, 1], [4, 1], [7, 1],
        [12, 1], [9, 1], [7, 1],
        [5, 1], [4, 1], [2, 1],
        [0, 2], [0, 1]
      ]
    },
    rain: {
      bpm: 60,
      base: 174,
      notes: [
        [0, 2], [3, 2],
        [7, 2], [5, 2],
        [3, 2], [2, 2],
        [0, 4],
        [5, 2], [7, 2],
        [8, 2], [7, 2],
        [5, 2], [3, 2],
        [0, 4]
      ]
    }
  };

  function renderPreset(name) {
    if (bufferCache[name]) return Promise.resolve(bufferCache[name]);
    var p = PRESETS[name] || PRESETS.viola;
    var sr = 44100;
    var spb = 60 / p.bpm;

    var totalBeats = p.notes.reduce(function (s, n) { return s + n[1]; }, 0);
    var len = Math.ceil(totalBeats * spb * sr);

    var buffer = ctx.createBuffer(1, len, sr);
    var ch = buffer.getChannelData(0);

    var t = 0;
    p.notes.forEach(function (note) {
      var deg = note[0], beats = note[1];
      var dur = beats * spb;
      var f = p.base * Math.pow(2, deg / 12);
      var s0 = Math.floor(t * sr);
      var s1 = Math.floor((t + dur) * sr);
      var tail = Math.floor(0.5 * sr);
      var end = Math.min(len, s1 + tail);

      for (var i = s0; i < end; i++) {
        var tt = (i - s0) / sr;
        var env;
        if (i < s1) {
          env = Math.min(1, tt / 0.03) * Math.exp(-tt * 1.6);
        } else {
          env = Math.exp(-(tt) * 1.6) * Math.exp(-((i - s1) / sr) * 6);
        }
        var s = Math.sin(2 * Math.PI * f * tt) * 0.30 * env;
        s += Math.sin(2 * Math.PI * f * 2 * tt) * 0.09 * env;
        s += Math.sin(2 * Math.PI * f * 0.5 * tt) * 0.11 * env;
        s += Math.sin(2 * Math.PI * f * 3 * tt) * 0.03 * env * Math.exp(-tt * 3);
        ch[i] += s;
      }
      t += dur;
    });

    // gentle normalization
    var peak = 0;
    for (var i = 0; i < len; i++) peak = Math.max(peak, Math.abs(ch[i]));
    if (peak > 0) {
      var k = 0.82 / peak;
      for (var j = 0; j < len; j++) ch[j] *= k;
    }

    bufferCache[name] = buffer;
    return Promise.resolve(buffer);
  }

  /* ---------------- Audio context ---------------- */
  function ensureCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    gainNode = ctx.createGain();
    gainNode.gain.value = volume;
    gainNode.connect(ctx.destination);
    return ctx;
  }

  /* ---------------- Playlist ---------------- */
  function loadPlaylist() {
    playlist = S.get('music', []);
    if (!Array.isArray(playlist) || !playlist.length) {
      playlist = JSON.parse(JSON.stringify(S.DEFAULTS.music));
      S.set('music', playlist);
    }
  }

  function savePlaylist() { S.set('music', playlist); }

  /* ---------------- Rendering ---------------- */
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function renderPlaylist() {
    var el = document.getElementById('playlist');
    if (!el) return;
    el.innerHTML = '';
    if (!playlist.length) {
      el.innerHTML = '<div class="empty"><span>🎵</span>مفيش أغاني في القائمة.</div>';
      return;
    }
    playlist.forEach(function (t, i) {
      var row = document.createElement('div');
      row.className = 'pl-item' + (i === currentIndex ? ' active' : '');
      row.innerHTML =
        '<span class="pl-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="pl-name">' + escapeHtml(t.name) + '</span>' +
        '<span class="pl-tag">' + (t.type === 'synth' ? 'SYNTH' : 'MP3') + '</span>' +
        '<button class="pl-del" title="حذف">✕</button>';

      row.addEventListener('click', function (e) {
        if (e.target.closest('.pl-del')) return;
        playIndex(i);
      });

      row.querySelector('.pl-del').addEventListener('click', function (e) {
        e.stopPropagation();
        if (!window.confirm('تمسح الأغنية دي من القائمة؟')) return;
        if (t.blobId) S.deleteFile(t.blobId);
        playlist.splice(i, 1);
        savePlaylist();
        if (currentIndex >= playlist.length) currentIndex = playlist.length - 1;
        renderPlaylist();
        updateNow();
      });

      el.appendChild(row);
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function updateNow() {
    var titleEl = document.getElementById('now-title');
    var artistEl = document.getElementById('now-artist');
    var coverEl = document.getElementById('cover-note');
    var t = playlist[currentIndex];

    if (!t) {
      if (titleEl) titleEl.textContent = 'اختاري أغنية';
      if (artistEl) artistEl.textContent = 'القائمة فاضية';
      if (coverEl) coverEl.textContent = '🎵';
      return;
    }
    if (titleEl) titleEl.textContent = t.name;
    if (artistEl) artistEl.textContent = t.type === 'synth' ? 'VIOLA · Synth Session' : 'ملف محلي';
    if (coverEl) coverEl.textContent = t.type === 'synth' ? '🎼' : '🎧';
  }

  function updateProgress() {
    var fill = document.getElementById('progress-fill');
    var cur = document.getElementById('time-current');
    var dur = document.getElementById('time-total');

    var pos = 0;
    if (isPlaying) {
      if (sourceNode) pos = (ctx.currentTime - startedAt) % (duration || 1);
      else if (audioEl) pos = audioEl.currentTime;
    } else {
      pos = offset;
    }
    if (duration > 0 && pos > duration) pos = duration;

    if (fill) fill.style.width = (duration ? (pos / duration) * 100 : 0) + '%';
    if (cur) cur.textContent = fmtTime(pos);
    if (dur) dur.textContent = fmtTime(duration);
  }

  /* ---------------- Playback ---------------- */
  function stopSource() {
    if (sourceNode) {
      try { sourceNode.onended = null; sourceNode.stop(); } catch (e) { /* ignore */ }
      sourceNode.disconnect();
      sourceNode = null;
    }
    if (audioEl) {
      try { audioEl.pause(); } catch (e) { /* ignore */ }
    }
  }

  function playIndex(i, autoplay) {
    if (i < 0 || i >= playlist.length) return;
    loadPlaylist();
    currentIndex = i;
    var track = playlist[i];
    renderPlaylist();
    updateNow();

    stopSource();
    offset = 0;
    isPlaying = false;
    setPlayIcon(false);

    if (track.type === 'synth') {
      ensureCtx();
      if (!ctx) { V.toast('المتصفح مش بيدعم الصوت', 'err'); return; }
      renderPreset(track.preset || 'viola').then(function (buffer) {
        duration = buffer.duration;
        updateProgress();
        if (autoplay !== false) startSynth(buffer);
      });
    } else {
      // local file
      S.getFile(track.blobId).then(function (blob) {
        if (!blob) { V.toast('الملف مش موجود', 'err'); return; }
        if (!audioEl) {
          audioEl = new Audio();
          audioEl.preload = 'auto';
          audioEl.addEventListener('ended', next);
          audioEl.addEventListener('loadedmetadata', function () {
            duration = audioEl.duration || 0;
            updateProgress();
          });
          audioEl.volume = volume;
        }
        audioEl.src = URL.createObjectURL(blob);
        duration = 0;
        if (autoplay !== false) {
          audioEl.play().then(function () {
            isPlaying = true;
            setPlayIcon(true);
            tick();
          }).catch(function () {
            V.toast('اضغطي على تشغيل عشان تبدأ الموسيقى', 'err');
          });
        }
      });
    }
  }

  function startSynth(buffer) {
    ensureCtx();
    if (ctx.state === 'suspended') ctx.resume();
    sourceNode = ctx.createBufferSource();
    sourceNode.buffer = buffer;
    sourceNode.loop = true;
    sourceNode.connect(gainNode);

    var startOffset = Math.min(offset, buffer.duration - 0.01);
    sourceNode.start(0, startOffset);
    startedAt = ctx.currentTime - startOffset;
    isPlaying = true;
    setPlayIcon(true);
    tick();
  }

  function play() {
    var track = playlist[currentIndex];
    if (!track) { if (playlist.length) playIndex(0); return; }

    if (track.type === 'synth') {
      ensureCtx();
      if (!ctx) { V.toast('المتصفح مش بيدعم الصوت', 'err'); return; }
      if (ctx.state === 'suspended') ctx.resume();
      renderPreset(track.preset || 'viola').then(function (buf) {
        duration = buf.duration;
        startSynth(buf);
      });
    } else {
      if (audioEl && audioEl.src) {
        audioEl.play().then(function () {
          isPlaying = true; setPlayIcon(true); tick();
        }).catch(function () { V.toast('مش قادر يشغل الملف', 'err'); });
      } else {
        playIndex(currentIndex);
      }
    }
  }

  function pause() {
    if (sourceNode) {
      offset = (ctx.currentTime - startedAt) % (duration || 1);
      stopSource();
    }
    if (audioEl) audioEl.pause();
    isPlaying = false;
    setPlayIcon(false);
    updateProgress();
  }

  function toggle() {
    if (isPlaying) pause(); else play();
  }

  function next() {
    if (!playlist.length) return;
    playIndex((currentIndex + 1) % playlist.length);
  }

  function prev() {
    if (!playlist.length) return;
    playIndex((currentIndex - 1 + playlist.length) % playlist.length);
  }

  function setPlayIcon(playing) {
    var btn = document.getElementById('btn-play');
    if (!btn) return;
    btn.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.4"/><rect x="14" y="5" width="4" height="14" rx="1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  }

  function tick() {
    if (rafId) cancelAnimationFrame(rafId);
    (function loop() {
      if (!isPlaying) return;
      updateProgress();
      rafId = requestAnimationFrame(loop);
    })();
  }

  function seek(pct) {
    var track = playlist[currentIndex];
    if (!track || !duration) return;
    var target = Math.max(0, Math.min(1, pct)) * duration;

    if (track.type === 'synth') {
      if (sourceNode) stopSource();
      offset = target;
      isPlaying = false;
      setPlayIcon(false);
      if (target > 0) {
        play();
      } else {
        updateProgress();
      }
    } else if (audioEl) {
      audioEl.currentTime = target;
      updateProgress();
    }
  }

  /* ---------------- Local file upload ---------------- */
  function addLocalFiles(files) {
    var arr = Array.prototype.slice.call(files || []);
    if (!arr.length) return;
    var tasks = arr.map(function (f) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name)) {
        V.toast('الملف مش صوت: ' + f.name, 'err');
        return Promise.resolve(null);
      }
      return S.putFile(f).then(function (id) {
        return {
          id: S.uid('t'),
          name: f.name.replace(/\.[^.]+$/, ''),
          type: 'file',
          blobId: id
        };
      });
    });

    Promise.all(tasks).then(function (items) {
      var added = items.filter(Boolean);
      if (!added.length) return;
      playlist = playlist.concat(added);
      savePlaylist();
      renderPlaylist();
      V.toast('اتضافت ' + added.length + ' أغنية 🎧', 'ok');
    });
  }

  /* ---------------- Init ---------------- */
  function init() {
    var playBtn = document.getElementById('btn-play');
    if (!playBtn) return;

    loadPlaylist();
    renderPlaylist();
    updateNow();
    setPlayIcon(false);

    playBtn.addEventListener('click', toggle);
    document.getElementById('btn-next').addEventListener('click', next);
    document.getElementById('btn-prev').addEventListener('click', prev);

    var vol = document.getElementById('volume');
    if (vol) {
      vol.value = String(Math.round(volume * 100));
      vol.addEventListener('input', function () {
        volume = Number(vol.value) / 100;
        if (gainNode) gainNode.gain.value = volume;
        if (audioEl) audioEl.volume = volume;
      });
    }

    var bar = document.getElementById('progress-bar');
    if (bar) {
      bar.addEventListener('click', function (e) {
        var r = bar.getBoundingClientRect();
        var pct = (e.clientX - r.left) / r.width;
        // RTL correction
        if (getComputedStyle(document.documentElement).direction === 'rtl') {
          pct = 1 - pct;
        }
        seek(pct);
      });
    }

    var fileInput = document.getElementById('music-file');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        addLocalFiles(fileInput.files);
        fileInput.value = '';
      });
    }

    // Autoplay-safe: first user gesture resumes context
    document.addEventListener('click', function once() {
      ensureCtx();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      document.removeEventListener('click', once);
    }, { once: true });

    updateProgress();
  }

  window.MusicPlayer = { init: init };

  document.addEventListener('DOMContentLoaded', function () {
    if (document.body.dataset.page === 'music') init();
  });
})();