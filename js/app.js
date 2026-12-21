import { createStore } from './store.js';
import { firebaseConfig } from './config.js';
import * as L from './logic.js';
import { icon, tabIcon, sticker, themeIcon, flag } from './icons.js';
import { RM, EASE, swapScreen, countTo, celebrate, bump, confetti } from './fx.js';
import { doodleLayer } from './doodles.js';
import { randomQuote, randomFamous, TIMER_LINES, CHEERS } from './quotes.js';
import { VIDEO, PUBLISHERS, OTHER_SOURCES, NEEDS_DETAIL } from './sources.js';
import { SUBJECTS, SUBJECT_NAMES, SUBJECT_META, EXAM_SECTIONS, EXAM_MAX } from './curriculum.js';
import { getLang, setLang, startI18n } from './i18n.js';
import { randomName } from './names.js';

/* =========================================================
   Yardımcılar
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OTHER = '__new__';
const DEFAULT_EXAM_DATE = '2028-06-17'; // tahmini; ÖSYM takvimi açıklanınca Ayarlar'dan güncellenir
const WEEK_SHORT = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const EXTRA_META = Object.values(SUBJECT_META).filter((m) => m.icon !== 'books');
const meta = (s) => {
  if (SUBJECT_META[s]) return SUBJECT_META[s];
  if (!s) return SUBJECT_META.Genel;
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { ...EXTRA_META[h % EXTRA_META.length], icon: 'books' };
};
const subjStk = (s, cls = '') => sticker(meta(s).icon, cls);
const fm = L.fmtMinutes;

function toast(msg, kind = 'ok') {
  const t = $('#toast');
  t.innerHTML = `<span class="toast-ic ${kind}">${icon(kind === 'ok' ? 'check' : 'x')}</span><span>${esc(msg)}</span>`;
  t.hidden = false;
  t.classList.remove('on');
  void t.offsetWidth;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.classList.remove('on'); setTimeout(() => !t.classList.contains('on') && (t.hidden = true), 300); }, 2600);
}

function openSheet(html, kind = '') {
  const m = $('#modal');
  $('#modal-box').className = `modal-box ${kind}`;
  $('#modal-box').innerHTML = `<div class="grabber"></div>${html}`;
  m.hidden = false;
  m.classList.toggle('add-on', kind === 'add');
  document.body.classList.add('sheet-open');
  document.body.classList.toggle('sheet-add', kind === 'add');
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.contains('sheet-open') && m.classList.add('on')));
}
function closeSheet() {
  const m = $('#modal');
  if (m.hidden) return;
  document.body.classList.remove('sheet-open', 'sheet-add');
  m.classList.remove('on');
  setTimeout(() => { if (!m.classList.contains('on')) { m.hidden = true; $('#modal-box').innerHTML = ''; } }, 280);
}
$('#modal').addEventListener('click', (e) => {
  const addBox = e.target.closest('#modal-box.add');
  if (e.target.id === 'modal' || e.target.closest('[data-close]') || (addBox && !e.target.closest('.note'))) closeSheet();
});

async function guard(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg); return r ?? true; }
  catch (e) { console.error(e); toast(trError(e), 'err'); return false; }
}
function trError(e) {
  const map = {
    'auth/invalid-email': 'E-posta adresi geçersiz.',
    'auth/email-already-in-use': 'Bu e-postayla zaten hesap var. Giriş yap.',
    'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
    'auth/invalid-credential': 'E-posta ya da şifre yanlış.',
    'auth/wrong-password': 'E-posta ya da şifre yanlış.',
    'auth/user-not-found': 'Bu e-postayla hesap yok.',
    'auth/too-many-requests': 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.',
    'permission-denied': 'Veritabanı izin vermedi. KURULUM.md Adım 3\'teki kuralları kontrol et.',
    'unavailable': 'İnternet bağlantısı yok. Bağlanınca tekrar dene.',
    'auth/requires-recent-login': 'Güvenlik için şifreni yeniden yaz.',
    'auth/missing-password': 'Şifreni yaz.',
  };
  return map[e?.code] || e?.message || 'Bir şeyler ters gitti. Tekrar dene.';
}

// Aynı sayfada veri yenilenince sayılar son gösterilen değerden saysın
const LASTV = {};
function countK(key, el, to, fmt) {
  if (!el) return;
  el.dataset.v = LASTV[key] ?? 0;
  LASTV[key] = to;
  countTo(el, to, fmt);
}
const entering = () => $('#page-body')?.classList.contains('enter');

/* =========================================================
   Durum
   ========================================================= */
const S = {
  store: null, uid: null, profile: null, pair: null, users: [], logs: [], exams: [],
  shell: false, shellBuilt: false, rendered: false, profileUnsub: null, pairUnsubs: [], pairId: null,
  route: 'home', params: {}, inAppNav: false, navDir: null, swipeX: 0,
  logFilter: 'all', examType: 'TYT', examPerson: null, weekPerson: null,
  messages: null, album: [], onLeave: null,
};
const me = () => S.users.find((u) => u.id === S.uid) || (S.profile && { ...S.profile, id: S.uid });
const partner = () => S.users.find((u) => u.id !== S.uid) || null;
const firstName = (u) => (u?.name || '').trim().split(/\s+/)[0] || '?';
const nameOf = (uid) => (uid === S.uid ? 'Sen' : firstName(userOf(uid)));
const colorOf = (uid) => (uid === S.uid ? 'var(--me)' : 'var(--her)');
const userOf = (uid) => S.users.find((u) => u.id === uid) || (uid === S.uid ? me() : { id: uid, name: S.pair?.left?.[uid]?.name || 'Partnerin' });
// Grup kapandıysa (partner ayrıldıysa) ayrılan kişinin bilgisi
const leftPartner = () => {
  if (!S.pair?.closed || partner()) return null;
  const l = Object.entries(S.pair.left || {}).filter(([u]) => u !== S.uid).sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0))[0];
  return { id: l?.[0] || '', name: firstName({ name: l?.[1]?.name }) === '?' ? 'Partnerin' : firstName({ name: l[1].name }) };
};
const pairClosed = () => !!S.pair?.closed;
const photoOf = (u) => (typeof u?.photo === 'string' && u.photo.startsWith('data:image/') ? u.photo : '');
const avatar = (u, cls = '') => {
  const ph = photoOf(u);
  return `<span class="av ${cls} ${ph ? 'ph' : ''}" style="--c:${colorOf(u.id)}" aria-hidden="true">${ph ? `<img src="${esc(ph)}" alt="">` : esc(firstName(u).charAt(0).toLocaleUpperCase('tr'))}</span>`;
};

// Türkçe ekler: Elif'e, Ali'ye, Ayşe'ye / İTÜ'de, Ankara'da
const VOWELS = 'aeıioöuü';
const lower = (w) => String(w).toLocaleLowerCase('tr');
const lastVowel = (w) => [...lower(w)].reverse().find((c) => VOWELS.includes(c)) || 'e';
const isFront = (w) => 'eiöü'.includes(lastVowel(w));
const dative = (w) => `${w}'${VOWELS.includes(lower(w).slice(-1)) ? 'y' : ''}${isFront(w) ? 'e' : 'a'}`;
const locative = (w) => `${w}'${'fstkçşhp'.includes(lower(w).slice(-1)) ? 't' : 'd'}${isFront(w) ? 'e' : 'a'}`;
const pad2 = (n) => String(n).padStart(2, '0');
function ago(at) {
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return 'az önce';
  if (m < 60) return `${m} dk önce`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} sa önce`;
  return m < 48 * 60 ? 'dün' : `${Math.floor(m / 1440)} gün önce`;
}

/* =========================================================
   Tema: açık / koyu (seçim cihazda saklanır)
   ========================================================= */
const THEME_KEY = 'ortak-calisma-tema';
const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#11152E' : '#F5F7FC');
  $$('.theme-btn').forEach((b) => b.setAttribute('aria-label', t === 'dark' ? 'Açık moda geç' : 'Koyu moda geç'));
}
function toggleTheme(btn) {
  const next = theme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  if (RM || !document.startViewTransition) return applyTheme(next);
  // Yeni tema düğmenin olduğu yerden daire gibi yayılır
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(() => applyTheme(next));
  vt.ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
    { duration: 650, easing: EASE, pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (!localStorage.getItem(THEME_KEY)) applyTheme(e.matches ? 'dark' : 'light');
});
applyTheme(theme());

/* =========================================================
   Sayaç (cihazda tutulur, uygulama kapansa da sayar)
   ========================================================= */
const TKEY = 'ortak-calisma-sayac';
const Timer = {
  get() { try { return JSON.parse(localStorage.getItem(TKEY)); } catch { return null; } },
  set(v) { v ? localStorage.setItem(TKEY, JSON.stringify(v)) : localStorage.removeItem(TKEY); setTimeout(() => pushPresence(true), 0); },
  ms(t = Timer.get()) { return t ? t.acc + (t.runningSince ? Date.now() - t.runningSince : 0) : 0; },
  // Molada geçen toplam süre (molaya girip çıktıkça birikir)
  breakMs(t = Timer.get()) { return t ? (t.breakAcc || 0) + (t.breakSince ? Date.now() - t.breakSince : 0) : 0; },
  start() { if (!Timer.get()) { const now = Date.now(); Timer.set({ acc: 0, runningSince: now, startedAt: now }); } },
};

/* =========================================================
   Canlı durum: çevrimiçi mi, şu an ders mi çalışıyor
   Profil belgesine "presence" yazılır; partner anında görür.
   ========================================================= */
const ONLINE_MS = 150000;   // son 2,5 dakikada sinyal geldiyse çevrimiçi
const PRES = { key: '', at: 0 };
function timerPresence() {
  const t = Timer.get();
  if (!t) return { mode: 'idle' };
  if (t.runningSince) return { mode: 'study', since: t.runningSince, acc: t.acc || 0 };
  return t.breakSince ? { mode: 'pause', acc: t.acc || 0, breakSince: t.breakSince } : { mode: 'pause', acc: t.acc || 0 };
}
function pushPresence(force = false, away = false) {
  if (!S.uid || !S.store || !S.profile) return;
  const st = { ...timerPresence(), away };
  const key = JSON.stringify(st);
  const now = Date.now();
  if (!force && key === PRES.key && now - PRES.at < 90000) return;
  PRES.key = key; PRES.at = now;
  S.store.saveProfile(S.uid, { presence: { ...st, at: now } }).catch(() => {});
}
setInterval(() => { if (document.visibilityState === 'visible') pushPresence(); }, 30000);
document.addEventListener('visibilitychange', () => pushPresence(true, document.visibilityState !== 'visible'));
addEventListener('pagehide', () => pushPresence(true, true));

// Partnerin durumu: { cls, text } (cls: study, pause, on, off)
function presenceOf(u) {
  const pr = u?.presence;
  const name = firstName(u);
  if (!pr || !pr.at) return { cls: 'off', text: `${name} çevrimdışı` };
  const now = Date.now();
  const online = !pr.away && now - pr.at < ONLINE_MS;
  // Sayaç 12 saatten uzun açık kaldıysa unutulmuş sayılır
  if (pr.mode === 'study' && pr.since && now - pr.since < 12 * 3600000) {
    const min = Math.floor(((pr.acc || 0) + now - pr.since) / 60000);
    return { cls: 'study', text: `${name} şu an ders çalışıyor, ${fm(Math.max(1, min))}`, sub: online ? 'çevrimiçi' : 'uygulama arka planda' };
  }
  if (pr.mode === 'pause' && online) {
    const bm = pr.breakSince ? Math.floor((now - pr.breakSince) / 60000) : 0;
    return { cls: 'pause', text: `${name} mola veriyor${bm ? `, ${bm} dk` : ''}` };
  }
  if (online) return { cls: 'on', text: `${name} çevrimiçi` };
  const ago2 = now - pr.at;
  const when = ago2 < 3600000 ? `${Math.max(1, Math.round(ago2 / 60000))} dk önce`
    : ago2 < 86400000 ? `${Math.round(ago2 / 3600000)} sa önce` : `${Math.round(ago2 / 86400000)} gün önce`;
  return { cls: 'off', text: `${name} çevrimdışı`, sub: `son görülme ${when}` };
}
// data-pres="uid" taşıyan her öğeyi günceller (saniyeler geçtikçe süre de artar)
function paintPresence() {
  $$('[data-pres]').forEach((el) => {
    const u = S.users.find((x) => x.id === el.dataset.pres);
    if (!u) { el.innerHTML = ''; return; }
    const pr = presenceOf(u);
    const html = `<i class="pres-dot"></i><span>${esc(pr.text)}</span>${pr.sub ? `<small>${esc(pr.sub)}</small>` : ''}`;
    if (el.dataset.base == null) el.dataset.base = el.className.split(/\s+/).filter((c) => c && !['pres', 'study', 'pause', 'on', 'off'].includes(c)).join(' ');
    el.className = `pres ${pr.cls} ${el.dataset.base}`;
    if (el.innerHTML !== html) el.innerHTML = html;
  });
}
setInterval(paintPresence, 15000);

let tickId = null;
function startTick(fn) { stopTick(); fn(); tickId = setInterval(fn, 1000); }
function stopTick() { clearInterval(tickId); tickId = null; }

/* =========================================================
   Açılış
   ========================================================= */
const loadingHTML = () => `<div class="loading">${sticker('flame', 'bob')}<p class="hand">defter açılıyor…</p></div>`;

async function boot() {
  try { await startI18n(); } catch (e) { console.error('dil', e); }
  try {
    // Geliştirirken bilgisayarda ?demo ile Firebase'e dokunmadan denenir
    const devDemo = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('demo');
    S.store = await createStore(devDemo ? null : firebaseConfig);
  } catch (e) {
    console.error(e);
    $('#app').innerHTML = `<div class="loading">${sticker('flameOff')}<p>Sunucuya bağlanılamadı. İnterneti kontrol edip uygulamayı yeniden aç.</p></div>`;
    return;
  }
  if (S.store.demo) {
    $('#demo-banner').hidden = false;
    $('#demo-reset').onclick = () => confirm('Demo verileri silinip baştan oluşturulsun mu?') && S.store.reset();
  }
  window.addEventListener('hashchange', showRoute);
  initSwipeBack();

  S.store.onAuth((uid) => {
    S.profileUnsub?.(); stopPair();
    S.uid = uid; S.profile = null; S.shell = false; S.shellBuilt = false; S.rendered = false;
    if (!uid) return showAuth();
    $('#app').innerHTML = loadingHTML();
    S.profileUnsub = S.store.watchProfile(uid, (p) => {
      S.profile = p;
      if (!p) { if (!S.deleting) setTimeout(() => !S.profile && !S.deleting && S.store.ensureProfile?.(uid), 2500); return; }
      if (!p.pairId) { stopPair(); S.shell = false; S.shellBuilt = false; return showPairSetup(); }
      if (!PRES.at) pushPresence(true);
      if (S.pairId !== p.pairId) startPair(p.pairId);
      else refresh();
    });
  });
}

function stopPair() { S.pairUnsubs.forEach((u) => u()); S.pairUnsubs = []; S.pairId = null; S.messages = null; S.album = []; }
function startPair(pairId) {
  stopPair();
  S.pairId = pairId;
  S.pairUnsubs.push(
    S.store.watchPair(pairId, (p) => {
      const before = S.pair?.cheers?.[S.uid]?.at || 0;
      const c = p?.cheers?.[S.uid];
      const fresh = S.pair && c && c.at > before && c.from !== S.uid && c.from === partner()?.id;
      S.pair = p;
      refresh();
      if (fresh && S.route !== 'menu') toast(`${firstName(userOf(c.from))} sana güç gönderdi`);
    }),
    S.store.watchPairUsers(pairId, (u) => { S.users = u; refresh(); }),
    S.store.watchLogs(pairId, (l) => { S.logs = l; refresh(); }, S.uid),
    S.store.watchExams(pairId, (e) => { S.exams = e; refresh(); }, S.uid),
    S.store.watchMessages(pairId, (ms) => {
      const prevLast = S.messages ? (S.messages.at(-1)?.at || 0) : null;
      S.messages = ms;
      refresh();
      const fresh = prevLast == null ? [] : ms.filter((m) => m.at > prevLast && m.uid !== S.uid);
      if (fresh.length && S.route !== 'sohbet') {
        const m = fresh.at(-1);
        const t = m.kind === 'voice' ? 'sesli mesaj gönderdi' : m.text;
        toast(`${firstName(userOf(m.uid))}: ${t.length > 60 ? `${t.slice(0, 58)}...` : t}`);
      }
    }),
    S.store.watchAlbum(pairId, (a) => { S.album = a; refresh(); }),
  );
  S.shell = true;
  showRoute();
}

/* =========================================================
   Kabuk: sayfa alanı + kalıcı alt menü
   Sekmeler: home, biz, gelisim, kayitlar
   Alt sayfalar (geri tuşlu): sayac, calis, deneme, konu, ayarlar
   ========================================================= */
const TABS = ['home', 'biz', 'gelisim', 'kayitlar'];

function buildShell() {
  const tab = (r, ic, t) => `<button class="tab" data-tab="${r}">${tabIcon(ic)}<span>${t}</span></button>`;
  $('#app').innerHTML = `
    <div id="view"></div>
    <nav class="tabbar away" id="tabbar" aria-label="Ana menü">
      <span class="tab-blob" id="tab-blob"></span>
      ${tab('home', 'home', 'Ana sayfa')}${tab('biz', 'heart', 'Biz')}
      <button class="tab-add" id="tab-add" aria-label="Ekle">${icon('plus')}</button>
      ${tab('gelisim', 'chart', 'Gelişim')}${tab('kayitlar', 'book', 'Kayıtlar')}
    </nav>`;
  $$('#tabbar .tab').forEach((b) => (b.onclick = () => {
    if (S.route === b.dataset.tab) return window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
    go(b.dataset.tab, {}, { replace: true });
  }));
  $('#tab-add').onclick = () => (document.body.classList.contains('sheet-open') ? closeSheet() : openAddSheet());
  S.shellBuilt = true;
  buildFab();
}

function setTab(name) {
  const bar = $('#tabbar');
  const isTab = TABS.includes(name);
  bar.classList.toggle('away', !isTab);
  if (!isTab) return;
  $$('.tab', bar).forEach((b) => {
    const on = b.dataset.tab === name;
    if (on && !b.classList.contains('on')) bump(b.querySelector('.ico'), 1.2);
    b.classList.toggle('on', on);
    on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  });
  const a = $(`.tab[data-tab="${name}"]`, bar), blob = $('#tab-blob');
  blob.style.width = `${a.offsetWidth}px`;
  blob.style.transform = `translateX(${a.offsetLeft}px)`;
}

function go(name, params = {}, { replace = false } = {}) {
  S.params = params;
  S.inAppNav = true;
  const fromTab = TABS.includes(S.route), toTab = TABS.includes(name);
  S.navDir = S.route === 'menu' ? 'push' : name === 'menu' ? 'pop' : toTab ? (fromTab ? 'fade' : 'pop') : 'push';
  const h = name === 'home' ? '#/' : `#/${name}`;
  if (location.hash === h || (h === '#/' && !location.hash)) return showRoute();
  replace ? location.replace(h) : (location.hash = h);
}
function back() {
  S.navDir = 'pop';
  if (S.inAppNav && history.length > 1) history.back();
  else location.hash = '#/';
}

function showRoute() {
  if (!S.shell) return;
  if (!S.shellBuilt) buildShell();
  stopTick();
  closeSheet();
  if (S.onLeave) { try { S.onLeave(); } catch {} S.onLeave = null; }
  const raw = location.hash.replace(/^#\/?/, '');
  // Uygulama her açıldığında önce ana menü gelir
  if (!S.rendered && !S.menuShown && !raw) { S.menuShown = true; location.replace('#/menu'); return; }
  S.menuShown = true;
  const name = ROUTES[raw] ? raw : 'home';
  const prev = S.route;
  let dir = S.navDir;
  S.navDir = null;
  if (!S.rendered) dir = null;
  else if (!dir) dir = prev === 'menu' ? 'push' : name === 'menu' ? 'pop' : TABS.includes(name) ? (TABS.includes(prev) ? 'fade' : 'pop') : 'push';
  const fromX = S.swipeX || 0;
  S.swipeX = 0;
  S.route = name;
  S.rendered = true;
  for (const k in LASTV) delete LASTV[k];

  const V = ROUTES[name];
  const title = typeof V.title === 'function' ? V.title() : V.title;
  const html = doodleLayer(name) + (name === 'menu'
    ? `<div class="page menu-page"><div class="page-body enter" id="page-body"></div></div>`
    : TABS.includes(name)
    ? `<div class="page tab-page">
        ${name === 'home' ? '' : `<header class="page-head"><h1 class="page-title">${esc(title)}</h1>${V.hand ? `<p class="hand page-hand">${V.hand}</p>` : ''}</header>`}
        <div class="page-body enter" id="page-body"></div>
      </div>`
    : `<header class="topbar">
        <button class="back" id="back">${icon('left')}<span>Geri</span></button>
        ${V.head ? V.head() : `<h1 class="topbar-title">${esc(title)}</h1>`}<span></span>
      </header>
      <div class="page sub ${name}-page"><div class="page-body enter" id="page-body"></div></div>`);
  swapScreen($('#view'), html, dir, fromX);
  document.body.dataset.route = name;
  setTab(name);
  $('#back')?.addEventListener('click', back);
  const body = $('#page-body');
  V.mount(body);
  refresh();
  setTimeout(() => body.classList.remove('enter'), 1400);
}

function refresh() {
  if (!S.shell || !S.profile) return;
  if ($('#page-body')) ROUTES[S.route]?.update?.();
  paintPresence();
  paintBadges();
}

// Ana ekrana eklenmiş uygulamada soldan kaydırınca geri gider
function initSwipeBack() {
  if (!(navigator.standalone || matchMedia('(display-mode: standalone)').matches)) return;
  let sx = 0, sy = 0, dx = 0, t0 = 0, tracking = false, decided = false, el = null;
  addEventListener('touchstart', (e) => {
    if (!S.shellBuilt || TABS.includes(S.route) || S.route === 'menu' || document.body.classList.contains('sheet-open')) return;
    const t = e.touches[0];
    if (t.clientX > 26) return;
    sx = t.clientX; sy = t.clientY; dx = 0; t0 = performance.now();
    tracking = true; decided = false;
    el = $('#view .screen:not(.leaving)');
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!tracking || !el) return;
    const t = e.touches[0];
    dx = Math.max(0, t.clientX - sx);
    const dy = Math.abs(t.clientY - sy);
    if (!decided) {
      if (dy > 12 && dy > dx) { tracking = false; return; }
      if (dx < 10) return;
      decided = true;
    }
    el.style.transform = `translateX(${dx}px)`;
    el.style.boxShadow = '-14px 0 32px rgba(20,30,70,.16)';
  }, { passive: true });
  addEventListener('touchend', () => {
    if (!tracking || !decided || !el) { tracking = false; return; }
    tracking = false;
    const v = dx / Math.max(1, performance.now() - t0);
    if (dx > innerWidth * 0.33 || v > 0.6) { S.swipeX = dx; back(); return; }
    el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 220, easing: EASE });
    el.style.transform = '';
    el.style.boxShadow = '';
  });
}

