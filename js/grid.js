/* Touch-friendly spreadsheet grid view. */
(function (root) {
  'use strict';
  const E = root.Engine;
  const MARKS = ['#e4572e', '#2e86ab', '#7a4eab', '#2fa36b', '#d4a017', '#c2185b'];
  const RTL_RE = /[֐-ࣿ]/;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  class GridView {
    constructor(wrap, handlers) {
      this.wrap = wrap; this.h = handlers || {};
      this.sheet = null; this.tds = {}; this.marks = [];
      this.sel = { r1: 1, c1: 1, r2: 1, c2: 1 }; this.anchor = { r: 1, c: 1 };
      this.armed = false; this.dragging = false; this.dragged = false;
      this.wrap.addEventListener('click', (e) => this.onClick(e));
      this.wrap.addEventListener('mousedown', (e) => this.onMouseDown(e));
      this.wrap.addEventListener('pointerdown', (e) => this.onPointerDown(e));
      this.wrap.addEventListener('pointermove', (e) => this.onPointerMove(e));
      this.wrap.addEventListener('pointerup', (e) => this.onPointerUp(e));
      this.wrap.addEventListener('pointercancel', (e) => this.onPointerUp(e));
    }

    setSheet(sheet) { this.sheet = sheet; this.render(); }

    selStr() {
      const s = this.sel; const a = E.addr(s.c1, s.r1);
      return s.r1 === s.r2 && s.c1 === s.c2 ? a : a + ':' + E.addr(s.c2, s.r2);
    }
    activeCell() { return E.addr(this.anchor.c, this.anchor.r); }
    isSingle() { return this.sel.r1 === this.sel.r2 && this.sel.c1 === this.sel.c2; }
    cellsInSel() { const out = []; E.eachCell(this.sel, (a) => out.push(a)); return out; }

    render() {
      const sh = this.sheet; if (!sh) return;
      this._dim = sh.rows + 'x' + sh.cols;
      let html = '<div class="gin" dir="ltr"><table class="gt"><colgroup><col class="rhc">';
      for (let c = 1; c <= sh.cols; c++) html += '<col style="width:' + (sh.colW[E.numToCol(c)] || 96) + 'px">';
      html += '</colgroup><thead><tr><th class="corner" data-all="1"></th>';
      for (let c = 1; c <= sh.cols; c++) html += '<th class="ch" data-c="' + c + '">' + E.numToCol(c) + '</th>';
      html += '</tr></thead><tbody>';
      for (let r = 1; r <= sh.rows; r++) {
        html += '<tr data-r="' + r + '"><th class="rh" data-r="' + r + '">' + r + '</th>';
        for (let c = 1; c <= sh.cols; c++) html += '<td data-a="' + E.addr(c, r) + '"></td>';
        html += '</tr>';
      }
      html += '</tbody></table><div class="fillh" id="fillH" hidden></div></div>';
      this.wrap.innerHTML = html;
      this.tds = {};
      this.wrap.querySelectorAll('td[data-a]').forEach((td) => { this.tds[td.dataset.a] = td; });
      this.fillH = this.wrap.querySelector('#fillH');
      this.update();
    }

    setMarks(raw) {
      this.marks = [];
      E.refsIn(raw).slice(0, MARKS.length).forEach((ref, i) => { const rg = E.parseRange(ref); if (rg) this.marks.push({ rg, color: MARKS[i % MARKS.length], ref }); });
      this.updateMarks();
    }
    clearMarks() { this.marks = []; this.updateMarks(); }

    update() {
      const sh = this.sheet; if (!sh) return;
      if (this._dim && this._dim !== sh.rows + 'x' + sh.cols) { this.render(); return; }
      sh.invalidate();
      const hidden = sh.hiddenRows();
      this.wrap.querySelectorAll('tr[data-r]').forEach((tr) => { tr.classList.toggle('hid', hidden.has(+tr.dataset.r)); });
      for (const a of Object.keys(this.tds)) {
        const td = this.tds[a]; const d = sh.display(a); const st = sh.style(a); const cs = sh.condStyle(a);
        td.textContent = d.text;
        let cls = '';
        if (d.err) cls += ' err';
        if (st.b) cls += ' b';
        if (st.bd) cls += ' bd';
        const rtl = typeof d.text === 'string' && RTL_RE.test(d.text) && !d.num;
        const al = st.al || (d.num ? 'r' : rtl ? 'r' : d.align);
        cls += ' a-' + (al === 'c' ? 'c' : al === 'r' ? 'r' : 'l');
        if (rtl) cls += ' rtl';
        td.className = cls.trim();
        const bg = (cs && cs.bg) || st.bg; td.style.background = bg || '';
        const fg = (cs && cs.fg) || st.fg || (bg ? '#2a1f35' : ''); td.style.color = fg;
      }
      this.updateSel(); this.updateMarks();
    }

    updateSel() {
      const s = this.sel;
      for (const a of Object.keys(this.tds)) {
        const p = E.parseAddr(a); const td = this.tds[a];
        const inr = p.r >= s.r1 && p.r <= s.r2 && p.c >= s.c1 && p.c <= s.c2;
        td.classList.toggle('inr', inr && !(s.r1 === s.r2 && s.c1 === s.c2));
        td.classList.toggle('act', p.r === this.anchor.r && p.c === this.anchor.c);
      }
      this.wrap.querySelectorAll('th.ch').forEach((th) => th.classList.toggle('on', +th.dataset.c >= s.c1 && +th.dataset.c <= s.c2));
      this.wrap.querySelectorAll('th.rh').forEach((th) => th.classList.toggle('on', +th.dataset.r >= s.r1 && +th.dataset.r <= s.r2));
      this.placeHandle();
    }

    updateMarks() {
      for (const a of Object.keys(this.tds)) { const td = this.tds[a]; td.style.removeProperty('--mk'); td.classList.remove('mk', 'mk-t', 'mk-b', 'mk-l', 'mk-r'); }
      for (const m of this.marks) {
        E.eachCell(m.rg, (a, c, r) => {
          const td = this.tds[a]; if (!td) return;
          td.style.setProperty('--mk', m.color); td.classList.add('mk');
          if (r === m.rg.r1) td.classList.add('mk-t'); if (r === m.rg.r2) td.classList.add('mk-b');
          if (c === m.rg.c1) td.classList.add('mk-l'); if (c === m.rg.c2) td.classList.add('mk-r');
        });
      }
    }

    placeHandle() {
      if (!this.fillH) return;
      const td = this.tds[E.addr(this.sel.c2, this.sel.r2)];
      if (!td || !this.h.canFill || !this.h.canFill()) { this.fillH.hidden = true; return; }
      this.fillH.hidden = false;
      this.fillH.style.left = (td.offsetLeft + td.offsetWidth - 14) + 'px';
      this.fillH.style.top = (td.offsetTop + td.offsetHeight - 14) + 'px';
    }

    select(a1, a2, quiet) {
      const p = E.parseAddr(a1), q = E.parseAddr(a2 || a1); if (!p || !q) return;
      this.anchor = { r: p.r, c: p.c };
      this.sel = { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
      this.updateSel();
      const td = this.tds[a2 || a1]; if (td && !quiet) this.scrollTo(td);
      if (!quiet && this.h.onSelect) this.h.onSelect(this.selStr());
    }
    selectRange(rg) { this.select(E.addr(rg.c1, rg.r1), E.addr(rg.c2, rg.r2)); }
    scrollTo(td) {
      const w = this.wrap; const t = td.offsetTop, l = td.offsetLeft;
      if (t < w.scrollTop + 44) w.scrollTop = Math.max(0, t - 44);
      else if (t + td.offsetHeight > w.scrollTop + w.clientHeight) w.scrollTop = t + td.offsetHeight - w.clientHeight + 6;
      if (l < w.scrollLeft + 50) w.scrollLeft = Math.max(0, l - 50);
      else if (l + td.offsetWidth > w.scrollLeft + w.clientWidth) w.scrollLeft = l + td.offsetWidth - w.clientWidth + 6;
    }
    move(dr, dc, extend) {
      const sh = this.sheet; const f = this.sel.r2 === this.anchor.r && this.sel.c2 === this.anchor.c ? { r: this.sel.r1, c: this.sel.c1 } : { r: this.sel.r2, c: this.sel.c2 };
      const base = extend ? (this.focus || { r: this.sel.r2, c: this.sel.c2 }) : { r: this.anchor.r, c: this.anchor.c };
      const nr = Math.min(sh.rows, Math.max(1, base.r + dr)), nc = Math.min(sh.cols, Math.max(1, base.c + dc));
      if (extend) { this.focus = { r: nr, c: nc }; this.select(E.addr(this.anchor.c, this.anchor.r), E.addr(nc, nr)); }
      else { this.focus = null; this.select(E.addr(nc, nr)); }
      void f;
    }

    /* ---------- events ---------- */
    cellOf(e) { const td = e.target.closest && e.target.closest('td[data-a]'); return td ? td.dataset.a : null; }
    onMouseDown(e) { if (this.h.keepFocus && this.h.keepFocus() && e.target.closest('td,th')) e.preventDefault(); }
    onClick(e) {
      if (this.dragged) { this.dragged = false; return; }
      const a = this.cellOf(e);
      if (a) { if (!(this.h.tap && this.h.tap(a))) this.select(a); return; }
      const ch = e.target.closest('th.ch'), rh = e.target.closest('th.rh'), corner = e.target.closest('th.corner');
      const sh = this.sheet; const used = sh.usedRange();
      const lastR = Math.max(used.r2, 2), lastC = Math.max(used.c2, 1);
      if (ch) { const c = +ch.dataset.c; this.select(E.addr(c, 1), E.addr(c, lastR)); }
      else if (rh) { const r = +rh.dataset.r; this.select(E.addr(1, r), E.addr(lastC, r)); }
      else if (corner) this.select('A1', E.addr(lastC, lastR));
    }
    onPointerDown(e) {
      if (e.target.id === 'fillH') {
        this.fillDrag = { start: { ...this.sel }, target: null, x: e.clientX, y: e.clientY };
        try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* synthetic or already released */ }
        e.preventDefault(); this.autoScroll(); return;
      }
      if (e.pointerType !== 'mouse') return;
      const a = this.cellOf(e); if (!a) return;
      this.mouseA = a; this.dragging = true; this.dragged = false;
    }
    onPointerMove(e) {
      if (this.fillDrag) { this.fillDrag.x = e.clientX; this.fillDrag.y = e.clientY; this.fillTick(); return; }
      if (!this.dragging) return;
      const a = this.cellOf(e); if (!a || a === this.mouseA && !this.dragged) return;
      this.dragged = true; this.select(this.mouseA, a, true);
    }
    onPointerUp(e) {
      if (this.fillDrag) {
        const fd = this.fillDrag; this.fillDrag = null;
        this.wrap.querySelectorAll('.fprev').forEach((t) => t.classList.remove('fprev'));
        if (fd.target && this.h.onFill) this.h.onFill(fd.start, E.parseAddr(fd.target));
        return;
      }
      if (this.dragging) { this.dragging = false; if (this.dragged && this.h.onDragEnd) this.h.onDragEnd(this.selStr()); }
    }
    /** cell under the finger (clamped into the grid area) becomes the fill target */
    fillTick() {
      const fd = this.fillDrag; if (!fd) return; const r = this.wrap.getBoundingClientRect();
      const x = Math.min(Math.max(fd.x, r.left + 54), r.right - 20), y = Math.min(Math.max(fd.y, r.top + 38), r.bottom - 22); // stay off the scrollbars
      const td = (document.elementsFromPoint(x, y).find((el) => el.matches && el.matches('td[data-a]')));
      if (td) { fd.target = td.dataset.a; this.previewFill(); }
    }
    /** while dragging the fill handle near an edge of the grid, scroll it so far-away rows can be reached */
    autoScroll() {
      const tick = () => {
        const fd = this.fillDrag; if (!fd) return; const r = this.wrap.getBoundingClientRect(); const edge = 56; let dx = 0, dy = 0;
        if (fd.y > r.bottom - edge) dy = Math.min(12, (fd.y - (r.bottom - edge)) / 5 + 3); else if (fd.y < r.top + 34 + edge) dy = -Math.min(12, (r.top + 34 + edge - fd.y) / 5 + 3);
        if (fd.x > r.right - edge) dx = Math.min(12, (fd.x - (r.right - edge)) / 5 + 3); else if (fd.x < r.left + 46 + edge) dx = -Math.min(12, (r.left + 46 + edge - fd.x) / 5 + 3);
        if (dx || dy) { this.wrap.scrollTop += dy; this.wrap.scrollLeft += dx; this.fillTick(); }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    previewFill() {
      const fd = this.fillDrag; const t = E.parseAddr(fd.target); const s = fd.start;
      this.wrap.querySelectorAll('.fprev').forEach((x) => x.classList.remove('fprev'));
      const vertical = Math.abs(t.r - s.r2) >= Math.abs(t.c - s.c2);
      const rg = vertical ? { r1: s.r2 + 1, r2: Math.max(t.r, s.r2), c1: s.c1, c2: s.c2 } : { r1: s.r1, r2: s.r2, c1: s.c2 + 1, c2: Math.max(t.c, s.c2) };
      E.eachCell(rg, (a) => { if (this.tds[a]) this.tds[a].classList.add('fprev'); });
    }
  }

  root.GridView = GridView;
  root.GridUtil = { esc, MARKS };
})(window);
