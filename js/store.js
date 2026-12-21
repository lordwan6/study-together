// Veri katmanı. Firebase ayarı varsa Firestore, yoksa cihazda çalışan demo.
// İki uygulama da aynı arayüzü sunar; app.js hangisinin çalıştığını bilmez.

import { todayStr, addDays, MIN_GOAL_HOURS } from './logic.js';
import { randomName, randomPair } from './names.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2';
const MEDIA_CHUNK = 700000; // bir medya parçası en fazla bu kadar karakter

export async function createStore(config) {
  return config ? createFirebaseStore(config) : createDemoStore();
}

export function newProfile(name) {
  const today = todayStr();
  return {
    name,
    pairId: null,
    createdAt: today,
    goalHistory: [{ from: today, start: MIN_GOAL_HOURS, step: 0, max: MIN_GOAL_HOURS }],
    freezes: [],
    targetDept: '',
    targetRank: null,
    targetNets: { TYT: {}, AYT: {} },
  };
}

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

/* ===================== Firebase ===================== */
async function createFirebaseStore(config) {
  const { initializeApp } = await import(`${FB}/firebase-app.js`);
  const A = await import(`${FB}/firebase-auth.js`);
  const F = await import(`${FB}/firebase-firestore.js`);

  const app = initializeApp(config);
  const auth = A.getAuth(app);
  let db;
  try {
    db = F.initializeFirestore(app, {
      localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
    });
  } catch {
    db = F.getFirestore(app);
  }

  const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  // Grubun kayıtlarıyla kendi kayıtlarını birleştirir. Böylece gruptan ayrılıp yeni gruba geçen biri
  // kendi geçmişini kaybetmez, ama yeni partnerin eski grubundaki kayıtları görmez.
  function watchMerged(col, pairId, uid, cb) {
    let a = null, b = uid ? null : [];
    const emit = () => {
      if (!a || !b) return;
      const m = new Map();
      [...a, ...b].forEach((x) => m.set(x.id, x));
      cb([...m.values()]);
    };
    const un1 = F.onSnapshot(F.query(col, F.where('pairId', '==', pairId)), (s) => { a = docsOf(s); emit(); }, (e) => console.error(e));
    const un2 = uid ? F.onSnapshot(F.query(col, F.where('uid', '==', uid)), (s) => { b = docsOf(s); emit(); }, (e) => { console.error(e); b = []; emit(); }) : () => {};
    return () => { un1(); un2(); };
  }
  // Bir sorgunun bütün belgelerini 400'lük paketlerle siler
  async function deleteQuery(q, onEach) {
    const snap = await F.getDocs(q);
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = F.writeBatch(db);
      snap.docs.slice(i, i + 400).forEach((d) => { batch.delete(d.ref); onEach?.(d); });
      await batch.commit();
    }
    return snap.size;
  }
  async function leave(uid, pairId, name) {
    const batch = F.writeBatch(db);
    batch.update(F.doc(db, 'pairs', pairId), {
      members: F.arrayRemove(uid), closed: true, [`left.${uid}`]: { name: name || '', at: Date.now() },
    });
    batch.update(F.doc(db, 'users', uid), { pairId: null, presence: null });
    await batch.commit();
  }

  return {
    demo: false,

    onAuth(cb) {
      return A.onAuthStateChanged(auth, (u) => cb(u ? u.uid : null));
    },
    async signUp(name, email, password) {
      const cred = await A.createUserWithEmailAndPassword(auth, email, password);
      await F.setDoc(F.doc(db, 'users', cred.user.uid), newProfile(name));
    },
    async signIn(email, password) {
      await A.signInWithEmailAndPassword(auth, email, password);
    },
    async resetPassword(email) {
      await A.sendPasswordResetEmail(auth, email);
    },
    signOut: () => A.signOut(auth),

    watchProfile(uid, cb) {
      return F.onSnapshot(F.doc(db, 'users', uid), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null));
    },
    async saveProfile(uid, data) {
      await F.updateDoc(F.doc(db, 'users', uid), data);
    },
    async ensureProfile(uid, name) {
      const ref = F.doc(db, 'users', uid);
      if (!(await F.getDoc(ref)).exists()) await F.setDoc(ref, newProfile(name || randomName()));
    },

    async createPair(uid) {
      for (let i = 0; i < 5; i++) {
        const code = randomCode();
        const ref = F.doc(db, 'pairs', code);
        try { if ((await F.getDoc(ref)).exists()) continue; }
        catch (e) { if (e?.code === 'permission-denied') continue; throw e; }
        const batch = F.writeBatch(db);
        batch.set(ref, { members: [uid], createdAt: todayStr(), weeklyTopic: null, customTopics: [] });
        batch.update(F.doc(db, 'users', uid), { pairId: code });
        await batch.commit();
        return code;
      }
      throw new Error('Kod oluşturulamadı, tekrar dene.');
    },
    async joinPair(uid, code) {
      code = code.trim().toUpperCase();
      const ref = F.doc(db, 'pairs', code);
      await F.runTransaction(db, async (tx) => {
        let s;
        try { s = await tx.get(ref); }
        catch (e) { if (e?.code === 'permission-denied') throw new Error('Bu grup dolu ya da kapanmış.'); throw e; }
        if (!s.exists()) throw new Error('Bu kodla bir grup bulunamadı.');
        if (s.data().closed && !(s.data().members || []).includes(uid)) throw new Error('Bu grup kapanmış. Yeni bir grup kurun.');
        const members = s.data().members || [];
        if (!members.includes(uid)) {
          if (members.length >= 2) throw new Error('Bu grup dolu.');
          tx.update(ref, { members: [...members, uid] });
        }
        tx.update(F.doc(db, 'users', uid), { pairId: code });
      });
    },
    watchPair(pairId, cb) {
      return F.onSnapshot(F.doc(db, 'pairs', pairId), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null));
    },
    async setWeeklyTopic(pairId, topic) {
      await F.updateDoc(F.doc(db, 'pairs', pairId), { weeklyTopic: topic });
    },
    async setPairInfo(pairId, patch) {
      await F.updateDoc(F.doc(db, 'pairs', pairId), patch);
    },
    async addCustomTopic(pairId, subject, topic) {
      await F.updateDoc(F.doc(db, 'pairs', pairId), { customTopics: F.arrayUnion({ subject, topic }) });
    },

    watchPairUsers(pairId, cb) {
      const q = F.query(F.collection(db, 'users'), F.where('pairId', '==', pairId));
      return F.onSnapshot(q, (s) => cb(docsOf(s)));
    },

    watchLogs(pairId, cb, uid) {
      return watchMerged(F.collection(db, 'logs'), pairId, uid, cb);
    },
    addLog: (log) => F.addDoc(F.collection(db, 'logs'), { ...log, createdAt: Date.now() }),
    deleteLog: (id) => F.deleteDoc(F.doc(db, 'logs', id)),

    watchExams(pairId, cb, uid) {
      return watchMerged(F.collection(db, 'exams'), pairId, uid, cb);
    },
    addExam: (exam) => F.addDoc(F.collection(db, 'exams'), { ...exam, createdAt: Date.now() }),
    deleteExam: (id) => F.deleteDoc(F.doc(db, 'exams', id)),

    // ---------- Gruptan ayrılma ve hesap silme ----------
    // Ayrılınca grup kapanır: kimse katılamaz, ayrılan kişi hiçbir şeyi göremez.
    async leavePair(uid, pairId, name) { await leave(uid, pairId, name); },

    // Hesabı ve o kişinin BÜTÜN verisini siler: mesajlar, sesli mesajlar, albüm fotoğrafları,
    // çalışma kayıtları, denemeler, profil ve giriş bilgisi. Geri alınamaz.
    async deleteAccount(password, onStep = () => {}) {
      const user = auth.currentUser;
      if (!user) throw new Error('Önce giriş yapmalısın.');
      // Firebase, hesap silmeden önce şifrenin yeniden girilmesini ister
      await A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential(user.email, password));
      const uid = user.uid;
      const prof = (await F.getDoc(F.doc(db, 'users', uid))).data() || {};
      const pairId = prof.pairId;
      if (pairId) {
        const own = (name) => F.query(F.collection(db, 'pairs', pairId, name), F.where('uid', '==', uid));
        onStep('messages'); await deleteQuery(own('messages'));
        onStep('album'); await deleteQuery(own('album'));
        onStep('media'); await deleteQuery(own('media'));
      }
      onStep('logs'); await deleteQuery(F.query(F.collection(db, 'logs'), F.where('uid', '==', uid)));
      onStep('exams'); await deleteQuery(F.query(F.collection(db, 'exams'), F.where('uid', '==', uid)));
      if (pairId) { onStep('pair'); await leave(uid, pairId, prof.name); }
      onStep('profile'); await F.deleteDoc(F.doc(db, 'users', uid));
      onStep('auth'); await A.deleteUser(user);
    },

    // ---------- Sohbet, albüm ve medya: grubun alt koleksiyonları ----------
    watchMessages(pairId, cb) {
      const q = F.query(F.collection(db, 'pairs', pairId, 'messages'), F.orderBy('at', 'desc'), F.limit(300));
      return F.onSnapshot(q, { includeMetadataChanges: true },
        (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data(), pending: d.metadata.hasPendingWrites })).reverse()),
        (e) => console.error(e));
    },
    sendMessage: (pairId, m) => F.addDoc(F.collection(db, 'pairs', pairId, 'messages'), { ...m, at: Date.now() }),

    watchAlbum(pairId, cb) {
      const q = F.query(F.collection(db, 'pairs', pairId, 'album'), F.orderBy('at', 'desc'), F.limit(400));
      return F.onSnapshot(q, (s) => cb(docsOf(s)), (e) => console.error(e));
    },
    addAlbumItem: (pairId, item) => F.addDoc(F.collection(db, 'pairs', pairId, 'album'), { ...item, at: Date.now() }),
    setReaction: (pairId, id, uid, emoji) => F.updateDoc(F.doc(db, 'pairs', pairId, 'album', id), { [`reactions.${uid}`]: emoji || F.deleteField() }),
    deleteAlbumItem: (pairId, id) => F.deleteDoc(F.doc(db, 'pairs', pairId, 'album', id)),

    // Büyük dosyalar parça parça saklanır (bir belge en fazla 1 MB olabilir)
    async putMedia(pairId, uid, data, onProgress) {
      const mid = F.doc(F.collection(db, 'pairs', pairId, 'media')).id;
      const parts = Math.max(1, Math.ceil(data.length / MEDIA_CHUNK));
      for (let i = 0; i < parts; i++) {
        await F.setDoc(F.doc(db, 'pairs', pairId, 'media', `${mid}_${i}`), { uid, part: i, parts, data: data.slice(i * MEDIA_CHUNK, (i + 1) * MEDIA_CHUNK), at: Date.now() });
        onProgress?.((i + 1) / parts);
      }
      return { mid, parts };
    },
    async getMedia(pairId, mid, parts) {
      const snaps = await Promise.all(Array.from({ length: parts }, (_, i) => F.getDoc(F.doc(db, 'pairs', pairId, 'media', `${mid}_${i}`))));
      return snaps.map((s) => s.data()?.data || '').join('');
    },
    async deleteMedia(pairId, mid, parts) {
      await Promise.all(Array.from({ length: parts }, (_, i) => F.deleteDoc(F.doc(db, 'pairs', pairId, 'media', `${mid}_${i}`)).catch(() => {})));
    },
  };
}