/* =========================================================
   + menüsü
   ========================================================= */
function noteBtn(act, st, cls, title, desc, i, extra = '') {
  return `<button class="note ${cls}" data-act="${act}" style="--i:${i}" ${extra}>
    <span class="note-stk">${sticker(st)}</span><b>${title}</b><small>${desc}</small></button>`;
}
function openAddSheet() {
  const t = Timer.get();
  openSheet(`
    <p class="hand sheet-hand">ne ekleyelim?</p>
    <div class="notes sheet-notes">
      ${noteBtn('sayac', 'timer', 'n-orange', t ? 'Sayaca dön' : 'Sayacı başlat', t ? `${t.runningSince ? 'Çalışıyor' : 'Duraklatıldı'}, ${L.fmtClock(Timer.ms(t))}` : 'Süreyi o tutsun', 0)}
      ${noteBtn('calis', 'pencil', 'n-yellow', 'Çalışma ekle', 'Ders, konu, süre', 1)}
      ${noteBtn('deneme', 'exam', 'n-pink', 'Deneme ekle', 'TYT ya da AYT', 2)}
      ${noteBtn('konu', 'target', 'n-green', 'Ortak konu', 'Bu haftanın konusu', 3)}
    </div>`, 'add');
  $$('[data-act]', $('#modal-box')).forEach((b) => (b.onclick = () => {
    if (b.dataset.act === 'sayac') Timer.start();
    go(b.dataset.act);
  }));
}

/* =========================================================
   Giriş ve eşleşme
   ========================================================= */
function coverHTML(sub) {
  const st = [
    ['pencil', 6, 8, -14, 0], ['book', 72, 4, 10, 0.6], ['atom', 80, 40, -8, 1.2], ['cap', 4, 44, 12, 0.3],
    ['heart', 40, 0, 6, 0.9], ['ruler', 60, 64, -10, 1.5], ['dna', 18, 70, 8, 1.8],
  ];
  return `<div class="cover" aria-hidden="true">
      ${st.map(([n, x, y, r, d]) => `<span class="float" style="left:${x}%;top:${y}%;--r:${r}deg;--d:${d}s">${sticker(n)}</span>`).join('')}
      <div class="cover-mid">${sticker('flame', 'cover-flame')}<p class="cover-title">Ortak<br>Çalışma</p><p class="hand cover-sub">${sub}</p></div>
    </div>`;
}

function showAuth(mode = 'login') {
  const reg = mode === 'register';
  $('#app').innerHTML = `
    <div class="screen auth-screen">
      ${doodleLayer('auth')}
      ${coverHTML('ikimizin çalışma defteri')}
      <div class="page auth">
        ${langPicker('auth-lang')}
        <div class="seg" role="tablist">
          <button type="button" class="${reg ? '' : 'on'}" data-mode="login">Giriş yap</button>
          <button type="button" class="${reg ? 'on' : ''}" data-mode="register">Hesap oluştur</button>
        </div>
        <form id="auth-form" class="card form-card">
          ${reg ? `<label class="lbl">Adın <span class="opt">istediğin gibi değiştir</span><span class="name-row"><input name="name" required maxlength="30" autocomplete="off" value="${esc(randomName())}"><button type="button" class="btn small secondary name-dice" id="name-dice" aria-label="Başka bir isim">${icon('refresh')}</button></span></label>` : ''}
          <label class="lbl">E-posta<input name="email" type="email" required autocomplete="email"></label>
          <label class="lbl">Şifre<input name="password" type="password" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}"></label>
          <button class="btn primary big">${reg ? 'Hesap oluştur' : 'Giriş yap'}</button>
          ${reg ? '' : '<button type="button" class="btn text" id="forgot">Şifremi unuttum</button>'}
        </form>
      </div>
    </div>`;
  $$('[data-mode]').forEach((b) => (b.onclick = () => showAuth(b.dataset.mode)));
  $('#name-dice')?.addEventListener('click', () => { const i = $('#auth-form').name; i.value = randomName(i.value); i.focus(); });
  bindLang($('#auth-lang'));
  $('#forgot')?.addEventListener('click', () => {
    const email = $('#auth-form').email.value.trim();
    if (!email) return toast('Önce e-posta adresini yaz.', 'err');
    guard(() => S.store.resetPassword(email), 'Şifre sıfırlama e-postası gönderildi.');
  });
  $('#auth-form').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('.primary');
    btn.disabled = true;
    const p = reg
      ? S.store.signUp(f.name.value.trim(), f.email.value.trim(), f.password.value)
      : S.store.signIn(f.email.value.trim(), f.password.value);
    p.catch((err) => { toast(trError(err), 'err'); btn.disabled = false; });
  };
}

// Dil seçici: bayrak + dil adı. Dil adları çevrilmez.
function langPicker(id) {
  const cur = getLang();
  const b = (v, f, t) => `<button type="button" data-lang="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">${flag(f)}<span>${t}</span></button>`;
  return `<div class="seg lang-seg" id="${id}" translate="no" role="group" aria-label="Dil / Language">${b('tr', 'tr', 'Türkçe')}${b('en', 'gb', 'English')}</div>`;
}
function bindLang(root) {
  if (!root) return;
  $$('[data-lang]', root).forEach((x) => (x.onclick = () => { if (x.dataset.lang !== getLang()) setLang(x.dataset.lang); }));
}

async function shareCode(code) {
  const text = `Ortak Çalışma grup kodum: ${code}`;
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(code);
    toast('Kod kopyalandı');
  } catch { /* paylaşım kapatıldı */ }
}

function showPairSetup() {
  $('#app').innerHTML = `
    <div class="screen auth-screen">
      ${doodleLayer('pair')}
      ${coverHTML(`merhaba ${esc(firstName(S.profile))}, şimdi ikinizi bağlayalım`)}
      <div class="page auth">
        <div class="card form-card">
          <div class="card-head">${sticker('heart', 'sm')}<h2>Grubu ben kuracağım</h2></div>
          <p class="muted small">Sana 6 haneli bir kod verilir, onu WhatsApp'tan gönderirsin.</p>
          <button class="btn primary big" id="create-pair">Grup oluştur</button>
        </div>
        <form class="card form-card" id="join-form">
          <div class="card-head">${sticker('notebook', 'sm')}<h2>Bana kod geldi</h2></div>
          <input name="code" class="code-input" placeholder="K7PX2M" maxlength="6" autocapitalize="characters" required aria-label="Grup kodu">
          <button class="btn secondary big">Gruba katıl</button>
        </form>
        <button class="btn text" id="logout">Çıkış yap</button>
      </div>
    </div>`;
  $('#create-pair').onclick = () => guard(async () => {
    const code = await S.store.createPair(S.uid);
    openSheet(`<p class="hand sheet-hand">grup kodun hazır</p><div class="code">${esc(code)}</div>
      <p class="muted small center">Bu kodu gönder. O "Bana kod geldi" kısmına yazınca bağlanırsınız. Kodu sonra Ayarlar'da da görebilirsin.</p>
      <button class="btn primary big" id="share-code">${icon('share')}<span>Kodu paylaş</span></button>
      <button class="btn text" data-close>Tamam</button>`);
    $('#share-code').onclick = () => shareCode(code);
  });
  $('#join-form').onsubmit = (e) => { e.preventDefault(); guard(() => S.store.joinPair(S.uid, e.target.code.value), 'Gruba katıldın'); };
  $('#logout').onclick = () => S.store.signOut();
}

/* =========================================================
   Ortak parçalar
   ========================================================= */
function personStats(p, today = L.todayStr()) {
  const mins = L.minutesByDay(S.logs, p.id);
  const status = (d) => L.dayStatus(p, mins, d);
  const ws = L.weekStart(today);
  const weekLogs = S.logs.filter((l) => l.uid === p.id && l.date >= ws && l.date <= today);
  return {
    mins, status,
    streak: L.streak(status, today),
    todayMin: mins[today] || 0,
    goalMin: L.goalHoursFor(p, today) * 60,
    weekMin: weekLogs.reduce((a, l) => a + (+l.minutes || 0), 0),
    weekQ: weekLogs.reduce((a, l) => a + (+l.d || 0) + (+l.y || 0) + (+l.b || 0), 0),
    weekLogs,
  };
}
const jointStreak = (ms, ps, today = L.todayStr()) => L.streak((d) => L.jointStatus(ms.status(d), ps.status(d)), today);
const examTotal = (e) => EXAM_SECTIONS[e.type].reduce((a, s) => a + L.net(e.sections?.[s.key]?.d, e.sections?.[s.key]?.y), 0);

// Bir günün ikiniz için durumu: both, me, her, frozen, none, before, future
function dayCls(ms, ps, d, today) {
  if (d > today) return 'future';
  const a = ms.status(d), b = ps ? ps.status(d) : null;
  if (!ps) return a === 'met' ? 'both' : a === 'frozen' ? 'frozen' : a === 'before' ? 'before' : 'none';
  if (a === 'before' && b === 'before') return 'before';
  const ok = (s) => s === 'met' || s === 'frozen';
  if (a === 'met' && b === 'met') return 'both';
  if (ok(a) && ok(b)) return 'frozen';
  if (a === 'met') return 'me';
  if (b === 'met') return 'her';
  return 'none';
}

function mring(pct, color, size = 64, sw = 8) {
  const r = (size - sw) / 2, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(1, pct)));
  const h = size / 2;
  return `<svg class="mring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${h}" cy="${h}" r="${r}" class="mr-bg" stroke-width="${sw}"/>
    <circle cx="${h}" cy="${h}" r="${r}" class="mr-fg" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${C}" stroke-dashoffset="${off}" data-c="${C}" data-off="${off}" transform="rotate(-90 ${h} ${h})"/>
  </svg>`;
}
function animRings(root) {
  if (RM || !entering()) return;
  $$('.mr-fg', root).forEach((c) => c.animate([{ strokeDashoffset: c.dataset.c }, { strokeDashoffset: c.dataset.off }], { duration: 1100, easing: EASE }));
}

function seg(id, items, current) {
  return `<div class="seg" id="${id}" role="tablist">${items.map(([v, t]) => `<button type="button" data-v="${esc(v)}" class="${v === current ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>`;
}
function bindSeg(id, fn) { $$(`#${id} button`).forEach((b) => (b.onclick = () => fn(b.dataset.v))); }
function bindGo(root = document) { $$('[data-go]', root).forEach((b) => (b.onclick = () => go(b.dataset.go))); }

const myCurriculum = () => (Array.isArray(S.profile?.myCurriculum) && S.profile.myCurriculum.length ? S.profile.myCurriculum : null);
const mySubjects = () => myCurriculum()?.map((x) => x.s) || SUBJECT_NAMES;
const firstSubject = (...want) => want.find((x) => x && mySubjects().includes(x)) || mySubjects()[0];
function allTopicGroups(subject) {
  const mine = myCurriculum()?.find((x) => x.s === subject);
  const groups = mine ? [{ group: 'Konularım', topics: [...mine.t] }] : (SUBJECTS[subject] || []).map((gr) => ({ ...gr }));
  const custom = (S.pair?.customTopics || []).filter((c) => c.subject === subject).map((c) => c.topic);
  if (custom.length) groups.push({ group: 'Eklediğimiz konular', topics: custom });
  return groups;
}
function topicOptions(subject, sel) {
  return allTopicGroups(subject).map((gr) =>
    `<optgroup translate="no" label="${esc(gr.group)}">${gr.topics.map((t) => `<option ${t === sel ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`,
  ).join('') + `<option value="${OTHER}">+ Yeni konu ekle</option>`;
}
async function resolveTopic(subject, selectEl, otherEl) {
  if (selectEl.value !== OTHER) return selectEl.value;
  const topic = otherEl.value.trim();
  if (!topic) throw new Error('Yeni konunun adını yaz.');
  if (!allTopicGroups(subject).some((g) => g.topics.includes(topic))) await S.store.addCustomTopic(S.pairId, subject, topic);
  return topic;
}
function subjectGrid(selected) {
  return mySubjects().map((s) => `
    <button type="button" class="subj ${s === selected ? 'on' : ''}" data-s="${esc(s)}" style="--sc:${meta(s).color};--st:${meta(s).tint}" aria-pressed="${s === selected}">
      ${subjStk(s)}<span>${esc(s)}</span></button>`).join('');
}
function emptyState(st, text, btnLabel, route) {
  return `<div class="empty-box">${sticker(st, 'empty-stk')}<p>${text}</p>${btnLabel ? `<button class="btn secondary" data-go="${route}">${btnLabel}</button>` : ''}</div>`;
}
function relTime(l, today) {
  if (l.createdAt && l.date === today) {
    const min = Math.floor((Date.now() - l.createdAt) / 60000);
    if (min < 1) return 'az önce';
    if (min < 60) return `${min} dk önce`;
    if (min < 24 * 60) return `${Math.floor(min / 60)} sa önce`;
  }
  if (l.date === today) return 'bugün';
  if (l.date === L.addDays(today, -1)) return 'dün';
  return L.dayMonth(l.date);
}
const dayTitle = (d, today) => (d === today ? 'Bugün' : d === L.addDays(today, -1) ? 'Dün' : L.longDate(d));

/* =========================================================
   ANA SAYFA
   ========================================================= */
const R1 = 52, R2 = 37, C1 = 2 * Math.PI * R1, C2 = 2 * Math.PI * R2;
const CHEER_KEY = 'ortak-calisma-guc-goruldu';

// YKS'nin ilk oturumu sabah 10.15'te başlar
function examAt() {
  const [y, m, d] = (S.pair?.examDate || DEFAULT_EXAM_DATE).split('-').map(Number);
  return new Date(y, m - 1, d, 10, 15).getTime();
}
function greeting(h) {
  if (h >= 5 && h < 11) return ['sabahı', 'Günaydın'];
  if (h >= 11 && h < 17) return ['öğleden sonrası', 'Merhaba'];
  if (h >= 17 && h < 22) return ['akşamı', 'İyi akşamlar'];
  return ['gecesi', 'İyi geceler'];
}
// İkinizin hedefi aynı üniversiteyse "İTÜ'de buluşmaya"
function meetLine(m, p) {
  const uni = (u) => (u?.targetDept || '').trim().split(/\s+/)[0];
  if (p && uni(m) && uni(m) === uni(p)) return `${locative(uni(m))} buluşmaya`;
  if (m.targetDept) return `${m.targetDept} hedefine`;
  return 'büyük güne';
}

function openCheerSheet() {
  const p = partner();
  if (!p) return shareCode(S.pairId);
  let text = CHEERS[0];
  openSheet(`<p class="hand sheet-hand">${esc(dative(firstName(p)))} güç gönder</p>
    <div class="cheer-list" id="cheer-list">${CHEERS.map((c, i) => `<button type="button" class="cheer-opt ${i ? '' : 'on'}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <label class="lbl">Ya da kendi notunu yaz<input id="cheer-own" maxlength="80" placeholder="Örn. akşam konuşuruz, şimdi çalış"></label>
    <button class="btn primary big" id="cheer-send">${icon('send')}<span>Gönder</span></button>
    <p class="muted small center">${esc(firstName(p))} uygulamayı açınca ana menüsünde görecek.</p>`);
  $('#cheer-list').onclick = (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    text = b.dataset.c;
    $('#cheer-own').value = '';
    $$('#cheer-list .cheer-opt').forEach((x) => x.classList.toggle('on', x === b));
    bump(b, 1.06);
  };
  $('#cheer-own').oninput = (e) => $$('#cheer-list .cheer-opt').forEach((x) => x.classList.toggle('on', !e.target.value.trim() && x.dataset.c === text));
  $('#cheer-send').onclick = async () => {
    const msg = $('#cheer-own').value.trim() || text;
    if (!p.id || p.id === S.uid) return toast('Partnerin bulunamadı. Uygulamayı kapatıp yeniden aç.', 'err');
    const ok = await guard(() => S.store.setPairInfo(S.pairId, {
      cheers: { ...(S.pair?.cheers || {}), [p.id]: { from: S.uid, at: Date.now(), text: msg } },
    }), `${dative(firstName(p))} gönderildi`);
    if (ok) { closeSheet(); confetti({ count: 50, y: 0.85 }); }
  };
}


/* =========================================================
   ANA MENÜ: uygulama açılınca ilk gelen kapak sayfası
   ========================================================= */
// Bugünün durumu için tek satırlık el yazısı not
function dayNote(ms, ps, p, streak) {
  const meDone = ms.todayMin >= ms.goalMin, herDone = ps ? ps.todayMin >= ps.goalMin : true;
  const rest = Math.max(0, ms.goalMin - ms.todayMin);
  if (meDone && herDone && p) return `İkiniz de bugünü tamamladınız. Seri ${streak} gün!`;
  if (meDone && !p) return 'Bugünün hedefi tamam!';
  if (meDone) return `Sen tamamsın. ${firstName(p)} için ${fm(ps.goalMin - ps.todayMin)} kaldı.`;
  if (p && herDone) return `${firstName(p)} bugünü bitirdi. Sana ${fm(rest)} kaldı.`;
  if (!ms.todayMin) return `Bugünkü hedefin ${fm(ms.goalMin)}. Hadi başlayalım!`;
  return `Güzel gidiyor, hedefe ${fm(rest)} kaldı.`;
}

const Menu = {
  title: 'Ana menü',
  mount(el) {
    S.usQuote = S.usQuote || randomQuote(null, true);
    S.famous = S.famous || randomFamous();
    el.innerHTML = `
      <header class="mn-top rise" style="--i:0">
        <button class="me-av" data-go="ayarlar" aria-label="Profil ve ayarlar"><span id="m-av"></span><span class="me-gear">${icon('gear')}</span></button>
        <button class="icon-btn theme-btn" id="theme-btn" aria-label="${theme() === 'dark' ? 'Açık moda geç' : 'Koyu moda geç'}">${themeIcon()}</button>
      </header>

      <section class="mn-hello rise" style="--i:1">
        <p class="hand mn-date" id="m-date"></p>
        <h1 class="mn-title" id="m-hello"></h1>
        <div class="mn-duo" id="m-duo"></div>
        <p class="pres" id="m-pres"></p>
      </section>

      <div id="m-cheer"></div>

      <section class="mn-yks rise" style="--i:2" aria-label="YKS'ye kalan süre">
        <div class="tear xl" aria-hidden="true"><span class="tear-top"><i></i><i></i></span><small>YKS'ye</small><b id="m-days">0</b><em class="hand">gün kaldı</em></div>
        <p class="yks-clock mn-clock" id="m-clock"></p>
        <p class="hand mn-meet" id="m-meet"></p>
        <p class="mn-stat" id="m-stat"></p>
      </section>

      <figure class="mn-us rise" style="--i:3" id="m-us" title="Başka bir söz için dokun">
        <blockquote class="mn-us-text" id="m-us-text"></blockquote>
        <svg class="mn-scribble" viewBox="0 0 220 14" aria-hidden="true"><path d="M4 9c28-5 58-6 88-3s72 6 124-3"/></svg>
        <figcaption>${icon('heart')}<span>ikimiz için</span></figcaption>
      </figure>

      <div class="quote-wrap rise" style="--i:4">
        <figure class="quote" id="m-quote">
          <span class="q-mark" aria-hidden="true">“</span>
          <blockquote class="q-text" id="m-q-text"></blockquote>
          <figcaption class="q-by" id="m-q-by"></figcaption>
          <button class="q-next" id="m-q-next" aria-label="Başka bir söz">${icon('refresh')}</button>
        </figure>
      </div>

      <section class="card mn-today rise" style="--i:5" id="m-today"></section>

      <div class="mn-actions rise" style="--i:6">
        <button class="mn-open" id="m-open">
          <span class="mn-spiral" aria-hidden="true">${'<i></i>'.repeat(5)}</span>
          <span class="mn-open-stk">${sticker('notebook')}</span>
          <span class="mn-open-t"><b>Defterimizi aç</b><small>seri, çalışmalar, denemeler</small></span>
          <span class="mn-open-go">${icon('right')}</span>
        </button>
        <div class="duo-links">
          <button class="dl-btn chat" data-go="sohbet">${icon('chat')}<span><b>Sohbet</b><small>yaz ya da sesli mesaj at</small></span><i class="badge" data-badge="chat" hidden></i></button>
          <button class="dl-btn alb" data-go="album">${icon('image')}<span><b>Albüm</b><small>çalışma fotoğrafları</small></span><i class="badge" data-badge="album" hidden></i></button>
        </div>
        <div id="m-cta"></div>
      </div>`;
    bindGo(el);
    $('#theme-btn').onclick = (e) => toggleTheme(e.currentTarget);
    $('#m-open').onclick = () => go('home');
    $('#m-us').onclick = () => this.us(true);
    $('#m-q-next').onclick = (e) => { e.stopPropagation(); this.famous(true); };
    $('#m-quote').onclick = () => this.famous(true);
    this.us(false);
    this.famous(false);
  },

  // Söz kağıda yeniden yazılıyormuş gibi soldan sağa belirir
  writeOn(t) {
    if (RM) return;
    t.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 800, easing: 'cubic-bezier(.4,0,.2,1)' });
  },
  us(next) {
    if (next) S.usQuote = randomQuote(S.usQuote.text, true);
    const t = $('#m-us-text');
    t.textContent = S.usQuote.text;
    if (next) { this.writeOn(t); this.writeOn($('#m-us .mn-scribble')); }
  },
  famous(next) {
    if (next) S.famous = randomFamous(S.famous.text);
    const t = $('#m-q-text'), by = $('#m-q-by');
    t.textContent = S.famous.text;
    by.textContent = S.famous.by;
    if (next) {
      this.writeOn(t);
      if (!RM) by.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 600, fill: 'backwards' });
      bump($('#m-q-next .ico'), 1);
    }
  },

  update() {
    const now = new Date();
    const today = L.todayStr();
    const m = me(), p = partner();
    const ms = personStats(m, today), ps = p ? personStats(p, today) : null;
    const streak = p ? jointStreak(ms, ps, today) : ms.streak;

    // Selamlama
    const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const [part, hello] = greeting(now.getHours());
    $('#m-date').textContent = `${DAYS[now.getDay()]} ${part}, ${L.dayMonth(today)}`;
    $('#m-hello').innerHTML = `${esc(hello)}<br>${esc(firstName(m))}`;
    const avKey = `${photoOf(m).length}-${m.name}`;
    if ($('#m-av').dataset.k !== avKey) { $('#m-av').innerHTML = avatar(m, 'lg'); $('#m-av').dataset.k = avKey; }

    // İkiniz ve ortak seri
    const duoKey = `${photoOf(m).length}-${m.name}-${p ? `${photoOf(p).length}-${p.name}` : '-'}-${streak}`;
    const duo = $('#m-duo');
    if (duo.dataset.k !== duoKey) {
      duo.dataset.k = duoKey;
      duo.innerHTML = p
        ? `<span class="mn-avs">${avatar(m, 'sm')}${avatar(p, 'sm')}</span>
           <b>${esc(firstName(m))} ve ${esc(firstName(p))}</b>
           <span class="mn-streak ${streak ? 'on' : ''}">${icon('flame')}${streak} gün seri</span>`
        : `<span class="mn-avs">${avatar(m, 'sm')}<span class="av sm ghost-av">?</span></span>
           <span class="mn-wait">Partnerin bekleniyor. Kod: <b>${esc(S.pairId)}</b></span>`;
    }

    // Partnerin canlı durumu
    const mp = $('#m-pres');
    if (p) mp.dataset.pres = p.id; else { delete mp.dataset.pres; mp.innerHTML = ''; }

    // Partnerden gelen güç notu
    const ch = S.pair?.cheers?.[S.uid];
    const seen = +localStorage.getItem(CHEER_KEY) || 0;
    const showCheer = ch && p && ch.from === p.id && ch.at > seen && Date.now() - ch.at < 3 * 86400000;
    const box = $('#m-cheer');
    if (!showCheer) box.innerHTML = '';
    else if (box.dataset.at !== String(ch.at)) {
      const from = userOf(ch.from);
      box.innerHTML = `<section class="cheer ${entering() ? 'rise' : 'pop-in'}" style="--i:2">
        ${sticker('heart', 'beat')}
        <div class="cheer-text"><b>${esc(firstName(from))} sana güç gönderdi</b><p class="hand">${esc(ch.text)}</p><small>${ago(ch.at)}</small></div>
        <button class="del" id="cheer-x" aria-label="Kapat">${icon('x')}</button></section>`;
      $('#cheer-x').onclick = () => {
        localStorage.setItem(CHEER_KEY, ch.at);
        const c = $('#m-cheer .cheer');
        const done = () => { box.innerHTML = ''; box.dataset.at = ''; };
        if (RM) return done();
        c.animate([{ opacity: 1, transform: 'none', height: `${c.offsetHeight}px`, marginBottom: '18px' }, { opacity: 0, transform: 'scale(.9)', height: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 320, easing: EASE }).finished.then(done);
      };
    }
    box.dataset.at = showCheer ? String(ch.at) : '';

    // YKS
    const left = Math.max(0, examAt() - Date.now());
    const days = Math.floor(left / 86400000);
    countK('m-days', $('#m-days'), days);
    $('#m-meet').textContent = meetLine(m, p);
    const hours = Math.round(days * (ms.goalMin + (ps ? ps.goalMin : 0)) / 60).toLocaleString('tr');
    $('#m-stat').innerHTML = p
      ? `İkiniz her gün hedefinizi tutarsanız sınava kadar birlikte <b>${hours} saat</b> çalışmış olacaksınız.`
      : `Her gün hedefini tutarsan sınava kadar <b>${hours} saat</b> çalışmış olacaksın.`;

    // Bugün
    const bar = (u, st) => {
      const ok = st.todayMin >= st.goalMin;
      const pct = Math.min(100, Math.round((st.todayMin / st.goalMin) * 100));
      return `<div class="mn-row ${ok ? 'ok' : ''}" style="--c:${colorOf(u.id)}">
        ${avatar(u, 'xs')}<span class="mn-row-n">${u.id === S.uid ? 'Sen' : esc(firstName(u))}</span>
        <span class="mn-bar"><i style="width:${pct}%"></i></span>
        <span class="mn-row-v">${ok ? `<span class="lg-ok">${icon('check')}</span>` : ''}<b>${fm(st.todayMin)}</b><small>/ ${fm(st.goalMin)}</small></span>
      </div>`;
    };
    $('#m-today').innerHTML = `
      <div class="card-head">${sticker('target', 'sm')}<h2>Bugün</h2></div>
      ${bar(m, ms)}${p ? bar(p, ps) : ''}
      <p class="hand mn-note">${esc(dayNote(ms, ps, p, streak))}</p>`;

    // Sayaç düğmesi
    const t = Timer.get();
    const cta = $('#m-cta');
    const ctaKey = t ? (t.runningSince ? 'run' : 'pause') : 'none';
    if (cta.dataset.k !== ctaKey) {
      cta.dataset.k = ctaKey;
      if (t) {
        cta.innerHTML = `<button class="run-card ${t.runningSince ? 'running' : ''}" id="m-run">
          <span class="run-dot"></span>
          <span class="run-text"><small>${t.runningSince ? 'Sayaç çalışıyor' : 'Sayaç duraklatıldı'}</small><b class="clock-sm" id="m-run-clock"></b></span>
          <span class="run-go">Aç${icon('right')}</span></button>`;
        $('#m-run').onclick = () => go('sayac');
      } else {
        cta.innerHTML = `<button class="btn secondary big mn-start" id="m-start">${icon('play')}<span>Hemen çalışmaya başla</span></button>`;
        $('#m-start').onclick = () => { Timer.start(); go('sayac'); };
      }
    }

    // Saniyede bir: YKS saati ve çalışan sayaç
    startTick(() => {
      const c = $('#m-clock');
      if (c) {
        const ms2 = Math.max(0, examAt() - Date.now());
        c.innerHTML = `<b>${pad2(Math.floor(ms2 / 3600000) % 24)}</b><i>sa</i><b>${pad2(Math.floor(ms2 / 60000) % 60)}</b><i>dk</i><b>${pad2(Math.floor(ms2 / 1000) % 60)}</b><i>sn</i>`;
      }
      const rc = $('#m-run-clock'), tt = Timer.get();
      if (rc && tt) rc.textContent = L.fmtClock(Timer.ms(tt));
    });
  },
};

