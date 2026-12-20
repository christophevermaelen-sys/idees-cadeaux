'use strict';
/* Utilitaires : DOM, dates, analyse du français dicté, images, calendrier .ics. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clone = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const money = n => (n == null || n === '' || isNaN(n)) ? '' : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: (n % 1 ? 2 : 0) }).format(n);
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/* ---------- Dates (toutes en heure locale, sans fuseau) ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const diffDays = (a, b) => Math.round((a - b) / 864e5);
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const safeDate = (y, m, d) => new Date(y, m - 1, (m === 2 && d === 29 && !isLeap(y)) ? 28 : d);
const fmtLong = d => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
const fmtShort = d => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(d);
const fmtMonth = d => cap1(new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d));
const fmtDay = d => cap1(new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(d));
function rel(n) {
  if (n === 0) return 'aujourd\u2019hui';
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n > 1) return n > 60 ? `dans ${Math.round(n / 30)} mois` : `dans ${n} j`;
  return `il y a ${-n} j`;
}

function nextBirthday(b, from = today()) {
  if (!b || !b.m || !b.d) return null;
  for (let y = from.getFullYear(); y <= from.getFullYear() + 1; y++) {
    const dt = safeDate(y, b.m, b.d);
    if (dt >= from) return dt;
  }
  return null;
}

function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
function nthSunday(y, m0, n) {
  const first = new Date(y, m0, 1);
  const off = (7 - first.getDay()) % 7;
  return new Date(y, m0, 1 + off + (n - 1) * 7);
}
function lastSunday(y, m0) {
  const last = new Date(y, m0 + 1, 0);
  return new Date(y, m0, last.getDate() - last.getDay());
}
/* Fêtes françaises qui donnent lieu à des cadeaux. */
function fetes(y) {
  const pentecote = addDays(easter(y), 49);
  let meres = lastSunday(y, 4);
  if (ymd(meres) === ymd(pentecote)) meres = nthSunday(y, 5, 1);
  return [
    { key: 'valentin', title: 'Saint-Valentin', date: new Date(y, 1, 14) },
    { key: 'grandmeres', title: 'Fête des grands-mères', date: nthSunday(y, 2, 1) },
    { key: 'meres', title: 'Fête des mères', date: meres },
    { key: 'peres', title: 'Fête des pères', date: nthSunday(y, 5, 3) },
  ];
}

/* ---------- Analyse d'une phrase dictée ---------- */
const STORE_ALT = KNOWN_STORES.map(s => reEsc(norm(s))).join('|');
const ART = '(?:ma |mon |mes |le |la |l\'|les )?';

