// Ana menüdeki sözler. "biz" olanlar ikiniz için yazıldı, diğerleri tanınmış kişilere ait.

export const COUPLE = [
  'Hayallerimiz için birlikte, pes etmeden devam.',
  'Mesafe uzak ama hedefimiz ortak.',
  'Sen çalışırken ben de çalışıyorum. Yalnız değilsin.',
  'Bir gün bu geceleri gülerek anlatacağız.',
  'Aynı kampüste buluşmaya her gün biraz daha yakınız.',
  'Seri bizim. Bugün de bozmayalım.',
  'Zor günlerde birbirimizin sebebiyiz.',
  'İki kişi aynı hedefe bakınca yol kısalır.',
  'Yorulduğunda ikimizi düşün ve bir soru daha çöz.',
  'Bugün çözdüğümüz her soru, yarın birlikte geçireceğimiz bir gün.',
  'Hayalimiz büyük, adımlarımız her gün.',
  'Bugün yorulursak, sınavdan sonra birlikte dinleniriz.',
  'Senin bir saatin benim de motivasyonum.',
  'Hedef aynı şehir, aynı kampüs, aynı gelecek.',
];

export const FAMOUS = [
  ['Hayatta en hakiki mürşit ilimdir.', 'Mustafa Kemal Atatürk'],
  ['Benim manevi mirasım ilim ve akıldır.', 'Mustafa Kemal Atatürk'],
  ['İlim ilim bilmektir, ilim kendin bilmektir.', 'Yunus Emre'],
  ['Hayat kısa, sanat uzun.', 'Hipokrat'],
  ['Başarımı şuna borçluyum: Asla bahane sunmadım, asla bahane kabul etmedim.', 'Florence Nightingale'],
  ['Hayatta hiçbir şeyden korkulmamalı, sadece anlaşılmalı.', 'Marie Curie'],
  ['Eğitim, dünyayı değiştirmek için kullanabileceğin en güçlü silahtır.', 'Nelson Mandela'],
  ['Başarılana kadar her şey imkânsız görünür.', 'Nelson Mandela'],
  ['Durmadığın sürece ne kadar yavaş gittiğinin önemi yok.', 'Konfüçyüs'],
  ['Bin millik yolculuk tek bir adımla başlar.', 'Lao Tzu'],
  ['Dahilik yüzde bir ilham, yüzde doksan dokuz terdir.', 'Thomas Edison'],
  ['Eğitimin kökleri acıdır ama meyvesi tatlıdır.', 'Aristoteles'],
  ['Gelecek, ona bugünden hazırlananlarındır.', 'Malcolm X'],
  ['Şans, hazırlığın fırsatla buluştuğu yerdir.', 'Seneca'],
  ['Bırakma. Şimdi acı çek, hayatının geri kalanını şampiyon olarak yaşa.', 'Muhammad Ali'],
  ['Başlamak için harika olmak zorunda değilsin ama harika olmak için başlamak zorundasın.', 'Zig Ziglar'],
  ['Başarı, her gün tekrarlanan küçük çabaların toplamıdır.', 'Robert Collier'],
  ['Öğrenmek zihni asla yormaz.', 'Leonardo da Vinci'],
  ['Ya bir yol bulacağız ya da bir yol açacağız.', 'Hannibal'],
  ['Hayat bisiklete binmek gibidir. Dengede kalmak için hareket etmeye devam etmelisin.', 'Albert Einstein'],
  ['Harika işler çıkarmanın tek yolu, yaptığın işi sevmektir.', 'Steve Jobs'],
  ['Damlaya damlaya göl olur.', 'Atasözü'],
  ['Sabreden derviş muradına ermiş.', 'Atasözü'],
];

// Sırayla karışık: bir "biz" sözü, bir ünlü söz
const POOL = [];
for (let i = 0; i < Math.max(COUPLE.length, FAMOUS.length); i++) {
  if (COUPLE[i]) POOL.push({ text: COUPLE[i], by: null });
  if (FAMOUS[i]) POOL.push({ text: FAMOUS[i][0], by: FAMOUS[i][1] });
}

export function randomQuote(not, onlyCouple = false) {
  const list = onlyCouple ? POOL.filter((q) => !q.by) : POOL;
  let q;
  do q = list[Math.floor(Math.random() * list.length)];
  while (list.length > 1 && q.text === not);
  return q;
}

export function randomFamous(not) {
  const list = POOL.filter((q) => q.by);
  let q;
  do q = list[Math.floor(Math.random() * list.length)];
  while (list.length > 1 && q.text === not);
  return q;
}

// Sayaç çalışırken dönen kısa notlar
export const TIMER_LINES = [
  'odaklan, buradayım',
  'telefonu bırak, kalemi al',
  'her dakika sayılıyor',
  'bir soru daha',
  'nefes al, devam',
  'yavaş ama durmadan',
  'şu an tam yerindesin',
  'zor soru, güçlü beyin',
];

// Partnere gönderilecek hazır güç notları
export const CHEERS = [
  'Hadi, sen yaparsın!',
  'Seninle gurur duyuyorum.',
  'Bir soru daha, sonra mola.',
  'Seriyi bozmayalım!',
  'Hedefte görüşürüz.',
  'Bugün de birlikteyiz.',
];
