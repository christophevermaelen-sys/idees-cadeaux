'use strict';
/* Stockage. Deux moteurs, choisis au démarrage :
   - "cloud"  : dans l'artefact Claude (base privée de la personne + images stockées côté serveur), synchronisé entre appareils.
   - "local"  : IndexedDB dans le navigateur (version installée sur le téléphone), avec repli en mémoire.
   Tout est exposé par l'objet Store ; le reste de l'appli ne sait pas lequel est actif. */
const Store = (() => {
  let be = null;
  const timeout = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);

  const queues = new Map();
  function enqueue(key, fn) {
    const prev = queues.get(key) || Promise.resolve();
    const next = prev.catch(() => { }).then(fn);
    queues.set(key, next);
    next.catch(() => { }).then(() => { if (queues.get(key) === next) queues.delete(key); });
    return next;
  }

  /* ---------- Cloud (artefact Claude) ---------- */
  async function makeCloud() {
    const c = self.claude;
    if (!c || typeof c.use !== 'function') return null;
    const [db, user] = await Promise.all([timeout(c.use('db'), 7000), timeout(c.use('user'), 7000)]);
    if (!db || !user) return null;
    const id = await timeout(user.id(), 5000);
    if (!id) return null;
    const assetsP = Promise.resolve().then(() => c.use('assets')).catch(() => null);
    const downloadsP = Promise.resolve().then(() => c.use('downloads')).catch(() => null);
    const col = db.collection('data/users/' + id);
    let unsub = null;
    const toDocs = snap => snap.docs.map(d => d.data()).filter(Boolean).map(clone);

    return {
      name: 'cloud',
      load(onChange, onError) {
        return new Promise(resolve => {
          let first = true;
          const timer = setTimeout(() => { if (first) { first = false; resolve({ docs: [], stale: true }); } }, 9000);
          unsub = col.onSnapshot(snap => {
            const docs = toDocs(snap);
            if (first) {
              if (!snap.metadata.fromCache || !snap.empty) { first = false; clearTimeout(timer); resolve({ docs, stale: snap.metadata.fromCache }); }
            } else onChange(docs, snap.metadata);
          }, err => {
            if (first) { first = false; clearTimeout(timer); resolve({ docs: [], error: err }); } else onError && onError(err);
          });
        });
      },
      put(doc) {
        const body = JSON.parse(JSON.stringify(doc));
        return enqueue(doc.id, async () => {
          try { await col.doc(doc.id).set(body); }
          catch (e) { if (e && e.code === 'unavailable') { await sleep(800); await col.doc(doc.id).set(body); } else throw e; }
        });
      },
      del(id) { return enqueue(id, () => col.doc(id).delete()); },
      async savePhoto(blob) {
        const a = await assetsP;
        if (!a) throw new Error('Les photos ne sont pas disponibles dans cette vue.');
        const r = await a.upload(blob, { type: 'image/jpeg' });
        return r.id;
      },
      photoUrl: id => '/_blob/' + id,
      async photoBlob(id) { const r = await fetch('/_blob/' + id); if (!r.ok) throw new Error('photo'); return r.blob(); },
      async delPhoto(id) { try { const a = await assetsP; if (a) await a.delete(id); } catch (e) { /* sans importance */ } },
      async saveFile(name, mime, data) {
        const d = await downloadsP;
        if (!d) return saveLocalFile(name, mime, data);
        await d.save({ filename: name, data });
      },
      describe: () => 'Synchronisé avec ton compte Claude, privé.',
    };
  }

  /* ---------- Local (IndexedDB) ---------- */
  function idbOpen() {
    return new Promise((res, rej) => {
      if (!self.indexedDB) return rej(new Error('no idb'));
      const r = indexedDB.open('idees-cadeaux', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('docs', { keyPath: 'id' }); d.createObjectStore('photos', { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('blocked'));
    });
  }
  function idbDo(db, store, mode, fn) {
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      let out;
      const req = fn(t.objectStore(store));
      if (req) req.onsuccess = () => { out = req.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
    });
  }
  async function makeLocal() {
    let db = null, mem = null;
    try { db = await idbOpen(); } catch (e) { mem = { docs: new Map(), photos: new Map() }; }
    const urls = new Map();
    return {
      name: mem ? 'memory' : 'local',
      async load() {
        const docs = mem ? [...mem.docs.values()] : await idbDo(db, 'docs', 'readonly', s => s.getAll());
        try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
        return { docs: docs || [], stale: false };
      },
      async put(doc) {
        const body = JSON.parse(JSON.stringify(doc));
        if (mem) mem.docs.set(doc.id, body); else await idbDo(db, 'docs', 'readwrite', s => s.put(body));
      },
      async del(id) { if (mem) mem.docs.delete(id); else await idbDo(db, 'docs', 'readwrite', s => s.delete(id)); },
      async savePhoto(blob) {
        const id = uid('ph');
        if (mem) mem.photos.set(id, blob); else await idbDo(db, 'photos', 'readwrite', s => s.put({ id, blob }));
        return id;
      },
      async photoBlob(id) {
        if (mem) return mem.photos.get(id);
        const rec = await idbDo(db, 'photos', 'readonly', s => s.get(id));
        return rec && rec.blob;
      },
      async photoUrl(id) {
        if (urls.has(id)) return urls.get(id);
        const b = await this.photoBlob(id);
        if (!b) return '';
        const u = URL.createObjectURL(b); urls.set(id, u); return u;
      },
      async delPhoto(id) {
        const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); }
        try { if (mem) mem.photos.delete(id); else await idbDo(db, 'photos', 'readwrite', s => s.delete(id)); } catch (e) { }
      },
      saveFile: saveLocalFile,
      describe: () => mem
        ? 'Attention : ce navigateur ne permet pas d\u2019enregistrer. Les données seront perdues à la fermeture.'
        : 'Enregistré sur cet appareil. Fais une sauvegarde de temps en temps.',
    };
  }

  async function saveLocalFile(name, mime, data) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    const file = typeof File === 'function' ? new File([blob], name, { type: mime }) : null;
    const coarse = self.matchMedia && matchMedia('(pointer:coarse)').matches;
    if (coarse && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  return {
    async init(onChange, onError) {
      be = await makeCloud().catch(() => null);
      if (!be) be = await makeLocal();
      const r = await be.load(onChange, onError);
      return { ...r, mode: be.name };
    },
    get mode() { return be && be.name; },
    describe: () => be ? be.describe() : '',
    put: d => be.put(d),
    del: id => be.del(id),
    savePhoto: b => be.savePhoto(b),
    photoUrl: id => be.photoUrl(id),
    photoBlob: id => be.photoBlob(id),
    delPhoto: id => be.delPhoto(id),
    saveFile: (n, m, d) => be.saveFile(n, m, d),
  };
})();

