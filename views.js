'use strict';
/* État, calculs (occasions, calendrier) et écrans de l'appli. */

const ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M12 8c-1.4-3.2-5.2-4.4-5.2-2 0 1.6 3 2 5.2 2zM12 8c1.4-3.2 5.2-4.4 5.2-2 0 1.6-3 2-5.2 2z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.6.2 4.3 1.8 4.7 4.5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  mic: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  camera: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5.5-5 4 3.5 3-2.5L21 17"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9"/><path d="M5.5 12v8h13v-8"/>',
  share: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
  download: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M5 20h14"/>',
  upload: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 20h14"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.3 6.6C3.7 8.3 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  cart: '<path d="M3 4h2.5l2 11h10l2-8H7"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  cake: '<path d="M4 20h16M5 20v-6h14v6"/><path d="M5 14c2 0 2-1.5 3.5-1.5S10 14 12 14s2-1.5 3.5-1.5S17 14 19 14"/><path d="M12 9.5V7"/><path d="M12 3.5c1 .8 1 2 0 2.8-1-.8-1-2 0-2.8z"/>',
  tree: '<path d="M12 3l-5 7h3l-4 6h12l-4-6h3z"/><path d="M12 16v5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  pencil: '<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8 19z"/><path d="M14 7l3 3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;

/* ---------- État ---------- */
const S = {
  people: [], ideas: [], events: [],
  settings: { id: 'settings', kind: 'settings', leadDays: 7, fetes: true, discret: false, lastBackup: 0 },
  ui: { tab: 'home', q: '', occ: 'all', stat: 'todo', pid: 'all', group: 'person', personId: null, calY: null, calM: null, calSel: null, lastPerson: null },
  ready: false, mode: '', sheets: [], dirty: false, cap: null,
};
const personById = id => S.people.find(p => p.id === id);
const ideaById = id => S.ideas.find(i => i.id === id);
const sum = a => a.reduce((x, y) => x + (Number(y) || 0), 0);
const spend = i => Number(i.paid ?? i.price ?? 0) || 0;
const byTodo = (a, b) => (b.star ? 1 : 0) - (a.star ? 1 : 0) || (b.status === 'tobuy') - (a.status === 'tobuy') || (a.due || '9').localeCompare(b.due || '9') || a.title.localeCompare(b.title, 'fr');
const byStarStatus = (a, b) => (b.star ? 1 : 0) - (a.star ? 1 : 0) || STATUS_IDX[a.status] - STATUS_IDX[b.status] || a.title.localeCompare(b.title, 'fr');

function defaultOccasion(p) {
  const t = today(), m = t.getMonth();
  if (m >= 9 && !(m === 11 && t.getDate() > 25)) return 'noel';
  return p && p.bday ? 'anniv' : 'autre';
}
function newIdea(o = {}) {
  return { id: uid('i'), kind: 'idea', title: '', personId: null, occasion: 'noel', status: 'idea', price: null, paid: null, store: '', link: '', note: '',
    star: false, due: '', buyBy: '', photos: [], createdAt: Date.now(), ...o };
}

