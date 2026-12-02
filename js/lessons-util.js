/* Helpers for writing lesson data. Loaded before the lesson files. */
(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;
  const HDR = { b: 1, bg: '#efe3ff' };

  /** table(rows, {at:'A1', hdr:true, fmt:{C:'sep'}, bd:true}) -> {cells, styles} ; rows = array of arrays; '' or null = empty */
  function table(rows, o) {
    o = o || {}; const at = E.parseAddr(o.at || 'A1'); const cells = {}, styles = {};
    rows.forEach((row, ri) => row.forEach((v, ci) => {
      if (v === '' || v === null || v === undefined) return;
      const a = E.addr(at.c + ci, at.r + ri); cells[a] = v;
      const col = E.numToCol(at.c + ci);
      if (o.hdr !== false && ri === 0) styles[a] = Object.assign({}, HDR);
      else if (o.fmt && o.fmt[col]) styles[a] = Object.assign(styles[a] || {}, { fmt: o.fmt[col] });
    }));
    return { cells, styles };
  }
  /** merge several tables + sheet options into a lesson `data` object */
  function data(opt, ...parts) {
    const d = Object.assign({ rows: 12, cols: 5, colW: {} }, opt, { cells: {}, styles: {} });
    parts.forEach((p) => { Object.assign(d.cells, p.cells); Object.assign(d.styles, p.styles); });
    return d;
  }
  /** style a list of addresses */
  function style(addrs, st) { const s = {}; addrs.forEach((a) => { s[a] = Object.assign({}, st); }); return s; }
  /** one lesson level */
  function level(l) { (root.LEVELS = root.LEVELS || []).push(l); return l; }
  const api = { table, data, style, level, HDR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LX = api;
})(typeof window !== 'undefined' ? window : globalThis);
