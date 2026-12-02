/* Mini spreadsheet engine: cells, formulas, functions, formats.
   Works in the browser (window.Engine) and in Node (module.exports). */
(function (root) {
  'use strict';

  const ERR = (c) => ({ err: c });
  const isErr = (v) => v !== null && typeof v === 'object' && !!v.err;
  const isRange = (v) => v !== null && typeof v === 'object' && !!v.rows;

  /* ---------- addresses ---------- */
  function colToNum(s) { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n; }
  function numToCol(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function parseAddr(a) {
    const m = /^\$?([A-Za-z]{1,3})\$?(\d{1,5})$/.exec(a);
    if (!m) return null;
    return { c: colToNum(m[1].toUpperCase()), r: +m[2] };
  }
  const addr = (c, r) => numToCol(c) + r;
  function parseRange(s) {
    const [a, b] = s.split(':');
    const p = parseAddr(a), q = parseAddr(b || a);
    if (!p || !q) return null;
    return { c1: Math.min(p.c, q.c), r1: Math.min(p.r, q.r), c2: Math.max(p.c, q.c), r2: Math.max(p.r, q.r) };
  }
  function eachCell(rg, fn) { for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) fn(addr(c, r), c, r); }

  /* ---------- text cleanup (forgiving input) ---------- */
  const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
  function normDigits(s) {
    return s.replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[٠-٩]/g, (d) => AR.indexOf(d));
  }
  function normLetters(s) { return s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ى/g, 'ی'); }
  function mapOutsideQuotes(s, fn) {
    return s.split(/("(?:[^"]|"")*")/).map((p, i) => (i % 2 ? p : fn(p))).join('');
  }
  function cleanFormula(s) {
    s = normLetters(normDigits(s)).replace(/[“”«»]/g, '"');
    return mapOutsideQuotes(s, (p) => p.replace(/،/g, ',').replace(/؛/g, ';').replace(/٪/g, '%').replace(/×/g, '*').replace(/÷/g, '/').replace(/−|–/g, '-').replace(/٫/g, '.'));
  }

  /* ---------- tokenizer ---------- */
  function syntax(msg) { return { syntax: msg }; }
  function tokenize(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"') {
        let j = i + 1, s = '', closed = false;
        while (j < src.length) {
          if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } closed = true; break; }
          s += src[j++];
        }
        if (!closed) throw syntax('گیومه (") باز مانده و بسته نشده.');
        t.push({ t: 'str', v: s }); i = j + 1; continue;
      }
      const rest = src.slice(i); let m;
      if ((m = /^\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?(?![A-Za-z0-9_(])/.exec(rest))) { t.push({ t: 'ref', v: m[0].toUpperCase() }); i += m[0].length; continue; }
      if ((m = /^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest))) { t.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))) {
        const name = m[0].toUpperCase(); i += m[0].length;
        if (src[i] === '(') t.push({ t: 'fn', v: name });
        else if (name === 'TRUE' || name === 'FALSE') t.push({ t: 'bool', v: name === 'TRUE' });
        else throw syntax('«' + m[0] + '» چیه؟ اگه متنه باید بین گیومه بذاری: "' + m[0] + '". اگه آدرس سلوله باید مثل B2 باشه.');
        continue;
      }
      const two = rest.slice(0, 2);
      if (two === '<=' || two === '>=' || two === '<>') { t.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/^&=<>(),;:%'.includes(ch)) { t.push({ t: 'op', v: ch === ';' ? ',' : ch }); i++; continue; }
      throw syntax('نشانه‌ی ناشناخته: «' + ch + '»');
    }
    return t;
  }

  /* ---------- parser ---------- */
  const astCache = new Map();
  function parse(src) {
    if (astCache.has(src)) return astCache.get(src);
    const toks = tokenize(src); let p = 0;
    const peek = () => toks[p];
    const isOp = (v) => toks[p] && toks[p].t === 'op' && toks[p].v === v;
    function expect(v) { if (!isOp(v)) throw syntax(v === ')' ? 'پرانتز بسته «)» کم داری.' : 'جای «' + v + '» اینجا خالیه.'); p++; }
    function expr() { return cmp(); }
    function cmp() {
      let l = cat();
      while (peek() && peek().t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(peek().v)) { const op = toks[p++].v; l = { n: 'bin', op, l, r: cat() }; }
      return l;
    }
    function cat() { let l = add(); while (isOp('&')) { p++; l = { n: 'bin', op: '&', l, r: add() }; } return l; }
    function add() { let l = mul(); while (isOp('+') || isOp('-')) { const op = toks[p++].v; l = { n: 'bin', op, l, r: mul() }; } return l; }
    function mul() { let l = pow(); while (isOp('*') || isOp('/')) { const op = toks[p++].v; l = { n: 'bin', op, l, r: pow() }; } return l; }
    function pow() { let l = unary(); while (isOp('^')) { p++; l = { n: 'bin', op: '^', l, r: unary() }; } return l; }
    function unary() {
      if (isOp('-')) { p++; return { n: 'neg', e: unary() }; }
      if (isOp('+')) { p++; return unary(); }
      return post();
    }
    function post() { let e = prim(); while (isOp('%')) { p++; e = { n: 'pct', e }; } return e; }
    function prim() {
      const k = toks[p];
      if (!k) throw syntax('فرمول ناقصه؛ بعد از آخرین علامت باید عدد یا سلول بیاد.');
      if (k.t === 'num') { p++; return { n: 'num', v: k.v }; }
      if (k.t === 'str') { p++; return { n: 'str', v: k.v }; }
      if (k.t === 'bool') { p++; return { n: 'bool', v: k.v }; }
      if (k.t === 'ref') { p++; return k.v.includes(':') ? { n: 'range', v: k.v } : { n: 'ref', v: k.v.replace(/\$/g, '') }; }
      if (k.t === 'fn') {
        p++; expect('('); const args = [];
        if (!isOp(')')) {
          for (;;) {
            if (isOp(',') || isOp(')')) args.push({ n: 'empty' }); else args.push(expr());
            if (isOp(',')) { p++; continue; }
            break;
          }
        }
        expect(')'); return { n: 'fn', name: k.v, args };
      }
      if (k.t === 'op' && k.v === '(') { p++; const e = expr(); expect(')'); return e; }
      throw syntax('اینجا «' + k.v + '» جاش نیست.');
    }
    const ast = expr();
    if (p < toks.length) throw syntax(toks[p].v === ')' ? 'یه پرانتز بسته «)» اضافه‌ست.' : 'بعد از «' + toks[p - 1].v + '» چیز اضافه‌ای هست. بین دو عدد/سلول یه علامت (+ - * /) لازمه.');
    astCache.set(src, ast);
    return ast;
  }

  /* ---------- coercion ---------- */
  function num(v) {
    if (isErr(v)) throw v;
    if (v === null || v === undefined) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') { const t = v.trim(); if (t === '') return 0; const n = Number(t); if (!isNaN(n)) return n; }
    throw ERR('#VALUE!');
  }
  function general(n) {
    if (Number.isInteger(n)) return String(n);
    return String(parseFloat(n.toPrecision(10)));
  }
  function str(v) {
    if (isErr(v)) throw v;
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return general(v);
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return String(v);
  }
  function bool(v) {
    if (isErr(v)) throw v;
    if (v === null) return false;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (typeof v === 'string') { const u = v.toUpperCase(); if (u === 'TRUE') return true; if (u === 'FALSE') return false; }
    throw ERR('#VALUE!');
  }
  const lc = (s) => normLetters(String(s)).toLowerCase();
  function compare(a, b) {
    if (isErr(a)) throw a; if (isErr(b)) throw b;
    if (a === null) a = (typeof b === 'string') ? '' : (typeof b === 'boolean' ? false : 0);
    if (b === null) b = (typeof a === 'string') ? '' : (typeof a === 'boolean' ? false : 0);
    const rank = (x) => (typeof x === 'number' ? 0 : typeof x === 'string' ? 1 : 2);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (typeof a === 'string') { const x = lc(a), y = lc(b); return x < y ? -1 : x > y ? 1 : 0; }
    return a < b ? -1 : a > b ? 1 : 0;
  }

  /* ---------- criteria (COUNTIF family) ---------- */
  function wildcard(pat) {
    const re = '^' + lc(pat).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    return new RegExp(re);
  }
  function makeCrit(c) {
    if (isRange(c)) c = c.rows[0][0];
    if (isErr(c)) throw c;
    if (typeof c === 'number') return (v) => typeof v === 'number' && v === c;
    if (typeof c === 'boolean') return (v) => v === c;
    if (c === null) return (v) => v === null || v === '';
    let s = String(c), op = '=';
    const m = /^(<=|>=|<>|<|>|=)/.exec(s);
    if (m) { op = m[1]; s = s.slice(op.length); }
    const n = s.trim() === '' ? NaN : Number(s);
    if (!isNaN(n)) {
      return (v) => {
        const isNum = typeof v === 'number';
        if (op === '=') return isNum && v === n;
        if (op === '<>') return !(isNum && v === n);
        if (!isNum) return false;
        return op === '>' ? v > n : op === '<' ? v < n : op === '>=' ? v >= n : v <= n;
      };
    }
    if (op === '=' || op === '<>') {
      const re = wildcard(s);
      return (v) => { const hit = typeof v === 'string' && re.test(lc(v)); return op === '=' ? (s === '' ? (v === null || v === '') : hit) : !hit; };
    }
    return (v) => typeof v === 'string' && (op === '>' ? lc(v) > lc(s) : op === '<' ? lc(v) < lc(s) : op === '>=' ? lc(v) >= lc(s) : lc(v) <= lc(s));
  }
  const flatR = (r) => (isRange(r) ? [].concat(...r.rows) : [r]);
  function matchRows(pairs) { // pairs: [range, crit, ...]
    const lists = [];
    for (let i = 0; i < pairs.length; i += 2) {
      const cells = flatR(pairs[i]); lists.push({ cells, fn: makeCrit(pairs[i + 1]) });
    }
    const n = lists[0].cells.length; const out = [];
    for (let k = 0; k < n; k++) {
      let ok = true;
      for (const l of lists) { if (l.cells.length !== n) throw ERR('#VALUE!'); if (!l.fn(l.cells[k])) { ok = false; break; } }
      if (ok) out.push(k);
    }
    return out;
  }

  /* ---------- number formatting for TEXT() and cells ---------- */
  function addSep(n, dec) {
    const neg = n < 0; const fixed = Math.abs(n).toFixed(dec);
    const [i, d] = fixed.split('.');
    const withSep = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg && Number(fixed) !== 0 ? '-' : '') + withSep + (d ? '.' + d : '');
  }
  function textFormat(v, f) {
    if (typeof v !== 'number') return str(v);
    const pct = /%$/.test(f); const dec = (f.split('.')[1] || '').replace(/[^0#]/g, '').length;
    const sep = f.includes(',');
    let n = pct ? v * 100 : v;
    n = Math.round((n + Number.EPSILON * Math.sign(n)) * 10 ** dec) / 10 ** dec;
    let out = sep ? addSep(n, dec) : n.toFixed(dec);
    const lead = (f.split('.')[0].match(/0/g) || []).length;
    if (!sep && lead > 1) { const [i, d] = out.replace('-', '').split('.'); out = (n < 0 ? '-' : '') + i.padStart(lead, '0') + (d ? '.' + d : ''); }
    return out + (pct ? '%' : '');
  }
  function formatNumber(v, fmt) {
    switch (fmt) {
      case 'sep': return addSep(v, Number.isInteger(v) ? 0 : 2);
      case 'toman': return addSep(Math.round(v), 0) + ' ت';
      case 'pct': return String(parseFloat((v * 100).toFixed(2))) + '%';
      case 'dec2': return v.toFixed(2);
      case 'int': return String(Math.round(v));
      default: return general(v);
    }
  }

  /* ---------- functions ---------- */
  function collect(args) {
    const out = [];
    for (const a of args) {
      if (isRange(a)) { for (const row of a.rows) for (const v of row) { if (isErr(v)) throw v; if (typeof v === 'number') out.push(v); } }
      else { if (isErr(a)) throw a; if (a === null) continue; out.push(num(a)); }
    }
    return out;
  }
  const roundTo = (x, n) => {
    if (n < 0) { const g = 10 ** -n; return Math.sign(x) * Math.round(Math.abs(x) / g + 1e-9) * g; }
    const f = 10 ** n; return Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9) / f;
  };
  function arr1(r) { return flatR(r); }
  function to2D(r) { return isRange(r) ? r.rows : [[r]]; }

  const F = {
    SUM: (a) => collect(a).reduce((x, y) => x + y, 0),
    AVERAGE: (a) => { const n = collect(a); if (!n.length) throw ERR('#DIV/0!'); return n.reduce((x, y) => x + y, 0) / n.length; },
    MIN: (a) => { const n = collect(a); return n.length ? Math.min(...n) : 0; },
    MAX: (a) => { const n = collect(a); return n.length ? Math.max(...n) : 0; },
    MEDIAN: (a) => { const n = collect(a).sort((x, y) => x - y); if (!n.length) throw ERR('#NUM!'); const m = n.length >> 1; return n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2; },
    COUNT: (a) => { let c = 0; for (const x of a) { if (isRange(x)) { for (const v of flatR(x)) if (typeof v === 'number') c++; } else if (typeof x === 'number') c++; } return c; },
    COUNTA: (a) => { let c = 0; for (const x of a) for (const v of flatR(x)) if (v !== null && v !== '') c++; return c; },
    COUNTBLANK: (a) => { let c = 0; for (const x of a) for (const v of flatR(x)) if (v === null || v === '') c++; return c; },
    LARGE: ([r, k]) => { const n = collect([r]).sort((x, y) => y - x); const i = num(k) - 1; if (i < 0 || i >= n.length) throw ERR('#NUM!'); return n[i]; },
    SMALL: ([r, k]) => { const n = collect([r]).sort((x, y) => x - y); const i = num(k) - 1; if (i < 0 || i >= n.length) throw ERR('#NUM!'); return n[i]; },
    ROUND: ([x, n]) => roundTo(num(x), n === undefined || n === null ? 0 : num(n)),
    ROUNDUP: ([x, n]) => {
      const d = n == null ? 0 : num(n); const v = num(x);
      if (d < 0) { const g = 10 ** -d; return Math.sign(v) * Math.ceil(Math.abs(v) / g - 1e-9) * g; }
      const f = 10 ** d; return Math.sign(v) * Math.ceil(Math.abs(v) * f - 1e-9) / f;
    },
    ROUNDDOWN: ([x, n]) => {
      const d = n == null ? 0 : num(n); const v = num(x);
      if (d < 0) { const g = 10 ** -d; return Math.sign(v) * Math.floor(Math.abs(v) / g + 1e-9) * g; }
      const f = 10 ** d; return Math.sign(v) * Math.floor(Math.abs(v) * f + 1e-9) / f;
    },
    CEILING: ([x, s]) => { const sg = num(s); if (sg === 0) return 0; return Math.ceil(num(x) / sg - 1e-9) * sg; },
    FLOOR: ([x, s]) => { const sg = num(s); if (sg === 0) return 0; return Math.floor(num(x) / sg + 1e-9) * sg; },
    ABS: ([x]) => Math.abs(num(x)),
    INT: ([x]) => Math.floor(num(x)),
    MOD: ([x, y]) => { const d = num(y); if (d === 0) throw ERR('#DIV/0!'); const v = num(x); return v - d * Math.floor(v / d); },
    POWER: ([x, y]) => num(x) ** num(y),
    SQRT: ([x]) => { const v = num(x); if (v < 0) throw ERR('#NUM!'); return Math.sqrt(v); },
    PRODUCT: (a) => collect(a).reduce((x, y) => x * y, 1),
    SUMPRODUCT: (a) => {
      const lists = a.map((r) => flatR(r)); const n = lists[0].length; let s = 0;
      for (const l of lists) if (l.length !== n) throw ERR('#VALUE!');
      for (let i = 0; i < n; i++) { let p = 1; for (const l of lists) { const v = l[i]; if (isErr(v)) throw v; p *= typeof v === 'number' ? v : 0; } s += p; }
      return s;
    },
    AND: (a) => { let r = true; for (const x of a) for (const v of flatR(x)) { if (v === null) continue; if (!bool(v)) r = false; } return r; },
    OR: (a) => { let r = false; for (const x of a) for (const v of flatR(x)) { if (v === null) continue; if (bool(v)) r = true; } return r; },
    NOT: ([x]) => !bool(x),
    ISNUMBER: ([x]) => typeof x === 'number',
    ISTEXT: ([x]) => typeof x === 'string',
    ISBLANK: ([x]) => x === null,
    SUMIF: ([rg, c, sr]) => {
      const idx = matchRows([rg, c]); const src = flatR(sr === undefined || sr === null ? rg : sr);
      return idx.reduce((s, k) => s + (typeof src[k] === 'number' ? src[k] : 0), 0);
    },
    COUNTIF: ([rg, c]) => matchRows([rg, c]).length,
    AVERAGEIF: ([rg, c, sr]) => {
      const idx = matchRows([rg, c]); const src = flatR(sr === undefined || sr === null ? rg : sr);
      const v = idx.map((k) => src[k]).filter((x) => typeof x === 'number'); if (!v.length) throw ERR('#DIV/0!');
      return v.reduce((x, y) => x + y, 0) / v.length;
    },
    SUMIFS: ([sr, ...rest]) => { const src = flatR(sr); return matchRows(rest).reduce((s, k) => s + (typeof src[k] === 'number' ? src[k] : 0), 0); },
    COUNTIFS: (a) => matchRows(a).length,
    AVERAGEIFS: ([sr, ...rest]) => {
      const src = flatR(sr); const v = matchRows(rest).map((k) => src[k]).filter((x) => typeof x === 'number');
      if (!v.length) throw ERR('#DIV/0!'); return v.reduce((x, y) => x + y, 0) / v.length;
    },
    CONCAT: (a) => a.map((x) => flatR(x).map(str).join('')).join(''),
    CONCATENATE: (a) => a.map((x) => flatR(x).map(str).join('')).join(''),
    TEXTJOIN: ([d, skip, ...rest]) => {
      const parts = []; for (const x of rest) for (const v of flatR(x)) { if (isErr(v)) throw v; if (bool(skip) && (v === null || v === '')) continue; parts.push(str(v)); }
      return parts.join(str(d));
    },
    UPPER: ([x]) => str(x).toUpperCase(),
    LOWER: ([x]) => str(x).toLowerCase(),
    PROPER: ([x]) => str(x).toLowerCase().replace(/(^|[^A-Za-z])([a-z])/g, (m, a, b) => a + b.toUpperCase()),
    LEN: ([x]) => [...str(x)].length,
    TRIM: ([x]) => str(x).trim().replace(/\s+/g, ' '),
    LEFT: ([x, n]) => [...str(x)].slice(0, n == null ? 1 : num(n)).join(''),
    RIGHT: ([x, n]) => { const c = [...str(x)]; const k = n == null ? 1 : num(n); return k === 0 ? '' : c.slice(-k).join(''); },
    MID: ([x, s, n]) => [...str(x)].slice(num(s) - 1, num(s) - 1 + num(n)).join(''),
    SUBSTITUTE: ([x, a, b]) => str(x).split(str(a)).join(str(b)),
    REPT: ([x, n]) => str(x).repeat(Math.max(0, num(n))),
    TEXT: ([v, f]) => textFormat(v === null ? 0 : v, str(f)),
    VALUE: ([x]) => num(x),
    VLOOKUP: ([v, tbl, ci, ap]) => {
      const rows = to2D(tbl); const col = num(ci) - 1;
      if (col < 0 || col >= (rows[0] || []).length) throw ERR('#REF!');
      const approx = ap === undefined || ap === null ? true : bool(ap);
      if (!approx) {
        for (const r of rows) if (r[0] !== null && compare(r[0], v) === 0 && typeof r[0] === typeof v) return r[col];
        throw ERR('#N/A');
      }
      let hit = null;
      for (const r of rows) { if (r[0] === null) continue; if (typeof r[0] === typeof v && compare(r[0], v) <= 0) hit = r; else if (typeof r[0] === typeof v) break; }
      if (!hit) throw ERR('#N/A'); return hit[col];
    },
    XLOOKUP: ([v, la, ra, nf]) => {
      const l = flatR(la), r = flatR(ra);
      for (let i = 0; i < l.length; i++) if (l[i] !== null && typeof l[i] === typeof v && compare(l[i], v) === 0) return r[i];
      if (nf !== undefined && nf !== null) return nf; throw ERR('#N/A');
    },
    MATCH: ([v, rg, t]) => {
      const l = flatR(rg); const type = t == null ? 1 : num(t);
      if (type === 0) { for (let i = 0; i < l.length; i++) if (l[i] !== null && typeof l[i] === typeof v && compare(l[i], v) === 0) return i + 1; throw ERR('#N/A'); }
      let best = -1;
      for (let i = 0; i < l.length; i++) { if (typeof l[i] !== typeof v) continue; const c = compare(l[i], v); if (type > 0 ? c <= 0 : c >= 0) best = i; else break; }
      if (best < 0) throw ERR('#N/A'); return best + 1;
    },
    INDEX: ([rg, r, c]) => {
      const rows = to2D(rg); let ri = r == null ? 0 : num(r), ci = c == null ? 0 : num(c);
      if (rows.length === 1 && c == null) { ci = ri; ri = 1; }
      if (ri < 1 || ci < 1 && c != null || ri > rows.length) throw ERR('#REF!');
      if (ci === 0) ci = 1;
      if (ci > rows[0].length) throw ERR('#REF!');
      return rows[ri - 1][ci - 1];
    },
    ROW: ([x], ctx) => (isRange(x) ? x.r1 : ctx.self ? parseAddr(ctx.self).r : 1),
    COLUMN: ([x], ctx) => (isRange(x) ? x.c1 : ctx.self ? parseAddr(ctx.self).c : 1),
    TODAY: () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 864e5); },
  };
  const LAZY = {
    IF: (args, ev) => {
      if (args.length < 2) throw ERR('#VALUE!');
      const c = bool(ev(args[0]));
      const pick = c ? args[1] : args[2];
      if (!pick) return c;
      if (pick.n === 'empty') return 0;
      return ev(pick);
    },
    IFERROR: (args, ev) => {
      try { const v = ev(args[0]); if (isErr(v)) return ev(args[1]); return v; } catch (e) { if (isErr(e)) return ev(args[1]); throw e; }
    },
    IFS: (args, ev) => { for (let i = 0; i + 1 < args.length; i += 2) if (bool(ev(args[i]))) return ev(args[i + 1]); throw ERR('#N/A'); },
  };
  const FUNCTION_NAMES = Object.keys(F).concat(Object.keys(LAZY));

  /* ---------- formula shifting (copy / fill down) ---------- */
  function shiftFormula(raw, dr, dc) {
    if (typeof raw !== 'string' || raw[0] !== '=') return raw;
    return mapOutsideQuotes(raw, (p) => p.replace(/(?<![A-Za-z0-9_.$])(\$?)([A-Za-z]{1,3})(\$?)(\d{1,5})(?![A-Za-z0-9_(])/g, (m, d1, col, d2, row) => {
      let c = colToNum(col.toUpperCase()), r = +row;
      if (!d1) c += dc; if (!d2) r += dr;
      if (c < 1 || r < 1) return '#REF!';
      return d1 + numToCol(c) + d2 + r;
    }));
  }
  function refsIn(raw) {
    const out = [];
    if (typeof raw !== 'string' || raw[0] !== '=') return out;
    mapOutsideQuotes(raw, (p) => { p.replace(/(?<![A-Za-z0-9_.])(\$?[A-Za-z]{1,3}\$?\d{1,5}(?::\$?[A-Za-z]{1,3}\$?\d{1,5})?)(?![A-Za-z0-9_(])/g, (m) => { out.push(m.replace(/\$/g, '').toUpperCase()); return m; }); return p; });
    return out;
  }

  /* ---------- input parsing ---------- */
  function parseInput(text) {
    // returns {raw, fmt?}
    let s = String(text);
    if (s.trim() === '') return { raw: '' };
    if (s.trim()[0] === '=') return { raw: cleanFormula(s.trim()) };
    const d = normLetters(normDigits(s)).trim().replace(/٫/g, '.');
    let m;
    if ((m = /^(-?\d+(?:\.\d+)?)\s*%$/.exec(d.replace(/٪/g, '%')))) return { raw: parseFloat(m[1]) / 100, fmt: 'pct' };
    if (/^-?\d+(?:\.\d+)?$/.test(d)) return { raw: parseFloat(d) };
    if (/^-?\d{1,3}(?:[,،]\d{3})+(?:\.\d+)?$/.test(d)) return { raw: parseFloat(d.replace(/[,،]/g, '')), fmt: 'sep' };
    if (/^(TRUE|FALSE)$/i.test(d)) return { raw: d.toUpperCase() === 'TRUE' ? true : false };
    return { raw: normLetters(normDigits(s)).trim() };
  }
  function checkFormula(raw) {
    try { parse(raw.slice(1)); return null; } catch (e) { return e && e.syntax ? e.syntax : 'فرمول درست نیست.'; }
  }

  /* ---------- Sheet ---------- */
  class Sheet {
    constructor(o) {
      o = o || {};
      this.rows = o.rows || 14; this.cols = o.cols || 6;
      this.cells = {}; this.colW = Object.assign({}, o.colW);
      this.cf = []; this.charts = []; this.filter = null; this.merged = [];
      this._cache = new Map(); this._stack = new Set();
    }
    static from(data) {
      const sh = new Sheet({ rows: data.rows, cols: data.cols, colW: data.colW });
      sh.tables = data.tables || null; sh.tableHdr = data.hdr || 1; sh.pivotAt = data.pivotAt || null;
      for (const [a, v] of Object.entries(data.cells || {})) sh.setRaw(a, v);
      for (const [a, s] of Object.entries(data.styles || {})) sh.setStyle(a, s);
      return sh;
    }
    snapshot() {
      return JSON.parse(JSON.stringify({ rows: this.rows, cols: this.cols, colW: this.colW, cells: this.cells, cf: this.cf, charts: this.charts, filter: this.filter }));
    }
    restore(s) {
      this.rows = s.rows; this.cols = s.cols; this.colW = s.colW || {}; this.cells = s.cells || {}; this.cf = s.cf || []; this.charts = s.charts || []; this.filter = s.filter || null; this.invalidate();
    }
    invalidate() { this._cache = new Map(); }
    cell(a) { return this.cells[a]; }
    raw(a) { const c = this.cells[a]; return c && c.raw !== undefined ? c.raw : ''; }
    style(a) { const c = this.cells[a]; return (c && c.s) || {}; }
    _ensure(a) { return this.cells[a] || (this.cells[a] = {}); }
    _prune(a) { const c = this.cells[a]; if (c && (c.raw === undefined || c.raw === '') && (!c.s || !Object.keys(c.s).length)) delete this.cells[a]; }
    setRaw(a, raw) {
      if (typeof raw === 'string' && raw[0] !== '=' && raw !== '') raw = normLetters(raw);
      const c = this._ensure(a);
      if (raw === '' || raw === undefined || raw === null) delete c.raw; else c.raw = raw;
      this._prune(a); this.invalidate();
    }
    /** type text like a person does; returns {ok, error?} */
    setInput(a, text) {
      const p = parseInput(text);
      if (typeof p.raw === 'string' && p.raw[0] === '=') {
        const e = checkFormula(p.raw); if (e) return { ok: false, error: e };
      }
      this.setRaw(a, p.raw);
      if (p.fmt && !this.style(a).fmt) this.setStyle(a, { fmt: p.fmt });
      return { ok: true };
    }
    setStyle(a, patch) {
      const c = this._ensure(a); c.s = Object.assign({}, c.s || {}, patch);
      for (const k of Object.keys(c.s)) if (c.s[k] === null || c.s[k] === false || c.s[k] === undefined) delete c.s[k];
      if (!Object.keys(c.s).length) delete c.s;
      this._prune(a);
    }
    clear(a) { delete this.cells[a]; this.invalidate(); }
    isFormula(a) { const r = this.raw(a); return typeof r === 'string' && r[0] === '='; }
    value(a) { return this._eval(a); }
    _eval(a) {
      if (this._cache.has(a)) return this._cache.get(a);
      if (this._stack.has(a)) return ERR('#CIRC!');
      const raw = this.raw(a); let v = null;
      if (raw === '' || raw === undefined) v = null;
      else if (typeof raw === 'string' && raw[0] === '=') {
        this._stack.add(a);
        try {
          const r = this._node(parse(raw.slice(1)), a);
          v = isRange(r) ? (r.rows[0] && r.rows[0][0] !== undefined ? r.rows[0][0] : null) : r;
          if (v === undefined) v = null;
        } catch (e) {
          if (isErr(e)) v = e; else if (e && e.syntax) v = ERR('#NAME?'); else throw e;
        }
        this._stack.delete(a);
      } else v = raw;
      this._cache.set(a, v); return v;
    }
    _range(rg) {
      const rows = [];
      for (let r = rg.r1; r <= rg.r2; r++) { const row = []; for (let c = rg.c1; c <= rg.c2; c++) row.push(this._eval(addr(c, r))); rows.push(row); }
      return { rows, r1: rg.r1, c1: rg.c1, r2: rg.r2, c2: rg.c2 };
    }
    _node(n, self) {
      const ev = (x) => this._node(x, self);
      const sc = (x) => { const v = ev(x); if (isRange(v)) return v.rows[0][0]; return v; };
      switch (n.n) {
        case 'num': case 'str': case 'bool': return n.v;
        case 'empty': return null;
        case 'ref': return this._eval(n.v);
        case 'range': { const rg = parseRange(n.v.replace(/\$/g, '')); if (!rg) throw ERR('#REF!'); return this._range(rg); }
        case 'neg': return -num(sc(n.e));
        case 'pct': return num(sc(n.e)) / 100;
        case 'bin': {
          const a = sc(n.l), b = sc(n.r);
          switch (n.op) {
            case '+': return num(a) + num(b);
            case '-': return num(a) - num(b);
            case '*': return num(a) * num(b);
            case '/': { const d = num(b); if (d === 0) throw ERR('#DIV/0!'); return num(a) / d; }
            case '^': return num(a) ** num(b);
            case '&': return str(a) + str(b);
            case '=': return compare(a, b) === 0;
            case '<>': return compare(a, b) !== 0;
            case '<': return compare(a, b) < 0;
            case '>': return compare(a, b) > 0;
            case '<=': return compare(a, b) <= 0;
            case '>=': return compare(a, b) >= 0;
          }
          throw ERR('#VALUE!');
        }
        case 'fn': {
          if (LAZY[n.name]) return LAZY[n.name](n.args, ev);
          const f = F[n.name]; if (!f) throw ERR('#NAME?');
          const args = n.args.map((x) => { const v = ev(x); return v; });
          const r = f(args, { self });
          return r === undefined ? null : r;
        }
      }
      throw ERR('#VALUE!');
    }
    /** what the cell shows */
    display(a) {
      const v = this.value(a); const st = this.style(a);
      if (isErr(v)) return { text: v.err, err: true, align: 'c' };
      if (v === null) return { text: '', align: 'l' };
      if (typeof v === 'number') return { text: formatNumber(v, st.fmt), align: st.al || 'r', num: true };
      if (typeof v === 'boolean') return { text: v ? 'TRUE' : 'FALSE', align: st.al || 'c' };
      return { text: String(v), align: st.al || 'l' };
    }
    usedRange() {
      let r2 = 0, c2 = 0;
      for (const a of Object.keys(this.cells)) { const p = parseAddr(a); if (p.r > r2) r2 = p.r; if (p.c > c2) c2 = p.c; }
      return { r1: 1, c1: 1, r2, c2 };
    }
    hiddenRows() {
      const h = new Set(); const f = this.filter; if (!f) return h;
      const col = colToNum(f.col);
      for (let r = f.from; r <= f.to; r++) {
        const v = this._eval(addr(col, r)); const t = v === null ? '' : typeof v === 'number' ? general(v) : String(v);
        if (!f.vals.includes(t)) h.add(r);
      }
      return h;
    }
    /** sort rows from..to by a column; keeps formulas working by shifting row refs */
    sortRows(col, from, to, dir, c1, c2) {
      c1 = c1 || 1; c2 = c2 || this.cols;
      const ci = colToNum(col); const rows = [];
      for (let r = from; r <= to; r++) {
        const cells = {}; for (let c = c1; c <= c2; c++) { const a = addr(c, r); if (this.cells[a]) cells[c] = JSON.parse(JSON.stringify(this.cells[a])); }
        rows.push({ r, cells, key: this._eval(addr(ci, r)) });
      }
      rows.sort((x, y) => {
        const a = x.key, b = y.key;
        if (a === null && b === null) return 0; if (a === null) return 1; if (b === null) return -1;
        const c = compare(a, b); return dir === 'desc' ? -c : c;
      });
      for (let r = from; r <= to; r++) for (let c = c1; c <= c2; c++) delete this.cells[addr(c, r)];
      rows.forEach((row, i) => {
        const nr = from + i;
        for (const [c, cell] of Object.entries(row.cells)) {
          if (typeof cell.raw === 'string' && cell.raw[0] === '=') cell.raw = shiftFormula(cell.raw, nr - row.r, 0);
          this.cells[addr(+c, nr)] = cell;
        }
      });
      this.invalidate();
    }
    /** copy a cell (value+style) to another, shifting formula refs */
    copyCell(from, to) {
      const f = parseAddr(from), t = parseAddr(to); const src = this.cells[from];
      if (!src) { delete this.cells[to]; this.invalidate(); return; }
      const c = JSON.parse(JSON.stringify(src));
      if (typeof c.raw === 'string' && c.raw[0] === '=') c.raw = shiftFormula(c.raw, t.r - f.r, t.c - f.c);
      this.cells[to] = c; this.invalidate();
    }
    /** conditional format result for a cell */
    condStyle(a) {
      const v = this.value(a); const p = parseAddr(a); let out = null;
      for (const rule of this.cf) {
        const rg = parseRange(rule.range); if (!rg) continue;
        if (p.c < rg.c1 || p.c > rg.c2 || p.r < rg.r1 || p.r > rg.r2) continue;
        if (typeof v !== 'number' && !(rule.op === 'text' || rule.op === 'eq' && typeof v === 'string')) continue;
        let hit = false; const x = rule.val;
        switch (rule.op) {
          case 'gt': hit = v > x; break; case 'lt': hit = v < x; break; case 'ge': hit = v >= x; break; case 'le': hit = v <= x; break;
          case 'eq': hit = typeof v === 'string' ? lc(v) === lc(String(x)) : v === Number(x); break;
          case 'text': hit = typeof v === 'string' && lc(v).includes(lc(String(x))); break;
        }
        if (hit) out = { bg: rule.bg, fg: rule.fg };
      }
      return out;
    }
  }

  /* ---------- checking helpers (used by lessons and tests) ---------- */
  function sameValue(v, want) {
    if (isErr(v)) return false;
    if (typeof want === 'number') return typeof v === 'number' && Math.abs(v - want) <= Math.max(1e-6, Math.abs(want) * 1e-9);
    if (typeof want === 'boolean') return v === want;
    if (want === '' || want === null) return v === null || v === '';
    return typeof v === 'string' && lc(v.trim()) === lc(String(want).trim());
  }

  const api = {
    Sheet, parse, tokenize, parseAddr, parseRange, addr, colToNum, numToCol, eachCell, shiftFormula, refsIn, parseInput,
    normDigits, cleanFormula, checkFormula, formatNumber, textFormat, addSep, general, sameValue, isErr, FUNCTION_NAMES, compare, lc,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
