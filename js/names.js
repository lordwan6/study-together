// Varsayılan isimler: hesap açarken ad kutusu dile göre rastgele bir isimle dolu gelir, kişi istediği gibi değiştirir.
// Demo verisi de bu isimleri kullanır. Kodda gerçek bir kişinin adı geçmez.
import { getLang } from './i18n.js';

const NAMES = {
  tr: ['Deniz', 'Ece', 'Mert', 'Zeynep', 'Can', 'Elif', 'Ali', 'Defne', 'Emir', 'Ada', 'Arda', 'Selin', 'Kerem', 'Ela', 'Yusuf', 'Duru'],
  en: ['Alex', 'Sam', 'Jamie', 'Taylor', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Charlie', 'Robin', 'Avery', 'Quinn', 'Rowan', 'Skyler', 'Emery', 'Parker'],
};
export function randomName(except = '') {
  const list = NAMES[getLang()] || NAMES.tr;
  const pool = list.filter((n) => n !== except);
  return pool[Math.floor(Math.random() * pool.length)];
}
export function randomPair() {
  const a = randomName();
  return [a, randomName(a)];
}
