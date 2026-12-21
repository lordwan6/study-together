// Çalışma kaynağı seçenekleri.
// Yayınlar: lise ve YKS hazırlığında (Maarif modeli dahil) en çok kullanılan 30 yayınevi, alfabetik.

export const VIDEO = ['YouTube'];

export const PUBLISHERS = [
  '345 Yayınları', '3D Yayınları', 'Acil Yayınları', 'Ankara Yayıncılık', 'Apotemi',
  'Aydın Yayınları', 'Benim Hocam', 'Bilgi Sarmal', 'Biyotik', 'Çap Yayınları',
  'Endemik', 'Esen Yayınları', 'FDD Yayınları', 'Full Matematik', 'Hız ve Renk',
  'Kafa Dengi', 'Karekök', 'Limit Yayınları', 'Miray Yayınları', 'Nihat Bilgin',
  'Okyanus Yayınları', 'Orbital', 'Orijinal Yayınları', 'Palme', 'Paraf',
  'Sınav Yayınları', 'Sonuç Yayınları', 'Tonguç Akademi', 'Toprak Yayınları', 'Yayın Denizi',
];

export const OTHER_SOURCES = ['MEB ders kitabı', 'Okul / öğretmen notu', 'Ders notlarım', 'Diğer'];

// Seçilince altında "kanal ya da kitap adı" kutusu açılanlar
export const NEEDS_DETAIL = new Set(['YouTube', 'Diğer']);
