// Vazifalar — shaxsiy ticket tizimi. Hamma ma'lumot brauzerning localStorage'ida turadi.
(() => {
  const KEY = 'vazifalar.v1';
  const STATUSES = [
    { id: 'new', name: 'Yangi', emo: '🆕' },
    { id: 'progress', name: 'Qilinyapti', emo: '⏳' },
    { id: 'done', name: 'Bajarildi', emo: '✅' },
  ];
  const PRIO = {
    high: { label: 'Yuqori', emo: '🔴', rank: 0 },
    medium: { label: "O'rta", emo: '🟡', rank: 1 },
    low: { label: 'Past', emo: '🟢', rank: 2 },
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------- iPhone (Apple) emojilari ----------
  // Matndagi har bir emojini Apple uslubidagi rasmga almashtiramiz.
  const EMOJI_CDN = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/';
  const EMOJI_RE = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*)/gu;
  const EMOJI_HAS = new RegExp(EMOJI_RE.source, 'u'); // global emas — test() holat saqlamaydi
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT)$/;
  const emojiName = (s) => [...s].map((c) => c.codePointAt(0).toString(16)).join('-');
  function emojiImg(ch) {
    const img = document.createElement('img');
    img.className = 'emo'; img.alt = ch; img.draggable = false; img.decoding = 'async';
    const name = emojiName(ch);
    img.src = EMOJI_CDN + name + '.png';
    img.onerror = () => {
      // ba'zi fayllar nomida FE0F bor, ba'zilarida yo'q — ikkinchisini sinab ko'ramiz
      if (img.dataset.retry) { img.replaceWith(document.createTextNode(ch)); return; }
      img.dataset.retry = 1;
      img.src = EMOJI_CDN + (name.includes('-fe0f') ? name.replace(/-fe0f/g, '') : name + '-fe0f') + '.png';
    };
    return img;
  }
  function emojify(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (SKIP.test(n.parentNode.nodeName) || !EMOJI_HAS.test(n.nodeValue)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const frag = document.createDocumentFragment(); let last = 0;
      node.nodeValue.replace(EMOJI_RE, (m, i) => {
        if (i > last) frag.append(node.nodeValue.slice(last, i));
        frag.append(emojiImg(m)); last = i + m.length; return m;
      });
      if (last < node.nodeValue.length) frag.append(node.nodeValue.slice(last));
      node.replaceWith(frag);
    }
  }

  // ---------- Saqlash ----------
  let db = load();
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.tickets)) return d;
    } catch (_) {}
    return seed();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (_) { toast("⚠️ Saqlab bo'lmadi: brauzer xotirasi to'lgan yoki yopiq"); }
  }
  function seed() {
    const now = Date.now();
    const d = { seq: 3, tickets: [
      { id: 1, title: "Saytni ko'rib chiqish", status: 'new', priority: 'medium', due: '', tags: ['boshlash'],
        desc: "Bu namunaviy ticket. Ochib, holatini o'zgartiring yoki zametka qo'shing.\nKeraksiz bo'lsa — o'chirib tashlang.",
        notes: [{ t: now, text: "Kartani sudrab boshqa ustunga tashlasangiz, holati o'zgaradi 👌" }], created: now - 2000 },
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
    status: 'all', q: '', prio: 'all', sort: 'created', openId: null, isNew: false,
  };

  // ---------- Yordamchilar ----------
  function isoDate(addDays = 0) {
    const d = new Date(); d.setDate(d.getDate() + addDays);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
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
    return `${d.getDate()}-${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${d.toTimeString().slice(0, 5)}`;
  }
  function dueInfo(t) {
    if (!t.due) return null;
    const today = isoDate();
    if (t.status !== 'done' && t.due < today) return { cls: 'over', text: '🚨 ' + fmtDate(t.due) };
    if (t.status !== 'done' && t.due === today) return { cls: 'soon', text: '⏰ Bugun' };
    if (t.status !== 'done' && t.due === isoDate(1)) return { cls: 'soon', text: '⏰ Ertaga' };
    return { cls: '', text: '📅 ' + fmtDate(t.due) };
  }
  const isOverdue = (t) => t.due && t.status !== 'done' && t.due < isoDate();
  const find = (id) => db.tickets.find((t) => t.id === id);
  const statusOf = (id) => STATUSES.find((s) => s.id === id);

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; emojify(el); el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2000);
  }
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  function filtered() {
    const q = ui.q.trim().toLowerCase();
    const list = db.tickets.filter((t) =>
      (ui.prio === 'all' || t.priority === ui.prio) &&
      (!q || [t.title, t.desc, code(t.id), ...(t.tags || []), ...t.notes.map((n) => n.text)].join(' ').toLowerCase().includes(q))
    );
    const by = {
      created: (a, b) => b.created - a.created,
      due: (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.created - a.created,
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
    emojify($(ui.view === 'board' ? '#boardView' : '#listView'));
    emojify($('#greeting'));
  }

  function renderStats() {
    const all = db.tickets;
    const c = (s) => all.filter((t) => t.status === s).length;
    const done = c('done'), over = all.filter(isOverdue).length;
    $('#cAll').textContent = all.length;
    $('#cNew').textContent = c('new');
    $('#cProgress').textContent = c('progress');
    $('#cDone').textContent = done;
    $('#sTotal').textContent = all.length;
    $('#sProgress').textContent = c('progress');
    $('#sOverdue').textContent = over;
    const pct = all.length ? Math.round((done / all.length) * 100) : 0;
    $('#sPct').textContent = pct + '%';
    $('#sBar').style.width = pct + '%';

    const open = all.length - done;
    const h = new Date().getHours();
    const hi = h < 6 ? 'Xayrli tun 🌙' : h < 12 ? 'Xayrli tong ☀️' : h < 18 ? 'Xayrli kun 👋' : 'Xayrli kech 🌆';
    $('#greeting').textContent = !all.length
      ? `${hi} Hali ticket yo'q — "Yangi ticket" tugmasini bosib boshlang.`
      : open
        ? `${hi} Hozir ${open} ta ochiq vazifa bor${over ? `, ${over} tasining muddati o'tib ketgan` : ''}.`
        : `${hi} Hamma vazifa bajarilgan — zo'r! 🎉`;
  }

  function cardHTML(t) {
    const d = dueInfo(t);
    const done = t.status === 'done';
    return `<div class="card prio-${t.priority}" draggable="true" data-id="${t.id}">
      <button class="check ${done ? 'on' : ''}" data-check="${t.id}" title="${done ? 'Qayta ochish' : 'Bajarildi deb belgilash'}" aria-label="Bajarildi"></button>
      <div class="card-body">
        <div class="card-id">${code(t.id)} <span class="prio-dot" title="${PRIO[t.priority].label}">${PRIO[t.priority].emo}</span></div>
        <div class="card-title">${esc(t.title || 'Nomsiz ticket')}</div>
        <div class="card-meta">
          ${d ? `<span class="due ${d.cls}">${d.text}</span>` : ''}
          ${(t.tags || []).map((g) => `<span class="tag">${esc(g)}</span>`).join('')}
          ${t.notes.length ? `<span class="nc">💬 ${t.notes.length}</span>` : ''}
        </div>
      </div>
      ${t.status !== 'done' ? `<button class="next" data-next="${t.id}" title="Keyingi holatga o'tkazish" aria-label="Keyingi holat">→</button>` : ''}
    </div>`;
  }

  function renderBoard(list) {
    const cols = ui.status === 'all' ? STATUSES : STATUSES.filter((s) => s.id === ui.status);
    $('#boardView').classList.toggle('single', cols.length === 1);
    $('#boardView').innerHTML = cols.map((s) => {
      const items = list.filter((t) => t.status === s.id);
      return `<div class="col ${s.id}" data-status="${s.id}">
        <div class="col-head">
          <span class="pill ${s.id}">${s.emo} ${s.name}</span>
          <span class="col-count">${items.length}</span>
          <button class="col-add" data-add="${s.id}" title="Shu ustunga ticket qo'shish" aria-label="Qo'shish">＋</button>
        </div>
        ${items.map(cardHTML).join('') || `<div class="empty">${ui.q || ui.prio !== 'all' ? 'Mos ticket yo\'q' : 'Bo\'sh'}</div>`}
        <button class="col-new" data-add="${s.id}">＋ Yangi</button>
      </div>`;
    }).join('');
  }

  function renderList(list) {
    if (ui.status !== 'all') list = list.filter((t) => t.status === ui.status);
    if (!list.length) { $('#listView').innerHTML = '<div class="empty big">🔎 Hech narsa topilmadi</div>'; return; }
    $('#listView').innerHTML = `<table>
      <thead><tr><th></th><th>ID</th><th>Nomi</th><th>Holat</th><th class="hide-m">Muhimlik</th><th class="hide-m">Muddat</th><th class="hide-m">💬</th></tr></thead>
      <tbody>${list.map((t) => {
        const d = dueInfo(t), s = statusOf(t.status);
        return `<tr class="row ${t.status === 'done' ? 'done-row' : ''}" data-id="${t.id}">
          <td class="td-check"><button class="check ${t.status === 'done' ? 'on' : ''}" data-check="${t.id}" aria-label="Bajarildi"></button></td>
          <td class="muted nowrap">${code(t.id)}</td>
          <td class="t-title">${esc(t.title || 'Nomsiz ticket')}</td>
          <td><span class="pill ${s.id}">${s.emo} ${s.name}</span></td>
          <td class="hide-m nowrap">${PRIO[t.priority].emo} ${PRIO[t.priority].label}</td>
          <td class="hide-m nowrap">${d ? `<span class="due ${d.cls}">${d.text}</span>` : '<span class="muted">—</span>'}</td>
          <td class="hide-m muted">${t.notes.length || ''}</td>
        </tr>`;
      }).join('')}</tbody></table>`;
  }

  function setStatus(t, v) {
    if (!t || t.status === v) return;
    t.status = v; save(); render();
    toast(v === 'done' ? `🎉 ${code(t.id)} bajarildi!` : `${code(t.id)} → ${statusOf(v).emo} ${statusOf(v).name}`);
  }

  // ---------- Ticket oynasi ----------
  function createTicket(status = 'new') {
    if (ui.openId) closeTicket(true);
    const t = { id: ++db.seq, title: '', status, priority: 'medium', due: '', tags: [], desc: '', notes: [], created: Date.now() };
    db.tickets.push(t); save();
    ui.isNew = true;
    openTicket(t.id);
    $('#pTitle').focus();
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
    $('#savedHint').textContent = "O'zgarishlar avtomatik saqlanadi";
    setSeg('#pStatus', t.status);
    setSeg('#pPrio', t.priority);
    renderNotes(t);
    $('#overlay').hidden = false;
    document.body.classList.add('locked');
    $('#peek').scrollTop = 0;
    history.replaceState(null, '', '#' + code(t.id));
  }

  const isEmpty = (t) => !t.title.trim() && !t.desc.trim() && !t.notes.length;

  function closeTicket(silent) {
    const t = find(ui.openId);
    if (t && isEmpty(t)) {
      // butunlay bo'sh qoldirilgan ticketni saqlamaymiz
      db.tickets = db.tickets.filter((x) => x !== t); save();
      if (ui.isNew && !silent) toast("Bo'sh ticket saqlanmadi");
    }
    ui.openId = null; ui.isNew = false;
    if ($('#overlay').contains(document.activeElement)) document.activeElement.blur();
    $('#overlay').hidden = true;
    document.body.classList.remove('locked');
    history.replaceState(null, '', location.pathname + location.search);
    render();
  }

  function saveAndClose() {
    const t = find(ui.openId); if (!t) return;
    if (!t.title.trim()) {
      shake($('#pTitle')); $('#pTitle').focus();
      toast('✏️ Avval ticket nomini yozing');
      return;
    }
    const wasNew = ui.isNew;
    closeTicket();
    toast(wasNew ? `✅ ${code(t.id)} qo'shildi` : `✅ ${code(t.id)} saqlandi`);
  }

  function setSeg(sel, v) { $$(sel + ' button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }

  function renderNotes(t) {
    $('#pNoteCount').textContent = t.notes.length ? `· ${t.notes.length}` : '';
    $('#pNotes').innerHTML = t.notes.length
      ? [...t.notes].reverse().map((n) => `<div class="note">
          <div class="note-time">🕒 ${fmtTime(n.t)}</div>
          <div class="note-text">${esc(n.text)}</div>
          <button class="note-del" data-t="${n.t}" title="Zametkani o'chirish" aria-label="O'chirish">✕</button>
        </div>`).join('')
      : '<div class="empty">Hali zametka yo\'q. Eslab qolish kerak bo\'lgan narsani yozib qo\'ying ✍️</div>';
    emojify($('#pNotes'));
  }

  let hintT;
  function update(fn) {
    const t = find(ui.openId); if (!t) return;
    fn(t); save(); render();
    $('#savedHint').textContent = '✓ Saqlandi';
    clearTimeout(hintT); hintT = setTimeout(() => ($('#savedHint').textContent = "O'zgarishlar avtomatik saqlanadi"), 1500);
  }

  function addNote() {
    const box = $('#pNote');
    const text = box.value.trim();
    if (!text) { shake(box); box.focus(); toast('✍️ Avval zametka matnini yozing'); return; }
    let stamp = Date.now();
    const t = find(ui.openId);
    while (t.notes.some((n) => n.t === stamp)) stamp++; // id takrorlanmasin
    update((x) => x.notes.push({ t: stamp, text }));
    box.value = '';
    renderNotes(t);
    toast("💬 Zametka qo'shildi");
  }

  // ---------- Hodisalar: oyna ----------
  $('#pTitle').addEventListener('input', (e) => update((t) => (t.title = e.target.value)));
  $('#pTitle').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#pDesc').focus(); } });
  $('#pDesc').addEventListener('input', (e) => update((t) => (t.desc = e.target.value)));
  $('#pDue').addEventListener('change', (e) => update((t) => (t.due = e.target.value)));
  $$('[data-due]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.due === '' ? '' : isoDate(Number(b.dataset.due));
    $('#pDue').value = v; update((t) => (t.due = v));
  }));
  $('#pTags').addEventListener('input', (e) => update((t) => (t.tags = e.target.value.split(',').map((s) => s.trim()).filter(Boolean))));
  $('#pStatus').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v) return;
    const t = find(ui.openId); if (!t || t.status === v) return;
    update((x) => (x.status = v)); setSeg('#pStatus', v);
    toast(v === 'done' ? '🎉 Barakalla, bitta kam!' : `${statusOf(v).emo} ${statusOf(v).name}`);
  });
  $('#pPrio').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v) return;
    update((t) => (t.priority = v)); setSeg('#pPrio', v);
  });
  $('#pNoteBtn').addEventListener('click', addNote);
  $('#pNote').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addNote(); } });
  $('#pNotes').addEventListener('click', (e) => {
    const b = e.target.closest('.note-del'); if (!b) return;
    update((t) => (t.notes = t.notes.filter((n) => n.t !== Number(b.dataset.t))));
    renderNotes(find(ui.openId));
    toast("Zametka o'chirildi");
  });
  $('#pDelete').addEventListener('click', () => {
    const t = find(ui.openId); if (!t) return;
    if (!isEmpty(t) && !confirm(`${code(t.id)} "${t.title || 'Nomsiz'}" o'chirilsinmi?`)) return;
    db.tickets = db.tickets.filter((x) => x !== t); save();
    closeTicket(true); toast(`🗑️ ${code(t.id)} o'chirildi`);
  });
  $('#pSave').addEventListener('click', saveAndClose);
  $('#pClose').addEventListener('click', () => closeTicket());
  $('#overlay').addEventListener('mousedown', (e) => { if (e.target.id === 'overlay') closeTicket(); });

  // ---------- Hodisalar: doska va ro'yxat ----------
  document.addEventListener('click', (e) => {
    const chk = e.target.closest('[data-check]');
    if (chk) { const t = find(Number(chk.dataset.check)); return setStatus(t, t.status === 'done' ? 'new' : 'done'); }
    const nxt = e.target.closest('[data-next]');
    if (nxt) { const t = find(Number(nxt.dataset.next)); return setStatus(t, t.status === 'new' ? 'progress' : 'done'); }
    const add = e.target.closest('[data-add]');
    if (add) return createTicket(add.dataset.add);
    const card = e.target.closest('.card, tr.row');
    if (card && !$('#overlay').contains(card)) openTicket(Number(card.dataset.id));
  });

  // drag & drop (kompyuterda)
  let dragId = null;
  document.addEventListener('dragstart', (e) => {
    const c = e.target.closest?.('.card'); if (!c) return;
    dragId = Number(c.dataset.id); c.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(dragId));
  });
  document.addEventListener('dragend', () => { dragId = null; $$('.dragging, .drag-over').forEach((x) => x.classList.remove('dragging', 'drag-over')); });
  document.addEventListener('dragover', (e) => {
    const col = e.target.closest?.('.col'); if (!col || dragId == null) return;
    e.preventDefault();
    $$('.drag-over').forEach((x) => x !== col && x.classList.remove('drag-over'));
    col.classList.add('drag-over');
  });
  document.addEventListener('drop', (e) => {
    const col = e.target.closest?.('.col'); if (!col || dragId == null) return;
    e.preventDefault();
    setStatus(find(dragId), col.dataset.status);
  });

  // ---------- Sidebar va toolbar ----------
  const closeSide = () => document.body.classList.remove('side-open');
  $$('.view-btn').forEach((b) => b.addEventListener('click', () => {
    ui.view = b.dataset.view; localStorage.setItem('vazifalar.view', ui.view); render(); closeSide();
  }));
  $$('.status-filter').forEach((b) => b.addEventListener('click', () => { ui.status = b.dataset.status; render(); closeSide(); }));
  $('#sideNew').addEventListener('click', () => { closeSide(); createTicket(); });
  $('#newBtn').addEventListener('click', () => createTicket());
  $('#sideSearch').addEventListener('click', () => { closeSide(); $('#search').focus(); });
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('side-open'));
  $('#sideBackdrop').addEventListener('click', closeSide);

  $('#search').addEventListener('input', (e) => { ui.q = e.target.value; render(); });
  $('#prioFilter').addEventListener('change', (e) => { ui.prio = e.target.value; render(); });
  $('#sortBy').addEventListener('change', (e) => { ui.sort = e.target.value; render(); });

  // ---------- Mavzu ----------
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    $('#themeTxt').textContent = t === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim';
    const ico = $('#themeIco'); ico.textContent = t === 'dark' ? '☀️' : '🌙'; emojify(ico);
    document.querySelector('meta[name="theme-color"]').content = t === 'dark' ? '#191919' : '#ffffff';
  }
  applyTheme(localStorage.getItem('vazifalar.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  $('#themeBtn').addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('vazifalar.theme', t); applyTheme(t); closeSide();
  });

  // ---------- Zaxira ----------
  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vazifalar-${isoDate()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`📤 ${db.tickets.length} ta ticket faylga saqlandi`);
    closeSide();
  });
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.tickets)) throw new Error('format');
      const tickets = d.tickets.filter((t) => t && Number.isFinite(t.id)).map((t) => ({
        id: t.id, title: String(t.title || ''), status: statusOf(t.status) ? t.status : 'new',
        priority: PRIO[t.priority] ? t.priority : 'medium', due: /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : '',
        tags: Array.isArray(t.tags) ? t.tags.map(String) : [], desc: String(t.desc || ''),
        notes: Array.isArray(t.notes) ? t.notes.filter((n) => n && n.text).map((n) => ({ t: Number(n.t) || Date.now(), text: String(n.text) })) : [],
        created: Number(t.created) || Date.now(),
      }));
      if (!confirm(`${tickets.length} ta ticket tiklanadi, hozirgi ${db.tickets.length} tasi almashtiriladi. Davom etamizmi?`)) return;
      db = { seq: Math.max(Number(d.seq) || 0, 0, ...tickets.map((t) => t.id)), tickets };
      save(); render(); closeSide(); toast(`📥 ${tickets.length} ta ticket tiklandi`);
    } catch (_) { alert("Bu fayl Vazifalar zaxirasiga o'xshamaydi."); }
    finally { e.target.value = ''; }
  });

  // ---------- Klaviatura ----------
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === 'Escape') {
      if (!$('#overlay').hidden) closeTicket();
      else if (document.body.classList.contains('side-open')) closeSide();
      else if (typing) document.activeElement.blur();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's' && !$('#overlay').hidden) { e.preventDefault(); saveAndClose(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !$('#overlay').hidden) return;
    if (['n', 'N', 'т', 'Т'].includes(e.key)) { e.preventDefault(); createTicket(); }
    if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
  });

  // boshqa tabda o'zgarsa — yangilash
  window.addEventListener('storage', (e) => { if (e.key === KEY) { db = load(); render(); } });

  // statik qismdagi emojilar
  emojify($('#sidebar')); emojify($('.page')); emojify($('#peek'));
  render();
  // URL'da #T-005 bo'lsa — o'sha ticketni ochamiz
  const m = location.hash.match(/^#T-(\d+)$/);
  if (m && find(Number(m[1]))) openTicket(Number(m[1]));
})();
