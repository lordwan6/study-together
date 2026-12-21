// Dil desteği. Uygulamanın metinleri Türkçe yazılıdır; İngilizce seçilince ekrandaki yazılar
// sözlükten (i18n-en.js) anında çevrilir. Türkçe seçiliyken burası hiçbir şey yapmaz.
// Kullanıcının yazdığı içerik (mesajlar, notlar, ders ve konu adları...) translate="no" ile korunur.

const LANG_KEY = 'ortak-calisma-dil';
// Varsayılan dil İngilizce. Ama uygulamayı bu cihazda daha önce kullanmış biri (eski sürümden kalan
// ortak-calisma-* kayıtları var) Türkçe'de kalır: güncelleme kimsenin dilini kendiliğinden değiştirmez.
let lang = 'en', autoPicked = false;
try {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved) lang = saved === 'tr' ? 'tr' : 'en';
  else {
    const used = Object.keys(localStorage).some((k) => k.startsWith('ortak-calisma-') && !k.startsWith('ortak-calisma-demo'));
    lang = used ? 'tr' : 'en';
    autoPicked = true;
    localStorage.setItem(LANG_KEY, lang);
  }
} catch {}

export const getLang = () => lang;
export function setLang(v) {
  try { localStorage.setItem(LANG_KEY, v === 'en' ? 'en' : 'tr'); } catch {}
  location.reload();
}

let D = null; // sözlük
const done = new WeakMap(); // düğüm -> son yazdığımız çeviri
const ATTRS = ['placeholder', 'aria-label', 'title', 'label'];

function translateText(src) {
  const lead = src.match(/^\s*/)[0], trail = src.match(/\s*$/)[0];
  const core = src.trim();
  if (!core) return null;
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(core)) {
    // Sadece sayı: Türkçe ondalık virgülü ve binlik noktası (16,75 / 2.715)
    if (!/\d[.,]\d/.test(core)) return null;
    return lead + core.replace(/\d+(?:[.,]\d+)+/g, (m) => m.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.'))) + trail;
  }
  let out = D.exact[core];
  if (out == null) {
    for (const [re, rep] of D.patterns) {
      if (re.test(core)) { out = core.replace(re, rep); break; }
    }
  }
  if (out == null) {
    let t = core;
    for (const [re, rep] of D.tokens) t = t.replace(re, rep);
    if (t !== core) out = t;
  }
  if (out == null) { if (D.missing) D.missing.add(core); return null; }
  return lead + out + trail;
}
const skip = (el) => !el || el.closest?.('[translate="no"], script, style, textarea, .clock');

function doText(n) {
  if (done.get(n) === n.nodeValue) return;
  if (skip(n.parentElement)) return;
  const t = translateText(n.nodeValue);
  if (t != null && t !== n.nodeValue) n.nodeValue = t;
  done.set(n, n.nodeValue);
}
function doAttrs(el) {
  if (skip(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (!v) continue;
    const t = translateText(v);
    if (t != null && t !== v) el.setAttribute(a, t);
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1) return;
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doAttrs(n);
}
export const t = (s) => (D ? translateText(s) ?? s : s);

export async function startI18n() {
  // Dil bu açılışta kendiliğinden seçildiyse ve telefonda daha önce giriş yapılmışsa eski kullanıcıdır: Türkçe kalsın.
  if (autoPicked && lang === 'en') {
    try {
      const dbs = (await indexedDB.databases?.()) || [];
      if (dbs.some((d) => d.name === 'firebaseLocalStorageDb')) { lang = 'tr'; localStorage.setItem(LANG_KEY, 'tr'); }
    } catch {}
  }
  if (lang !== 'en') return;
  document.documentElement.lang = 'en';
  D = (await import('./i18n-en.js')).default;
  if (new URLSearchParams(location.search).has('i18n-missing')) { D.missing = new Set(); window.__missing = D.missing; }
  const nativeConfirm = window.confirm.bind(window), nativeAlert = window.alert.bind(window);
  window.confirm = (m) => nativeConfirm(t(String(m)));
  window.alert = (m) => nativeAlert(t(String(m)));
  walk(document.body);
  document.title = t(document.title);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
