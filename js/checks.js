/* Lesson check engine: turns a step's `checks` into pass/fail + friendly Persian feedback.
   Also `applySolution`, used by the "show answer" button and by the automated tests. */
(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;

  const show = (v) => {
    if (E.isErr(v)) return v.err;
    if (v === null || v === undefined || v === '') return 'خالی';
    if (typeof v === 'number') return E.general(v);
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return '«' + v + '»';
  };
  const fmtWant = (v) => (typeof v === 'number' ? E.general(v) : '«' + v + '»');

  /** ctx: { sel: 'C3' | 'A1:B3' } */
  function runChecks(sheet, checks, ctx) {
    ctx = ctx || {};
    const out = [];
    for (const c of checks) out.push(one(sheet, c, ctx));
    return out;
  }

  function one(sh, c, ctx) {
    if (c.sel !== undefined) {
      const ok = ctx.sel === c.sel || (ctx.sel && !c.sel.includes(':') && ctx.sel === c.sel + ':' + c.sel);
      return { ok, msg: ok ? '' : 'اول باید ' + (c.sel.includes(':') ? 'محدوده ' : 'سلول ') + c.sel + ' رو انتخاب کنی.' };
    }
    if (c.sorted) {
      const s = c.sorted; const col = E.colToNum(s.col); let ok = true;
      for (let r = s.from; r < s.to; r++) {
        const a = sh.value(E.addr(col, r)), b = sh.value(E.addr(col, r + 1));
        const cmp = E.compare(a, b); if (s.dir === 'desc' ? cmp < 0 : cmp > 0) { ok = false; break; }
      }
      if (ok && s.first !== undefined) ok = E.sameValue(sh.value(E.addr(E.colToNum(s.firstCol || s.col), s.from)), s.first);
      return { ok, msg: ok ? '' : 'ستون ' + s.col + ' هنوز مرتب نیست' + (s.dir === 'desc' ? ' (از بزرگ به کوچک).' : ' (از کوچک به بزرگ).') };
    }
    if (c.filter === 'off') { const ok = !sh.filter; return { ok, msg: ok ? '' : 'فیلتر هنوز روشنه؛ «برداشتن فیلتر» رو بزن.' }; }
    if (c.filter) {
      const f = sh.filter; let ok = !!f;
      if (ok && c.filter.col) ok = f.col === c.filter.col;
      if (ok && c.filter.only !== undefined) ok = f.vals.length === 1 && E.lc(f.vals[0]) === E.lc(String(c.filter.only));
      if (ok && !c.filter.only && c.filter.hides) ok = sh.hiddenRows().size >= c.filter.hides;
      return { ok, msg: ok ? '' : 'فیلتر درست تنظیم نشده. ستون ' + (c.filter.col || '') + (c.filter.only ? ' رو فقط روی «' + c.filter.only + '» بذار.' : ' رو فیلتر کن.') };
    }
    if (c.chart) {
      const ok = sh.charts.some((ch) => (c.chart === true || ch.type === c.chart) && (!c.range || ch.range === c.range));
      return { ok, msg: ok ? '' : 'هنوز نمودار درستی نساختی.' + (c.range ? ' محدوده‌ش باید ' + c.range + ' باشه.' : '') };
    }
    if (c.cf) {
      const ok = sh.cf.some((r) => (c.cf === true || ((!c.cf.op || r.op === c.cf.op) && (!c.cf.range || r.range === c.cf.range) && (c.cf.val === undefined || Number(r.val) === Number(c.cf.val)))));
      return { ok, msg: ok ? '' : 'قانون رنگ شرطی هنوز درست نیست.' };
    }
    const a = c.cell; const raw = sh.raw(a); const v = sh.value(a); const st = sh.style(a);
    if (c.text) { const ok = typeof v === 'string' && v.trim() !== ''; return { ok, msg: ok ? '' : a + ' باید یه متن (اسم) داشته باشه.' }; }
    if (c.f && !sh.isFormula(a)) return { ok: false, msg: a + ' باید با فرمول (شروع با =) پر بشه، نه عدد تایپ‌شده.' };
    if (c.fn && !(sh.isFormula(a) && new RegExp('\\b' + c.fn + '\\(', 'i').test(raw))) return { ok: false, msg: 'توی ' + a + ' باید از تابع ' + c.fn + ' استفاده کنی.' };
    if (c.abs && !(sh.isFormula(a) && /\$/.test(raw))) return { ok: false, msg: 'توی ' + a + ' باید با علامت $ سلول رو قفل کنی.' };
    if (c.has && !(sh.isFormula(a) && raw.toUpperCase().includes(String(c.has).toUpperCase()))) return { ok: false, msg: 'توی فرمول ' + a + ' باید ' + c.has + ' باشه.' };
    if (c.v !== undefined && !E.sameValue(v, c.v)) {
      return { ok: false, msg: a + ' الان ' + show(v) + ' نشون می‌ده، ولی باید ' + fmtWant(c.v) + ' بشه.' };
    }
    if (c.b && !st.b) return { ok: false, msg: a + ' باید بولد (ضخیم) باشه.' };
    if (c.bg && !st.bg) return { ok: false, msg: a + ' باید رنگ پس‌زمینه داشته باشه.' };
    if (c.bd && !st.bd) return { ok: false, msg: a + ' باید کادر داشته باشه.' };
    if (c.fmt && st.fmt !== c.fmt) return { ok: false, msg: 'قالب عدد ' + a + ' هنوز درست نیست.' };
    if (c.al && st.al !== c.al) return { ok: false, msg: 'تراز ' + a + ' هنوز درست نیست.' };
    return { ok: true, msg: '' };
  }

  function applySolution(sh, sol, ctx) {
    if (!sol) return;
    for (const [a, v] of Object.entries(sol.cells || {})) {
      const r = sh.setInput(a, typeof v === 'number' ? String(v) : v);
      if (!r.ok) throw new Error('solution formula invalid at ' + a + ': ' + v + ' → ' + r.error);
    }
    for (const [a, s] of Object.entries(sol.styles || {})) sh.setStyle(a, s);
    for (const f of sol.fill || []) { // like the app: one row = fill right; several rows = fill down (per column)
      const p = E.parseAddr(f.from), q = E.parseAddr(f.to);
      if (p.r === q.r) { for (let c2 = p.c + 1; c2 <= q.c; c2++) sh.copyCell(E.addr(p.c, p.r), E.addr(c2, p.r)); }
      else for (let c2 = p.c; c2 <= q.c; c2++) for (let r = p.r + 1; r <= q.r; r++) sh.copyCell(E.addr(c2, p.r), E.addr(c2, r));
    }
    if (sol.sort) sh.sortRows(sol.sort.col, sol.sort.from, sol.sort.to, sol.sort.dir, sol.sort.c1, sol.sort.c2);
    if ('filter' in sol) sh.filter = sol.filter ? JSON.parse(JSON.stringify(sol.filter)) : null;
    for (const ch of sol.charts || []) sh.charts.push(ch);
    for (const r of sol.cf || []) sh.cf.push(r);
    if (sol.sel && ctx) ctx.sel = sol.sel;
    sh.invalidate();
  }

  const api = { runChecks, applySolution };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Checks = api;
})(typeof window !== 'undefined' ? window : globalThis);
