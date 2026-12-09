// Vazifalar — shaxsiy ticket tizimi. Hamma ma'lumot brauzerning localStorage'ida turadi.
(() => {
  const KEY = 'vazifalar.v1';
  const STATUSES = [
    { id: 'new', name: 'Yangi' },
    { id: 'progress', name: 'Qilinyapti' },
    { id: 'done', name: 'Bajarildi' },
  ];
  const PRIO = {
    high: { label: '🔴 Yuqori', rank: 0 },
    medium: { label: "🟡 O'rta", rank: 1 },
    low: { label: '🟢 Past', rank: 2 },
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------- Saqlash ----------
  let db = load();
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.tickets)) return d;
    } catch (_) {}
    return seed();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
  function seed() {
    const now = Date.now();
    const d = { seq: 3, tickets: [
      { id: 1, title: "Saytni ko'rib chiqish", status: 'new', priority: 'medium', due: '', tags: ['boshlash'],
        desc: "Bu namunaviy ticket. Ochib, holatini o'zgartiring yoki zametka qo'shing.\nKeraksiz bo'lsa — o'chirib tashlang.",
        notes: [{ t: now, text: 'Kartani sudrab boshqa ustunga tashlasangiz, holati o\'zgaradi.' }], created: now - 2000 },
      { id: 2, title: 'Haftalik rejani tuzish', status: 'progress', priority: 'high', due: isoDate(1), tags: ['reja'],
        desc: '', notes: [], created: now - 1000 },
      { id: 3, title: 'Birinchi ticketni yopish', status: 'done', priority: 'low', due: '', tags: [],
        desc: '', notes: [], created: now },
    ]};
    localStorage.setItem(KEY, JSON.stringify(d));
    return d;
  }

  // ---------- Holat ----------
  const ui = {
    view: localStorage.getItem('vazifalar.view') || 'board',
    status: 'all', q: '', prio: 'all', sort: 'created', openId: null,
  };

  // ---------- Yordamchilar ----------
  function isoDate(addDays = 0) {
    const d = new Date(); d.setDate(d.getDate() + addDays);
    return d.toISOString().slice(0, 10);
  }
  const code = (id) => 'T-' + String(id).padStart(3, '0');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
  function fmtDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return `${d}-${MONTHS[m - 1]}` + (y !== new Date().getFullYear() ? ` ${y}` : '');
  }
  function fmtTime(ts) {
    const d = new Date(ts);
    const hm = d.toTimeString().slice(0, 5);
    return `${d.getDate()}-${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${hm}`;
  }
  function dueInfo(t) {
    if (!t.due) return null;
    const today = isoDate();
    if (t.status !== 'done' && t.due < today) return { cls: 'over', text: '⚠ ' + fmtDate(t.due) };
    if (t.status !== 'done' && t.due <= isoDate(2)) return { cls: 'soon', text: '⏰ ' + (t.due === today ? 'Bugun' : fmtDate(t.due)) };
    return { cls: '', text: '📅 ' + fmtDate(t.due) };
  }
  const isOverdue = (t) => t.due && t.status !== 'done' && t.due < isoDate();
  const find = (id) => db.tickets.find((t) => t.id === id);

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800);
  }

  function filtered() {
    const q = ui.q.trim().toLowerCase();
    let list = db.tickets.filter((t) =>
      (ui.prio === 'all' || t.priority === ui.prio) &&
      (!q || [t.title, t.desc, code(t.id), ...(t.tags || []), ...t.notes.map((n) => n.text)].join(' ').toLowerCase().includes(q))
    );
    const by = {
      created: (a, b) => b.created - a.created,
      due: (a, b) => (a.due || '9999') .localeCompare(b.due || '9999'),
      priority: (a, b) => PRIO[a.priority].rank - PRIO[b.priority].rank || b.created - a.created,
    }[ui.sort];
    return list.sort(by);
  }

  // ---------- Chizish ----------
  function render() {
    renderStats();
    const list = filtered();
    $('#boardView').hidden = ui.view !== 'board';
    $('#listView').hidden = ui.view !== 'list';
    $('#crumbView').textContent = ui.view === 'board' ? 'Doska' : "Ro'yxat";
    $$('.view-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === ui.view));
    $$('.status-filter').forEach((b) => b.classList.toggle('active', b.dataset.status === ui.status));
    ui.view === 'board' ? renderBoard(list) : renderList(list);
  }

  function renderStats() {
    const all = db.tickets;
    const c = (s) => all.filter((t) => t.status === s).length;
    const done = c('done');
    $('#cAll').textContent = all.length;
    $('#cNew').textContent = c('new');
    $('#cProgress').textContent = c('progress');
    $('#cDone').textContent = done;
    $('#sTotal').textContent = all.length;
    $('#sProgress').textContent = c('progress');
    $('#sOverdue').textContent = all.filter(isOverdue).length;
    const pct = all.length ? Math.round((done / all.length) * 100) : 0;
    $('#sPct').textContent = pct + '%';
    $('#sBar').style.width = pct + '%';

    const open = all.length - done;
    const h = new Date().getHours();
    const hi = h < 6 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech';
    $('#greeting').textContent = open
      ? `${hi}. Hozir ${open} ta ochiq vazifa bor${all.filter(isOverdue).length ? ', ulardan ba\'zilarining muddati o\'tib ketgan' : ''}.`
      : `${hi}. Hamma vazifa bajarilgan — zo'r!`;
  }

  function cardHTML(t) {
    const d = dueInfo(t);
    return `<div class="card" draggable="true" data-id="${t.id}">
      <div class="card-id">${code(t.id)}</div>
      <div class="card-title">${esc(t.title || 'Nomsiz ticket')}</div>
      <div class="card-meta">
        <span>${PRIO[t.priority].label.split(' ')[0]}</span>
        ${d ? `<span class="due ${d.cls}">${d.text}</span>` : ''}
        ${(t.tags || []).map((g) => `<span class="tag">${esc(g)}</span>`).join('')}
        ${t.notes.length ? `<span>💬 ${t.notes.length}</span>` : ''}
      </div>
    </div>`;
  }

  function renderBoard(list) {
    const cols = ui.status === 'all' ? STATUSES : STATUSES.filter((s) => s.id === ui.status);
    $('#boardView').style.gridTemplateColumns = cols.length === 1 ? 'minmax(260px, 420px)' : '';
    $('#boardView').innerHTML = cols.map((s) => {
      const items = list.filter((t) => t.status === s.id);
      return `<div class="col ${s.id}" data-status="${s.id}">
        <div class="col-head">
          <span class="pill ${s.id}">${s.name}</span>
          <span class="col-count">${items.length}</span>
          <button class="col-add" data-add="${s.id}" title="Shu ustunga qo'shish">＋</button>
        </div>
        ${items.map(cardHTML).join('') || '<div class="empty">Bo\'sh</div>'}
      </div>`;
    }).join('');
  }

  function renderList(list) {
    if (ui.status !== 'all') list = list.filter((t) => t.status === ui.status);
    if (!list.length) { $('#listView').innerHTML = '<div class="empty">Hech narsa topilmadi</div>'; return; }
    $('#listView').innerHTML = `<table>
      <thead><tr><th>ID</th><th>Nomi</th><th>Holat</th><th class="hide-m">Muhimlik</th><th class="hide-m">Muddat</th><th class="hide-m">💬</th></tr></thead>
      <tbody>${list.map((t) => {
        const d = dueInfo(t);
        const s = STATUSES.find((x) => x.id === t.status);
        return `<tr class="row ${t.status === 'done' ? 'done-row' : ''}" data-id="${t.id}">
          <td class="muted">${code(t.id)}</td>
          <td class="t-title">${esc(t.title || 'Nomsiz ticket')}</td>
          <td><span class="pill ${s.id}">${s.name}</span></td>
          <td class="hide-m">${PRIO[t.priority].label}</td>
          <td class="hide-m">${d ? `<span class="due ${d.cls}">${d.text}</span>` : '<span class="muted">—</span>'}</td>
          <td class="hide-m muted">${t.notes.length || ''}</td>
        </tr>`;
      }).join('')}</tbody></table>`;
  }

  // ---------- Ticket oynasi ----------
  function createTicket(status = 'new') {
    const t = { id: ++db.seq, title: '', status, priority: 'medium', due: '', tags: [], desc: '', notes: [], created: Date.now() };
    db.tickets.push(t); save(); render(); openTicket(t.id);
    setTimeout(() => $('#pTitle').focus(), 50);
  }

  function openTicket(id) {
    const t = find(id); if (!t) return;
    ui.openId = id;
    $('#pId').textContent = code(t.id);
    $('#pTitle').value = t.title;
    $('#pDue').value = t.due;
    $('#pTags').value = (t.tags || []).join(', ');
    $('#pDesc').value = t.desc;
    $('#pCreated').textContent = fmtTime(t.created);
    $('#pNote').value = '';
    setSeg('#pStatus', t.status);
    setSeg('#pPrio', t.priority);
    renderNotes(t);
    $('#overlay').hidden = false;
    history.replaceState(null, '', '#' + code(t.id));
  }

  function closeTicket() {
    const t = find(ui.openId);
    // butunlay bo'sh qoldirilgan yangi ticketni saqlamaymiz
    if (t && !t.title.trim() && !t.desc.trim() && !t.notes.length) {
      db.tickets = db.tickets.filter((x) => x !== t); save();
    }
    ui.openId = null;
    $('#overlay').hidden = true;
    history.replaceState(null, '', location.pathname);
    render();
  }

  function setSeg(sel, v) { $$(sel + ' button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }

  function renderNotes(t) {
    $('#pNoteCount').textContent = t.notes.length ? `· ${t.notes.length}` : '';
    $('#pNotes').innerHTML = t.notes.length
      ? [...t.notes].reverse().map((n) => `<div class="note">
          <div class="note-time">${fmtTime(n.t)}</div>
          <div class="note-text">${esc(n.text)}</div>
          <button class="note-del" data-t="${n.t}" title="O'chirish">✕</button>
        </div>`).join('')
      : '<div class="empty">Hali zametka yo\'q</div>';
  }

  function update(fn) {
    const t = find(ui.openId); if (!t) return;
    fn(t); save(); renderStats();
  }

  function addNote() {
    const text = $('#pNote').value.trim(); if (!text) return;
    update((t) => t.notes.push({ t: Date.now(), text }));
    $('#pNote').value = '';
    renderNotes(find(ui.openId));
    toast("Zametka qo'shildi");
  }

  // ---------- Hodisalar ----------
  $('#pTitle').addEventListener('input', (e) => update((t) => (t.title = e.target.value)));
  $('#pDesc').addEventListener('input', (e) => update((t) => (t.desc = e.target.value)));
  $('#pDue').addEventListener('change', (e) => update((t) => (t.due = e.target.value)));
  $('#pTags').addEventListener('input', (e) => update((t) => (t.tags = e.target.value.split(',').map((s) => s.trim()).filter(Boolean))));
  $('#pStatus').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v) return;
    update((t) => (t.status = v)); setSeg('#pStatus', v);
    if (v === 'done') toast('Barakalla, bitta kam! ✓');
  });
  $('#pPrio').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v) return;
    update((t) => (t.priority = v)); setSeg('#pPrio', v);
  });
  $('#pNoteBtn').addEventListener('click', addNote);
  $('#pNote').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addNote(); });
  $('#pNotes').addEventListener('click', (e) => {
    const b = e.target.closest('.note-del'); if (!b) return;
    update((t) => (t.notes = t.notes.filter((n) => n.t !== Number(b.dataset.t))));
    renderNotes(find(ui.openId));
  });
  $('#pDelete').addEventListener('click', () => {
    const t = find(ui.openId);
    if (!t || !confirm(`${code(t.id)} "${t.title || 'Nomsiz'}" o'chirilsinmi?`)) return;
    db.tickets = db.tickets.filter((x) => x !== t); save();
    ui.openId = null; closeTicket(); toast("Ticket o'chirildi");
  });
  $('#pClose').addEventListener('click', closeTicket);
  $('#overlay').addEventListener('mousedown', (e) => { if (e.target.id === 'overlay') closeTicket(); });

  // kartalar va ro'yxat
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) return createTicket(add.dataset.add);
    const card = e.target.closest('.card, tr.row');
    if (card) openTicket(Number(card.dataset.id));
  });

  // drag & drop
  let dragId = null;
  document.addEventListener('dragstart', (e) => {
    const c = e.target.closest('.card'); if (!c) return;
    dragId = Number(c.dataset.id); c.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragend', () => { dragId = null; $$('.dragging, .drag-over').forEach((x) => x.classList.remove('dragging', 'drag-over')); });
  document.addEventListener('dragover', (e) => {
    const col = e.target.closest('.col'); if (!col || dragId == null) return;
    e.preventDefault();
    $$('.drag-over').forEach((x) => x !== col && x.classList.remove('drag-over'));
    col.classList.add('drag-over');
  });
  document.addEventListener('drop', (e) => {
    const col = e.target.closest('.col'); if (!col || dragId == null) return;
    e.preventDefault();
    const t = find(dragId);
    if (t && t.status !== col.dataset.status) {
      t.status = col.dataset.status; save(); render();
      toast(`${code(t.id)} → ${STATUSES.find((s) => s.id === t.status).name}`);
    }
  });

  // sidebar
  $$('.view-btn').forEach((b) => b.addEventListener('click', () => {
    ui.view = b.dataset.view; localStorage.setItem('vazifalar.view', ui.view); render(); $('#sidebar').classList.remove('open');
  }));
  $$('.status-filter').forEach((b) => b.addEventListener('click', () => { ui.status = b.dataset.status; render(); $('#sidebar').classList.remove('open'); }));
  $('#sideNew').addEventListener('click', () => createTicket());
  $('#newBtn').addEventListener('click', () => createTicket());
  $('#sideSearch').addEventListener('click', () => { $('#sidebar').classList.remove('open'); $('#search').focus(); });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  $('#search').addEventListener('input', (e) => { ui.q = e.target.value; render(); });
  $('#prioFilter').addEventListener('change', (e) => { ui.prio = e.target.value; render(); });
  $('#sortBy').addEventListener('change', (e) => { ui.sort = e.target.value; render(); });

  // mavzu
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    $('#themeBtn').lastChild.textContent = t === 'dark' ? ' Kunduzgi rejim' : ' Tungi rejim';
  }
  const savedTheme = localStorage.getItem('vazifalar.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);
  $('#themeBtn').addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('vazifalar.theme', t); applyTheme(t);
  });

  // zaxira
  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vazifalar-${isoDate()}.json`;
    a.click(); URL.revokeObjectURL(a.href);
    toast('Zaxira fayli yuklab olindi');
  });
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.tickets)) throw new Error();
      if (!confirm(`${d.tickets.length} ta ticket tiklanadi, hozirgilari almashtiriladi. Davom etamizmi?`)) return;
      db = { seq: d.seq || Math.max(0, ...d.tickets.map((t) => t.id)), tickets: d.tickets };
      save(); render(); toast('Zaxiradan tiklandi');
    } catch (_) { alert("Fayl noto'g'ri formatda"); }
    e.target.value = '';
  });

  // klaviatura
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === 'Escape') {
      if (!$('#overlay').hidden) closeTicket();
      else if (typing) document.activeElement.blur();
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !$('#overlay').hidden) return;
    if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') { e.preventDefault(); createTicket(); }
    if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
  });

  // boshqa tabda o'zgarsa — yangilash
  window.addEventListener('storage', (e) => { if (e.key === KEY) { db = load(); render(); } });

  render();
  // URL'da #T-005 bo'lsa — o'sha ticketni ochamiz
  const m = location.hash.match(/^#T-(\d+)$/);
  if (m && find(Number(m[1]))) openTicket(Number(m[1]));
})();