const Home = {
  title: 'Ana sayfa',
  mount(el) {
    el.innerHTML = `
      <header class="home-head rise" style="--i:0">
        <div class="hh-bar">
          <button class="me-av" data-go="ayarlar" aria-label="Profil ve ayarlar"><span id="h-av"></span><span class="me-gear">${icon('gear')}</span></button>
          <button class="menu-btn" id="h-menu">${icon('left')}<span>Ana menü</span></button>
        </div>
        <p class="hand home-date" id="h-date"></p>
        <h1 class="home-hello">Defterimiz</h1>
        <p class="home-yks" id="h-yks"></p>
        <p class="pres" id="h-pres"></p>
      </header>

      <section class="card hero rise" style="--i:3" id="h-hero">
        <span class="tape" aria-hidden="true"></span>
        <div class="hero-top">
          <div class="rings" id="h-rings">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="${R1}" class="rg-bg"/>
              <circle cx="60" cy="60" r="${R1}" class="rg rg-me" id="rg-me" stroke-dasharray="${C1}" stroke-dashoffset="${C1}"/>
              <circle cx="60" cy="60" r="${R2}" class="rg-bg in"/>
              <circle cx="60" cy="60" r="${R2}" class="rg rg-her" id="rg-her" stroke-dasharray="${C2}" stroke-dashoffset="${C2}"/>
            </svg>
            <div class="rings-mid"><span class="hero-flame" id="h-flame"></span><b id="h-streak">0</b><small>gün seri</small></div>
          </div>
          <div class="legend-col" id="h-legend"></div>
        </div>
        <p class="hand hero-note" id="h-note"></p>
        <div class="weekdots" id="h-week"></div>
      </section>

      <div id="h-closed"></div>
      <div class="rise" style="--i:4" id="h-cta"></div>

      <div class="notes" id="h-notes">
        ${noteBtn('calis', 'pencil', 'n-yellow rise', 'Çalışma ekle', '<span id="n-calis"></span>', 5, 'data-go="calis"')}
        ${noteBtn('deneme', 'exam', 'n-pink rise', 'Deneme ekle', '<span id="n-deneme"></span>', 6, 'data-go="deneme"')}
        ${noteBtn('konu', 'target', 'n-green rise', 'Ortak konu', '<span id="n-konu"></span>', 7, 'data-go="konu"')}
        <button class="note n-blue rise" id="n-cheer" style="--i:8"><span class="note-stk">${sticker('heart')}</span><b id="n-cheer-t"></b><small id="n-cheer-s"></small></button>
      </div>

      <section class="card rise" style="--i:9" id="h-weekc"></section>
      <section class="card lined rise" style="--i:10" id="h-feed"></section>`;
    bindGo(el);
    $('#h-menu').onclick = () => go('menu');
    $('#n-cheer').onclick = openCheerSheet;
  },

  update() {
    const now = new Date();
    const today = L.todayStr();
    const m = me(), p = partner();
    const ms = personStats(m, today), ps = p ? personStats(p, today) : null;
    const meDone = ms.todayMin >= ms.goalMin, herDone = ps ? ps.todayMin >= ps.goalMin : true;

    // Başlık
    const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const [part, hello] = greeting(now.getHours());
    $('#h-date').textContent = `${DAYS[now.getDay()]} ${part}, ${L.dayMonth(today)}`;
    const avKey = `${photoOf(m).length}-${m.name}`;
    if ($('#h-av').dataset.k !== avKey) { $('#h-av').innerHTML = avatar(m, 'lg'); $('#h-av').dataset.k = avKey; }

    const hp = $('#h-pres');
    if (p) hp.dataset.pres = p.id; else { delete hp.dataset.pres; hp.innerHTML = ''; }

    // YKS'ye kalan gün (büyük sayaç ana menüde)
    const ydays = Math.floor(Math.max(0, examAt() - Date.now()) / 86400000);
    $('#h-yks').innerHTML = `${icon('calendar')}<span>YKS'ye <b>${ydays.toLocaleString('tr')}</b> gün</span>`;

    // Halkalar
    $('#h-rings').classList.toggle('solo', !p);
    const setRing = (id, C, pct) => {
      const c = $(id);
      requestAnimationFrame(() => requestAnimationFrame(() => { c.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, pct))); }));
    };
    setRing('#rg-me', C1, ms.todayMin / ms.goalMin);
    setRing('#rg-her', C2, p ? ps.todayMin / ps.goalMin : 0);

    // Seri
    const streak = p ? jointStreak(ms, ps, today) : ms.streak;
    const lit = streak > 0 || (meDone && herDone);
    const fl = $('#h-flame');
    if (fl.dataset.s !== String(lit)) { fl.innerHTML = sticker(lit ? 'flame' : 'flameOff'); fl.dataset.s = String(lit); }
    fl.classList.toggle('alive', lit);
    $('#h-hero').classList.toggle('done', meDone && herDone);
    countK('streak', $('#h-streak'), streak);

    // İsimler ve süreler
    const row = (u, st, key) => {
      const ok = st.todayMin >= st.goalMin;
      return `<div class="lg ${ok ? 'ok' : ''}" style="--c:${colorOf(u.id)}">
        <p class="lg-name">${avatar(u, 'xs')}${u.id === S.uid ? 'Sen' : esc(firstName(u))}${ok ? `<span class="lg-ok">${icon('check')}</span>` : ''}</p>
        <p class="lg-val"><b id="lg-${key}">0 dk</b><small>/ ${fm(st.goalMin)}</small></p>
      </div>`;
    };
    const lp = leftPartner();
    $('#h-legend').innerHTML = row(m, ms, 'me') + (p ? row(p, ps, 'her') : lp ? `
      <div class="lg invite"><p class="lg-name"><span class="av xs ghost-av">?</span>${esc(lp.name)}</p><p class="small muted">gruptan ayrıldı</p></div>` : `
      <div class="lg invite"><p class="lg-name"><span class="av xs ghost-av">?</span>Partnerin</p><p class="small muted">Kodu gönder: <b>${esc(S.pairId)}</b></p></div>`);
    const hc = $('#h-closed');
    if (hc) hc.innerHTML = lp ? closedCardHTML(lp) : '';
    $('#h-new-group')?.addEventListener('click', () => openLeaveSheet(true));
    countK('lg-me', $('#lg-me'), ms.todayMin, fm);
    if (p) countK('lg-her', $('#lg-her'), ps.todayMin, fm);

    // El yazısı not
    $('#h-note').textContent = dayNote(ms, ps, p, streak);

    // Haftanın günleri
    const ws = L.weekStart(today);
    $('#h-week').innerHTML = Array.from({ length: 7 }, (_, i) => {
      const d = L.addDays(ws, i), cls = dayCls(ms, ps, d, today);
      const inner = cls === 'both' ? icon('flame') : cls === 'frozen' ? icon('snow') : '';
      return `<span class="wd ${cls} ${d === today ? 'today' : ''}" style="--i:${i}"><i>${inner}</i><em>${WEEK_SHORT[i]}</em></span>`;
    }).join('');

    // Sayaç düğmesi
    const t = Timer.get();
    const cta = $('#h-cta');
    if (t) {
      cta.innerHTML = `<button class="run-card ${t.runningSince ? 'running' : ''}" id="h-run">
        <span class="run-dot"></span>
        <span class="run-text"><small>${t.runningSince ? 'Sayaç çalışıyor' : 'Sayaç duraklatıldı'}</small><b class="clock-sm" id="h-clock"></b></span>
        <span class="run-go">Aç${icon('right')}</span></button>`;
      $('#h-run').onclick = () => go('sayac');
    } else {
      cta.innerHTML = `<button class="btn primary big cta" id="h-start"><span class="cta-ic">${icon('play')}</span><span>Çalışmaya başla</span></button>`;
      $('#h-start').onclick = () => { Timer.start(); go('sayac'); };
    }
    // Saniyede bir: çalışan sayaç
    startTick(() => {
      const hc = $('#h-clock'), tt = Timer.get();
      if (hc && tt) hc.textContent = L.fmtClock(Timer.ms(tt));
    });

    // Kartlar
    const todayLogs = S.logs.filter((l) => l.uid === S.uid && l.date === today).length;
    $('#n-calis').textContent = todayLogs ? `Bugün ${todayLogs} kayıt` : 'Bugün henüz yok';
    const myEx = S.exams.filter((e) => e.uid === S.uid).sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
    const lastEx = myEx[myEx.length - 1];
    if (lastEx) {
      const same = myEx.filter((e) => e.type === lastEx.type);
      const prev = same[same.length - 2];
      const delta = prev ? examTotal(lastEx) - examTotal(prev) : null;
      $('#n-deneme').innerHTML = `Son ${lastEx.type} ${L.fmtNet(examTotal(lastEx))}${delta !== null ? ` <span class="mini-delta ${delta >= 0 ? 'up' : 'down'}">${icon(delta >= 0 ? 'up' : 'down')}${L.fmtNet(Math.abs(delta))}</span>` : ''}`;
    } else $('#n-deneme').textContent = 'İlk denemeni gir';
    const wt = S.pair?.weeklyTopic;
    $('#n-konu').textContent = wt && wt.week === ws ? wt.topic : 'Bu hafta için seçin';
    $('#n-cheer-t').textContent = p ? `${dative(firstName(p))} güç gönder` : 'Kodu gönder';
    $('#n-cheer-s').textContent = p ? 'Kısa bir not yolla' : 'Partnerin katılsın';

    // Bu hafta grafiği
    const days7 = Array.from({ length: 7 }, (_, i) => L.addDays(ws, i));
    const series = [[m, ms], ...(p ? [[p, ps]] : [])];
    const maxV = Math.max(ms.goalMin, ...series.flatMap(([, st]) => days7.map((d) => st.mins[d] || 0))) * 1.15;
    $('#h-weekc').innerHTML = `
      <div class="card-head">${sticker('chart', 'sm')}<h2>Bu hafta</h2></div>
      <div class="legend-inline">${series.map(([u, st]) => `<span><i style="background:${colorOf(u.id)}"></i>${u.id === S.uid ? 'Sen' : esc(firstName(u))} <b>${fm(st.weekMin)}</b></span>`).join('')}</div>
      <div class="wchart">
        <span class="goal-line" style="bottom:${(ms.goalMin / maxV) * 100}%"><em class="hand">hedefin</em></span>
        ${days7.map((d, i) => `
        <span class="wcol ${d > today ? 'future' : ''}">${series.map(([u, st]) => `<i style="height:${Math.max(2, ((st.mins[d] || 0) / maxV) * 100)}%;background:${colorOf(u.id)};--d:${i * 50}ms"></i>`).join('')}</span>`).join('')}
      </div>
      <div class="wlabels">${days7.map((d, i) => `<em class="${d === today ? 'today' : ''}">${WEEK_SHORT[i]}</em>`).join('')}</div>`;

    // Son çalışmalar
    const recent = [...S.logs].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 4);
    $('#h-feed').innerHTML = `
      <div class="card-head">${sticker('notebook', 'sm')}<h2>Son çalışmalar</h2>${recent.length ? '<button class="link-btn" data-go="kayitlar">Tümü</button>' : ''}</div>
      ${recent.length ? `<ul class="list">${recent.map((l) => {
        const u = userOf(l.uid);
        return `<li class="row">
          ${subjStk(l.subject, 'row-stk')}
          <span class="row-main"><b>${esc(l.topic)}</b><small><span style="color:${colorOf(u.id)}">${u.id === S.uid ? 'Sen' : esc(firstName(u))}</span>, ${esc(l.subject)}</small></span>
          <span class="row-side"><b>${fm(l.minutes)}</b><small>${relTime(l, today)}</small></span>
        </li>`;
      }).join('')}</ul>` : '<p class="hand empty-hand">ilk çalışmanı ekleyince burada görünecek</p>'}`;
    bindGo($('#h-feed'));
  },
};

/* =========================================================
   SAYAÇ
   ========================================================= */
const DR = 100, DC = 2 * Math.PI * DR;
const clockHTML = (s) => s.split('').map((c) => (c === ':' ? '<i>:</i>' : `<span>${c}</span>`)).join('');

