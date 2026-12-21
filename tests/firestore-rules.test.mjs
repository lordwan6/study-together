import fs from 'fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, writeBatch, arrayRemove, arrayUnion, deleteField } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-ortak', firestore: { rules: fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')} });
let pass = 0, fail = 0;
async function t(name, expect, fn) {
  try { await (expect ? assertSucceeds(fn()) : assertFails(fn())); pass++; console.log('  ok  ', name); }
  catch (e) { fail++; console.log('  FAIL', name, '->', e.message?.split('\n')[0]); }
}
const db = (u) => (u ? env.authenticatedContext(u).firestore() : env.unauthenticatedContext().firestore());

await env.withSecurityRulesDisabled(async (c) => {
  const f = c.firestore();
  // Mevcut veriye benzer: closed / left alanı olmayan eski grup
  await setDoc(doc(f, 'pairs/P1'), { members: ['A', 'B'], createdAt: '2026-12-01', weeklyTopic: null, customTopics: [], name: 'Biz' });
  await setDoc(doc(f, 'users/A'), { name: 'Ali', pairId: 'P1' });
  await setDoc(doc(f, 'users/B'), { name: 'Elif', pairId: 'P1' });
  await setDoc(doc(f, 'users/C'), { name: 'Yabancı', pairId: null });
  await setDoc(doc(f, 'logs/LA'), { uid: 'A', pairId: 'P1', minutes: 60, date: '2026-12-20' });
  await setDoc(doc(f, 'logs/LB'), { uid: 'B', pairId: 'P1', minutes: 90, date: '2026-12-20' });
  await setDoc(doc(f, 'exams/EB'), { uid: 'B', pairId: 'P1', type: 'TYT' });
  await setDoc(doc(f, 'pairs/P1/messages/MA'), { uid: 'A', text: 'selam', at: 1 });
  await setDoc(doc(f, 'pairs/P1/messages/MB'), { uid: 'B', text: 'merhaba', at: 2 });
  await setDoc(doc(f, 'pairs/P1/album/AB'), { uid: 'B', thumb: 'data:x', at: 3 });
  await setDoc(doc(f, 'pairs/P1/media/XB_0'), { uid: 'B', data: 'abc', part: 0, parts: 1 });
  await setDoc(doc(f, 'pairs/P2'), { members: ['D'], createdAt: '2026-12-01' });
  await setDoc(doc(f, 'users/D'), { name: 'D', pairId: 'P2' });
  await setDoc(doc(f, 'users/E'), { name: 'E', pairId: null });
});

const A = db('A'), B = db('B'), C = db('C'), D = db('D'), E = db('E'), anon = db(null);

console.log('1) Üyeler her şeyi okur (mevcut veriyle uyum)');
await t('A grubu okur', true, () => getDoc(doc(A, 'pairs/P1')));
await t('A partnerin profilini okur', true, () => getDoc(doc(A, 'users/B')));
await t('A grubun profillerini sorgular', true, () => getDocs(query(collection(A, 'users'), where('pairId', '==', 'P1'))));
await t('A grubun kayıtlarını sorgular', true, () => getDocs(query(collection(A, 'logs'), where('pairId', '==', 'P1'))));
await t('A kendi kayıtlarını sorgular', true, () => getDocs(query(collection(A, 'logs'), where('uid', '==', 'A'))));
await t('A grubun denemelerini sorgular', true, () => getDocs(query(collection(A, 'exams'), where('pairId', '==', 'P1'))));
await t('A mesajları okur', true, () => getDocs(collection(A, 'pairs/P1/messages')));
await t('A albümü okur', true, () => getDocs(collection(A, 'pairs/P1/album')));
await t('A medyayı okur', true, () => getDoc(doc(A, 'pairs/P1/media/XB_0')));
await t('A mesaj yazar', true, () => setDoc(doc(A, 'pairs/P1/messages/M2'), { uid: 'A', text: 'hi', at: 5 }));
await t('A kayıt ekler', true, () => setDoc(doc(A, 'logs/LA2'), { uid: 'A', pairId: 'P1', minutes: 30 }));
await t('A grup adını değiştirir', true, () => updateDoc(doc(A, 'pairs/P1'), { name: 'İkimiz' }));
await t('A okundu bilgisini yazar', true, () => updateDoc(doc(A, 'users/A'), { chatReadAt: 2 }));
await t('A kendi listesini kaydeder', true, () => updateDoc(doc(A, 'users/A'), { myCurriculum: [{ s: 'Fizik', t: ['Enerji'] }], myCurriculumText: '# Fizik\nEnerji' }));

console.log('2) Yabancı hiçbir şeyi okuyamaz');
await t('giriş yapmamış biri grubu okuyamaz', false, () => getDoc(doc(anon, 'pairs/P1')));
await t('C dolu grubu okuyamaz', false, () => getDoc(doc(C, 'pairs/P1')));
await t('C mesajları okuyamaz', false, () => getDocs(collection(C, 'pairs/P1/messages')));
await t('C albümü okuyamaz', false, () => getDocs(collection(C, 'pairs/P1/album')));
await t('C medyayı okuyamaz', false, () => getDoc(doc(C, 'pairs/P1/media/XB_0')));
await t('C profilleri okuyamaz', false, () => getDoc(doc(C, 'users/B')));
await t('C grubun profillerini sorgulayamaz', false, () => getDocs(query(collection(C, 'users'), where('pairId', '==', 'P1'))));
await t('C kayıtları sorgulayamaz', false, () => getDocs(query(collection(C, 'logs'), where('pairId', '==', 'P1'))));
await t('C tek kaydı okuyamaz', false, () => getDoc(doc(C, 'logs/LB')));
await t('C denemeleri okuyamaz', false, () => getDoc(doc(C, 'exams/EB')));
await t('C bütün kayıtları listeleyemez', false, () => getDocs(collection(C, 'logs')));
await t('C dolu gruba katılamaz', false, () => updateDoc(doc(C, 'pairs/P1'), { members: ['A', 'B', 'C'] }));
await t('C pairId\'sini P1 yapamaz', false, () => updateDoc(doc(C, 'users/C'), { pairId: 'P1' }));
await t('C gruba mesaj yazamaz', false, () => setDoc(doc(C, 'pairs/P1/messages/X'), { uid: 'C', text: 'x' }));
await t('C, A adına kayıt ekleyemez', false, () => setDoc(doc(C, 'logs/X'), { uid: 'A', pairId: 'P1', minutes: 10 }));
await t('C, A\'nın profilini silemez', false, () => deleteDoc(doc(C, 'users/A')));

console.log('3) Üyeler bile başkasının şeyini değiştiremez');
await t('A, B\'nin mesajını silemez', false, () => deleteDoc(doc(A, 'pairs/P1/messages/MB')));
await t('A, B\'nin fotoğrafını silemez', false, () => deleteDoc(doc(A, 'pairs/P1/album/AB')));
await t('A, B adına mesaj yazamaz', false, () => setDoc(doc(A, 'pairs/P1/messages/X'), { uid: 'B', text: 'x' }));
await t('A kendi tepkisini bırakır', true, () => updateDoc(doc(A, 'pairs/P1/album/AB'), { 'reactions.A': '🔥' }));
await t('A, B\'nin tepkisini yazamaz', false, () => updateDoc(doc(A, 'pairs/P1/album/AB'), { 'reactions.B': '🔥' }));
await t('A fotoğrafın notunu değiştiremez', false, () => updateDoc(doc(A, 'pairs/P1/album/AB'), { caption: 'x' }));
await t('A, B\'yi gruptan atamaz', false, () => updateDoc(doc(A, 'pairs/P1'), { members: ['A'], closed: true, 'left.B': { name: 'Elif', at: 1 } }));

console.log('4) Gruptan ayrılma');
await t('A gruptan ayrılır (grup kapanır)', true, async () => {
  const b = writeBatch(A);
  b.update(doc(A, 'pairs/P1'), { members: arrayRemove('A'), closed: true, 'left.A': { name: 'Ali', at: 10 } });
  b.update(doc(A, 'users/A'), { pairId: null, presence: null });
  await b.commit();
});
await t('ayrılan A mesajları okuyamaz', false, () => getDocs(collection(A, 'pairs/P1/messages')));
await t('ayrılan A albümü okuyamaz', false, () => getDocs(collection(A, 'pairs/P1/album')));
await t('ayrılan A medyayı okuyamaz', false, () => getDoc(doc(A, 'pairs/P1/media/XB_0')));
await t('ayrılan A, B\'nin kaydını okuyamaz', false, () => getDoc(doc(A, 'logs/LB')));
await t('ayrılan A, B\'nin profilini okuyamaz', false, () => getDoc(doc(A, 'users/B')));
await t('ayrılan A grubu okuyamaz', false, () => getDoc(doc(A, 'pairs/P1')));
await t('ayrılan A kendi kayıtlarını okur', true, () => getDocs(query(collection(A, 'logs'), where('uid', '==', 'A'))));
await t('ayrılan A geri katılamaz', false, () => updateDoc(doc(A, 'pairs/P1'), { members: arrayUnion('A') }));
await t('ayrılan A pairId\'yi geri koyamaz', false, () => updateDoc(doc(A, 'users/A'), { pairId: 'P1' }));
await t('ayrılan A P1\'e kayıt ekleyemez', false, () => setDoc(doc(A, 'logs/LX'), { uid: 'A', pairId: 'P1', minutes: 10 }));
await t('C kapalı gruba katılamaz', false, () => updateDoc(doc(C, 'pairs/P1'), { members: ['B', 'C'] }));
await t('C kapalı grubu okuyamaz', false, () => getDoc(doc(C, 'pairs/P1')));
await t('kalan B mesajları okumaya devam eder', true, () => getDocs(collection(B, 'pairs/P1/messages')));
await t('kalan B, A\'nın eski kaydını görür', true, () => getDocs(query(collection(B, 'logs'), where('pairId', '==', 'P1'))));
await t('kalan B grubu yeniden açamaz', false, () => updateDoc(doc(B, 'pairs/P1'), { closed: false }));
await t('kalan B "ayrıldı" listesini değiştiremez', false, () => updateDoc(doc(B, 'pairs/P1'), { left: {} }));
await t('kalan B grup adını değiştirebilir', true, () => updateDoc(doc(B, 'pairs/P1'), { name: 'Arşiv' }));
await t('kalan B grup profillerini sorgular', true, () => getDocs(query(collection(B, 'users'), where('pairId', '==', 'P1'))));

console.log('5) Normal katılma hâlâ çalışır');
await t('E tek kişilik açık grubu okur', true, () => getDoc(doc(E, 'pairs/P2')));
await t('E olmayan bir kodu sorgular', true, () => getDoc(doc(E, 'pairs/YOKYOK')));
await t('E gruba katılır', true, async () => {
  const b = writeBatch(E);
  b.update(doc(E, 'pairs/P2'), { members: ['D', 'E'] });
  b.update(doc(E, 'users/E'), { pairId: 'P2' });
  await b.commit();
});
await t('C artık dolu P2\'yi okuyamaz', false, () => getDoc(doc(C, 'pairs/P2')));
await t('C yeni grup kurar', true, async () => {
  const b = writeBatch(C);
  b.set(doc(C, 'pairs/P3'), { members: ['C'], createdAt: 'x', weeklyTopic: null, customTopics: [] });
  b.update(doc(C, 'users/C'), { pairId: 'P3' });
  await b.commit();
});
await t('C başkası adına grup kuramaz', false, () => setDoc(doc(C, 'pairs/P4'), { members: ['A'] }));

console.log('6) Hesap silme (B)');
await t('B kendi mesajlarını siler', true, async () => {
  const s = await getDocs(query(collection(B, 'pairs/P1/messages'), where('uid', '==', 'B')));
  const b = writeBatch(B); s.docs.forEach((d) => b.delete(d.ref)); await b.commit();
});
await t('B kendi albümünü siler', true, async () => {
  const s = await getDocs(query(collection(B, 'pairs/P1/album'), where('uid', '==', 'B')));
  const b = writeBatch(B); s.docs.forEach((d) => b.delete(d.ref)); await b.commit();
});
await t('B kendi medyasını siler', true, async () => {
  const s = await getDocs(query(collection(B, 'pairs/P1/media'), where('uid', '==', 'B')));
  const b = writeBatch(B); s.docs.forEach((d) => b.delete(d.ref)); await b.commit();
});
await t('B kendi kayıtlarını siler', true, async () => {
  const s = await getDocs(query(collection(B, 'logs'), where('uid', '==', 'B')));
  const b = writeBatch(B); s.docs.forEach((d) => b.delete(d.ref)); await b.commit();
});
await t('B, A\'nın kaydını silemez', false, () => deleteDoc(doc(B, 'logs/LA')));
await t('B son üye olarak ayrılır', true, async () => {
  const b = writeBatch(B);
  b.update(doc(B, 'pairs/P1'), { members: arrayRemove('B'), closed: true, 'left.B': { name: 'Elif', at: 11 } });
  b.update(doc(B, 'users/B'), { pairId: null, presence: null });
  await b.commit();
});
await t('B kendi profilini siler', true, () => deleteDoc(doc(B, 'users/B')));

await env.cleanup();
console.log(`\n${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
