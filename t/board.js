/* طقّة — لوحة «التحضير الشامل» داخل جدول مدرستي
   تعرض الأسبوع كاملًا (الأيام × الحصص) مع حالة كل حصة، وتقترح لكل حصة غير محضّرة الدرس التالي
   في المقرر بعد آخر درس حضّره المعلم، مع إضافات (نشاط/إثراء/واجب/اختبار)، ثم «حفظ وبدء التحضير».
   التنفيذ الفعلي يتم بمحرك autopilot.js بعد اعتماد المعلم. لا خادم وسيط ولا كلمات مرور. */
(() => {
  'use strict';
  if (window.__tqBoard) return;
  const AP = () => window.__tqAutopilot;
  const T = x => String(x ?? '').trim();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function waitFor(fn, ms = 15000) { const e = Date.now() + ms; while (Date.now() < e) { try { const v = fn(); if (v) return v; } catch (_) {} await sleep(250); } return null; }
  const vis = e => !!(e && (e.offsetParent || e.getClientRects().length));
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const EXTRAS = ['نشاط', 'إثراء', 'واجب', 'اختبار'];
  const CAT = 'tq_course_catalog_v2';
  const catAll = () => { try { return JSON.parse(localStorage.getItem(CAT) || '{}'); } catch (_) { return {}; } };
  const catSet = (k, v) => { const c = catAll(); c[k] = { at: Date.now(), lessons: v }; try { localStorage.setItem(CAT, JSON.stringify(c)); } catch (_) { /* ممتلئ: نكتفي بالذاكرة */ } };
  const catGet = k => { const c = catAll()[k]; return c && Date.now() - c.at < 7 * 864e5 ? c.lessons : null; };
  const esc = s => T(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = s => T(s).replace('والدراسات الإسلامية', 'والدراسات').replace('والأسرية', '');

  // ===== قراءة دروس مقرر مادة عبر إطار مخفي (يفتح «إعداد الدرس» دون أي حفظ) =====
  async function loadCatalog(card, week, say) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;bottom:0;width:420px;height:320px;opacity:.01;pointer-events:none;z-index:-1;border:0';
    f.src = location.href; document.body.appendChild(f);
    try {
      const d0 = await waitFor(() => { const d = f.contentDocument; return d && d.querySelectorAll('.cs-lesson-card').length && d; }, 25000);
      if (!d0) throw Error('load');
      const wt = () => (d0.body.innerText.match(/\d{4}\/\d{2}\/\d{2}\s*-\s*\d{4}\/\d{2}\/\d{2}/) || [''])[0].replace(/\s+/g, '');
      for (let k = 0; k < 10 && wt() !== week; k++) {
        const cur = wt(); const label = cur < week ? 'الأسبوع التالي' : 'الأسبوع السابق';
        const a = [...d0.querySelectorAll('a,button')].find(b => T(b.getAttribute('title')) === label || T(b.innerText) === label);
        if (!a) break; a.click(); await waitFor(() => wt() !== cur, 8000); await sleep(600);
      }
      if (wt() !== week) throw Error('week');
      const el = [...d0.querySelectorAll('.cs-lesson-card')].find(c => {
        const td = c.closest('td'); const per = td ? [...td.parentElement.cells].indexOf(td) : 0;
        return (+c.dataset.day || 0) === card.day && per === card.period;
      });
      if (!el) throw Error('card');
      (el.querySelector('a') || el).click(); await sleep(700);
      const b = d0.getElementById('create-lesson'); if (!b) throw Error('btn');
      b.click();
      const d1 = await waitFor(() => { const d = f.contentDocument; return d && d !== d0 && d.getElementById('LessonForm') && d.getElementById('hSchoolId') && d; }, 25000);
      if (!d1) throw Error('form');
      const W = f.contentWindow;
      const fire = el2 => { el2.dispatchEvent(new Event('change', { bubbles: true })); if (W.jQuery) W.jQuery(el2).trigger('change'); };
      const path = await waitFor(() => { const s = [...d1.querySelectorAll('#LessonForm select[name=SelectedUnitId]')].find(x => x.options.length > 1); return s; });
      if (!path) throw Error('path');
      if (path.selectedIndex < 1) { path.selectedIndex = 1; fire(path); }
      const units = await waitFor(() => [...d1.querySelectorAll('#LessonForm select[name=SelectedTrees_2]')].find(x => x.options.length > 1), 15000);
      if (!units) throw Error('units');
      say && say('قراءة دروس مقرر ' + short(card.subject) + '…');
      return await AP().courseTree(d1, units);
    } finally { f.remove(); }
  }

  // ===== الحالة =====
  let root, model = null;
  const S = () => Object.assign({ auto: true, type: 'درس', extras: ['نشاط', 'إثراء'], perLesson: {} }, AP().settings());
  const saveS = x => AP().setSettings(Object.assign(AP().settings(), x));

  function shell() {
    if (root) return root;
    root = document.createElement('div'); root.id = 'tqBoard'; root.dir = 'rtl';
    root.innerHTML = `<style>
#tqBoard{position:fixed;inset:0;z-index:2147483646;background:rgba(15,6,30,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;font:14px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}
#tqBoard *{box-sizing:border-box}
#tqBoard .bx{background:#fff;color:#1E0B3A;width:min(1100px,100%);min-height:100%;margin:0 auto;display:flex;flex-direction:column}
@media(min-width:760px){#tqBoard .bx{min-height:auto;margin:18px auto;border-radius:20px;overflow:hidden}}
#tqBoard .hd{background:linear-gradient(135deg,#4C1D95,#7C3AED);color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px;position:sticky;top:0;z-index:2}
#tqBoard .hd b{font-size:17px;flex:1}
#tqBoard .hd button{background:rgba(255,255,255,.16);color:#fff;border:0;border-radius:10px;padding:6px 10px;font:700 14px inherit;cursor:pointer}
#tqBoard .wk{background:#F5F0FF;padding:8px 14px;display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700}
#tqBoard .wk button{border:1px solid #DDD0FB;background:#fff;border-radius:10px;padding:4px 10px;cursor:pointer;font:700 14px inherit;color:#4C1D95}
#tqBoard .op{padding:10px 14px;border-bottom:1px solid #EEE7FB;display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
#tqBoard .op fieldset{border:1px solid #EEE7FB;border-radius:12px;padding:6px 10px;margin:0}
#tqBoard .op legend{font-weight:800;font-size:13px;color:#6B2BD9;padding:0 4px}
#tqBoard .op label{display:inline-flex;align-items:center;gap:4px;margin-inline-end:10px;white-space:nowrap;cursor:pointer}
#tqBoard .op select{border:1px solid #DDD0FB;border-radius:8px;padding:2px 4px;font:inherit}
#tqBoard .bd{padding:10px 14px 90px;display:grid;gap:10px}
#tqBoard .day{border:1px solid #EEE7FB;border-radius:14px;overflow:hidden}
#tqBoard .day h4{margin:0;background:#FAF7FF;padding:6px 12px;font-size:15px;color:#4C1D95}
#tqBoard .row{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;padding:8px}
#tqBoard .c{border:1px solid #E9E1FA;border-radius:12px;padding:8px 10px;background:#fff}
#tqBoard .c.dn{background:#F0FBF4;border-color:#BFE8CC}
#tqBoard .c.off{opacity:.55}
#tqBoard .c .t{display:flex;justify-content:space-between;gap:6px;font-weight:700}
#tqBoard .c .t small{font-weight:600;color:#6B7280}
#tqBoard .st{font-size:12px;font-weight:800;border-radius:999px;padding:0 8px}
#tqBoard .st.ok{background:#DCF5E5;color:#166534}#tqBoard .st.no{background:#FDE2E2;color:#991B1B}
#tqBoard .c select{width:100%;margin:6px 0 4px;border:1px solid #DDD0FB;border-radius:10px;padding:6px;font:inherit;background:#FCFAFF}
#tqBoard .c .x{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:13px}
#tqBoard .c .x label{display:inline-flex;align-items:center;gap:3px;cursor:pointer}
#tqBoard .c a{color:#6B2BD9;font-weight:700;font-size:13px;text-decoration:none}
#tqBoard .ft{position:fixed;bottom:0;left:0;right:0;z-index:3;display:flex;gap:8px;justify-content:center;padding:10px;background:rgba(255,255,255,.96);box-shadow:0 -6px 20px rgba(30,11,58,.12)}
#tqBoard .ft button{border:0;border-radius:14px;padding:12px 16px;font:800 15px inherit;cursor:pointer}
#tqBoard .ft .p{background:#6B2BD9;color:#fff;flex:1;max-width:460px}
#tqBoard .ft .s{background:#F1EAFE;color:#4C1D95}
#tqBoard .ld{padding:40px 16px;text-align:center;font-weight:700;color:#4C1D95}
#tqBoard .nt{margin:0 14px;padding:8px 12px;border-radius:12px;background:#FFF7E6;color:#7A4B00;font-size:13px}
</style><div class="bx"><div class="hd"><b>⚡ طقّة — التحضير الشامل</b><button type="button" data-a="close">✕ إغلاق</button></div><div class="in"></div></div>`;
    root.querySelector('[data-a=close]').onclick = close;
    (document.body || document.documentElement).appendChild(root);
    return root;
  }
  const inner = () => shell().querySelector('.in');
  const loading = t => { inner().innerHTML = `<div class="ld">⏳ ${esc(t)}</div>`; };
  function close() { if (root) root.style.display = 'none'; }

  // ===== البناء =====
  async function open() {
    if (!AP()) { alert('أداة التحضير لم تُحمَّل بعد، أعد الضغط على مفضلة طقّة.'); return; }
    shell().style.display = 'flex';
    loading('قراءة جدول الأسبوع…');
    const week = AP().weekText();
    const cards = AP().cards();
    if (!cards.length) { inner().innerHTML = '<div class="ld">لم أجد حصصًا في هذا الأسبوع.</div>'; return; }
    const pend = cards.filter(c => c.pending);
    const keys = [...new Set(cards.map(c => c.key))];
    // ١) آخر درس محضّر لكل مادة (من مدرستي نفسها)
    loading('قراءة آخر الدروس المحضّرة لتجنّب التكرار…');
    try { await AP().lastLessons(m => loading(m)); } catch (_) {}
    await AP().ensureWeek({ week });
    // ٢) دروس المقرر لكل مادة فيها حصص غير محضّرة
    const cats = {}; const fails = [];
    for (const k of [...new Set(pend.map(c => c.key))]) {
      let l = catGet(k);
      if (!l) {
        const c = pend.find(x => x.key === k);
        loading('قراءة دروس مقرر ' + short(c.subject) + '… (مرة واحدة ثم تُحفظ)');
        try { l = await loadCatalog(c, week, loading); } catch (_) { l = null; }
        if (l) catSet(k, l); else fails.push(c.subject);
      }
      cats[k] = l || [];
    }
    model = { week, cards: AP().cards(), cats, fails, sel: {} };
    autoAssign();
    render();
  }

  function autoAssign() {
    const st = S(); const prog = AP().prog();
    const byKey = {};
    model.cards.filter(c => c.pending).forEach(c => (byKey[c.key] = byKey[c.key] || []).push(c));
    for (const [k, arr] of Object.entries(byKey)) {
      arr.sort((a, b) => a.day - b.day || a.period - b.period);
      const lessons = model.cats[k] || [];
      const last = prog[k] && prog[k].name ? AP().matchLesson(prog[k].name, lessons) : -1;
      let idx = last + 1; const per = Math.max(1, Math.min(3, +(st.perLesson || {})[k] || 1));
      arr.forEach((c, n) => {
        const prev = model.sel[c.id];
        const plan = AP().planFor(c);
        let lessonId = '';
        if (plan && plan.title) { const m = AP().matchLesson(plan.title, lessons); if (m >= 0) lessonId = lessons[m].id; }
        if (!lessonId && st.auto && lessons.length) { const i = Math.min(idx + Math.floor(n / per), lessons.length - 1); lessonId = lessons[i] ? lessons[i].id : ''; }
        model.sel[c.id] = { on: prev ? prev.on : true, lessonId: prev && prev.manual ? prev.lessonId : lessonId, manual: prev ? prev.manual : false, extras: prev && prev.extrasManual ? prev.extras : (st.extras || []).slice(), extrasManual: prev ? prev.extrasManual : false, plan: plan || null };
      });
    }
  }

  function options() {
    const st = S();
    const subs = [...new Map(model.cards.filter(c => c.pending).map(c => [c.key, c])).values()];
    return `<div class="op">
      <fieldset><legend>طريقة التحضير</legend>
        <label><input type="checkbox" data-o="auto" ${st.auto ? 'checked' : ''}> الاختيار التلقائي لأسماء الدروس</label><br>
        ${['درس', 'مراجعة', 'اختبار'].map(t => `<label><input type="radio" name="tqbt" data-o="type" value="${t}" ${st.type === t ? 'checked' : ''}> ${t}</label>`).join('')}
      </fieldset>
      <fieldset><legend>الإضافات لكل حصة (من بنوك مدرستي)</legend>
        ${EXTRAS.map(x => `<label><input type="checkbox" data-o="ex" value="${x}" ${(st.extras || []).includes(x) ? 'checked' : ''}> ${x}</label>`).join('')}
      </fieldset>
      ${subs.length ? `<fieldset><legend>عدد الحصص لكل درس</legend>${subs.map(c => `<label>${esc(short(c.subject))} <select data-o="per" data-k="${esc(c.key)}">${[1, 2, 3].map(n => `<option ${(+(st.perLesson || {})[c.key] || 1) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('<br>')}</fieldset>` : ''}
    </div>`;
  }

  function cell(c) {
    if (!c.pending) {
      return `<div class="c dn"><div class="t"><span>${esc(short(c.subject))} <small>${esc(c.cls)}</small></span><span class="st ok">محضّرة ✓</span></div>
        <div style="font-size:12px;color:#166534">الحصة ${c.period}</div>${c.href ? `<a href="${esc(c.href)}" target="_blank" rel="noopener">عرض وطباعة ↗</a>` : ''}</div>`;
    }
    const s = model.sel[c.id] || { on: true, extras: [] };
    const lessons = model.cats[c.key] || [];
    let opts = '<option value="">الدرس التالي تلقائيًا</option>';
    if (lessons.length) {
      const groups = []; for (const l of lessons) { const g = groups[groups.length - 1]; if (g && g.u === (l.unit || '')) g.l.push(l); else groups.push({ u: l.unit || '', l: [l] }); }
      opts = groups.map(g => `<optgroup label="${esc(g.u || 'الدروس')}">${g.l.map(l => `<option value="${esc(l.id)}" ${l.id === s.lessonId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</optgroup>`).join('');
    }
    return `<div class="c ${s.on ? '' : 'off'}" data-id="${esc(c.id)}"><div class="t"><label><input type="checkbox" data-c="on" ${s.on ? 'checked' : ''}> ${esc(short(c.subject))} <small>${esc(c.cls)}</small></label><span class="st no">غير محضّرة</span></div>
      <div style="font-size:12px;color:#6B7280">الحصة ${c.period}${s.plan ? ' • من تحضير طقّة' : ''}</div>
      <select data-c="lesson">${lessons.length && !s.lessonId ? '<option value="">— اختر الدرس —</option>' : ''}${opts}</select>
      <div class="x">${EXTRAS.map(x => `<label><input type="checkbox" data-c="ex" value="${x}" ${(s.extras || []).includes(x) ? 'checked' : ''}> ${x}</label>`).join('')}</div></div>`;
  }

  function render() {
    const byDay = {};
    model.cards.forEach(c => (byDay[c.day] = byDay[c.day] || []).push(c));
    const pendN = model.cards.filter(c => c.pending && (model.sel[c.id] || {}).on).length;
    inner().innerHTML = `<div class="wk"><button type="button" data-a="prev">‹ السابق</button><span>${esc(model.week.replace('-', ' — '))}</span><button type="button" data-a="next">التالي ›</button></div>
      ${options()}
      ${model.fails.length ? `<div class="nt">تعذرت قراءة دروس: ${esc(model.fails.join('، '))} — ستُحضَّر بالدرس التالي تلقائيًا.</div>` : ''}
      <div class="bd">${Object.keys(byDay).sort((a, b) => a - b).map(d => `<div class="day"><h4>${DAYS[d] || ''}</h4><div class="row">${byDay[d].sort((a, b) => a.period - b.period).map(cell).join('')}</div></div>`).join('')}</div>
      <div class="ft"><button type="button" class="s" data-a="dry">🧪 تجربة بدون حفظ</button><button type="button" class="p" data-a="go" ${pendN ? '' : 'disabled'}>💾 حفظ وبدء التحضير (${pendN} حصة)</button></div>`;
    wire();
  }

  function wire() {
    const r = inner();
    r.querySelector('[data-a=prev]').onclick = () => nav('الأسبوع السابق');
    r.querySelector('[data-a=next]').onclick = () => nav('الأسبوع التالي');
    r.querySelectorAll('[data-o=auto]').forEach(e => e.onchange = () => { saveS({ auto: e.checked }); autoAssign(); render(); });
    r.querySelectorAll('[data-o=type]').forEach(e => e.onchange = () => saveS({ type: e.value }));
    r.querySelectorAll('[data-o=ex]').forEach(e => e.onchange = () => { const ex = [...r.querySelectorAll('[data-o=ex]:checked')].map(x => x.value); saveS({ extras: ex }); Object.values(model.sel).forEach(s => { if (!s.extrasManual) s.extras = ex.slice(); }); render(); });
    r.querySelectorAll('[data-o=per]').forEach(e => e.onchange = () => { const st = S(); const per = Object.assign({}, st.perLesson); per[e.dataset.k] = +e.value; saveS({ perLesson: per }); Object.values(model.sel).forEach(s => { s.manual = false; }); autoAssign(); render(); });
    r.querySelectorAll('.c[data-id]').forEach(box => {
      const s = model.sel[box.dataset.id];
      box.querySelector('[data-c=on]').onchange = e => { s.on = e.target.checked; render(); };
      box.querySelector('[data-c=lesson]').onchange = e => { s.lessonId = e.target.value; s.manual = true; };
      box.querySelectorAll('[data-c=ex]').forEach(x => x.onchange = () => { s.extras = [...box.querySelectorAll('[data-c=ex]:checked')].map(y => y.value); s.extrasManual = true; });
    });
    r.querySelector('[data-a=go]').onclick = () => start(false);
    r.querySelector('[data-a=dry]').onclick = () => start(true);
  }

  async function nav(label) {
    const a = [...document.querySelectorAll('a,button')].find(b => vis(b) && (T(b.getAttribute('title')) === label || T(b.innerText) === label));
    if (!a) return;
    const cur = AP().weekText(); a.click();
    loading('فتح ' + label + '…');
    await waitFor(() => AP().weekText() && AP().weekText() !== cur, 8000); await sleep(600);
    open();
  }

  function start(dry) {
    const st = S(); const lessonsOf = k => model.cats[k] || [];
    const chosen = model.cards.filter(c => c.pending && (model.sel[c.id] || {}).on).sort((a, b) => a.day - b.day || a.period - b.period);
    if (!chosen.length) return;
    // الحصص المتتالية لنفس المادة ونفس الدرس تُحضَّر معًا (درس واحد لعدة حصص)
    const items = []; const byLesson = {};
    for (const c of chosen) {
      const s = model.sel[c.id]; const l = lessonsOf(c.key).find(x => x.id === s.lessonId);
      const gk = s.lessonId ? c.key + '#' + s.lessonId : null;
      if (gk && byLesson[gk]) { byLesson[gk].ids.push(c.id); byLesson[gk].slots.push({ day: c.day, period: c.period }); continue; }
      const it = { ids: [c.id], slots: [{ day: c.day, period: c.period }], id: c.id, key: c.key, day: c.day, period: c.period, subject: c.subject, cls: c.cls, lessonId: s.lessonId || '', title: l ? l.name : (s.plan ? T(s.plan.title) : ''), plan: s.plan, extras: (s.extras || []).slice(), type: st.type || 'درس', status: 'todo' };
      items.push(it); if (gk) byLesson[gk] = it;
    }
    const list = dry ? items.slice(0, 1) : items;
    const msg = dry ? 'تجربة أول حصة بدون حفظ؟' : `سيُحضَّر ${items.length} درسًا لـ ${chosen.length} حصة ويُحفظ رسميًا في مدرستي. متابعة؟`;
    if (!confirm(msg)) return;
    AP().save({ v: 3, dry: !!dry, queue: list, i: 0, at: Date.now(), home: location.href, week: model.week });
    close();
    AP().run();
  }

  window.__tqBoard = Object.freeze({ open, close });
})();
