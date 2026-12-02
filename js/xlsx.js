/* Minimal .xlsx writer (no libraries): zip "store" + SpreadsheetML. Formulas are kept live. */
(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;

  const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const enc = (s) => new TextEncoder().encode(s);
  const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function zip(files) {
    const parts = []; const central = []; let offset = 0;
    const u16 = (n) => new Uint8Array([n & 255, (n >> 8) & 255]);
    const u32 = (n) => new Uint8Array([n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255]);
    const cat = (...a) => { const len = a.reduce((s, x) => s + x.length, 0); const o = new Uint8Array(len); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
    for (const f of files) {
      const name = enc(f.name), data = typeof f.data === 'string' ? enc(f.data) : f.data; const crc = crc32(data);
      const local = cat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), name, data);
      central.push(cat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name));
      parts.push(local); offset += local.length;
    }
    const cd = cat(...central);
    const end = cat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cd.length), u32(offset), u16(0));
    return cat(...parts, cd, end);
  }

  const NUMFMT = { sep: 3, pct: 10, dec2: 2, int: 1, toman: 164 };

  function build(sheet) {
    // collect unique styles
    const xfs = [{}]; const xfKey = new Map([['{}', 0]]);
    const fonts = ['<font><sz val="11"/><name val="Calibri"/></font>', '<font><b/><sz val="11"/><name val="Calibri"/></font>'];
    const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    const fillIdx = new Map();
    const styleId = (st) => {
      const keyObj = { b: st.b ? 1 : 0, bg: st.bg || '', fmt: st.fmt || '', bd: st.bd ? 1 : 0, al: st.al || '' };
      const key = JSON.stringify(keyObj); if (xfKey.has(key)) return xfKey.get(key);
      xfs.push(keyObj); xfKey.set(key, xfs.length - 1); return xfs.length - 1;
    };
    const used = sheet.usedRange();
    let rowsXml = '';
    for (let r = 1; r <= used.r2; r++) {
      let cx = '';
      for (let c = 1; c <= used.c2; c++) {
        const a = E.addr(c, r); const cell = sheet.cells[a]; if (!cell) continue;
        const sid = styleId(cell.s || {}); const s = sid ? ' s="' + sid + '"' : '';
        const raw = cell.raw; const v = sheet.value(a);
        if (raw === undefined || raw === '') { if (sid) cx += '<c r="' + a + '"' + s + '/>'; continue; }
        if (typeof raw === 'string' && raw[0] === '=') {
          const f = xmlEsc(raw.slice(1).replace(/;/g, ','));
          if (E.isErr(v)) cx += '<c r="' + a + '"' + s + ' t="e"><f>' + f + '</f><v>' + xmlEsc(v.err) + '</v></c>';
          else if (typeof v === 'number') cx += '<c r="' + a + '"' + s + '><f>' + f + '</f><v>' + v + '</v></c>';
          else if (typeof v === 'boolean') cx += '<c r="' + a + '"' + s + ' t="b"><f>' + f + '</f><v>' + (v ? 1 : 0) + '</v></c>';
          else cx += '<c r="' + a + '"' + s + ' t="str"><f>' + f + '</f><v>' + xmlEsc(v === null ? '' : v) + '</v></c>';
        } else if (typeof raw === 'number') cx += '<c r="' + a + '"' + s + '><v>' + raw + '</v></c>';
        else if (typeof raw === 'boolean') cx += '<c r="' + a + '"' + s + ' t="b"><v>' + (raw ? 1 : 0) + '</v></c>';
        else cx += '<c r="' + a + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(raw) + '</t></is></c>';
      }
      if (cx) rowsXml += '<row r="' + r + '">' + cx + '</row>';
    }
    let cols = '';
    for (let c = 1; c <= Math.max(used.c2, 1); c++) { const w = sheet.colW[E.numToCol(c)] || 96; cols += '<col min="' + c + '" max="' + c + '" width="' + Math.round(w / 7) + '" customWidth="1"/>'; }
    const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><cols>' + cols + '</cols><sheetData>' + rowsXml + '</sheetData></worksheet>';

    const xfXml = xfs.map((x) => {
      if (!x.b && !x.bg && !x.fmt && !x.bd && !x.al) return '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>';
      let fid = 0; if (x.bg) { if (!fillIdx.has(x.bg)) { fills.push('<fill><patternFill patternType="solid"><fgColor rgb="FF' + x.bg.replace('#', '').toUpperCase() + '"/><bgColor indexed="64"/></patternFill></fill>'); fillIdx.set(x.bg, fills.length - 1); } fid = fillIdx.get(x.bg); }
      const nf = x.fmt ? NUMFMT[x.fmt] || 0 : 0;
      const al = x.al ? '<alignment horizontal="' + (x.al === 'c' ? 'center' : x.al === 'r' ? 'right' : 'left') + '"/>' : '';
      return '<xf numFmtId="' + nf + '" fontId="' + (x.b ? 1 : 0) + '" fillId="' + fid + '" borderId="' + (x.bd ? 1 : 0) + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"' + (al ? ' applyAlignment="1">' + al + '</xf>' : '/>');
    }).join('');
    const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0&quot; ت&quot;"/></numFmts><fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts><fills count="' + fills.length + '">' + fills.join('') + '</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF999999"/></left><right style="thin"><color rgb="FF999999"/></right><top style="thin"><color rgb="FF999999"/></top><bottom style="thin"><color rgb="FF999999"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + xfs.length + '">' + xfXml + '</cellXfs></styleSheet>';

    return zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', data: sheetXml },
    ]);
  }

  function download(sheet, filename) {
    const bytes = build(sheet);
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename || 'excel-fashion.xlsx';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  const api = { build, download };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Xlsx = api;
})(typeof window !== 'undefined' ? window : globalThis);