const TimerPage = {
  title: 'Sayaç',
  mount(el) {
    const ticks = Array.from({ length: 60 }, (_, i) => {
      const a = (i * 6 * Math.PI) / 180, long = i % 5 === 0;
      const r1 = long ? 108 : 111, r2 = 116;
      return `<line x1="${120 + r1 * Math.sin(a)}" y1="${120 - r1 * Math.cos(a)}" x2="${120 + r2 * Math.sin(a)}" y2="${120 - r2 * Math.cos(a)}" class="${long ? 'tk-l' : ''}"/>`;
    }).join('');
    el.innerHTML = `
      <section class="timer rise" style="--i:0">
        <div class="dial" id="t-dial">
          <svg viewBox="0 0 240 240" aria-hidden="true">
            <g class="ticks">${ticks}</g>
            <circle cx="120" cy="120" r="${DR}" class="dial-bg"/>
            <circle cx="120" cy="120" r="${DR}" class="dial-fg" id="t-prog" stroke-dasharray="${DC}" stroke-dashoffset="${DC}" transform="rotate(-90 120 120)"/>
            <circle cx="120" cy="120" r="${DR}" class="dial-fg2" id="t-prog2" stroke-dasharray="${DC}" stroke-dashoffset="${DC}" transform="rotate(-90 120 120)"/>
            <g id="t-orbit" class="orbit"><circle cx="120" cy="20" r="7"/></g>
          </svg>
          <div class="dial-mid">
            <div class="clock" id="t-clock" aria-live="off"></div>
            <p class="hand" id="t-state"></p>
          </div>
        </div>
        <p class="dial-sub" id="t-sub"></p>
      </section>
      <div class="t-controls rise" style="--i:1" id="t-actions"></div>
      <div class="brk rise" style="--i:1" id="t-break"></div>
      <p class="hint rise" style="--i:2">Uygulamayı kapatsan da sayaç saymaya devam eder. Bitirince süre çalışma formuna yazılır.</p>`;
    this.render();
  },
  render() {
    const t = Timer.get();
    const a = $('#t-actions');
    const side = (act, ic, label, show) => `<div class="tc ${show ? '' : 'ghost'}"><button class="tbtn" data-a="${act}" aria-label="${label}" ${show ? '' : 'tabindex="-1"'}>${icon(ic)}</button><span>${label}</span></div>`;
    const onBreak = !!t?.breakSince;
    const mainAct = !t ? 'start' : t.runningSince ? 'pause' : 'resume';
    const mainLbl = { start: 'Başlat', pause: 'Duraklat', resume: 'Devam et' }[mainAct];
    a.innerHTML = `
      ${side('reset', 'reset', 'Sıfırla', t && !t.runningSince)}
      <div class="tc main"><button class="tbtn big ${mainAct === 'pause' ? 'pause' : 'play'}" data-a="${mainAct}" aria-label="${mainLbl}">${icon(mainAct === 'pause' ? 'pause' : 'play')}</button><span>${mainLbl}</span></div>
      ${side('finish', 'check', 'Bitir', !!t)}`;
    const b = $('#t-break');
    b.innerHTML = !t ? ''
      : onBreak
        ? `<div class="brk-card">
            <span class="brk-cup">${icon('coffee')}<i></i><i></i></span>
            <div class="brk-t"><small>Moladasın</small><b id="t-brk-now">0:00</b><span id="t-brk-total"></span></div>
            <button class="btn primary brk-end" data-a="resume">${icon('play')}<span>Molayı bitir</span></button>
          </div>`
        : `<button class="brk-btn" data-a="break">${icon('coffee')}<span>Molaya gir</span><small id="t-brk-total"></small></button>`;
    $$('[data-a]', a).forEach((x) => (x.onclick = () => this.act(x.dataset.a)));
    $$('[data-a]', b).forEach((x) => (x.onclick = () => this.act(x.dataset.a)));
    $('#t-dial').classList.toggle('running', !!t?.runningSince);
    $('#t-dial').classList.toggle('on-break', onBreak);
    const m = me(), today = L.todayStr();
    const st = personStats(m, today);
    startTick(() => {
      const cur = Timer.get();
      const ms = Timer.ms(cur);
      const c = $('#t-clock');
      if (!c) return;
      c.innerHTML = clockHTML(L.fmtClock(ms));
      $('#t-state').textContent = !cur ? 'hazır olduğunda başla' : cur.runningSince ? TIMER_LINES[Math.floor(ms / 20000) % TIMER_LINES.length] : cur.breakSince ? 'kahveni al, birazdan devam' : 'duraklatıldı';
      const bt = Timer.breakMs(cur);
      const now$ = $('#t-brk-now'), tot$ = $('#t-brk-total');
      if (now$ && cur?.breakSince) now$.textContent = L.fmtClock(Date.now() - cur.breakSince);
      if (tot$) tot$.textContent = bt >= 60000 ? `toplam mola ${fm(Math.floor(bt / 60000))}` : cur?.breakSince ? '' : 'henüz mola yok';
      const total = st.todayMin + ms / 60000;
      $('#t-prog').style.strokeDashoffset = DC * (1 - Math.min(1, total / st.goalMin));
      const lap2 = Math.max(0, Math.min(1, (total - st.goalMin) / st.goalMin));
      $('#t-prog2').style.strokeDashoffset = DC * (1 - lap2);
      $('#t-dial').classList.toggle('lap2', lap2 > 0);
      $('#t-orbit').style.transform = `rotate(${Math.floor(ms / 1000) * 6}deg)`;
      $('#t-sub').innerHTML = `Bugün toplam <b>${fm(total)}</b> / ${fm(st.goalMin)}${lap2 > 0 ? `<span class="lap2-tag">2. tur</span>` : ''}`;
    });
  },
  act(a) {
    const t = Timer.get(), now = Date.now();
    if (a === 'start') Timer.start();
    if (a === 'pause') Timer.set({ ...t, acc: t.acc + (now - t.runningSince), runningSince: null });
    if (a === 'break') Timer.set({ ...t, acc: t.acc + (t.runningSince ? now - t.runningSince : 0), runningSince: null, breakSince: now });
    if (a === 'resume') Timer.set({ ...t, runningSince: now, breakSince: null, breakAcc: (t.breakAcc || 0) + (t.breakSince ? now - t.breakSince : 0) });
    if (a === 'reset') { if (!confirm('Sayaç sıfırlansın mı? Bu süre kaydedilmez.')) return; Timer.set(null); }
    if (a === 'finish') {
      const minutes = Math.max(1, Math.round(Timer.ms(t) / 60000));
      const breakMin = Math.round(Timer.breakMs(t) / 60000);
      const date = L.dateStr(new Date(t.startedAt));
      Timer.set(null);
      return go('calis', { minutes, breakMin, date, fromTimer: true }, { replace: true });
    }
    bump($('#t-actions .tbtn.big'), 1.08);
    this.render();
    if (a === 'break') bump($('#t-break .brk-card'), 1.05);
  },
};

/* =========================================================
   ÇALIŞMA EKLE
   ========================================================= */
const TICK = 12; // her 5 dakika bir çentik, 12 piksel
function rulerHTML() {
  let s = '';
  for (let v = 0; v <= 600; v += 5) s += `<span class="tk ${v % 60 === 0 ? 'h' : v % 30 === 0 ? 'm' : ''}">${v % 60 === 0 ? `<em>${v / 60} sa</em>` : ''}</span>`;
  return `<div class="ruler-wrap"><div class="ruler" id="ruler"><div class="ruler-track">${s}</div></div><span class="needle" aria-hidden="true"></span></div>`;
}

const MILESTONES = {
  3: 'Üç gün üst üste. Alışkanlık başlıyor.',
  7: 'Tam bir hafta! Birlikte hiç bırakmadınız.',
  14: 'İki hafta oldu. Artık bu sizin düzeniniz.',
  21: 'Üç hafta! Bir alışkanlığın oturması için gereken süre bu kadar.',
  30: 'Bir ay! Bu seri gerçekten size ait.',
  50: 'Elli gün. Pes etmeyen ikili.',
  75: 'Yetmiş beş gün. Çoğu kişi çoktan bırakmıştı.',
  100: 'Yüz gün! Hedef her gün biraz daha yakın.',
  150: 'Yüz elli gün. Bu artık bir karakter.',
  200: 'İki yüz gün! Muhteşemsiniz.',
  365: 'Bir yıl! İnanılmazsınız.',
};

const AddStudy = {
  title: 'Çalışma ekle',
  mount(el) {
    const pr = S.params; S.params = {};
    const last = S.lastLog || {};
    const st = {
      subject: pr.subject || firstSubject(last.subject, 'Matematik'),
      topic: pr.topic || (pr.subject ? null : last.topic),
      minutes: pr.minutes || 0,
      breakMin: pr.breakMin || 0,
      touched: false,
      test: last.test ?? true,
      lecture: last.lecture ?? false,
      source: last.source || '',
    };
    const srcOpt = (v) => `<option value="${esc(v)}" ${v === st.source ? 'selected' : ''}>${esc(v)}</option>`;
    const quickSrc = [...new Set(['YouTube', ...(S.recentSources || []), ...(st.source ? [st.source] : [])])].slice(0, 4);
    const today = L.todayStr();
    el.innerHTML = `
      <form id="sf" novalidate style="--sc:${meta(st.subject).color}">
        ${pr.fromTimer ? `<p class="banner-ok rise" style="--i:0">${sticker('timer', 'sm')}<span>Sayaç <b>${fm(st.minutes)}</b> saydı${pr.breakMin ? `, ayrıca <b>${fm(pr.breakMin)}</b> mola verdin` : ''}. Ders ve konuyu seçip kaydet.</span></p>` : ''}
        <section class="field rise" style="--i:1">
          <h2 class="field-title">Hangi ders?</h2>
          <div class="subjects" id="subj">${subjectGrid(st.subject)}</div>
        </section>
        <section class="field rise" style="--i:2">
          <label class="field-title" for="topic">Konu</label>
          <select id="topic">${topicOptions(st.subject, st.topic)}</select>
          <input id="other" class="hidden" placeholder="Yeni konunun adı" maxlength="60" aria-label="Yeni konunun adı">
          <p class="field-hint hidden" id="other-hint">Eklediğin konu ikinizin listesinde de görünür.</p>
        </section>
        <section class="field card dur-card rise" style="--i:3">
          <div class="dur-head"><h2 class="field-title">Ne kadar çalıştın?</h2><output id="dur" aria-live="polite"></output></div>
          ${rulerHTML()}
          <div class="chips">${[30, 45, 60, 90, 120, 180].map((v) => `<button type="button" class="chip" data-min="${v}">${fm(v)}</button>`).join('')}</div>
        </section>
        <section class="field rise" style="--i:4">
          <h2 class="field-title">Nasıl çalıştın? <span class="opt">birini ya da ikisini seç</span></h2>
          <div class="kind" id="kind">
            <button type="button" class="kind-opt ${st.test ? 'on' : ''}" data-k="test" aria-pressed="${st.test}">${sticker('exam', 'kind-stk')}<span><b>Soru çözdüm</b><small>doğru, yanlış, boş gir</small></span><i class="kind-check">${icon('check')}</i></button>
            <button type="button" class="kind-opt ${st.lecture ? 'on' : ''}" data-k="lecture" aria-pressed="${st.lecture}">${sticker('book', 'kind-stk')}<span><b>Konu anlatımı</b><small>video izledim, kitaptan okudum</small></span><i class="kind-check">${icon('check')}</i></button>
          </div>
        </section>
        <section class="field rise ${st.test ? '' : 'hidden'}" style="--i:4" id="qsec">
          <h2 class="field-title">Çözdüğün sorular</h2>
          <div class="qgrid">
            <label class="q q-good"><span>Doğru</span><input id="qd" type="number" inputmode="numeric" min="0" max="999" placeholder="0"></label>
            <label class="q q-bad"><span>Yanlış</span><input id="qy" type="number" inputmode="numeric" min="0" max="999" placeholder="0"></label>
            <label class="q q-empty"><span>Boş</span><input id="qb" type="number" inputmode="numeric" min="0" max="999" placeholder="0"></label>
          </div>
          <p class="net-line" id="netline"></p>
        </section>
        <section class="field rise" style="--i:5">
          <label class="field-title" for="src">Kaynak <span class="opt">nereden çalıştın</span></label>
          <div class="src-quick" id="src-quick">${quickSrc.map((v) => `<button type="button" class="chip src-chip ${v === st.source ? 'on' : ''} ${v === 'YouTube' ? 'yt' : ''}" data-src="${esc(v)}">${v === 'YouTube' ? '<i class="yt-ic"></i>' : ''}${esc(v)}</button>`).join('')}</div>
          <select id="src">
            <option value="" ${st.source ? '' : 'selected'}>Kaynak seç (isteğe bağlı)</option>
            <optgroup label="Video">${VIDEO.map(srcOpt).join('')}</optgroup>
            <optgroup label="Yayınlar">${PUBLISHERS.map(srcOpt).join('')}</optgroup>
            <optgroup label="Diğer">${OTHER_SOURCES.map(srcOpt).join('')}</optgroup>
          </select>
          <input id="src-detail" class="${NEEDS_DETAIL.has(st.source) ? '' : 'hidden'}" maxlength="60" placeholder="Kanal ya da kitap adı (isteğe bağlı)" aria-label="Kanal ya da kitap adı">
        </section>
        <section class="field rise" style="--i:5">
          <label class="field-title" for="note">Not <span class="opt">isteğe bağlı</span></label>
          <textarea id="note" class="hand-input" maxlength="300" placeholder="takıldığın yer, tekrar edeceğin kısım…"></textarea>
        </section>
        <section class="field field-inline rise" style="--i:6">
          <label class="field-title" for="date">Tarih</label>
          <input type="date" id="date" value="${pr.date || today}" max="${today}">
        </section>
        <div class="savebar"><button class="btn primary big">Çalışmayı kaydet</button></div>
      </form>`;

    const ruler = $('#ruler');
    const syncOther = () => {
      const on = $('#topic').value === OTHER;
      $('#other').classList.toggle('hidden', !on);
      $('#other-hint').classList.toggle('hidden', !on);
      if (on) $('#other').focus();
    };
    const durEl = $('#dur');
    const syncDur = () => { durEl.textContent = st.minutes ? fm(st.minutes) : '0 dk'; };
    const syncNet = () => {
      const d = +$('#qd').value || 0, y = +$('#qy').value || 0;
      $('#netline').innerHTML = d + y
        ? `Net <b>${L.fmtNet(L.net(d, y))}</b>, başarı <b>%${Math.round((d / (d + y)) * 100)}</b>`
        : '4 yanlış 1 doğruyu götürür. Net kendiliğinden hesaplanır.';
    };
    // Kod cetveli kaydırırken ara değerler süreyi değiştirmesin
    let progUntil = 0;
    const scrollTo = (v, smooth) => {
      progUntil = performance.now() + (smooth && !RM ? 700 : 80);
      ruler.scrollTo({ left: (v / 5) * TICK, behavior: smooth && !RM ? 'smooth' : 'auto' });
    };

    $('#subj').onclick = (e) => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      st.subject = b.dataset.s;
      $('#subj').innerHTML = subjectGrid(st.subject);
      bump($(`[data-s="${CSS.escape(st.subject)}"] .stk`, $('#subj')), 1.25);
      $('#sf').style.setProperty('--sc', meta(st.subject).color);
      $('#topic').innerHTML = topicOptions(st.subject);
      syncOther();
    };
    $('#topic').onchange = syncOther;

    // Cetvel: kullanıcı kaydırınca süre değişir
    let raf = 0;
    const markTouched = () => { st.touched = true; progUntil = 0; };
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => ruler.addEventListener(ev, markTouched, { passive: true }));
    ruler.addEventListener('scroll', () => {
      if (!st.touched || raf || performance.now() < progUntil) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const v = Math.max(0, Math.min(600, Math.round(ruler.scrollLeft / TICK) * 5));
        if (v !== st.minutes) { st.minutes = v; syncDur(); }
      });
    }, { passive: true });
    $$('[data-min]', el).forEach((b) => (b.onclick = () => { st.minutes = +b.dataset.min; syncDur(); bump(durEl); scrollTo(st.minutes, true); }));
    ['qd', 'qy'].forEach((id) => ($('#' + id).oninput = syncNet));
    syncDur(); syncNet();

    // Nasıl çalıştın: soru çözümü ve/veya konu anlatımı
    $('#kind').onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const k = b.dataset.k;
      st[k] = !st[k];
      b.classList.toggle('on', st[k]);
      b.setAttribute('aria-pressed', String(st[k]));
      bump(b, 1.04);
      $('#qsec').classList.toggle('hidden', !st.test);
    };
    // Kaynak
    const setSrc = (v) => {
      st.source = v;
      $('#src').value = v;
      $$('#src-quick .src-chip').forEach((c) => c.classList.toggle('on', c.dataset.src === v));
      $('#src-detail').classList.toggle('hidden', !NEEDS_DETAIL.has(v));
    };
    $('#src').onchange = (e) => setSrc(e.target.value);
    $('#src-quick').onclick = (e) => {
      const c = e.target.closest('[data-src]');
      if (!c) return;
      setSrc(st.source === c.dataset.src ? '' : c.dataset.src);
      bump(c, 1.08);
    };
    requestAnimationFrame(() => scrollTo(st.minutes, false));

    $('#sf').onsubmit = async (e) => {
      e.preventDefault();
      if (!st.minutes) { bump($('.dur-card'), 1.03); return toast('Ne kadar çalıştığını seç.', 'err'); }
      if (!st.test && !st.lecture) { bump($('#kind'), 1.03); return toast('Soru çözdüm ya da konu anlatımı seçeneklerinden en az birini seç.', 'err'); }
      const btn = $('#sf .savebar .btn');
      btn.disabled = true;
      const date = $('#date').value || today;
      const before = personStats(me(), today);
      const p = partner();
      const ok = await guard(async () => {
        const topic = await resolveTopic(st.subject, $('#topic'), $('#other'));
        const detail = NEEDS_DETAIL.has(st.source) ? $('#src-detail').value.trim() : '';
        await S.store.addLog({
          uid: S.uid, pairId: S.pairId, date, subject: st.subject, topic, minutes: st.minutes,
          d: st.test ? +$('#qd').value || 0 : 0, y: st.test ? +$('#qy').value || 0 : 0, b: st.test ? +$('#qb').value || 0 : 0,
          note: $('#note').value.trim(),
          test: st.test, lecture: st.lecture, source: st.source, sourceDetail: detail,
          ...(st.breakMin ? { breakMin: st.breakMin } : {}),
        });
        S.lastLog = { subject: st.subject, topic, test: st.test, lecture: st.lecture, source: st.source };
        if (st.source) S.recentSources = [st.source, ...(S.recentSources || []).filter((x) => x !== st.source)].slice(0, 3);
      });
      if (!ok) { btn.disabled = false; return; }
      const reached = date === today && before.todayMin < before.goalMin && before.todayMin + st.minutes >= before.goalMin;
      if (reached) {
        const ps = p && personStats(p, today);
        if (ps && ps.todayMin >= ps.goalMin) {
          const n = jointStreak(personStats(me(), today), ps, today);
          const special = MILESTONES[n];
          celebrate({ sticker: 'flame', note: special ? 'dönüm noktası' : 'ortak seri', title: `${n} gün!`, sub: special || 'İkiniz de bugünkü hedefinizi tamamladınız. Seri bir gün daha uzadı.' });
        } else {
          celebrate({ sticker: 'trophy', note: 'aferin', title: 'Günlük hedef tamam!', sub: `Bugün ${fm(before.todayMin + st.minutes)} çalıştın.${p ? ' Ortak seri için partnerinin de hedefini tamamlaması gerekiyor.' : ''}` });
        }
      } else {
        const rest = date === today ? before.goalMin - before.todayMin - st.minutes : 0;
        toast(date !== today ? 'Çalışma kaydedildi' : rest > 0 ? `Çalışma kaydedildi. Hedefe ${fm(rest)} kaldı.` : 'Çalışma kaydedildi. Bugünkü hedef zaten tamam!');
      }
      back();
    };
  },
};

/* =========================================================
   DENEME EKLE
   ========================================================= */
