/* طقّة — قراءة «الجدول الأسبوعي للمعلم» في مدرستي وإرساله إلى طقّة لتحضير الأسبوع كاملًا.
   يقرأ فقط: اليوم، رقم الحصة، المادة، الفصل. لا يقرأ أسماء طلاب ولا بيانات شخصية،
   ولا يرسل شيئًا لأي خادم: يفتح طقّة على هذا الجهاز والبيانات في جزء الرابط بعد # (لا يصل للخادم). */
(() => {
  'use strict';
  if (window.__tqScheduleReader) { window.__tqScheduleReader.check(); return; }
  const T = 'https://tggah.com';
  const norm = s => String(s || '').replace(/[ً-ْٰـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  const DAYS = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس'];
  const ORD = ['الاولي', 'الثانيه', 'الثالثه', 'الرابعه', 'الخامسه', 'السادسه', 'السابعه', 'الثامنه', 'التاسعه', 'العاشره'];
  const CLASS_RE = /^(اول|ثاني|ثالث|رابع|خامس|سادس)(\s|$)/;
  const SKIP_RE = /رصد|الحضور|حضور|غياب|تم التحضير|لم يتم|^!$|^\d+$/;

  function dayOf(t) { const n = norm(t); return DAYS.findIndex(d => n === d || n.startsWith(d)); }
  function periodOf(t) {
    const n = norm(t).replace(/^الحصه\s*/, '');
    const i = ORD.findIndex(o => n === o || n.startsWith(o));
    if (i >= 0) return i + 1;
    const m = n.match(/(\d+)/); return m ? +m[1] : 0;
  }
  function findTable() {
    return [...document.querySelectorAll('table')].find(t => {
      const n = norm(t.innerText);
      return /الحصه/.test(n) && DAYS.some(d => n.includes(d));
    }) || null;
  }
  function parseCell(cell) {
    const lines = String(cell.innerText || '').split('\n').map(x => x.replace(/^[^\u0600-\u06FFA-Za-z]+/, '').replace(/[^\u0600-\u06FFA-Za-z)]+$/, '').trim()).filter(Boolean);
    let cls = '', subj = [];
    for (const l of lines) {
      const n = norm(l);
      if (!n || SKIP_RE.test(n)) continue;
      if (!cls && CLASS_RE.test(n)) { cls = l.trim(); continue; }
      subj.push(l.trim());
    }
    const subject = subj.join(' ').replace(/\s+/g, ' ').trim();
    return subject ? { subject, cls } : null;
  }
  function read() {
    const table = findTable();
    if (!table) return { error: 'لم أجد جدول الحصص في هذه الصفحة. افتح «الجدول الأسبوعي للمعلم» في مدرستي ثم أعد المحاولة.' };
    const rows = [...table.rows];
    const head = rows.find(r => [...r.cells].some(c => periodOf(c.innerText) > 0 && /الحصه/.test(norm(c.innerText))));
    const colPeriod = head ? [...head.cells].map(c => /الحصه/.test(norm(c.innerText)) ? periodOf(c.innerText) : 0) : [];
    const slots = [];
    for (const r of rows) {
      if (r === head) continue;
      const cells = [...r.cells];
      if (!cells.length) continue;
      const di = cells.findIndex(c => dayOf(c.innerText) >= 0 && norm(c.innerText).length < 12);
      if (di < 0) continue;
      const day = dayOf(cells[di].innerText);
      cells.forEach((c, ci) => {
        if (ci === di) return;
        const info = parseCell(c);
        if (!info) return;
        const period = colPeriod[ci] || (ci > di ? ci - di : ci + 1);
        slots.push({ day, period, subject: info.subject.slice(0, 120), cls: info.cls.slice(0, 40) });
      });
    }
    if (!slots.length) return { error: 'وجدت الجدول لكن لم أستطع قراءة الحصص منه. أرسل لقطة شاشة للجدول لفريق طقّة.' };
    // تاريخ الأسبوع إن ظهر في الصفحة (ميلادي yyyy/mm/dd أو dd/mm/yyyy)
    let weekStart = '';
    const txt = document.body.innerText;
    const m = txt.match(/(20\d\d)[/-](\d{1,2})[/-](\d{1,2})/) || null;
    const m2 = !m && txt.match(/(\d{1,2})[/-](\d{1,2})[/-](20\d\d)/);
    let d = null;
    if (m) d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    else if (m2) d = new Date(Date.UTC(+m2[3], +m2[2] - 1, +m2[1]));
    if (d && !isNaN(d)) { d.setUTCDate(d.getUTCDate() - d.getUTCDay()); weekStart = d.toISOString().slice(0, 10); }
    return { slots, weekStart };
  }
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  // زر عائم يظهر فقط في صفحة الجدول
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'tqScheduleBtn';
  btn.textContent = '📅 حضّر أسبوعي كاملًا في طقّة من هذا الجدول';
  btn.style.cssText = 'position:fixed;z-index:2147483646;right:12px;left:12px;bottom:92px;max-width:420px;margin:auto;display:none;' +
    'border:0;border-radius:16px;padding:13px 16px;background:#6B2BD9;color:#fff;font:700 15px system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(30,11,58,.35)';
  btn.onclick = () => {
    const r = read();
    if (r.error) { alert(r.error); return; }
    const payload = { v: 1, at: Date.now(), weekStart: r.weekStart, slots: r.slots.slice(0, 60) };
    const days = new Set(r.slots.map(s => s.day)).size, subs = new Set(r.slots.map(s => s.subject)).size;
    if (!confirm('قرأت ' + r.slots.length + ' حصة في ' + days + ' أيام (' + subs + ' مواد).\nسيفتح طقّة لتجهيز تحضير الأسبوع كاملًا. متابعة؟')) return;
    const url = T + '/#tq_schedule=' + b64(JSON.stringify(payload));
    if (window.__tqNative) { location.href = url; return; }
    const w = window.open(url, '_blank');
    if (!w) location.href = url;
  };
  (document.body || document.documentElement).appendChild(btn);
  function check() { btn.style.display = findTable() ? 'block' : 'none'; }
  check();
  let t = 0;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(check, 400); }).observe(document.documentElement, { childList: true, subtree: true });
  window.__tqScheduleReader = { check, read };
})();
