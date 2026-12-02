const assert = require('assert');
const E = require('../js/engine.js');

let n = 0;
function eq(sheet, a, want, label) {
  const v = sheet.value(a);
  const ok = E.sameValue(v, want);
  n++;
  if (!ok) { console.error('FAIL', label || a, 'got', JSON.stringify(v), 'want', JSON.stringify(want)); process.exitCode = 1; }
}
function mk(cells) { const s = new E.Sheet({ rows: 30, cols: 10 }); for (const [a, v] of Object.entries(cells)) { const r = s.setInput(a, String(v)); assert(r.ok, a + ' ' + r.error); } return s; }

const s = mk({
  A1: 'کت', A2: 'شلوار', A3: 'کت', A4: 'پیراهن',
  B1: 100, B2: 50, B3: 250, B4: 20,
  C1: '=B1*2', C2: '=SUM(B1:B4)', C3: '=AVERAGE(B1:B4)', C4: '=MAX(B1:B4)-MIN(B1:B4)',
  D1: '=IF(B1>=100,"گران","ارزان")', D2: '=SUMIF(A1:A4,"کت",B1:B4)', D3: '=COUNTIF(B1:B4,">40")', D4: '=ROUND(10/3,2)',
  E1: '=VLOOKUP("شلوار",A1:B4,2,FALSE)', E2: '=A1&"-"&B1', E3: '=XLOOKUP("پیراهن",A1:A4,B1:B4)', E4: '=INDEX(B1:B4,MATCH("شلوار",A1:A4,0))',
  F1: '=SUMIFS(B1:B4,A1:A4,"کت",B1:B4,">100")', F2: '=COUNTIFS(A1:A4,"کت",B1:B4,">100")', F3: '=1/0', F4: '=IFERROR(1/0,"خطا")',
  G1: '=10%*B1', G2: '=-B1^2', G3: '=TEXT(1234567,"#,##0")', G4: '=ROUNDUP(2.1,0)',
  H1: '=SUM(C1:C2)*(1+10%)', H2: '=2+3*4', H3: '=(2+3)*4', H4: '=B1>B2',
});
eq(s, 'C1', 200); eq(s, 'C2', 420); eq(s, 'C3', 105); eq(s, 'C4', 230);
eq(s, 'D1', 'گران'); eq(s, 'D2', 350); eq(s, 'D3', 3); eq(s, 'D4', 3.33);
eq(s, 'E1', 50); eq(s, 'E2', 'کت-100'); eq(s, 'E3', 20); eq(s, 'E4', 50);
eq(s, 'F1', 250); eq(s, 'F2', 1); assert(E.isErr(s.value('F3'))); eq(s, 'F4', 'خطا');
eq(s, 'G1', 10); eq(s, 'G2', 10000); eq(s, 'G3', '1,234,567'); eq(s, 'G4', 3);
eq(s, 'H1', 682); eq(s, 'H2', 14); eq(s, 'H3', 20); eq(s, 'H4', true);

// forgiving input
const t = mk({ A1: '۱۲۰۰۰', A2: '="ي"', B1: '=A1×2', B2: '=SUM(A1،A1)' });
eq(t, 'A1', 12000); eq(t, 'B1', 24000); eq(t, 'B2', 24000);
assert.strictEqual(t.setInput('C1', '=SUM(A1').ok, false);
assert.strictEqual(t.setInput('C1', '=SUM(A1))').ok, false);
assert.strictEqual(t.setInput('C1', '=سلام').ok, false);
assert.strictEqual(t.setInput('C1', '=A1 A2').ok, false);
assert.strictEqual(t.setInput('C2', '10%').ok, true); eq(t, 'C2', 0.1);
assert.strictEqual(t.style('C2').fmt, 'pct');

// shift formulas
assert.strictEqual(E.shiftFormula('=B2*C2', 1, 0), '=B3*C3');
assert.strictEqual(E.shiftFormula('=B2*$F$1', 3, 0), '=B5*$F$1');
assert.strictEqual(E.shiftFormula('=SUM(B2:B5)+"A1"', 0, 1), '=SUM(C2:C5)+"A1"');
assert.strictEqual(E.shiftFormula('=$B2+B$2', 1, 1), '=$B3+C$2');

// circular
const c = mk({ A1: '=B1', B1: '=A1' }); assert(E.isErr(c.value('A1')));

// sort keeps row formulas
const so = mk({ A1: 'x', A2: 'b', A3: 'a', B2: 3, B3: 1, C2: '=B2*2', C3: '=B3*2' });
so.sortRows('B', 2, 3, 'asc'); eq(so, 'A2', 'a'); eq(so, 'C2', 2); eq(so, 'C3', 6);

// pct format / number format
assert.strictEqual(E.formatNumber(0.125, 'pct'), '12.5%');
assert.strictEqual(E.formatNumber(1234567, 'sep'), '1,234,567');
assert.strictEqual(E.formatNumber(0.1 + 0.2, undefined), '0.3');

// cond format
const cf = mk({ A1: 5, A2: 50 }); cf.cf.push({ range: 'A1:A2', op: 'gt', val: 10, bg: '#f00' });
assert.strictEqual(cf.condStyle('A1'), null); assert.strictEqual(cf.condStyle('A2').bg, '#f00');

console.log('engine tests passed:', n, 'value checks');