const AddExam = {
  title: 'Deneme ekle',
  mount(el) {
    const today = L.todayStr();
    el.innerHTML = `
      <form id="ef" novalidate>
        <div class="rise" style="--i:0">${seg('etype', [['TYT', 'TYT'], ['AYT', 'AYT Sayısal']], S.examType)}</div>
        <div class="two rise" style="--i:1">
          <label class="lbl">Tarih<input type="date" id="edate" value="${today}" max="${today}"></label>
          <label class="lbl">Deneme adı <span class="opt">isteğe bağlı</span><input id="etitle" maxlength="40" placeholder="Örn. 3D TYT-4"></label>
        </div>
        <section class="card exam-table rise" style="--i:2">
          <div class="exam-row exam-head"><span>Ders</span><span>Doğru</span><span>Yanlış</span><span>Net</span></div>
          <div id="erows"></div>
          <div class="exam-total"><span class="hand">toplam net</span><b id="etotal">0</b></div>
        </section>
        <p class="err" id="eerr" role="alert"></p>
        <div class="savebar"><button class="btn primary big">Denemeyi kaydet</button></div>
      </form>`;
    bindSeg('etype', (v) => { S.examType = v; $$('#etype button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); this.rows(); });
    this.rows();
    $('#ef').onsubmit = (e) => { e.preventDefault(); this.save(); };
  },
  rows() {
    $('#erows').innerHTML = EXAM_SECTIONS[S.examType].map((s) => `
      <div class="exam-row" data-sec="${s.key}" data-count="${s.count}" data-label="${s.label}">
        <span class="exam-lbl">${s.label}<small>${s.count} soru</small></span>
        <input type="number" inputmode="numeric" min="0" max="${s.count}" data-k="d" aria-label="${s.label} doğru">
        <input type="number" inputmode="numeric" min="0" max="${s.count}" data-k="y" aria-label="${s.label} yanlış">
        <span class="exam-net">0</span>
      </div>`).join('');
    $$('#erows input').forEach((i) => (i.oninput = () => this.read()));
    this.read();
  },
  read() {
    const sections = {}; let total = 0, err = '';
    for (const row of $$('#erows .exam-row')) {
      const d = +row.querySelector('[data-k=d]').value || 0, y = +row.querySelector('[data-k=y]').value || 0;
      const bad = d + y > +row.dataset.count;
      if (bad) err = `${row.dataset.label}: doğru ve yanlış toplamı ${row.dataset.count}'i geçemez.`;
      row.classList.toggle('bad', bad);
      const n = L.net(d, y);
      row.querySelector('.exam-net').textContent = L.fmtNet(n);
      sections[row.dataset.sec] = { d, y };
      total += n;
    }
    countTo($('#etotal'), total, L.fmtNet, 400);
    $('#eerr').textContent = err;
    return { sections, err, total, any: Object.values(sections).some((s) => s.d || s.y) };
  },
  async save() {
    const { sections, err, any, total } = this.read();
    if (err) return toast(err, 'err');
    if (!any) return toast('Her ders için doğru ve yanlış sayısını gir.', 'err');
    const type = S.examType;
    const mine = S.exams.filter((e) => e.uid === S.uid && e.type === type);
    const best = mine.length ? Math.max(...mine.map(examTotal)) : null;
    const ok = await guard(() => S.store.addExam({
      uid: S.uid, pairId: S.pairId, type, date: $('#edate').value || L.todayStr(), title: $('#etitle').value.trim(), sections,
    }));
    if (!ok) return;
    if (best !== null && total > best) celebrate({ sticker: 'trophy', note: 'yeni rekor', title: `${L.fmtNet(total)} net`, sub: `En iyi ${type} netin oldu. Öncekinden ${L.fmtNet(total - best)} fazla.` });
    else toast(best === null ? `İlk ${type} denemen kaydedildi` : 'Deneme kaydedildi');
    S.examPerson = S.uid;
    go('gelisim', {}, { replace: true });
  },
};

/* =========================================================
   BİZ
   ========================================================= */
const Together = {
  title: 'Biz',
  hand: 'ikinizin sayfası',
  mount(el) { el.innerHTML = '<div id="bz"></div>'; },
  update() {
    const today = L.todayStr();
    const m = me(), p = partner();
    const ms = personStats(m, today), ps = p ? personStats(p, today) : null;
    const streak = p ? jointStreak(ms, ps, today) : ms.streak;

    const start = L.addDays(L.weekStart(today), -28);
    const days = Array.from({ length: 35 }, (_, i) => L.addDays(start, i));
    const person = (u) => `<div class="duo-p">${avatar(u, 'xl')}<b>${esc(firstName(u))}</b>${u.targetDept ? `<small>${esc(u.targetDept)}</small>` : ''}</div>`;
    const presLine = p ? `<p class="pres center-pres" data-pres="${esc(p.id)}"></p>` : '';

    const pcard = (u, st, i) => {
      const pct = st.todayMin / st.goalMin;
      return `<section class="card pcard rise" style="--i:${i};--c:${colorOf(u.id)}">
        <div class="pc-top">${avatar(u, 'sm')}<b>${u.id === S.uid ? 'Sen' : esc(firstName(u))}</b><span class="pill">${icon('flame')}${st.streak}</span></div>
        <div class="pc-ring">${mring(pct, pct >= 1 ? 'var(--good)' : colorOf(u.id), 76, 9)}<span>%${Math.min(100, Math.round(pct * 100))}</span></div>
        <p class="pc-today">${fm(st.todayMin)} <small>/ ${fm(st.goalMin)}</small></p>
        <div class="pc-stats"><div><b>${fm(st.weekMin)}</b><small>bu hafta</small></div><div><b>${st.weekQ}</b><small>soru</small></div></div>
      </section>`;
    };

    // Dondurma hakkı
    const y = L.addDays(today, -1);
    const fd = L.canFreeze(m, ms.mins, today, today) ? today : L.canFreeze(m, ms.mins, y, today) ? y : null;
    const used = L.freezeUsedThisWeek(m, today);

    // Bu hafta neler çalışıldı
    S.weekPerson = S.weekPerson && [m, p].some((u) => u && u.id === S.weekPerson) ? S.weekPerson : S.uid;
    const wp = S.weekPerson === S.uid ? ms : ps;
    const map = new Map();
    for (const l of wp.weekLogs) {
      const k = `${l.subject}|${l.topic}`;
      const o = map.get(k) || { subject: l.subject, topic: l.topic, min: 0, d: 0, y: 0 };
      o.min += +l.minutes || 0; o.d += +l.d || 0; o.y += +l.y || 0;
      map.set(k, o);
    }
    const rows = [...map.values()].sort((a, b) => b.min - a.min);
    const maxMin = Math.max(1, ...rows.map((r) => r.min));

    $('#bz').innerHTML = `
      <section class="card duo-hero rise" style="--i:0">
        <span class="tape" aria-hidden="true"></span>
        ${p ? `<button class="grp-line" id="bz-grp">${groupAvatar('sm')}<b>${esc(groupName())}</b>${icon('right')}</button>` : ''}
        <div class="duo">
          ${person(m)}
          <div class="duo-mid">${sticker('heart', 'beat')}</div>
          ${p ? person(p) : leftPartner() ? `<div class="duo-p ghost"><span class="av xl ghost-av">?</span><b>${esc(leftPartner().name)}</b><small>gruptan ayrıldı</small></div>` : `<div class="duo-p ghost"><span class="av xl ghost-av">?</span><b>Partnerin</b><small>henüz katılmadı</small></div>`}
        </div>
        ${presLine}
        <div class="duo-streak ${streak ? 'alive' : ''}">${sticker(streak ? 'flame' : 'flameOff', 'duo-flame')}<b id="bz-streak">0</b><span>gün ${p ? 'ortak ' : ''}seri</span></div>
        <p class="hand center">${p ? 'ikiniz de hedefinizi tuttuğunuz her gün seri bir artar' : 'partnerin katılınca ortak seri başlar'}</p>
        ${p ? `<button class="btn secondary cheer-btn" id="bz-cheer">${icon('heart')}<span>${esc(dative(firstName(p)))} güç gönder</span></button>` : ''}
        ${p || pairClosed() ? `<div class="duo-links in-card">
          <button class="dl-btn chat" data-go="sohbet">${icon('chat')}<span><b>Sohbet</b></span><i class="badge" data-badge="chat" hidden></i></button>
          <button class="dl-btn alb" data-go="album">${icon('image')}<span><b>Albüm</b></span><i class="badge" data-badge="album" hidden></i></button>
        </div>` : ''}
        ${p || pairClosed() ? '' : `<div class="invite"><div class="code small-code">${esc(S.pairId)}</div><button class="btn primary" id="bz-share">${icon('share')}<span>Kodu gönder</span></button></div>`}
      </section>

      <section class="card rise" style="--i:1">
        <div class="card-head">${sticker('calendar', 'sm')}<h2>Ortak takvim</h2><span class="card-side hand">son 5 hafta</span></div>
        <div class="jcal">
          ${WEEK_SHORT.map((d) => `<span class="jc-h">${d}</span>`).join('')}
          ${days.map((d, i) => `<span class="jc ${dayCls(ms, ps, d, today)} ${d === today ? 'today' : ''}" style="--i:${i}" title="${L.dayMonth(d)}">${L.dayNum(d)}</span>`).join('')}
        </div>
        <div class="legend">
          <span><i class="both"></i>${p ? 'İkiniz de' : 'Hedef tamam'}</span>
          ${p ? `<span><i class="me"></i>Sadece sen</span><span><i class="her"></i>Sadece ${esc(firstName(p))}</span>` : ''}
          <span><i class="frozen"></i>Donduruldu</span>
        </div>
      </section>

      <div class="pcards">${pcard(m, ms, 2)}${p ? pcard(p, ps, 3) : ''}</div>

      <section class="card freeze-card rise" style="--i:4">
        ${sticker('snow', 'sm')}
        <div class="fz-text"><b>Dondurma hakkı</b><small>${used ? 'Bu haftaki hakkını kullandın.' : 'Haftada bir gün seriyi bozmadan atlayabilirsin.'}</small></div>
        ${fd ? `<button class="btn small secondary" data-freeze="${fd}">${fd === today ? 'Bugünü dondur' : 'Dünü dondur'}</button>` : ''}
      </section>

      <section class="card rise" style="--i:5">
        <div class="card-head">${sticker('books', 'sm')}<h2>Bu hafta neler çalışıldı</h2></div>
        ${p ? seg('wk', [[S.uid, 'Sen'], [p.id, firstName(p)]], S.weekPerson) : ''}
        ${rows.length ? `<ul class="list">${rows.map((r) => `
          <li class="row">${subjStk(r.subject, 'row-stk')}
            <span class="row-main"><b>${esc(r.topic)}</b><small>${esc(r.subject)}${r.d + r.y ? `, ${r.d} D ${r.y} Y` : ''}</small>
              <span class="row-bar" style="--sc:${meta(r.subject).color}"><i style="width:${(r.min / maxMin) * 100}%"></i></span></span>
            <span class="row-side"><b>${fm(r.min)}</b></span>
          </li>`).join('')}</ul>` : '<p class="hand empty-hand">bu hafta henüz kayıt yok</p>'}
      </section>
      <p class="hand biz-quote rise" style="--i:6">${esc((S.bizQuote = S.bizQuote || randomQuote(null, true)).text)}</p>`;

    countK('bz', $('#bz-streak'), streak);
    $('#bz-cheer')?.addEventListener('click', openCheerSheet);
    $('#bz-grp')?.addEventListener('click', openGroupSheet);
    bindGo($('#bz'));
    animRings($('#bz'));
    bindSeg('wk', (v) => { S.weekPerson = v; this.update(); });
    $('#bz-share')?.addEventListener('click', () => shareCode(S.pairId));
    $$('[data-freeze]').forEach((b) => (b.onclick = () => {
      const d = b.dataset.freeze;
      if (!confirm(`${L.dayMonth(d)} dondurulsun mu? Bu haftaki tek hakkın.`)) return;
      guard(() => S.store.saveProfile(S.uid, { freezes: [...(m.freezes || []), d] }), 'Gün donduruldu');
    }));
  },
};

/* =========================================================
   GELİŞİM
   ========================================================= */
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

function chartSvg(points, maxY, target, color) {
  const W = 340, H = 190, pl = 28, pr = 14, pt = 16, pb = 26;
  const top = Math.max(maxY / 2, ...points.map((p) => p.v), target || 0) * 1.1;
  const yMax = Math.min(maxY, Math.ceil(top / 10) * 10);
  const x = (i) => pl + (points.length === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (points.length - 1));
  const y = (v) => pt + (H - pt - pb) * (1 - Math.max(0, Math.min(v, yMax)) / yMax);
  const grid = [0, 0.5, 1].map((f) => {
    const v = Math.round(yMax * f);
    return `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="grid-line"/><text x="${pl - 7}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`;
  }).join('');
  const pts = points.map((p, i) => [x(i), y(p.v)]);
  const line = smoothPath(pts);
  const area = line ? `${line} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : '';
  const tgt = target ? `<line x1="${pl}" x2="${W - pr}" y1="${y(target)}" y2="${y(target)}" class="target-line"/><text x="${W - pr}" y="${y(target) - 6}" text-anchor="end" class="tgt-lbl">hedef ${L.fmtNet(target)}</text>` : '';
  const dots = points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="5" class="dot" style="--i:${i};stroke:${color}"><title>${esc(p.title || '')} ${L.dayMonth(p.date)}: ${L.fmtNet(p.v)} net</title></circle>`).join('');
  const labels = `<text x="${x(0)}" y="${H - 6}" text-anchor="${points.length === 1 ? 'middle' : 'start'}">${L.dayMonth(points[0].date)}</text>` +
    (points.length > 1 ? `<text x="${x(points.length - 1)}" y="${H - 6}" text-anchor="end">${L.dayMonth(points[points.length - 1].date)}</text>` : '');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Net gelişim grafiği">
    <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${grid}${tgt}
    ${area ? `<path d="${area}" fill="url(#cg)" class="ch-area"/>` : ''}
    ${line ? `<path d="${line}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" class="ch-line" id="ch-line"/>` : ''}
    ${dots}${labels}</svg>`;
}

const Progress = {
  title: 'Gelişim',
  hand: 'deneme netlerin nereye gidiyor',
  mount(el) { el.innerHTML = '<div id="pg"></div>'; },
  update(animate = entering()) {
    const type = S.examType;
    const m = me(), p = partner();
    const people = [m, p].filter(Boolean);
    if (!people.some((u) => u.id === S.examPerson)) S.examPerson = S.uid;
    const person = people.find((u) => u.id === S.examPerson);
    const secs = EXAM_SECTIONS[type];
    const netOf = (e, k) => L.net(e.sections?.[k]?.d, e.sections?.[k]?.y);
    const exams = S.exams.filter((e) => e.uid === S.examPerson && e.type === type)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
    const targets = person?.targetNets?.[type] || {};
    const targetTotal = secs.reduce((a, s) => a + (+targets[s.key] || 0), 0);
    const isMe = S.examPerson === S.uid;
    const color = colorOf(S.examPerson);

    let gap = '';
    if (exams.length) {
      const last3 = exams.slice(-3);
      const avg = (fn) => last3.reduce((a, e) => a + fn(e), 0) / last3.length;
      gap = `<section class="card rise" style="--i:3">
        <div class="card-head">${sticker('target', 'sm')}<h2>Hedefe ne kadar kaldı</h2></div>
        <p class="muted small">Son ${last3.length} denemenin ortalaması.</p>
        ${secs.map((s) => {
          const a = avg((e) => netOf(e, s.key)), t = +targets[s.key] || 0, diff = t ? a - t : null;
          return `<div class="gap-row">
            <div class="gap-top"><b>${s.label}</b><span>${L.fmtNet(a)}${t ? ` <small>/ ${L.fmtNet(t)}</small>` : ''}</span>
              ${diff !== null ? `<span class="chip-d ${diff >= 0 ? 'pos' : 'neg'}">${diff >= 0 ? '+' : '−'}${L.fmtNet(Math.abs(diff))}</span>` : ''}</div>
            <div class="gap-bar" style="--c:${color}"><i style="width:${Math.max(0, (a / s.count) * 100)}%"></i>${t ? `<u style="left:${(t / s.count) * 100}%"></u>` : ''}</div>
          </div>`;
        }).join('')}
        ${targetTotal ? '' : `<p class="hand empty-hand">${isMe ? 'hedef netlerini Ayarlar\'dan girersen fark da görünür' : 'hedef netleri henüz girilmemiş'}</p>`}
      </section>`;
    }

    const all = [...exams].reverse();
    const last = exams[exams.length - 1], prev = exams[exams.length - 2];
    const delta = last && prev ? examTotal(last) - examTotal(prev) : null;
    $('#pg').innerHTML = `
      <div class="rise" style="--i:0">${p ? seg('pg-person', [[S.uid, 'Ben'], [p.id, firstName(p)]], S.examPerson) : ''}${seg('pg-type', [['TYT', 'TYT'], ['AYT', 'AYT']], type)}</div>
      <section class="card chart-card rise" style="--i:1">
        ${exams.length
          ? `<div class="chart-head">
               <div><p class="label">Son ${type} neti</p><b class="chart-num" id="pg-num">0</b>
               ${delta !== null ? `<span class="delta ${delta >= 0 ? 'up' : 'down'}">${icon(delta >= 0 ? 'up' : 'down')}${L.fmtNet(Math.abs(delta))}</span>` : ''}</div>
               <div class="chart-best"><p class="label">En iyi</p><b>${L.fmtNet(Math.max(...exams.map(examTotal)))}</b></div>
             </div>
             ${chartSvg(exams.map((e) => ({ date: e.date, title: e.title, v: examTotal(e) })), EXAM_MAX[type], targetTotal, color)}`
          : emptyState('chart', isMe ? `Henüz ${type} denemen yok. Denemeni girince gelişimin burada çizilir.` : `${esc(firstName(person))} henüz ${type} denemesi girmedi.`, isMe ? 'Deneme ekle' : '', 'deneme')}
      </section>
      ${gap}
      ${all.length ? `<section class="card lined rise" style="--i:4"><div class="card-head">${sticker('exam', 'sm')}<h2>Denemeler</h2></div><ul class="list">${all.map((e) => `
        <li class="row">
          <span class="row-tag">${e.type}</span>
          <span class="row-main"><b>${esc(e.title || `${e.type} denemesi`)}</b><small>${L.dayMonth(e.date)}: ${secs.map((s) => `${s.label} ${L.fmtNet(netOf(e, s.key))}`).join(', ')}</small></span>
          <span class="row-side"><b class="big-net">${L.fmtNet(examTotal(e))}</b><small>net</small></span>
          ${e.uid === S.uid ? `<button class="del" data-del="${esc(e.id)}" aria-label="Denemeyi sil">${icon('x')}</button>` : ''}
        </li>`).join('')}</ul></section>` : ''}`;

    if (last) countK(`pg-${S.examPerson}-${type}`, $('#pg-num'), examTotal(last), L.fmtNet);
    const path = $('#ch-line');
    if (path && animate && !RM) {
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1100, easing: EASE, fill: 'both' });
      $('.ch-area').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 500, fill: 'both' });
      $$('.chart .dot').forEach((d, i) => d.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 400, delay: 300 + i * 90, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' }));
    }

    bindSeg('pg-person', (v) => { S.examPerson = v; this.update(true); });
    bindSeg('pg-type', (v) => { S.examType = v; this.update(true); });
    bindGo($('#pg'));
    $$('[data-del]', $('#pg')).forEach((b) => (b.onclick = () => {
      if (confirm('Bu deneme silinsin mi?')) guard(() => S.store.deleteExam(b.dataset.del), 'Deneme silindi');
    }));
  },
};

/* =========================================================
   KAYITLAR
   ========================================================= */
const History = {
  title: 'Kayıtlar',
  hand: 'kim ne çalıştı',
  mount(el) { el.innerHTML = '<div id="hs"></div>'; },
  update() {
    const today = L.todayStr();
    const p = partner();
    let logs = [...S.logs];
    if (S.logFilter === 'me') logs = logs.filter((l) => l.uid === S.uid);
    if (S.logFilter === 'her') logs = logs.filter((l) => l.uid !== S.uid);
    logs.sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
    logs = logs.slice(0, 60);

    const byDay = new Map();
    for (const l of logs) { if (!byDay.has(l.date)) byDay.set(l.date, []); byDay.get(l.date).push(l); }

    const dayBlock = ([date, items], i) => {
      const tot = (uid) => items.filter((l) => l.uid === uid).reduce((a, l) => a + (+l.minutes || 0), 0);
      const totals = [S.uid, p?.id].filter(Boolean).map((uid) => (tot(uid) ? `<span class="tot" style="--c:${colorOf(uid)}">${nameOf(uid)} ${fm(tot(uid))}</span>` : '')).join('');
      return `<section class="card lined day rise" style="--i:${Math.min(i + 1, 6)}">
        <div class="day-head"><h2>${dayTitle(date, today)}</h2><div class="day-tot">${totals}</div></div>
        <ul class="list">${items.map((l) => {
          const q = (+l.d || 0) + (+l.y || 0);
          return `<li class="row top">
            ${subjStk(l.subject, 'row-stk')}
            <span class="row-main"><b>${esc(l.topic)}</b>
              <small><span style="color:${colorOf(l.uid)}">${nameOf(l.uid)}</span>, ${esc(l.subject)}, ${fm(l.minutes)}</small>
              ${l.lecture || l.source || l.breakMin ? `<span class="tags">${l.breakMin ? `<span class="tag brk">${icon('coffee')}${fm(l.breakMin)} mola</span>` : ''}${l.lecture ? `<span class="tag lec">Konu anlatımı</span>` : ''}${l.source ? `<span class="tag src ${l.source === 'YouTube' ? 'yt' : ''}">${esc(l.source)}${l.sourceDetail ? `: ${esc(l.sourceDetail)}` : ''}</span>` : ''}</span>` : ''}
              ${q ? `<small class="qline"><span class="g">${l.d} doğru</span> <span class="r">${l.y} yanlış</span>${l.b ? ` ${l.b} boş` : ''}, net ${L.fmtNet(L.net(l.d, l.y))}</small>` : ''}
              ${l.note ? `<span class="margin-note hand" translate="no" style="color:${colorOf(l.uid)}">${esc(l.note)}</span>` : ''}
            </span>
            ${l.uid === S.uid ? `<button class="del" data-del="${esc(l.id)}" aria-label="Kaydı sil">${icon('x')}</button>` : ''}
          </li>`;
        }).join('')}</ul>
      </section>`;
    };

    $('#hs').innerHTML = `
      <div class="rise" style="--i:0">${seg('hs-f', [['all', 'Hepsi'], ['me', 'Ben'], ...(p ? [['her', firstName(p)]] : [])], S.logFilter)}</div>
      ${byDay.size ? [...byDay.entries()].map(dayBlock).join('') : emptyState('notebook', 'Henüz kayıt yok. İlk çalışmanı ekleyerek başla.', 'Çalışma ekle', 'calis')}`;
    bindSeg('hs-f', (v) => { S.logFilter = v; this.update(); });
    bindGo($('#hs'));
    $$('[data-del]', $('#hs')).forEach((b) => (b.onclick = () => {
      if (confirm('Bu kayıt silinsin mi?')) guard(() => S.store.deleteLog(b.dataset.del), 'Kayıt silindi');
    }));
  },
};

/* =========================================================
   HAFTANIN KONUSU
   ========================================================= */
const WeeklyTopic = {
  title: 'Ortak konu',
  mount(el) { el.innerHTML = '<div id="wt"></div>'; },
  update() {
    const today = L.todayStr();
    const ws = L.weekStart(today);
    const wt = S.pair?.weeklyTopic;
    const active = wt && wt.week === ws;
    const people = [me(), partner()].filter(Boolean);
    const range = `${L.dayMonth(ws)} – ${L.dayMonth(L.addDays(ws, 6))}`;

    if (!active) {
      $('#wt').innerHTML = `
        <section class="card topic-hero rise" style="--i:0;--st:var(--n-green)">
          <span class="tape" aria-hidden="true"></span>
          ${sticker('target', 'topic-stk')}
          <p class="hand">bu haftanın konusu</p>
          <h2 class="topic-name">Henüz seçilmedi</h2>
          <p class="muted small">Her hafta ikinizin birlikte çalışacağı bir konu seçin. Aynı konuyu çalışınca birbirinize soru sorabilir, takıldığınız yeri konuşabilirsiniz.</p>
        </section>
        <button class="btn primary big rise" style="--i:1" id="wt-pick">Bu haftanın konusunu seç</button>`;
    } else {
      const stats = people.map((u) => {
        const ls = S.logs.filter((l) => l.uid === u.id && l.date >= ws && l.subject === wt.subject && l.topic === wt.topic);
        return { u, min: ls.reduce((a, l) => a + (+l.minutes || 0), 0), d: ls.reduce((a, l) => a + (+l.d || 0), 0), y: ls.reduce((a, l) => a + (+l.y || 0), 0) };
      });
      const maxMin = Math.max(60, ...stats.map((s) => s.min));
      $('#wt').innerHTML = `
        <section class="card topic-hero rise" style="--i:0;--st:${meta(wt.subject).tint}">
          <span class="tape" aria-hidden="true"></span>
          ${subjStk(wt.subject, 'topic-stk')}
          <p class="hand">${esc(wt.subject)}, ${range}</p>
          <h2 class="topic-name">${esc(wt.topic)}</h2>
        </section>
        <section class="card rise" style="--i:1">
          <div class="card-head">${sticker('heart', 'sm')}<h2>Bu konuda bu hafta</h2></div>
          ${stats.map((s) => `
            <div class="cmp">
              <div class="cmp-top"><span class="cmp-who">${avatar(s.u, 'sm')}${s.u.id === S.uid ? 'Sen' : esc(firstName(s.u))}</span>
                <span><b>${fm(s.min)}</b>${s.d + s.y ? `, ${s.d} doğru ${s.y} yanlış` : ''}</span></div>
              <span class="bar big" style="--c:${colorOf(s.u.id)}"><i style="width:${(s.min / maxMin) * 100}%"></i></span>
            </div>`).join('')}
        </section>
        <button class="btn primary big rise" style="--i:2" id="wt-add">${icon('plus')}<span>Bu konuda çalışma ekle</span></button>
        <button class="btn secondary rise" style="--i:3" id="wt-pick">Konuyu değiştir</button>`;
      $('#wt-add').onclick = () => go('calis', { subject: wt.subject, topic: wt.topic });
    }

    $('#wt-pick').onclick = () => {
      const cur = active ? wt : { subject: firstSubject('Biyoloji') };
      let subject = cur.subject;
      openSheet(`<p class="hand sheet-hand">bu hafta ne çalışalım?</p>
        <div class="subjects compact" id="wt-subj">${subjectGrid(subject)}</div>
        <label class="lbl">Konu<select id="wt-top">${topicOptions(subject, cur.topic)}</select></label>
        <input id="wt-other" class="hidden" placeholder="Yeni konunun adı" aria-label="Yeni konunun adı">
        <button class="btn primary big" id="wt-save">Konuyu kaydet</button>
        <button class="btn text" data-close>Vazgeç</button>`);
      $('#wt-subj').onclick = (e) => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        subject = b.dataset.s;
        $('#wt-subj').innerHTML = subjectGrid(subject);
        $('#wt-top').innerHTML = topicOptions(subject);
        $('#wt-other').classList.add('hidden');
      };
      $('#wt-top').onchange = () => $('#wt-other').classList.toggle('hidden', $('#wt-top').value !== OTHER);
      $('#wt-save').onclick = async () => {
        const ok = await guard(async () => {
          const topic = await resolveTopic(subject, $('#wt-top'), $('#wt-other'));
          await S.store.setWeeklyTopic(S.pairId, { subject, topic, week: ws });
        }, 'Haftanın konusu kaydedildi');
        if (ok) closeSheet();
      };
    };
  },
};

/* ---------- HEIC/HEIF (Samsung, iPhone) fotoğrafları JPEG'e çevir ---------- */
const HEIC_LIB = 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.js';
const HEIC_MAX = 2000;
async function isHeic(file) {
  if (/image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name || '')) return true;
  try {
    const b = new Uint8Array(await file.slice(4, 12).arrayBuffer());
    const tag = String.fromCharCode(...b);
    return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(tag);
  } catch { return false; }
}
const looksLikeImage = (f) => f.type.startsWith('image/') || /\.(hei[cf]|jpe?g|png|webp|gif)$/i.test(f.name || '');
function canDecode(blob) {
  return new Promise((ok) => {
    const u = URL.createObjectURL(blob), im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); ok(true); };
    im.onerror = () => { URL.revokeObjectURL(u); ok(false); };
    im.src = u;
  });
}
async function heicToJpeg(file) {
  const { heicTo } = await withTimeout(import(HEIC_LIB), 60000);
  // Tam boy JPEG üretmeden doğrudan küçültüyoruz, telefonun belleği yetsin.
  const bmp = await withTimeout(heicTo({ blob: file, type: 'bitmap' }), 90000);
  const k = Math.min(1, HEIC_MAX / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const cx = cv.getContext('2d');
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close?.();
  const out = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.9));
  if (!out) throw new Error('JPEG oluşturulamadı');
  return out;
}
// Tarayıcının açabileceği bir görsel döndürür; açamazsa HEIC'ten JPEG'e çevirir.
// Kullanıcı bekleme penceresini kapatırsa null döner.
async function readableImage(file) {
  if (await canDecode(file)) return file;
  if (!(await isHeic(file))) throw new Error('desteklenmeyen görsel');
  openSheet(`<div class="conv" id="conv" role="status"><i class="conv-spin"></i>
    <b>Fotoğraf hazırlanıyor</b>
    <p class="muted small">Bu fotoğraf HEIC biçiminde, çeviriyoruz. Telefonda bir dakikayı bulabilir, bu ekranı açık tut.</p></div>
    <button class="btn text" data-close>Vazgeç</button>`);
  const box = $('#conv');
  const waiting = () => box.isConnected && document.body.classList.contains('sheet-open');
  await new Promise((ok) => setTimeout(ok, 350)); // pencere tam açılsın
  try {
    const out = await heicToJpeg(file);
    return waiting() ? out : null;
  } catch (e) {
    if (!waiting()) return null;
    closeSheet();
    throw Object.assign(new Error(`HEIC çevrilemedi: ${e?.message || e}`), { heic: true });
  }
}
const HEIC_FAIL = 'Fotoğraf çevrilemedi. Ekran görüntüsünü alıp onu ekleyebilirsin.';

/* ---------- Profil fotoğrafı: seç, ortala, küçült ---------- */
const CROP_OUT = 240;
async function openCropper(file, opt = {}) {
  try { file = await readableImage(file); }
  catch (e) { console.error(e); return toast(e.heic ? HEIC_FAIL : 'Bu fotoğraf açılamadı. Başka bir fotoğraf dene.', 'err'); }
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onerror = () => { URL.revokeObjectURL(url); toast('Bu fotoğraf açılamadı. Başka bir fotoğraf dene.', 'err'); };
  img.onload = () => {
    openSheet(`<p class="hand sheet-hand">${esc(opt.hand || 'fotoğrafını ortala')}</p>
      <div class="crop" id="crop"><img id="crop-img" src="${url}" alt="" draggable="false"><span class="crop-mask"></span></div>
      <p class="muted small center">Sürükleyerek kaydır, iki parmakla ya da aşağıdan yakınlaştır.</p>
      <label class="lbl crop-zoom">Yakınlaştır<input type="range" id="crop-z" min="1" max="3" step="0.01" value="1"></label>
      <button class="btn primary big" id="crop-save">Fotoğrafı kaydet</button>
      <button class="btn text" data-close>Vazgeç</button>`);
    const box = $('#crop'), im = $('#crop-img'), zoom = $('#crop-z');
    const B = box.clientWidth, W = img.naturalWidth, H = img.naturalHeight;
    const s0 = B / Math.min(W, H);
    let z = 1, ox = 0, oy = 0;
    // Dikey fotoğraflarda yüz genelde üst kısımda olur
    if (H > W) oy = ((H * s0 - B) / 2) * 0.55;
    const draw = () => {
      const sc = s0 * z, mx = (W * sc - B) / 2, my = (H * sc - B) / 2;
      ox = Math.max(-mx, Math.min(mx, ox));
      oy = Math.max(-my, Math.min(my, oy));
      Object.assign(im.style, { width: `${W * sc}px`, height: `${H * sc}px`, transform: `translate(${(B - W * sc) / 2 + ox}px, ${(B - H * sc) / 2 + oy}px)` });
    };
    draw();
    const pts = new Map();
    let last = null;
    box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; });
    box.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { ox += e.clientX - prev[0]; oy += e.clientY - prev[1]; }
      else {
        const [a, b] = [...pts.values()];
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (last) { z = Math.max(1, Math.min(3, z * dist / last)); zoom.value = z; }
        last = dist;
      }
      draw();
    });
    const up = (e) => { pts.delete(e.pointerId); last = null; };
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    zoom.oninput = () => { z = +zoom.value; draw(); };
    $('#crop-save').onclick = async () => {
      const sc = s0 * z;
      const left = (B - W * sc) / 2 + ox, top = (B - H * sc) / 2 + oy;
      const cv = document.createElement('canvas');
      cv.width = cv.height = CROP_OUT;
      const cx = cv.getContext('2d');
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(img, -left / sc, -top / sc, B / sc, B / sc, 0, 0, CROP_OUT, CROP_OUT);
      const photo = cv.toDataURL('image/jpeg', 0.84);
      $('#crop-save').disabled = true;
      const ok = await guard(() => (opt.save ? opt.save(photo) : S.store.saveProfile(S.uid, { photo })), opt.ok || 'Profil fotoğrafı kaydedildi');
      URL.revokeObjectURL(url);
      if (ok) closeSheet(); else $('#crop-save').disabled = false;
    };
  };
  img.src = url;
}

/* ---------- Günlük hatırlatıcı: Takvim'e tekrarlayan etkinlik ---------- */
const REM_KEY = 'ortak-calisma-hatirlatici';
const REM_HOURS = [17, 18, 19, 20, 21, 22, 23];
const remUrl = (h) => `reminders/hatirlatici-${h}.ics`;

/* =========================================================
   AYARLAR
   ========================================================= */
const hourOpts = (from, to, sel, step = 0.5) => {
  const out = [];
  for (let h = from; h <= to + 1e-9; h += step) out.push(`<option value="${h}" ${Math.abs(h - sel) < 1e-9 ? 'selected' : ''}>${fm(h * 60)}</option>`);
  return out.join('');
};

/* ---------- Kapanan grup, ayrılma, hesap silme ---------- */
function closedCardHTML(lp) {
  return `<section class="card closed-card rise" style="--i:4">
    <div class="card-head">${sticker('notebook', 'sm')}<h2>${esc(lp.name)} gruptan ayrıldı</h2></div>
    <p class="muted small">Grup kapandı. Eski sohbet, albüm ve kayıtlar burada durmaya devam ediyor ama bu gruba artık kimse katılamaz. Yeni biriyle çalışmak istersen yeni bir grup kur.</p>
    <button class="btn secondary" id="h-new-group">Yeni grup kur</button>
  </section>`;
}

// fresh: kapalı gruptan çıkıp yeni grup kurmak (partner zaten ayrılmış)
function openLeaveSheet(fresh = false) {
  const p = partner();
  const pn = p ? firstName(p) : 'Partnerin';
  const lines = fresh ? [
    'Bu kapalı gruptan çıkarsın ve yeni bir grup kodu alabilirsin.',
    'Eski grubun sohbetini ve albümünü artık göremezsin.',
    'Kendi çalışma kayıtların ve denemelerin seninle kalır.',
  ] : [
    `Sohbeti, albümü ve ${p ? `${esc(pn)} adlı partnerinin` : 'partnerinin'} kayıtlarını artık göremezsin.`,
    'Grup kapanır; bu koda bir daha kimse katılamaz, eski sohbet ve albüm yabancıya açılmaz.',
    `${p ? esc(pn) : 'Partnerin'} eski sohbeti ve albümü görmeye devam eder.`,
    'Kendi çalışma kayıtların ve denemelerin seninle kalır. Yeni bir grup kurabilir ya da başka bir gruba katılabilirsin.',
  ];
  openSheet(`<p class="hand sheet-hand">${fresh ? 'yeni grup' : 'gruptan ayrıl'}</p>
    <h2 class="sheet-title">${fresh ? 'Yeni grup kurmak istiyor musun?' : 'Gruptan ayrılmak istiyor musun?'}</h2>
    <ul class="warn-list">${lines.map((l) => `<li>${l}</li>`).join('')}</ul>
    <p class="muted small">Bu işlem geri alınamaz.</p>
    <button class="btn primary big danger-fill" id="lv-go">${fresh ? 'Gruptan çık, yeni grup kur' : 'Gruptan ayrıl'}</button>
    <button class="btn text" data-close>Vazgeç</button>`);
  $('#lv-go').onclick = async () => {
    const b = $('#lv-go');
    b.disabled = true;
    const ok = await guard(() => S.store.leavePair(S.uid, S.pairId, S.profile?.name || ''), fresh ? 'Gruptan çıktın' : 'Gruptan ayrıldın');
    if (ok) { closeSheet(); location.hash = ''; } else b.disabled = false;
  };
}

const DEL_STEPS = { messages: 'Mesajların siliniyor', album: 'Fotoğrafların siliniyor', media: 'Dosyaların siliniyor', logs: 'Çalışma kayıtların siliniyor', exams: 'Denemelerin siliniyor', pair: 'Gruptan çıkılıyor', profile: 'Profilin siliniyor', auth: 'Hesabın kapatılıyor' };
function openDeleteSheet() {
  openSheet(`<p class="hand sheet-hand">hesabı sil</p>
    <h2 class="sheet-title">Hesabın kalıcı olarak silinsin mi?</h2>
    <p class="muted small">Silinecekler:</p>
    <ul class="warn-list">
      <li>Gönderdiğin bütün mesajlar ve sesli mesajlar</li>
      <li>Albüme eklediğin bütün fotoğraflar</li>
      <li>Bütün çalışma kayıtların ve denemelerin</li>
      <li>Profilin, fotoğrafın ve giriş bilgilerin</li>
    </ul>
    <p class="muted small">Gruptan da ayrılırsın ve grup kapanır. Partnerin bunları artık göremez. <b>Bu işlem geri alınamaz.</b></p>
    <form id="del-form" novalidate>
      <label class="lbl">Onaylamak için şifreni yaz<input type="password" id="del-pw" autocomplete="current-password" required></label>
      <p class="del-step muted small" id="del-step" role="status" hidden></p>
      <button class="btn primary big danger-fill" id="del-go">Hesabımı kalıcı olarak sil</button>
    </form>
    <button class="btn text" data-close>Vazgeç</button>`);
  $('#del-form').onsubmit = async (e) => {
    e.preventDefault();
    const pw = $('#del-pw').value;
    if (!pw) return toast('Şifreni yaz.', 'err');
    const b = $('#del-go'), stepEl = $('#del-step');
    b.disabled = true; b.classList.add('busy');
    S.deleting = true;
    const ok = await guard(async () => {
      await S.store.deleteAccount(pw, (st) => { stepEl.hidden = false; stepEl.textContent = `${DEL_STEPS[st] || ''}…`; if (st === 'pair' && !S.store.demo) stopPair(); });
    });
    if (ok) {
      ['ortak-calisma-sayac', READ_KEY, ALB_KEY, FAB_KEY].forEach((k) => localStorage.removeItem(k));
      closeSheet();
      if (!S.store.demo) toast('Hesabın ve bütün verilerin silindi');
      S.deleting = false;
    } else {
      S.deleting = false;
      b.disabled = false; b.classList.remove('busy'); stepEl.hidden = true;
      // Yarıda kaldıysa ekranı yeniden kur (bazı veriler silinmiş olabilir)
      if (S.profile?.pairId && !S.pairId) startPair(S.profile.pairId);
    }
  };
}

/* ---------- Kendi ders ve konu listesi (tek metin) ---------- */
const CUR_MAX_TEXT = 20000;
function cleanCurItem(x) {
  return String(x).replace(/\*\*|__|`/g, '').replace(/^[\s\-*•–—]+/, '').replace(/^\d+[.)]\s+/, '').replace(/[\s.;,]+$/, '').trim();
}
function parseCurriculum(text) {
  const out = [];
  let cur = null;
  const subj = (name) => {
    const n = cleanCurItem(name).replace(/:$/, '').trim().slice(0, 40);
    if (!n) return cur;
    return out.find((x) => x.s.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr')) || (out.push({ s: n, t: [] }), out.at(-1));
  };
  const add = (t) => {
    const v = cleanCurItem(t).slice(0, 80);
    if (!v) return;
    if (!cur) cur = subj('Genel');
    if (!cur.t.includes(v)) cur.t.push(v);
  };
  for (const raw of String(text).slice(0, CUR_MAX_TEXT).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#+\s*/.test(line)) { cur = subj(line.replace(/^#+\s*/, '')); continue; }
    if (/^\*\*[^*]+\*\*:?$/.test(line) || (/:$/.test(line) && !/^[-*•–\d]/.test(line))) { cur = subj(line.replace(/:$/, '')); continue; }
    const one = line.match(/^([^:\-*•–\d][^:]{1,39}):\s*(.+)$/);
    if (one) { cur = subj(one[1]); one[2].split(/[,;]/).forEach(add); continue; }
    add(line);
  }
  return out.filter((x) => x.t.length).slice(0, 30).map((x) => ({ s: x.s, t: x.t.slice(0, 200) }));
}
const curToText = (cur) => cur.map((x) => `# ${x.s}\n${x.t.join('\n')}`).join('\n\n');
const CUR_PROMPT = () => `Ben bir öğrenciyim. Çalıştığım dersleri ve her dersin konularını aşağıdaki biçimde listele. Başka hiçbir açıklama, numara ya da işaret ekleme:

# Ders adı
Konu adı
Konu adı

# Başka bir ders
Konu adı

Sınıfım ve sınavım: (buraya yaz, örneğin 12. sınıf, YKS Eşit Ağırlık)`;
function openCurriculumSheet() {
  const cur = myCurriculum();
  openSheet(`<p class="hand sheet-hand">derslerim ve konularım</p>
    <h2 class="sheet-title">Ders ve konu listen</h2>
    <p class="muted small">Her dersin adını başına <b>#</b> koyarak yaz, altına konularını alt alta sırala. İstersen aşağıdaki metni bir yapay zekâya gönder, verdiği listeyi buraya yapıştır.</p>
    <button type="button" class="btn small secondary cur-copy" id="cur-copy">${icon('share')}<span>Yapay zekâ için metni kopyala</span></button>
    <textarea id="cur-text" class="cur-text" spellcheck="false" maxlength="${CUR_MAX_TEXT}" placeholder="# Matematik&#10;Temel Kavramlar&#10;Sayı Basamakları&#10;&#10;# Fizik&#10;Kuvvet ve Hareket">${esc(cur ? (S.profile.myCurriculumText || curToText(cur)) : '')}</textarea>
    <div class="cur-prev" id="cur-prev" aria-live="polite"></div>
    <p class="muted small">Eski kayıtların değişmez. Bu liste sadece senin için geçerli; ders ve konu seçerken bunlar çıkar.</p>
    <button class="btn primary big" id="cur-save">Listeyi kaydet</button>
    ${cur ? '<button class="btn text" id="cur-reset">Hazır YKS listesine dön</button>' : ''}
    <button class="btn text" data-close>Vazgeç</button>`);
  const ta = $('#cur-text');
  const preview = () => {
    const list = parseCurriculum(ta.value);
    const n = list.reduce((a, x) => a + x.t.length, 0);
    $('#cur-prev').innerHTML = !ta.value.trim() ? '' : list.length
      ? `<p class="small"><b>${list.length} ders, ${n} konu</b> bulundu.</p><div class="chips subj-chips">${list.map((x) => `<span class="chip on" style="--sc:${meta(x.s).color}"><i></i>${esc(x.s)} <small>${x.t.length}</small></span>`).join('')}</div>`
      : '<p class="small bad-text">Ders bulunamadı. Ders adlarının başına # koymayı dene.</p>';
  };
  ta.oninput = preview;
  preview();
  $('#cur-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(CUR_PROMPT()); toast('Metin kopyalandı. Yapay zekâya yapıştırabilirsin.'); }
    catch { ta.value = CUR_PROMPT(); preview(); toast('Kopyalanamadı. Metni kutuya yazdım, oradan seçip kopyala.', 'err'); }
  };
  $('#cur-save').onclick = async () => {
    const list = parseCurriculum(ta.value);
    if (!list.length) return toast('Listede ders bulunamadı. Ders adlarının başına # koy.', 'err');
    const ok = await guard(() => S.store.saveProfile(S.uid, { myCurriculum: list, myCurriculumText: ta.value.slice(0, CUR_MAX_TEXT) }), 'Ders ve konu listen kaydedildi');
    if (ok) closeSheet();
  };
  $('#cur-reset')?.addEventListener('click', async () => {
    if (!confirm('Kendi listen kaldırılıp hazır YKS listesine dönülsün mü? Eski kayıtların değişmez.')) return;
    const ok = await guard(() => S.store.saveProfile(S.uid, { myCurriculum: null, myCurriculumText: null }), 'Hazır YKS listesine dönüldü');
    if (ok) closeSheet();
  });
}

const Settings = {
  title: 'Ayarlar',
  mount(el) {
    const p = S.profile;
    const today = L.todayStr();
    const g = L.goalEntryFor(p, today);
    const tn = p.targetNets || {};
    const netInputs = (type) => EXAM_SECTIONS[type].map((s) => `
      <label class="lbl">${s.label} <span class="opt">${s.count} soru</span>
      <input type="number" inputmode="decimal" step="0.25" min="0" max="${s.count}" data-net="${type}.${s.key}" value="${tn[type]?.[s.key] ?? ''}"></label>`).join('');
    const head = (st, t) => `<div class="card-head">${sticker(st, 'sm')}<h2>${t}</h2></div>`;
    const remHour = +localStorage.getItem(REM_KEY) || 20;

    el.innerHTML = `
      <form id="setf" novalidate>
        <section class="card rise" style="--i:0">
          ${head('heart', 'Profil')}
          <div class="photo-row">
            <label class="photo-pick" for="s-file" aria-label="Profil fotoğrafını değiştir"><span id="s-av"></span><span class="photo-cam">${icon('camera')}</span></label>
            <div class="photo-acts">
              <b>Profil fotoğrafı</b>
              <small class="muted" id="s-photo-hint"></small>
              <div class="photo-btns" id="s-photo-btns"></div>
            </div>
          </div>
          <input type="file" id="s-file" accept="image/*" class="visually-hidden">
          <label class="lbl">Adın<input id="s-name" value="${esc(p.name)}" maxlength="30"></label>
          <label class="lbl">Hedef bölüm<input id="s-dept" value="${esc(p.targetDept)}" maxlength="60" placeholder="Örn. Hacettepe Hukuk"></label>
          <label class="lbl">Hedef başarı sıralaması<input id="s-rank" type="number" inputmode="numeric" min="1" value="${p.targetRank ?? ''}" placeholder="YÖK Atlas'taki son yerleşen sırası"></label>
        </section>

        <section class="card rise" style="--i:1">
          ${head('timer', 'Günlük hedef')}
          <p class="muted small">En az 2 saat. İstersen hedefin her ay biraz artsın. Değişiklik bugünden itibaren geçerli olur, serin etkilenmez.</p>
          <div class="two">
            <label class="lbl">Başlangıç<select id="s-start">${hourOpts(L.MIN_GOAL_HOURS, 10, +g.start || 2)}</select></label>
            <label class="lbl">En fazla<select id="s-max">${hourOpts(L.MIN_GOAL_HOURS, 12, Math.max(+g.max || 2, +g.start || 2))}</select></label>
          </div>
          <label class="lbl">Her ay artış<select id="s-step">${[[0, 'Artmasın'], [0.25, '15 dakika'], [0.5, '30 dakika'], [1, '1 saat']].map(([v, t]) => `<option value="${v}" ${+g.step === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <p class="goal-preview" id="goal-now"></p>
        </section>

        <section class="card rise" style="--i:2">
          ${head('exam', 'Hedef netler')}
          <p class="muted small">Hedef bölümüne geçen yıl yerleşenlerin netlerini YÖK Atlas'ta bulabilirsin.</p>
          <h3 class="sub-title">TYT</h3><div class="two">${netInputs('TYT')}</div>
          <h3 class="sub-title">AYT Sayısal</h3><div class="two">${netInputs('AYT')}</div>
        </section>

        <section class="card rise" style="--i:3">
          ${head('cap', 'Grup ve YKS')}
          <div id="set-pair"></div>
          <label class="lbl">YKS tarihi <span class="opt">ikiniz için ortak</span>
            <input type="date" id="s-yks" value="${esc(S.pair?.examDate || DEFAULT_EXAM_DATE)}" min="${today}"></label>
          <p class="muted small">Şimdilik tahmini tarih yazılı. ÖSYM 2028 takvimini açıklayınca buradan güncelleyin.</p>
        </section>

        <section class="card rise" style="--i:4">
          ${head('calendar', 'Günlük hatırlatıcı')}
          <p class="muted small">Seçtiğin saatte her gün telefonuna bildirim gelir. Hatırlatma iPhone'un Takvim uygulamasına tekrarlayan bir etkinlik olarak eklenir. İnternet ya da hesap gerekmez.</p>
          <div class="rem-row">
            <select id="s-rem" aria-label="Hatırlatma saati">${REM_HOURS.map((h) => `<option value="${h}" ${h === remHour ? 'selected' : ''}>${h}:00</option>`).join('')}</select>
            <a class="btn primary rem-add" id="s-rem-add" href="${remUrl(remHour)}" target="_blank" rel="noopener">${icon('bell')}<span>Takvime ekle</span></a>
          </div>
          <p class="muted small">Açılan pencerede etkinliği takvimine ekle. Kaldırmak istersen Takvim'de etkinliğe dokunup sil ve gelecekteki tüm etkinlikleri seç.</p>
        </section>

        <section class="card rise" style="--i:5">
          ${head('books', 'Dersler ve konular')}
          <p class="muted small" id="s-cur-info"></p>
          <button type="button" class="btn secondary" id="s-cur">${icon('edit')}<span>Ders ve konu listemi düzenle</span></button>
        </section>

        <section class="card rise" style="--i:6">
          ${head('globe', 'Dil')}
          ${langPicker('s-lang')}
          <p class="muted small">Sadece bu telefonda geçerli. Kayıtların ve mesajların olduğu gibi kalır.</p>
        </section>

        <section class="card rise acct-card" style="--i:7">
          ${head('lock', 'Hesap')}
          <div id="s-acct"></div>
        </section>

        <button type="button" class="btn text danger" id="logout">${icon('logout')}<span>Çıkış yap</span></button>
        <div class="savebar"><button class="btn primary big">Ayarları kaydet</button></div>
      </form>`;

    const showGoal = () => {
      const tmp = { goalHistory: [{ from: today, start: +$('#s-start').value, step: +$('#s-step').value, max: +$('#s-max').value }] };
      const in3 = L.goalHoursFor(tmp, L.addDays(today, 92));
      $('#goal-now').innerHTML = `Şu anki hedefin <b>${fm(L.goalHoursFor(S.profile, today) * 60)}</b>.` +
        (+$('#s-step').value ? ` Bu ayarla 3 ay sonra <b>${fm(in3 * 60)}</b> olur.` : '');
    };
    ['#s-start', '#s-step', '#s-max'].forEach((s) => ($(s).onchange = showGoal));
    showGoal();

    $('#setf').onsubmit = async (e) => {
      e.preventDefault();
      const start = Math.max(L.MIN_GOAL_HOURS, +$('#s-start').value);
      const max = Math.max(start, +$('#s-max').value);
      const step = +$('#s-step').value;
      const cur = L.goalEntryFor(S.profile, today);
      let goalHistory = [...(S.profile.goalHistory || [])];
      if (+cur.start !== start || +cur.step !== step || +cur.max !== max) {
        goalHistory = goalHistory.filter((h) => h.from !== today);
        goalHistory.push({ from: today, start, step, max });
      }
      const targetNets = { TYT: {}, AYT: {} };
      $$('[data-net]').forEach((i) => {
        const [t, k] = i.dataset.net.split('.');
        if (i.value !== '') targetNets[t][k] = Math.min(+i.max, Math.max(0, +i.value));
      });
      const yks = $('#s-yks').value;
      const ok = await guard(async () => {
        if (yks && yks !== (S.pair?.examDate || DEFAULT_EXAM_DATE)) await S.store.setPairInfo(S.pairId, { examDate: yks });
        await S.store.saveProfile(S.uid, {
          name: $('#s-name').value.trim() || S.profile.name,
          targetDept: $('#s-dept').value.trim(),
          targetRank: $('#s-rank').value ? +$('#s-rank').value : null,
          goalHistory, targetNets,
        });
      }, 'Ayarlar kaydedildi');
      if (ok) back();
    };
    $('#logout').onclick = () => confirm('Çıkış yapılsın mı?') && S.store.signOut();
    $('#s-cur').onclick = openCurriculumSheet;
    bindLang($('#s-lang'));
    $('#s-file').onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) openCropper(f); };
    $('#s-rem').onchange = (e) => { localStorage.setItem(REM_KEY, e.target.value); $('#s-rem-add').href = remUrl(e.target.value); };
  },
  update() {
    const p = partner();
    const mine = me();
    const avKey = String(photoOf(mine).length);
    if ($('#s-av').dataset.k !== avKey) {
      $('#s-av').dataset.k = avKey;
      $('#s-av').innerHTML = avatar(mine, 'xl');
      $('#s-photo-btns').innerHTML = `<label class="btn small secondary" for="s-file">${icon('camera')}<span>${photoOf(mine) ? 'Değiştir' : 'Fotoğraf seç'}</span></label>` +
        (photoOf(mine) ? `<button type="button" class="btn small text danger" id="s-photo-del">${icon('trash')}<span>Kaldır</span></button>` : '');
      $('#s-photo-del')?.addEventListener('click', () => {
        if (confirm('Profil fotoğrafın kaldırılsın mı?')) guard(() => S.store.saveProfile(S.uid, { photo: null }), 'Profil fotoğrafı kaldırıldı');
      });
    }
    $('#s-photo-hint').textContent = p ? `${firstName(p)} ${isFront(firstName(p)) ? 'de' : 'da'} bu fotoğrafı görür.` : 'Partnerin katılınca o da görür.';
    const lp = leftPartner();
    $('#set-pair').innerHTML = lp ? `<p class="muted small">${esc(lp.name)} gruptan ayrıldı. Bu grup kapandı, kimse katılamaz.</p>` : `
      <div class="pair-row"><div class="code small-code">${esc(S.pairId)}</div><button type="button" class="btn small secondary" id="s-share">${icon('share')}<span>Paylaş</span></button></div>
      <p class="muted small">${p ? `${esc(p.name)} ile bağlısınız.` : 'Partnerin henüz katılmadı. Bu kodu ona gönder.'}</p>`;
    $('#s-share')?.addEventListener('click', () => shareCode(S.pairId));
    const cur = myCurriculum();
    $('#s-cur-info').textContent = cur
      ? `Kendi listeni kullanıyorsun: ${cur.length} ders, ${cur.reduce((a, x) => a + x.t.length, 0)} konu.`
      : 'Şu an hazır YKS listesi (Maarif modeli) kullanılıyor. İstersen kendi derslerini ve konularını tek metin olarak yapıştırabilirsin.';
    const acct = $('#s-acct');
    const ak = `${S.pairId}|${lp ? 1 : 0}`;
    if (acct.dataset.k !== ak) {
      acct.dataset.k = ak;
      acct.innerHTML = `
        <button type="button" class="acct-row" id="s-leave">${icon('logout')}<span><b>${lp ? 'Yeni grup kur' : 'Gruptan ayrıl'}</b><small>${lp ? 'Bu kapalı gruptan çıkıp yeni bir kod alırsın.' : 'Sohbete, albüme ve partnerinin kayıtlarına erişimin kapanır.'}</small></span></button>
        <button type="button" class="acct-row danger" id="s-delete">${icon('trash')}<span><b>Hesabımı sil</b><small>Hesabın ve bütün verilerin kalıcı olarak silinir.</small></span></button>`;
      $('#s-leave').onclick = () => openLeaveSheet(!!lp);
      $('#s-delete').onclick = openDeleteSheet;
    }
  },
};

/* =========================================================
   SOHBET, ALBÜM, SESLİ MESAJ
   Mesajlar ve albüm grubun alt koleksiyonlarında durur.
   Büyük dosyalar (fotoğraf, video, ses) parça parça saklanır.
   ========================================================= */
const READ_KEY = 'ortak-calisma-sohbet-okundu';
const ALB_KEY = 'ortak-calisma-album-goruldu';
const FAB_KEY = 'ortak-calisma-kutu-yeri';
const REACTIONS = ['❤️', '😍', '😂', '🔥', '👏', '🥹'];
const VOICE_MAX = 120;

const groupName = () => {
  const n = (S.pair?.name || '').trim();
  if (n) return n;
  const p = partner();
  return p ? `${firstName(me())} ve ${firstName(p)}` : firstName(me());
};
const defaultGroupName = () => { const p = partner(); return p ? `${firstName(me())} ve ${firstName(p)}` : firstName(me()); };
const groupPhoto = () => (typeof S.pair?.photo === 'string' && S.pair.photo.startsWith('data:image/') ? S.pair.photo : '');
const groupAvatar = (cls = '') => {
  const ph = groupPhoto();
  if (ph) return `<span class="gav ${cls}"><img src="${esc(ph)}" alt=""></span>`;
  const p = partner();
  return `<span class="gav duo ${cls}">${avatar(me())}${p ? avatar(p) : ''}</span>`;
};
const groupStreak = () => {
  const today = L.todayStr(), p = partner();
  const ms = personStats(me(), today);
  return p ? jointStreak(ms, personStats(p, today), today) : ms.streak;
};

const lastRead = () => +localStorage.getItem(READ_KEY) || 0;
const unreadCount = () => { const t = lastRead(); return (S.messages || []).filter((m) => m.uid !== S.uid && m.at > t).length; };
function markRead() {
  const last = (S.messages || []).filter((m) => m.uid !== S.uid).reduce((a, m) => Math.max(a, m.at || 0), 0);
  if (last > lastRead()) localStorage.setItem(READ_KEY, String(last));
  const mine = +(me()?.chatReadAt) || 0;
  if (last > mine && last > (markRead.sent || 0)) {
    markRead.sent = last;
    S.store.saveProfile(S.uid, { chatReadAt: last }).catch((e) => { markRead.sent = 0; console.error(e); });
  }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.route === 'sohbet') markRead(); });
const newAlbumCount = () => { const t = +localStorage.getItem(ALB_KEY) || 0; return (S.album || []).filter((a) => a.uid !== S.uid && a.at > t).length; };

function paintBadges() {
  const c = S.route === 'sohbet' ? 0 : unreadCount(), a = S.route === 'album' ? 0 : newAlbumCount();
  $$('[data-badge]').forEach((b) => {
    const n = b.dataset.badge === 'chat' ? c : a;
    b.hidden = !n;
    b.textContent = n > 9 ? '9+' : String(n);
  });
  const dot = $('#fab-album .fab-dot');
  if (dot) dot.hidden = !a;
}

const hhmm = (ts) => new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
function dayLabel(ts) {
  const now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
  if (dayKey(ts) === dayKey(now)) return 'Bugün';
  if (dayKey(ts) === dayKey(y)) return 'Dün';
  return new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(new Date(ts).getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const hashOf = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

const blobToDataURL = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const dataToURL = async (data) => URL.createObjectURL(await (await fetch(data)).blob());
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('zaman aşımı')), ms))]);

// Medya bir kez indirilir, oturum boyunca saklanır
const MEDIA = new Map();
async function mediaURL(mid, parts) {
  if (MEDIA.has(mid)) return MEDIA.get(mid);
  const p = S.store.getMedia(S.pairId, mid, parts).then((d) => { if (!d) throw new Error('boş'); return dataToURL(d); });
  MEDIA.set(mid, p);
  p.catch(() => MEDIA.delete(mid));
  return p;
}

/* ---------- Grup adı ve fotoğrafı ---------- */
function openGroupSheet() {
  const ph = groupPhoto();
  openSheet(`<p class="hand sheet-hand">grubumuz</p>
    <div class="grp-edit">
      <button class="grp-photo" id="g-photo" aria-label="Grup fotoğrafı seç">${groupAvatar('xl')}<span class="grp-cam">${icon('camera')}</span></button>
      <input type="file" id="g-file" accept="image/*" hidden>
      ${ph ? '<button class="link-btn" id="g-photo-del">Fotoğrafı kaldır</button>' : '<p class="muted small">Fotoğraf eklemek için dokun</p>'}
    </div>
    <label class="field"><span class="field-title">Grup adı</span>
      <input id="g-name" maxlength="40" placeholder="${esc(defaultGroupName())}" value="${esc(S.pair?.name || '')}"></label>
    <p class="field-hint grp-hint">Boş bırakırsan “${esc(defaultGroupName())}” yazar. İkiniz de değiştirebilirsiniz.</p>
    <button class="btn primary big" id="g-save">Kaydet</button>
    <button class="btn text" data-close>Vazgeç</button>`);
  $('#g-photo').onclick = () => $('#g-file').click();
  $('#g-file').onchange = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) openCropper(f, { hand: 'grup fotoğrafını ortala', ok: 'Grup fotoğrafı kaydedildi', save: (photo) => S.store.setPairInfo(S.pairId, { photo }) });
  };
  $('#g-photo-del') && ($('#g-photo-del').onclick = async () => {
    if (await guard(() => S.store.setPairInfo(S.pairId, { photo: null }), 'Grup fotoğrafı kaldırıldı')) closeSheet();
  });
  $('#g-save').onclick = async () => {
    const name = $('#g-name').value.trim().slice(0, 40);
    $('#g-save').disabled = true;
    if (await guard(() => S.store.setPairInfo(S.pairId, { name }), 'Grup adı kaydedildi')) closeSheet();
    else $('#g-save').disabled = false;
  };
}

/* ---------- Sesli mesaj ---------- */
const REC = { rec: null, stream: null, chunks: [], t0: 0, t1: 0, tick: null, cancel: false };
const AUD = { mid: null, el: null };

async function startRec() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast('Bu tarayıcı ses kaydını desteklemiyor.', 'err');
  if (REC.rec && REC.rec.state !== 'inactive') return;
  try { REC.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { return toast('Mikrofon izni verilmedi. iPhone Ayarlar > Safari > Mikrofon kısmından izin ver.', 'err'); }
  const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
  try { REC.rec = new MediaRecorder(REC.stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : { audioBitsPerSecond: 48000 }); }
  catch { REC.rec = new MediaRecorder(REC.stream); }
  REC.chunks = [];
  REC.cancel = false;
  REC.rec.ondataavailable = (e) => e.data?.size && REC.chunks.push(e.data);
  REC.rec.onstop = recDone;
  REC.rec.start(1000);
  REC.t0 = Date.now();
  AUD.el?.pause();
  $('#cmp-text') && ($('#cmp-text').hidden = true);
  $('#cmp-rec') && ($('#cmp-rec').hidden = false);
  const paint = () => {
    const s = (Date.now() - REC.t0) / 1000;
    const t = $('#rec-time');
    if (t) t.textContent = `${mmss(s)} / ${mmss(VOICE_MAX)}`;
    if (s >= VOICE_MAX) stopRec(true);
  };
  paint();
  REC.tick = setInterval(paint, 250);
}
function stopRec(send) {
  if (!REC.rec || REC.rec.state === 'inactive') return;
  REC.cancel = !send;
  REC.t1 = Date.now();
  clearInterval(REC.tick);
  try { REC.rec.stop(); } catch {}
  REC.stream?.getTracks().forEach((t) => t.stop());
  $('#cmp-text') && ($('#cmp-text').hidden = false);
  $('#cmp-rec') && ($('#cmp-rec').hidden = true);
}
async function recDone() {
  const dur = Math.round((REC.t1 - REC.t0) / 1000);
  if (REC.cancel) return;
  if (dur < 1 || !REC.chunks.length) return toast('Kayıt çok kısa oldu.', 'err');
  const blob = new Blob(REC.chunks, { type: REC.rec?.mimeType || REC.chunks[0]?.type || 'audio/mp4' });
  const cmp = $('#composer');
  cmp?.classList.add('sending');
  await guard(async () => {
    const data = await blobToDataURL(blob);
    const { mid, parts } = await S.store.putMedia(S.pairId, S.uid, data);
    await S.store.sendMessage(S.pairId, { uid: S.uid, kind: 'voice', mid, parts, dur, mime: blob.type });
  });
  $('#composer')?.classList.remove('sending');
}

async function playVoice(btn) {
  const mid = btn.dataset.mid;
  if (AUD.mid === mid && AUD.el) { AUD.el.paused ? AUD.el.play().catch(() => {}) : AUD.el.pause(); return; }
  AUD.el?.pause();
  btn.classList.add('loading');
  let url;
  try { url = await mediaURL(mid, +btn.dataset.parts || 1); }
  catch (e) { console.error(e); btn.classList.remove('loading'); return toast('Sesli mesaj açılamadı. İnterneti kontrol et.', 'err'); }
  btn.classList.remove('loading');
  const a = new Audio(url);
  AUD.mid = mid;
  AUD.el = a;
  const dur = +btn.dataset.dur || 0;
  const sync = () => {
    const b = $(`.voice[data-mid="${CSS.escape(mid)}"]`);
    if (!b) return;
    const total = isFinite(a.duration) && a.duration > 0 ? a.duration : dur;
    b.classList.toggle('playing', !a.paused);
    const pr = total ? Math.min(1, a.currentTime / total) : 0;
    b.querySelectorAll('.v-bars i').forEach((x, k, all) => x.classList.toggle('on', pr > 0 && k / all.length < pr));
    b.querySelector('.v-play').innerHTML = icon(a.paused ? 'play' : 'pause');
    b.querySelector('.v-time').textContent = mmss(a.paused && !a.currentTime ? dur : a.currentTime);
  };
  a.ontimeupdate = sync; a.onplay = sync; a.onpause = sync;
  a.onended = () => { a.currentTime = 0; sync(); };
  a.play().catch(() => toast('Dinlemek için bir kez daha dokun.'));
}

/* ---------- Sohbet sayfası ---------- */
const Chat = {
  title: () => groupName(),
  head: () => '<button class="chat-head" id="chat-head" aria-label="Grup adını ve fotoğrafını değiştir"></button>',
  mount(el) {
    this.sig = '';
    this.headSig = '';
    this.first = true;
    el.innerHTML = `
      <div class="chat-list" id="chat-list" aria-live="polite"></div>
      <form class="savebar composer" id="composer" autocomplete="off">
        <div class="cmp-row" id="cmp-text">
          <textarea id="cmp-in" rows="1" maxlength="2000" placeholder="Mesaj yaz" aria-label="Mesaj"></textarea>
          <button type="button" class="cmp-btn mic" id="cmp-mic" aria-label="Sesli mesaj kaydet">${icon('mic')}</button>
          <button type="submit" class="cmp-btn send" id="cmp-send" aria-label="Gönder" hidden>${icon('send')}</button>
        </div>
        <div class="cmp-row rec" id="cmp-rec" hidden>
          <button type="button" class="cmp-btn ghost" id="rec-cancel" aria-label="Kaydı sil">${icon('trash')}</button>
          <span class="rec-dot" aria-hidden="true"></span>
          <b class="rec-time" id="rec-time">0:00</b>
          <span class="rec-wave" aria-hidden="true">${'<i></i>'.repeat(14)}</span>
          <button type="button" class="cmp-btn send" id="rec-send" aria-label="Sesli mesajı gönder">${icon('send')}</button>
        </div>
        <span class="cmp-sending">gönderiliyor</span>
      </form>`;
    const inp = $('#cmp-in'), mic = $('#cmp-mic'), send = $('#cmp-send');
    const sync = () => {
      inp.style.height = 'auto';
      inp.style.height = `${Math.min(inp.scrollHeight, 132)}px`;
      const has = !!inp.value.trim();
      mic.hidden = has;
      send.hidden = !has;
    };
    inp.oninput = sync;
    inp.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); $('#composer').requestSubmit(); }
    };
    $('#composer').onsubmit = (e) => {
      e.preventDefault();
      const text = inp.value.trim();
      if (!text) return;
      inp.value = '';
      sync();
      inp.focus();
      this.stick = true;
      guard(() => S.store.sendMessage(S.pairId, { uid: S.uid, kind: 'text', text }));
    };
    mic.onclick = () => startRec();
    $('#rec-cancel').onclick = () => stopRec(false);
    $('#rec-send').onclick = () => { this.stick = true; stopRec(true); };
    $('#chat-head').onclick = openGroupSheet;
    $('#chat-list').onclick = (e) => { const v = e.target.closest('.voice'); if (v) playVoice(v); };
    S.onLeave = () => { stopRec(false); AUD.el?.pause(); };
  },
  update() {
    const head = $('#chat-head');
    const p = partner(), streak = groupStreak();
    const hs = `${groupName()}|${groupPhoto().length}|${streak}|${p?.id}|${S.users.map((u) => (u.photo || '').length).join()}`;
    if (head && hs !== this.headSig) {
      this.headSig = hs;
      head.innerHTML = `${groupAvatar('md')}
        <span class="chat-head-t">
          <span class="chat-name"><b>${esc(groupName())}</b><span class="pill ${streak ? '' : 'off'}">${icon('flame')}${streak}</span></span>
          ${p ? `<small class="pres ch-pres" data-pres="${esc(p.id)}"></small>` : '<small class="muted">partnerin henüz katılmadı</small>'}
        </span>`;
    }
    this.renderList();
    if (document.visibilityState === 'visible') markRead();
  },
  renderList() {
    const list = $('#chat-list');
    if (!list) return;
    const ms = S.messages;
    const seenAt = +(partner()?.chatReadAt) || 0;
    const sig = ms ? `${ms.length}:${ms.at(-1)?.id || ''}:${ms.at(-1)?.at || ''}:${ms.filter((m) => m.pending).length}:${seenAt}:${S.users.map((u) => u.id + (u.photo || '').length).join()}` : 'yok';
    if (sig === this.sig) return;
    this.sig = sig;
    const doc = document.documentElement;
    const nearBottom = innerHeight + scrollY >= doc.scrollHeight - 160;
    if (!ms) { list.innerHTML = '<p class="chat-wait muted center">Mesajlar yükleniyor</p>'; return; }
    if (!ms.length) {
      list.innerHTML = `<div class="chat-empty">${sticker('heart')}<b>İlk mesajı sen yaz</b>
        <p class="muted">Sesli mesaj için sağ alttaki mikrofona dokun. En fazla 2 dakika kaydeder.</p></div>`;
      return;
    }
    let html = '', prevDay = '';
    const lastMine = ms.reduce((k, m, i) => (m.uid === S.uid ? i : k), -1);
    const stateOf = (m) => (m.pending ? 'wait' : m.at <= seenAt ? 'read' : 'sent');
    const STATE_TXT = { wait: 'Gönderiliyor', sent: 'Gönderildi', read: 'Okundu' };
    const ticks = (st) => `<span class="ticks ${st}" aria-label="${STATE_TXT[st]}">${st === 'wait'
      ? '<svg viewBox="0 0 16 12" aria-hidden="true"><circle cx="8" cy="6" r="4.2"/><path d="M8 3.8V6l1.5 1"/></svg>'
      : `<svg viewBox="0 0 18 12" aria-hidden="true"><path d="m1.5 6.5 3 3 6.5-7"/>${st === 'read' ? '<path d="m8.5 9.5 6.5-7"/>' : ''}</svg>`}</span>`;
    ms.forEach((m, i) => {
      const dk = dayKey(m.at);
      if (dk !== prevDay) { html += `<p class="chat-day"><span>${dayLabel(m.at)}</span></p>`; prevDay = dk; }
      const mine = m.uid === S.uid;
      const next = ms[i + 1];
      const last = !next || next.uid !== m.uid || dayKey(next.at) !== dk || next.at - m.at > 5 * 60000;
      let body;
      if (m.kind === 'voice') {
        const h = hashOf(m.mid || m.id);
        let x = h || 1;
        const bars = Array.from({ length: 26 }, () => { x = (x * 1103515245 + 12345) >>> 0; return `<i style="--h:${30 + (x >>> 8) % 66}%"></i>`; }).join('');
        body = `<button type="button" class="voice" data-mid="${esc(m.mid)}" data-parts="${+m.parts || 1}" data-dur="${+m.dur || 0}" aria-label="Sesli mesajı dinle, ${mmss(+m.dur || 0)}">
          <span class="v-play">${icon('play')}</span><span class="v-bars">${bars}</span><span class="v-time">${mmss(+m.dur || 0)}</span></button>`;
      } else body = `<p class="msg-text" translate="no">${esc(m.text)}</p>`;
      html += `<div class="msg ${mine ? 'me' : 'her'} ${last ? 'last' : ''}">
        ${!mine ? (last ? avatar(userOf(m.uid), 'sm') : '<span class="av-gap"></span>') : ''}
        <div class="bubble ${m.kind === 'voice' ? 'is-voice' : ''}">${body}<time>${hhmm(m.at)}${mine ? ticks(stateOf(m)) : ''}</time></div></div>`;
      if (i === lastMine && mine) {
        const st = stateOf(m);
        html += `<p class="receipt ${st}">${STATE_TXT[st]}</p>`;
      }
    });
    list.innerHTML = html;
    if (AUD.el && AUD.mid) AUD.el.dispatchEvent(new Event('timeupdate'));
    if (this.first || nearBottom || this.stick) {
      requestAnimationFrame(() => window.scrollTo({ top: doc.scrollHeight, behavior: this.first || RM ? 'auto' : 'smooth' }));
      this.first = false;
      this.stick = false;
    }
  },
};

/* ---------- Albüm ---------- */
function drawScaled(src, w, h, max, q) {
  const s = Math.min(1, max / Math.max(w, h));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * s));
  cv.height = Math.max(1, Math.round(h * s));
  const cx = cv.getContext('2d');
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(src, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', q);
}
function makeThumb(src, w, h) {
  let t = drawScaled(src, w, h, 360, 0.7);
  if (t.length > 120000) t = drawScaled(src, w, h, 240, 0.6);
  return t;
}
async function prepImage(file) {
  file = await readableImage(file);
  if (!file) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const W = img.naturalWidth, H = img.naturalHeight;
    return { kind: 'photo', data: drawScaled(img, W, H, 1600, 0.82), thumb: makeThumb(img, W, H), w: W, h: H, mime: 'image/jpeg' };
  } finally { URL.revokeObjectURL(url); }
}
async function prepVideo(file) {
  const url = URL.createObjectURL(file);
  let thumb = '', w = 0, h = 0, dur = 0;
  try {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('playsinline', '');
    v.src = url;
    await withTimeout(new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; v.load(); }), 7000);
    dur = Math.round(v.duration || 0); w = v.videoWidth; h = v.videoHeight;
    v.currentTime = Math.min(0.4, (v.duration || 1) / 3);
    await withTimeout(new Promise((ok) => { v.onseeked = ok; }), 4000).catch(() => {});
    if (w && h) thumb = makeThumb(v, w, h);
  } catch (e) { console.warn('video önizleme', e); }
  URL.revokeObjectURL(url);
  return { kind: 'video', data: await blobToDataURL(file), thumb, w, h, dur, mime: file.type || 'video/mp4' };
}

function albumTopicOptions(subject, sel) {
  if (!subject) return '';
  return '<option value="">Konu seçme, sadece ders</option>' + allTopicGroups(subject).map((gr) =>
    `<optgroup translate="no" label="${esc(gr.group)}">${gr.topics.map((t) => `<option ${t === sel ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('');
}
const albumLabel = (a) => a.topic || a.subject || a.place || '';

async function pickAlbumFile(file) {
  const todays = S.logs.filter((l) => l.uid === S.uid && l.date === L.todayStr()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
  const pick = { subject: todays?.subject && mySubjects().includes(todays.subject) ? todays.subject : '', topic: todays?.topic || '' };
  if (!looksLikeImage(file)) return toast('Albüme sadece fotoğraf eklenebilir.', 'err');
  const isVid = false;
  let prep;
  try { prep = await prepImage(file); }
  catch (e) { console.error(e); return toast(e.heic ? HEIC_FAIL : 'Bu dosya açılamadı. Başka bir tane dene.', 'err'); }
  if (!prep) return;
  openSheet(`<p class="hand sheet-hand">albüme ekle</p>
    <div class="alb-prev pola" style="--r:-2deg">
      <span class="pola-img">${prep.thumb ? `<img src="${prep.thumb}" alt="">` : `<span class="pola-ph">${icon('video')}</span>`}
      ${isVid ? `<span class="pola-vid">${icon('play')}${prep.dur ? mmss(prep.dur) : 'video'}</span>` : ''}</span>
    </div>
    <div class="field"><span class="field-title">Ne çalıştın? <small class="muted">isteğe bağlı</small></span>
      <div class="chips subj-chips" id="a-subj">${mySubjects().map((x) => `<button type="button" class="chip ${x === pick.subject ? 'on' : ''}" data-s="${esc(x)}" style="--sc:${meta(x).color}"><i></i>${esc(x)}</button>`).join('')}</div>
      <select id="a-topic" aria-label="Konu" ${pick.subject ? '' : 'hidden'}>${albumTopicOptions(pick.subject, pick.topic)}</select></div>
    <label class="field"><span class="field-title">Not <small class="muted">isteğe bağlı</small></span>
      <input id="a-cap" maxlength="140" placeholder="bugün 4 saat çalıştık"></label>
    <div class="upbar" id="a-bar" hidden><i></i></div>
    <button class="btn primary big" id="a-save">Albüme ekle</button>
    <button class="btn text" data-close>Vazgeç</button>`);
  $('#a-subj').onclick = (e) => {
    const c = e.target.closest('[data-s]');
    if (!c) return;
    pick.subject = pick.subject === c.dataset.s ? '' : c.dataset.s;
    pick.topic = '';
    $$('#a-subj .chip').forEach((x) => x.classList.toggle('on', x.dataset.s === pick.subject));
    const sel = $('#a-topic');
    sel.hidden = !pick.subject;
    sel.innerHTML = albumTopicOptions(pick.subject, '');
  };
  $('#a-save').onclick = async () => {
    const btn = $('#a-save'), bar = $('#a-bar');
    btn.disabled = true;
    btn.textContent = 'Yükleniyor';
    bar.hidden = false;
    const subject = pick.subject || '', topic = subject ? $('#a-topic').value : '', caption = $('#a-cap').value.trim().slice(0, 140);
    const ok = await guard(async () => {
      const { mid, parts } = await S.store.putMedia(S.pairId, S.uid, prep.data, (f) => { bar.firstElementChild.style.width = `${Math.round(f * 100)}%`; });
      await S.store.addAlbumItem(S.pairId, { uid: S.uid, kind: prep.kind, mid, parts, thumb: prep.thumb, w: prep.w, h: prep.h, dur: prep.dur || 0, mime: prep.mime, subject, topic, caption, date: L.todayStr(), reactions: {} });
    }, 'Albüme eklendi');
    if (ok) closeSheet();
    else { btn.disabled = false; btn.textContent = 'Albüme ekle'; bar.hidden = true; }
  };
}

function reactionSummary(r) {
  const counts = new Map();
  for (const e of Object.values(r || {})) if (e) counts.set(e, (counts.get(e) || 0) + 1);
  return [...counts].map(([e, n]) => (n > 1 ? `${e}<small>${n}</small>` : e)).join('');
}

async function openViewer(id) {
  const item = (S.album || []).find((a) => a.id === id);
  if (!item) return;
  const mine = item.uid === S.uid, who = userOf(item.uid);
  const myRe = item.reactions?.[S.uid] || '';
  const when = new Date(item.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  openSheet(`<div class="viewer">
      <div class="v-media" id="v-media" style="${item.w && item.h ? `aspect-ratio:${item.w}/${item.h}` : ''}">
        ${item.thumb ? `<img class="v-low" src="${item.thumb}" alt="">` : ''}<span class="v-spin" id="v-spin"></span></div>
      <div class="v-meta">${avatar(who, 'sm')}<div><b>${mine ? 'Sen ekledin' : `${esc(firstName(who))} ekledi`}</b><small>${when}</small></div></div>
      ${item.subject ? `<p class="v-subj" style="--sc:${meta(item.subject).color}">${subjStk(item.subject)}<span><b>${esc(item.subject)}</b>${item.topic ? `<small>${esc(item.topic)}</small>` : ''}</span></p>`
        : item.place ? `<p class="v-place hand">${icon('pin')}<span>${esc(item.place)}</span></p>` : ''}
      ${item.caption ? `<p class="v-cap" translate="no">${esc(item.caption)}</p>` : ''}
      <div class="v-react" id="v-react" role="group" aria-label="Tepki bırak">
        ${REACTIONS.map((e) => `<button class="re ${myRe === e ? 'on' : ''}" data-e="${e}" aria-pressed="${myRe === e}">${e}</button>`).join('')}
      </div>
      <p class="v-reacted" id="v-reacted"></p>
      ${mine ? `<button class="btn text danger v-del" id="v-del">${icon('trash')}<span>Albümden kaldır</span></button>` : ''}
      <button class="btn text" data-close>Kapat</button>
    </div>`, 'viewer');
  const paintRe = () => {
    const it = (S.album || []).find((a) => a.id === id) || item;
    const parts = Object.entries(it.reactions || {}).filter(([, e]) => e).map(([u, e]) => `${u === S.uid ? 'Sen' : esc(firstName(userOf(u)))} ${e}`);
    $('#v-reacted') && ($('#v-reacted').innerHTML = parts.join('<span class="sep"></span>'));
  };
  paintRe();
  $('#v-react').onclick = async (e) => {
    const b = e.target.closest('.re');
    if (!b) return;
    const it = (S.album || []).find((a) => a.id === id) || item;
    const next = it.reactions?.[S.uid] === b.dataset.e ? '' : b.dataset.e;
    $$('#v-react .re').forEach((x) => { x.classList.toggle('on', x.dataset.e === next); x.setAttribute('aria-pressed', x.dataset.e === next); });
    if (next) bump(b, 1.3);
    await guard(() => S.store.setReaction(S.pairId, id, S.uid, next));
    paintRe();
  };
  $('#v-del') && ($('#v-del').onclick = async () => {
    if (!confirm(`Bu ${item.kind === 'video' ? 'video' : 'fotoğraf'} albümden kaldırılsın mı? İkinizin albümünden de silinir.`)) return;
    if (await guard(async () => { await S.store.deleteAlbumItem(S.pairId, id); await S.store.deleteMedia(S.pairId, item.mid, item.parts || 1); }, 'Albümden kaldırıldı')) closeSheet();
  });
  try {
    const url = await mediaURL(item.mid, item.parts || 1);
    const box = $('#v-media');
    if (!box) return;
    box.innerHTML = item.kind === 'video'
      ? `<video src="${url}" controls playsinline preload="metadata" ${item.thumb ? `poster="${item.thumb}"` : ''}></video>`
      : `<img src="${url}" alt="">`;
  } catch (e) {
    console.error(e);
    $('#v-spin')?.remove();
    toast('Dosya açılamadı. İnterneti kontrol et.', 'err');
  }
}

const Album = {
  title: 'Albümümüz',
  mount(el) {
    this.sig = '';
    el.innerHTML = `
      <div class="alb-top">
        <p class="hand alb-hand">neleri çalıştık, birlikte geçen günler</p>
        <button class="btn primary alb-add" id="alb-add">${icon('plus')}<span>Fotoğraf ekle</span></button>
        <input type="file" id="alb-file" accept="image/*" hidden>
      </div>
      <div id="alb-grid"></div>`;
    $('#alb-add').onclick = () => $('#alb-file').click();
    $('#alb-file').onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pickAlbumFile(f); };
    $('#alb-grid').onclick = (e) => { const b = e.target.closest('.pola[data-id]'); if (b) openViewer(b.dataset.id); };
  },
  update() {
    localStorage.setItem(ALB_KEY, String(Math.max(Date.now(), ...(S.album || []).map((a) => a.at || 0))));
    const items = S.album || [];
    const sig = items.map((a) => `${a.id}${reactionSummary(a.reactions)}`).join('|');
    if (sig === this.sig) return;
    this.sig = sig;
    const grid = $('#alb-grid');
    if (!items.length) {
      grid.innerHTML = `<div class="alb-empty">${sticker('star')}<b>Albüm henüz boş</b>
        <p class="muted">Çalıştığın konunun, defterinin ya da masanın fotoğrafını ekle, hangi ders ve konu olduğunu seç. Fotoğraflara ikiniz de tepki bırakabilirsiniz.</p></div>`;
      return;
    }
    let html = '', month = '';
    for (const a of items) {
      const m = new Date(a.at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
      if (m !== month) { html += `${month ? '</div>' : ''}<h2 class="alb-month hand">${m}</h2><div class="alb-grid">`; month = m; }
      const r = ((hashOf(a.id) % 7) - 3) * 0.8;
      const re = reactionSummary(a.reactions);
      html += `<button class="pola" data-id="${esc(a.id)}" style="--r:${r}deg" aria-label="${a.kind === 'video' ? 'Video' : 'Fotoğraf'}${albumLabel(a) ? `, ${esc(albumLabel(a))}` : ''}">
        <span class="pola-img">${a.thumb ? `<img src="${a.thumb}" alt="" loading="lazy">` : `<span class="pola-ph">${icon(a.kind === 'video' ? 'video' : 'image')}</span>`}
          ${a.kind === 'video' ? `<span class="pola-vid">${icon('play')}${a.dur ? mmss(a.dur) : ''}</span>` : ''}
          ${re ? `<span class="pola-re">${re}</span>` : ''}</span>
        <span class="pola-cap hand">${esc(albumLabel(a) || a.caption || new Date(a.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }))}</span>
        ${a.subject && a.topic ? `<span class="pola-subj" style="--sc:${meta(a.subject).color}">${esc(a.subject)}</span>` : ''}
        <span class="pola-by" style="--c:${colorOf(a.uid)}"></span>
      </button>`;
    }
    grid.innerHTML = `${html}</div>`;
  },
};

/* ---------- Sürüklenebilir albüm kutusu ---------- */
function buildFab() {
  if ($('#fab-album')) return;
  const b = document.createElement('button');
  b.className = 'fab-album';
  b.id = 'fab-album';
  b.setAttribute('aria-label', 'Albümü aç');
  b.innerHTML = `<span class="fab-in" aria-hidden="true"><i class="fp fp1"></i><i class="fp fp2"></i><i class="fp fp3"><em></em></i></span><span class="fab-dot" hidden></span>`;
  document.body.appendChild(b);
  const SIZE = 58, M = 10;
  let pos;
  try { pos = JSON.parse(localStorage.getItem(FAB_KEY)) || {}; } catch { pos = {}; }
  pos = { side: pos.side === 'l' ? 'l' : 'r', y: typeof pos.y === 'number' ? pos.y : 0.58 };
  let x = 0, y = 0;
  const bounds = () => {
    const sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fab-sb')) || 0;
    return { top: 70, bottom: innerHeight - SIZE - 110 - sb };
  };
  const place = (anim) => {
    const { top, bottom } = bounds();
    x = pos.side === 'l' ? M : innerWidth - SIZE - M;
    y = Math.max(top, Math.min(bottom, pos.y * innerHeight));
    b.classList.toggle('snap', !!anim);
    b.style.transform = `translate(${x}px, ${y}px)`;
  };
  place(false);
  let idleT;
  const wake = () => { b.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => b.classList.add('idle'), 3000); };
  wake();
  let st = null;
  b.addEventListener('pointerdown', (e) => {
    try { b.setPointerCapture(e.pointerId); } catch {}
    st = { px: e.clientX, py: e.clientY, x, y, moved: false };
    b.classList.remove('snap');
    b.classList.add('held');
    wake();
  });
  b.addEventListener('pointermove', (e) => {
    if (!st) return;
    const dx = e.clientX - st.px, dy = e.clientY - st.py;
    if (!st.moved && Math.hypot(dx, dy) < 7) return;
    st.moved = true;
    x = Math.max(0, Math.min(innerWidth - SIZE, st.x + dx));
    y = Math.max(0, Math.min(innerHeight - SIZE, st.y + dy));
    b.style.transform = `translate(${x}px, ${y}px)`;
  });
  const end = (e, cancelled) => {
    if (!st) return;
    b.classList.remove('held');
    const moved = st.moved;
    st = null;
    if (moved) {
      pos = { side: x + SIZE / 2 < innerWidth / 2 ? 'l' : 'r', y: y / innerHeight };
      localStorage.setItem(FAB_KEY, JSON.stringify(pos));
      place(true);
    } else if (!cancelled) {
      bump(b, 1.15);
      go('album');
    }
    wake();
  };
  b.addEventListener('pointerup', (e) => end(e, false));
  b.addEventListener('pointercancel', (e) => end(e, true));
  b.addEventListener('click', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('album'); } });
  addEventListener('resize', () => place(false));
  paintBadges();
}

const ROUTES = {
  menu: Menu, home: Home, biz: Together, gelisim: Progress, kayitlar: History,
  sayac: TimerPage, calis: AddStudy, deneme: AddExam, konu: WeeklyTopic, ayarlar: Settings,
  sohbet: Chat, album: Album,
};

/* ---------- servis çalışanı (internetsiz açılış) ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
