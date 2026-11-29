/* طقّة — نقل كشوف الطلاب من منصة مدرستي إلى طقّة
   يقرأ جداول الطلاب الظاهرة في الصفحة (الاسم، الهوية، الصف، الفصل)، ويجمع فصلًا بعد فصل في سلة على هذا الجهاز،
   ثم يرسلها إلى طقّة. لا يغيّر شيئًا في مدرستي. */
(() => {
  'use strict';
  if (window.__tqStudents) return;
  if (location.hostname !== 'schools.madrasati.sa' && !window.__stxAllowAnyHost) return;
  const TQ = 'https://tggah.com';
  const BASKET = 'tq_madrasati_rosters_v1';
  const T = x => String(x ?? '').replace(/\s+/g, ' ').trim();
  const norm = s => T(s).replace(/[ً-ْٰـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const vis = e => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
  const esc = s => T(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getB = () => { try { return JSON.parse(localStorage.getItem(BASKET) || '[]'); } catch (_) { return []; } };
  const setB = b => localStorage.setItem(BASKET, JSON.stringify(b));
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const ROLE = h => {
    const n = norm(h);
    if (/اسم الطالب|اسم الطالبه|^الاسم|^اسم$|الاسم الرباعي|الاسم الكامل/.test(n)) return 'name';
    if (/الهويه|السجل المدني|رقم الاقامه|رقم الطالب|اسم المستخدم|رقم السجل/.test(n)) return 'id';
    if (/^الصف|المرحله الدراسيه|الصف الدراسي/.test(n)) return 'grade';
    if (/الفصل|الشعبه/.test(n)) return 'class';
    return 'other';
  };

  // ===== قراءة الجداول =====
  function tables() {
    const out = [];
    document.querySelectorAll('table').forEach(t => {
      if (!vis(t) || t.closest('#tqStuPanel')) return;
      const rows = [...t.rows].filter(r => vis(r));
      if (rows.length < 2) return;
      let hi = rows.findIndex(r => [...r.cells].some(c => ROLE(c.innerText) === 'name'));
      if (hi < 0) return;
      const head = [...rows[hi].cells].map(c => T(c.innerText));
      const roles = head.map(ROLE);
      const ni = roles.indexOf('name'); if (ni < 0) return;
      const body = rows.slice(hi + 1).map(r => [...r.cells].map(c => T(c.innerText))).filter(v => v[ni] && v[ni].split(' ').length >= 2 && !/^\d+$/.test(v[ni]));
      if (body.length) out.push({ el: t, head, roles, body });
    });
    // بطاقات الطلاب (بدون جدول): عناصر تحتوي «اسم الطالب» بنمط متكرر
    if (!out.length) {
      const cards = [...document.querySelectorAll('.card, .student-card, li, .list-group-item')].filter(vis).map(e => T(e.innerText)).filter(t => t.length < 200);
      const names = cards.map(t => (t.match(/(?:اسم الطالب|الطالب)\s*:?\s*([؀-ۿ ]{8,80})/) || [])[1]).filter(Boolean);
      if (names.length >= 3) out.push({ el: null, head: ['اسم الطالب'], roles: ['name'], body: names.map(n => [T(n)]) });
    }
    return out;
  }
  // الصف والفصل من القوائم المختارة أو عنوان الصفحة
  function context() {
    let grade = '', cls = '', subject = '';
    document.querySelectorAll('select').forEach(s => {
      if (!vis(s) || s.selectedIndex < 0) return;
      const lab = norm((s.labels && s.labels[0] && s.labels[0].innerText) || s.getAttribute('aria-label') || s.name || s.id || (s.previousElementSibling && s.previousElementSibling.innerText) || '');
      const v = T(s.options[s.selectedIndex].text); if (!v || /^اختر|^الكل$/.test(v)) return;
      if (/صف|grade/i.test(lab) && !grade) grade = v;
      else if (/فصل|شعب|class/i.test(lab) && !cls) cls = v;
      else if (/ماده|subject/i.test(lab) && !subject) subject = v;
    });
    const txt = T(document.body.innerText).slice(0, 4000);
    if (!grade) { const m = txt.match(/(الصف\s+)?(الأول|الثاني|الثالث|الرابع|الخامس|السادس)\s+(الابتدائي|المتوسط|الثانوي)/); if (m) grade = m[2] + ' ' + m[3]; }
    if (!cls) { const m = txt.match(/(أول|ثاني|ثالث|رابع|خامس|سادس)\s+([أ-ي]|\d+)\b/); if (m) cls = m[0]; }
    return { grade, cls, subject };
  }

  // ===== صفحة «طلابي» (بطاقات + صفحات): نقرأ كل الصفحات مباشرة =====
  const isMyStudents = () => /MyStudents/i.test(location.pathname) || !!document.querySelector('.card-body h5.card-title');
  async function readMyStudents(say) {
    const u = new URL(location.href); const all = []; const seen = new Set();
    for (let pg = 1; pg <= 40; pg++) {
      u.searchParams.set('PageNumber', pg);
      say && say('قراءة الصفحة ' + pg + '…');
      let d;
      try { d = new DOMParser().parseFromString(await (await fetch(u.href, { credentials: 'include' })).text(), 'text/html'); } catch (_) { break; }
      let fresh = 0;
      d.querySelectorAll('.card-body').forEach(c => {
        const h = c.querySelector('h5.card-title'); if (!h) return;
        const f = {};
        c.querySelectorAll('li h6, li').forEach(x => { const m = T(x.textContent).match(/^([^:]{2,30}):\s*(.+)$/); if (m && !f[T(m[1])]) f[T(m[1])] = T(m[2]); });
        const name = T(h.textContent); const user = (f['الايميل'] || f['الإيميل'] || f['البريد الإلكتروني'] || '').split('@')[0];
        const key = name + '|' + user; if (!name || seen.has(key)) return;
        seen.add(key); fresh++;
        all.push({ name, user, cls: f['اسم الفصل'] || f['الفصل'] || '', status: f['حالة الطالب'] || '' });
      });
      if (!fresh) break;
    }
    return all;
  }
  const ORD = { 'اول': 'الأول', 'أول': 'الأول', 'ثاني': 'الثاني', 'ثالث': 'الثالث', 'رابع': 'الرابع', 'خامس': 'الخامس', 'سادس': 'السادس' };
  const gradeOf = (cls, stage) => { const m = T(cls).match(/^(أول|اول|ثاني|ثالث|رابع|خامس|سادس)/); return m ? ORD[m[1]] + ' ' + stage : ''; };
  async function openMy() {
    const p = ui();
    p.innerHTML = '<b>👥 كشوف الطلاب إلى طقّة</b><div id="tqsMsg" style="margin-top:6px">⏳ قراءة طلابك من كل الصفحات…</div>';
    const list = await readMyStudents(m => { const e = p.querySelector('#tqsMsg'); if (e) e.textContent = '⏳ ' + m; });
    const byCls = {}; list.forEach(s => (byCls[s.cls || 'بدون فصل'] = byCls[s.cls || 'بدون فصل'] || []).push(s));
    const stage = localStorage.getItem('tq_stage') || 'الابتدائي';
    p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:16px">👥 كشوف الطلاب إلى طقّة<button type="button" data-x="close" style="border:0;background:none;color:#fff;font-size:18px">✕</button></div>
      ${list.length ? `<div style="margin-top:6px">وجدت <b>${list.length}</b> طالبًا في <b>${Object.keys(byCls).length}</b> فصل:</div>
      <label style="display:block;margin-top:6px">المرحلة <select id="tqsStage" style="border-radius:8px;padding:4px;color:#1E0B3A">${['الابتدائي', 'المتوسط', 'الثانوي'].map(x => `<option ${x === stage ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div style="background:rgba(255,255,255,.08);border-radius:10px;padding:6px 10px;margin-top:8px;max-height:220px;overflow:auto;font-size:13px">${Object.entries(byCls).map(([c, a]) => `<b>${esc(c)}</b> (${a.length}): ${a.slice(0, 40).map(s => esc(s.name)).join('، ')}`).join('<br><br>')}</div>
      ${btn(['send', '📤 أرسل كل الكشوف إلى طقّة'], true)}` : '<div style="margin-top:6px">لم أجد طلابًا في صفحة «طلابي». تأكد أن الأسماء ظاهرة ثم أعد المحاولة.</div>'}`;
    p.querySelector('[data-x=close]').onclick = () => { p.style.display = 'none'; };
    const s = p.querySelector('[data-x=send]'); if (!s) return;
    s.onclick = () => {
      const st = p.querySelector('#tqsStage').value; localStorage.setItem('tq_stage', st);
      const sets = Object.entries(byCls).map(([c, a]) => ({ id: 'm' + Math.random().toString(36).slice(2, 9), type: 'roster', at: new Date().toISOString(), src: { title: 'مدرستي' },
        meta: { grade: gradeOf(c, st), cls: c, subject: '', period: '', school: '', title: 'كشف مدرستي' },
        cols: [{ label: 'اسم الطالب', role: 'name' }, { label: 'اسم المستخدم', role: 'id' }, { label: 'الصف', role: 'grade' }, { label: 'الفصل', role: 'class' }, { label: 'حالة الطالب', role: 'other' }],
        rows: a.map(x => [x.name, x.user, gradeOf(c, st), c, x.status]) }));
      send(sets, p);
    };
  }
  function send(sets, p) {
    const url = TQ + '/#tq_rosters=' + b64(JSON.stringify({ kind: 'taqa-noor', source: 'madrasati', datasets: sets }));
    if (window.__tqNative) { location.href = url; return; }
    const w = window.open(url, '_blank'); if (!w) { location.href = url; return; }
    p.innerHTML = '✓ أُرسلت الكشوف إلى طقّة — افتح تبويب طقّة الجديد.' + btn(['close', 'إغلاق']); p.querySelector('[data-x=close]').onclick = () => { p.style.display = 'none'; };
  }

  // ===== اللوحة =====
  let panel;
  function ui() {
    if (!panel) {
      panel = document.createElement('div'); panel.id = 'tqStuPanel'; panel.dir = 'rtl';
      panel.style.cssText = 'position:fixed;z-index:2147483647;left:12px;right:12px;top:12px;max-width:460px;margin:auto;background:#1E0B3A;color:#fff;border-radius:18px;padding:14px 16px;font:14px/1.7 system-ui,-apple-system,sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.4);max-height:85vh;overflow:auto';
      (document.body || document.documentElement).appendChild(panel);
    }
    panel.style.display = 'block';
    return panel;
  }
  const btn = (t, primary) => `<button type="button" data-x="${t[0]}" style="display:block;width:100%;margin-top:8px;border:0;border-radius:12px;padding:10px;font:700 14px system-ui,sans-serif;${primary ? 'background:#7C3AED;color:#fff' : 'background:#fff;color:#1E0B3A'}">${t[1]}</button>`;
  const inp = (id, v, ph) => `<input id="${id}" value="${esc(v)}" placeholder="${ph}" style="width:100%;margin-top:4px;padding:7px;border-radius:9px;border:0;font:inherit;color:#1E0B3A">`;

  function open() {
    if (isMyStudents()) return openMy();
    const p = ui(); const tabs = tables(); const ctx = context(); const bk = getB();
    const total = bk.reduce((n, d) => n + d.rows.length, 0);
    const t = tabs.sort((a, b) => b.body.length - a.body.length)[0];
    p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:16px">👥 كشوف الطلاب إلى طقّة<button type="button" data-x="close" style="border:0;background:none;color:#fff;font-size:18px">✕</button></div>
      ${t ? `<div style="margin-top:6px">وجدت <b>${t.body.length}</b> طالبًا في هذه الصفحة.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px"><label>الصف${inp('tqsG', ctx.grade, 'مثال: الثالث الابتدائي')}</label><label>الفصل${inp('tqsC', ctx.cls, 'مثال: ثالث أ')}</label></div>
        <div style="background:rgba(255,255,255,.08);border-radius:10px;padding:6px 10px;margin-top:8px;max-height:150px;overflow:auto;font-size:13px">${t.body.slice(0, 60).map((r, i) => (i + 1) + '. ' + esc(r[t.roles.indexOf('name')])).join('<br>')}${t.body.length > 60 ? '<br>…' : ''}</div>
        ${btn(['add', '➕ أضف هذا الفصل إلى السلة'], true)}`
        : '<div style="margin-top:6px">لم أجد قائمة طلاب في هذه الصفحة. افتح <b>«قائمة الطلاب»</b> من القائمة العلوية في مدرستي (صفحة «طلابي»)، ثم اضغط مفضلة طقّة ← «كشوف الطلاب إلى طقّة».</div>'}
      <div style="margin-top:10px;border-top:1px solid rgba(255,255,255,.15);padding-top:8px">في السلة: <b>${bk.length}</b> فصل • <b>${total}</b> طالب${bk.length ? '<br><small>' + bk.map(d => esc([d.meta.grade, d.meta.cls].filter(Boolean).join(' — ') || 'فصل') + ' (' + d.rows.length + ')').join('، ') + '</small>' : ''}</div>
      ${bk.length ? btn(['send', '📤 أرسل الكشوف إلى طقّة'], !t) + btn(['clear', '🗑 تفريغ السلة']) : ''}`;
    p.querySelector('[data-x=close]').onclick = () => { p.style.display = 'none'; };
    const q = s => p.querySelector('[data-x=' + s + ']');
    q('add') && (q('add').onclick = () => {
      const grade = T(p.querySelector('#tqsG').value), cls = T(p.querySelector('#tqsC').value);
      const keep = t.roles.map((r, i) => r !== 'other' ? i : -1).filter(i => i >= 0);
      const cols = keep.map(i => ({ label: t.head[i] || { name: 'اسم الطالب', id: 'الهوية', grade: 'الصف', class: 'الفصل' }[t.roles[i]], role: t.roles[i] === 'class' ? 'class' : t.roles[i] }));
      let rows = t.body.map(r => keep.map(i => r[i] || ''));
      if (!keep.some(i => t.roles[i] === 'grade') && grade) { cols.push({ label: 'الصف', role: 'grade' }); rows = rows.map(r => r.concat(grade)); }
      if (!keep.some(i => t.roles[i] === 'class') && cls) { cols.push({ label: 'الفصل', role: 'class' }); rows = rows.map(r => r.concat(cls)); }
      const d = { id: 'm' + Math.random().toString(36).slice(2, 9), type: 'roster', at: new Date().toISOString(), src: { title: 'مدرستي' }, meta: { grade, cls, subject: '', period: '', school: '', title: 'كشف مدرستي' }, cols, rows };
      const b = getB().filter(x => !(x.meta.grade === grade && x.meta.cls === cls && grade + cls));
      b.push(d); setB(b); open();
    });
    q('clear') && (q('clear').onclick = () => { if (confirm('تفريغ السلة؟')) { setB([]); open(); } });
    q('send') && (q('send').onclick = () => {
      const sets = getB(); setB([]); send(sets, p);
    });
  }

  window.__tqStudents = Object.freeze({ open, tables, context });
})();
