/* ============================================================
   VIOLA — storage.js
   LocalStorage + IndexedDB persistence, seeding, export/import
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'viola.';
  var DB_NAME = 'viola-db';
  var DB_STORE = 'files';
  var dbPromise = null;

  /* ---------------- IndexedDB ---------------- */
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!('indexedDB' in window)) return reject(new Error('no-idb'));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    }).catch(function (e) {
      console.warn('[VIOLA] IndexedDB unavailable, falling back to memory', e);
      return null;
    });
    return dbPromise;
  }

  var memFiles = {};

  function idbPut(blob) {
    var id = 'f_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    return openDB().then(function (db) {
      if (!db) { memFiles[id] = blob; return id; }
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put({ id: id, blob: blob, type: blob.type, name: blob.name || '' });
        tx.oncomplete = function () { resolve(id); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function idbGet(id) {
    return openDB().then(function (db) {
      if (!db) return memFiles[id] || null;
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, 'readonly');
        var req = tx.objectStore(DB_STORE).get(id);
        req.onsuccess = function () { resolve(req.result ? req.result.blob : null); };
        req.onerror = function () { resolve(null); };
      });
    });
  }

  function idbDel(id) {
    return openDB().then(function (db) {
      if (!db) { delete memFiles[id]; return; }
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    });
  }

  function idbList() {
    return openDB().then(function (db) {
      if (!db) return Object.keys(memFiles);
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, 'readonly');
        var req = tx.objectStore(DB_STORE).getAllKeys();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { resolve([]); };
      });
    });
  }

  /* ---------------- Seed data ---------------- */
  var SEED_REASONS = [
    'عشان ضحكتك بتنوّر المكان اللي إنتي فيه',
    'عشان قلبك أبيض وأطيب من أي حد قابلته',
    'عشان بتفهميني من نص كلمة',
    'عشان عينيك فيها حكاية مش بتخلص',
    'عشان بتفتكري التفاصيل الصغيرة اللي أنا بنساها',
    'عشان بتحبيني وأنا مش كامل',
    'عشان صوتك بيريّح قلبي',
    'عشان بتخافي عليّا حتى من نفسي',
    'عشان بتشجعيني على كل حاجة بحلم بيها',
    'عشان ذوقك حلو في كل حاجة',
    'عشان بتضحكي على كلامي حتى لو مش مضحك',
    'عشان ثقتك فيّا بتخليني أقوى',
    'عشان بتفتحيلي قلبك من غير خوف',
    'عشان حضنك وطن',
    'عشان بتقولي الحقيقة حتى لو صعبة',
    'عشان بتحترمي رأيي حتى لو مختلف',
    'عشان بتعلميني الصبر',
    'عشان بحب أسمعك بتتكلمي عن أحلامك',
    'عشان طيبتك مع الناس اللي مش بتعرفيهم',
    'عشان بتسامحي بسرعة',
    'عشان قلبك كبير يستوعب كل حاجة',
    'عشان بتفرحي لحاجات صغيرة جدًا',
    'عشان بتخافي على اللي بتحبيهم',
    'عشان بتحبي الورد زيي',
    'عشان صوت ضحكتك بيغيّر يومي بالكامل',
    'عشان بتفهمي مزاجي من غير ما أشرح',
    'عشان بتفتكري يوم ميلادي قبل ما أفتكره',
    'عشان بتسألي عن يومي بجد',
    'عشان بتصدقي فيّا لما أنا نفسي مش مصدق',
    'عشان عشانك بعمل حاجات مكنت أتخيل إني أعملها',
    'عشان انتي سبب ابتسامتي الصبح',
    'عشان بتنامي وأنتي بتحلمي بينا',
    'عشان إيدك في إيدي أمان',
    'عشان بتفرحي عشاني أكتر مني',
    'عشان قلبي اختارك من غير تفكير',
    'عشان بتنوري حتى الأيام الممطرة',
    'عشان كلامك دافي في الشتا',
    'عشان نظرتك لما بتشوفيني',
    'عشان بتفهمي نظراتي',
    'عشان بتحترمي حدودي',
    'عشان بتشاركيني تفاصيل يومك',
    'عشان ذكرياتنا حلوة ومش بتتنسي',
    'عشان أول مرة شفتك',
    'عشان بحبك من غير سبب',
    'عشان انتي انتي',
    'عشان مهما بعدنا قلبي عندك',
    'عشان بتثقلي عليّا بحب',
    'عشان بتغيري من أجلي للأحسن',
    'عشان بتحترمي أهلي',
    'عشان أسلوبك راقي في كل حاجة',
    'عشان بتضحكيني وأنا زعلان',
    'عشان بتطمنيني',
    'عشان بحب أسمع تنفسك',
    'عشان بتفتكري الأغاني اللي بينا',
    'عشان بتفتحي عينيك الصبح بابتسامة',
    'عشان انتي أحلى صدفة',
    'عشان بتدعمي حلمي',
    'عشان بتفهمي إني تعبان من غير ما أقول',
    'عشان بتحبي هدوءي',
    'عشان بتقعدي معايا في السكات',
    'عشان خفة دمك',
    'عشان بتفهمي لمحة عيني',
    'عشان بتقوليلي ربنا يخليك ليّا',
    'عشان بحبك في كل تفصيلة',
    'عشان بتديري بالك مني',
    'عشان بتفتكري كلامي',
    'عشان انتي سبب فرحتي',
    'عشان بتحبي المفاجآت',
    'عشان بتضحكي على نكتي الوحشة',
    'عشان بتفهمي إحساسي',
    'عشان بتعاملي الناس برحمة',
    'عشان انتي قدوة',
    'عشان قلبي بيتسارع لما بتظهر',
    'عشان بتشجعيني على الجديد',
    'عشان بحب أفكارك',
    'عشان بتقوليلي رأيك بصراحة',
    'عشان بتفتكري تفاصيل يومنا',
    'عشان ابتسامتك في الصور',
    'عشان بحب أغني عشانك',
    'عشان انتي عوضتني حاجات كتير',
    'عشان بتفهمي معنى الكلمة الحلوة',
    'عشان بتشوفيني أحسن مما أنا',
    'عشان عشانك بقيت أفضل',
    'عشان انتي الأمان',
    'عشان بحب أتكلم معاكي',
    'عشان بتصbري عليّا',
    'عشان بتفتكري الوعود',
    'عشان بتعاملي حاجاتي بحنية',
    'عشان انتي حبيبتي',
    'عشان بحلم معاكي',
    'عشان مستقبلنا مع بعض',
    'عشان انتي البيت',
    'عشان مهما زاد العالم انتي الاختيار',
    'عشان بحبك بكل قلبي',
    'عشان بتخليني أضحك وأنا مش في المود',
    'عشان بتصدقي حكاياتي',
    'عشان بتحبي هداياي حتى لو بسيطة',
    'عشان بتحترمي وقتى',
    'عشان انتي أحلى حاجة حصلتلي'
  ];

  var SEED_LETTERS = [
    {
      id: 'l1',
      title: 'أول رسالة',
      date: new Date().toISOString().slice(0, 10),
      body: 'ڤيولا،\n\nأنا مش عارف أبدأ منين، بس عارف إن أول حاجة عايز أقولها هي إنك أحلى حاجة حصلتلي. الموقع ده كله اتعمل عشانك، كل حرف وكل لون وكل حركة فيه بتفكرني بيكي.\n\nبحبك.'
    },
    {
      id: 'l2',
      title: 'لو الدنيا كلها ضاقت',
      date: new Date().toISOString().slice(0, 10),
      body: 'لو الدنيا كلها ضاقت بيكي، تعالي هنا. الصفحة دي باب صغير، وأنا جوه مستنيكي.\n\nمش لازم تقولي حاجة، مش لازم تشرحي حاجة. اقعدي بس، وخدي نفس عميق، وخليكي متأكدة إن في حد في الدنيا دي كلها بيحبك أكتر من نفسه.\n\n💜'
    },
    {
      id: 'l3',
      title: 'وعد',
      date: new Date().toISOString().slice(0, 10),
      body: 'أوعدك إني أفضل أحاول. مش هقول إني كامل، بس أوعدك إني أفضل أحاول أكون أحسن عشانك.\n\nوأوعدك إن الباب ده هيفضل مفتوح، والصفحة دي هتفضل هنا، مهما حصل ومهما عدّى وقت.'
    }
  ];

  var SEED_DREAMS = [
    { id: 'd1', text: 'نسافر مع بعض مكان هادي على البحر', done: false },
    { id: 'd2', text: 'نتعلم طبخة جديدة ونعملها سوا', done: false },
    { id: 'd3', text: 'نشوف شروق الشمس مرة مع بعض', done: true },
    { id: 'd4', text: 'نعمل ألبوم صور كامل لذكرياتنا', done: false },
    { id: 'd5', text: 'نبني بيت صغير فيه ركنة لكل واحد فينا', done: false }
  ];

  var SEED_GIFTS = [
    { id: 'g1', title: 'هدية رقم ١', message: 'الهدية الحقيقية إني عرفتك. 💜' },
    { id: 'g2', title: 'هدية رقم ٢', message: 'كل يوم معاكي هو هدية، وأنا مش باخدها كمسلّمة.' },
    { id: 'g3', title: 'هدية رقم ٣', message: 'افتحي الهدية دي كل ما تحسي إنك محتاجة تفتكري إنك محبوبة.' }
  ];

  var SEED_GARDEN = [
    'وردة أولى: إنتي أول حاجة في بالي الصبح.',
    'وردة تانية: لو الحب وردة، انتي جنينة كاملة.',
    'وردة تالتة: كل مرة بتضحكي، بتتفتح وردة جديدة.',
    'وردة رابعة: في وسط كل الزحمة، انتي المكان الهادي.',
    'وردة خامسة: بتفكريني إن الحلو لسه موجود.',
    'وردة سادسة: إيدك لما بتلمس إيدي، الدنيا بتهدى.',
    'وردة سابعة: إنتي الحاجة اللي بحمد ربنا عليها كل يوم.',
    'وردة تامنة: حتى الورد بيغار منك.',
    'وردة تاسعة: وأخيرًا، الوردة دي بتقولك: بحبك.'
  ];

  var SEED_SECRET = [
    'أول حاجة: أنا كنت خايف أقولك إني بحبك في الأول، بس دلوقتي مش خايف من حاجة.',
    'تاني حاجة: أنا بحفظ كل حاجة بتقوليها، حتى الحاجات اللي بتفتكري إنك قلتيها ومش مهمة.',
    'تالت حاجة: في يوم من الأيام، هعملك عالم أكبر من ده كله.',
    'رابع حاجة: إنتي السبب إني بقيت شخص أحسن، وأنا مش ببالغ.',
    'خامس حاجة: لو رجع بيا الزمن، هختارك تاني. كل مرة.'
  ];

  var DEFAULT_MUSIC = [
    { id: 's1', name: 'Viola Theme', type: 'synth', preset: 'viola' },
    { id: 's2', name: 'Moonlight Waltz', type: 'synth', preset: 'waltz' },
    { id: 's3', name: 'Lavender Rain', type: 'synth', preset: 'rain' }
  ];

  var DEFAULTS = {
    settings: {
      name: 'ڤيولا',
      startDate: '2023-02-14',
      theme: 'dark',
      accent: '#c9a7ff',
      musicEnabled: true,
      effectsEnabled: true,
      secretPassword: 'violet'
    },
    letters: SEED_LETTERS,
    reasons: SEED_REASONS,
    dreams: SEED_DREAMS,
    gifts: SEED_GIFTS,
    garden: SEED_GARDEN,
    secret: SEED_SECRET,
    music: DEFAULT_MUSIC,
    memories: [],
    games: {}
  };

  /* ---------------- Public API ---------------- */
  function key(k) { return PREFIX + k; }

  function get(k, fallback) {
    try {
      var raw = localStorage.getItem(key(k));
      if (raw === null) {
        if (k in DEFAULTS) {
          var clone = JSON.parse(JSON.stringify(DEFAULTS[k]));
          set(k, clone);
          return clone;
        }
        return fallback === undefined ? null : fallback;
      }
      return JSON.parse(raw);
    } catch (e) {
      console.warn('[VIOLA] storage get failed', k, e);
      return fallback === undefined ? null : fallback;
    }
  }

  function set(k, v) {
    try {
      localStorage.setItem(key(k), JSON.stringify(v));
      return true;
    } catch (e) {
      console.warn('[VIOLA] storage set failed', k, e);
      return false;
    }
  }

  function remove(k) {
    try { localStorage.removeItem(key(k)); } catch (e) { /* ignore */ }
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function exportAll() {
    var out = { __viola: true, version: 1, exportedAt: new Date().toISOString(), data: {} };
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf(PREFIX) === 0) {
        var short = k.slice(PREFIX.length);
        try { out.data[short] = JSON.parse(localStorage.getItem(k)); } catch (e) { /* skip */ }
      }
    });
    return out;
  }

  function importAll(obj) {
    if (!obj || !obj.__viola || !obj.data) throw new Error('ملف غير صالح');
    Object.keys(obj.data).forEach(function (k) {
      set(k, obj.data[k]);
    });
    return true;
  }

  function resetAll() {
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k);
    });
    idbList().then(function (ids) { ids.forEach(idbDel); });
  }

  window.VStorage = {
    get: get,
    set: set,
    remove: remove,
    uid: uid,
    putFile: idbPut,
    getFile: idbGet,
    deleteFile: idbDel,
    listFiles: idbList,
    exportAll: exportAll,
    importAll: importAll,
    resetAll: resetAll,
    DEFAULTS: DEFAULTS
  };
})();