function parseIdea(raw, people) {
  const res = { title: '', personId: null, price: null, store: '', occasion: null };
  let t = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!t) return res;
  let n = norm(t);
  if (n.length !== t.length) n = t.toLowerCase();
  const cut = (i, len) => { t = (t.slice(0, i) + ' ' + t.slice(i + len)); n = (n.slice(0, i) + ' ' + n.slice(i + len)); };

  // Occasion : "pour Noël", "pour son anniversaire", "idée de Noël"
  let m = n.match(/\b(?:pour|en|comme)\s+(?:son |sa |le |l')?(noel|anniversaire|anniv)\b/) || n.match(/\b(?:idee|cadeau)\s+(?:de |d')(noel|anniversaire|anniv)\b/);
  if (m) { res.occasion = m[1] === 'noel' ? 'noel' : 'anniv'; cut(m.index, m[0].length); }

  // Magasin
  m = n.match(new RegExp(`\\b(?:chez|sur|a la|au|aux|a|dans)\\s+(?:le |la |l')?(${STORE_ALT})\\b`));
  if (m) { res.store = KNOWN_STORES.find(s => norm(s) === m[1]) || ''; cut(m.index, m[0].length); }
  else {
    const g = t.match(/\b(?:chez|sur)\s+([A-ZÀ-Ý][\p{L}&'’.-]*(?:\s+[A-ZÀ-Ý][\p{L}&'’.-]*)?)/u);
    if (g) { res.store = g[1]; cut(g.index, g[0].length); }
  }

  // Prix
  m = n.match(/\bentre\s+\d+(?:[.,]\d+)?\s+et\s+(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?|eur\b)/);
  if (!m) m = n.match(/(?:\b(?:a|pour|environ|autour de|dans les|a peu pres|jusqu'a|maximum|max|pas plus de|moins de|de l'ordre de)\s+)?(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?|eur\b)/);
  if (m) { res.price = parseFloat(m[1].replace(',', '.')); cut(m.index, m[0].length); }

  // Personne
  const cands = [];
  for (const p of people) {
    const keys = [p.name, ...String(p.alias || '').split(/[,;]/)];
    if (p.isMe) keys.push('moi', 'moi-meme', 'moi meme');
    for (const k of keys) { const nk = norm(k).trim(); if (nk.length >= 2) cands.push({ id: p.id, k: nk }); }
  }
  cands.sort((a, b) => b.k.length - a.k.length);
  let best = null;
  for (const c of cands) {
    const k = reEsc(c.k);
    const rePour = new RegExp(`\\bpour\\s+${ART}${k}(?![a-z0-9])`);
    const reStart = new RegExp(`^${k}\\s*[:,;]`);
    const reAny = new RegExp(`(?:^|[^a-z0-9])(${k})(?![a-z0-9])`);
    let hit = null, score = 0;
    let mm = n.match(rePour);
    if (mm) { hit = { i: mm.index, len: mm[0].length }; score = 3; }
    else if ((mm = n.match(reStart))) { hit = { i: mm.index, len: mm[0].length }; score = 2; }
    else if ((mm = n.match(reAny))) { hit = null; score = 1; res._any = true; }
    if (score && (!best || score > best.score || (score === best.score && (hit ? hit.i : 1e9) < (best.hit ? best.hit.i : 1e9)))) best = { id: c.id, hit, score };
  }
  if (best) { res.personId = best.id; if (best.hit) cut(best.hit.i, best.hit.len); }
  delete res._any;

  // Nettoyage du titre
  t = t.replace(/\s+/g, ' ').trim()
    .replace(/^(?:une?\s+)?id[ée]e(?:\s+cadeau)?(?:\s+de)?\s*[:,\-–]?\s*/i, '')
    .replace(/^cadeau\s*[:,]?\s*/i, '')
    .replace(/^[\s:,;.\-–—]+|[\s:,;.\-–—]+$/g, '')
    .replace(/(?:\s+(?:à|a|de|d'|pour|chez|sur|vers|environ|autour|et))+$/i, '')
    .replace(/\s+([,.;:])/g, '$1').trim();
  res.title = cap1(t);
  return res;
}

/* ---------- Images ---------- */
async function compressImage(file, max = 1400, quality = 0.82) {
  let src, w, h, close = () => { };
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    src = bmp; w = bmp.width; h = bmp.height; close = () => bmp.close && bmp.close();
  } catch (e) {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = url; });
    src = img; w = img.naturalWidth; h = img.naturalHeight; close = () => URL.revokeObjectURL(url);
  }
  const r = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  close();
  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', quality));
  if (!blob) throw new Error('compression');
  return blob;
}
const blobToDataUrl = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => rej(f.error); f.readAsDataURL(b); });
function dataUrlToBlob(u) {
  const [h, b] = u.split(',');
  const type = (h.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
  const bin = atob(b); const a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type });
}

/* ---------- Calendrier .ics ---------- */
const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function icsFold(line) {
  const out = []; let l = line;
  while (l.length > 74) { out.push(l.slice(0, 74)); l = ' ' + l.slice(74); }
  out.push(l); return out;
}
const icsDate = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
function buildICS(items) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MemoCadeau//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:MemoCadeau'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  for (const it of items) {
    L.push('BEGIN:VEVENT', `UID:${it.uid}@idees-cadeaux`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(it.date)}`, `DTEND;VALUE=DATE:${icsDate(addDays(it.date, 1))}`,
      `SUMMARY:${icsEsc(it.title)}`);
    if (it.desc) L.push(`DESCRIPTION:${icsEsc(it.desc)}`);
    if (it.yearly) L.push('RRULE:FREQ=YEARLY');
    if (it.alarmDays) L.push('BEGIN:VALARM', `TRIGGER:-P${it.alarmDays}D`, 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(it.title)}`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.flatMap(icsFold).join('\r\n') + '\r\n';
}