/* ===================== Demo (cihazda) ===================== */
const DEMO_KEY = 'ortak-calisma-demo-v5';
const ME = 'demo-me', HER = 'demo-partner', PAIR = 'DEMO01';

function seedDemo() {
  const today = todayStr();
  const start = addDays(today, -20);
  const [n1, n2] = randomPair();
  const me = { ...newProfile(n1), id: ME, pairId: PAIR, createdAt: start,
    goalHistory: [{ from: start, start: 3, step: 0.5, max: 6 }],
    targetDept: 'İTÜ Bilgisayar', targetRank: null,
    targetNets: { TYT: { turkce: 35, sosyal: 15, mat: 35, fen: 17 }, AYT: { mat: 32, fizik: 11, kimya: 11, biyoloji: 11 } } };
  const her = { ...newProfile(n2), id: HER, pairId: PAIR, createdAt: start,
    goalHistory: [{ from: start, start: 2, step: 0, max: 2 }],
    targetDept: 'Hacettepe Hukuk',
    targetNets: { TYT: { turkce: 30, sosyal: 12, mat: 25, fen: 12 }, AYT: { mat: 18, fizik: 5, kimya: 8, biyoloji: 10 } } };

  const plan = [
    ['Matematik', 'Sayı Problemleri'], ['Biyoloji', 'Duyu Organları'],
    ['Türkçe', 'Paragraf'], ['Kimya', 'Gazlar'], ['Fizik', 'Sabit İvmeli Hareket'],
    ['Matematik', 'Trigonometrik Fonksiyonlar'], ['Kimya', 'Mol Kavramı ve Kimyasal Hesaplamalar'],
  ];
  const logs = [];
  let id = 1;
  for (let i = 9; i >= 0; i--) {
    const date = addDays(today, -i);
    // Partner: her gün ~2.5 sa (2 gün önce eksik)
    const p1 = plan[i % plan.length];
    logs.push({ id: 'l' + id++, uid: HER, pairId: PAIR, date, subject: p1[0], topic: p1[1],
      minutes: i === 2 ? 60 : 90, d: 18, y: 5, b: 2, note: '' });
    if (i !== 2) logs.push({ id: 'l' + id++, uid: HER, pairId: PAIR, date, subject: 'Biyoloji', topic: 'Sinir Sistemi ve Refleksler',
      minutes: 60, d: 12, y: 3, b: 0, note: '' });
    // Ben: son 6 günde düzenli
    if (i < 6 && i > 0) {
      const p2 = plan[(i + 3) % plan.length];
      logs.push({ id: 'l' + id++, uid: ME, pairId: PAIR, date, subject: p2[0], topic: p2[1],
        minutes: 150, d: 30, y: 8, b: 4, note: i === 1 ? 'Türev sorularında zorlandım' : '' });
      logs.push({ id: 'l' + id++, uid: ME, pairId: PAIR, date, subject: 'Biyoloji', topic: 'Sinir Sistemi ve Refleksler',
        minutes: 45, d: 15, y: 4, b: 1, note: '' });
    }
  }
  her.freezes = [addDays(today, -2)];

  const ex = (uid, type, daysAgo, title, s) => ({ id: 'e' + id++, uid, pairId: PAIR, type, title, date: addDays(today, -daysAgo), sections: s });
  const exams = [
    ex(ME, 'TYT', 18, 'Deneme 1', { turkce: { d: 26, y: 8 }, sosyal: { d: 9, y: 5 }, mat: { d: 15, y: 9 }, fen: { d: 7, y: 6 } }),
    ex(ME, 'TYT', 11, 'Deneme 2', { turkce: { d: 28, y: 7 }, sosyal: { d: 10, y: 4 }, mat: { d: 18, y: 8 }, fen: { d: 8, y: 5 } }),
    ex(ME, 'TYT', 4, 'Deneme 3', { turkce: { d: 29, y: 6 }, sosyal: { d: 11, y: 4 }, mat: { d: 21, y: 7 }, fen: { d: 10, y: 4 } }),
    ex(ME, 'AYT', 7, 'AYT Deneme 1', { mat: { d: 12, y: 8 }, fizik: { d: 4, y: 3 }, kimya: { d: 5, y: 3 }, biyoloji: { d: 6, y: 2 } }),
    ex(HER, 'TYT', 16, 'Deneme 1', { turkce: { d: 25, y: 9 }, sosyal: { d: 10, y: 4 }, mat: { d: 10, y: 8 }, fen: { d: 5, y: 5 } }),
    ex(HER, 'TYT', 5, 'Deneme 2', { turkce: { d: 28, y: 7 }, sosyal: { d: 11, y: 3 }, mat: { d: 13, y: 7 }, fen: { d: 7, y: 4 } }),
  ];
  const pair = { id: PAIR, members: [ME, HER], createdAt: start,
    weeklyTopic: { subject: 'Biyoloji', topic: 'Sinir Sistemi ve Refleksler', week: null },
    cheers: { [ME]: { from: HER, at: Date.now() - 25 * 60000, text: 'Hadi, sen yaparsın! Akşam konuşuruz.' } } };
  const now = Date.now();
  const messages = [
    { id: 'm1', uid: HER, text: 'Biyolojide sinir sistemini bitirdim, yarın tekrar ederim.', at: now - 3 * 3600000 },
    { id: 'm2', uid: ME, text: 'Süper! Ben de türev sorularına devam ediyorum.', at: now - 2.8 * 3600000 },
    { id: 'm3', uid: HER, text: 'Akşam 9 gibi ara verelim mi?', at: now - 40 * 60000 },
  ];
  return { users: { [ME]: me, [HER]: her }, pair, logs, exams, messages, album: [], nextId: id };
}