/* ---------- Occasions ("plans") ---------- */
function buildPlans() {
  const t = today(), plans = [];
  const mk = (key, kind, title, date, extra = {}) => plans.push({ key, kind, title, date, days: diffDays(date, t), ...extra });
  const ny = (t.getMonth() === 11 && t.getDate() > 25) ? t.getFullYear() + 1 : t.getFullYear();
  mk('noel', 'noel', 'Noël', new Date(ny, 11, 25));
  for (const p of S.people) {
    const d = nextBirthday(p.bday, t);
    if (!d) continue;
    const age = p.bday.y ? d.getFullYear() - p.bday.y : null;
    mk('anniv:' + p.id, 'anniv', p.isMe ? 'Mon anniversaire' : 'Anniversaire de ' + p.name, d, { personId: p.id, sub: age ? age + ' ans' : '' });
  }
  if (S.settings.fetes) {
    const seen = new Set();
    for (const y of [t.getFullYear(), t.getFullYear() + 1]) for (const f of fetes(y)) {
      if (f.date >= t && !seen.has(f.key)) { seen.add(f.key); mk('fete:' + f.key, 'fete', f.title, f.date); }
    }
  }
  for (const e of S.events) {
    let d = parseYmd(e.date); if (!d) continue;
    if (e.yearly) d = nextBirthday({ d: d.getDate(), m: d.getMonth() + 1 }, t);
    if (!d || d < t) continue;
    mk('event:' + e.id, 'event', e.title, d, { personId: e.personId || null, eventId: e.id });
  }
  return plans.sort((a, b) => a.date - b.date || a.title.localeCompare(b.title, 'fr'));
}
function givenCounts(i, date) {
  if (i.status !== 'given') return true;
  const g = parseYmd(i.givenAt); if (!g) return false;
  const d = diffDays(date, g);
  return d >= -10 && d <= 100;
}
function planIdeas(plan) {
  return S.ideas.filter(i => {
    if (!givenCounts(i, plan.date)) return false;
    if (plan.kind === 'noel') { const p = personById(i.personId); return i.occasion === 'noel' && !(p && p.isMe); }
    if (plan.kind === 'anniv') return i.occasion === 'anniv' && i.personId === plan.personId;
    return i.occasion === 'autre' && i.due === ymd(plan.date);
  });
}
function planStats(plan) {
  const ideas = planIdeas(plan);
  const done = ideas.filter(i => isBought(i.status)), todo = ideas.filter(i => !isBought(i.status));
  let budget = null;
  if (plan.kind === 'noel') { const bs = S.people.filter(p => p.budget > 0); budget = bs.length ? sum(bs.map(p => p.budget)) : null; }
  else if (plan.personId) { const p = personById(plan.personId); budget = p && p.budget > 0 ? p.budget : null; }
  return { ideas, done, todo, spent: sum(done.map(spend)), planned: sum(ideas.map(i => i.price)), budget };
}
const planIcon = k => ({ noel: 'tree', anniv: 'cake', fete: 'gift', event: 'star' }[k] || 'gift');

/* ---------- Calendrier ---------- */
function calendarItems(a, b) {
  const out = [];
  const inR = d => d >= a && d <= b;
  for (let y = a.getFullYear(); y <= b.getFullYear(); y++) {
    const nd = new Date(y, 11, 25);
    if (inR(nd)) out.push({ date: nd, kind: 'noel', title: 'Noël' });
    if (S.settings.fetes) for (const f of fetes(y)) if (inR(f.date)) out.push({ date: f.date, kind: 'fete', title: f.title, key: f.key });
    for (const p of S.people) {
      if (!p.bday) continue;
      const d = safeDate(y, p.bday.m, p.bday.d);
      if (inR(d)) out.push({ date: d, kind: 'anniv', title: p.isMe ? 'Mon anniversaire' : 'Anniversaire de ' + p.name, personId: p.id, sub: p.bday.y ? (y - p.bday.y) + ' ans' : '' });
    }
    for (const e of S.events) {
      const d0 = parseYmd(e.date); if (!d0) continue;
      const d = e.yearly ? safeDate(y, d0.getMonth() + 1, d0.getDate()) : (d0.getFullYear() === y ? d0 : null);
      if (d && inR(d)) out.push({ date: d, kind: 'event', title: e.title, eventId: e.id, personId: e.personId || null });
    }
  }
  for (const i of S.ideas) {
    if (i.status === 'given') continue;
    const due = parseYmd(i.due), by = parseYmd(i.buyBy);
    if (due && inR(due)) out.push({ date: due, kind: 'due', title: i.title, ideaId: i.id, personId: i.personId, sub: 'À offrir' });
    if (by && inR(by)) out.push({ date: by, kind: 'buyby', title: i.title, ideaId: i.id, personId: i.personId, sub: 'À acheter avant ce jour' });
  }
  const order = { noel: 0, anniv: 1, fete: 2, event: 3, due: 4, buyby: 5 };
  return out.sort((x, y) => x.date - y.date || order[x.kind] - order[y.kind]);
}
function planOf(it) {
  const t = today();
  if (it.kind === 'noel') return { kind: 'noel', date: it.date, days: diffDays(it.date, t) };
  if (it.kind === 'anniv') return { kind: 'anniv', date: it.date, days: diffDays(it.date, t), personId: it.personId };
  if (it.kind === 'fete' || it.kind === 'event') return { kind: it.kind, date: it.date, days: diffDays(it.date, t), personId: it.personId };
  return null;
}

