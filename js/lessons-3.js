/* Level 3 — توابع: جمع و آمار */
(function () {
  'use strict';
  const { table, data, level } = (typeof LX !== 'undefined' ? LX : require('./lessons-util.js'));

  const costRows = [['قلم هزینه', 'کت', 'شلوار'], ['پارچه', 950000, 600000], ['آستر', 180000, 120000], ['دکمه', 72000, 30000], ['زیپ', 35000, 25000], ['دوخت', 450000, 380000], ['بسته‌بندی', 40000, 40000]];
  const priceRows = [['پارچه', 'قیمت متری'], ['کتان', 180000], ['ابریشم', 650000], ['جین', 220000], ['پشمی', 410000], ['ساتن', 300000], ['مخمل', 520000]];

  level({
    id: 3, title: 'توابع: جمع و آمار', emoji: '⚖️', color: '#1fa89a',
    desc: 'SUM، AVERAGE، MIN، MAX، شمارش و گرد کردن',
    lessons: [
      /* ---------- 3-1 ---------- */
      {
        id: '3-1', title: 'تابع SUM: جمع‌زن حرفه‌ای', emoji: '➕', minutes: 10,
        data: data({ rows: 10, cols: 4, colW: { A: 120, B: 120, C: 120 } }, table(costRows.map((r) => [r[0], r[1]]), { fmt: { B: 'sep' } }), { cells: { A8: 'جمع' }, styles: { A8: { b: 1 }, B8: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'تابع چیه؟', say: '<p><b>تابع</b> یه دستور آماده‌ست که اکسل بلده. اسمش رو می‌نویسی و توی پرانتز می‌گی روی چی کار کنه.</p><p>اولین تابع: <code>SUM</code> یعنی <b>جمع</b>.</p><span class="ex">=SUM(B2:B7)</span><p>یعنی «همه‌ی سلول‌های B2 تا B7 رو جمع کن». دیگه لازم نیست <code>B2+B3+B4+…</code> بنویسی!</p>' },
          { k: 'do', say: '<p>هزینه‌ی تولید یه کت: پارچه، آستر، دکمه و بقیه.</p>', task: 'توی <code>B8</code> جمع هزینه‌ها رو با تابع بنویس: <code>=SUM(B2:B7)</code>', hint: 'توی ردیف کلیدهای رنگی دکمه‌ی SUM( هست. بعد B2، ⛓، B7 رو لمس کن و پرانتز رو ببند.', fns: ['SUM'], checks: [{ cell: 'B8', v: 1727000, fn: 'SUM' }], solution: { cells: { B8: '=SUM(B2:B7)' } }, after: 'هزینه‌ی کل یه کت: 1,727,000 تومان.' },
          { k: 'read', title: 'میانبر Σ', say: '<p>دکمه‌ی <b>Σ جمع خودکار</b> اومد توی نوار ابزار! سلول زیر یه ستون عددی رو انتخاب کن و Σ رو بزن؛ اکسل خودش فرمول <code>SUM</code> رو می‌نویسه.</p>' },
          { k: 'do', add: { cols: 4, cells: { C1: 'شلوار', C2: 600000, C3: 120000, C4: 30000, C5: 25000, C6: 380000, C7: 40000 }, styles: { C1: { b: 1, bg: '#efe3ff' }, C2: { fmt: 'sep' }, C3: { fmt: 'sep' }, C4: { fmt: 'sep' }, C5: { fmt: 'sep' }, C6: { fmt: 'sep' }, C7: { fmt: 'sep' }, C8: { fmt: 'sep' } } }, say: '<p>ستون هزینه‌ی شلوار هم اضافه شد.</p>', task: 'سلول <code>C8</code> رو انتخاب کن و دکمه‌ی <b>Σ</b> رو بزن.', hint: 'C8 رو لمس کن، بعد دکمه‌ی Σ توی نوار ابزار.', checks: [{ cell: 'C8', v: 1195000, fn: 'SUM' }], solution: { cells: { C8: '=SUM(C2:C7)' } } },
          { k: 'quiz', q: '<code>=SUM(B2:B7)</code> دقیقاً چه کاری می‌کنه؟', opts: ['فقط B2 و B7 رو جمع می‌کنه', 'همه‌ی سلول‌های B2 تا B7 رو جمع می‌کنه', 'B2 رو توی B7 ضرب می‌کنه'], a: 1, why: 'دو نقطه یعنی «از … تا …». SUM همه‌ی عددهای اون محدوده رو جمع می‌کنه.' },
        ],
      },
      /* ---------- 3-2 ---------- */
      {
        id: '3-2', title: 'AVERAGE: میانگین قیمت', emoji: '📏', minutes: 8,
        data: data({ rows: 12, cols: 4, colW: { A: 150, B: 130 } }, table(priceRows, { fmt: { B: 'sep' } }), { cells: { A9: 'میانگین' }, styles: { A9: { b: 1 }, B9: { fmt: 'sep' }, B10: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'میانگین یعنی چی؟', say: '<p>میانگین = جمع همه ÷ تعدادشون. اگه ۳ تا پارچه ۱۰۰، ۲۰۰ و ۳۰۰ باشن، میانگینشون ۲۰۰ه.</p><p>اکسل این کار رو با یه تابع انجام می‌ده:</p><span class="ex">=AVERAGE(B2:B7)</span>' },
          { k: 'do', task: 'میانگین قیمت متری همه‌ی پارچه‌ها رو توی <code>B9</code> بنویس: <code>=AVERAGE(B2:B7)</code>', hint: 'دکمه‌ی AVERAGE( رو بزن، بعد محدوده‌ی B2:B7.', fns: ['AVERAGE'], checks: [{ cell: 'B9', v: 380000, fn: 'AVERAGE' }], solution: { cells: { B9: '=AVERAGE(B2:B7)' } }, after: 'میانگین ۳۸۰,۰۰۰ تومان.' },
          { k: 'do', task: 'حالا فقط میانگین <b>سه پارچه‌ی اول</b> (کتان، ابریشم، جین) رو توی <code>B10</code> حساب کن.', hint: 'محدوده‌ش B2:B4 می‌شه.', add: { cells: { A10: 'میانگین ۳ تای اول' }, styles: { A10: { b: 1 } } }, fns: ['AVERAGE'], checks: [{ cell: 'B10', v: 350000, fn: 'AVERAGE' }], solution: { cells: { B10: '=AVERAGE(B2:B4)' } } },
          { k: 'quiz', q: 'اگه توی محدوده یه سلول <b>خالی</b> باشه، AVERAGE چیکار می‌کنه؟', opts: ['اون رو صفر حساب می‌کنه', 'نادیده‌اش می‌گیره', 'خطا می‌ده'], a: 1, why: 'سلول‌های خالی و متن نادیده گرفته می‌شن. ولی اگه صفر تایپ کنی حساب می‌شه!' },
        ],
      },
      /* ---------- 3-3 ---------- */
      {
        id: '3-3', title: 'MIN و MAX: ارزون‌ترین و گران‌ترین', emoji: '🏷️', minutes: 8,
        data: data({ rows: 12, cols: 6, colW: { A: 120, B: 120, C: 20, D: 140, E: 120 } }, table(priceRows, { fmt: { B: 'sep' } }), { cells: { D1: 'گزارش', E1: 'عدد', D2: 'ارزان‌ترین', D3: 'گران‌ترین', D4: 'فاصله' }, styles: { D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' }, E2: { fmt: 'sep' }, E3: { fmt: 'sep' }, E4: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'کمترین و بیشترین', say: '<p>یه فروشگاه پارچه باید بدونه ارزون‌ترین و گران‌ترین جنس چنده. دو تا تابع کمک می‌کنن:</p><ul><li><code>MIN</code> کمترین عدد</li><li><code>MAX</code> بیشترین عدد</li></ul>' },
          { k: 'do', task: 'توی <code>E2</code> ارزون‌ترین قیمت: <code>=MIN(B2:B7)</code>', hint: 'محدوده‌ی قیمت‌ها B2:B7 ـه.', fns: ['MIN', 'MAX'], checks: [{ cell: 'E2', v: 180000, fn: 'MIN' }], solution: { cells: { E2: '=MIN(B2:B7)' } } },
          { k: 'do', task: 'توی <code>E3</code> گران‌ترین قیمت: <code>=MAX(B2:B7)</code>', hint: 'مثل قبلی، فقط MAX.', fns: ['MIN', 'MAX'], checks: [{ cell: 'E3', v: 650000, fn: 'MAX' }], solution: { cells: { E3: '=MAX(B2:B7)' } } },
          { k: 'do', say: '<p>می‌تونی تابع‌ها رو توی فرمول ترکیب کنی!</p>', task: 'توی <code>E4</code> فاصله‌ی قیمت گران‌ترین و ارزون‌ترین رو بنویس: <code>=E3-E2</code>', hint: 'ساده‌ست: E3 منهای E2.', checks: [{ cell: 'E4', v: 470000, f: 1 }], solution: { cells: { E4: '=E3-E2' } } },
          { k: 'quiz', q: 'برای پیدا کردن <b>گران‌ترین</b> پارچه از کدوم تابع استفاده می‌کنی؟', opts: ['MIN', 'MAX', 'SUM', 'AVERAGE'], a: 1, why: 'MAX = بیشترین. MIN = کمترین.' },
        ],
      },
      /* ---------- 3-4 ---------- */
      {
        id: '3-4', title: 'شمردن: COUNT و COUNTA', emoji: '🔢', minutes: 9,
        data: data({ rows: 12, cols: 6, colW: { A: 130, B: 120, C: 20, D: 170, E: 80 } }, table([['مدل', 'قیمت'], ['کت پشمی', 4200000], ['مانتو کتان', 2100000], ['شلوار جین', ''], ['شومیز ابریشم', 1750000], ['پالتو چرم', 9800000], ['مانتو لینن', ''], ['دامن چین‌دار', 1300000], ['کاپشن', 3400000]], { fmt: { B: 'sep' } }), { cells: { D1: 'سؤال', E1: 'جواب', D2: 'چند مدل داریم؟', D3: 'چند مدل قیمت دارن؟', D4: 'چند مدل بی‌قیمتن؟' }, styles: { D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' } } }),
        steps: [
          { k: 'read', title: 'سه تا شمارنده', say: '<ul><li><code>COUNT</code>: فقط <b>عددها</b> رو می‌شماره.</li><li><code>COUNTA</code>: هر چیزی که <b>خالی نباشه</b> (اسم‌ها هم).</li><li><code>COUNTBLANK</code>: سلول‌های <b>خالی</b>.</li></ul><p>توی لیست پایین دو تا مدل هنوز قیمت ندارن.</p>' },
          { k: 'do', task: 'تعداد مدل‌ها (ستون اسم‌ها) رو توی <code>E2</code> بشمار: <code>=COUNTA(A2:A9)</code>', hint: 'اسم‌ها متنن، پس COUNTA.', fns: ['COUNT', 'COUNTA', 'COUNTBLANK'], checks: [{ cell: 'E2', v: 8, fn: 'COUNTA' }], solution: { cells: { E2: '=COUNTA(A2:A9)' } } },
          { k: 'do', task: 'توی <code>E3</code> بشمار چند مدل قیمت دارن: <code>=COUNT(B2:B9)</code>', hint: 'قیمت‌ها عددن، پس COUNT.', fns: ['COUNT', 'COUNTA', 'COUNTBLANK'], checks: [{ cell: 'E3', v: 6, fn: 'COUNT' }], solution: { cells: { E3: '=COUNT(B2:B9)' } } },
          { k: 'do', task: 'توی <code>E4</code> بشمار چند تا قیمت خالیه: <code>=COUNTBLANK(B2:B9)</code>', hint: 'COUNTBLANK خالی‌ها رو می‌شماره.', fns: ['COUNT', 'COUNTA', 'COUNTBLANK'], checks: [{ cell: 'E4', v: 2, fn: 'COUNTBLANK' }], solution: { cells: { E4: '=COUNTBLANK(B2:B9)' } } },
          { k: 'quiz', q: 'برای شمردن <b>اسم</b> مدل‌ها کدوم تابع جواب می‌ده؟', opts: ['COUNT', 'COUNTA', 'SUM'], a: 1, why: 'COUNT فقط عدد می‌شماره و اسم‌ها رو نمی‌بینه. COUNTA همه‌ی پُرها رو می‌شماره.' },
        ],
      },
      /* ---------- 3-5 ---------- */
      {
        id: '3-5', title: 'گرد کردن: ROUND و ROUNDUP', emoji: '🎯', minutes: 11,
        data: data({ rows: 10, cols: 6, colW: { A: 100, B: 110, C: 110, D: 130, E: 130 } }, table([['مدل', 'متراژ دقیق', 'متراژ خرید', 'هزینه دقیق', 'گرد به هزار'], ['کت', 2.1, '', 1234567, ''], ['مانتو', 3.4, '', 872340, ''], ['شلوار', 1.05, '', 455555, ''], ['پالتو', 4.7, '', 2987654, '']], { fmt: { D: 'sep', E: 'sep' } })),
        steps: [
          { k: 'read', title: 'پارچه رو نصفه نمی‌خرن!', say: '<p>اگه ۲.۱ متر پارچه لازم داری، فروشنده ۳ متر می‌ده. باید <b>به بالا گرد کنی</b>.</p><ul><li><code>ROUND(عدد, چند رقم)</code> گرد معمولی</li><li><code>ROUNDUP</code> همیشه به بالا</li><li><code>ROUNDDOWN</code> همیشه به پایین</li></ul><p>رقم <b>0</b> یعنی عدد صحیح. رقم <b>-3</b> یعنی گرد به هزارتا!</p>' },
          { k: 'do', task: 'توی <code>C2</code> بنویس: <code>=ROUNDUP(B2,0)</code> تا متراژ خرید کت رو بگیری.', hint: 'ROUNDUP( ، B2 ، ویرگول ، 0 ، پرانتز بسته.', fns: ['ROUND', 'ROUNDUP', 'ROUNDDOWN'], checks: [{ cell: 'C2', v: 3, fn: 'ROUNDUP' }], solution: { cells: { C2: '=ROUNDUP(B2,0)' } } },
          { k: 'do', task: 'فرمول <code>C2</code> رو تا <code>C5</code> پایین بیار (C2:C5 ← ⤓).', hint: 'C2 ← ⛓ ← C5 ← ⤓.', checks: [{ cell: 'C3', v: 4 }, { cell: 'C4', v: 2 }, { cell: 'C5', v: 5 }], solution: { fill: [{ from: 'C2', to: 'C5' }] }, after: '1.05 متر هم شد ۲ متر؛ چون ROUNDUP همیشه بالا می‌ره.' },
          { k: 'do', task: 'توی <code>E2</code> هزینه‌ی دقیق رو به نزدیک‌ترین هزار تومان گرد کن: <code>=ROUND(D2,-3)</code>', hint: 'عدد منفی -3 یعنی گرد به هزارگان.', fns: ['ROUND', 'ROUNDUP', 'ROUNDDOWN'], checks: [{ cell: 'E2', v: 1235000, fn: 'ROUND' }], solution: { cells: { E2: '=ROUND(D2,-3)' } } },
          { k: 'do', task: 'تا <code>E5</code> پایین بیارش.', hint: 'E2:E5 ← ⤓.', checks: [{ cell: 'E3', v: 872000 }, { cell: 'E4', v: 456000 }, { cell: 'E5', v: 2988000 }], solution: { fill: [{ from: 'E2', to: 'E5' }] } },
          { k: 'quiz', q: '<code>=ROUNDUP(2.1,0)</code> می‌شه…', opts: ['2', '2.1', '3', '2.5'], a: 2, why: 'ROUNDUP همیشه به بالا گرد می‌کنه، حتی اگه فقط 0.1 اضافه باشه.' },
        ],
      },
      /* ---------- 3-6 ---------- */
      {
        id: '3-6', title: 'ترکیب تابع و فرمول', emoji: '🧩', minutes: 10,
        data: data({ rows: 14, cols: 4, colW: { A: 150, B: 130 } }, table(costRows.map((r) => [r[0], r[1]]), { fmt: { B: 'sep' } }), { cells: { A8: 'هزینه‌ی کل', A9: 'سود ۳۰٪', A10: 'قیمت فروش', A11: 'گرد به هزار' }, styles: { A8: { b: 1 }, A9: { b: 1 }, A10: { b: 1 }, A11: { b: 1 }, B8: { fmt: 'sep' }, B9: { fmt: 'sep' }, B10: { fmt: 'sep' }, B11: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'ترکیب تابع‌ها', say: '<p>می‌تونی چند تابع رو <b>توی هم</b> بذاری؛ هر تابع نتیجه‌اش رو به تابع بیرونی‌ش می‌ده.</p><span class="ex">=ROUND(SUM(B2:B7)*1.3, -3)</span><p>بیا قدم‌به‌قدم قیمت فروش یه کت رو دربیاریم.</p>' },
          { k: 'do', task: 'توی <code>B8</code> هزینه‌ی کل رو با <code>SUM</code> بنویس.', hint: '=SUM(B2:B7)', fns: ['SUM'], checks: [{ cell: 'B8', v: 1727000, fn: 'SUM' }], solution: { cells: { B8: '=SUM(B2:B7)' } } },
          { k: 'do', task: 'توی <code>B9</code> سود ۳۰٪ رو حساب کن: <code>=B8*30%</code>', hint: 'B8 ضرب در 30%.', checks: [{ cell: 'B9', v: 518100, f: 1 }], solution: { cells: { B9: '=B8*30%' } } },
          { k: 'do', task: 'توی <code>B10</code> قیمت فروش = هزینه + سود: <code>=B8+B9</code>', hint: 'B8 + B9.', checks: [{ cell: 'B10', v: 2245100, f: 1 }], solution: { cells: { B10: '=B8+B9' } } },
          { k: 'do', say: '<p>قیمت 2,245,100 رو کسی روی لباس نمی‌نویسه! گردش کنیم.</p>', task: 'توی <code>B11</code> قیمت رو به نزدیک‌ترین هزار تومان گرد کن: <code>=ROUND(B10,-3)</code>', hint: 'ROUND با رقم -3.', fns: ['ROUND'], checks: [{ cell: 'B11', v: 2245000, fn: 'ROUND' }], solution: { cells: { B11: '=ROUND(B10,-3)' } }, after: 'قیمت نهایی: 2,245,000 تومان.' },
          { k: 'quiz', q: '<code>=ROUND(SUM(B2:B7)*1.3,-3)</code> اول کدوم قسمت رو حساب می‌کنه؟', opts: ['ROUND', 'SUM(B2:B7)', '*1.3'], a: 1, why: 'اکسل از داخلی‌ترین پرانتز شروع می‌کنه: اول SUM، بعد ×1.3، آخر ROUND.' },
        ],
      },
      /* ---------- 3-7 exam ---------- */
      {
        id: '3-7', title: 'آزمون مرحله ۳', emoji: '🏁', minutes: 8,
        data: data({ rows: 12, cols: 4, colW: { A: 140, B: 110, C: 120 } }, table([['مدل', 'متراژ', 'قیمت متری'], ['مانتو A', 2.3, 380000], ['مانتو B', 2.8, 420000], ['شلوار A', 1.6, 350000], ['شلوار B', 1.9, 300000], ['کت A', 3.2, 650000]], { fmt: { C: 'sep' } }), { cells: { A8: 'جمع متراژ', A9: 'میانگین قیمت', A10: 'گران‌ترین', A11: 'متراژ خرید' }, styles: { A8: { b: 1 }, A9: { b: 1 }, A10: { b: 1 }, A11: { b: 1 }, C9: { fmt: 'sep' }, C10: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'آزمون مرحله ۳', say: '<p>جمع، میانگین، بیشترین و گرد کردن. ثابت کن بلدی!</p>' },
          { k: 'do', task: 'جمع متراژها رو توی <code>B8</code> با <code>SUM</code> بنویس.', hint: '=SUM(B2:B6)', fns: ['SUM', 'AVERAGE', 'MAX', 'ROUNDUP'], checks: [{ cell: 'B8', v: 11.8, fn: 'SUM' }], solution: { cells: { B8: '=SUM(B2:B6)' } } },
          { k: 'do', task: 'میانگین قیمت متری رو توی <code>C9</code> بنویس.', hint: '=AVERAGE(C2:C6)', fns: ['SUM', 'AVERAGE', 'MAX', 'ROUNDUP'], checks: [{ cell: 'C9', v: 420000, fn: 'AVERAGE' }], solution: { cells: { C9: '=AVERAGE(C2:C6)' } } },
          { k: 'do', task: 'گران‌ترین قیمت متری رو توی <code>C10</code> پیدا کن.', hint: '=MAX(C2:C6)', fns: ['SUM', 'AVERAGE', 'MAX', 'ROUNDUP'], checks: [{ cell: 'C10', v: 650000, fn: 'MAX' }], solution: { cells: { C10: '=MAX(C2:C6)' } } },
          { k: 'do', task: 'توی <code>B11</code> متراژ خرید رو بنویس: جمع متراژها (B8) به بالا گرد بشه به عدد صحیح.', hint: '=ROUNDUP(B8,0)', fns: ['SUM', 'AVERAGE', 'MAX', 'ROUNDUP'], checks: [{ cell: 'B11', v: 12, fn: 'ROUNDUP' }], solution: { cells: { B11: '=ROUNDUP(B8,0)' } } },
          { k: 'quiz', q: 'کدوم تابع فقط <b>عددها</b> رو می‌شماره؟', opts: ['COUNTA', 'COUNT', 'SUM'], a: 1, why: 'COUNT فقط عددها. COUNTA همه‌ی سلول‌های پُر.' },
        ],
      },
    ],
  });
})();