const demoMedia = new Map();
function createDemoStore() {
  let data;
  try { data = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch { data = null; }
  if (!data) data = seedDemo();
  // Haftanın konusu demo'da hep bu haftaya ait görünsün
  if (data.pair.weeklyTopic && !data.pair.weeklyTopic.week) {
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    data.pair.weeklyTopic.week = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const listeners = new Set();
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const save = () => {
    localStorage.setItem(DEMO_KEY, JSON.stringify(data));
    for (const fn of listeners) fn();
  };
  const watch = (fn) => {
    fn();
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  return {
    demo: true,
    reset() { localStorage.removeItem(DEMO_KEY); location.reload(); },
    onAuth(cb) { setTimeout(() => cb(ME), 0); return () => {}; },
    signOut() { alert('Demo modunda çıkış yok. Firebase kurulunca gerçek hesaplarla girilecek.'); },

    watchProfile: (uid, cb) => watch(() => cb(data.users[uid] ? clone(data.users[uid]) : null)),
    async saveProfile(uid, patch) { Object.assign(data.users[uid], clone(patch)); save(); },

    watchPair: (pairId, cb) => watch(() => cb(clone(data.pair))),
    async setWeeklyTopic(pairId, topic) { data.pair.weeklyTopic = topic; save(); },
    async setPairInfo(pairId, patch) { Object.assign(data.pair, patch); save(); },
    async addCustomTopic(pairId, subject, topic) {
      data.pair.customTopics = data.pair.customTopics || [];
      if (!data.pair.customTopics.some((c) => c.subject === subject && c.topic === topic)) data.pair.customTopics.push({ subject, topic });
      save();
    },
    watchPairUsers: (pairId, cb) => watch(() => cb(Object.values(clone(data.users)).filter((u) => u.pairId === pairId))),

    watchLogs: (pairId, cb) => watch(() => cb(clone(data.logs))),
    async leavePair(uid) {
      data.pair.members = (data.pair.members || []).filter((m) => m !== uid);
      data.pair.closed = true;
      data.pair.left = { ...(data.pair.left || {}), [uid]: { name: data.users[uid]?.name || '', at: Date.now() } };
      data.users[uid].pairId = null;
      save();
    },
    async deleteAccount(password, onStep = () => {}) {
      if (!password) throw new Error('Şifreni yaz.');
      for (const st of ['messages', 'album', 'media', 'logs', 'exams', 'pair', 'profile', 'auth']) { onStep(st); await new Promise((r) => setTimeout(r, 150)); }
      alert('Demo modunda hesap silinmez. Gerçek uygulamada burada bütün verilerin silinirdi.');
    },
    async createPair(uid) { data.pair = { id: 'DEMO02', members: [uid], createdAt: todayStr() }; data.users[uid].pairId = 'DEMO02'; save(); return 'DEMO02'; },
    async joinPair() { throw new Error('Demo modunda başka gruba katılınamaz.'); },
    async addLog(log) { data.logs.push({ ...log, id: 'l' + data.nextId++, createdAt: Date.now() }); save(); },
    async deleteLog(id) { data.logs = data.logs.filter((l) => l.id !== id); save(); },

    watchExams: (pairId, cb) => watch(() => cb(clone(data.exams))),
    async addExam(exam) { data.exams.push({ ...exam, id: 'e' + data.nextId++, createdAt: Date.now() }); save(); },
    async deleteExam(id) { data.exams = data.exams.filter((e) => e.id !== id); save(); },

    // Demo: mesajlar ve albüm cihazda, büyük dosyalar sadece bu oturumda
    watchMessages: (pairId, cb) => watch(() => cb(clone(data.messages || []))),
    async sendMessage(pairId, m) { (data.messages = data.messages || []).push({ ...m, id: 'm' + data.nextId++, at: Date.now() }); save(); },
    watchAlbum: (pairId, cb) => watch(() => cb(clone(data.album || []).sort((a, b) => b.at - a.at))),
    async addAlbumItem(pairId, item) { (data.album = data.album || []).push({ ...item, id: 'a' + data.nextId++, at: Date.now() }); save(); },
    async setReaction(pairId, id, uid, emoji) {
      const it = (data.album || []).find((x) => x.id === id);
      if (!it) return;
      it.reactions = it.reactions || {};
      if (emoji) it.reactions[uid] = emoji; else delete it.reactions[uid];
      save();
    },
    async deleteAlbumItem(pairId, id) { data.album = (data.album || []).filter((x) => x.id !== id); save(); },
    async putMedia(pairId, uid, d, onProgress) { const mid = 'x' + data.nextId++; demoMedia.set(mid, d); onProgress?.(1); return { mid, parts: 1 }; },
    async getMedia(pairId, mid) { return demoMedia.get(mid) || ''; },
    async deleteMedia(pairId, mid) { demoMedia.delete(mid); },
  };
}