/* ---------- Éléments d'interface ---------- */
const okColor = c => (/^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : COLORS[0]);
const avatar = (p, cls = '') => `<span class="av ${cls}" style="--c:${okColor(p.color)}" aria-hidden="true">${esc(p.emoji || '🙂')}</span>`;
const pill = s => `<span class="pill st-${s}">${esc(STATUS_LABEL[s])}</span>`;
function bar(done, total, cls = '') {
  const pct = total ? Math.round(done / total * 100) : 0;
  return `<span class="bar ${cls}" role="img" aria-label="${done} sur ${total}"><i style="width:${pct}%"></i></span>`;
}
function ring(pct) {
  const c = 2 * Math.PI * 34;
  return `<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="${pct} % des cadeaux achetés"><circle class="ring-bg" cx="40" cy="40" r="34"/><circle class="ring-fg" cx="40" cy="40" r="34" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/><text x="40" y="46" text-anchor="middle">${pct}%</text></svg>`;
}
function daysBig(n) {
  if (n === 0) return `<span class="num sm">Aujourd\u2019hui</span>`;
  if (n === 1) return `<span class="num sm">Demain</span>`;
  return `<span class="num">${n}</span><span class="unit">jours</span>`;
}

function ideaRow(i, o = {}) {
  const p = personById(i.personId), done = isBought(i.status);
  const thumb = i.photos && i.photos[0]
    ? `<img class="thumb blurable" data-pid="${esc(i.photos[0])}" alt="" loading="lazy">`
    : `<span class="thumb ph">${ic('gift')}</span>`;
  const meta = [];
  if (o.person !== false && p) meta.push(esc(p.isMe ? 'Moi' : p.name));
  if (o.store !== false && i.store) meta.push(esc(i.store));
  if (i.due && i.status !== 'given') { const d = parseYmd(i.due); if (d) meta.push('pour le ' + fmtShort(d)); }
  if (i.photos && i.photos.length > 1) meta.push(i.photos.length + ' photos');
  return `<div class="row idea ${done ? 'done' : ''}" role="button" tabindex="0" data-a="edit-idea" data-id="${esc(i.id)}">
    <button class="chk st-${i.status}" data-a="toggle-bought" data-id="${esc(i.id)}" aria-label="${done ? 'Remettre à acheter' : 'Marquer comme acheté'}" aria-pressed="${done}">${done ? ic('check') : ''}</button>
    ${thumb}
    <div class="row-body"><div class="row-title blurable">${esc(i.title)}${i.star ? ic('star', 'star on') : ''}</div>${meta.length ? `<div class="row-meta">${meta.join(' · ')}</div>` : ''}</div>
    <div class="row-end">${i.price != null && i.price !== '' ? `<span class="price">${money(i.price)}</span>` : ''}<button class="pill st-${i.status}" data-a="status-menu" data-id="${esc(i.id)}" aria-label="Statut : ${esc(STATUS_LABEL[i.status])}. Changer">${esc(STATUS_LABEL[i.status])}</button></div>
  </div>`;
}

/* ---------- Écrans ---------- */
function viewOnboarding() {
  return `<section class="onb">
    <h2>Tes idées cadeaux, au même endroit</h2>
    <p class="lead">Dicte une idée dans un magasin, prends-la en photo, coche ce qui est acheté. Tout est classé par personne.</p>
    <form id="onbForm" class="card stack" autocomplete="off">
      <label class="f"><span>Qui veux-tu gâter ?</span>
        <textarea name="names" rows="2" placeholder="Maman, Papa, Léa, Tom" required></textarea>
        <small>Sépare les prénoms par des virgules. Tu pourras les modifier ensuite.</small></label>
      <label class="check"><input type="checkbox" name="me" checked> <span>Ajouter « Moi » pour noter mes propres envies</span></label>
      <button class="btn primary lg" type="submit">Commencer</button>
    </form>
    <button class="btn ghost" data-a="demo">Voir d\u2019abord avec des exemples</button>
  </section>`;
}

