/* Level 5 — متن و جستجو */
(function () {
  'use strict';
  const { table, data, level } = (typeof LX !== 'undefined' ? LX : require('./lessons-util.js'));

  const priceList = (at) => table([['کد', 'قیمت متری'], ['P1', 180000], ['P2', 650000], ['P3', 220000], ['P4', 410000], ['P5', 300000]], { at: at || 'F1', fmt: { G: 'sep' } });
  const orderRows = (lastHdr) => [['کد پارچه', 'متراژ', 'قیمت متری', 'هزینه'], ['P3', 2, '', ''], ['P1', 3, '', ''], ['P5', 1.5, '', ''], ['P2', 2, '', '']];
  const orderData = () => data({ rows: 10, cols: 8, colW: { A: 100, B: 80, C: 110, D: 120, E: 30, F: 80, G: 120 } }, table(orderRows(), { fmt: { C: 'sep', D: 'sep' } }), priceList());

  level({
    id: 5, title: 'متن و جستجو', emoji: '🔎', color: '#3b82f6',
    desc: 'چسباندن و بریدن متن، قالب عدد، VLOOKUP، XLOOKUP، INDEX و MATCH',
    lessons: [
      /* ---------- 5-1 ---------- */
      {
        id: '5-1', title: 'چسباندن متن با &', emoji: '🧷', minutes: 9, tools: ['fill'],
        data: data({ rows: 10, cols: 5, colW: { A: 100, B: 100, C: 80, D: 220 } }, table([['دسته', 'رنگ', 'سایز', 'عنوان کالا'], ['کت', 'مشکی', 'M', ''], ['مانتو', 'کرم', 'L', ''], ['شلوار', 'آبی', 'S', '']])),
        steps: [
          { k: 'read', title: 'متن‌ها رو بچسبون', say: '<p>علامت <code>&amp;</code> چند تا متن یا سلول رو <b>بهم می‌چسبونه</b>:</p><span class="ex">=A2&amp;" "&amp;B2</span><p>متن ثابت (مثل فاصله) بین گیومه می‌ره: <code>" "</code>. این برای ساختن عنوان کالا و کد محصول عالیه.</p>' },
          { k: 'do', task: 'توی <code>D2</code> عنوان کالا رو بساز: <code>=A2&amp;" "&amp;B2&amp;" سایز "&amp;C2</code>', hint: 'سلول، گیومه‌ی فاصله، سلول، گیومه‌ی « سایز »، سلول. علامت & توی ردیف کلیدها هست.', checks: [{ cell: 'D2', v: 'کت مشکی سایز M', f: 1 }], solution: { cells: { D2: '=A2&" "&B2&" سایز "&C2' } } },
          { k: 'do', task: 'تا <code>D4</code> پایین بیارش.', hint: 'D2:D4 ← ⤓.', checks: [{ cell: 'D3', v: 'مانتو کرم سایز L' }, { cell: 'D4', v: 'شلوار آبی سایز S' }], solution: { fill: [{ from: 'D2', to: 'D4' }] } },
          { k: 'quiz', q: 'علامت چسباندن متن‌ها توی اکسل کدومه؟', opts: ['+', '&', '#', '@'], a: 1, why: '& (اَند) متن‌ها رو بهم می‌چسبونه. + فقط برای عددهاست.' },
        ],
      },
      /* ---------- 5-2 ---------- */
      {
        id: '5-2', title: 'بریدن متن: LEFT، RIGHT، MID', emoji: '✂️', minutes: 11, tools: ['fill'],
        data: data({ rows: 10, cols: 6, colW: { A: 120, B: 80, C: 80, D: 100 } }, table([['کد کالا', 'نوع', 'سایز', 'شماره'], ['JK-M-001', '', '', ''], ['SH-L-017', '', '', ''], ['DR-S-203', '', '', ''], ['CT-M-055', '', '', '']])),
        steps: [
          { k: 'read', title: 'کد کالا اطلاعات داره', say: '<p>کد <code>JK-M-001</code> یعنی: <b>JK</b> = ژاکت، <b>M</b> = سایز، <b>001</b> = شماره.</p><ul><li><code>LEFT(متن, چند حرف)</code> از اول</li><li><code>RIGHT(متن, چند حرف)</code> از آخر</li><li><code>MID(متن, از حرف چندم, چند حرف)</code> از وسط</li></ul>' },
          { k: 'do', task: 'توی <code>B2</code> دو حرف اول کد رو بگیر: <code>=LEFT(A2,2)</code>', hint: 'LEFT( ، A2 ، 2 )', fns: ['LEFT', 'RIGHT', 'MID'], checks: [{ cell: 'B2', v: 'JK', fn: 'LEFT' }], solution: { cells: { B2: '=LEFT(A2,2)' } } },
          { k: 'do', task: 'توی <code>C2</code> سایز رو بیرون بکش (حرف چهارم): <code>=MID(A2,4,1)</code>', hint: 'MID(A2, 4, 1): از حرف چهارم، یه حرف.', fns: ['LEFT', 'RIGHT', 'MID'], checks: [{ cell: 'C2', v: 'M', fn: 'MID' }], solution: { cells: { C2: '=MID(A2,4,1)' } } },
          { k: 'do', task: 'توی <code>D2</code> شماره (سه حرف آخر) رو بگیر: <code>=RIGHT(A2,3)</code>', hint: 'RIGHT(A2,3).', fns: ['LEFT', 'RIGHT', 'MID'], checks: [{ cell: 'D2', v: '001', fn: 'RIGHT' }], solution: { cells: { D2: '=RIGHT(A2,3)' } } },
          { k: 'do', task: 'سه فرمول <code>B2:D2</code> رو تا ردیف ۵ پایین بیار.', hint: 'B2:D5 رو انتخاب کن و ⤓ بزن.', checks: [{ cell: 'B3', v: 'SH' }, { cell: 'C3', v: 'L' }, { cell: 'D4', v: '203' }, { cell: 'C5', v: 'M' }], solution: { fill: [{ from: 'B2', to: 'D5' }] } },
          { k: 'quiz', q: '<code>=LEFT("SH-L-017",2)</code> چی می‌ده؟', opts: ['SH', 'L', '017', 'SH-'], a: 0, why: '۲ حرف اول متن: SH.' },
        ],
      },
      /* ---------- 5-3 ---------- */
      {
        id: '5-3', title: 'TEXT: قیمت قشنگ توی جمله', emoji: '🏷️', minutes: 9, tools: ['fill'],
        data: data({ rows: 10, cols: 6, colW: { A: 110, B: 120, C: 260 } }, table([['مدل', 'قیمت', 'برچسب'], ['کت', 2450000, ''], ['مانتو', 1280000, ''], ['شلوار', 890000, '']], { fmt: { B: 'sep' } })),
        steps: [
          { k: 'read', title: 'عدد توی متن', say: '<p>وقتی عدد رو به متن می‌چسبونی، قالب هزارگان از بین می‌ره: <code>"قیمت: "&amp;2450000</code> می‌شه «قیمت: 2450000».</p><p><code>TEXT(عدد, "قالب")</code> قالب رو نگه می‌داره:</p><span class="ex">=TEXT(B2,"#,##0")</span><p>قالب <code>"#,##0"</code> یعنی هزارگان. قالب <code>"0%"</code> یعنی درصد.</p>' },
          { k: 'do', task: 'توی <code>C2</code> بنویس: <code>="قیمت: "&amp;TEXT(B2,"#,##0")&amp;" تومان"</code>', hint: 'متن، &، TEXT(B2,"#,##0")، &، متن. # و , توی کیبورد نرم‌افزار نیست؛ از کیبورد خودت بزن.', fns: ['TEXT'], checks: [{ cell: 'C2', v: 'قیمت: 2,450,000 تومان', fn: 'TEXT' }], solution: { cells: { C2: '="قیمت: "&TEXT(B2,"#,##0")&" تومان"' } } },
          { k: 'do', task: 'تا <code>C4</code> پایین بیارش.', hint: 'C2:C4 ← ⤓.', checks: [{ cell: 'C3', v: 'قیمت: 1,280,000 تومان' }, { cell: 'C4', v: 'قیمت: 890,000 تومان' }], solution: { fill: [{ from: 'C2', to: 'C4' }] } },
          { k: 'do', task: 'توی <code>E2</code> بنویس <code>0.15</code> و توی <code>F2</code> بنویس: <code>="تخفیف "&amp;TEXT(E2,"0%")</code>', hint: 'اول E2 رو بنویس، بعد فرمول F2.', checks: [{ cell: 'E2', v: 0.15 }, { cell: 'F2', v: 'تخفیف 15%', fn: 'TEXT' }], solution: { cells: { E2: 0.15, F2: '="تخفیف "&TEXT(E2,"0%")' } } },
          { k: 'quiz', q: 'چرا از TEXT استفاده می‌کنیم؟', opts: ['که عدد توی جمله قالبش رو نگه داره', 'که عدد بزرگ‌تر بشه', 'که عدد پاک بشه'], a: 0, why: 'بدون TEXT عدد خام و بدون ویرگول چسبیده می‌شه.' },
        ],
      },
      /* ---------- 5-4 ---------- */
      {
        id: '5-4', title: 'VLOOKUP: جستجو توی لیست قیمت', emoji: '🔍', minutes: 13, tools: ['fill'],
        data: orderData(),
        steps: [
          { k: 'read', title: 'لیست قیمت جدا', say: '<p>سمت راست یه <b>لیست قیمت</b> داریم (ستون‌های F و G). سمت چپ سفارش‌ها فقط <b>کد</b> دارن. می‌خوایم اکسل قیمت هر کد رو خودش پیدا کنه!</p><p><code>VLOOKUP</code> مثل پیدا کردن اسم توی دفترچه‌ی تلفنه:</p><span class="ex">=VLOOKUP( چی رو دنبالش می‌گردی , کجا , جواب از ستون چندم , FALSE )</span><ul><li>«چی» = کد توی A2</li><li>«کجا» = جدول F2:G6</li><li>«ستون چندم» = ۲ (چون قیمت ستون دوم جدوله)</li><li>آخرش همیشه <code>FALSE</code> (یعنی دقیقاً همین کد)</li></ul>' },
          { k: 'do', task: 'توی <code>C2</code> بنویس: <code>=VLOOKUP(A2,$F$2:$G$6,2,FALSE)</code>', hint: 'جدول رو با $ قفل کن ($F$2:$G$6) که موقع کپی جابه‌جا نشه.', fns: ['VLOOKUP'], checks: [{ cell: 'C2', v: 220000, fn: 'VLOOKUP', abs: 1 }], solution: { cells: { C2: '=VLOOKUP(A2,$F$2:$G$6,2,FALSE)' } }, after: 'کد P3 توی لیست پیدا شد: 220,000.' },
          { k: 'do', task: 'تا <code>C5</code> پایین بیارش.', hint: 'C2:C5 ← ⤓.', checks: [{ cell: 'C3', v: 180000 }, { cell: 'C4', v: 300000 }, { cell: 'C5', v: 650000 }], solution: { fill: [{ from: 'C2', to: 'C5' }] } },
          { k: 'do', task: 'توی <code>D2</code> هزینه = متراژ × قیمت و تا <code>D5</code> پایین بیارش.', hint: '=B2*C2 بعد D2:D5 ← ⤓.', checks: [{ cell: 'D2', v: 440000, f: 1 }, { cell: 'D3', v: 540000 }, { cell: 'D4', v: 450000 }, { cell: 'D5', v: 1300000 }], solution: { cells: { D2: '=B2*C2' }, fill: [{ from: 'D2', to: 'D5' }] } },
          { k: 'do', say: '<p>اگه قیمت P3 تغییر کنه چی؟ همه‌چی خودکار عوض می‌شه!</p>', task: 'قیمت <code>P3</code> (سلول <code>G4</code>) رو بکن <code>250000</code> و ببین <code>D2</code> چی می‌شه.', hint: 'G4 رو عوض کن.', checks: [{ cell: 'G4', v: 250000 }, { cell: 'D2', v: 500000 }], solution: { cells: { G4: 250000 } } },
          { k: 'quiz', q: 'آخرین قسمت VLOOKUP که <code>FALSE</code> می‌نویسیم یعنی چی؟', opts: ['دقیقاً همین کد رو پیدا کن', 'تقریبی پیدا کن', 'جواب رو پاک کن'], a: 0, why: 'FALSE = تطابق دقیق. اگه ننویسی ممکنه جواب غلط بگیری!' },
        ],
      },
      /* ---------- 5-5 ---------- */
      {
        id: '5-5', title: 'XLOOKUP: جستجوی جدیدتر', emoji: '🆕', minutes: 10, tools: ['fill'],
        data: data({ rows: 10, cols: 8, colW: { A: 100, B: 80, C: 120, D: 120, E: 30, F: 80, G: 120 } }, table([['کد پارچه', 'متراژ', 'قیمت متری'], ['P3', 2, ''], ['P1', 3, ''], ['P9', 1.5, ''], ['P2', 2, '']], { fmt: { C: 'sep' } }), priceList()),
        steps: [
          { k: 'read', title: 'ساده‌تر از VLOOKUP', say: '<p><code>XLOOKUP</code> نسخه‌ی جدیده؛ نیازی به شماره‌ی ستون نیست:</p><span class="ex">=XLOOKUP( چی , کجا بگردم , جواب از کجا بیاد , اگه پیدا نشد )</span><p>قسمت آخر اختیاریه ولی خیلی به درد می‌خوره!</p><span class="tip">⚠️ XLOOKUP توی اکسل ۲۰۲۱ و ۳۶۵ هست. اگه اکسل خیلی قدیمی داری، از VLOOKUP استفاده کن.</span>' },
          { k: 'do', task: 'توی <code>C2</code> بنویس: <code>=XLOOKUP(A2,$F$2:$F$6,$G$2:$G$6,"ندارد")</code>', hint: 'کد، ستون کدها (قفل)، ستون قیمت‌ها (قفل)، متن «ندارد».', fns: ['XLOOKUP'], checks: [{ cell: 'C2', v: 220000, fn: 'XLOOKUP' }], solution: { cells: { C2: '=XLOOKUP(A2,$F$2:$F$6,$G$2:$G$6,"ندارد")' } } },
          { k: 'do', task: 'تا <code>C5</code> پایین بیارش. ببین با کد ناشناس <code>P9</code> چی می‌شه.', hint: 'C2:C5 ← ⤓.', checks: [{ cell: 'C3', v: 180000 }, { cell: 'C4', v: 'ندارد' }, { cell: 'C5', v: 650000 }], solution: { fill: [{ from: 'C2', to: 'C5' }] }, after: 'P9 توی لیست نیست؛ به‌جای خطا نوشت «ندارد».' },
          { k: 'quiz', q: 'قسمت چهارم XLOOKUP برای چیه؟', opts: ['اگه چیزی پیدا نشد چی نشون بده', 'شماره‌ی ستون', 'جمع کردن'], a: 0, why: 'اگه پیدا نشد، به‌جای #N/A همون متن رو می‌نویسه.' },
        ],
      },
      /* ---------- 5-6 ---------- */
      {
        id: '5-6', title: 'INDEX و MATCH: تیم رؤیایی', emoji: '🎯', minutes: 12, tools: ['fill'],
        data: data({ rows: 10, cols: 8, colW: { A: 100, B: 90, C: 120, D: 100, E: 30, F: 80, G: 120 } }, table([['کد پارچه', 'ردیف', 'قیمت متری'], ['P3', '', ''], ['P1', '', ''], ['P5', '', ''], ['P2', '', '']], { fmt: { C: 'sep' } }), priceList()),
        steps: [
          { k: 'read', title: 'دو تابع مکمل', say: '<p>این دو تابع با هم کار می‌کنن:</p><ul><li><code>MATCH(چی, کجا, 0)</code> می‌گه «این چیز <b>ردیف چندم</b> لیسته».</li><li><code>INDEX(ستون, ردیف)</code> می‌گه «این ردیف توی اون ستون <b>چی نوشته</b>».</li></ul><p>ترکیبشون همون کاری رو می‌کنه که VLOOKUP می‌کرد، ولی انعطاف بیشتری داره (مثلاً می‌تونه سمت چپ رو هم بخونه).</p>' },
          { k: 'do', task: 'توی <code>B2</code> ردیف کد P3 رو پیدا کن: <code>=MATCH(A2,$F$2:$F$6,0)</code>', hint: 'MATCH(A2, $F$2:$F$6, 0). آخرش 0 یعنی «دقیق».', fns: ['MATCH', 'INDEX'], checks: [{ cell: 'B2', v: 3, fn: 'MATCH' }], solution: { cells: { B2: '=MATCH(A2,$F$2:$F$6,0)' } }, after: 'P3 سومین کد توی لیسته.' },
          { k: 'do', task: 'توی <code>C2</code> با INDEX قیمت اون ردیف رو بیار: <code>=INDEX($G$2:$G$6,B2)</code>', hint: 'INDEX(ستون قیمت‌ها, ردیف).', fns: ['MATCH', 'INDEX'], checks: [{ cell: 'C2', v: 220000, fn: 'INDEX' }], solution: { cells: { C2: '=INDEX($G$2:$G$6,B2)' } } },
          { k: 'do', say: '<p>حالا هر دو رو تو یه فرمول بذار تا ستون کمکی لازم نباشه.</p>', task: 'توی <code>C3</code> بنویس: <code>=INDEX($G$2:$G$6,MATCH(A3,$F$2:$F$6,0))</code>', hint: 'MATCH رو جای «ردیف» توی INDEX بذار.', fns: ['MATCH', 'INDEX'], checks: [{ cell: 'C3', v: 180000, fn: 'INDEX', has: 'MATCH' }], solution: { cells: { C3: '=INDEX($G$2:$G$6,MATCH(A3,$F$2:$F$6,0))' } } },
          { k: 'do', task: 'همین فرمول رو برای <code>C4</code> و <code>C5</code> پایین بیار (C3:C5 ← ⤓).', hint: 'C3 ← ⛓ ← C5 ← ⤓.', checks: [{ cell: 'C4', v: 300000 }, { cell: 'C5', v: 650000 }], solution: { fill: [{ from: 'C3', to: 'C5' }] } },
          { k: 'quiz', q: '<code>MATCH</code> چی برمی‌گردونه؟', opts: ['خود قیمت', 'شماره‌ی ردیف توی لیست', 'کد'], a: 1, why: 'MATCH فقط می‌گه کجاست (شماره). INDEX می‌ره اونجا رو می‌خونه.' },
        ],
      },
      /* ---------- 5-7 exam ---------- */
      {
        id: '5-7', title: 'آزمون مرحله ۵', emoji: '🏁', minutes: 10, tools: ['fill'],
        data: data({ rows: 10, cols: 8, colW: { A: 100, B: 100, C: 120, D: 160, E: 30, F: 80, G: 120 } }, table([['کد پارچه', 'رنگ', 'قیمت متری', 'برچسب'], ['P2', 'کرم', '', ''], ['P4', 'طوسی', '', ''], ['P1', 'سفید', '', '']], { fmt: { C: 'sep' } }), priceList()),
        steps: [
          { k: 'read', title: 'آزمون مرحله ۵', say: '<p>جستجو و متن؛ دو مهارت اصلی کار با لیست‌های بزرگ.</p>' },
          { k: 'do', task: 'قیمت متری هر کد رو با <code>VLOOKUP</code> توی <code>C2</code> بگیر و تا <code>C4</code> پایین بیار.', hint: '=VLOOKUP(A2,$F$2:$G$6,2,FALSE) بعد C2:C4 ← ⤓', fns: ['VLOOKUP', 'XLOOKUP', 'TEXT'], checks: [{ cell: 'C2', v: 650000, fn: 'VLOOKUP' }, { cell: 'C3', v: 410000 }, { cell: 'C4', v: 180000 }], solution: { cells: { C2: '=VLOOKUP(A2,$F$2:$G$6,2,FALSE)' }, fill: [{ from: 'C2', to: 'C4' }] } },
          { k: 'do', task: 'توی <code>D2</code> برچسب بساز: <code>=A2&amp;" - "&amp;B2</code> و تا <code>D4</code> پایین بیار.', hint: 'کد، " - "، رنگ.', checks: [{ cell: 'D2', v: 'P2 - کرم' }, { cell: 'D3', v: 'P4 - طوسی' }, { cell: 'D4', v: 'P1 - سفید' }], solution: { cells: { D2: '=A2&" - "&B2' }, fill: [{ from: 'D2', to: 'D4' }] } },
          { k: 'do', task: 'توی <code>B6</code> با <code>XLOOKUP</code> قیمت کد <code>P5</code> رو پیدا کن: <code>=XLOOKUP("P5",F2:F6,G2:G6)</code>', hint: 'کد رو بین گیومه بنویس.', fns: ['VLOOKUP', 'XLOOKUP', 'TEXT'], checks: [{ cell: 'B6', v: 300000, fn: 'XLOOKUP' }], solution: { cells: { B6: '=XLOOKUP("P5",F2:F6,G2:G6)' } } },
          { k: 'quiz', q: 'VLOOKUP همیشه کجا رو برای پیدا کردن می‌گرده؟', opts: ['ستون اول جدول', 'ستون آخر جدول', 'هر ستونی'], a: 0, why: 'VLOOKUP توی ستون اول جدول دنبال کد می‌گرده و از ستون‌های بعدی جواب می‌یاره.' },
        ],
      },
    ],
  });
})();
