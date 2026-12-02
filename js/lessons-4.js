/* Level 4 — شرط و منطق */
(function () {
  'use strict';
  const { table, data, level } = (typeof LX !== 'undefined' ? LX : require('./lessons-util.js'));

  const catalog = [['مدل', 'دسته', 'قیمت'], ['کت پشمی', 'کت', 4200000], ['مانتو کتان', 'مانتو', 2100000], ['پالتو چرم', 'کت', 9800000], ['شلوار جین', 'شلوار', 1450000], ['شومیز ابریشم', 'شومیز', 1750000], ['مانتو لینن', 'مانتو', 2350000], ['شلوار پارچه‌ای', 'شلوار', 1250000], ['مانتو مجلسی', 'مانتو', 3100000]];
  const side = (labels) => ({ cells: Object.assign({ E1: 'جواب' }, ...labels.map((l, i) => ({ ['D' + (i + 2)]: l }))), styles: Object.assign({ D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' } }) });

  level({
    id: 4, title: 'شرط و منطق', emoji: '🚦', color: '#f07a3c',
    desc: 'IF، AND، OR، COUNTIF، SUMIF و جمع‌های شرط‌دار',
    lessons: [
      /* ---------- 4-1 ---------- */
      {
        id: '4-1', title: 'IF: اگر… آنگاه…', emoji: '🤔', minutes: 11,
        data: data({ rows: 12, cols: 4, colW: { A: 140, B: 110, C: 140 } }, table([['مدل', 'موجودی', 'وضعیت'], ['کت', 3, ''], ['مانتو', 25, ''], ['شلوار', 8, ''], ['شومیز', 40, ''], ['پالتو', 2, ''], ['دامن', 15, '']])),
        steps: [
          { k: 'read', title: 'اکسل هم تصمیم می‌گیره', say: '<p>مدیر کارگاه می‌گه: «اگه موجودی کمتر از ۱۰ شد، <b>سفارش بده</b>؛ وگرنه <b>کافیه</b>.»</p><p>تابع <code>IF</code> دقیقاً همینه. سه قسمت داره:</p><span class="ex">=IF( شرط , اگه درست بود , اگه غلط بود )</span><p>متن‌ها حتماً بین <b>گیومه</b> <code>" "</code> باشن.</p>' },
          { k: 'do', task: 'توی <code>C2</code> بنویس: <code>=IF(B2&lt;10,"سفارش بده","کافیه")</code>', hint: 'علامت &lt; و گیومه " توی ردیف کلیدها هست. بعد از IF( شرط رو بنویس، ویرگول، متن اول با گیومه، ویرگول، متن دوم.', fns: ['IF'], checks: [{ cell: 'C2', v: 'سفارش بده', fn: 'IF' }], solution: { cells: { C2: '=IF(B2<10,"سفارش بده","کافیه")' } }, after: 'موجودی کت ۳ تاست، پس «سفارش بده».' },
          { k: 'do', task: 'فرمول رو تا <code>C7</code> پایین بیار.', hint: 'C2:C7 ← ⤓.', checks: [{ cell: 'C3', v: 'کافیه' }, { cell: 'C4', v: 'سفارش بده' }, { cell: 'C6', v: 'سفارش بده' }, { cell: 'C7', v: 'کافیه' }], solution: { fill: [{ from: 'C2', to: 'C7' }] } },
          { k: 'read', title: 'علامت‌های مقایسه', say: '<ul><li><code>&gt;</code> بزرگ‌تر</li><li><code>&lt;</code> کوچک‌تر</li><li><code>&gt;=</code> بزرگ‌تر یا مساوی</li><li><code>&lt;=</code> کوچک‌تر یا مساوی</li><li><code>=</code> مساوی</li><li><code>&lt;&gt;</code> مساوی نیست</li></ul>' },
          { k: 'quiz', q: 'برای «موجودی ۱۰ یا بیشتر» کدوم شرط درسته؟', opts: ['B2>10', 'B2>=10', 'B2<10', 'B2<>10'], a: 1, why: '>= یعنی «بزرگ‌تر یا مساوی» و ۱۰ هم داخلش حساب می‌شه.' },
        ],
      },
      /* ---------- 4-2 ---------- */
      {
        id: '4-2', title: 'IF با عدد: تخفیف عمده', emoji: '📦', minutes: 10,
        data: data({ rows: 10, cols: 5, colW: { A: 110, B: 130, C: 120, D: 130 } }, table([['مدل', 'تعداد سفارش', 'قیمت واحد', 'قیمت نهایی'], ['مانتو A', 50, 800000, ''], ['مانتو B', 100, 800000, ''], ['کت', 250, 1200000, ''], ['شلوار', 99, 600000, '']], { fmt: { C: 'sep', D: 'sep' } })),
        steps: [
          { k: 'read', title: 'جواب IF می‌تونه عدد باشه', say: '<p>قانون فروش عمده: سفارش <b>۱۰۰ تا یا بیشتر</b> = ۱۰٪ تخفیف.</p><span class="ex">=IF(B2>=100, C2*90%, C2)</span><p>اگه شرط درست باشه قیمت × ۹۰٪، وگرنه همون قیمت عادی.</p>' },
          { k: 'do', task: 'توی <code>D2</code> فرمول تخفیف عمده رو بنویس: <code>=IF(B2&gt;=100,C2*90%,C2)</code>', hint: 'شرط: B2>=100. اگه درسته C2*90% وگرنه C2.', fns: ['IF'], checks: [{ cell: 'D2', v: 800000, fn: 'IF' }], solution: { cells: { D2: '=IF(B2>=100,C2*90%,C2)' } } },
          { k: 'do', task: 'تا <code>D5</code> پایین بیارش.', hint: 'D2:D5 ← ⤓.', checks: [{ cell: 'D3', v: 720000 }, { cell: 'D4', v: 1080000 }, { cell: 'D5', v: 600000 }], solution: { fill: [{ from: 'D2', to: 'D5' }] }, after: 'سفارش ۹۹ تایی شلوار یه تعداد مونده بود؛ تخفیف نگرفت!' },
          { k: 'quiz', q: 'سفارش دقیقاً <b>۱۰۰</b> تا تخفیف می‌گیره؟', opts: ['آره، چون >= هست', 'نه، چون > هست', 'نمی‌شه فهمید'], a: 0, why: 'شرط B2>=100 برای ۱۰۰ هم درسته (مساوی هم حساب می‌شه).' },
        ],
      },
      /* ---------- 4-3 ---------- */
      {
        id: '4-3', title: 'AND و OR: چند شرط با هم', emoji: '🔀', minutes: 11,
        data: data({ rows: 10, cols: 6, colW: { A: 100, B: 100, C: 110, D: 120, E: 120 } }, table([['مدل', 'موجودی', 'فروش ماه', 'AND', 'OR'], ['کت', 3, 30, '', ''], ['مانتو', 25, 40, '', ''], ['شلوار', 5, 10, '', ''], ['پالتو', 2, 25, '', '']])),
        steps: [
          { k: 'read', title: 'AND یعنی «و»، OR یعنی «یا»', say: '<ul><li><code>AND(شرط1, شرط2)</code> فقط وقتی <b>هر دو</b> درست باشن، درسته.</li><li><code>OR(شرط1, شرط2)</code> اگه <b>یکی</b> درست باشه کافیه.</li></ul><p>اینا رو معمولاً <b>داخل IF</b> می‌ذاریم:</p><span class="ex">=IF(AND(B2&lt;10, C2&gt;20), "فوری", "اوکی")</span>' },
          { k: 'do', task: 'ستون AND: «موجودی کمتر از ۱۰ <b>و</b> فروش بیشتر از ۲۰» یعنی <b>فوری</b>. توی <code>D2</code> بنویس: <code>=IF(AND(B2&lt;10,C2&gt;20),"فوری","اوکی")</code>', hint: 'AND(B2<10,C2>20) رو داخل IF بذار.', fns: ['IF', 'AND', 'OR'], checks: [{ cell: 'D2', v: 'فوری', fn: 'AND' }], solution: { cells: { D2: '=IF(AND(B2<10,C2>20),"فوری","اوکی")' } } },
          { k: 'do', task: 'تا <code>D5</code> پایین بیارش.', hint: 'D2:D5 ← ⤓', checks: [{ cell: 'D3', v: 'اوکی' }, { cell: 'D4', v: 'اوکی' }, { cell: 'D5', v: 'فوری' }], solution: { fill: [{ from: 'D2', to: 'D5' }] }, after: 'شلوار موجودی کمه ولی فروشش کمه؛ پس فوری نیست.' },
          { k: 'do', task: 'ستون OR: «موجودی کمتر از ۵ <b>یا</b> فروش بیشتر از ۳۵» یعنی <b>توجه</b>. توی <code>E2</code> بنویس: <code>=IF(OR(B2&lt;5,C2&gt;35),"توجه","عادی")</code>', hint: 'مثل AND ولی با OR.', fns: ['IF', 'AND', 'OR'], checks: [{ cell: 'E2', v: 'توجه', fn: 'OR' }], solution: { cells: { E2: '=IF(OR(B2<5,C2>35),"توجه","عادی")' } } },
          { k: 'do', task: 'تا <code>E5</code> پایین بیارش.', hint: 'E2:E5 ← ⤓', checks: [{ cell: 'E3', v: 'توجه' }, { cell: 'E4', v: 'عادی' }, { cell: 'E5', v: 'توجه' }], solution: { fill: [{ from: 'E2', to: 'E5' }] } },
          { k: 'quiz', q: 'کدوم یکی راحت‌تر درست می‌شه؟ AND یا OR؟', opts: ['AND (باید همه درست باشن)', 'OR (یکی درست باشه کافیه)', 'فرقی ندارن'], a: 1, why: 'OR آسون‌گیره: یه شرط درست بشه کافیه. AND سخت‌گیره: همه باید درست باشن.' },
        ],
      },
      /* ---------- 4-4 ---------- */
      {
        id: '4-4', title: 'IF توی IF: رتبه‌بندی', emoji: '🥇', minutes: 11,
        data: data({ rows: 10, cols: 4, colW: { A: 110, B: 110, C: 160 } }, table([['مدل', 'فروش', 'رتبه'], ['کت', 120, ''], ['مانتو', 75, ''], ['شلوار', 30, ''], ['شومیز', 50, ''], ['پالتو', 100, '']])),
        steps: [
          { k: 'read', title: 'چند جور جواب', say: '<p>وقتی بیشتر از دو جواب داری، <code>IF</code> رو <b>داخل IF</b> می‌ذاری:</p><ul><li>فروش ۱۰۰ یا بیشتر ← «عالی»</li><li>فروش ۵۰ یا بیشتر ← «خوب»</li><li>غیر از اینا ← «ضعیف»</li></ul><span class="ex">=IF(B2>=100,"عالی",IF(B2>=50,"خوب","ضعیف"))</span><span class="tip">💡 اول شرط سخت‌تر رو بپرس (۱۰۰)، بعد شرط راحت‌تر (۵۰).</span>' },
          { k: 'do', task: 'توی <code>C2</code> بنویس: <code>=IF(B2&gt;=100,"عالی",IF(B2&gt;=50,"خوب","ضعیف"))</code>', hint: 'آخرش دو تا پرانتز بسته لازمه ))', fns: ['IF'], checks: [{ cell: 'C2', v: 'عالی', fn: 'IF' }], solution: { cells: { C2: '=IF(B2>=100,"عالی",IF(B2>=50,"خوب","ضعیف"))' } } },
          { k: 'do', task: 'تا <code>C6</code> پایین بیارش.', hint: 'C2:C6 ← ⤓', checks: [{ cell: 'C3', v: 'خوب' }, { cell: 'C4', v: 'ضعیف' }, { cell: 'C5', v: 'خوب' }, { cell: 'C6', v: 'عالی' }], solution: { fill: [{ from: 'C2', to: 'C6' }] } },
          { k: 'quiz', q: 'فروش <b>۷۵</b> چه رتبه‌ای می‌گیره؟', opts: ['عالی', 'خوب', 'ضعیف'], a: 1, why: '۷۵ از ۱۰۰ کمتره ولی از ۵۰ بیشتره: «خوب».' },
        ],
      },
      /* ---------- 4-5 ---------- */
      {
        id: '4-5', title: 'COUNTIF: بشمار اگه…', emoji: '🧮', minutes: 10,
        data: data({ rows: 12, cols: 6, colW: { A: 130, B: 90, C: 120, D: 190, E: 90 } }, table(catalog, { fmt: { C: 'sep' } }), side(['چند مانتو داریم؟', 'چند مدل گرون‌تر از ۲ میلیون؟'])),
        steps: [
          { k: 'read', title: 'شمردن با شرط', say: '<p><code>COUNTIF</code> فقط سلول‌هایی رو می‌شماره که یه <b>شرط</b> رو دارن:</p><span class="ex">=COUNTIF(محدوده, شرط)</span><p>شرط‌های متنی بین گیومه: <code>"مانتو"</code><br>شرط‌های عددی هم بین گیومه با علامت: <code>"&gt;2000000"</code></p>' },
          { k: 'do', task: 'توی <code>E2</code> بشمار چند تا «مانتو» داریم: <code>=COUNTIF(B2:B9,"مانتو")</code>', hint: 'ستون دسته‌ها B ـه. کلمه رو بین گیومه بنویس.', fns: ['COUNTIF'], checks: [{ cell: 'E2', v: 3, fn: 'COUNTIF' }], solution: { cells: { E2: '=COUNTIF(B2:B9,"مانتو")' } } },
          { k: 'do', task: 'توی <code>E3</code> بشمار چند مدل قیمتشون بیشتر از ۲ میلیونه: <code>=COUNTIF(C2:C9,"&gt;2000000")</code>', hint: 'ستون قیمت C ـه. شرط: ">2000000" با گیومه.', fns: ['COUNTIF'], checks: [{ cell: 'E3', v: 5, fn: 'COUNTIF' }], solution: { cells: { E3: '=COUNTIF(C2:C9,">2000000")' } } },
          { k: 'quiz', q: 'شرط عددی توی COUNTIF رو چطوری می‌نویسن؟', opts: ['>2000000 (بدون گیومه)', '">2000000" (با گیومه)', '(>2000000)'], a: 1, why: 'شرط همیشه یه متنه، پس بین گیومه می‌ره: ">2000000".' },
        ],
      },
      /* ---------- 4-6 ---------- */
      {
        id: '4-6', title: 'SUMIF: جمع بزن اگه…', emoji: '💰', minutes: 10,
        data: data({ rows: 12, cols: 6, colW: { A: 130, B: 90, C: 120, D: 210, E: 130 } }, table(catalog, { fmt: { C: 'sep' } }), { cells: { D1: 'سؤال', E1: 'جواب', D2: 'جمع قیمت همه‌ی مانتوها', D3: 'جمع قیمت مدل‌های بالای ۲ میلیون' }, styles: { D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' }, E2: { fmt: 'sep' }, E3: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'جمع کردن با شرط', say: '<p><code>SUMIF</code> فقط ردیف‌هایی رو جمع می‌کنه که شرط رو دارن. سه قسمت داره:</p><span class="ex">=SUMIF( کجا رو نگاه کنم , شرط , کدوم عددها رو جمع کنم )</span><p>مثلاً: «توی ستون دسته دنبال مانتو بگرد و قیمتشون رو جمع کن».</p>' },
          { k: 'do', task: 'توی <code>E2</code> بنویس: <code>=SUMIF(B2:B9,"مانتو",C2:C9)</code>', hint: 'اول ستون دسته (B)، بعد شرط، بعد ستون قیمت (C).', fns: ['SUMIF'], checks: [{ cell: 'E2', v: 7550000, fn: 'SUMIF' }], solution: { cells: { E2: '=SUMIF(B2:B9,"مانتو",C2:C9)' } }, after: '2,100,000 + 2,350,000 + 3,100,000 = 7,550,000.' },
          { k: 'do', say: '<p>وقتی جمع و شرط روی <b>یه ستون</b> باشن، قسمت سوم لازم نیست.</p>', task: 'توی <code>E3</code> جمع قیمت‌هایی که بیشتر از ۲ میلیونن: <code>=SUMIF(C2:C9,"&gt;2000000")</code>', hint: 'فقط دو قسمت: محدوده و شرط.', fns: ['SUMIF'], checks: [{ cell: 'E3', v: 21550000, fn: 'SUMIF' }], solution: { cells: { E3: '=SUMIF(C2:C9,">2000000")' } } },
          { k: 'quiz', q: 'توی <code>=SUMIF(B2:B9,"کت",C2:C9)</code> کدوم ستون جمع می‌شه؟', opts: ['B', 'C', 'هر دو'], a: 1, why: 'قسمت سوم (C2:C9) عددهایی‌ه که جمع می‌شن. B فقط برای تشخیص «کت» بودنه.' },
        ],
      },
      /* ---------- 4-7 ---------- */
      {
        id: '4-7', title: 'AVERAGEIF: میانگینِ شرط‌دار', emoji: '📊', minutes: 9,
        data: data({ rows: 12, cols: 6, colW: { A: 130, B: 90, C: 120, D: 220, E: 120 } }, table(catalog, { fmt: { C: 'sep' } }), { cells: { D1: 'سؤال', E1: 'جواب', D2: 'میانگین قیمت شلوارها', D3: 'میانگین قیمت مانتوها (گرد شده)' }, styles: { D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' }, E2: { fmt: 'sep' }, E3: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'میانگین فقط برای یه گروه', say: '<p>مثل SUMIF ولی به‌جای جمع، <b>میانگین</b> می‌گیره:</p><span class="ex">=AVERAGEIF(B2:B9,"شلوار",C2:C9)</span>' },
          { k: 'do', task: 'توی <code>E2</code> میانگین قیمت شلوارها: <code>=AVERAGEIF(B2:B9,"شلوار",C2:C9)</code>', hint: 'مثل SUMIF فقط اسم تابع فرق داره.', fns: ['AVERAGEIF'], checks: [{ cell: 'E2', v: 1350000, fn: 'AVERAGEIF' }], solution: { cells: { E2: '=AVERAGEIF(B2:B9,"شلوار",C2:C9)' } } },
          { k: 'do', say: '<p>میانگین مانتوها عدد اعشاری درمیاد؛ با <code>ROUND</code> گردش کن.</p>', task: 'توی <code>E3</code> بنویس: <code>=ROUND(AVERAGEIF(B2:B9,"مانتو",C2:C9),0)</code>', hint: 'AVERAGEIF رو داخل ROUND بذار و آخرش ,0 .', fns: ['AVERAGEIF', 'ROUND'], checks: [{ cell: 'E3', v: 2516667, fn: 'AVERAGEIF' }], solution: { cells: { E3: '=ROUND(AVERAGEIF(B2:B9,"مانتو",C2:C9),0)' } } },
          { k: 'quiz', q: 'تفاوت AVERAGE و AVERAGEIF چیه؟', opts: ['AVERAGEIF فقط ردیف‌های شرط‌دار رو میانگین می‌گیره', 'AVERAGEIF سریع‌تره', 'هیچ تفاوتی ندارن'], a: 0, why: 'IF آخر اسم تابع یعنی «اگه شرط داشت».' },
        ],
      },
      /* ---------- 4-8 ---------- */
      {
        id: '4-8', title: 'SUMIFS و COUNTIFS: چند شرط', emoji: '🎛️', minutes: 12,
        data: data({ rows: 12, cols: 6, colW: { A: 100, B: 80, C: 110, D: 230, E: 90 } }, table([['دسته', 'سایز', 'فروش'], ['کت', 'M', 12], ['کت', 'L', 8], ['مانتو', 'M', 30], ['مانتو', 'L', 22], ['مانتو', 'S', 15], ['شلوار', 'M', 25], ['شلوار', 'L', 18], ['شومیز', 'S', 10]]), { cells: { D1: 'سؤال', E1: 'جواب', D2: 'فروش مانتوی سایز M', D3: 'فروش شلوارهای بالای ۲۰ تا', D4: 'چند ردیف مانتو با فروش ≥ 20؟' }, styles: { D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' } } }),
        steps: [
          { k: 'read', title: 'دو شرط یا بیشتر', say: '<p>گاهی شرط یکی نیست: «مانتو <b>و</b> سایز M». اینجا <b>S</b> اضافه می‌شه: <code>SUMIFS</code> و <code>COUNTIFS</code>.</p><span class="ex">=SUMIFS( ستون جمع , محدوده1 , شرط1 , محدوده2 , شرط2 )</span><span class="tip">💡 توی SUMIFS اول ستونِ جمع میاد، بعد جفت‌های (محدوده، شرط). ولی توی SUMIF آخر بود!</span>' },
          { k: 'do', task: 'توی <code>E2</code>: <code>=SUMIFS(C2:C9,A2:A9,"مانتو",B2:B9,"M")</code>', hint: 'اول C2:C9 (ستون فروش)، بعد A2:A9 و "مانتو"، بعد B2:B9 و "M".', fns: ['SUMIFS', 'COUNTIFS'], checks: [{ cell: 'E2', v: 30, fn: 'SUMIFS' }], solution: { cells: { E2: '=SUMIFS(C2:C9,A2:A9,"مانتو",B2:B9,"M")' } } },
          { k: 'do', task: 'توی <code>E3</code> فروش شلوارهایی که فروششون بیشتر از ۲۰ تاست: <code>=SUMIFS(C2:C9,A2:A9,"شلوار",C2:C9,"&gt;20")</code>', hint: 'ستون فروش هم می‌تونه خودش شرط داشته باشه.', fns: ['SUMIFS', 'COUNTIFS'], checks: [{ cell: 'E3', v: 25, fn: 'SUMIFS' }], solution: { cells: { E3: '=SUMIFS(C2:C9,A2:A9,"شلوار",C2:C9,">20")' } } },
          { k: 'do', task: 'توی <code>E4</code> بشمار چند ردیف مانتو فروش ۲۰ یا بیشتر دارن: <code>=COUNTIFS(A2:A9,"مانتو",C2:C9,"&gt;=20")</code>', hint: 'COUNTIFS ستون جمع نداره؛ فقط جفت‌های محدوده و شرط.', fns: ['SUMIFS', 'COUNTIFS'], checks: [{ cell: 'E4', v: 2, fn: 'COUNTIFS' }], solution: { cells: { E4: '=COUNTIFS(A2:A9,"مانتو",C2:C9,">=20")' } } },
          { k: 'quiz', q: 'توی SUMIFS اولین قسمت چیه؟', opts: ['اولین شرط', 'ستونی که جمع می‌شه', 'اسم دسته'], a: 1, why: 'اول ستون جمع، بعد هر چقدر جفت (محدوده، شرط) خواستی.' },
        ],
      },
      /* ---------- 4-9 ---------- */
      {
        id: '4-9', title: 'IFERROR: قایم کردن خطا', emoji: '🛡️', minutes: 9,
        data: data({ rows: 10, cols: 5, colW: { A: 100, B: 130, C: 100, D: 150 } }, table([['مدل', 'فروش کل', 'تعداد', 'میانگین قیمت'], ['کت', 12000000, 3, ''], ['مانتو', 0, 0, ''], ['شلوار', 5400000, 6, '']], { fmt: { B: 'sep', D: 'sep' } })),
        steps: [
          { k: 'read', title: 'خطاهای اکسل', say: '<p>اگه فرمولی نتونه جواب بده، اکسل یه خطای عجیب نشون می‌ده؛ مثل <code>#DIV/0!</code> (تقسیم بر صفر).</p><p>ولی می‌تونی با <code>IFERROR</code> یه جواب خودت بذاری:</p><span class="ex">=IFERROR( فرمول , اگه خطا داد این )</span>' },
          { k: 'do', task: 'توی <code>D2</code> میانگین قیمت کت: <code>=B2/C2</code>', hint: 'فروش کل تقسیم بر تعداد.', checks: [{ cell: 'D2', v: 4000000, f: 1 }], solution: { cells: { D2: '=B2/C2' } } },
          { k: 'do', say: '<p>حالا مانتو: هیچی نفروخته، پس 0 تقسیم بر 0!</p>', task: 'توی <code>D3</code> هم <code>=B3/C3</code> بنویس و ببین چی می‌شه.', hint: 'سلول رو انتخاب کنی بالا توضیح خطا رو می‌بینی.', checks: [{ cell: 'D3', f: 1, has: 'B3/C3' }], solution: { cells: { D3: '=B3/C3' } }, after: 'خطای #DIV/0! یعنی تقسیم بر صفر. باید قایمش کنیم.' },
          { k: 'do', task: 'فرمول <code>D3</code> رو با IFERROR درست کن: <code>=IFERROR(B3/C3,0)</code>', hint: 'کل B3/C3 رو داخل IFERROR بذار و بعد از ویرگول 0.', fns: ['IFERROR'], checks: [{ cell: 'D3', v: 0, fn: 'IFERROR' }], solution: { cells: { D3: '=IFERROR(B3/C3,0)' } } },
          { k: 'do', task: 'همین رو برای <code>D4</code> هم بنویس: <code>=IFERROR(B4/C4,0)</code>', hint: 'مثل D3 فقط ردیف 4.', fns: ['IFERROR'], checks: [{ cell: 'D4', v: 900000, fn: 'IFERROR' }], solution: { cells: { D4: '=IFERROR(B4/C4,0)' } } },
          { k: 'quiz', q: '<code>=IFERROR(B3/C3,"-")</code> وقتی C3 صفره چی نشون می‌ده؟', opts: ['#DIV/0!', '-', '0'], a: 1, why: 'اگه فرمول خطا بده، IFERROR جواب دوم رو نشون می‌ده: «-».' },
        ],
      },
      /* ---------- 4-10 exam ---------- */
      {
        id: '4-10', title: 'آزمون مرحله ۴', emoji: '🏁', minutes: 10,
        data: data({ rows: 12, cols: 6, colW: { A: 130, B: 90, C: 120, D: 170, E: 100 } }, table(catalog, { fmt: { C: 'sep' } }), { cells: { D1: 'سؤال', E1: 'جواب', D2: 'تعداد شلوارها', D3: 'جمع قیمت کت‌ها', D4: 'مانتوی بالای ۲.۲ میلیون' }, styles: { D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' }, E3: { fmt: 'sep' } } }),
        steps: [
          { k: 'read', title: 'آزمون مرحله ۴', say: '<p>شرط، شمارش و جمع‌های شرط‌دار. بزن بریم!</p>' },
          { k: 'do', task: 'چند تا «شلوار» داریم؟ جواب رو توی <code>E2</code> با <code>COUNTIF</code> بنویس.', hint: '=COUNTIF(B2:B9,"شلوار")', fns: ['COUNTIF', 'SUMIF', 'COUNTIFS', 'IF'], checks: [{ cell: 'E2', v: 2, fn: 'COUNTIF' }], solution: { cells: { E2: '=COUNTIF(B2:B9,"شلوار")' } } },
          { k: 'do', task: 'جمع قیمت «کت»‌ها رو توی <code>E3</code> با <code>SUMIF</code> حساب کن.', hint: '=SUMIF(B2:B9,"کت",C2:C9)', fns: ['COUNTIF', 'SUMIF', 'COUNTIFS', 'IF'], checks: [{ cell: 'E3', v: 14000000, fn: 'SUMIF' }], solution: { cells: { E3: '=SUMIF(B2:B9,"کت",C2:C9)' } } },
          { k: 'do', task: 'چند «مانتو» قیمتش بالای ۲,۲۰۰,۰۰۰ه؟ توی <code>E4</code> با <code>COUNTIFS</code> بشمار.', hint: '=COUNTIFS(B2:B9,"مانتو",C2:C9,">2200000")', fns: ['COUNTIF', 'SUMIF', 'COUNTIFS', 'IF'], checks: [{ cell: 'E4', v: 2, fn: 'COUNTIFS' }], solution: { cells: { E4: '=COUNTIFS(B2:B9,"مانتو",C2:C9,">2200000")' } } },
          { k: 'do', task: 'توی <code>F2</code> بنویس: اگه قیمت اولین مدل (C2) از ۴ میلیون بیشتره «لوکس» وگرنه «معمولی». <code>=IF(C2&gt;4000000,"لوکس","معمولی")</code>', hint: 'IF با شرط C2>4000000.', add: { cols: 6, cells: { F1: 'نوع' }, styles: { F1: { b: 1, bg: '#efe3ff' } } }, fns: ['COUNTIF', 'SUMIF', 'COUNTIFS', 'IF'], checks: [{ cell: 'F2', v: 'لوکس', fn: 'IF' }], solution: { cells: { F2: '=IF(C2>4000000,"لوکس","معمولی")' } } },
          { k: 'quiz', q: 'کدوم تابع «جمع با شرط» می‌کنه؟', opts: ['COUNTIF', 'SUMIF', 'IFERROR', 'MAX'], a: 1, why: 'SUMIF = SUM + IF.' },
        ],
      },
    ],
  });
})();
