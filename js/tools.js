/* Data tools panel: sort, filter, conditional formatting, chart, summary table (pivot-like). */
(function (root) {
  'use strict';
  const E = root.Engine;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const PALETTE = ['#e4572e', '#2e86ab', '#7a4eab', '#2fa36b', '#d4a017', '#c2185b', '#5c6bc0', '#00897b'];
  const CF_COLORS = [
    { k: 'red', bg: '#ffc9c9', fg: '#9c1c1c', n: 'قرمز' },
    { k: 'green', bg: '#c8f0d4', fg: '#146c2e', n: 'سبز' },
    { k: 'yellow', bg: '#fff1b3', fg: '#7a5b00', n: 'زرد' },
  ];

  /** Find the table that holds the selected cell: header row, data rows, column bounds. */
  function tableInfo(sheet, selAddr) {
    const p = E.parseAddr(selAddr || 'A1') || { c: 1, r: 1 };
    const hdr = sheet.tableHdr || 1;
    const meta = (sheet.tables || []).find((t) => p.c >= t.c1 && p.c <= t.c2) || null;
    let c1 = meta ? meta.c1 : 1, c2 = meta ? meta.c2 : sheet.usedRange().c2;
    let from = meta ? meta.from : hdr + 1, to = meta ? meta.to : 0;
    if (!to) { for (let r = from; r <= sheet.rows; r++) { let any = false; for (let c = c1; c <= c2; c++) if (sheet.raw(E.addr(c, r)) !== '') any = true; if (!any) break; to = r; } }
    const hr = meta && meta.hdr ? meta.hdr : hdr;
    const heads = []; for (let c = c1; c <= c2; c++) { const v = sheet.value(E.addr(c, hr)); heads.push({ col: E.numToCol(c), name: v === null ? E.numToCol(c) : String(v) }); }
    return { c1, c2, from, to, hdr: hr, heads };
  }

  function sortPanel(ctx) {
    const t = tableInfo(ctx.sheet, ctx.sel());
    const opts = t.heads.map((h) => '<option value="' + h.col + '">' + esc(h.name) + ' (' + h.col + ')</option>').join('');
    ctx.el.innerHTML = '<div class="tool"><h4>⇅ مرتب‌سازی</h4><p class="muted">ستونی که می‌خوای ردیف‌ها بر اساسش چیده بشن رو انتخاب کن.</p>' +
      '<label>ستون: <select id="srtCol">' + opts + '</select></label>' +
      '<div class="row"><button class="btn" data-dir="asc">کوچک ← بزرگ (الف تا ی)</button><button class="btn" data-dir="desc">بزرگ ← کوچک (ی تا الف)</button></div></div>';
    ctx.el.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => {
      ctx.before(); ctx.sheet.sortRows(ctx.el.querySelector('#srtCol').value, t.from, t.to, b.dataset.dir, t.c1, t.c2); ctx.changed();
    }));
    const pre = ctx.pre && ctx.pre.sortCol; if (pre) ctx.el.querySelector('#srtCol').value = pre;
  }

  function filterPanel(ctx) {
    const t = tableInfo(ctx.sheet, ctx.sel());
    const opts = t.heads.map((h) => '<option value="' + h.col + '">' + esc(h.name) + ' (' + h.col + ')</option>').join('');
    ctx.el.innerHTML = '<div class="tool"><h4>⏷ فیلتر</h4><p class="muted">ستون رو انتخاب کن، بعد فقط مقدارهایی که می‌خوای ببینی رو روشن بذار.</p>' +
      '<label>ستون: <select id="fltCol">' + opts + '</select></label><div class="chips" id="fltVals"></div>' +
      '<div class="row"><button class="btn" id="fltApply">فیلتر کن</button><button class="btn ghost" id="fltClear">برداشتن فیلتر</button></div></div>';
    const colSel = ctx.el.querySelector('#fltCol'); const box = ctx.el.querySelector('#fltVals');
    const drawVals = () => {
      const col = E.colToNum(colSel.value); const seen = [];
      for (let r = t.from; r <= t.to; r++) { const v = ctx.sheet.value(E.addr(col, r)); const s = v === null ? '' : typeof v === 'number' ? E.general(v) : String(v); if (!seen.includes(s)) seen.push(s); }
      const on = ctx.sheet.filter && ctx.sheet.filter.col === colSel.value ? ctx.sheet.filter.vals : seen;
      box.innerHTML = seen.map((s) => '<button class="chip-t' + (on.includes(s) ? ' on' : '') + '" data-v="' + esc(s) + '">' + (esc(s) || '(خالی)') + '</button>').join('');
      box.querySelectorAll('.chip-t').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on')));
    };
    colSel.addEventListener('change', drawVals); if (ctx.sheet.filter) colSel.value = ctx.sheet.filter.col; drawVals();
    ctx.el.querySelector('#fltApply').addEventListener('click', () => {
      const vals = [...box.querySelectorAll('.chip-t.on')].map((b) => b.dataset.v);
      ctx.before(); ctx.sheet.filter = vals.length === box.children.length ? null : { col: colSel.value, from: t.from, to: t.to, vals }; ctx.changed();
    });
    ctx.el.querySelector('#fltClear').addEventListener('click', () => { ctx.before(); ctx.sheet.filter = null; drawVals(); ctx.changed(); });
  }

  function cfPanel(ctx) {
    const sel = ctx.sel(); const rules = ctx.sheet.cf;
    ctx.el.innerHTML = '<div class="tool"><h4>🎨 رنگ شرطی</h4><p class="muted">اگه سلول‌ها شرط رو داشتن، خودکار رنگ می‌شن.</p>' +
      '<label>محدوده: <input id="cfRange" dir="ltr" value="' + esc(sel) + '"></label>' +
      '<label>شرط: <select id="cfOp"><option value="gt">بزرگ‌تر از</option><option value="lt">کوچک‌تر از</option><option value="ge">بزرگ‌تر یا مساوی</option><option value="le">کوچک‌تر یا مساوی</option><option value="eq">مساوی با</option><option value="text">متن شامل</option></select></label>' +
      '<label>مقدار: <input id="cfVal" dir="auto" inputmode="decimal"></label>' +
      '<div class="row">' + CF_COLORS.map((c, i) => '<button class="swatch' + (i === 0 ? ' on' : '') + '" data-c="' + i + '" style="background:' + c.bg + ';color:' + c.fg + '">' + c.n + '</button>').join('') + '</div>' +
      '<div class="row"><button class="btn" id="cfAdd">اضافه کن</button></div>' +
      '<div class="rules">' + rules.map((r, i) => '<div class="rule"><span dir="ltr">' + esc(r.range) + '</span> ' + ({ gt: '>', lt: '<', ge: '≥', le: '≤', eq: '=', text: 'شامل' })[r.op] + ' ' + esc(r.val) + ' <i style="background:' + r.bg + '"></i><button data-del="' + i + '" aria-label="حذف">✕</button></div>').join('') + '</div></div>';
    let ci = 0;
    ctx.el.querySelectorAll('.swatch').forEach((b) => b.addEventListener('click', () => { ci = +b.dataset.c; ctx.el.querySelectorAll('.swatch').forEach((x) => x.classList.toggle('on', x === b)); }));
    ctx.el.querySelector('#cfAdd').addEventListener('click', () => {
      const range = E.normDigits(ctx.el.querySelector('#cfRange').value.trim().toUpperCase().replace(/\s/g, ''));
      let val = E.normDigits(ctx.el.querySelector('#cfVal').value.trim());
      if (!E.parseRange(range)) return ctx.toast('محدوده درست نیست؛ مثلاً B2:B9');
      if (val === '') return ctx.toast('یه مقدار بنویس');
      const op = ctx.el.querySelector('#cfOp').value;
      if (op !== 'text' && op !== 'eq' && isNaN(Number(val))) return ctx.toast('برای این شرط باید عدد بنویسی');
      if (op !== 'text' && !isNaN(Number(val))) val = Number(val);
      ctx.before(); ctx.sheet.cf.push({ range, op, val, bg: CF_COLORS[ci].bg, fg: CF_COLORS[ci].fg }); ctx.changed(); cfPanel(ctx);
    });
    ctx.el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { ctx.before(); ctx.sheet.cf.splice(+b.dataset.del, 1); ctx.changed(); cfPanel(ctx); }));
  }

  function chartPanel(ctx) {
    const sh = ctx.sheet; const sel = ctx.sel(); const t = tableInfo(sh, sel);
    const heads = t.heads.map((h) => '<option value="' + h.col + '">' + esc(h.name) + ' (' + h.col + ')</option>').join('');
    ctx.el.innerHTML = '<div class="tool"><h4>📊 نمودار</h4><p class="muted">یه ستون برای برچسب‌ها (مثل اسم مدل) و یه ستون برای عددها انتخاب کن.</p>' +
      '<label>برچسب‌ها: <select id="chL">' + heads + '</select></label>' +
      '<label>عددها: <select id="chV">' + heads + '</select></label>' +
      '<div class="row"><button class="btn" data-t="bar">ستونی</button><button class="btn" data-t="line">خطی</button><button class="btn" data-t="pie">دایره‌ای</button></div></div>';
    const l = ctx.el.querySelector('#chL'), v = ctx.el.querySelector('#chV');
    l.value = t.heads[0].col; v.value = (t.heads[1] || t.heads[0]).col;
    ctx.el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
      ctx.before();
      sh.charts = [{ type: b.dataset.t, range: v.value + t.from + ':' + v.value + t.to, labels: l.value + t.from + ':' + l.value + t.to, title: '' }];
      ctx.changed();
    }));
  }

  function pivotPanel(ctx) {
    const sh = ctx.sheet; const t = tableInfo(sh, ctx.sel());
    const heads = t.heads.map((h) => '<option value="' + h.col + '">' + esc(h.name) + ' (' + h.col + ')</option>').join('');
    ctx.el.innerHTML = '<div class="tool"><h4>🧮 جدول خلاصه (پیوت)</h4><p class="muted">بر اساس یه ستون گروه‌بندی کن و عددها رو جمع بزن یا بشمار. جدول خلاصه کنار داده‌ها ساخته می‌شه.</p>' +
      '<label>گروه‌بندی بر اساس: <select id="pvG">' + heads + '</select></label>' +
      '<label>ستون عدد: <select id="pvV">' + heads + '</select></label>' +
      '<label>محاسبه: <select id="pvF"><option value="SUMIF">جمع</option><option value="COUNTIF">تعداد</option><option value="AVERAGEIF">میانگین</option></select></label>' +
      '<div class="row"><button class="btn" id="pvGo">بساز</button></div></div>';
    const g = ctx.el.querySelector('#pvG'), v = ctx.el.querySelector('#pvV');
    g.value = t.heads[0].col; v.value = (t.heads[t.heads.length - 1]).col;
    ctx.el.querySelector('#pvGo').addEventListener('click', () => {
      const gc = E.colToNum(g.value), vc = E.colToNum(v.value); const fn = ctx.el.querySelector('#pvF').value;
      const keys = []; for (let r = t.from; r <= t.to; r++) { const x = sh.value(E.addr(gc, r)); if (x !== null && !keys.some((k) => E.compare(k, x) === 0)) keys.push(x); }
      const at = ctx.pivotAt ? E.parseAddr(ctx.pivotAt) : { c: t.c2 + 2, r: 1 };
      ctx.before();
      sh.cols = Math.max(sh.cols, at.c + 1); sh.rows = Math.max(sh.rows, at.r + keys.length + 2);
      sh.setInput(E.addr(at.c, at.r), sh.value(E.addr(gc, t.hdr)) || 'گروه'); sh.setStyle(E.addr(at.c, at.r), { b: 1, bg: '#efe3ff' });
      sh.setInput(E.addr(at.c + 1, at.r), { SUMIF: 'جمع', COUNTIF: 'تعداد', AVERAGEIF: 'میانگین' }[fn]); sh.setStyle(E.addr(at.c + 1, at.r), { b: 1, bg: '#efe3ff' });
      const G = g.value, V = v.value;
      keys.forEach((k, i) => {
        const r = at.r + 1 + i; sh.setRaw(E.addr(at.c, r), k);
        const rg = '$' + G + '$' + t.from + ':$' + G + '$' + t.to; const vr = '$' + V + '$' + t.from + ':$' + V + '$' + t.to;
        sh.setRaw(E.addr(at.c + 1, r), fn === 'COUNTIF' ? '=COUNTIF(' + rg + ',' + E.addr(at.c, r) + ')' : '=' + fn + '(' + rg + ',' + E.addr(at.c, r) + ',' + vr + ')');
      });
      ctx.changed(); ctx.toast('جدول خلاصه ساخته شد');
    });
  }

  /* ---------- SVG chart renderer ---------- */
  function chartSvg(sheet, ch) {
    const vr = E.parseRange(ch.range), lr = E.parseRange(ch.labels); if (!vr) return '';
    const vals = [], labs = [];
    for (let r = vr.r1; r <= vr.r2; r++) { const v = sheet.value(E.addr(vr.c1, r)); vals.push(typeof v === 'number' ? v : 0); const l = lr ? sheet.value(E.addr(lr.c1, r)) : r; labs.push(l === null ? '' : String(l)); }
    const W = 520, H = 230, padL = 46, padB = 52, padT = 16, padR = 10;
    const max = Math.max(...vals, 1); const n = vals.length; let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="نمودار">';
    const short = (s) => (s.length > 9 ? s.slice(0, 8) + '…' : s);
    if (ch.type === 'pie') {
      const tot = vals.reduce((a, b) => a + b, 0) || 1; let ang = -Math.PI / 2; const cx = 120, cy = 118, R = 90;
      vals.forEach((v, i) => {
        const a2 = ang + (v / tot) * Math.PI * 2; const large = a2 - ang > Math.PI ? 1 : 0;
        if (v > 0) svg += '<path d="M' + cx + ' ' + cy + ' L' + (cx + R * Math.cos(ang)) + ' ' + (cy + R * Math.sin(ang)) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + (cx + R * Math.cos(a2)) + ' ' + (cy + R * Math.sin(a2)) + ' Z" fill="' + PALETTE[i % PALETTE.length] + '" stroke="#fff" stroke-width="2"/>';
        ang = a2;
        svg += '<rect x="250" y="' + (14 + i * 20) + '" width="12" height="12" rx="3" fill="' + PALETTE[i % PALETTE.length] + '"/><text x="268" y="' + (24 + i * 20) + '" font-size="12">' + esc(short(labs[i])) + ' — ' + Math.round((v / tot) * 100) + '%</text>';
      });
      return svg + '</svg>';
    }
    const iw = W - padL - padR, ih = H - padT - padB;
    for (let g = 0; g <= 4; g++) { const y = padT + ih - (ih * g) / 4; svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" opacity=".12"/><text x="' + (padL - 6) + '" y="' + (y + 4) + '" font-size="10" text-anchor="end" opacity=".7">' + E.formatNumber((max * g) / 4, 'sep').replace(/\.\d+$/, '') + '</text>'; }
    const bw = iw / n;
    if (ch.type === 'line') {
      const pts = vals.map((v, i) => [padL + bw * i + bw / 2, padT + ih - (v / max) * ih]);
      svg += '<polyline fill="none" stroke="' + PALETTE[1] + '" stroke-width="3" points="' + pts.map((p) => p.join(',')).join(' ') + '"/>';
      pts.forEach((p) => { svg += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="' + PALETTE[1] + '"/>'; });
    } else {
      vals.forEach((v, i) => { const h = (v / max) * ih; svg += '<rect x="' + (padL + bw * i + bw * 0.14) + '" y="' + (padT + ih - h) + '" width="' + bw * 0.72 + '" height="' + h + '" rx="5" fill="' + PALETTE[i % PALETTE.length] + '"/>'; });
    }
    labs.forEach((l, i) => { svg += '<text x="' + (padL + bw * i + bw / 2) + '" y="' + (H - padB + 16) + '" font-size="11" text-anchor="middle" transform="rotate(-24 ' + (padL + bw * i + bw / 2) + ' ' + (H - padB + 16) + ')">' + esc(short(l)) + '</text>'; });
    return svg + '</svg>';
  }

  root.Tools = { sort: sortPanel, filter: filterPanel, cf: cfPanel, chart: chartPanel, pivot: pivotPanel, chartSvg, tableInfo };
})(window);
