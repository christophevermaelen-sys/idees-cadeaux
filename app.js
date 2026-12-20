'use strict';
/* Interactions : fenêtres, formulaires, dictée, photos, sauvegardes, démarrage. */

const A = {};               // actions déclenchées par data-a="…"
const numOrNull = v => { const s = String(v ?? '').trim().replace(',', '.'); if (s === '') return null; const n = parseFloat(s); return isNaN(n) ? null : n; };
const normLink = v => { const s = String(v || '').trim(); if (!s) return ''; return /^https?:\/\//i.test(s) ? s : 'https://' + s; };
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';

/* ---------- Rendu général ---------- */
function renderChrome() {
  $('#top').innerHTML = `<div class="brand">${ic('gift', 'brand-ic')}<span>Idées cadeaux</span></div>
    <div class="top-actions"><button class="icon-btn" id="btnDiscret" data-a="toggle-discret" aria-label="Mode discret"></button>
    <button class="icon-btn" data-a="settings" aria-label="Réglages">${ic('sliders')}</button></div>`;
  $('#tabs').innerHTML = [['home', 'Accueil', 'home'], ['ideas', 'Idées', 'gift'], null, ['people', 'Proches', 'users'], ['cal', 'Dates', 'cal']]
    .map(x => x ? `<button class="tab" data-a="tab" data-tab="${x[0]}"><span>${ic(x[2])}</span><em>${x[1]}</em></button>`
      : `<button class="fab" data-a="fab" aria-label="Dicter une idée">${ic('mic')}</button>`).join('');
}
function updateChrome() {
  const onb = !S.people.length;
  $('#tabs').hidden = onb;
  $$('#tabs .tab').forEach(b => { const on = b.dataset.tab === S.ui.tab; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const d = !!S.settings.discret;
  const btn = $('#btnDiscret');
  if (btn) { btn.innerHTML = ic(d ? 'eyeoff' : 'eye'); btn.setAttribute('aria-pressed', d); btn.setAttribute('aria-label', d ? 'Mode discret activé : afficher les idées' : 'Mode discret : masquer les idées'); }
  document.body.classList.toggle('discret', d);
}
function render(o = {}) {
  if (!S.ready) return;
  const v = $('#view');
  const top = o.keep ? v.scrollTop : 0;
  let html;
  if (!S.people.length) html = viewOnboarding();
  else if (S.ui.personId && personById(S.ui.personId)) html = viewPerson(personById(S.ui.personId));
  else { S.ui.personId = null; html = ({ home: viewHome, ideas: viewIdeas, people: viewPeople, cal: viewCal }[S.ui.tab] || viewHome)(); }
  v.innerHTML = html;
  v.scrollTop = top;
  hydrate(v);
  updateChrome();
}
function hydrate(root) {
  $$('img[data-pid]', root).forEach(async img => {
    if (img.dataset.done) return;
    img.dataset.done = '1';
    try { const u = await Store.photoUrl(img.dataset.pid); if (u) img.src = u; else img.classList.add('missing'); } catch (e) { img.classList.add('missing'); }
  });
}

/* ---------- Persistance ---------- */
async function persist(doc) {
  try { await Store.put(doc); } catch (e) { console.error(e); toast('Enregistrement impossible. Réessaie dans un instant.'); }
}
function upsert(list, o) { const k = list.findIndex(x => x.id === o.id); if (k >= 0) list[k] = o; else list.push(o); }
const savePerson = p => { p.kind = 'person'; upsert(S.people, p); sortPeople(); return persist(p); };
const saveIdea = i => { i.kind = 'idea'; i.updatedAt = Date.now(); upsert(S.ideas, i); return persist(i); };
const saveEvent = e => { e.kind = 'event'; upsert(S.events, e); return persist(e); };
const saveSettings = () => { S.settings.id = 'settings'; S.settings.kind = 'settings'; return persist(S.settings); };
async function removeDoc(list, id) {
  const k = list.findIndex(x => x.id === id); if (k >= 0) list.splice(k, 1);
  try { await Store.del(id); } catch (e) { console.error(e); toast('Suppression impossible. Réessaie.'); }
}
function sortPeople() {
  S.people.sort((a, b) => (b.isMe ? 1 : 0) - (a.isMe ? 1 : 0) || (a.createdAt || 0) - (b.createdAt || 0) || a.name.localeCompare(b.name, 'fr'));
}
function applyDocs(docs) {
  const people = [], ideas = [], events = []; let settings = null;
  for (const d of docs) {
    if (!d || !d.id) continue;
    if (d.kind === 'person') people.push(d);
    else if (d.kind === 'idea') { d.photos = Array.isArray(d.photos) ? d.photos : []; d.status = STATUS_IDX[d.status] != null ? d.status : 'idea'; d.title = d.title || ''; ideas.push(d); }
    else if (d.kind === 'event') events.push(d);
    else if (d.kind === 'settings') settings = d;
  }
  S.people = people; S.ideas = ideas; S.events = events; sortPeople();
  S.settings = { ...S.settings, ...(settings || {}) };
}
function setStatusOn(d, s) {
  d.status = s;
  if (s === 'given') { if (!d.givenAt) d.givenAt = ymd(today()); } else d.givenAt = '';
  if (isBought(s) && !d.boughtAt) d.boughtAt = ymd(today());
}
function setStatus(i, s) { const c = clone(i); setStatusOn(c, s); saveIdea(c); render({ keep: true }); }

/* ---------- Fenêtres, messages ---------- */
function openSheet({ title, body, foot = '', cls = '', onClose }) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="backdrop" data-a="backdrop"></div>
    <div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-a="close" aria-label="Fermer">${ic('x')}</button></div>
      <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
  $('#sheets').appendChild(wrap);
  S.sheets.push({ el: wrap, onClose });
  document.body.classList.add('modal');
  hydrate(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  return wrap;
}
function closeSheet() {
  const s = S.sheets.pop(); if (!s) return;
  s.el.remove();
  try { s.onClose && s.onClose(); } catch (e) { console.error(e); }
  if (!S.sheets.length) { document.body.classList.remove('modal'); if (S.dirty) { S.dirty = false; render({ keep: true }); } }
}
function closeAllSheets() { while (S.sheets.length) closeSheet(); }
function confirmSheet({ title, text, ok = 'Confirmer', danger = false, onOk }) {
  const el = openSheet({ title, cls: 'small', body: `<p class="lead">${text}</p>`,
    foot: `<button class="btn" data-a="close">Annuler</button><button class="btn ${danger ? 'danger solid' : 'primary'} grow" data-a="confirm-ok">${esc(ok)}</button>` });
  el._ok = onOk;
}
A['confirm-ok'] = el => { const w = el.closest('.sheet-wrap'); const f = w && w._ok; closeSheet(); f && f(); };

function toast(msg, o = {}) {
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${o.undo ? '<button data-a="toast-undo">Annuler</button>' : ''}`;
  el._undo = o.undo;
  const host = $('#toasts'); host.appendChild(el);
  while (host.children.length > 2) host.firstChild.remove();
  setTimeout(() => el.remove(), o.ms || (o.undo ? 7000 : 3200));
  return el;
}
A['toast-undo'] = el => { const t = el.closest('.toast'); const f = t && t._undo; t && t.remove(); f && f(); };

/* ---------- Navigation ---------- */
A.tab = el => { S.ui.tab = el.dataset.tab; S.ui.personId = null; render(); };
A.back = () => { S.ui.personId = null; render(); };
A['open-person'] = el => { S.ui.personId = el.dataset.id; S.ui.tab = 'people'; if (S.sheets.length) closeAllSheets(); render(); };
A['set-occ'] = el => { S.ui.occ = el.dataset.v; render({ keep: true }); };
A['set-stat'] = el => { S.ui.stat = el.dataset.v; render({ keep: true }); };
A['goto-occ'] = el => { Object.assign(S.ui, { tab: 'ideas', personId: null, occ: el.dataset.v, stat: 'all', pid: 'all', q: '' }); render(); };
A['goto-plan'] = el => {
  const key = el.dataset.key;
  if (key.startsWith('anniv:')) { A['open-person']({ dataset: { id: key.slice(6) } }); return; }
  const occ = key === 'noel' ? 'noel' : 'autre';
  Object.assign(S.ui, { tab: 'ideas', personId: null, occ, stat: 'all', pid: 'all', q: '', group: 'person' });
  render();
};
A['toggle-discret'] = () => { S.settings.discret = !S.settings.discret; saveSettings(); updateChrome(); };
A.close = () => closeSheet();
A.backdrop = (el, e) => { if (e.target === el) closeSheet(); };

/* ---------- Idées ---------- */
A['toggle-bought'] = el => { const i = ideaById(el.dataset.id); if (i) setStatus(i, isBought(i.status) ? 'tobuy' : 'bought'); };
A['status-menu'] = el => {
  const i = ideaById(el.dataset.id); if (!i) return;
  const w = openSheet({ title: 'Où en est ce cadeau ?', cls: 'small', body: `<div class="menu">${STATUSES.map(s => `<button class="menu-item st-${s.k} ${s.k === i.status ? 'on' : ''}" data-a="set-status" data-v="${s.k}">${s.k === i.status ? ic('check') : '<span class="sp"></span>'}${esc(s.label)}</button>`).join('')}</div>` });
  w._id = i.id;
};
A['set-status'] = el => { const w = el.closest('.sheet-wrap'); const i = ideaById(w._id); closeSheet(); if (i) setStatus(i, el.dataset.v); };
A['new-idea'] = el => openIdeaSheet(null, { personId: el.dataset && el.dataset.pid });
A['edit-idea'] = el => { const i = ideaById(el.dataset.id); if (i) openIdeaSheet(i); };

function storeOptions() {
  const set = new Set(KNOWN_STORES);
  S.ideas.forEach(i => i.store && set.add(i.store));
  return [...set].sort((a, b) => a.localeCompare(b, 'fr')).map(s => `<option value="${esc(s)}">`).join('');
}
function photoStrip(list) {
  return `<div class="ph-strip">${list.map(id => `<div class="ph-item"><button type="button" class="ph-open" data-a="ph-view" data-id="${esc(id)}" aria-label="Agrandir la photo"><img data-pid="${esc(id)}" alt="Photo du cadeau"></button><button type="button" class="ph-del" data-a="ph-del" data-id="${esc(id)}" aria-label="Retirer la photo">${ic('x')}</button></div>`).join('')}
    <button type="button" class="ph-add" data-a="ph-cam">${ic('camera')}<span>Photo</span></button>
    <button type="button" class="ph-add" data-a="ph-lib">${ic('image')}<span>Galerie</span></button></div>`;
}
function ideaForm(d) {
  const people = S.people.map(p => `<option value="${esc(p.id)}" ${p.id === d.personId ? 'selected' : ''}>${esc(p.isMe ? 'Moi' : p.name)}</option>`).join('');
  const link = safeUrl(d.link);
  return `<form id="ideaForm" class="form" autocomplete="off">
    <label class="f"><span>Idée</span><input name="title" required maxlength="140" value="${esc(d.title)}" placeholder="Ex. Écharpe en laine bleue"></label>
    <div class="row2">
      <label class="f"><span>Pour</span><select name="personId" required>${people}</select></label>
      <label class="f"><span>Occasion</span><select name="occasion">${OCCASIONS.map(o => `<option value="${o.k}" ${o.k === d.occasion ? 'selected' : ''}>${o.label}</option>`).join('')}</select></label>
    </div>
    <div id="fitHint" class="fit-hint" hidden></div>
    <div class="f"><span>Statut</span><div class="seg wrap" id="stSeg">${STATUSES.map(s => `<button type="button" class="${s.k === d.status ? 'on' : ''}" data-a="idea-status" data-v="${s.k}" aria-pressed="${s.k === d.status}">${s.label}</button>`).join('')}</div></div>
    <div class="row2">
      <label class="f"><span>Prix estimé (€)</span><input name="price" type="number" inputmode="decimal" min="0" step="0.01" value="${d.price ?? ''}"></label>
      <label class="f ${isBought(d.status) ? '' : 'hide'}" id="paidF"><span>Prix payé (€)</span><input name="paid" type="number" inputmode="decimal" min="0" step="0.01" value="${d.paid ?? ''}"></label>
    </div>
    <label class="f"><span>Magasin ou site</span><input name="store" list="storeList" maxlength="60" value="${esc(d.store)}"><datalist id="storeList">${storeOptions()}</datalist></label>
    <div class="f"><label for="ideaLink"><span>Lien</span></label><input id="ideaLink" name="link" type="text" inputmode="url" autocapitalize="off" placeholder="https://…" value="${esc(d.link)}">${link ? `<a class="link-open" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${ic('link')}Ouvrir le lien</a>` : ''}</div>
    <div class="f"><span>Photos</span><div id="phArea">${photoStrip(d.photos)}</div></div>
    <div class="f" id="buyBox"><span>Où l\u2019acheter ?</span><div class="chips wrap" id="buyLinks"></div>
      ${Ai.ok ? `<button type="button" class="btn small" id="aiBtn" data-a="ai-find">${ic('bulb')}Retrouver ce produit avec Claude</button><small>Envoie la photo et le nom de l\u2019idée à Claude pour identifier l\u2019objet et chercher où l\u2019acheter.</small>` : ''}
      <div id="aiOut"></div></div>
    <label class="f"><span>Notes</span><textarea name="note" rows="3" placeholder="Taille, couleur, référence…">${esc(d.note)}</textarea></label>
    <div class="row2">
      <label class="f"><span>À offrir le</span><input name="due" type="date" value="${esc(d.due)}"></label>
      <label class="f"><span>À acheter avant le</span><input name="buyBy" type="date" value="${esc(d.buyBy)}"></label>
    </div>
    <div id="feteChips" class="chips scroll"></div>
    <label class="check"><input type="checkbox" name="star" ${d.star ? 'checked' : ''}><span>Idée prioritaire</span></label>
  </form>`;
}
/* Où l'acheter ? : liens de recherche à partir du nom de l'idée, et reconnaissance par Claude si disponible */
function refreshBuy() {
  const host = $('#buyLinks'), inp = $('#ideaForm [name=title]'); if (!host || !inp) return;
  const t = inp.value.trim(), q = encodeURIComponent(t).replace(/%20/g, '+'), st = S.idea;
  const a = (href, inner) => `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
  const parts = t ? SHOPS.map(([n, f]) => a(f(q), esc(n))) : ['<span class="muted-s">Écris le nom de l\u2019idée pour voir les liens de recherche.</span>'];
  if (st && st.d.photos.length) {
    if (self.claude) {
      /* Dans l'appli Claude : pas de partage ni d'envoi de formulaire. On enregistre la photo, puis on la choisit dans Google Lens. */
      parts.push(`<button type="button" class="chip on" data-a="photo-save">${ic('download')}Enregistrer la photo (pour Google Lens)</button>`,
        a('https://www.bing.com/visualsearch', 'Bing recherche visuelle'),
        '<span class="muted-s lens-hint">Le plus simple : « Retrouver ce produit avec Claude » ci-dessous. Pour Google Lens : enregistre la photo, ouvre l\u2019appli Google, touche l\u2019icône Lens et choisis la photo enregistrée.</span>');
    } else {
      parts.push(`<button type="button" class="chip on" data-a="photo-share">${ic('share')}Partager la photo (pour recherche web)</button>`,
        `<button type="button" class="chip on" data-a="photo-lens">${ic('camera')}Ouvrir la photo dans Google Lens</button>`,
        a('https://www.bing.com/visualsearch', 'Bing recherche visuelle'),
        '<span class="muted-s lens-hint">« Ouvrir dans Google Lens » envoie la photo à Google Lens. Si rien ne s\u2019ouvre, enregistre la photo (appui long dessus, ou « Partager ») et choisis-la dans l\u2019appli Google, onglet Lens.</span>');
    }
    prepShare();
  }
  host.innerHTML = parts.join('');
}
let buyTimer = 0;
/* Prépare le fichier à partager à l'avance : le menu de partage doit s'ouvrir tout de suite après l'appui (exigence d'iOS). */
async function prepShare() {
  const st = S.idea, id = st && st.d.photos[0]; if (!st || !id || (st.share && st.share.id === id)) return;
  st.share = { id, file: null };
  try {
    const blob = await Store.photoBlob(id);
    if (S.idea === st && st.share && st.share.id === id) st.share.file = new File([blob], 'idee-cadeau.jpg', { type: blob.type || 'image/jpeg' });
  } catch (e) { if (st.share && st.share.id === id) st.share = null; }
}
A['photo-save'] = async () => {
  const st = S.idea, id = st && st.d.photos[0]; if (!id) { toast('Ajoute d\u2019abord une photo.'); return; }
  try {
    const blob = await Store.photoBlob(id);
    await Store.saveFile('idee-cadeau.jpg', 'image/jpeg', blob);
    toast('Photo enregistrée. Ouvre l\u2019appli Google, touche Lens et choisis-la.', { ms: 7000 });
  } catch (e) {
    if (e && e.code === 'declined') return;
    toast(e && e.code === 'host_unavailable' ? 'Ton appli ne peut pas enregistrer ici. Utilise « Retrouver ce produit avec Claude ».' : 'Enregistrement impossible. Utilise « Retrouver ce produit avec Claude ».', { ms: 7000 });
  }
};
/* Envoie la photo à Google Lens par un formulaire (comme le fait l'icône appareil photo de Google Images). */
A['photo-lens'] = () => {
  const st = S.idea, id = st && st.d.photos[0]; if (!id) { toast('Ajoute d\u2019abord une photo.'); return; }
  const f = st.share && st.share.id === id && st.share.file;
  if (!f) { prepShare(); toast('La photo se prépare : touche de nouveau dans une seconde.'); return; }
  try {
    const form = document.createElement('form');
    form.method = 'POST'; form.enctype = 'multipart/form-data'; form.target = '_blank'; form.rel = 'noopener'; form.hidden = true;
    form.action = 'https://lens.google.com/v3/upload?hl=fr&re=df&ep=gsbubb&st=' + Date.now();
    const inp = document.createElement('input'); inp.type = 'file'; inp.name = 'encoded_image';
    const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
    form.appendChild(inp); document.body.appendChild(form); form.submit();
    setTimeout(() => form.remove(), 4000);
  } catch (e) { A['photo-share'](); }
};
A['photo-share'] = async () => {
  const st = S.idea, id = st && st.d.photos[0]; if (!id) { toast('Ajoute d\u2019abord une photo.'); return; }
  const f = st.share && st.share.id === id && st.share.file;
  const data = f && { files: [f] };
  if (data && navigator.share && navigator.canShare && navigator.canShare(data)) {
    try { await navigator.share(data); return; }
    catch (e) { if (e && e.name === 'AbortError') return; /* sinon : repli ci-dessous */ }
  }
  /* Repli : photo en grand. Un appui long dessus permet de l'enregistrer ou de la partager. */
  openLightbox(st.d.photos, 0);
  toast('Appuie longuement sur la photo pour l\u2019enregistrer ou la partager.', { ms: 6000 });
};
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
function renderAi() {
  const st = S.idea, host = $('#aiOut'); if (!host) return;
  if (!st || !st.ai) { host.innerHTML = ''; return; }
  const { data: d, raw, sources, photoIgnored } = st.ai;
  const note = photoIgnored ? '<p class="muted-s">Claude ne peut pas voir les photos ici : il est parti du nom de l\u2019idée.</p>' : '';
  if (!d) { host.innerHTML = `<div class="ai-card">${note}<p class="note-text">${esc(raw.slice(0, 700) || 'Pas de réponse exploitable.')}</p></div>`; return; }
  const link = u => `<a class="chip" href="${esc(u)}" target="_blank" rel="noopener noreferrer">`;
  const qs = (Array.isArray(d.recherche) ? d.recherche : []).map(x => String(x).trim()).filter(Boolean).slice(0, 3);
  host.innerHTML = `<div class="ai-card">${note}
    <div class="ai-title"><b>${esc(d.produit || 'Produit')}</b>${d.prix ? ` <em>${esc(d.prix)}</em>` : ''}</div>
    ${d.description ? `<p class="muted-s">${esc(d.description)}</p>` : ''}
    ${d.remarque ? `<p class="muted-s">${esc(d.remarque)}</p>` : ''}
    ${d.produit ? '<button type="button" class="btn small" data-a="ai-use-title">Utiliser ce nom pour l\u2019idée</button>' : ''}
    ${sources.length ? `<div class="ai-srcs">${sources.map((s, i) => `<div class="ai-src"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || hostOf(s.url))}<small>${esc(hostOf(s.url))}</small></a><button type="button" class="btn small" data-a="ai-keep-link" data-i="${i}">Garder</button></div>`).join('')}</div>` : '<p class="muted-s">Aucune page précise trouvée : essaie les recherches ci-dessous.</p>'}
    ${qs.length ? `<div class="chips wrap">${qs.map(x => link('https://www.google.com/search?tbm=shop&hl=fr&gl=fr&q=' + encodeURIComponent(x).replace(/%20/g, '+')) + esc(x) + '</a>').join('')}</div>` : ''}</div>`;
}
A['ai-find'] = async el => {
  const st = S.idea; if (!st || st.aiBusy || !Ai.ok) return;
  const val = n => ($(`#ideaForm [name=${n}]`) || {}).value || '';
  const title = val('title').trim(), pid = st.d.photos[0];
  if (!title && !pid) { toast('Ajoute une photo ou écris le nom de l\u2019idée.'); return; }
  st.aiBusy = true; el.disabled = true;
  $('#aiOut').innerHTML = '<p class="muted-s">Claude regarde et cherche… ça prend une vingtaine de secondes.</p>';
  try {
    let photo = null;
    if (pid) { try { photo = await Store.photoBlob(pid); } catch (e) { photo = null; } }
    const r = await Ai.identify({ title, store: val('store').trim(), price: val('price').trim(), photo });
    if (S.idea !== st) return;
    st.ai = r; renderAi();
  } catch (e) {
    if (S.idea !== st) return;
    st.ai = null; renderAi();
    toast(e && e.code === 'not_granted' ? 'Claude n\u2019est pas autorisé pour cette appli.' : e && e.code === 'rate_limited' ? 'Trop de demandes : réessaie dans un moment.' : 'La recherche a échoué. Utilise les liens ci-dessus.', { ms: 5000 });
  } finally { st.aiBusy = false; el.disabled = false; }
};
A['ai-use-title'] = () => {
  const st = S.idea, inp = $('#ideaForm [name=title]'); if (!st || !st.ai || !st.ai.data || !st.ai.data.produit || !inp) return;
  inp.value = String(st.ai.data.produit).slice(0, 140); refreshBuy(); toast('Nom mis à jour');
};
A['ai-keep-link'] = el => {
  const st = S.idea, s = st && st.ai && st.ai.sources[+el.dataset.i], inp = $('#ideaLink'); if (!s || !inp) return;
  inp.value = s.url; toast('Lien gardé dans l\u2019idée');
};

function updateFitHint() {
  const host = $('#fitHint'), sel = $('#ideaForm [name=personId]'); if (!host || !sel) return;
  const p = personById(sel.value), line = p ? fitLine(p) : '', likes = p && String(p.likes || '').trim(), avoid = p && String(p.avoid || '').trim();
  const parts = [line && `<b>${esc(p.isMe ? 'Mes tailles' : 'Tailles de ' + p.name)}</b> ${esc(line)}`, likes && `<b>Aime</b> ${esc(likes)}`, avoid && `<b>À éviter</b> ${esc(avoid)}`].filter(Boolean);
  host.innerHTML = parts.join('<br>'); host.hidden = !parts.length;
}
function updateFeteChips() {
  const host = $('#feteChips'); const occ = $('#ideaForm [name=occasion]'); if (!host || !occ) return;
  if (occ.value !== 'autre') { host.innerHTML = ''; return; }
  const t = today(), list = [];
  for (const y of [t.getFullYear(), t.getFullYear() + 1]) fetes(y).forEach(f => { if (f.date >= t) list.push(f); });
  for (const e of S.events) { const d = parseYmd(e.date); if (d && d >= t) list.push({ title: e.title, date: d }); }
  list.sort((a, b) => a.date - b.date);
  host.innerHTML = list.slice(0, 6).map(f => `<button type="button" class="chip" data-a="due-pick" data-v="${ymd(f.date)}">${esc(f.title)}<em>${esc(fmtShort(f.date))}</em></button>`).join('');
}
A['due-pick'] = el => { const i = $('#ideaForm [name=due]'); if (i) i.value = el.dataset.v; };
A['idea-status'] = el => {
  const st = S.idea; if (!st) return;
  st.d.status = el.dataset.v;
  $$('#stSeg button').forEach(b => { const on = b.dataset.v === st.d.status; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#paidF').classList.toggle('hide', !isBought(st.d.status));
};

function openIdeaSheet(idea, preset = {}) {
  const isNew = !idea;
  const pid = preset.personId || S.ui.lastPerson || (S.people[0] && S.people[0].id);
  const d = isNew ? newIdea({ personId: pid, occasion: defaultOccasion(personById(pid)) }) : clone(idea);
  const st = S.idea = { d, isNew, added: [], removed: [], saved: false };
  S.photoCtx = { photos: () => st.d.photos, added: st.added, removed: st.removed, refresh: () => { $('#phArea').innerHTML = photoStrip(st.d.photos); hydrate($('#phArea')); refreshBuy(); } };
  openSheet({
    title: isNew ? 'Nouvelle idée' : 'Modifier l\u2019idée', cls: 'tall', body: ideaForm(d),
    foot: `${isNew ? '' : `<button class="btn danger" type="button" data-a="del-idea" aria-label="Supprimer l\u2019idée">${ic('trash')}</button>`}<button class="btn primary grow" type="submit" form="ideaForm">Enregistrer</button>`,
    onClose: () => { if (!st.saved) st.added.forEach(id => Store.delPhoto(id)); if (S.idea === st) { S.idea = null; S.photoCtx = null; } },
  });
  updateFeteChips(); updateFitHint(); refreshBuy();
  if (isNew && matchMedia('(pointer:fine)').matches) $('#ideaForm [name=title]').focus();
}
function submitIdea() {
  const st = S.idea; if (!st) return;
  const fd = new FormData($('#ideaForm'));
  const g = k => String(fd.get(k) ?? '').trim();
  if (!g('title')) { toast('Donne un nom à l\u2019idée.'); return; }
  const d = st.d;
  Object.assign(d, { title: g('title'), personId: g('personId'), occasion: g('occasion') || 'autre', price: numOrNull(g('price')), paid: numOrNull(g('paid')),
    store: g('store'), link: normLink(g('link')), note: g('note'), due: g('due'), buyBy: g('buyBy'), star: fd.get('star') === 'on' });
  setStatusOn(d, d.status);
  st.saved = true;
  st.removed.forEach(id => Store.delPhoto(id));
  S.ui.lastPerson = d.personId;
  saveIdea(d);
  closeSheet(); render({ keep: true });
  toast(st.isNew ? 'Idée ajoutée' : 'Idée enregistrée');
}
A['del-idea'] = () => {
  const st = S.idea; if (!st) return;
  const copy = clone(ideaById(st.d.id) || st.d); st.saved = true;
  closeSheet();
  deleteIdea(copy);
};
function deleteIdea(copy) {
  removeDoc(S.ideas, copy.id);
  render({ keep: true });
  let undone = false;
  toast('Idée supprimée', { undo: () => { undone = true; saveIdea(copy); render({ keep: true }); }, ms: 7000 });
  setTimeout(() => { if (!undone) (copy.photos || []).forEach(id => Store.delPhoto(id)); }, 8000);
}

/* ---------- Photos ---------- */
function pickFiles(cam) {
  return new Promise(res => {
    const inp = $(cam ? '#fileCam' : '#filePick');
    inp.value = '';
    inp.onchange = () => res([...inp.files]);
    inp.oncancel = () => res([]);
    inp.click();
  });
}
async function addPhotos(files) {
  const ctx = S.photoCtx; if (!ctx || !files.length) return;
  const t = toast(files.length > 1 ? 'Ajout des photos…' : 'Ajout de la photo…', { ms: 15000 });
  for (const f of files) {
    try {
      const blob = await compressImage(f);
      const id = await Store.savePhoto(blob);
      if (S.photoCtx !== ctx) { Store.delPhoto(id); break; }
      ctx.photos().push(id); ctx.added.push(id); ctx.refresh();
    } catch (e) { console.error(e); toast(e && e.message && e.message.length < 90 ? e.message : 'Cette photo n\u2019a pas pu être ajoutée.'); }
  }
  t.remove();
}
A['ph-cam'] = async () => addPhotos(await pickFiles(true));
A['ph-lib'] = async () => addPhotos(await pickFiles(false));
A['ph-del'] = el => {
  const ctx = S.photoCtx; if (!ctx) return;
  const id = el.dataset.id, list = ctx.photos(), k = list.indexOf(id);
  if (k >= 0) list.splice(k, 1);
  const a = ctx.added.indexOf(id);
  if (a >= 0) { ctx.added.splice(a, 1); Store.delPhoto(id); } else ctx.removed.push(id);
  ctx.refresh();
};
A['ph-view'] = el => { const ctx = S.photoCtx; if (!ctx) return; const l = ctx.photos(); openLightbox(l, Math.max(0, l.indexOf(el.dataset.id))); };

const LB = { ids: [], i: 0 };
function openLightbox(ids, i) {
  LB.ids = ids.slice(); LB.i = i;
  const lb = $('#lightbox'); lb.hidden = false;
  lb.innerHTML = `<button class="lb-close icon-btn" data-a="lb-close" aria-label="Fermer la photo">${ic('x')}</button>
    <div class="lb-main"><img id="lbImg" alt="Photo du cadeau"></div>
    <button class="lb-nav prev icon-btn" data-a="lb-prev" aria-label="Photo précédente">${ic('back')}</button>
    <button class="lb-nav next icon-btn" data-a="lb-next" aria-label="Photo suivante">${ic('chev')}</button><div class="lb-count" id="lbCount"></div>`;
  showLb();
}
async function showLb() {
  const id = LB.ids[LB.i]; const img = $('#lbImg'); if (!img) return;
  img.removeAttribute('src');
  try { img.src = await Store.photoUrl(id); } catch (e) { }
  $('#lbCount').textContent = LB.ids.length > 1 ? `${LB.i + 1} / ${LB.ids.length}` : '';
  $$('.lb-nav').forEach(b => b.hidden = LB.ids.length < 2);
}
A['lb-close'] = () => { const lb = $('#lightbox'); lb.hidden = true; lb.innerHTML = ''; };
A['lb-prev'] = () => { LB.i = (LB.i + LB.ids.length - 1) % LB.ids.length; showLb(); };
A['lb-next'] = () => { LB.i = (LB.i + 1) % LB.ids.length; showLb(); };

/* ---------- Saisie rapide et dictée ---------- */
const MIC_MSG = {
  'not_granted': 'Micro refusé. Autorise-le dans ton navigateur, ou utilise le micro du clavier.',
  'not-allowed': 'Micro refusé ou indisponible ici. Utilise le micro de ton clavier.',
  'service-not-allowed': 'La dictée n\u2019est pas disponible dans ce mode. Utilise le micro de ton clavier.',
  'no-speech': 'Je n\u2019ai rien entendu. Réessaie en parlant plus près.',
  'audio-capture': 'Aucun micro détecté.',
  'network': 'La dictée a besoin d\u2019une connexion internet.',
  'unavailable': 'La dictée n\u2019est pas disponible ici. Utilise le micro de ton clavier.',
  'rate_limited': 'Trop de dictées en même temps. Réessaie dans un instant.',
};
function openCapture({ listen = false, personId = null } = {}) {
  const p0 = personId || (S.ui.lastPerson && personById(S.ui.lastPerson) ? S.ui.lastPerson : null);
  const cap = S.cap = { text: '', title: '', personId: p0, occasion: defaultOccasion(personById(p0)), price: '', store: '', photos: [], added: [], removed: [],
    touched: new Set(), base: '', fin: '', partial: '', listening: false, saved: false };
  S.photoCtx = { photos: () => cap.photos, added: cap.added, removed: cap.removed, refresh: () => { $('#capPhotos').innerHTML = photoStrip(cap.photos); hydrate($('#capPhotos')); } };
  const mic = Voice.kind
    ? `<button type="button" class="mic-big" id="micBtn" data-a="mic" aria-pressed="false">${ic('mic')}</button><div class="mic-state" id="micState" aria-live="polite">Appuie sur le micro et parle</div>`
    : `<div class="mic-state off" id="micState">La dictée de l\u2019appli n\u2019est pas disponible ici. Appuie sur le micro de ton clavier pour dicter.</div>`;
  openSheet({
    title: 'Nouvelle idée', cls: 'tall',
    body: `<div class="cap"><div class="cap-mic">${mic}</div>
      <label class="f"><span>Ce que tu dis ou écris</span><textarea id="capText" rows="3" placeholder="Ex. Pour Maman : un foulard en soie bleu, environ 40 euros chez Zara"></textarea></label>
      <div class="f"><span>Pour qui</span><div class="chips" id="capPeople"></div></div>
      <label class="f"><span>Idée</span><input id="capTitle" maxlength="140" placeholder="Rempli à partir de ta phrase"></label>
      <div class="row2"><div class="f"><span>Occasion</span><div class="seg" id="capOcc">${OCCASIONS.map(o => `<button type="button" data-a="cap-occ" data-v="${o.k}">${o.k === 'anniv' ? 'Anniv.' : o.label}</button>`).join('')}</div></div>
        <label class="f"><span>Prix (€)</span><input id="capPrice" type="number" inputmode="decimal" min="0" step="0.01"></label></div>
      <label class="f"><span>Magasin ou site</span><input id="capStore" list="storeList" maxlength="60"><datalist id="storeList">${storeOptions()}</datalist></label>
      <div class="f"><span>Photos</span><div id="capPhotos">${photoStrip([])}</div></div></div>`,
    foot: `<button class="btn" type="button" data-a="cap-save" data-again="1">Enregistrer et suivante</button><button class="btn primary grow" type="button" data-a="cap-save">Enregistrer</button>`,
    onClose: () => { Voice.stop(); Voice.detach(); if (!cap.saved) cap.added.forEach(id => Store.delPhoto(id)); if (S.cap === cap) { S.cap = null; S.photoCtx = null; } },
  });
  capSync(true);
  if (listen && Voice.kind) startListening();
  else if (!Voice.kind && matchMedia('(pointer:fine)').matches) $('#capText').focus();
}
function capSync(force) {
  const c = S.cap; if (!c) return;
  const act = document.activeElement;
  $('#capPeople').innerHTML = S.people.map(p => `<button type="button" class="chip pchip ${p.id === c.personId ? 'on' : ''}" data-a="cap-person" data-id="${esc(p.id)}" aria-pressed="${p.id === c.personId}">${avatar(p, 'xs')}${esc(p.isMe ? 'Moi' : p.name)}</button>`).join('');
  $$('#capOcc button').forEach(b => { const on = b.dataset.v === c.occasion; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const set = (id, v) => { const e = $(id); if (e && (force || e !== act) && e.value !== String(v)) e.value = v; };
  set('#capTitle', c.title); set('#capPrice', c.price); set('#capStore', c.store);
}
function capShowText() {
  const c = S.cap, ta = $('#capText'); if (!c || !ta) return;
  ta.value = (c.base + c.fin + (c.partial ? ' ' + c.partial : '')).replace(/^\s+/, '');
  c.text = ta.value;
}
function capReparse() {
  const c = S.cap; if (!c) return;
  const r = parseIdea(c.text, S.people);
  if (!c.touched.has('title')) c.title = r.title;
  if (!c.touched.has('person') && r.personId) c.personId = r.personId;
  if (!c.touched.has('occ') && r.occasion) c.occasion = r.occasion;
  if (!c.touched.has('price') && r.price != null) c.price = r.price;
  if (!c.touched.has('store') && r.store) c.store = r.store;
  capSync();
}
function micUi(state, msg) {
  const b = $('#micBtn'), s = $('#micState'); if (!b || !s) return;
  const on = state === 'listening' || state === 'starting';
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  s.textContent = msg || (state === 'starting' ? 'Je prépare le micro…' : on ? 'Je t\u2019écoute. Appuie pour arrêter.' : 'Appuie sur le micro et parle');
  s.classList.toggle('warn', !!msg);
}
function startListening() {
  const c = S.cap; if (!c || !Voice.kind) return;
  c.base = $('#capText').value; c.fin = ''; c.partial = '';
  c.listening = true; c.errMsg = ''; micUi('starting');
  Voice.start({
    partial: t => { c.partial = t; capShowText(); },
    final: t => { c.fin += t; c.partial = ''; capShowText(); capReparse(); },
    state: e => { if (e.state === 'idle') { c.listening = false; c.partial = ''; capShowText(); capReparse(); micUi('idle', c.errMsg); } else micUi(e.state); },
    error: code => { c.listening = false; c.errMsg = MIC_MSG[code] || 'La dictée a échoué. Utilise le micro de ton clavier.'; micUi('idle', c.errMsg); },
  });
}
A.fab = () => openCapture({ listen: true });
A.dictate = el => openCapture({ listen: true, personId: el.dataset.pid });
A.mic = () => { const c = S.cap; if (!c) return; if (c.listening) Voice.stop(); else startListening(); };
A['cap-person'] = el => { const c = S.cap; c.personId = el.dataset.id; c.touched.add('person'); if (!c.touched.has('occ')) c.occasion = defaultOccasion(personById(c.personId)); capSync(); };
A['cap-occ'] = el => { const c = S.cap; c.occasion = el.dataset.v; c.touched.add('occ'); capSync(); };
A['cap-save'] = el => {
  const c = S.cap; if (!c) return;
  c.title = $('#capTitle').value.trim(); c.price = $('#capPrice').value; c.store = $('#capStore').value.trim();
  if (!c.title) { toast('Dis ou écris d\u2019abord l\u2019idée.'); return; }
  if (!c.personId) { toast('Choisis pour qui est ce cadeau.'); return; }
  const idea = newIdea({ title: c.title, personId: c.personId, occasion: c.occasion, price: numOrNull(c.price), store: c.store, photos: c.photos.slice() });
  S.ui.lastPerson = c.personId;
  saveIdea(idea);
  c.removed.forEach(id => Store.delPhoto(id));
  c.saved = true;
  if (el.dataset.again) {
    const keep = c.personId, occ = c.occasion;
    Object.assign(c, { text: '', title: '', price: '', store: '', photos: [], added: [], removed: [], saved: false, base: '', fin: '', partial: '', touched: new Set(), personId: keep, occasion: occ });
    S.photoCtx.photos = () => c.photos; S.photoCtx.added = c.added; S.photoCtx.removed = c.removed;
    $('#capText').value = ''; capSync(true); $('#capPhotos').innerHTML = photoStrip([]);
    render({ keep: true });
    toast('Idée ajoutée. À la suivante !', { ms: 1800 });
    if (Voice.kind) startListening();
  } else { closeSheet(); render({ keep: true }); toast('Idée ajoutée'); }
};

/* ---------- Proches ---------- */
function openPersonSheet(p) {
  const isNew = !p;
  const d = p ? clone(p) : { id: uid('p'), kind: 'person', name: '', alias: '', emoji: EMOJIS[S.people.length % EMOJIS.length], color: COLORS[S.people.length % COLORS.length], bday: null, budget: null, interests: [], note: '', createdAt: Date.now() };
  S.person = { d, isNew };
  const b = d.bday || {};
  const body = `<form id="personForm" class="form" autocomplete="off">
    <label class="f"><span>Prénom ou surnom</span><input name="name" required maxlength="40" value="${esc(d.name)}"></label>
    <label class="f"><span>Autres façons de le nommer (facultatif)</span><input name="alias" maxlength="80" placeholder="Ex. ma sœur, Mamie" value="${esc(d.alias || '')}"><small>Utile pour la dictée : « pour ma sœur, un plaid ».</small></label>
    <div class="f"><span>Avatar</span><div class="pick" id="pickEmoji">${EMOJIS.map(e => `<button type="button" class="${e === d.emoji ? 'on' : ''}" data-a="pick-emoji" data-v="${e}" aria-label="Avatar ${e}">${e}</button>`).join('')}</div>
      <div class="pick colors" id="pickColor">${COLORS.map(c => `<button type="button" class="${c === d.color ? 'on' : ''}" data-a="pick-color" data-v="${c}" style="--c:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div></div>
    <div class="f"><span>Date de naissance</span><div class="row3">
      <select name="bd" aria-label="Jour"><option value="">Jour</option>${Array.from({ length: 31 }, (_, k) => `<option value="${k + 1}" ${b.d === k + 1 ? 'selected' : ''}>${k + 1}</option>`).join('')}</select>
      <select name="bm" aria-label="Mois"><option value="">Mois</option>${MONTHS.map((m, k) => `<option value="${k + 1}" ${b.m === k + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select>
      <input name="by" type="number" inputmode="numeric" min="1900" max="${new Date().getFullYear()}" placeholder="Année" aria-label="Année (facultatif)" value="${b.y || ''}"></div></div>
    <label class="f"><span>Budget par occasion (€)</span><input name="budget" type="number" inputmode="decimal" min="0" step="1" value="${d.budget ?? ''}"></label>
    <div class="f"><span>Ce qu\u2019il ou elle aime</span><div class="chips wrap" id="intChips">${INTERESTS.map(([k, l]) => `<button type="button" class="chip ${(d.interests || []).includes(k) ? 'on' : ''}" data-a="int-toggle" data-v="${k}" aria-pressed="${(d.interests || []).includes(k)}">${l}</button>`).join('')}</div></div>
    <div class="f"><span>Habits (tailles)</span><div class="fit-form">${FIT_FIELDS.map(([k, l, h, ph]) => `<label><small>${l}${h ? ' <em>' + esc(h) + '</em>' : ''}</small><input name="fit_${k}" maxlength="24" placeholder="Ex. ${esc(ph)}" value="${esc((d.fit || {})[k] || '')}"></label>`).join('')}</div></div>
    <label class="f"><span>Couleurs, marques, styles qu\u2019il ou elle aime</span><input name="likes" maxlength="120" placeholder="Ex. bleu, Maje, style sobre" value="${esc(d.likes || '')}"></label>
    <label class="f"><span>À éviter (allergies, matières, ce qu\u2019il a déjà)</span><input name="avoid" maxlength="120" placeholder="Ex. laine qui gratte, parfum" value="${esc(d.avoid || '')}"></label>
    <label class="f"><span>Notes</span><textarea name="note" rows="3" placeholder="Autres détails utiles pour choisir un cadeau…">${esc(d.note || '')}</textarea></label>
  </form>`;
  openSheet({ title: isNew ? 'Nouveau proche' : 'Modifier ' + d.name, cls: 'tall', body,
    foot: `${isNew || d.isMe ? '' : `<button class="btn danger" type="button" data-a="del-person" aria-label="Supprimer ce proche">${ic('trash')}</button>`}<button class="btn primary grow" type="submit" form="personForm">Enregistrer</button>`,
    onClose: () => { S.person = null; } });
}
A['pick-emoji'] = el => { S.person.d.emoji = el.dataset.v; $$('#pickEmoji button').forEach(b => b.classList.toggle('on', b === el)); };
A['pick-color'] = el => { S.person.d.color = el.dataset.v; $$('#pickColor button').forEach(b => b.classList.toggle('on', b === el)); };
A['int-toggle'] = el => {
  const l = S.person.d.interests = S.person.d.interests || [], k = el.dataset.v, i = l.indexOf(k);
  if (i >= 0) l.splice(i, 1); else l.push(k);
  el.classList.toggle('on', i < 0); el.setAttribute('aria-pressed', i < 0);
};
function submitPerson() {
  const st = S.person; if (!st) return;
  const fd = new FormData($('#personForm')), g = k => String(fd.get(k) ?? '').trim();
  const d = st.d; d.name = g('name');
  if (!d.name) { toast('Il faut au moins un prénom.'); return; }
  d.alias = g('alias'); d.note = g('note'); d.budget = numOrNull(g('budget'));
  d.likes = g('likes'); d.avoid = g('avoid');
  d.fit = {}; FIT_FIELDS.forEach(([k]) => { const v = g('fit_' + k); if (v) d.fit[k] = v; });
  const bd = parseInt(g('bd'), 10), bm = parseInt(g('bm'), 10), by = parseInt(g('by'), 10);
  if (bd && bm) {
    if (new Date(2000, bm - 1, bd).getMonth() !== bm - 1) { toast('Cette date n\u2019existe pas.'); return; }
    d.bday = { d: bd, m: bm, y: by && by > 1900 ? by : null };
  } else if (bd || bm) { toast('Choisis le jour et le mois.'); return; }
  else d.bday = null;
  savePerson(d);
  closeSheet(); render({ keep: true });
  toast(st.isNew ? d.name + ' ajouté' : 'Modifications enregistrées');
}
A['fit-copy'] = async el => {
  const p = personById(el.dataset.id); if (!p) return;
  const text = `${p.isMe ? 'Mes tailles' : 'Tailles de ' + p.name} : ${fitLine(p)}`;
  try { await navigator.clipboard.writeText(text); toast('Tailles copiées'); }
  catch (e) { toast(text, { ms: 6000 }); }
};
A['new-person'] = () => openPersonSheet(null);
A['edit-person'] = el => { const p = personById(el.dataset.id); if (p) openPersonSheet(p); };
A['del-person'] = () => {
  const st = S.person; if (!st) return;
  const p = personById(st.d.id); if (!p) return;
  const n = S.ideas.filter(i => i.personId === p.id).length;
  confirmSheet({ title: 'Supprimer ' + p.name + ' ?', danger: true, ok: 'Supprimer',
    text: n ? `Ses ${n} idée${n > 1 ? 's' : ''} seront aussi supprimée${n > 1 ? 's' : ''}. Tu pourras annuler pendant quelques secondes.` : 'Tu pourras annuler pendant quelques secondes.',
    onOk: () => { st.saved = true; closeAllSheets(); deletePerson(p); } });
};
function deletePerson(p) {
  const ideas = S.ideas.filter(i => i.personId === p.id).map(clone), copy = clone(p);
  ideas.forEach(i => removeDoc(S.ideas, i.id));
  removeDoc(S.people, p.id);
  if (S.ui.personId === p.id) S.ui.personId = null;
  if (S.ui.pid === p.id) S.ui.pid = 'all';
  render();
  let undone = false;
  toast(p.name + ' supprimé', { ms: 7000, undo: () => { undone = true; savePerson(copy); ideas.forEach(saveIdea); render(); } });
  setTimeout(() => { if (!undone) ideas.forEach(i => (i.photos || []).forEach(id => Store.delPhoto(id))); }, 8000);
}

/* ---------- Dates personnalisées ---------- */
function openEventSheet(e) {
  const isNew = !e;
  const d = e ? clone(e) : { id: uid('e'), kind: 'event', title: '', date: ymd(addDays(today(), 14)), yearly: false, personId: '' };
  S.event = { d, isNew };
  openSheet({ title: isNew ? 'Nouvelle date' : 'Modifier la date',
    body: `<form id="eventForm" class="form" autocomplete="off">
      <label class="f"><span>Nom</span><input name="title" required maxlength="60" value="${esc(d.title)}" placeholder="Ex. Mariage de Julie, naissance, pot de départ"></label>
      <label class="f"><span>Date</span><input name="date" type="date" required value="${esc(d.date)}"></label>
      <label class="check"><input type="checkbox" name="yearly" ${d.yearly ? 'checked' : ''}><span>Revient chaque année</span></label>
      <p class="muted-s">Pour y rattacher des idées, choisis l\u2019occasion « Autre » puis cette date dans « À offrir le ».</p></form>`,
    foot: `${isNew ? '' : `<button class="btn danger" type="button" data-a="del-event" aria-label="Supprimer cette date">${ic('trash')}</button>`}<button class="btn primary grow" type="submit" form="eventForm">Enregistrer</button>`,
    onClose: () => { S.event = null; } });
}
function submitEvent() {
  const st = S.event; if (!st) return;
  const fd = new FormData($('#eventForm'));
  const title = String(fd.get('title') || '').trim(), date = String(fd.get('date') || '');
  if (!title || !parseYmd(date)) { toast('Indique un nom et une date.'); return; }
  Object.assign(st.d, { title, date, yearly: fd.get('yearly') === 'on' });
  saveEvent(st.d); closeSheet(); render({ keep: true }); toast('Date enregistrée');
}
A['new-event'] = () => openEventSheet(null);
A['edit-event'] = el => { const e = S.events.find(x => x.id === el.dataset.id); if (e) openEventSheet(e); };
A['del-event'] = () => {
  const st = S.event; if (!st) return; const copy = clone(st.d);
  closeSheet(); removeDoc(S.events, copy.id); render({ keep: true });
  toast('Date supprimée', { undo: () => { saveEvent(copy); render({ keep: true }); }, ms: 7000 });
};
A['cal-prev'] = () => { S.ui.calM--; if (S.ui.calM < 0) { S.ui.calM = 11; S.ui.calY--; } S.ui.calSel = null; render({ keep: true }); };
A['cal-next'] = () => { S.ui.calM++; if (S.ui.calM > 11) { S.ui.calM = 0; S.ui.calY++; } S.ui.calSel = null; render({ keep: true }); };
A['cal-day'] = el => { S.ui.calSel = S.ui.calSel === el.dataset.d ? null : el.dataset.d; render({ keep: true }); };
A['cal-clear'] = () => { S.ui.calSel = null; render({ keep: true }); };

/* ---------- Inspiration ---------- */
function inspBody() {
  const q = S.insp, p = personById(q.pid);
  const have = new Set(S.ideas.filter(i => i.personId === q.pid).map(i => norm(i.title)));
  const list = INSPIRATION.map((x, k) => ({ ...x, k })).filter(x => (!q.tags.size || q.tags.has(x.tag)) && (!q.max || x.p <= q.max));
  return `<p class="muted-s">${q.tags.size ? 'Idées selon les goûts choisis.' : 'Choisis des centres d\u2019intérêt pour affiner.'}${p && p.budget ? ' Budget : ' + money(p.budget) + '.' : ''}</p>
    <div class="chips wrap">${INTERESTS.map(([k, l]) => `<button class="chip ${q.tags.has(k) ? 'on' : ''}" data-a="insp-tag" data-v="${k}" aria-pressed="${q.tags.has(k)}">${l}</button>`).join('')}</div>
    <div class="chips">${[[0, 'Tous prix'], [20, '≤ 20 €'], [50, '≤ 50 €'], [100, '≤ 100 €']].map(([v, l]) => `<button class="chip ${q.max === v ? 'on' : ''}" data-a="insp-max" data-v="${v}" aria-pressed="${q.max === v}">${l}</button>`).join('')}</div>
    <div class="list">${list.map(x => {
      const has = have.has(norm(x.t));
      return `<div class="row insp"><div class="row-body"><div class="row-title">${esc(x.t)}</div><div class="row-meta">${esc(INTEREST_LABEL[x.tag])} · environ ${money(x.p)}</div></div>
        <button class="btn small ${has ? '' : 'primary'}" data-a="insp-add" data-k="${x.k}" ${has ? 'disabled' : ''}>${has ? ic('check') + 'Noté' : ic('plus') + 'Ajouter'}</button></div>`;
    }).join('') || '<div class="empty small">Aucune suggestion avec ces filtres.</div>'}</div>`;
}
function inspRefresh() { const sb = $('.sheet-body', S.sheets[S.sheets.length - 1].el), top = sb.scrollTop; sb.innerHTML = inspBody(); sb.scrollTop = top; }
A.inspire = el => {
  const p = personById(el.dataset.id); if (!p) return;
  S.insp = { pid: p.id, tags: new Set(p.interests || []), max: p.budget ? ([20, 50, 100].find(v => v >= p.budget / 2) || 0) : 0 };
  openSheet({ title: 'Inspiration pour ' + (p.isMe ? 'moi' : p.name), cls: 'tall', body: inspBody(), onClose: () => { S.insp = null; } });
};
A['insp-tag'] = el => { const t = S.insp.tags, k = el.dataset.v; if (t.has(k)) t.delete(k); else t.add(k); inspRefresh(); };
A['insp-max'] = el => { S.insp.max = Number(el.dataset.v); inspRefresh(); };
A['insp-add'] = el => {
  const x = INSPIRATION[Number(el.dataset.k)], p = personById(S.insp.pid); if (!x || !p) return;
  saveIdea(newIdea({ title: x.t, personId: p.id, occasion: defaultOccasion(p), price: x.p }));
  render({ keep: true }); inspRefresh(); toast('Ajouté à la liste de ' + (p.isMe ? 'tes envies' : p.name), { ms: 1800 });
};

/* ---------- Partage ---------- */
function wishText(p) {
  const items = S.ideas.filter(i => i.personId === p.id && (i.status === 'idea' || i.status === 'tobuy')).sort(byStarStatus);
  const head = p.isMe ? 'Ma liste de souhaits' : 'Idées cadeaux pour ' + p.name;
  if (!items.length) return head + '\n\n(rien pour l\u2019instant)';
  return head + '\n\n' + items.map(i => `• ${i.title}${i.price ? ` (environ ${money(i.price)})` : ''}${i.store ? `, ${i.store}` : ''}${safeUrl(i.link) ? `\n  ${i.link}` : ''}`).join('\n');
}
A['share-person'] = el => {
  const p = personById(el.dataset.id); if (!p) return;
  const text = wishText(p);
  const canShare = typeof navigator.share === 'function';
  const w = openSheet({ title: p.isMe ? 'Partager ma liste' : 'Liste de ' + p.name, cls: 'tall',
    body: `<textarea id="shareText" class="share-text" rows="12" readonly>${esc(text)}</textarea><p class="muted-s">Colle ce texte dans un message, ou envoie-le directement.</p>`,
    foot: `<button class="btn grow" data-a="share-copy">${ic('copy')}Copier</button>${canShare ? `<button class="btn primary grow" data-a="share-send">${ic('share')}Envoyer</button>` : ''}` });
  w._text = text;
};
A['share-copy'] = async el => {
  const ta = $('#shareText');
  try { await navigator.clipboard.writeText(ta.value); toast('Liste copiée'); }
  catch (e) { ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } toast(ok ? 'Liste copiée' : 'Sélectionne le texte puis copie-le.'); }
};
A['share-send'] = async () => { try { await navigator.share({ text: $('#shareText').value }); } catch (e) { /* annulé */ } };

/* ---------- Réglages, sauvegardes ---------- */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function settingsBody() {
  const s = S.settings, local = Store.mode !== 'cloud';
  const last = s.lastBackup ? new Date(s.lastBackup).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : 'jamais';
  return `<section class="set"><h3>Mes données</h3><p class="muted-s">${esc(Store.describe())}</p>
      <div class="btn-row"><button class="btn" data-a="export">${ic('download')}Sauvegarder</button><button class="btn" data-a="import">${ic('upload')}Restaurer</button></div>
      <p class="muted-s">Dernière sauvegarde : ${esc(last)}. Le fichier contient aussi les photos.</p></section>
    <section class="set"><h3>Calendrier</h3>
      <label class="f"><span>Prévenir combien de jours avant une date ?</span><input type="number" min="1" max="60" id="setLead" inputmode="numeric" value="${s.leadDays}"></label>
      <label class="check"><input type="checkbox" data-set="fetes" ${s.fetes ? 'checked' : ''}><span>Afficher les fêtes (Saint-Valentin, fêtes des mères, des pères, des grands-mères)</span></label>
      <div class="btn-row"><button class="btn" data-a="export-ics">${ic('cal')}Exporter vers mon agenda (.ics)</button></div>
      <p class="muted-s">Anniversaires, Noël, dates perso et idées datées, avec un rappel ${s.leadDays} jours avant.</p></section>
    <section class="set"><h3>Discrétion</h3>
      <label class="check"><input type="checkbox" data-set="discret" ${s.discret ? 'checked' : ''}><span>Mode discret : floute les idées et les photos (aussi avec l\u2019œil en haut)</span></label></section>
    <section class="set"><h3>Installer sur le téléphone</h3>
      ${installEvt ? `<div class="btn-row"><button class="btn primary" data-a="install">Installer l\u2019appli</button></div>` : ''}
      <p class="muted-s"><b>iPhone</b> : dans Safari, touche Partager puis « Sur l\u2019écran d\u2019accueil ».<br><b>Android</b> : dans Chrome, touche ⋮ puis « Installer l\u2019application ».</p></section>
    <section class="set"><h3>Exemples</h3><div class="btn-row">${S.people.some(p => p.demo) ? `<button class="btn" data-a="clear-demo">Supprimer les exemples</button>` : `<button class="btn" data-a="demo">Ajouter des exemples</button>`}</div></section>`;
}
A.settings = () => openSheet({ title: 'Réglages', cls: 'tall', body: settingsBody() });
A.install = async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; };

async function exportAll() {
  const t = toast('Préparation du fichier…', { ms: 20000 });
  try {
    const ids = [...new Set(S.ideas.flatMap(i => i.photos || []))], photos = {};
    for (const id of ids) { try { photos[id] = await blobToDataUrl(await Store.photoBlob(id)); } catch (e) { /* photo manquante */ } }
    const data = { app: 'idees-cadeaux', v: 1, exportedAt: new Date().toISOString(), settings: S.settings, people: S.people, ideas: S.ideas, events: S.events, photos };
    await Store.saveFile(`idees-cadeaux-${ymd(today())}.json`, 'application/json', JSON.stringify(data));
    S.settings.lastBackup = Date.now(); saveSettings();
    toast('Sauvegarde prête');
  } catch (e) { console.error(e); toast(e && e.code === 'declined' ? 'Sauvegarde annulée.' : 'La sauvegarde a échoué.'); }
  t.remove();
}
A.export = exportAll;
A.import = () => { const f = $('#fileImport'); f.value = ''; f.onchange = () => f.files[0] && importFile(f.files[0]); f.click(); };
async function importFile(file) {
  const t = toast('Lecture du fichier…', { ms: 30000 });
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'idees-cadeaux') throw new Error('Ce fichier ne vient pas de cette appli.');
    const map = {};
    for (const [old, url] of Object.entries(data.photos || {})) { try { map[old] = await Store.savePhoto(dataUrlToBlob(url)); } catch (e) { /* ignorée */ } }
    const ps = data.people || [], is = data.ideas || [];
    for (const p of ps) savePerson({ ...p, kind: 'person' });
    for (const e of data.events || []) saveEvent({ ...e, kind: 'event' });
    for (const i of is) saveIdea({ ...i, kind: 'idea', photos: (i.photos || []).map(id => map[id]).filter(Boolean) });
    if (data.settings) { S.settings = { ...S.settings, ...data.settings, lastBackup: S.settings.lastBackup }; saveSettings(); }
    t.remove(); closeAllSheets(); render();
    toast(`${ps.length} proche${ps.length > 1 ? 's' : ''} et ${is.length} idée${is.length > 1 ? 's' : ''} restaurés`);
  } catch (e) { console.error(e); t.remove(); toast(e && e.message && e.message.length < 80 ? e.message : 'Ce fichier est illisible.'); }
}
A['export-ics'] = async () => {
  const t = today(), lead = S.settings.leadDays, items = [];
  for (const p of S.people) {
    const d = nextBirthday(p.bday, t); if (!d) continue;
    items.push({ uid: 'b' + p.id, title: (p.isMe ? 'Mon anniversaire' : 'Anniversaire de ' + p.name) + ' : penser au cadeau', date: d, yearly: true, alarmDays: lead });
  }
  items.push({ uid: 'noel', title: 'Noël', date: new Date(t.getMonth() === 11 && t.getDate() > 25 ? t.getFullYear() + 1 : t.getFullYear(), 11, 25), yearly: true, alarmDays: lead + 14 });
  for (const e of S.events) { const d = parseYmd(e.date); if (d) items.push({ uid: 'e' + e.id, title: e.title, date: d, yearly: !!e.yearly, alarmDays: lead }); }
  for (const i of S.ideas) {
    if (i.status === 'given') continue;
    const p = personById(i.personId), nm = p ? (p.isMe ? 'moi' : p.name) : '';
    const du = parseYmd(i.due), by = parseYmd(i.buyBy);
    if (du) items.push({ uid: 'd' + i.id, title: `Offrir : ${i.title}${nm ? ' (' + nm + ')' : ''}`, date: du });
    if (by) items.push({ uid: 'y' + i.id, title: `Acheter : ${i.title}${nm ? ' (' + nm + ')' : ''}`, date: by, alarmDays: 1 });
  }
  try { await Store.saveFile('cadeaux.ics', 'text/calendar', buildICS(items)); toast('Fichier calendrier prêt'); }
  catch (e) { console.error(e); toast(e && e.code === 'declined' ? 'Export annulé.' : 'L\u2019export a échoué.'); }
};

/* ---------- Exemples ---------- */
async function loadDemo() {
  const t = today(), at = n => { const d = addDays(t, n); return { d: d.getDate(), m: d.getMonth() + 1 }; };
  const P = (id, name, o) => ({ id: 'p_demo_' + id, kind: 'person', name, alias: '', emoji: '🙂', color: COLORS[0], bday: null, budget: null, interests: [], note: '', demo: true, createdAt: Date.now() + Object.keys(o).length, ...o });
  const people = [
    P('me', 'Moi', { isMe: true, emoji: '⭐', color: COLORS[0], bday: { ...at(41), y: 1988 }, interests: ['lecture', 'musique'], createdAt: 1 }),
    P('maman', 'Maman', { emoji: '👩', color: COLORS[1], bday: { ...at(83), y: 1962 }, budget: 60, interests: ['cafe', 'jardin', 'lecture'], note: 'Adore les cafés de spécialité.', fit: { haut: 'M', bas: '40', pointure: '38', gants: 'M' }, likes: 'bleu, lin, style sobre', avoid: 'parfums trop forts', createdAt: 2 }),
    P('papa', 'Papa', { emoji: '👨', color: COLORS[4], bday: { ...at(210), y: 1960 }, budget: 50, interests: ['apero', 'sport'], createdAt: 3 }),
    P('lea', 'Léa', { emoji: '👧', color: COLORS[6], alias: 'ma sœur', bday: { ...at(12), y: 1995 }, budget: 40, fit: { haut: 'S', bas: '36', pointure: '39', bague: '52' }, likes: 'rose poudré, bijoux fins', interests: ['mode', 'beaute'], createdAt: 4 }),
    P('tom', 'Tom', { emoji: '👦', color: COLORS[3], bday: { ...at(27), y: 2018 }, budget: 30, interests: ['jeux', 'enfants'], note: 'A 8 ans, adore les constructions.', createdAt: 5 }),
  ];
  const I = (n, person, title, o) => ({ ...newIdea({ id: 'i_demo_' + n, personId: 'p_demo_' + person, title, occasion: 'noel' }), demo: true, createdAt: Date.now() + n, ...o });
  const iso = ymd(t);
  const ideas = [
    I(1, 'maman', 'Coffret de thés', { status: 'bought', price: 25, paid: 24.5, store: 'Nature & Découvertes', boughtAt: iso }),
    I(2, 'maman', 'Écharpe en laine bleue', { status: 'tobuy', price: 35, store: 'Zara', star: true }),
    I(3, 'maman', 'Beau livre sur les jardins', { status: 'idea', price: 32, store: 'Cultura' }),
    I(4, 'papa', 'Carafe à décanter', { status: 'wrapped', price: 30, paid: 28, store: 'Amazon', boughtAt: iso }),
    I(5, 'papa', 'Gants en cuir', { status: 'tobuy', price: 45, store: 'Galeries Lafayette' }),
    I(6, 'lea', 'Coffret soin visage', { status: 'tobuy', price: 35, store: 'Sephora', star: true }),
    I(7, 'lea', 'Plaid en laine', { status: 'idea', price: 40, occasion: 'anniv' }),
    I(8, 'tom', 'Jeu de construction', { status: 'tobuy', price: 30, store: 'Lego', star: true }),
    I(9, 'tom', 'Coffret d\u2019expériences scientifiques', { status: 'bought', price: 28, paid: 26, store: 'Oxybul', boughtAt: iso }),
    I(10, 'me', 'Liseuse', { status: 'idea', price: 110, store: 'Fnac', star: true }),
    I(11, 'me', 'Casque audio', { status: 'idea', price: 80, occasion: 'anniv' }),
  ];
  const events = [{ id: 'e_demo_1', kind: 'event', title: 'Mariage de Julie', date: ymd(addDays(t, 60)), yearly: false, demo: true }];
  ideas.push({ ...I(12, 'papa', 'Livre de cuisine au barbecue', { occasion: 'autre', due: ymd(addDays(t, 60)), status: 'idea', price: 28 }) });
  const all = [...people, ...ideas, ...events];
  people.forEach(p => upsert(S.people, p)); sortPeople();
  ideas.forEach(i => upsert(S.ideas, i)); events.forEach(e => upsert(S.events, e));
  closeAllSheets(); render();
  await Promise.all(all.map(persist));
}
A.demo = () => { loadDemo(); toast('Exemples ajoutés. Tu peux les supprimer dans les réglages.', { ms: 4000 }); };
A['clear-demo'] = () => {
  closeAllSheets();
  const ids = [...S.ideas.filter(i => i.demo), ...S.people.filter(p => p.demo), ...S.events.filter(e => e.demo)].map(x => x.id);
  S.ideas = S.ideas.filter(i => !i.demo); S.people = S.people.filter(p => !p.demo); S.events = S.events.filter(e => !e.demo);
  S.ui.personId = null; S.ui.pid = 'all'; render();
  Promise.all(ids.map(id => Store.del(id).catch(() => { }))).then(() => toast('Exemples supprimés'));
};

/* ---------- Écouteurs globaux ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const fn = A[el.dataset.a]; if (fn) fn(el, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { const lb = $('#lightbox'); if (lb && !lb.hidden) A['lb-close'](); else if (S.sheets.length) closeSheet(); return; }
  const lb = $('#lightbox');
  if (lb && !lb.hidden) { if (e.key === 'ArrowLeft') A['lb-prev'](); if (e.key === 'ArrowRight') A['lb-next'](); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role=button][data-a]') && e.target === e.target.closest('[data-a]')) {
    e.preventDefault(); const fn = A[e.target.dataset.a]; if (fn) fn(e.target, e);
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const id = e.target.id;
  if (id === 'ideaForm') submitIdea();
  else if (id === 'personForm') submitPerson();
  else if (id === 'eventForm') submitEvent();
  else if (id === 'onbForm') {
    const fd = new FormData(e.target);
    const names = String(fd.get('names') || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 30);
    if (!names.length && fd.get('me') !== 'on') { toast('Ajoute au moins un prénom.'); return; }
    let k = 0;
    if (fd.get('me') === 'on') savePerson({ id: uid('p'), kind: 'person', name: 'Moi', alias: '', emoji: '⭐', color: COLORS[0], bday: null, budget: null, interests: [], note: '', isMe: true, createdAt: Date.now() + k++ });
    names.forEach(n => savePerson({ id: uid('p'), kind: 'person', name: n.slice(0, 40), alias: '', emoji: EMOJIS[(k + 1) % EMOJIS.length], color: COLORS[(k + 1) % COLORS.length], bday: null, budget: null, interests: [], note: '', createdAt: Date.now() + k++ }));
    S.ui.tab = 'home'; render();
    toast('C\u2019est prêt. Appuie sur le micro pour noter une première idée.', { ms: 4500 });
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { S.ui.q = t.value; const l = $('#ideasList'); l.innerHTML = ideasListHtml(); hydrate(l); }
  else if (t.id === 'capText' && S.cap) { const c = S.cap; c.text = t.value; c.base = t.value; c.fin = ''; c.partial = ''; capReparse(); }
  else if (t.matches('#ideaForm [name=title]')) { clearTimeout(buyTimer); buyTimer = setTimeout(refreshBuy, 250); }
  else if (t.id === 'capTitle' && S.cap) { S.cap.touched.add('title'); S.cap.title = t.value; }
  else if (t.id === 'capPrice' && S.cap) { S.cap.touched.add('price'); S.cap.price = t.value; }
  else if (t.id === 'capStore' && S.cap) { S.cap.touched.add('store'); S.cap.store = t.value; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'fPerson') { S.ui.pid = t.value; render({ keep: true }); }
  else if (t.id === 'fGroup') { S.ui.group = t.value; render({ keep: true }); }
  else if (t.matches('#ideaForm [name=occasion]')) updateFeteChips();
  else if (t.matches('#ideaForm [name=personId]')) updateFitHint();
  else if (t.id === 'setLead') { const n = Math.max(1, Math.min(60, parseInt(t.value, 10) || 7)); S.settings.leadDays = n; saveSettings(); render({ keep: true }); }
  else if (t.dataset && t.dataset.set) { S.settings[t.dataset.set] = t.checked; saveSettings(); updateChrome(); render({ keep: true }); }
});

/* ---------- Démarrage ---------- */
function onRemoteChange(docs) {
  applyDocs(docs);
  const typing = document.activeElement && document.activeElement.id === 'q';
  if (S.sheets.length) S.dirty = true;
  else if (typing) { const l = $('#ideasList'); if (l) { l.innerHTML = ideasListHtml(); hydrate(l); } }
  else render({ keep: true });
}
async function start(hot) {
  Object.assign(S.ui, (hot && hot.ui) || {});
  renderChrome();
  Voice.init();
  Ai.init();
  const r = await Store.init(onRemoteChange, () => toast('La synchronisation est interrompue.'));
  applyDocs(r.docs);
  S.mode = r.mode; S.ready = true;
  render();
  if (r.stale) toast('Synchronisation en cours…', { ms: 2500 });
  if (!self.claude && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
}
try { self.claude && self.claude.hot && self.claude.hot.snapshot && self.claude.hot.snapshot(() => ({ ui: { tab: S.ui.tab, occ: S.ui.occ, stat: S.ui.stat, pid: S.ui.pid, group: S.ui.group, q: S.ui.q } })); } catch (e) { }
if (self.claude && self.claude.hot && self.claude.hot.ready) self.claude.hot.ready(start);
else start((self.claude && self.claude.hot && self.claude.hot.data) || {});
