/* طقّة — التحضير الآلي في مدرستي
   في «الجدول الأسبوعي للمعلم»: زر يحضّر كل الحصص التي لم تُعدّ بعد.
   لكل حصة: يفتح «إعداد الدرس»، يختار الوحدة والدرس من مقرر مدرستي، يحدد الأهداف والمحتوى الرقمي،
   يكتب التهيئة والمفردات ومهارات التفكير والإغلاق وتعليمات المعلم، يحدد الاستراتيجيات والوسائل،
   يختار نشاطًا من بنك أنشطة مدرستي، ثم «حفظ وإنهاء» — بعد اعتماد المعلم لملخص الأسبوع مرة واحدة.
   الحالة محفوظة في هذا المتصفح فقط؛ لا خادم وسيط ولا كلمات مرور. */
(() => {
  'use strict';
  if (window.__tqAutopilot) { window.__tqAutopilot.tick(); return; }
  const KEY = 'tq_autopilot_v1', PROG = 'tq_autopilot_progress';
  const T = x => String(x ?? '').trim();
  const norm = s => T(s).replace(/[ً-ْٰـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[()«»"'.,،:؛\-]/g, ' ').replace(/\s+/g, ' ').trim();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => !!(e && (e.offsetParent || e.getClientRects().length));
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const ORD = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة'];
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const save = s => localStorage.setItem(KEY, JSON.stringify(s));
  const clear = () => localStorage.removeItem(KEY);
  const SETK = 'tq_autopilot_settings';
  const settings = () => { try { return JSON.parse(localStorage.getItem(SETK) || '{}'); } catch (_) { return {}; } };
  const setSettings = x => localStorage.setItem(SETK, JSON.stringify(x));
  const sk = s => norm(s).replace(/\s/g, '');
  const prog = () => { try { return JSON.parse(localStorage.getItem(PROG) || '{}'); } catch (_) { return {}; } };
  const setProg = p => localStorage.setItem(PROG, JSON.stringify(p));
  async function waitFor(fn, ms = 15000, step = 250) { const end = Date.now() + ms; while (Date.now() < end) { try { const v = fn(); if (v) return v; } catch (_) {} await sleep(step); } return null; }
  const $jq = el => (window.jQuery ? window.jQuery(el) : null);
  function fire(el) { ['input', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true }))); const j = $jq(el); if (j) j.trigger('change'); }
  function setText(id, v) {
    const el = [...document.querySelectorAll('#' + id)].find(vis) || document.getElementById(id);
    if (!el || !v) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(el, String(v).slice(0, el.maxLength > 0 ? el.maxLength : 5000)); fire(el); return true;
  }
  const labelOf = el => T((el.labels && el.labels[0] && el.labels[0].innerText) || (el.parentElement && el.parentElement.innerText) || '');
  function checkByLabels(name, labels) {
    const boxes = [...document.querySelectorAll(`input[type=checkbox][name="${name}"]`)].filter(vis);
    const done = [];
    for (const l of labels) { const b = boxes.find(x => norm(labelOf(x)) === norm(l)); if (b) { if (!b.checked) b.click(); done.push(l); } }
    return done;
  }

  // ===== لوحة الحالة =====
  let panel;
  function ui(html, buttons = []) {
    if (!panel) {
      panel = document.createElement('div'); panel.id = 'tqAutoPanel'; panel.dir = 'rtl';
      panel.style.cssText = 'position:fixed;z-index:2147483647;left:12px;right:12px;top:12px;max-width:460px;margin:auto;background:#1E0B3A;color:#fff;border-radius:18px;padding:14px 16px;font:15px/1.7 system-ui,-apple-system,sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.4);max-height:80vh;overflow:auto';
      (document.body || document.documentElement).appendChild(panel);
    }
    panel.style.display = 'block';
    panel.innerHTML = '<div style="font-weight:800;font-size:16px;margin-bottom:6px">⚡ طقّة — التحضير الآلي</div><div>' + html + '</div>';
    const bar = document.createElement('div');
    bar.style.cssText = 'position:sticky;bottom:-14px;margin:8px -16px -14px;padding:2px 16px 12px;background:#1E0B3A;border-radius:0 0 18px 18px';
    if (buttons.length) panel.appendChild(bar);
    for (const [txt, fn, primary] of buttons) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
      b.style.cssText = 'display:block;width:100%;margin-top:8px;border:0;border-radius:12px;padding:11px;font:700 15px system-ui,sans-serif;' + (primary ? 'background:#7C3AED;color:#fff' : 'background:#fff;color:#1E0B3A');
      b.onclick = fn; bar.appendChild(b);
    }
  }
  const esc = s => T(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ===== صفحة الجدول =====
  const isSchedule = () => /TeacherSchedule/i.test(location.pathname) || !!document.querySelector('.cs-lesson-card');
  const isLessonPage = () => /\/Teacher\/Lessons\//i.test(location.pathname) && !!document.getElementById('LessonForm');
  function cards() {
    return [...document.querySelectorAll('.cs-lesson-card')].filter(c => T(c.innerText)).map(c => {
      const td = c.closest('td'), tr = td && td.parentElement;
      const period = td ? [...tr.cells].indexOf(td) : 0;
      const lines = T(c.innerText).split('\n').map(T).filter(Boolean);
      const cls = lines.find(l => /^(أول|اول|ثاني|ثالث|رابع|خامس|سادس)/.test(l)) || '';
      const subject = lines.filter(l => l !== cls && !/رصد|حضور/.test(l)).join(' ');
      const sc = (c.querySelector('.schedule-card') || {}).className || '';
      const a = c.querySelector('a');
      return { el: c, id: (+c.dataset.day || 0) + '|' + period + '|' + norm(subject) + '|' + norm(cls), key: norm(subject) + '|' + norm(cls), day: +c.dataset.day || 0, period, subject, cls, pending: c.classList.contains('no-lesson') || /waiting|incomplete/.test(sc), done: /\bdone\b/.test(sc), href: a && /ManageLecture/.test(a.href) ? a.href : '' };
    });
  }
  const weekText = () => (document.body.innerText.match(/\d{4}\/\d{2}\/\d{2}\s*-\s*\d{4}\/\d{2}\/\d{2}/) || [''])[0].replace(/\s+/g, '');
  async function ensureWeek(st) {
    if (!st.week) return true;
    for (let k = 0; k < 10; k++) {
      const cur = weekText();
      if (cur === st.week) return true;
      const label = cur && cur < st.week ? 'الأسبوع التالي' : 'الأسبوع السابق';
      const a = [...document.querySelectorAll('a,button')].find(b => vis(b) && (T(b.innerText) === label || T(b.getAttribute('title')) === label || T(b.getAttribute('aria-label')) === label));
      if (!a) return false;
      a.click();
      await waitFor(() => weekText() && weekText() !== cur, 8000);
      await sleep(600);
    }
    return weekText() === st.week;
  }
  function pendingPlans() { try { const p = JSON.parse(localStorage.getItem('stx_taqa_transfer_pending') || 'null'); return p && Date.now() - p.at < 4 * 3600e3 ? p : null; } catch (_) { return null; } }
  function planFor(item) {
    const p = pendingPlans(); if (!p || !Array.isArray(p.plans)) return null;
    const sub = x => norm(x).split(' ').slice(0, 2).join(' ');
    const same = p.plans.filter(q => sub(q.subject) && norm(item.subject).includes(sub(q.subject)));
    return same.find(q => DAYS.indexOf(q.day) === item.day && (+q.period === item.period || !q.period)) || null;
  }
  // ===== آخر درس محضّر في مدرستي لكل مادة/فصل (يتزامن تلقائيًا بين الأجهزة لأنه من مدرستي نفسها) =====
  async function lessonTitleFrom(href, cls) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:10px;height:10px;opacity:0;bottom:0;left:0;pointer-events:none';
    f.src = href; document.body.appendChild(f);
    let title = '';
    for (let i = 0; i < 50 && !title; i++) {
      await sleep(300);
      try {
        const d = f.contentDocument; if (!d) continue;
        const h = [...d.querySelectorAll('h6')].map(e => T(e.textContent)).find(t => t && !/\d{4}\/\d{2}\/\d{2}/.test(t));
        if (h) title = cls && h.endsWith(cls) ? T(h.slice(0, -cls.length)) : h;
      } catch (_) { break; }
    }
    f.remove();
    return title;
  }
  async function scanHistory(keys, say) {
    const found = {}; const startWeekText = weekText();
    const want = new Set(keys);
    const take = () => {
      const done = cards().filter(c => c.done && c.href && want.has(c.key)).sort((a, b) => b.day - a.day || b.period - a.period);
      for (const c of done) if (want.has(c.key)) { found[c.key] = { href: c.href, cls: c.cls }; want.delete(c.key); }
    };
    take(); // حصص محضّرة في الأسبوع الحالي نفسه
    for (let w = 0; w < 6 && want.size; w++) {
      const cur = weekText();
      const prevBtn = [...document.querySelectorAll('a,button')].find(b => vis(b) && (T(b.getAttribute('title')) === 'الأسبوع السابق' || T(b.innerText) === 'الأسبوع السابق'));
      if (!prevBtn) break;
      prevBtn.click();
      await waitFor(() => weekText() && weekText() !== cur, 8000); await sleep(500);
      say && say('قراءة آخر الدروس المحضّرة في مدرستي… (الأسبوع ' + weekText() + ')');
      take();
    }
    await ensureWeek({ week: startWeekText });
    const out = {};
    for (const [k, v] of Object.entries(found)) { const t = await lessonTitleFrom(v.href, v.cls); if (t) out[k] = t; }
    return out;
  }
  function groupQueue(items) {
    const st = settings(); const per = st.perLesson || {};
    const bySub = {}; const out = [];
    for (const it of items) (bySub[it.key] = bySub[it.key] || []).push(it);
    for (const [k, arr] of Object.entries(bySub)) {
      const n = Math.max(1, Math.min(3, +per[k] || 1));
      for (let x = 0; x < arr.length; x += n) {
        const g = arr.slice(x, x + n);
        const pl = g.map(c => planFor(c)).find(Boolean) || null;
        out.push({ ids: g.map(c => c.id), slots: g.map(c => ({ day: c.day, period: c.period })), id: g[0].id, key: k, day: g[0].day, period: g[0].period, subject: g[0].subject, cls: g[0].cls, title: pl ? T(pl.title) : '', plan: pl, status: 'todo' });
      }
    }
    return out.sort((a, b) => a.day - b.day || a.period - b.period);
  }
  async function startWeek(dry) {
    const list = cards().filter(c => c.pending);
    if (!list.length) { ui('✓ لا توجد حصص بانتظار الإعداد في هذا الأسبوع.', [['إغلاق', () => panel.style.display = 'none']]); return; }
    const week = weekText(), home = location.href;
    const keys = [...new Set(list.map(c => c.key))];
    ui('قراءة آخر الدروس المحضّرة في مدرستي لتجنّب التكرار…');
    let last = {};
    try { last = await scanHistory(keys, m => ui(esc(m))); } catch (_) {}
    // مدرستي هي المرجع: آخر درس محضّر فيها يحدد الدرس التالي
    const p = prog();
    for (const [k, name] of Object.entries(last)) { if (!p[k] || sk(p[k].name) !== sk(name)) p[k] = { name, at: Date.now() }; }
    setProg(p);
    const fresh = cards().filter(c => c.pending);
    const show = () => {
      const queue = groupQueue(fresh);
      const subs = [...new Map(fresh.map(c => [c.key, c])).values()];
      const per = (settings().perLesson) || {};
      const subRows = subs.map(c => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0"><span style="flex:1"><b>${esc(c.subject)}</b> ${esc(c.cls)}<br><small>آخر درس محضّر: ${esc((prog()[c.key] || {}).name || '— (يبدأ من أول المقرر)')}</small></span><label style="white-space:nowrap">حصص لكل درس <select data-per="${esc(c.key)}" style="border-radius:8px;padding:3px">${[1, 2, 3].map(n => `<option ${(+per[c.key] || 1) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>`).join('');
      const rows = queue.map(q => `<li>${q.slots.map(s => esc(DAYS[s.day]) + ' ح' + s.period).join(' + ')}: <b>${esc(q.subject)}</b> ${esc(q.cls)}<br><small>${q.title ? 'الدرس: ' + esc(q.title) + ' (من تحضير طقّة)' : 'الدرس التالي بعد آخر درس محضّر'}</small></li>`).join('');
      ui(`<div style="background:rgba(255,255,255,.08);border-radius:12px;padding:8px 10px;margin:4px 0">${subRows}</div>سيُحضَّر <b>${queue.length}</b> درسًا لـ ${fresh.length} حصة ${dry ? '<b>(تجربة بدون حفظ)</b>' : 'وتُحفظ في مدرستي'}:<ol style="margin:6px 0;padding-inline-start:20px">${rows}</ol><small>لكل درس: الأهداف والمحتوى الرقمي والنصوص والاستراتيجيات والوسائل ونشاط من بنك مدرستي.</small>`, [
        [dry ? 'ابدأ التجربة' : '✅ اعتماد وبدء التحضير', () => { save({ v: 2, dry: !!dry, queue, i: 0, at: Date.now(), home, week }); run(); }, true],
        ...(dry ? [] : [['🧪 تجربة على أول درس بدون حفظ', () => { save({ v: 2, dry: true, queue: queue.slice(0, 1), i: 0, at: Date.now(), home, week }); run(); }]]),
        ['إلغاء', () => { panel.style.display = 'none'; }]
      ]);
      panel.querySelectorAll('select[data-per]').forEach(sel => sel.onchange = () => { const st = settings(); st.perLesson = st.perLesson || {}; st.perLesson[sel.dataset.per] = +sel.value; setSettings(st); show(); });
    };
    show();
  }
  async function onSchedule(st) {
    if (!(await ensureWeek(st))) { pause(st, 'لم أستطع الرجوع إلى أسبوع التحضير في الجدول. افتحه يدويًا ثم اضغط «متابعة».'); return; }
    // تحديث حالة العنصر السابق بعد الحفظ
    const prev = st.queue[st.i];
    if (prev && prev.status === 'saving') {
      const c = cards().find(x => x.id === prev.id);
      prev.status = c && !c.pending ? 'done' : (st.dry ? 'done' : 'check'); st.i++; save(st);
      if (!st.dry && prev.status === 'done' && prev.pickedName) { const p = prog(); p[prev.key] = Object.assign({}, p[prev.key], { name: prev.pickedName, at: Date.now() }); setProg(p); }
    }
    while (st.i < st.queue.length && st.queue[st.i].status === 'done') st.i++;
    if (st.i >= st.queue.length) {
      const done = st.queue.filter(q => q.status === 'done').length, chk = st.queue.filter(q => q.status === 'check');
      clear();
      ui(`✓ انتهى التحضير: <b>${done}</b> من ${st.queue.length} حصة.${chk.length ? '<br>تحقق من: ' + chk.map(q => esc(DAYS[q.day] + ' ح' + q.period + ' ' + q.subject)).join('، ') : ''}<br>راجع الحصص من الجدول.`, [['إغلاق', () => panel.style.display = 'none']]);
      return;
    }
    const it = st.queue[st.i];
    ui(`(${st.i + 1}/${st.queue.length}) فتح حصة ${esc(DAYS[it.day])} — ${esc(it.subject)}…`, [['⏹ إيقاف', () => { clear(); ui('أُوقف التحضير الآلي.'); }]]);
    const c = await waitFor(() => cards().find(x => x.id === it.id), 10000);
    if (!c) { it.status = 'check'; st.i++; save(st); return onSchedule(st); }
    if (!c.pending) { it.status = 'done'; st.i++; save(st); return onSchedule(st); }
    document.querySelectorAll('#cancel-lesson').forEach(b => vis(b) && b.click());
    await sleep(400);
    (c.el.querySelector('a') || c.el).click();
    // أكثر من حصة لنفس الدرس: نحدد بقية حصص المجموعة (مدرستي تسمح بتحضير درس واحد لعدة حصص من نفس المادة)
    for (const id of (it.ids || []).slice(1)) { await sleep(500); const o = cards().find(x => x.id === id); if (o && o.pending) (o.el.querySelector('a') || o.el).click(); }
    const btn = await waitFor(() => { const b = document.getElementById('create-lesson'); return vis(b) && b; }, 6000);
    if (!btn) { pause(st, 'لم يظهر زر «إعداد الدرس» بعد اختيار الحصة.'); return; }
    it.status = 'opening'; save(st);
    ui(`(${st.i + 1}/${st.queue.length}) فتح «إعداد الدرس» لحصة ${esc(it.subject)}…<br><small>إن كنت تستخدم مفضلة «طقّة» (سفاري/كروم بدون الإضافة): اضغطها مرة أخرى في الصفحة التالية للمتابعة.</small>`);
    await sleep(700);
    btn.click();
  }

  // ===== صفحة إعداد الدرس =====
  function visibleSelects(name) { return [...document.querySelectorAll(`#LessonForm select[name="${name}"]`)].filter(vis); }
  // ===== شجرة المقرر (قراءة فقط) — تدعم المستويات المتعددة (وحدة ← فصل ← درس) =====
  async function courseTree(doc, unitsSel) {
    const sid = ((doc || document).getElementById('hSchoolId') || {}).value || '';
    if (!sid) return null;
    const get = async id => { const r = await fetch('/Teacher/Lessons/DrawTreeToClassLesson?schoolId=' + encodeURIComponent(sid) + '&id=' + encodeURIComponent(id) + '&_=' + Date.now(), { credentials: 'include' }); const j = await r.json(); return Array.isArray(j && j.obj) ? j.obj : []; };
    const out = [];
    const walk = async (id, path, depth, unit) => {
      const items = await get(id);
      for (const x of items) {
        const np = path.concat(String(x.Id));
        if (/LESSON/i.test(x.CodeType || '')) out.push({ id: String(x.Id), name: T(x.Title), path: np, unit });
        else if (depth < 4) await walk(x.Id, np, depth + 1, unit);
      }
    };
    for (const o of [...unitsSel.options].slice(1)) { try { await walk(o.value, [String(o.value)], 1, T(o.text)); } catch (_) { return null; } }
    return out.length ? out : null;
  }
  async function openPath() {
    const path = await waitFor(() => { const s = visibleSelects('SelectedUnitId')[0]; return s && s.options.length > 1 && s; });
    if (!path) throw Error('لم تظهر قائمة «المسار التعليمي».');
    if (path.selectedIndex < 1) { path.selectedIndex = 1; fire(path); }
    const units = await waitFor(() => { const s = visibleSelects('SelectedTrees_2')[0]; return s && s.options.length > 1 && s; });
    if (!units) throw Error('لم تظهر قائمة الوحدات.');
    return units;
  }
  // اختيار درس بمساره الكامل في القوائم المتتالية، والدرس وحده في القائمة الأخيرة
  async function selectByPath(target) {
    const vals = target.path;
    for (let k = 0; k < vals.length; k++) {
      const name = 'SelectedTrees_' + (k + 2);
      const s = await waitFor(() => { const x = visibleSelects(name)[0]; return x && [...x.options].some(o => String(o.value) === vals[k]) && x; }, 10000);
      if (!s) throw Error('تعذر اختيار «' + target.name + '» في قوائم مدرستي.');
      if (k < vals.length - 1) { if (String(s.value) !== vals[k]) { s.value = vals[k]; fire(s); } }
      else {
        [...s.options].forEach(o => { o.selected = String(o.value) === vals[k]; }); fire(s);
        await sleep(400);
        const chosen = [...s.selectedOptions].map(o => String(o.value));
        if (chosen.length !== 1 || chosen[0] !== vals[k]) throw Error('اختيار الدرس لم يثبت كما يجب، أوقفت قبل أي حفظ.');
      }
    }
  }
  const matchLesson = (name, list) => { const w = sk(name); if (!w) return -1; let k = list.findIndex(x => sk(x.name) === w); if (k < 0) k = list.findIndex(x => { const n = sk(x.name); return n && (n.includes(w) || w.includes(n)); }); return k; };
  async function chooseLesson(it) {
    const units = await openPath();
    const all = await courseTree(document, units);
    if (!all) throw Error('تعذرت قراءة دروس المقرر من مدرستي.');
    const key = it.key || (norm(it.subject) + '|' + norm(it.cls));
    const p = prog()[key] || null;
    let k = -1;
    if (it.lessonId) k = all.findIndex(x => x.id === String(it.lessonId));   // ٠) الدرس المختار في لوحة التحضير
    if (k < 0 && it.title) k = matchLesson(it.title, all);                    // ١) درس طقّة
    if (k < 0 && p && p.name) { const a = matchLesson(p.name, all); k = a >= 0 ? a + 1 : -1; } // ٢) بعد آخر درس محضّر
    if (k < 0) k = 0;
    if (k >= all.length) throw Error('انتهت دروس المقرر لهذه المادة.');
    const target = all[k];
    await selectByPath(target);
    return { l: k, id: target.id, name: target.name };
  }
  async function backToForm() {
    const back = [...document.querySelectorAll('button')].find(b => vis(b) && T(b.innerText) === 'عودة');
    if (back) { back.click(); await sleep(700); }
  }
  async function pickFromBank(label) {
    const open = [...document.querySelectorAll('#LessonForm button, #LessonForm a, button, a')].find(b => vis(b) && T(b.innerText) === label);
    if (!open) return false;
    open.click();
    const sel = await waitFor(() => {
      const s = [...document.querySelectorAll('a,button')].find(b => vis(b) && /^اختيار (النشاط|الإثراء|الاثراء|الواجب|الاختبار)/.test(T(b.innerText)));
      if (s) return s;
      if (/لا ?يوجد/.test(document.body.innerText) && [...document.querySelectorAll('button')].some(b => vis(b) && T(b.innerText) === 'عودة')) return 'empty';
      return null;
    }, 12000);
    if (!sel || sel === 'empty') { await backToForm(); return false; }
    sel.click();
    const modal = await waitFor(() => [...document.querySelectorAll('.modal')].find(m => getComputedStyle(m).display !== 'none' && vis(m)), 8000);
    if (!modal) { await sleep(1500); await backToForm(); return true; }
    await sleep(700);
    const ok = [...modal.querySelectorAll('button,input[type=submit],a.btn')].find(b => vis(b) && /حفظ|إضافة|اضافة|اختيار|تأكيد|تاكيد|موافق|إسناد|اسناد/.test(T(b.innerText || b.value)) && !/إلغاء|الغاء|إغلاق|اغلاق/.test(T(b.innerText || b.value)));
    if (!ok) { const x = modal.querySelector('.close,[data-dismiss=modal],[data-bs-dismiss=modal],.btn-close'); x && x.click(); await backToForm(); return false; }
    ok.click();
    await waitFor(() => getComputedStyle(modal).display === 'none' || !vis(modal), 8000);
    await sleep(800);
    await backToForm();
    return true;
  }
  async function pickActivity(extras) {
    const ALL = ['نشاط', 'إثراء', 'واجب', 'اختبار'];
    const want = Array.isArray(extras) ? ALL.filter(x => extras.includes(x)) : null;
    const done = [];
    if (want) for (const x of want) { if (await pickFromBank('إضافة ' + x)) done.push(x); }
    if (done.length) return done.join('، ');
    // مدرستي تشترط تكليفًا واحدًا على الأقل: نجرب البقية بالترتيب
    for (const x of ALL) { if (want && want.includes(x)) continue; if (await pickFromBank('إضافة ' + x)) return x; }
    return false;
  }
  async function onLesson(st) {
    const it = st.queue[st.i];
    if (!it || it.status !== 'opening') return;
    it.status = 'filling'; save(st);
    try {
      ui(`(${st.i + 1}/${st.queue.length}) ${esc(it.subject)} — اختيار الدرس…`, [['⏹ إيقاف', () => { clear(); ui('أُوقف التحضير الآلي. لم يُحفظ هذا الدرس.'); }]]);
      const pick = await chooseLesson(it);
      // نوع الحصة: درس
      const wantType = it.type === 'مراجعة' ? /مراجعة/ : it.type === 'اختبار' ? /اختبار/ : /درس/;
      const lt = [...document.querySelectorAll('input[name=LessonTempleateType]')].find(r => vis(r) && wantType.test(labelOf(r)));
      if (lt && !lt.checked) lt.click();
      await sleep(500);
      const next = [...document.querySelectorAll('#LessonForm a, #LessonForm button')].find(b => vis(b) && T(b.innerText) === 'التالي');
      if (!next) throw Error('لم أجد زر «التالي».');
      next.click();
      ui(`(${st.i + 1}/${st.queue.length}) ${esc(it.subject)}: «${esc(pick.name)}» — تعبئة الحقول…`);
      const goals = await waitFor(() => [...document.querySelectorAll('input[type=checkbox][name=goals]')].filter(vis).length ? true : (vis(document.getElementById('LectureClassPreparationText')) ? 'nogoals' : null), 15000);
      if (!goals) throw Error('لم تظهر الخطوة ٢ (إعداد الدرس).');
      // أمان: يجب أن يكون الدرس المختار وحده في الخطوة ٢
      const ids = [...document.querySelectorAll('#LessonForm input[name$="].Id"][name^="LessonIds"]')].map(x => String(x.value));
      if (ids.length && (ids.length !== 1 || ids[0] !== String(pick.id))) throw Error('ظهر في الخطوة ٢ أكثر من درس أو درس مختلف عن «' + pick.name + '»، أوقفت قبل أي حفظ.');
      await sleep(800);
      [...document.querySelectorAll('input[type=checkbox][name=goals]')].filter(vis).forEach(b => { if (!b.checked) b.click(); });
      const acts = [...document.querySelectorAll('input[type=checkbox][name=activities]')].filter(vis);
      acts.forEach(b => { if (!b.checked) b.click(); });
      const base = Object.assign({}, it.plan || {}, { title: pick.name, subject: it.subject });
      if (!it.plan || norm(it.plan.title) !== norm(pick.name)) { ['intro', 'vocab', 'thinking', 'closure', 'objectives', 'assessment'].forEach(k => { if (it.plan && norm(it.plan.title) !== norm(pick.name)) delete base[k]; }); }
      const full = window.TQMF ? window.TQMF.build(base) : base;
      setText('LectureClassPreparationText', full.intro);
      setText('LessonVocabulary', full.vocab);
      setText('ThinkingSkills', full.thinking);
      setText('LectureClassCloseText', full.closure);
      setText('TeacherNote', full.guidance);
      checkByLabels('strategies', full.mStrategies || []);
      checkByLabels('teachingTools', full.tools || []);
      ui(`(${st.i + 1}/${st.queue.length}) ${esc(it.subject)}: إضافة نشاط من بنك مدرستي…`);
      const act = await pickActivity(it.extras);
      if (!act) { pause(st, 'عُبّئ الدرس كاملًا، لكن بنوك مدرستي (الأنشطة والإثراءات والواجبات والاختبارات) فارغة لهذا الدرس، ومدرستي تشترط تكليفًا واحدًا. أضف تكليفًا بنفسك من أسفل الصفحة (يتطلب إقراراتك)، ثم اضغط «حفظ وإنهاء ثم متابعة».', true); return; }
      it.pickedName = pick.name; save(st);
      if (!st.dry) { const p = prog(); p[it.key || (norm(it.subject) + '|' + norm(it.cls))] = { l: pick.l, id: pick.id, name: pick.name, at: Date.now() }; setProg(p); }
      if (st.dry) { it.status = 'saving'; save(st); ui(`✓ (تجربة) عُبّئت حصة ${esc(it.subject)} «${esc(pick.name)}» بدون حفظ. راجع الصفحة.`, [['التالي (بدون حفظ)', () => { location.href = st.home; }, true], ['⏹ إيقاف', () => { clear(); panel.style.display = 'none'; }]]); return; }
      await finishSave(st);
    } catch (err) {
      pause(st, 'توقف التحضير الآلي في هذه الحصة: ' + esc(err.message || err));
    }
  }
  async function finishSave(st) {
    const it = st.queue[st.i];
    const sub = document.getElementById('sub') || [...document.querySelectorAll('button,a')].find(b => vis(b) && /حفظ و ?إنهاء/.test(T(b.innerText)));
    if (!sub) { pause(st, 'لم أجد زر «حفظ وإنهاء».'); return; }
    it.status = 'saving'; save(st);
    ui(`(${st.i + 1}/${st.queue.length}) حفظ حصة ${esc(it.subject)}…<br><small>إن كنت تستخدم مفضلة «طقّة»: بعد الرجوع للجدول اضغطها مرة أخرى للمتابعة.</small>`);
    sub.click();
    // إن ظهرت رسالة تأكيد داخل الصفحة نضغط «نعم/موافق»
    const conf = await waitFor(() => [...document.querySelectorAll('.swal2-confirm,.modal.show .btn-primary,.bootbox .btn-primary')].find(vis), 5000);
    if (conf) conf.click();
    // إن بقيت الصفحة ولم ننتقل خلال مدة، غالبًا هناك حقل ناقص
    await sleep(9000);
    if (isLessonPage() && load() && load().queue[st.i] && load().queue[st.i].status === 'saving') {
      const err = [...document.querySelectorAll('.field-validation-error,.text-danger,.error,.swal2-html-container')].filter(vis).map(e => T(e.innerText)).filter(Boolean).slice(0, 3).join(' — ');
      pause(st, 'لم يكتمل الحفظ' + (err ? ': ' + esc(err) : '') + '. أكمل الناقص واضغط «حفظ وإنهاء» بنفسك، ثم ارجع للجدول واضغط «متابعة».');
    }
  }
  function pause(st, msg, canSave) {
    const s = load() || st; const it = s.queue[s.i]; if (it) it.status = 'paused'; s.paused = true; save(s);
    ui('⏸ ' + msg, [
      ...(canSave ? [['💾 حفظ وإنهاء ثم متابعة', () => { const x = load(); x.paused = false; save(x); finishSave(x); }, true]] : []),
      ['▶ متابعة بالحصة التالية', () => { const x = load(); if (x) { x.queue[x.i].status = 'check'; x.i++; x.paused = false; save(x); } location.href = (x && x.home) || '/SchoolSchedule/Schedule/TeacherSchedule'; }],
      ['⏹ إيقاف', () => { clear(); panel.style.display = 'none'; }]
    ]);
  }

  async function run() {
    const st = load(); if (!st || st.paused) { if (st && st.paused) ui('⏸ التحضير الآلي متوقف مؤقتًا.', [['▶ متابعة', () => { st.paused = false; if (st.queue[st.i] && st.queue[st.i].status === 'paused') st.queue[st.i].status = 'check', st.i++; save(st); run(); }, true], ['⏹ إيقاف', () => { clear(); panel.style.display = 'none'; }]]); return; }
    if (Date.now() - st.at > 3 * 3600e3) { clear(); return; }
    if (isLessonPage()) return onLesson(st);
    if (isSchedule()) return onSchedule(st);
    // بعد الحفظ قد تنتقل مدرستي لصفحة أخرى: نرجع للجدول
    const it = st.queue[st.i];
    if (it && it.status === 'saving' && st.home) { ui('↩ الرجوع إلى الجدول لمتابعة الحصة التالية…'); setTimeout(() => { location.href = st.home; }, 1200); }
  }

  // زر البدء في صفحة الجدول
  function addStart() {
    if (!isSchedule() || document.getElementById('tqAutoStart')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'tqAutoStart';
    b.textContent = '⚡ التحضير الشامل للأسبوع';
    b.style.cssText = 'position:fixed;z-index:2147483646;right:12px;left:12px;bottom:150px;max-width:420px;margin:auto;display:block;border:0;border-radius:16px;padding:13px 16px;background:#1E0B3A;color:#fff;font:800 15px system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(30,11,58,.4)';
    b.onclick = () => { if (window.__tqBoard) window.__tqBoard.open(); else startWeek(false); };
    b.oncontextmenu = e => { e.preventDefault(); startWeek(true); };
    (document.body || document.documentElement).appendChild(b);
  }
  function tick() { addStart(); run(); }
  // آخر درس محضّر لكل مواد الجدول (تستعمله أداة قراءة الجدول لإرساله إلى حساب طقّة)
  async function lastLessons(say) {
    const all = cards(); const keys = [...new Set(all.map(c => c.key))];
    const last = await scanHistory(keys, say);
    const p = prog(); const out = [];
    for (const k of keys) {
      if (last[k] && (!p[k] || sk(p[k].name) !== sk(last[k]))) p[k] = { name: last[k], at: Date.now() };
      const c = all.find(x => x.key === k);
      if (p[k] && p[k].name) out.push({ subject: c.subject, cls: c.cls, name: T(p[k].name).slice(0, 200) });
    }
    setProg(p);
    const per = settings().perLesson || {};
    return { last: out, perLesson: keys.filter(k => +per[k] > 1).map(k => { const c = all.find(x => x.key === k); return { subject: c.subject, cls: c.cls, n: +per[k] }; }) };
  }
  window.__tqAutopilot = { tick, startWeek, run, lastLessons, scanHistory, cards, weekText, ensureWeek, save, load, clear, prog, setProg, settings, setSettings, planFor, courseTree, matchLesson, norm, sk, esc };
  if (document.readyState === 'complete') setTimeout(tick, 600); else window.addEventListener('load', () => setTimeout(tick, 600));
})();
