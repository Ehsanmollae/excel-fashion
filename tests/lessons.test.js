// Validates every lesson: structure, solutions pass their checks, checks do not pass before solving.
const E = require('../js/engine.js');
const C = require('../js/checks.js');
require('../js/lessons-util.js');
const fs = require('fs'), path = require('path');
globalThis.LX = require('../js/lessons-util.js');
for (let i = 1; i <= 7; i++) require('../js/lessons-' + i + '.js');
const LEVELS = (globalThis.LEVELS || []).sort((a, b) => a.id - b.id);
let errors = 0, steps = 0, lessons = 0;
const bad = (m) => { errors++; console.error('✗', m); };
const ids = new Set();
for (const lv of LEVELS) {
  for (const l of lv.lessons) {
    lessons++;
    if (ids.has(l.id)) bad('duplicate id ' + l.id); ids.add(l.id);
    if (!l.id.startsWith(lv.id + '-')) bad(l.id + ' not in level ' + lv.id);
    if (!l.title || !l.emoji || !l.data || !l.steps || !l.steps.length) { bad(l.id + ' missing fields'); continue; }
    const sheet = E.Sheet.from(l.data); const ctx = { sel: 'A1' };
    for (const [a] of Object.entries(l.data.cells)) { const p = E.parseAddr(a); if (p.r > l.data.rows || p.c > l.data.cols) bad(l.id + ' data cell out of sheet ' + a); }
    l.steps.forEach((s, i) => {
      steps++; const tag = l.id + ' step ' + (i + 1);
      if (!['read', 'do', 'quiz'].includes(s.k)) return bad(tag + ' bad kind');
      if (s.add) { if (s.add.rows) sheet.rows = Math.max(sheet.rows, s.add.rows); if (s.add.cols) sheet.cols = Math.max(sheet.cols, s.add.cols); for (const [a, v] of Object.entries(s.add.cells || {})) sheet.setRaw(a, v); for (const [a, st] of Object.entries(s.add.styles || {})) sheet.setStyle(a, st); }
      if (s.reset) sheet.restore(E.Sheet.from({ ...l.data, ...s.reset }).snapshot());
      if (s.k === 'read' && !s.say) bad(tag + ' read without say');
      if (s.k === 'quiz') {
        if (!s.q || !Array.isArray(s.opts) || s.opts.length < 2 || !(s.a >= 0 && s.a < s.opts.length)) bad(tag + ' quiz malformed');
        if (!s.why) bad(tag + ' quiz without why');
      }
      if (s.k === 'do') {
        if (!s.task || !s.hint || !Array.isArray(s.checks) || !s.checks.length || !s.solution) return bad(tag + ' do malformed (task/hint/checks/solution)');
        for (const c of s.checks) if (c.cell) { const p = E.parseAddr(c.cell); if (!p) bad(tag + ' bad check cell ' + c.cell); else if (p.r > sheet.rows || p.c > sheet.cols) bad(tag + ' check cell outside sheet ' + c.cell); }
        for (const a of Object.keys(s.solution.cells || {})) { const p = E.parseAddr(a); if (p.r > sheet.rows || p.c > sheet.cols) bad(tag + ' solution cell outside sheet ' + a); }
        const before = C.runChecks(sheet, s.checks, { sel: 'A1' });
        if (before.every((r) => r.ok)) bad(tag + ' is already satisfied before the learner does anything');
        try { C.applySolution(sheet, s.solution, ctx); } catch (e) { return bad(tag + ' ' + e.message); }
        const after = C.runChecks(sheet, s.checks, { sel: s.solution.sel || ctx.sel });
        after.forEach((r, k) => { if (!r.ok) bad(tag + ' solution fails check #' + (k + 1) + ': ' + r.msg + ' ' + JSON.stringify(s.checks[k])); });
      }
    });
  }
}
// (hints are shown as plain text; every other field is HTML) stray "<" followed by a letter would be parsed as an HTML tag and swallow text
const ALLOWED = new Set(['p', 'b', 'code', 'span', 'ul', 'ol', 'li', 'h3', 'br', 'small', 'i', 'bdi']);
for (const lv of LEVELS) for (const l of lv.lessons) l.steps.forEach((s, i) => {
  const scan = (k, str) => { if (typeof str !== 'string') return; const re = /<\/?([A-Za-z][A-Za-z0-9]*)/g; let m; while ((m = re.exec(str))) if (!ALLOWED.has(m[1].toLowerCase())) bad(l.id + ' step ' + (i + 1) + ' ' + k + ' has "<' + m[1] + '" (use &lt; in HTML fields)'); };
  ['say', 'task', 'q', 'after', 'why', 'title'].forEach((k) => scan(k, s[k])); (s.opts || []).forEach((o, j) => scan('opt' + j, o));
});
console.log(errors ? errors + ' problem(s)' : 'lesson tests passed', '—', lessons, 'lessons,', steps, 'steps');
process.exit(errors ? 1 : 0);