function viewHome() {
  const plans = buildPlans();
  const hero = plans.find(p => p.kind === 'noel' && p.days <= 100) || plans[0];
  const st = planStats(hero);
  const pct = st.ideas.length ? Math.round(st.done.length / st.ideas.length * 100) : 0;
  const h = new Date().getHours();
  const greet = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  const urgent = hero.days <= S.settings.leadDays && st.todo.length > 0;
  const demo = S.people.some(p => p.demo) || S.ideas.some(i => i.demo);
  const me = S.people.find(p => p.isMe);
  const myIdeas = me ? S.ideas.filter(i => i.personId === me.id && i.status !== 'given') : [];
  const todo = st.todo.slice().sort(byTodo).slice(0, 6);
  const others = plans.filter(p => p !== hero && p.days <= 365).slice(0, 5);
  const needBackup = Store.mode !== 'cloud' && S.ideas.length >= 3 && (!S.settings.lastBackup || Date.now() - S.settings.lastBackup > 30 * 864e5);

  let html = `<div class="hello"><h2>${greet}</h2><p>${esc(cap1(fmtLong(today())))}</p></div>`;
  if (demo) html += `<div class="note-card"><span>Tu regardes des données d\u2019exemple.</span><button class="btn small" data-a="clear-demo">Les supprimer</button></div>`;
  html += `<section class="hero ${hero.kind}">
      <div class="hero-top">
        <div class="hero-count">${daysBig(hero.days)}</div>
        ${ring(pct)}
      </div>
      <div class="hero-title">${esc(hero.title)}${hero.sub ? ` <span class="sub">· ${esc(hero.sub)}</span>` : ''}</div>
      <div class="hero-date">${esc(cap1(fmtLong(hero.date)))}</div>
      <div class="hero-stats">${st.ideas.length
        ? `<b>${st.done.length}</b> acheté${st.done.length > 1 ? 's' : ''} sur <b>${st.ideas.length}</b>${st.todo.length ? `, il en reste <b>${st.todo.length}</b>` : ', tout est prêt'}`
        : 'Aucune idée pour cette date pour l\u2019instant'}</div>
      ${st.budget ? `<div class="hero-budget">${bar(Math.min(st.spent, st.budget), st.budget, 'on-dark' + (st.spent > st.budget ? ' over' : ''))}<span>${money(st.spent)} sur ${money(st.budget)}</span></div>` : ''}
      <div class="hero-actions"><button class="btn light" data-a="goto-plan" data-key="${esc(hero.key)}">Voir la liste</button>
      ${urgent ? `<span class="urgent">À acheter vite</span>` : ''}</div>
    </section>`;

  html += `<section><div class="sec-head"><h3>Reste à acheter</h3>${st.todo.length > 6 ? `<button class="link" data-a="goto-plan" data-key="${esc(hero.key)}">Tout voir (${st.todo.length})</button>` : ''}</div>`;
  html += todo.length
    ? `<div class="list">${todo.map(i => ideaRow(i)).join('')}</div>`
    : `<div class="empty small">${st.ideas.length ? 'Tout est acheté. Il ne reste qu\u2019à emballer et offrir.' : 'Rien à acheter pour cette date. Appuie sur le micro pour ajouter une idée.'}</div>`;
  html += `</section>`;

  if (others.length) {
    html += `<section><div class="sec-head"><h3>Prochaines dates</h3><button class="link" data-a="tab" data-tab="cal">Calendrier</button></div><div class="list">`;
    for (const p of others) {
      const s = planStats(p);
      const late = s.todo.length && p.days <= S.settings.leadDays;
      html += `<div class="row plan" role="button" tabindex="0" data-a="goto-plan" data-key="${esc(p.key)}">
        <span class="kind k-${p.kind}">${ic(planIcon(p.kind))}</span>
        <div class="row-body"><div class="row-title">${esc(p.title)}</div><div class="row-meta">${esc(fmtShort(p.date))} · ${esc(rel(p.days))}${p.sub ? ' · ' + esc(p.sub) : ''}</div></div>
        <div class="row-end">${s.ideas.length ? `<span class="frac ${late ? 'warn' : ''}">${s.done.length}/${s.ideas.length}</span>${bar(s.done.length, s.ideas.length)}` : `<span class="muted-s">Aucune idée</span>`}</div>
      </div>`;
    }
    html += `</div></section>`;
  }

  if (me) {
    html += `<section class="card wish"><div class="wish-top"><div><h3>Mes envies</h3><p class="muted-s">${myIdeas.length ? myIdeas.length + ' idée' + (myIdeas.length > 1 ? 's' : '') + ' notée' + (myIdeas.length > 1 ? 's' : '') : 'Note ce qui te ferait plaisir, pour souffler des idées à ta famille.'}</p></div>${avatar(me)}</div>
      <div class="btn-row"><button class="btn small" data-a="open-person" data-id="${esc(me.id)}">Ouvrir ma liste</button>
      ${myIdeas.length ? `<button class="btn small" data-a="share-person" data-id="${esc(me.id)}">${ic('share')}Partager</button>` : ''}</div></section>`;
  }
  if (needBackup) html += `<div class="note-card"><span>Tes données sont sur cet appareil. Pense à les sauvegarder.</span><button class="btn small" data-a="export">Sauvegarder</button></div>`;
  return html;
}

