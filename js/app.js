/* App: navigation, lessons runner, progress, playground, review, profile. */
(function () {
  'use strict';
  const E = Engine, C = Checks;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  /* Persian text inside quotes in a formula gets reordered by the bidi algorithm; isolate each quoted Persian literal */
  const FA_RE = /[\u0600-\u06FF]/;
  const bidiFix = (html) => String(html).replace(/(<code[^>]*>|<span class="ex">)([\s\S]*?)(<\/code>|<\/span>)/g, (m, o, body, c) => o + body.replace(/"([^"<]*)"/g, (q) => (FA_RE.test(q) ? '<bdi dir="rtl">' + q + '</bdi>' : q)) + c);
  const MASCOT = '<img src="img/emblem.webp" alt="" draggable="false">';

  /* ================= data ================= */
  const LEVELS = (window.LEVELS || []).slice().sort((a, b) => a.id - b.id);
  const LESSONS = []; // flat
  LEVELS.forEach((lv) => lv.lessons.forEach((ls, i) => { ls.level = lv; ls.idx = i; LESSONS.push(ls); }));
  const byId = (id) => LESSONS.find((l) => l.id === id);
  const order = (id) => LESSONS.findIndex((l) => l.id === id);

  const TOOL_UNLOCK = { fmt: '1-5', fill: '2-4', sum: '3-1', sort: '6-1', filter: '6-2', cf: '6-3', chart: '6-4', pivot: '6-5' };

  /* ================= storage ================= */
  const KEY = 'xl-fashion-v1';
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const defaults = () => ({ done: {}, xp: 0, streak: { last: '', count: 0, best: 0 }, daily: { date: today(), n: 0 }, goal: 1, mistakes: {}, cur: null, play: null, settings: { sound: true, haptic: true, big: false, notify: false, remind: '20:00' }, badges: {}, stepsDone: 0, notifs: [], lastRemind: '', prog: {} });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.done) {
        const r = Object.assign(defaults(), s, { settings: Object.assign(defaults().settings, s.settings) });
        if (r.cur && (r.cur.snap || r.cur.i !== undefined)) { r.prog[r.cur.id] = r.cur; r.cur = { id: r.cur.id }; } // old single-slot format
        return r;
      }
    } catch (e) { /* ignore */ }
    return defaults();
  }
  let S = load();
  let saveT = 0, chipT = 0, chipAt = 0, storageWarned = false;
  function save(now) {
    clearTimeout(saveT); chip('saving');
    const w = () => {
      let ok = true;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { ok = false; }
      const left = Math.max(0, 650 - (performance.now() - chipAt)); // keep the spinner visible long enough to notice
      setTimeout(() => { if (ok) chip('saved'); else { chip('idle'); if (!storageWarned) { storageWarned = true; toast('ذخیره نشد؛ حافظه‌ی مرورگر پُره یا بسته‌ست (حالت خصوصی؟)', 'bad'); } } }, left);
    };
    if (now) w(); else saveT = setTimeout(w, 350);
  }
  window.addEventListener('pagehide', () => save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });

  /* ================= feedback: toast, sound, confetti ================= */
  let toastT = 0;
  const TICK = '<svg class="tick" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 5"/></svg>';
  function toast(msg, kind, sticky) {
    const t = $('#toast'); const ic = kind === 'busy' ? '<i class="spin"></i>' : kind === 'ok' ? TICK : kind === 'bad' ? '<b class="exc">!</b>' : '';
    t.innerHTML = ic + '<span></span>'; t.lastChild.textContent = msg; t.className = 'toast show ' + (kind || '');
    clearTimeout(toastT); if (!sticky) toastT = setTimeout(() => { t.className = 'toast ' + (kind || ''); }, kind === 'bad' ? 3600 : 2400);
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /** short loading pill -> result pill. Keeps the spinner visible at least minMs so the user sees something happened. */
  async function busy(label, work, doneMsg, minMs, btn) {
    if (btn) btn.disabled = true;
    toast(label, 'busy', true); const t0 = performance.now();
    try {
      const res = await work(); const left = (minMs || 700) - (performance.now() - t0); if (left > 0) await sleep(left);
      toast(doneMsg || 'انجام شد', 'ok'); return res;
    } catch (e) { toast('انجام نشد: ' + (e && e.message ? e.message : 'خطای نامشخص'), 'bad'); throw e; } finally { if (btn) btn.disabled = false; }
  }
  function chip(state) {
    const c = $('#saveChip'); if (!c) return; clearTimeout(chipT);
    if (state === 'saving') { c.className = 'savechip show saving'; c.innerHTML = '<i class="spin"></i><span>در حال ذخیره…</span>'; chipAt = performance.now(); }
    else if (state === 'saved') { c.className = 'savechip show saved'; c.innerHTML = TICK + '<span>ذخیره شد</span>'; chipT = setTimeout(() => { c.className = 'savechip'; }, 1800); }
    else c.className = 'savechip';
  }

  /* ---- notification centre + device notifications + daily reminder ---- */
  const ago = (ts) => { const s = (Date.now() - ts) / 1000; if (s < 60) return 'همین الان'; if (s < 3600) return Math.floor(s / 60) + ' دقیقه پیش'; if (s < 86400) return Math.floor(s / 3600) + ' ساعت پیش'; if (s < 172800) return 'دیروز'; return Math.floor(s / 86400) + ' روز پیش'; };
  function addNotif(text, icon, o) {
    o = o || {}; (S.notifs = S.notifs || []).unshift({ t: text, i: icon || '🔔', ts: Date.now(), r: 0 }); S.notifs.length = Math.min(S.notifs.length, 30);
    renderBell(); save(); if (o.system) sysNotify(text, o.tag);
  }
  function renderBell() { const d = $('#bellDot'); if (!d) return; const n = (S.notifs || []).filter((x) => !x.r).length; d.hidden = !n; d.textContent = n > 9 ? '9+' : String(n); }
  function sysNotify(body, tag, force) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !S.settings.notify) return;
    if (document.visibilityState === 'visible' && !force) return; // the in-app popups already cover a visible app
    const opt = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'fa', dir: 'rtl', tag: tag || 'xl' };
    const fallback = () => { try { new Notification('اکسلِ خیاط‌ها', opt); } catch (e) { /* not allowed here */ } };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then((r) => (r ? r.showNotification('اکسلِ خیاط‌ها', opt) : fallback())).catch(fallback); else fallback();
  }
  function openNotifs() {
    const list = S.notifs || [];
    const html = '<div class="nt-box"><h2>اعلان‌ها</h2>' + (list.length
      ? '<div class="nt-list">' + list.map((n) => '<div class="nt' + (n.r ? '' : ' new') + '"><span class="nt-i">' + n.i + '</span><div><b>' + esc(n.t) + '</b><small>' + ago(n.ts) + '</small></div></div>').join('') + '</div>'
      : '<p class="muted center">هنوز اعلانی نیست. وقتی درسی رو تموم کنی یا نشانی بگیری، اینجا می‌بینی.</p>') +
      '<div class="fin-actions">' + (list.length ? '<button class="btn ghost" data-m="clear">پاک کردن همه</button>' : '') + '<button class="btn big" data-m="close">بستن</button></div></div>';
    list.forEach((n) => { n.r = 1; }); renderBell(); save();
    showModal(html, (v) => { if (v === 'clear') { S.notifs = []; save(); renderBell(); } return true; });
  }
  let remindT = 0;
  const remindAt = () => { const [h, m] = String(S.settings.remind || '20:00').split(':').map(Number); const d = new Date(); d.setHours(h || 0, m || 0, 0, 0); return d; };
  const goalDoneToday = () => S.daily.date === today() && S.daily.n >= S.goal;
  function fireReminder() {
    if (!S.settings.notify || S.lastRemind === today() || goalDoneToday()) return;
    S.lastRemind = today();
    const risk = S.streak.count > 0 && S.streak.last !== today();
    const text = risk ? 'یه درس کوتاه بخون تا ' + S.streak.count + ' روز پشت‌سرهمت قطع نشه' : 'وقت تمرین امروزه؛ یه درس ۱۰ دقیقه‌ای مونده';
    addNotif(text, '⏰', { system: true, tag: 'remind' });
    if (document.visibilityState === 'visible') toast(text);
  }
  function checkReminder() { if (S.settings.notify && new Date() >= remindAt()) fireReminder(); }
  function scheduleReminder() {
    clearTimeout(remindT); if (!S.settings.notify) return;
    const ms = remindAt() - new Date(); if (ms > 0 && ms < 2147483000) remindT = setTimeout(fireReminder, ms);
  }
  function exportXlsx(name, btn) {
    return busy('در حال ساخت فایل اکسل…', () => Xlsx.download(ws.sheet, name), 'فایل اکسل ساخته شد؛ توی دانلودها پیداش کن', 900, btn)
      .then(() => addNotif('فایل اکسل ساخته شد: ' + name, '📄')).catch(() => {});
  }
  let AC = null;
  function beep(type) {
    if (!S.settings.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const seq = type === 'ok' ? [[660, 0], [880, 0.09], [1175, 0.18]] : type === 'win' ? [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]] : [[220, 0], [180, 0.09]];
      seq.forEach(([f, t]) => {
        const o = AC.createOscillator(), g = AC.createGain(); o.type = type === 'bad' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, AC.currentTime + t); g.gain.exponentialRampToValueAtTime(0.14, AC.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + t + 0.2);
        o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + t); o.stop(AC.currentTime + t + 0.22);
      });
    } catch (e) { /* no audio */ }
  }
  const buzz = (ms) => { if (S.settings.haptic && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* */ } };
  function confetti(n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('#confetti'); const ctx = cv.getContext('2d'); const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.display = 'block';
    const cols = ['#c99a3b', '#e0b85c', '#b8416a', '#7a5a8c', '#f1e4d0'];
    const ps = Array.from({ length: n || 90 }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 140, y: innerHeight * 0.55, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 13 - 4, s: 5 + Math.random() * 6, c: rnd(cols), r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 }));
    let f = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height); f++;
      ps.forEach((p) => { p.vy += 0.38; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.scale(dpr, dpr); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - f / 95); ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); ctx.restore(); });
      if (f < 95) requestAnimationFrame(tick); else { ctx.clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none'; }
    })();
  }

  /* pop-up celebration card + flying XP */
  function celebrate(title, sub, big) {
    document.querySelectorAll('.cele').forEach((x) => x.remove());
    const el = document.createElement('div'); el.className = 'cele' + (big ? ' big' : '');
    el.innerHTML = '<div class="cele-card"><div class="cele-img"><svg viewBox="0 0 52 52" class="chk"><circle cx="26" cy="26" r="23" class="chk-c"/><path d="M15 27l8 8 15-17" class="chk-p"/></svg></div><div class="cele-txt"><b>' + title + '</b><small>' + sub + '</small></div></div>';
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), big ? 2200 : 1500); setTimeout(() => el.remove(), big ? 2600 : 1900);
  }
  function flyXp(n) {
    if (!n || !document.body.animate) return;
    const chip = document.querySelector('#chipXp').getBoundingClientRect(); const s = document.createElement('div'); s.className = 'xpfly'; s.textContent = '+' + n + ' ⭐';
    const x0 = innerWidth / 2, y0 = innerHeight * 0.55; s.style.left = x0 + 'px'; s.style.top = y0 + 'px'; document.body.appendChild(s);
    const dx = chip.left + chip.width / 2 - x0, dy = chip.top + chip.height / 2 - y0;
    s.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-30px) scale(1.25)', opacity: 1, offset: 0.25 }, { transform: 'translate(calc(-50% + ' + dx + 'px),' + dy + 'px) scale(.5)', opacity: 0.1 }], { duration: 950, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => s.remove();
  }
  const CHEERS = ['درسته!', 'عالی!', 'خیلی خوب!', 'بی‌نقص!', 'دقیقاً همینه'];
  const CHEERS_SUB = ['یه مهارت جدید به دستت اضافه شد', 'خوب داری پیش می‌ری', 'این رو از این به بعد بلدی', 'قدم بعدی آماده‌ست', 'همین روند عالیه'];

  /* ================= navigation ================= */
  const app = $('#app');
  let view = 'home';
  const TITLES = { home: 'اکسلِ خیاط‌ها', review: 'مرور و تمرین', cheat: 'برگه تقلب', me: 'پروفایل من', lesson: '', play: 'تمرین آزاد' };
  function trapBack() { if (!(history.state && history.state.app)) { try { history.pushState({ app: 1 }, ''); } catch (e) { /* ignore */ } } }
  function go(v, opts) {
    opts = opts || {};
    if ((v === 'lesson' || v === 'play') && view !== 'lesson' && view !== 'play') trapBack();
    if (view === 'lesson' && v !== 'lesson') leaveWorkspace();
    view = v;
    app.dataset.view = v === 'play' ? 'lesson' : v;
    app.dataset.mode = v === 'play' ? 'play' : v === 'lesson' ? 'lesson' : '';
    $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.go === (v === 'lesson' ? 'home' : v)));
    $('#topTitle').textContent = v === 'lesson' && opts.title ? opts.title : TITLES[v];
    $('#btnBack').style.visibility = v === 'lesson' || v === 'play' ? 'visible' : 'hidden';
    if (v === 'home') renderHome(); if (v === 'review') renderReview(); if (v === 'cheat') renderCheat(); if (v === 'me') renderMe();
    const vel = $({ home: '#viewHome', review: '#viewReview', cheat: '#viewCheat', me: '#viewMe' }[v] || '#viewHome'); if (vel) vel.scrollTop = 0;
    renderTop();
  }
  function renderTop() {
    renderBell();
    $('#chipStreak b').textContent = S.streak.count; $('#chipXp b').textContent = S.xp;
    document.documentElement.classList.toggle('big', !!S.settings.big);
  }
  $$('#tabbar button').forEach((b) => b.addEventListener('click', () => { const g = b.dataset.go; if (g === 'play') openPlayground(); else go(g); }));
  $('#btnBack').addEventListener('click', () => { if (view === 'play') go('me'); else go('home'); });

  /* ================= progress helpers ================= */
  const lessonDone = (id) => !!S.done[id];
  const stars = (id) => (S.done[id] ? S.done[id].stars : 0);
  function nextLesson() { return LESSONS.find((l) => !lessonDone(l.id)) || null; }
  function bumpDaily() {
    const t = today();
    if (S.daily.date !== t) S.daily = { date: t, n: 0 };
    S.daily.n++;
    const last = S.streak.last;
    if (last !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      S.streak.count = last === ys ? S.streak.count + 1 : 1; S.streak.last = t; S.streak.best = Math.max(S.streak.best, S.streak.count);
    }
  }
  const BADGES = [
    { id: 'first', i: '🌱', n: 'اولین درس', t: (s) => Object.keys(s.done).length >= 1 },
    { id: 'five', i: '🧵', n: '۵ درس تموم', t: (s) => Object.keys(s.done).length >= 5 },
    { id: 'ten', i: '✂️', n: '۱۰ درس تموم', t: (s) => Object.keys(s.done).length >= 10 },
    { id: 'twenty', i: '👗', n: '۲۰ درس تموم', t: (s) => Object.keys(s.done).length >= 20 },
    { id: 'streak3', i: '🔥', n: '۳ روز پشت‌سرهم', t: (s) => s.streak.best >= 3 },
    { id: 'streak7', i: '🏆', n: '۷ روز پشت‌سرهم', t: (s) => s.streak.best >= 7 },
    { id: 'perfect', i: '⭐', n: 'یه درس بدون اشتباه', t: (s) => Object.values(s.done).some((d) => d.stars === 3) },
    { id: 'xp500', i: '💎', n: '۵۰۰ امتیاز', t: (s) => s.xp >= 500 },
    { id: 'all', i: '👑', n: 'همه‌ی دوره', t: (s) => Object.keys(s.done).length >= LESSONS.length && LESSONS.length > 0 },
  ];
  const pendingBadges = [];
  function flushBadges() { const b = pendingBadges.shift(); if (!b) return; toast(b.i + ' نشان تازه: ' + b.n, 'ok'); if (pendingBadges.length) setTimeout(flushBadges, 2600); }
  function checkBadges() {
    BADGES.forEach((b) => { if (!S.badges[b.id] && b.t(S)) { S.badges[b.id] = today(); pendingBadges.push(b); addNotif('نشان تازه: ' + b.n, b.i, { system: true, tag: 'badge-' + b.id }); } });
  }

  /* ================= HOME ================= */
  function renderHome() {
    const el = $('#viewHome'); const nl = nextLesson(); const goalN = S.daily.date === today() ? S.daily.n : 0;
    const pct = Math.min(1, goalN / S.goal); const doneCount = Object.keys(S.done).length;
    let html = '<div class="home-hero"><img class="hero-img" src="img/hero.webp" alt="" draggable="false"><div class="hero-text"><div class="hello">سلام، خوش اومدی</div><h1>اکسل رو برای طراحی و تولید لباس یاد بگیر</h1><p>درس‌های کوتاه و قدم‌به‌قدم با داده‌های واقعی کار فشن.</p>';
    if (S.cur && byId(S.cur.id) && S.prog[S.cur.id]) html += '<button class="btn big" data-resume>ادامه‌ی «' + esc(byId(S.cur.id).title) + '» ›</button>';
    else if (nl) html += '<button class="btn big" data-open="' + nl.id + '">' + (doneCount ? 'درس بعدی' : 'شروع کنیم') + ': ' + esc(nl.title) + ' ›</button>';
    else html += '<div class="done-all">همه‌ی درس‌ها تموم شد. حالا برو سراغ تمرین آزاد.</div>';
    html += '</div><div class="goal"><svg viewBox="0 0 44 44" class="ring"><circle cx="22" cy="22" r="18" class="ring-bg"/><circle cx="22" cy="22" r="18" class="ring-fg" style="stroke-dasharray:' + (113.1 * pct) + ' 113.1"/></svg><div class="goal-n"><b>' + Math.min(goalN, S.goal) + '</b>/' + S.goal + '</div><small>هدف امروز</small></div></div>';
    if (window.__installEvt) html += '<button class="install" id="btnInstall">📲 نصب روی تبلت (مثل یه اپ)</button>';
    LEVELS.forEach((lv) => {
      const ds = lv.lessons.filter((l) => lessonDone(l.id)).length; const p = Math.round((ds / lv.lessons.length) * 100);
      html += '<section class="level" style="--lc:' + lv.color + '"><div class="level-head"><div class="level-ico"><img src="img/ic' + lv.id + '.webp" alt="" draggable="false"></div><div class="level-txt"><h2>مرحله ' + lv.id + ': ' + esc(lv.title) + '</h2><p>' + esc(lv.desc) + '</p></div><div class="level-pct">' + ds + '/' + lv.lessons.length + '</div></div><div class="bar"><i style="width:' + p + '%"></i></div><div class="lessons">';
      lv.lessons.forEach((l) => {
        const d = lessonDone(l.id); const cur = nl && nl.id === l.id;
        html += '<button class="lesson-card' + (d ? ' done' : '') + (cur ? ' next' : '') + '" data-open="' + l.id + '"><span class="lc-ico" dir="ltr">' + lv.id + '.' + (l.idx + 1) + '</span><span class="lc-body"><b>' + esc(l.title) + '</b><small>' + (l.minutes || 10) + ' دقیقه' + (d ? ' · ' + '★'.repeat(stars(l.id)) + '☆'.repeat(3 - stars(l.id)) : cur ? ' · بعدی' : '') + '</small></span><span class="lc-go">' + (d ? '✓' : '‹') + '</span></button>';
      });
      html += '</div></section>';
    });
    el.innerHTML = html;
    $$('[data-open]', el).forEach((b) => b.addEventListener('click', () => openLesson(b.dataset.open)));
    const rb = $('[data-resume]', el); if (rb) rb.addEventListener('click', () => openLesson(S.cur.id));
    const ib = $('#btnInstall', el); if (ib) ib.addEventListener('click', async () => { const e = window.__installEvt; window.__installEvt = null; e.prompt(); await e.userChoice; renderHome(); });
  }

  /* ================= WORKSPACE (shared by lesson + playground) ================= */
  const fInput = $('#fInput'), nameBox = $('#nameBox'), toolbarEl = $('#toolbar'), keyRow = $('#keyRow'), extras = $('#extras');
  let ws = null; // {mode, sheet, undo, redo, armed, lastIns, openTool, lesson...}
  let editing = false;
  const grid = new GridView($('#gridWrap'), {
    keepFocus: () => editing && fInput.value.trim()[0] === '=',
    tap: (a) => onTap(a),
    onSelect: () => afterSelect(),
    onDragEnd: (sel) => { if (editing && fInput.value[0] === '=') insertText(sel.includes(':') ? sel : sel); },
    canFill: () => !!(ws && ws.tools && ws.tools.has('fill')),
    onFill: (src, t) => doFill(src, t),
  });

  function newWorkspace(mode, sheet, tools) {
    ws = { mode, sheet, undo: [], redo: [], armed: false, lastIns: null, tools: new Set(tools), openTool: null, clip: ws ? ws.clip : null };
    grid.setSheet(sheet); grid.select('A1', 'A1', true);
    grid.focus = null; editing = false; fInput.value = ''; renderToolbar(); renderKeys(); renderExtras();
    afterSelect(true);
  }
  function leaveWorkspace() { if (ws && ws.mode === 'play') { S.play = ws.sheet.snapshot(); save(true); } if (ws && ws.mode === 'lesson') saveLessonProgress(true); fInput.blur(); }

  function pushUndo() { ws.undo.push(ws.sheet.snapshot()); if (ws.undo.length > 60) ws.undo.shift(); ws.redo = []; syncToolbarState(); }
  function undo() { if (!ws.undo.length) return; ws.redo.push(ws.sheet.snapshot()); ws.sheet.restore(ws.undo.pop()); changed(true); }
  function redo() { if (!ws.redo.length) return; ws.undo.push(ws.sheet.snapshot()); ws.sheet.restore(ws.redo.pop()); changed(true); }

  function changed(refreshInput) {
    grid.update(); if (refreshInput !== false) syncFbar(); renderExtras(); syncToolbarState();
    if (ws.mode === 'lesson') { lessonCheck(); saveLessonProgress(); } else { S.play = ws.sheet.snapshot(); save(); }
  }

  /* ---- formula bar ---- */
  function rawText(a) { const r = ws.sheet.raw(a); return r === '' ? '' : typeof r === 'boolean' ? (r ? 'TRUE' : 'FALSE') : String(r); }
  function syncFbar() {
    if (!ws) return;
    const a = grid.activeCell(); nameBox.textContent = grid.isSingle() ? a : grid.selStr();
    if (!editing) fInput.value = rawText(a);
    const raw = ws.sheet.raw(a); grid.setMarks(typeof raw === 'string' && raw[0] === '=' ? raw : '');
    renderErrorBox(a);
  }
  const ERR_HELP = {
    '#DIV/0!': 'تقسیم بر صفر! یه جایی عددی که بر اون تقسیم می‌کنی خالیه یا صفره.',
    '#NAME?': 'اکسل یه اسم رو نشناخت. اسم تابع رو اشتباه نوشتی یا متن رو بین گیومه نذاشتی.',
    '#VALUE!': 'یه متن وسط محاسبه‌ی عددی افتاده. سلول‌هایی که استفاده کردی رو چک کن.',
    '#REF!': 'آدرس سلول درست نیست یا جابه‌جا شده.',
    '#N/A': 'چیزی که دنبالش بودی توی جدول پیدا نشد. املای اسم رو چک کن.',
    '#CIRC!': 'دور باطل! فرمول به خودش (یا به چیزی که به خودش برمی‌گرده) وصله.',
    '#NUM!': 'عدد نامعتبر برای این تابع.',
  };
  function renderErrorBox(a) {
    let box = $('#errBox'); const v = ws.sheet.value(a);
    if (!box) { box = document.createElement('div'); box.id = 'errBox'; box.className = 'errbox'; $('.fbar').after(box); }
    if (E.isErr(v)) { box.innerHTML = '🧐 <b>' + esc(v.err) + '</b> ' + esc(ERR_HELP[v.err] || ''); box.classList.add('on'); } else box.classList.remove('on');
  }
  function startEdit() { if (!ws) return; editing = true; fInput.focus({ preventScroll: true }); }
  function cancelEdit() { editing = false; fInput.blur(); fInput.value = rawText(grid.activeCell()); ws.lastIns = null; ws.armed = false; syncToolbarState(); grid.setMarks(''); syncFbar(); }
  function commitEdit(move) {
    const a = grid.activeCell(); const text = fInput.value;
    if (text === rawText(a) && !editing) return true;
    pushUndo(); const r = ws.sheet.setInput(a, text);
    if (!r.ok) { ws.undo.pop(); shake(); toast(r.error, 'bad'); buzz(30); beep('bad'); return false; }
    editing = false; ws.lastIns = null; ws.armed = false; fInput.blur();
    changed(false);
    if (move !== false) grid.move(1, 0); else grid.select(a, a, true);
    syncFbar(); syncToolbarState();
    return true;
  }
  function shake() { const f = $('.fbar'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
  fInput.addEventListener('focus', () => { editing = true; });
  fInput.addEventListener('input', () => { editing = true; const v = fInput.value; grid.setMarks(v[0] === '=' ? v : ''); });
  fInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commitEdit(); } else if (e.key === 'Escape') cancelEdit(); });
  fInput.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== fInput && editing && !ws.keepOpen) { /* keep text; user may press ✓ */ } }, 0); });
  $('#fOk').addEventListener('click', () => commitEdit());
  $('#fNo').addEventListener('click', () => cancelEdit());
  // keep keyboard open while pressing ✓ ✕ keys
  ['#fOk', '#fNo'].forEach((s) => $(s).addEventListener('mousedown', (e) => e.preventDefault()));

  function insertText(txt) {
    const v = fInput.value; const s = fInput.selectionStart == null ? v.length : fInput.selectionStart; const e2 = fInput.selectionEnd == null ? s : fInput.selectionEnd;
    fInput.value = v.slice(0, s) + txt + v.slice(e2); const p = s + txt.length;
    fInput.focus({ preventScroll: true }); try { fInput.setSelectionRange(p, p); } catch (x) { /* */ }
    editing = true; grid.setMarks(fInput.value[0] === '=' ? fInput.value : '');
    return { pos: s, len: txt.length };
  }
  function replaceSlice(pos, len, txt) {
    const v = fInput.value; fInput.value = v.slice(0, pos) + txt + v.slice(pos + len); const p = pos + txt.length;
    fInput.focus({ preventScroll: true }); try { fInput.setSelectionRange(p, p); } catch (x) { /* */ }
    grid.setMarks(fInput.value[0] === '=' ? fInput.value : ''); return { pos, len: txt.length };
  }

  function onTap(a) {
    if (!ws) return false;
    const v = fInput.value; const formula = editing && v.trim()[0] === '=';
    const caret = fInput.selectionStart == null ? v.length : fInput.selectionStart;
    const active = grid.activeCell();
    if (formula) {
      const li = ws.lastIns;
      const lastOk = li && v.slice(li.pos, li.pos + li.len) && caret === li.pos + li.len;
      if (ws.armed) {
        if (lastOk) { const first = v.slice(li.pos, li.pos + li.len).split(':')[0]; ws.lastIns = replaceSlice(li.pos, li.len, first + ':' + a); ws.armed = false; syncToolbarState(); return true; }
        ws.lastIns = insertText(a); return true;
      }
      if (/[=+\-*/^(,&<>:;]\s*$/.test(v.slice(0, caret))) { ws.lastIns = insertText(a); return true; }
      if (lastOk) { ws.lastIns = replaceSlice(li.pos, li.len, a); return true; }
      if (!commitEdit(false)) return true; // bad formula: stay
      grid.select(a); return true;
    }
    if (editing) { if (!commitEdit(false)) return true; grid.select(a); return true; }
    if (ws.armed) { grid.select(active, a); ws.armed = false; syncToolbarState(); return true; }
    if (grid.isSingle() && a === active) { startEdit(); return true; }
    return false;
  }
  function afterSelect(init) {
    if (!ws) return;
    if (editing) { editing = false; fInput.blur(); }
    ws.lastIns = null; syncFbar(); syncToolbarState();
    if (!init && ws.mode === 'lesson') lessonCheck();
  }

  /* ---- keyboard helper row ---- */
  function renderKeys(fns) {
    const keys = ['=', '+', '-', '*', '/', '(', ')', ':', ',', '"', '$', '%', '&', '>', '<'];
    const label = { '*': '×', '/': '÷', '-': '−' };
    let h = keys.map((k) => '<button class="k" data-k="' + esc(k) + '">' + (label[k] || k) + '</button>').join('');
    (fns || []).forEach((f) => { h += '<button class="k fn" data-k="' + f + '(">' + f + '</button>'; });
    keyRow.innerHTML = h;
  }
  keyRow.addEventListener('mousedown', (e) => e.preventDefault());
  keyRow.addEventListener('click', (e) => {
    const b = e.target.closest('.k'); if (!b || !ws) return;
    if (!editing) { // start fresh typing in the active cell
      editing = true; if (b.dataset.k !== '=' && fInput.value === '' ) { /* allow raw typing */ }
      if (fInput.value && !/^[=+\-*/]/.test(b.dataset.k)) fInput.value = '';
    }
    ws.lastIns = null; insertText(b.dataset.k);
  });

  /* ---- toolbar ---- */
  const COLORS = ['#ffd6e7', '#ffe8b3', '#d4f3dd', '#cfe8ff', '#e6d9ff', '#e9e9ee'];
  function toolDefs() {
    const t = ws.tools; const d = [];
    d.push({ id: 'undo', ico: '↶', tip: 'برگردون' }, { id: 'redo', ico: '↷', tip: 'دوباره' });
    d.push({ id: 'range', ico: '⛓', tip: 'محدوده' });
    d.push({ id: 'clear', ico: '🧹', tip: 'پاک کن' });
    if (t.has('fmt')) d.push({ id: 'bold', ico: '<b>B</b>', tip: 'ضخیم' }, { id: 'bg', ico: '🎨', tip: 'رنگ' }, { id: 'bd', ico: '▦', tip: 'کادر' }, { id: 'fmt', ico: '1,000', tip: 'قالب عدد', cls: 'wide' }, { id: 'al', ico: '≡', tip: 'تراز' });
    if (t.has('fill')) d.push({ id: 'copy', ico: '⧉', tip: 'کپی' }, { id: 'paste', ico: '📋', tip: 'چسباندن' }, { id: 'filld', ico: '⤓', tip: 'پر کردن پایین' }, { id: 'fillr', ico: '⤒', tip: 'پر کردن راست', rot: 1 });
    if (t.has('sum')) d.push({ id: 'sum', ico: 'Σ', tip: 'جمع خودکار' });
    if (t.has('sort')) d.push({ id: 'tsort', ico: '⇅', tip: 'مرتب‌سازی', tool: 1 });
    if (t.has('filter')) d.push({ id: 'tfilter', ico: '⏷', tip: 'فیلتر', tool: 1 });
    if (t.has('cf')) d.push({ id: 'tcf', ico: '🌈', tip: 'رنگ شرطی', tool: 1 });
    if (t.has('chart')) d.push({ id: 'tchart', ico: '📊', tip: 'نمودار', tool: 1 });
    if (t.has('pivot')) d.push({ id: 'tpivot', ico: '🧮', tip: 'پیوت', tool: 1 });
    return d;
  }
  function renderToolbar() {
    toolbarEl.innerHTML = toolDefs().map((d) => '<button class="tb' + (d.cls ? ' ' + d.cls : '') + '" data-t="' + d.id + '" aria-label="' + d.tip + '" title="' + d.tip + '"><span class="ti">' + d.ico + '</span><small>' + d.tip + '</small></button>').join('') ;
    syncToolbarState();
  }
  function syncToolbarState() {
    if (!ws) return;
    const st = ws.sheet.style(grid.activeCell());
    $$('.tb', toolbarEl).forEach((b) => {
      const id = b.dataset.t;
      b.classList.toggle('on', (id === 'range' && ws.armed) || (id === 'bold' && !!st.b) || (id === 'bd' && !!st.bd) || (id === 'bg' && !!st.bg) || (id === 'tsort' && ws.openTool === 'sort') || (id === 'tfilter' && ws.openTool === 'filter') || (id === 'tcf' && ws.openTool === 'cf') || (id === 'tchart' && ws.openTool === 'chart') || (id === 'tpivot' && ws.openTool === 'pivot'));
      if (id === 'undo') b.disabled = !ws.undo.length; if (id === 'redo') b.disabled = !ws.redo.length;
      if (id === 'paste') b.disabled = !ws.clip;
    });
    grid.placeHandle();
  }
  function applyStyle(patch, toggleKey) {
    pushUndo(); const cells = grid.cellsInSel();
    let p = patch;
    if (toggleKey) { const allOn = cells.every((a) => ws.sheet.style(a)[toggleKey]); p = { [toggleKey]: allOn ? null : patch[toggleKey] }; }
    cells.forEach((a) => ws.sheet.setStyle(a, p)); changed(false); syncFbar();
  }
  function closePop() { const p = $('#pop'); if (p) p.hidden = true; }
  function showPop(btn, html, onPick) {
    const p = $('#pop'); p.innerHTML = html; p.hidden = false;
    const br = btn.getBoundingClientRect(), tr = $('.tbwrap').getBoundingClientRect();
    p.style.top = (br.bottom - tr.top + 6) + 'px';
    const w = p.offsetWidth; let left = br.left - tr.left + br.width / 2 - w / 2; left = Math.max(4, Math.min(left, tr.width - w - 4)); p.style.left = left + 'px';
    p.onclick = (e) => { const it = e.target.closest('[data-v]'); if (!it) return; onPick(it.dataset.v); closePop(); };
    p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
  }
  document.addEventListener('pointerdown', (e) => { const p = $('#pop'); if (p && !p.hidden && !e.target.closest('#pop') && !e.target.closest('.tb')) closePop(); });
  toolbarEl.addEventListener('mousedown', (e) => { if (e.target.closest('.tb')) e.preventDefault(); });
  toolbarEl.addEventListener('click', (e) => {
    const b = e.target.closest('.tb'); if (!b || !ws || b.disabled) return; const id = b.dataset.t;
    const wasEditing = editing;
    if (wasEditing && !['range'].includes(id)) { if (!commitEdit(false)) return; }
    switch (id) {
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'range': ws.armed = !ws.armed; if (ws.armed) toast('حالا سلول آخر محدوده رو لمس کن'); syncToolbarState(); break;
      case 'clear': pushUndo(); grid.cellsInSel().forEach((a) => ws.sheet.setRaw(a, '')); changed(); break;
      case 'bold': applyStyle({ b: 1 }, 'b'); break;
      case 'bd': applyStyle({ bd: 1 }, 'bd'); break;
      case 'bg': showPop(b, '<div class="swatches">' + COLORS.map((c) => '<button data-v="' + c + '" style="background:' + c + '" aria-label="رنگ"></button>').join('') + '<button data-v="none" class="nobg">✕</button></div>', (v) => applyStyle({ bg: v === 'none' ? null : v })); break;
      case 'fmt': showPop(b, '<div class="menu"><button data-v="">عادی</button><button data-v="sep">هزارگان ۱٫۰۰۰</button><button data-v="pct">درصد %</button><button data-v="dec2">دو رقم اعشار</button><button data-v="toman">تومان</button></div>', (v) => applyStyle({ fmt: v || null })); break;
      case 'al': showPop(b, '<div class="menu"><button data-v="l">چپ</button><button data-v="c">وسط</button><button data-v="r">راست</button></div>', (v) => applyStyle({ al: v })); break;
      case 'copy': doCopy(); break;
      case 'paste': doPaste(); break;
      case 'filld': fillSel('down'); break;
      case 'fillr': fillSel('right'); break;
      case 'sum': autoSum(); break;
      case 'tsort': case 'tfilter': case 'tcf': case 'tchart': case 'tpivot': {
        const name = id.slice(1); ws.openTool = ws.openTool === name ? null : name; renderExtras(); syncToolbarState(); break;
      }
    }
  });

  /* ---- editing actions ---- */
  function doCopy() {
    const s = grid.sel; const cells = []; for (let r = s.r1; r <= s.r2; r++) { const row = []; for (let c = s.c1; c <= s.c2; c++) { const x = ws.sheet.cell(E.addr(c, r)); row.push(x ? JSON.parse(JSON.stringify(x)) : null); } cells.push(row); }
    ws.clip = { cells, r: s.r1, c: s.c1 }; syncToolbarState(); toast('کپی شد. یه سلول انتخاب کن و «چسباندن» رو بزن.');
  }
  function doPaste() {
    if (!ws.clip) return; pushUndo(); const k = ws.clip; const t = E.parseAddr(grid.activeCell());
    k.cells.forEach((row, ri) => row.forEach((cell, ci) => {
      const a = E.addr(t.c + ci, t.r + ri); if (t.c + ci > ws.sheet.cols || t.r + ri > ws.sheet.rows) return;
      if (!cell) { delete ws.sheet.cells[a]; return; }
      const cp = JSON.parse(JSON.stringify(cell)); if (typeof cp.raw === 'string' && cp.raw[0] === '=') cp.raw = E.shiftFormula(cp.raw, t.r + ri - (k.r + ri), t.c + ci - (k.c + ci));
      ws.sheet.cells[a] = cp;
    }));
    ws.sheet.invalidate(); changed(); grid.select(E.addr(t.c, t.r), E.addr(t.c + k.cells[0].length - 1, t.r + k.cells.length - 1));
  }
  function fillSel(dir) {
    const s = grid.sel; pushUndo();
    if (grid.isSingle()) { const t = E.parseAddr(grid.activeCell()); const to = dir === 'down' ? E.addr(t.c, t.r + 1) : E.addr(t.c + 1, t.r); if (t.r + (dir === 'down' ? 1 : 0) <= ws.sheet.rows && t.c + (dir === 'right' ? 1 : 0) <= ws.sheet.cols) ws.sheet.copyCell(grid.activeCell(), to); grid.select(grid.activeCell(), to); }
    else if (dir === 'down') { for (let c = s.c1; c <= s.c2; c++) for (let r = s.r1 + 1; r <= s.r2; r++) ws.sheet.copyCell(E.addr(c, s.r1), E.addr(c, r)); }
    else { for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1 + 1; c <= s.c2; c++) ws.sheet.copyCell(E.addr(s.c1, r), E.addr(c, r)); }
    changed(); syncFbar(); buzz(8);
  }
  function doFill(src, t) {
    const vertical = Math.abs(t.r - src.r2) >= Math.abs(t.c - src.c2); pushUndo();
    if (vertical && t.r > src.r2) { const n = src.r2 - src.r1 + 1; for (let r = src.r2 + 1; r <= Math.min(t.r, ws.sheet.rows); r++) for (let c = src.c1; c <= src.c2; c++) ws.sheet.copyCell(E.addr(c, src.r1 + ((r - src.r2 - 1) % n)), E.addr(c, r)); grid.select(E.addr(src.c1, src.r1), E.addr(src.c2, Math.min(t.r, ws.sheet.rows))); }
    else if (!vertical && t.c > src.c2) { const n = src.c2 - src.c1 + 1; for (let c = src.c2 + 1; c <= Math.min(t.c, ws.sheet.cols); c++) for (let r = src.r1; r <= src.r2; r++) ws.sheet.copyCell(E.addr(src.c1 + ((c - src.c2 - 1) % n), r), E.addr(c, r)); grid.select(E.addr(src.c1, src.r1), E.addr(Math.min(t.c, ws.sheet.cols), src.r2)); }
    else ws.undo.pop();
    changed(); buzz(8);
  }
  function autoSum() {
    const sh = ws.sheet; const t = E.parseAddr(grid.activeCell());
    const isNum = (c, r) => typeof sh.value(E.addr(c, r)) === 'number';
    let up = 0; while (t.r - up - 1 >= 1 && isNum(t.c, t.r - up - 1)) up++;
    let formula = '';
    if (up > 0) formula = '=SUM(' + E.addr(t.c, t.r - up) + ':' + E.addr(t.c, t.r - 1) + ')';
    else { let left = 0; while (t.c - left - 1 >= 1 && isNum(t.c - left - 1, t.r)) left++; if (left > 0) formula = '=SUM(' + E.addr(t.c - left, t.r) + ':' + E.addr(t.c - 1, t.r) + ')'; }
    if (!formula) { fInput.value = '=SUM('; startEdit(); try { fInput.setSelectionRange(5, 5); } catch (x) { /* */ } return; }
    fInput.value = formula; editing = true; commitEdit(false); toast('Σ جمع خودکار: ' + formula);
  }

  /* ---- extras: charts + tools ---- */
  function renderExtras() {
    if (!ws) return; const sh = ws.sheet; let html = '';
    sh.charts.forEach((ch, i) => { html += '<div class="chart-card">' + Tools.chartSvg(sh, ch) + '<button class="x" data-delchart="' + i + '" aria-label="حذف نمودار">✕</button></div>'; });
    html += '<div id="toolPanel"></div>';
    extras.innerHTML = html; extras.classList.toggle('has', !!sh.charts.length || !!ws.openTool);
    $$('[data-delchart]', extras).forEach((b) => b.addEventListener('click', () => { pushUndo(); sh.charts.splice(+b.dataset.delchart, 1); changed(false); }));
    if (ws.openTool) {
      const pn = $('#toolPanel');
      Tools[ws.openTool]({ el: pn, sheet: sh, sel: () => grid.activeCell(), before: pushUndo, changed: () => { changed(false); }, toast, pivotAt: sh.pivotAt, pre: ws.step && ws.step.pre });
    }
  }

  /* ---- keyboard (desktop) ---- */
  document.addEventListener('keydown', (e) => {
    if (!ws || (view !== 'lesson' && view !== 'play')) return;
    const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if ($('#modal') && !$('#modal').hidden) return;
    const k = e.key;
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') { e.preventDefault(); undo(); } else if (k === 'y') { e.preventDefault(); redo(); } else if (k === 'c') { e.preventDefault(); doCopy(); } else if (k === 'v') { e.preventDefault(); doPaste(); } else if (k === 'd') { e.preventDefault(); fillSel('down'); } else if (k === 'b') { e.preventDefault(); applyStyle({ b: 1 }, 'b'); }
      return;
    }
    const m = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0] }[k];
    if (m) { e.preventDefault(); grid.move(m[0], m[1], e.shiftKey); return; }
    if (k === 'Tab') { e.preventDefault(); grid.move(0, e.shiftKey ? -1 : 1); return; }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); pushUndo(); grid.cellsInSel().forEach((a) => ws.sheet.setRaw(a, '')); changed(); return; }
    if (k === 'F2') { e.preventDefault(); startEdit(); return; }
    if (k.length === 1) { fInput.value = ''; startEdit(); }
  });

  /* ================= LESSON RUNNER ================= */
  let run = null;
  const stepKey = () => run.lesson.id + ':' + run.i;
  function toolsFor(lesson) {
    const set = new Set(); const o = order(lesson.id);
    Object.entries(TOOL_UNLOCK).forEach(([t, id]) => { if (order(id) >= 0 && o >= order(id)) set.add(t); });
    (lesson.tools || []).forEach((t) => set.add(t));
    return set;
  }
  function buildSheet(lesson) { return E.Sheet.from(lesson.data); }

  function openLesson(id) {
    const lesson = byId(id); if (!lesson) return;
    const p = S.prog && S.prog[id];
    run = { lesson, i: 0, solved: false, hint: 0, mistakes: 0, stepMistakes: 0, finished: false, done: new Set(), visited: new Set() };
    const sheet = buildSheet(lesson);
    if (p) {
      run.i = Math.min(p.i, lesson.steps.length - 1); if (p.snap) sheet.restore(p.snap); run.mistakes = p.mistakes || 0;
      (p.done || []).forEach((x) => run.done.add(x)); for (let k = 0; k <= run.i; k++) run.visited.add(k); // their data is already in the snapshot
    }
    S.cur = { id };
    go('lesson', { title: lesson.emoji + ' ' + lesson.title });
    newWorkspace('lesson', sheet, toolsFor(lesson));
    ws.lesson = lesson; renderStep(true);
    save();
  }
  function saveLessonProgress(now) {
    if (!run || run.finished || !ws || ws.mode !== 'lesson') return;
    S.prog = S.prog || {}; S.prog[run.lesson.id] = { i: run.i, snap: ws.sheet.snapshot(), mistakes: run.mistakes, done: [...run.done] }; S.cur = { id: run.lesson.id }; save(now);
  }
  const step = () => run.lesson.steps[run.i];

  function dotsHtml() {
    const n = run.lesson.steps.length; let h = '';
    for (let i = 0; i < n; i++) h += '<i class="' + (i < run.i ? 'd' : i === run.i ? 'c' : '') + '"></i>';
    return h;
  }
  function renderStep(first) {
    const st = step(); run.solved = false; run.hint = 0; run.stepMistakes = 0; run.answered = false;
    $('#stepDots').innerHTML = dotsHtml();
    ws.step = st; ws.armed = false; ws.openTool = st.tool || (ws.openTool && st.k === 'do' ? ws.openTool : null);
    const firstVisit = !run.visited.has(run.i); run.visited.add(run.i);
    ws.undo = []; ws.redo = []; // undo never crosses a step boundary, so it cannot remove data a step added
    if (firstVisit && st.add) { applyAdd(st.add); }
    if (firstVisit && st.reset) { ws.sheet.restore(buildSheet({ ...run.lesson.data, ...st.reset }).snapshot()); }
    if (firstVisit && st.sel) { grid.select(st.sel.split(':')[0], st.sel.split(':')[1] || st.sel.split(':')[0]); } else if (first || (firstVisit && (st.add || st.reset))) { grid.select('A1', 'A1', true); }
    ws.sheet.invalidate(); grid.setSheet(ws.sheet); grid.select(grid.sel.c1 ? E.addr(grid.anchor.c, grid.anchor.r) : 'A1', E.addr(grid.sel.c2, grid.sel.r2), true);
    renderKeys(st.fns); renderToolbar(); renderExtras(); syncFbar();
    const body = $('#coachBody'); const foot = $('#coachFoot');
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    let h = '';
    if (st.k !== 'do' || st.say) {
      h += '<div class="say"><div class="mascot" aria-hidden="true">' + MASCOT + '</div><div class="bubble">';
      if (st.title) h += '<h3>' + st.title + '</h3>';
      if (st.k === 'quiz') h += '<p class="q">' + bidiFix(st.q) + '</p>'; else h += bidiFix(st.say || '');
      h += '</div></div>';
    }
    if (st.k === 'do') h += '<div class="task"><span class="tag">تمرین</span>' + bidiFix(st.task) + '</div>';
    if (st.k === 'quiz') h += '<div class="opts">' + st.opts.map((o, i) => '<button class="opt" data-i="' + i + '">' + bidiFix(o) + '</button>').join('') + '</div>';
    h += '<div class="fb" id="fb" aria-live="polite"></div>';
    body.innerHTML = h;
    $$('.opt', body).forEach((b) => b.addEventListener('click', () => answerQuiz(b)));
    renderFoot();
    const cb = $('#coach'); cb.scrollTop = 0; body.scrollTop = 0;
    if (run.done.has(run.i) && st.k !== 'read') restoreSolvedUI(st); else if (st.k === 'do') lessonCheck(true);
    saveLessonProgress();
  }
  /** coming back to a step that was already solved: show it solved, no second XP */
  function restoreSolvedUI(st) {
    run.solved = true;
    if (st.k === 'do') { setNextEnabled(true); const cb = $('#bCheck'); if (cb) cb.disabled = true; setFb('این قدم رو قبلاً درست انجام دادی.', 'ok'); }
    else if (st.k === 'quiz') { run.answered = true; $$('.opt', $('#coachBody')).forEach((b, i) => { b.disabled = true; if (i === st.a) b.classList.add('right'); }); setNextEnabled(true); setFb(st.why || '', 'ok'); }
  }
  function applyAdd(add) {
    const sh = ws.sheet;
    if (add.rows) sh.rows = Math.max(sh.rows, add.rows); if (add.cols) sh.cols = Math.max(sh.cols, add.cols);
    Object.entries(add.cells || {}).forEach(([a, v]) => sh.setRaw(a, v)); Object.entries(add.styles || {}).forEach(([a, s]) => sh.setStyle(a, s));
    if (add.colW) Object.assign(sh.colW, add.colW);
  }
  function renderFoot() {
    const st = step(); const foot = $('#coachFoot'); const last = run.i === run.lesson.steps.length - 1;
    let h = '';
    if (run.i > 0) h += '<button class="btn ghost sm" id="bPrev" aria-label="قبلی">›</button>';
    if (st.k === 'read') h += '<button class="btn grow" id="bNext">' + (last ? 'تموم شد 🎉' : 'بعدی ‹') + '</button>';
    else if (st.k === 'do') {
      h += '<button class="btn ghost" id="bHint">💡 راهنما</button><button class="btn" id="bCheck">✓ بررسی</button><button class="btn grow next" id="bNext" disabled>' + (last ? 'تموم شد 🎉' : 'بعدی ‹') + '</button>';
    } else h += '<button class="btn grow next" id="bNext" disabled>' + (last ? 'تموم شد 🎉' : 'بعدی ‹') + '</button>';
    foot.innerHTML = h;
    const n = $('#bNext'); if (n) n.addEventListener('click', nextStep);
    const p = $('#bPrev'); if (p) p.addEventListener('click', prevStep);
    const hb = $('#bHint'); if (hb) hb.addEventListener('click', showHint);
    const cb = $('#bCheck'); if (cb) cb.addEventListener('click', () => lessonCheck(false, true));
  }
  function setNextEnabled(on) { const n = $('#bNext'); if (n) { n.disabled = !on; n.classList.toggle('ready', on); } }
  function setFb(html, kind) { const f = $('#fb'); if (!f) return; f.className = 'fb ' + (kind || '') + (html ? ' on' : ''); f.innerHTML = bidiFix(html); }
  const PRAISE = ['درسته!', 'عالیه!', 'دقیقاً همینه.', 'خیلی خوب!', 'بی‌نقص!', 'کارت درست بود.'];
  const NEAR = ['تقریباً درسته.', 'یه قدم مونده.', 'دوباره امتحان کن.', 'نزدیکی.'];

  function lessonCheck(silentInit, explicit) {
    if (!run || !ws || ws.mode !== 'lesson') return;
    const st = step(); if (st.k !== 'do' || run.solved) return;
    const res = C.runChecks(ws.sheet, st.checks, { sel: grid.selStr() });
    const ok = res.every((r) => r.ok);
    if (ok) {
      if (silentInit) return;
      run.solved = true; run.done.add(run.i); setNextEnabled(true); stepDone(run.stepMistakes === 0 && run.hint === 0 ? 10 : 5);
      const ok2 = $('#bCheck'); if (ok2) ok2.disabled = true;
      setFb('<b>' + rnd(PRAISE) + '</b>' + (st.after ? ' ' + st.after : ''), 'ok'); beep('ok'); buzz(18); confetti(36); celebrate(rnd(CHEERS), rnd(CHEERS_SUB)); flyXp(run.stepMistakes === 0 && run.hint === 0 ? 10 : 5);
    } else if (explicit) {
      run.stepMistakes++; run.mistakes++; const k = stepKey(); S.mistakes[k] = (S.mistakes[k] || 0) + 1; save();
      const bad = res.find((r) => !r.ok); setFb('<b>' + rnd(NEAR) + '</b> ' + esc(bad.msg), 'bad'); beep('bad'); buzz(40);
      if (run.stepMistakes >= 2 && !run.hint) setFb('<b>' + rnd(NEAR) + '</b> ' + esc(bad.msg) + '<br><small>اگه گیر کردی دکمه 💡 راهنما رو بزن.</small>', 'bad');
    }
  }
  function stepDone(xp) { S.xp += xp; S.stepsDone++; renderTop(); save(); const c = $('#chipXp'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  function showHint() {
    const st = step(); if (run.solved) return;
    if (run.hint === 0) { run.hint = 1; setFb('💡 ' + esc(st.hint || 'یه بار دیگه به متن تمرین نگاه کن.') + (st.solution ? '<br><button class="btn sm ghost" id="bShow">جوابش رو نشونم بده</button>' : ''), 'hint'); const s = $('#bShow'); if (s) s.addEventListener('click', showSolution); }
    else showSolution();
  }
  function showSolution() {
    const st = step(); if (!st.solution || run.solved) return;
    pushUndo(); run.hint = 2; run.mistakes++; C.applySolution(ws.sheet, st.solution, {}); ws.sheet.invalidate();
    if (st.solution.sel) grid.select(st.solution.sel); changed(); syncFbar();
    run.solved = true; run.done.add(run.i); setNextEnabled(true); const cb = $('#bCheck'); if (cb) cb.disabled = true; stepDone(2);
    setFb('این جواب بود. نگاه کن و بفهم چرا، بعد بریم سراغ بعدی.' + (st.after ? '<br>' + st.after : ''), 'hint');
  }
  function answerQuiz(btn) {
    const st = step(); if (run.answered) return; const i = +btn.dataset.i;
    if (i === st.a) {
      run.answered = true; run.solved = true; run.done.add(run.i); btn.classList.add('right'); $$('.opt', $('#coachBody')).forEach((b) => { b.disabled = true; });
      setFb('<b>' + rnd(PRAISE) + '</b> ' + (st.why || ''), 'ok'); setNextEnabled(true); stepDone(run.stepMistakes ? 3 : 10); beep('ok'); buzz(18); confetti(24); celebrate(rnd(CHEERS), rnd(CHEERS_SUB)); flyXp(run.stepMistakes ? 3 : 10);
    } else {
      btn.classList.add('wrong'); btn.disabled = true; run.stepMistakes++; run.mistakes++; const k = stepKey(); S.mistakes[k] = (S.mistakes[k] || 0) + 1; save();
      setFb('<b>' + rnd(NEAR) + '</b> یکی دیگه رو امتحان کن.', 'bad'); beep('bad'); buzz(40);
    }
  }
  function prevStep() { if (run.i > 0) { run.i--; renderStep(); } }
  function nextStep() {
    const st = step(); if (st.k !== 'read' && !run.solved) return;
    if (run.i < run.lesson.steps.length - 1) { run.i++; renderStep(); } else finishLesson();
  }
  function finishLesson() {
    run.finished = true; const l = run.lesson; const m = run.mistakes;
    const st = m === 0 ? 3 : m <= 3 ? 2 : 1; const prev = S.done[l.id];
    const first = !prev; S.done[l.id] = { stars: Math.max(st, prev ? prev.stars : 0), at: today() };
    const bonus = first ? 30 : 8; S.xp += bonus;
    if (first) bumpDaily(); else if (S.daily.date !== today()) { S.daily = { date: today(), n: 0 }; }
    if (S.prog) delete S.prog[l.id]; S.cur = null; checkBadges(); save(true); renderTop();
    const nl = nextLesson(); const lvDone = l.level.lessons.every((x) => lessonDone(x.id));
    beep('win'); buzz([30, 40, 30]); confetti(140);
    const goalDone = S.daily.n >= S.goal;
    addNotif('درس «' + l.title + '» تموم شد ' + '★'.repeat(st), '✅');
    if (lvDone) addNotif('مرحله‌ی «' + l.level.title + '» کامل شد', '🎊', { system: true, tag: 'level-' + l.level.id });
    if (goalDone && first) addNotif('هدف امروزت انجام شد', '🔥', { system: true, tag: 'goal' });
    showModal('<div class="fin"><div class="fin-img"><img src="img/award.webp" alt="" draggable="false"></div><div class="fin-stars">' + [1, 2, 3].map((i) => '<span class="' + (i <= st ? 'on' : '') + '" style="--d:' + i * 0.18 + 's">★</span>').join('') + '</div><h2>' + (st === 3 ? 'بی‌نقص بود!' : 'درس تموم شد!') + '</h2><p>«' + esc(l.title) + '» رو یاد گرفتی. <b>+' + bonus + '</b> امتیاز' + (m ? ' · ' + m + ' اشتباه' : ' · بدون اشتباه') + '</p>' +
      (lvDone ? '<div class="note ok">🎊 کل مرحله‌ی «' + esc(l.level.title) + '» رو تموم کردی!</div>' : '') + (goalDone ? '<div class="note">🔥 هدف امروزت انجام شد.</div>' : '') +
      '<div class="fin-actions"><button class="btn big" data-m="next">' + (nl ? 'درس بعدی ›' : 'برگشت به مسیر') + '</button><button class="btn ghost" data-m="xlsx">⬇️ فایل اکسل این درس</button><button class="btn ghost" data-m="home">مسیر</button></div></div>',
    (v) => { if (v === 'xlsx') { exportXlsx('excel-fashion-' + l.id + '.xlsx'); return false; } if (v === 'next' && nl) openLesson(nl.id); else go('home'); return true; });
  }

  /* ================= modal ================= */
  function showModal(html, onPick) {
    trapBack();
    document.querySelectorAll('.cele').forEach((x) => x.remove()); const m = $('#modal'); m.hidden = false; m.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' + html + '</div>';
    requestAnimationFrame(() => m.classList.add('on'));
    m.onclick = (e) => {
      const b = e.target.closest('[data-m]');
      if (b) { const keep = onPick && onPick(b.dataset.m) === false; if (!keep) closeModal(); } else if (e.target === m) closeModal();
    };
  }
  function closeModal() { const m = $('#modal'); m.classList.remove('on'); setTimeout(() => { m.hidden = true; m.innerHTML = ''; flushBadges(); }, 220); }

  /* ================= PLAYGROUND ================= */
  const PLAY_SETS = {
    blank: { n: 'برگه خالی', d: { rows: 24, cols: 8, colW: { A: 130 }, cells: {} } },
    sales: { n: 'فروش فروشگاه', d: { rows: 20, cols: 7, colW: { A: 130, B: 100 }, cells: { A1: 'محصول', B1: 'دسته', C1: 'قیمت', D1: 'تعداد', E1: 'جمع', A2: 'کت پشمی', B2: 'کت', C2: 4200000, D2: 12, A3: 'مانتو کتان', B3: 'مانتو', C3: 2100000, D3: 30, A4: 'شلوار جین', B4: 'شلوار', C4: 1450000, D4: 45, A5: 'شومیز ابریشم', B5: 'شومیز', C5: 1750000, D5: 22, A6: 'پالتو چرم', B6: 'کت', C6: 9800000, D6: 5, A7: 'شلوار پارچه‌ای', B7: 'شلوار', C7: 1250000, D7: 38, A8: 'مانتو لینن', B8: 'مانتو', C8: 2350000, D8: 27 }, styles: { A1: { b: 1, bg: '#efe3ff' }, B1: { b: 1, bg: '#efe3ff' }, C1: { b: 1, bg: '#efe3ff' }, D1: { b: 1, bg: '#efe3ff' }, E1: { b: 1, bg: '#efe3ff' }, C2: { fmt: 'sep' }, C3: { fmt: 'sep' }, C4: { fmt: 'sep' }, C5: { fmt: 'sep' }, C6: { fmt: 'sep' }, C7: { fmt: 'sep' }, C8: { fmt: 'sep' } } } },
    cost: { n: 'هزینه تولید لباس', d: { rows: 20, cols: 5, colW: { A: 150, B: 100, C: 110, D: 120 }, cells: { A1: 'قلم هزینه', B1: 'مقدار', C1: 'قیمت واحد', D1: 'جمع', A2: 'پارچه (متر)', B2: 2.5, C2: 380000, A3: 'آستر (متر)', B3: 1.2, C3: 90000, A4: 'دکمه (عدد)', B4: 6, C4: 12000, A5: 'زیپ (عدد)', B5: 1, C5: 35000, A6: 'دستمزد دوخت', B6: 1, C6: 450000 }, styles: { A1: { b: 1, bg: '#efe3ff' }, B1: { b: 1, bg: '#efe3ff' }, C1: { b: 1, bg: '#efe3ff' }, D1: { b: 1, bg: '#efe3ff' } } } },
  };
  function openPlayground(setKey) {
    go('play');
    let sheet;
    if (setKey) sheet = E.Sheet.from(PLAY_SETS[setKey].d);
    else if (S.play) { sheet = new E.Sheet({ rows: 24, cols: 8 }); sheet.restore(S.play); } else sheet = E.Sheet.from(PLAY_SETS.sales.d);
    newWorkspace('play', sheet, ['fmt', 'fill', 'sum', 'sort', 'filter', 'cf', 'chart', 'pivot']);
    run = null; ws.step = null;
    $('#stepDots').innerHTML = ''; $('#coachFoot').innerHTML = '<button class="btn grow" id="pX">⬇️ دانلود فایل اکسل (.xlsx)</button>';
    $('#pX').addEventListener('click', (e) => exportXlsx('excel-fashion-playground.xlsx', e.currentTarget));
    $('#coachBody').classList.remove('in'); void $('#coachBody').offsetWidth; $('#coachBody').classList.add('in');
    $('#coachBody').innerHTML = '<div class="say"><div class="mascot">' + MASCOT + '</div><div class="bubble"><h3>تمرین آزاد</h3><p>اینجا هر چی خواستی امتحان کن؛ هیچی خراب نمی‌شه و خودکار ذخیره می‌شه. یه جدول آماده انتخاب کن یا از صفر شروع کن.</p></div></div><div class="sets">' + Object.entries(PLAY_SETS).map(([k, v]) => '<button class="btn ghost" data-set="' + k + '">' + v.n + '</button>').join('') + '</div><div class="ideas"><b>ایده‌ها:</b><ul><li>ستون «جمع» رو با فرمول پر کن: <code>=C2*D2</code></li><li>جمع کل فروش: <code>=SUM(E2:E8)</code></li><li>فقط جمع «کت»‌ها: <code>=SUMIF(B2:B8,"کت",E2:E8)</code></li><li>نمودار بساز و رنگ شرطی بذار.</li></ul></div>';
    $$('[data-set]', $('#coachBody')).forEach((b) => b.addEventListener('click', () => { showModal('<div class="fin"><h2>جدول عوض بشه؟</h2><p>کارهای فعلی توی تمرین آزاد پاک می‌شه.</p><div class="fin-actions"><button class="btn big" data-m="y">آره، عوض کن</button><button class="btn ghost" data-m="n">نه</button></div></div>', (v) => { if (v === 'y') busy('در حال آماده‌سازی جدول…', () => openPlayground(b.dataset.set), 'جدول آماده شد', 600).catch(() => {}); return true; }); }));
  }

  /* ================= REVIEW ================= */
  function renderReview() {
    const el = $('#viewReview'); const pool = [];
    LESSONS.forEach((l) => l.steps.forEach((s, i) => { if (s.k === 'quiz' && lessonDone(l.id)) pool.push({ l, s, key: l.id + ':' + i, w: 1 + (S.mistakes[l.id + ':' + i] || 0) * 3 }); }));
    if (!pool.length) { el.innerHTML = '<div class="empty"><div class="big-emo">🔁</div><h2>هنوز چیزی برای مرور نیست</h2><p>بعد از اینکه چند تا درس رو تموم کردی، اینجا سؤال‌های همون درس‌ها رو دوباره می‌پرسم؛ مخصوصاً اونایی که اشتباه کردی. تکرار = یادگیری ماندگار.</p><button class="btn big" id="rGo">برو سراغ درس‌ها</button></div>'; $('#rGo').addEventListener('click', () => go('home')); return; }
    const pick = []; const bag = pool.slice();
    while (pick.length < Math.min(6, pool.length)) { const tot = bag.reduce((a, b) => a + b.w, 0); let r = Math.random() * tot; const idx = bag.findIndex((b) => (r -= b.w) <= 0); pick.push(bag.splice(idx < 0 ? 0 : idx, 1)[0]); }
    let qi = 0, good = 0;
    const draw = () => {
      if (qi >= pick.length) { S.xp += good * 3; save(); renderTop(); beep('win'); if (good === pick.length) confetti(80); el.innerHTML = '<div class="empty"><div class="big-emo">' + (good === pick.length ? '🏆' : '💪') + '</div><h2>' + good + ' از ' + pick.length + ' درست</h2><p>+' + good * 3 + ' امتیاز</p><button class="btn big" id="rAgain">یه دور دیگه</button></div>'; $('#rAgain').addEventListener('click', renderReview); return; }
      const { l, s, key } = pick[qi];
      el.innerHTML = '<div class="rev"><div class="rev-top"><span>سؤال ' + (qi + 1) + ' از ' + pick.length + '</span><span class="muted">از درس: ' + esc(l.title) + '</span></div><div class="bar"><i style="width:' + (qi / pick.length) * 100 + '%"></i></div><h2>' + s.q + '</h2><div class="opts">' + s.opts.map((o, i) => '<button class="opt" data-i="' + i + '">' + o + '</button>').join('') + '</div><div class="fb" id="rfb"></div><button class="btn grow next" id="rNext" disabled>بعدی ‹</button></div>';
      let done = false;
      $$('.opt', el).forEach((b) => b.addEventListener('click', () => {
        if (done) return; const ok = +b.dataset.i === s.a;
        if (ok) { done = true; good += pick[qi].miss ? 0 : 1; b.classList.add('right'); $$('.opt', el).forEach((x) => { x.disabled = true; }); const f = $('#rfb'); f.className = 'fb ok on'; f.innerHTML = '<b>' + rnd(PRAISE) + '</b> ' + (s.why || ''); $('#rNext').disabled = false; $('#rNext').classList.add('ready'); if (S.mistakes[key]) S.mistakes[key] = Math.max(0, S.mistakes[key] - 1); beep('ok'); save(); }
        else { pick[qi].miss = true; b.classList.add('wrong'); b.disabled = true; S.mistakes[key] = (S.mistakes[key] || 0) + 1; beep('bad'); buzz(40); save(); }
      }));
      $('#rNext').addEventListener('click', () => { qi++; draw(); });
    };
    draw();
  }

  /* ================= CHEAT ================= */
  function renderCheat() {
    const el = $('#viewCheat'); const groups = [...new Set(CHEAT.map((c) => c.g))];
    el.innerHTML = '<div class="cheat-top"><input id="cSearch" type="search" placeholder="🔍 دنبال چی می‌گردی؟ مثلاً SUM یا جمع" autocomplete="off"></div><div id="cList"></div>';
    const draw = (q) => {
      q = (q || '').trim().toLowerCase(); let h = '';
      groups.forEach((g) => {
        const items = CHEAT.filter((c) => c.g === g && (!q || (c.n + c.t + c.d + c.s).toLowerCase().includes(q)));
        if (!items.length) return;
        h += '<h3 class="cg">' + g + '</h3><div class="cards">' + items.map((c) => '<article class="cc"><div class="cc-h"><b class="fnm" dir="ltr">' + esc(c.n) + '</b><span>' + esc(c.t) + '</span></div><code dir="ltr">' + esc(c.s) + '</code><p>' + esc(c.d) + '</p>' + (c.lesson && byId(c.lesson) ? '<button class="link" data-l="' + c.lesson + '">درسش: ' + esc(byId(c.lesson).title) + ' ›</button>' : '') + '</article>').join('') + '</div>';
      });
      $('#cList').innerHTML = h || '<div class="empty"><p>چیزی پیدا نشد.</p></div>';
      $$('[data-l]', $('#cList')).forEach((b) => b.addEventListener('click', () => openLesson(b.dataset.l)));
    };
    draw(''); $('#cSearch').addEventListener('input', (e) => draw(e.target.value));
  }

  /* ================= ME ================= */
  function renderMe() {
    const el = $('#viewMe'); const done = Object.keys(S.done).length; const total = LESSONS.length;
    const st3 = Object.values(S.done).reduce((a, d) => a + d.stars, 0);
    el.innerHTML = '<div class="me">' +
      '<div class="stats"><div class="stat"><b>' + done + '/' + total + '</b><small>درس تموم‌شده</small></div><div class="stat"><b>' + S.xp + '</b><small>امتیاز</small></div><div class="stat"><b>' + S.streak.count + '🔥</b><small>روز پشت‌سرهم</small></div><div class="stat"><b>' + st3 + '★</b><small>ستاره</small></div></div>' +
      '<h3>نشان‌ها</h3><div class="badges">' + BADGES.map((b) => '<div class="badge' + (S.badges[b.id] ? ' on' : '') + '"><span>' + b.i + '</span><small>' + b.n + '</small></div>').join('') + '</div>' +
      '<h3>تنظیمات</h3><div class="settings">' +
      '<label class="row-set"><span>هدف روزانه</span><select id="sGoal">' + [1, 2, 3].map((n) => '<option value="' + n + '"' + (S.goal === n ? ' selected' : '') + '>' + n + ' درس</option>').join('') + '</select></label>' +
      '<label class="row-set"><span>صدا</span><input type="checkbox" id="sSound" ' + (S.settings.sound ? 'checked' : '') + '></label>' +
      '<label class="row-set"><span>لرزش (لمسی)</span><input type="checkbox" id="sHaptic" ' + (S.settings.haptic ? 'checked' : '') + '></label>' +
      '<label class="row-set"><span>نوشته‌ها بزرگ‌تر</span><input type="checkbox" id="sBig" ' + (S.settings.big ? 'checked' : '') + '></label>' +
      '<label class="row-set"><span>اعلان و یادآوری روزانه</span><input type="checkbox" id="sNotify" ' + (S.settings.notify && 'Notification' in window && Notification.permission === 'granted' ? 'checked' : '') + '></label>' +
      '<label class="row-set"><span>ساعت یادآوری</span><input type="time" id="sRemind" value="' + (S.settings.remind || '20:00') + '"></label></div>' +
      '<p class="muted small">یادآوری وقتی اپ باز یا توی پس‌زمینه‌ست یا موقع باز کردنش نشون داده می‌شه. اندروید بدون سرور به اپ کاملاً بسته اعلان نمی‌ده.</p>' +
      '<h3>پشتیبان</h3><p class="muted">پیشرفتت فقط روی همین تبلت ذخیره می‌شه. برای اطمینان گاهی پشتیبان بگیر.</p><div class="row-btns"><button class="btn ghost" id="bExp">⬇️ ذخیره پشتیبان</button><button class="btn ghost" id="bImp">⬆️ بازیابی پشتیبان</button><input type="file" id="fImp" accept="application/json,.json" hidden></div>' +
      '<h3>نصب روی تبلت</h3><p class="muted">توی کروم اندروید: منوی ⋮ ← «Add to Home screen» یا «Install app». بعدش مثل یه اپ باز می‌شه و بدون اینترنت هم کار می‌کنه.</p>' +
      '<h3>خطر</h3><button class="btn danger" id="bReset">پاک کردن همه‌ی پیشرفت</button></div>';
    $('#sGoal').addEventListener('change', (e) => { S.goal = +e.target.value; save(); toast('هدف روزانه ذخیره شد: ' + S.goal + ' درس', 'ok'); });
    $('#sSound').addEventListener('change', (e) => { S.settings.sound = e.target.checked; save(); if (e.target.checked) beep('ok'); });
    $('#sHaptic').addEventListener('change', (e) => { S.settings.haptic = e.target.checked; save(); buzz(30); });
    $('#sBig').addEventListener('change', (e) => { S.settings.big = e.target.checked; save(); renderTop(); });
    $('#bExp').addEventListener('click', (e) => busy('در حال ساخت فایل پشتیبان…', () => { const b = new Blob([JSON.stringify(S)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'excel-fashion-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }, 'پشتیبان ذخیره شد؛ توی دانلودها پیداش کن', 800, e.currentTarget).then(() => addNotif('فایل پشتیبان پیشرفتت ذخیره شد', '💾')).catch(() => {}));
    $('#bImp').addEventListener('click', () => $('#fImp').click());
    $('#fImp').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; busy('در حال بازیابی پشتیبان…', async () => { let d; try { d = JSON.parse(await f.text()); } catch (x) { d = null; } if (!d || !d.done) throw new Error('فایل پشتیبان درست نیست'); S = Object.assign(defaults(), d, { settings: Object.assign(defaults().settings, d.settings) }); save(true); renderTop(); renderMe(); scheduleReminder(); }, 'پشتیبان برگشت', 900).then(() => addNotif('پشتیبان بازیابی شد', '♻️')).catch(() => {}); });
    $('#bReset').addEventListener('click', () => showModal('<div class="fin"><h2>مطمئنی؟</h2><p>همه‌ی درس‌ها، امتیازها و نشان‌ها پاک می‌شن و برنمی‌گردن.</p><div class="fin-actions"><button class="btn danger" data-m="y">آره، پاک کن</button><button class="btn big" data-m="n">نه، بمونه</button></div></div>', (v) => { if (v === 'y') busy('در حال پاک کردن…', () => { S = defaults(); save(true); renderTop(); renderMe(); }, 'همه‌چی از اول شروع شد', 700).catch(() => {}); return true; }));
    $('#sNotify').addEventListener('change', async (e) => {
      if (!e.target.checked) { S.settings.notify = false; save(); clearTimeout(remindT); toast('اعلان‌ها خاموش شد'); return; }
      if (!('Notification' in window)) { e.target.checked = false; toast('این مرورگر اعلان رو پشتیبانی نمی‌کنه', 'bad'); return; }
      let p = Notification.permission; if (p === 'default') { try { p = await Notification.requestPermission(); } catch (x) { p = 'denied'; } }
      if (p !== 'granted') { e.target.checked = false; toast('اجازه‌ی اعلان داده نشد؛ از قفل کنار آدرس مرورگر فعالش کن', 'bad'); return; }
      S.settings.notify = true; save(); scheduleReminder(); toast('اعلان‌ها روشن شد', 'ok'); sysNotify('اعلان‌ها روشن شد؛ یادآوری روزانه ساعت ' + S.settings.remind, 'test', true);
    });
    $('#sRemind').addEventListener('change', (e) => { S.settings.remind = e.target.value || '20:00'; save(); scheduleReminder(); toast('ساعت یادآوری ذخیره شد: ' + S.settings.remind, 'ok'); });
  }

  /* ================= boot ================= */
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installEvt = e; if (view === 'home') renderHome(); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { /* offline mode optional */ });
  if (S.daily.date !== today()) { S.daily = { date: today(), n: 0 }; }
  // streak expires if a whole day was skipped
  (function () { const t = today(); if (S.streak.last && S.streak.last !== t) { const y = new Date(); y.setDate(y.getDate() - 1); const ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); if (S.streak.last !== ys) S.streak.count = 0; } })();
  window.addEventListener('popstate', () => {
    const m = $('#modal'); if (m && !m.hidden) { closeModal(); trapBack(); return; }
    if (view === 'lesson' || view === 'play') go(view === 'play' ? 'me' : 'home');
  });
  window.__app = { get S() { return S; }, openLesson, go, get ws() { return ws; }, grid, LESSONS, toast, busy, openNotifs, addNotif };
  $('#btnBell').addEventListener('click', openNotifs);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminder(); scheduleReminder(); renderBell(); } });
  go('home');
  checkReminder(); scheduleReminder();
})();