/* ---------- Dictée vocale ---------- */
const Voice = (() => {
  let kind = null, d = null, rec = null, sink = null;
  const SR = self.SpeechRecognition || self.webkitSpeechRecognition;
  const tm = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);

  async function init() {
    try {
      if (self.claude && typeof self.claude.use === 'function') {
        d = await tm(self.claude.use('dictation'), 5000);
        if (d) {
          kind = 'claude';
          d.onPartial(e => sink && sink.partial(e.text || ''));
          d.onFinal(e => sink && sink.final(e.text || ''));
          d.onState(e => sink && sink.state(e));
          return;
        }
      }
    } catch (e) { d = null; }
    if (SR) kind = 'web';
  }

  /* À appeler directement depuis un clic. */
  function start(s) {
    sink = s;
    if (kind === 'claude') {
      d.start({ language: 'fr' }).catch(e => sink && sink.error((e && e.code) || 'upstream_error'));
    } else if (kind === 'web') {
      try {
        rec = new SR();
        rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
        rec.onstart = () => sink && sink.state({ state: 'listening' });
        rec.onresult = ev => {
          let interim = '', fin = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const r = ev.results[i];
            if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript;
          }
          if (fin && sink) sink.final((/^\s/.test(fin) ? '' : ' ') + fin);
          if (sink) sink.partial(interim);
        };
        rec.onerror = ev => sink && sink.error(ev.error || 'upstream_error');
        rec.onend = () => sink && sink.state({ state: 'idle', reason: 'stopped' });
        rec.start();
      } catch (e) { sink && sink.error('not-allowed'); }
    }
  }
  function stop() {
    try { if (kind === 'claude') d.stop(); else if (rec) rec.stop(); } catch (e) { }
  }
  function detach() { sink = null; }
  return { init, start, stop, detach, get kind() { return kind; } };
})();

/* ---------- Reconnaissance d'un objet sur photo (seulement dans la version Claude) ---------- */
const Ai = (() => {
  let sample = null, lim = {};
  const tm = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);
  return {
    async init() {
      try {
        if (self.claude && typeof self.claude.use === 'function') {
          sample = await tm(self.claude.use('sample'), 6000);
          if (sample && typeof sample.limits === 'function') lim = (await tm(sample.limits(), 4000)) || {};
        }
      } catch (e) { sample = null; }
      return !!sample;
    },
    get ok() { return typeof sample === 'function'; },
    get images() { return !!lim.images; },
    async identify({ title, store, price, photo }) {
      const hasPhoto = !!(photo && lim.images);
      const prompt = [
        'Tu aides quelqu\u2019un à retrouver où acheter un cadeau, en France (prix en euros).',
        title ? `Idée notée : « ${title} ».` : 'Aucun nom n\u2019a été noté.',
        store ? `Magasin déjà évoqué : ${store}.` : '',
        price ? `Budget visé : environ ${price} €.` : '',
        hasPhoto ? 'La photo jointe montre l\u2019objet (page de magazine, vitrine ou site web). Regarde-la attentivement.' : '',
        '1. Identifie le produit le plus précisément possible (type, matière, couleur, marque ou modèle si visibles).',
        '2. Cherche sur le web des pages où l\u2019acheter, ou des produits très proches, de préférence vendus en France.',
        'Réponds UNIQUEMENT par un objet JSON, sans texte autour ni balises de code :',
        '{"produit":"nom court et précis","description":"une phrase","prix":"fourchette indicative en euros ou null","recherche":["2 ou 3 requêtes courtes à taper dans un moteur de recherche"],"remarque":"conseil utile (variante, alternative moins chère…) ou null"}',
      ].filter(Boolean).join('\n');
      const opts = { modelTier: 'default' };
      if (hasPhoto) opts.images = [photo];
      if (lim.webSearch) opts.webSearch = true;
      const r = await sample(prompt, opts);
      const raw = String((r && r.text) || '');
      let data = null;
      try { const a = raw.indexOf('{'), b = raw.lastIndexOf('}'); if (a >= 0 && b > a) data = JSON.parse(raw.slice(a, b + 1)); } catch (e) { data = null; }
      const sources = ((r && r.sources) || []).filter(x => x && /^https:\/\//i.test(x.url || '')).slice(0, 6);
      return { data, raw, sources, sawPhoto: hasPhoto, photoIgnored: !!photo && !hasPhoto };
    },
  };
})();