function filteredIdeas() {
  const { q, occ, stat, pid } = S.ui, nq = norm(q.trim());
  return S.ideas.filter(i => {
    if (occ !== 'all' && i.occasion !== occ) return false;
    if (pid !== 'all' && i.personId !== pid) return false;
    const s = i.status;
    if (stat === 'todo' && !(s === 'idea' || s === 'tobuy')) return false;
    if (stat === 'bought' && !(s === 'bought' || s === 'wrapped')) return false;
    if (stat === 'given' && s !== 'given') return false;
    if (nq) {
      const p = personById(i.personId);
      if (!norm([i.title, i.store, i.note, p && p.name].join(' ')).includes(nq)) return false;
    }
    return true;
  });
}
function ideasListHtml() {
  const list = filteredIdeas();
  if (!list.length) {
    const any = S.ideas.length;
    return `<div class="empty">${any ? 'Aucune idée avec ces filtres.' : 'Pas encore d\u2019idée.'}<br><button class="btn primary" data-a="new-idea">Ajouter une idée</button></div>`;
  }
  const g = S.ui.group;
  const groups = new Map();
  const put = (key, meta, i) => { if (!groups.has(key)) groups.set(key, { meta, items: [] }); groups.get(key).items.push(i); };
  for (const i of list) {
    if (g === 'person') { const p = personById(i.personId); put(i.personId || '-', { type: 'person', p }, i); }
    else if (g === 'store') { const s = (i.store || '').trim(); put(s ? norm(s) : '~', { type: 'store', name: s }, i); }
    else put(i.status, { type: 'status', s: i.status }, i);
  }
  let keys = [...groups.keys()];
  if (g === 'person') keys.sort((a, b) => S.people.findIndex(p => p.id === a) - S.people.findIndex(p => p.id === b));
  else if (g === 'store') keys.sort((a, b) => a === '~' ? 1 : b === '~' ? -1 : groups.get(a).meta.name.localeCompare(groups.get(b).meta.name, 'fr'));
  else keys.sort((a, b) => STATUS_IDX[a] - STATUS_IDX[b]);
  return keys.map(k => {
    const { meta, items } = groups.get(k);
    items.sort(byStarStatus);
    const done = items.filter(i => isBought(i.status)).length;
    const total = sum(items.map(i => i.price));
    let head;
    if (meta.type === 'person') head = `${meta.p ? avatar(meta.p, 'xs') : ''}<span>${esc(meta.p ? (meta.p.isMe ? 'Moi' : meta.p.name) : 'Sans destinataire')}</span>`;
    else if (meta.type === 'store') head = `<span class="gi">${ic('store')}</span><span>${esc(meta.name || 'Sans magasin')}</span>`;
    else head = `<span>${esc(STATUS_LABEL[meta.s])}</span>`;
    return `<section class="grp"><header class="grp-head"><h3>${head}</h3><span class="muted-s">${done}/${items.length}${total ? ' · ' + money(total) : ''}</span></header>
      <div class="list">${items.map(i => ideaRow(i, { person: g !== 'person', store: g !== 'store' })).join('')}</div></section>`;
  }).join('');
}
function viewIdeas() {
  const { occ, stat, pid, group, q } = S.ui;
  const count = f => S.ideas.filter(i => (occ === 'all' || i.occasion === occ) && (pid === 'all' || i.personId === pid) && f(i.status)).length;
  const chips = [['todo', 'À faire', s => s === 'idea' || s === 'tobuy'], ['bought', 'Achetés', s => s === 'bought' || s === 'wrapped'], ['given', 'Offerts', s => s === 'given'], ['all', 'Tout', () => true]];
  return `<div class="toolbar">
    <label class="search">${ic('search')}<input id="q" type="search" inputmode="search" placeholder="Rechercher une idée, un magasin…" value="${esc(q)}" aria-label="Rechercher"></label>
    <div class="seg" role="group" aria-label="Occasion">${[['all', 'Toutes'], ['noel', 'Noël'], ['anniv', 'Anniv.'], ['autre', 'Autre']].map(([k, l]) => `<button class="${occ === k ? 'on' : ''}" data-a="set-occ" data-v="${k}" aria-pressed="${occ === k}">${l}</button>`).join('')}</div>
    <div class="chips scroll" role="group" aria-label="Statut">${chips.map(([k, l, f]) => `<button class="chip ${stat === k ? 'on' : ''}" data-a="set-stat" data-v="${k}" aria-pressed="${stat === k}">${l}<em>${count(f)}</em></button>`).join('')}</div>
    <div class="row2">
      <label class="sel"><span>Proche</span><select id="fPerson">${`<option value="all">Tous</option>` + S.people.map(p => `<option value="${esc(p.id)}" ${pid === p.id ? 'selected' : ''}>${esc(p.isMe ? 'Moi' : p.name)}</option>`).join('')}</select></label>
      <label class="sel"><span>Classer par</span><select id="fGroup">${[['person', 'Proche'], ['store', 'Magasin'], ['status', 'Statut']].map(([k, l]) => `<option value="${k}" ${group === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
  </div><div id="ideasList">${ideasListHtml()}</div>`;
}

function personCard(p) {
  const bd = nextBirthday(p.bday);
  const days = bd ? diffDays(bd, today()) : null;
  const open = S.ideas.filter(i => i.personId === p.id && i.status !== 'given');
  const done = open.filter(i => isBought(i.status)).length;
  const age = bd && p.bday.y ? bd.getFullYear() - p.bday.y : null;
  return `<button class="card person-card" data-a="open-person" data-id="${esc(p.id)}">
    ${avatar(p, 'lg')}
    <span class="pc-body"><span class="pc-name">${esc(p.name)}${p.isMe && p.name !== 'Moi' ? ' <em class="tag">Moi</em>' : ''}</span>
      <span class="pc-sub">${bd ? `${p.isMe ? 'Anniversaire' : 'Anniv.'} ${esc(rel(days))}${age ? ' · ' + age + ' ans' : ''}` : 'Anniversaire non renseigné'}</span>
      <span class="pc-prog">${open.length ? `${bar(done, open.length)}<span class="frac">${done}/${open.length}</span>` : '<span class="muted-s">Aucune idée</span>'}</span></span>
    <span class="chev">${ic('chev')}</span></button>`;
}
function viewPeople() {
  return `<div class="sec-head"><h2>Mes proches</h2><button class="btn small primary" data-a="new-person">${ic('plus')}Ajouter</button></div>
    <div class="stack">${S.people.map(personCard).join('')}</div>`;
}

/* Habits : tailles et goûts d'une personne */
const fitEntries = p => FIT_FIELDS.filter(([k]) => p.fit && String(p.fit[k] || '').trim()).map(([k, l]) => [l, String(p.fit[k]).trim()]);
const fitLine = p => fitEntries(p).map(([l, v]) => `${cap1(l.replace(/^Taille /, ''))} ${v}`).join(' · ');
function fitCard(p) {
  const ent = fitEntries(p), likes = String(p.likes || '').trim(), avoid = String(p.avoid || '').trim();
  const head = `<div class="sec-head"><h3>Habits et goûts</h3><button class="btn ghost small" data-a="edit-person" data-id="${esc(p.id)}">${ic('pencil')}Modifier</button></div>`;
  if (!ent.length && !likes && !avoid) return `<section class="card fit">${head}<p class="muted-s">Note ses tailles (haut, bas, pointure…) pour les avoir sous la main en magasin.</p></section>`;
  return `<section class="card fit">${head}
    ${ent.length ? `<div class="fit-grid">${ent.map(([l, v]) => `<div class="fit-cell"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
    ${likes ? `<p class="fit-line"><b>Aime</b> ${esc(likes)}</p>` : ''}${avoid ? `<p class="fit-line"><b>À éviter</b> ${esc(avoid)}</p>` : ''}
    ${ent.length ? `<button class="btn small" data-a="fit-copy" data-id="${esc(p.id)}">${ic('copy')}Copier les tailles</button>` : ''}</section>`;
}

function viewPerson(p) {
  const mine = S.ideas.filter(i => i.personId === p.id);
  const todo = mine.filter(i => i.status === 'idea' || i.status === 'tobuy').sort(byStarStatus);
  const ready = mine.filter(i => i.status === 'bought' || i.status === 'wrapped').sort(byStarStatus);
  const given = mine.filter(i => i.status === 'given').sort((a, b) => String(b.givenAt || '').localeCompare(String(a.givenAt || '')));
  const bd = nextBirthday(p.bday), days = bd ? diffDays(bd, today()) : null;
  const age = bd && p.bday.y ? bd.getFullYear() - p.bday.y : null;
  const yr = String(today().getFullYear());
  const spent = sum(mine.filter(i => i.status === 'bought' || i.status === 'wrapped' || (i.status === 'given' && String(i.givenAt || '').startsWith(yr))).map(spend));
  const byYear = {};
  given.forEach(i => { const y = (i.givenAt || '').slice(0, 4) || 'Date inconnue'; (byYear[y] = byYear[y] || []).push(i); });
  const sec = (title, arr, cls = '') => arr.length ? `<section class="${cls}"><div class="sec-head"><h3>${title}</h3><span class="muted-s">${arr.length}</span></div><div class="list">${arr.map(i => ideaRow(i, { person: false })).join('')}</div></section>` : '';
  return `<div class="back-row"><button class="btn ghost small" data-a="back">${ic('back')}Proches</button><button class="btn small" data-a="edit-person" data-id="${esc(p.id)}">${ic('pencil')}Modifier</button></div>
    <header class="p-head">${avatar(p, 'xl')}<div><h2>${esc(p.name)}${p.isMe && p.name !== 'Moi' ? ' <em class="tag">Moi</em>' : ''}</h2>
      <p class="muted-s">${bd ? `${esc(fmtLong(bd))} · ${esc(rel(days))}${age ? ' · ' + age + ' ans' : ''}` : 'Anniversaire non renseigné'}</p></div></header>
    ${p.budget > 0 ? `<div class="budget"><div class="budget-top"><span>Budget</span><b>${money(spent)} sur ${money(p.budget)}</b></div>${bar(Math.min(spent, p.budget), p.budget, spent > p.budget ? 'over' : '')}</div>` : ''}
    <div class="actions">
      <button class="btn primary" data-a="new-idea" data-pid="${esc(p.id)}">${ic('plus')}Idée</button>
      <button class="btn" data-a="dictate" data-pid="${esc(p.id)}">${ic('mic')}Dicter</button>
      <button class="btn" data-a="inspire" data-id="${esc(p.id)}">${ic('bulb')}Inspiration</button>
      <button class="btn" data-a="share-person" data-id="${esc(p.id)}">${ic('share')}Partager</button>
    </div>
    ${fitCard(p)}
    ${(p.interests && p.interests.length) || p.note ? `<section class="card info">${p.interests && p.interests.length ? `<div class="chips">${p.interests.map(k => `<span class="chip static">${esc(INTEREST_LABEL[k] || k)}</span>`).join('')}</div>` : ''}${p.note ? `<p class="note-text">${esc(p.note)}</p>` : ''}</section>` : ''}
    ${mine.length ? '' : `<div class="empty">Pas encore d\u2019idée pour ${p.isMe ? 'toi' : esc(p.name)}.<br>Dicte la première ou pioche dans l\u2019inspiration.</div>`}
    ${sec('À faire', todo)}${sec('Acheté ou emballé', ready)}
    ${Object.keys(byYear).sort().reverse().map(y => sec('Offert en ' + esc(y), byYear[y], 'history')).join('')}`;
}

function viewCal() {
  const t = today();
  if (S.ui.calY == null) { S.ui.calY = t.getFullYear(); S.ui.calM = t.getMonth(); }
  const { calY: y, calM: m } = S.ui;
  const first = new Date(y, m, 1), last = new Date(y, m + 1, 0);
  const items = calendarItems(first, last);
  const byDay = {};
  items.forEach(it => { (byDay[ymd(it.date)] = byDay[ymd(it.date)] || []).push(it); });
  const off = (first.getDay() + 6) % 7;
  let cells = '';
  for (let k = 0; k < off; k++) cells += '<span class="day empty"></span>';
  for (let d = 1; d <= last.getDate(); d++) {
    const dt = new Date(y, m, d), key = ymd(dt), its = byDay[key] || [];
    const kinds = [...new Set(its.map(i => i.kind))].slice(0, 3);
    cells += `<button class="day ${key === ymd(t) ? 'today' : ''} ${S.ui.calSel === key ? 'sel' : ''}" data-a="cal-day" data-d="${key}" aria-label="${esc(fmtLong(dt))}${its.length ? ', ' + its.length + ' date' + (its.length > 1 ? 's' : '') : ''}"><span>${d}</span><i class="dots">${kinds.map(k => `<b class="k-${k}"></b>`).join('')}</i></button>`;
  }
  let list, title;
  if (S.ui.calSel) {
    const d = parseYmd(S.ui.calSel);
    title = fmtLong(d); list = calendarItems(d, d);
  } else { title = 'À venir'; list = calendarItems(t, addDays(t, 120)); }
  const rows = list.map(agendaRow).join('') || `<div class="empty small">Rien de prévu${S.ui.calSel ? ' ce jour-là' : ' dans les 4 prochains mois'}.</div>`;
  return `<div class="sec-head"><h2>Calendrier</h2><button class="btn small primary" data-a="new-event">${ic('plus')}Date</button></div>
    <div class="cal-nav"><button class="icon-btn" data-a="cal-prev" aria-label="Mois précédent">${ic('back')}</button><b>${esc(fmtMonth(first))}</b><button class="icon-btn" data-a="cal-next" aria-label="Mois suivant">${ic('chev')}</button></div>
    <div class="cal" role="grid"><div class="cal-h">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal-g">${cells}</div></div>
    <div class="legend"><span><b class="k-anniv"></b>Anniversaire</span><span><b class="k-noel"></b>Noël</span><span><b class="k-fete"></b>Fête</span><span><b class="k-event"></b>Date perso</span><span><b class="k-due"></b>Idée</span></div>
    <section><div class="sec-head"><h3>${esc(title)}</h3>${S.ui.calSel ? `<button class="link" data-a="cal-clear">Voir tout</button>` : ''}</div><div class="list">${rows}</div></section>`;
}
function agendaRow(it) {
  const t = today(), days = diffDays(it.date, t);
  let meta = [`${esc(fmtDay(it.date))}`, esc(rel(days))];
  if (it.sub) meta.push(esc(it.sub));
  let end = '';
  const pl = planOf(it);
  if (pl) {
    const s = planStats(pl);
    if (s.ideas.length) {
      end = `<span class="frac ${s.todo.length && days <= S.settings.leadDays ? 'warn' : ''}">${s.done.length}/${s.ideas.length}</span>${bar(s.done.length, s.ideas.length)}`;
      if (s.todo.length && days >= 0) {
        const by = addDays(it.date, -S.settings.leadDays);
        meta.push(by >= t ? 'commander avant le ' + esc(fmtShort(by)) : '<span class="warn-t">à acheter vite</span>');
      }
    } else end = '<span class="muted-s">Aucune idée</span>';
  }
  const a = it.kind === 'due' || it.kind === 'buyby' ? `data-a="edit-idea" data-id="${esc(it.ideaId)}"`
    : it.kind === 'anniv' ? `data-a="open-person" data-id="${esc(it.personId)}"`
      : it.kind === 'event' ? `data-a="edit-event" data-id="${esc(it.eventId)}"`
        : `data-a="goto-occ" data-v="${it.kind === 'noel' ? 'noel' : 'autre'}"`;
  const p = (it.kind === 'due' || it.kind === 'buyby') ? personById(it.personId) : null;
  return `<div class="row ag" role="button" tabindex="0" ${a}>
    <span class="kind k-${it.kind}">${ic(it.kind === 'due' || it.kind === 'buyby' ? (it.kind === 'due' ? 'gift' : 'cart') : planIcon(it.kind))}</span>
    <div class="row-body"><div class="row-title ${it.kind === 'due' || it.kind === 'buyby' ? 'blurable' : ''}">${esc(it.title)}</div><div class="row-meta">${meta.join(' · ')}${p ? ' · ' + esc(p.name) : ''}</div></div>
    <div class="row-end">${end}</div></div>`;
}
