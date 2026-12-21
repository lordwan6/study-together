// Türkiye Yüzyılı Maarif Modeli'ne göre SAY müfredatı (2028 YKS'nin ilk Maarif kuşağı).
// Gruplar: "<sınıf> · <tema>". TYT ≈ 9-10. sınıf, AYT ≈ 11-12. sınıf.
//
// ÖNEMLİ: ÖSYM 2028 YKS'nin resmî konu kapsamını henüz açıklamadı (Aralık 2026).
// Bu liste MEB programı ve yayınevi/koçluk kaynaklarından derlendi; 11. sınıf biyoloji
// MEB'in kendi sayfasından doğrulandı. "(kesinleşmedi)" yazan gruplar en belirsiz kısımlar.
// Eksik konu olursa uygulamada "+ Yeni konu ekle" ile ikiniz için de eklenebilir.

const g = (group, topics) => ({ group, topics });

export const SUBJECTS = {
  'Matematik': [
    g('TYT Problemleri', ['Sayı Problemleri', 'Kesir Problemleri', 'Yaş Problemleri', 'Yüzde-Kâr-Zarar',
      'Karışım Problemleri', 'Hareket Problemleri', 'İşçi-Havuz Problemleri', 'Grafik ve Tablo Problemleri',
      'Oran-Orantı Problemleri']),
    g('9 · Sayılar', ['Sayı Kümeleri ve Aralıklar', 'Üslü İfadeler', 'Köklü İfadeler', 'Sayı Basamakları']),
    g('9 · Nicelikler ve Değişimler', ['Doğrusal Fonksiyonlar', 'Mutlak Değer', 'Birinci Dereceden Denklem ve Eşitsizlikler']),
    g('9 · Algoritma ve Bilişim', ['Algoritmalar', 'Mantık Bağlaçları ve Niceleyiciler', 'Kümeler']),
    g('9 · Geometrik Şekiller', ['Üçgende Açılar', 'Üçgende Kenar-Açı İlişkileri']),
    g('9 · Eşlik ve Benzerlik', ['Üçgenlerde Eşlik', 'Üçgenlerde Benzerlik']),
    g('9 · İstatistik ve Olasılık', ['Veri Analizi ve Grafikler', 'Olasılık']),
    g('10 · Sayılar', ['Bölünebilme', 'EBOB-EKOK', 'Karmaşık Sayılar (genel)']),
    g('10 · Nicelikler ve Değişimler', ['Fonksiyonlar', 'Ters Fonksiyon', 'İkinci Dereceden Fonksiyonlar (Parabol)',
      'İkinci Dereceden Denklemler']),
    g('10 · Sayma, Algoritma ve Bilişim', ['Sayma Stratejileri (Permütasyon-Kombinasyon)']),
    g('10 · Geometrik Şekiller', ['Dik Üçgende Trigonometri', 'Üçgenin Yardımcı Elemanları', 'Üçgende Alan']),
    g('10 · Analitik İnceleme', ['Doğrunun Analitik İncelenmesi']),
    g('10 · Veriden Olasılığa', ['Koşullu Olasılık ve Bayes']),
    g('11 · Nicelikler ve Değişimler', ['Birim Çember ve Radyan', 'Trigonometrik Fonksiyonlar', 'Trigonometrik Denklemler',
      'Üstel Fonksiyonlar', 'Logaritmik Fonksiyonlar', 'Üstel-Logaritmik Denklem ve Eşitsizlikler',
      'Fonksiyonlarla İşlemler ve Bileşke']),
    g('11 · Geometrik Şekiller', ['Çokgenler', 'Dörtgenler', 'Özel Dörtgenler']),
    g('11 · İstatistik', ['Serpme Diyagramı ve Korelasyon']),
    g('12 · Nicelikler ve Değişimler', ['Aritmetik Diziler', 'Geometrik Diziler', 'Polinomlar', 'Rasyonel Fonksiyonlar']),
    g('12 · Geometrik Şekiller', ['Çemberde Açı, Kiriş ve Teğet', 'Daire ve Daire Dilimi']),
    g('12 · Geometrik Cisimler', ['Prizma ve Silindir', 'Piramit ve Koni', 'Küre']),
    g('12 · Değişimin Matematiği', ['Limit ve Süreklilik', 'Türev', 'Türevin Uygulamaları']),
  ],
  'Fizik': [
    g('9 · Fizik Bilimi', ['Fizik Bilimi ve Alt Dalları', 'Büyüklükler ve Birimler']),
    g('9 · Kuvvet ve Hareket', ['Vektörler', 'Hareket (Konum, Hız, İvme)', 'Kuvvet']),
    g('9 · Akışkanlar', ['Basınç', 'Kaldırma Kuvveti', 'Bernoulli İlkesi']),
    g('9 · Enerji', ['Isı ve Sıcaklık', 'Hal Değişimi ve Isı Aktarımı']),
    g('10 · Kuvvet ve Hareket', ['Bir Boyutta Hareket ve Grafikler', 'Sabit İvmeli Hareket']),
    g('10 · Enerji', ['İş, Güç ve Enerji', 'Enerjinin Korunumu', 'Yaylar ve Basit Sarkaç']),
    g('10 · Elektrik ve Dalgalar', ['Elektrik Akımı ve Direnç', 'Elektrik Devreleri', 'Dalgalar (Yay, Su, Ses)']),
    g('11 · Kuvvet ve Hareket', ["Newton'un Hareket Yasaları", 'Sürtünme Kuvveti', 'Limit Hız', 'Çembersel Hareket']),
    g('11 · Elektrik ve Manyetizma', ['Elektriksel Kuvvet ve Elektrik Alan', 'Manyetik Alan ve Manyetik Kuvvet',
      'İndüksiyon Akımı', 'Transformatörler']),
    g('11 · Madde ve Doğası', ['Yarı İletkenler', 'Süper İletkenler']),
    g('11 · Optik', ['Işık Şiddeti ve Aydınlanma', 'Düzlem Aynalar', 'Küresel Aynalar', 'Kırılma ve Görünür Derinlik',
      'Prizmalar ve Fiber Optik']),
    g('12 (kesinleşmedi)', ['Tork ve Denge', 'İtme ve Momentum', 'Atom Fiziği', 'Modern Fizik']),
  ],
  'Kimya': [
    g('9 · Etkileşim / Çeşitlilik', ['Kimya Bilimi ve Laboratuvar Güvenliği', 'Modern Atom Teorisi ve Orbitaller',
      'Elektron Dizilimi ve Periyodik Sistem', 'Kimyasal Türler Arası Etkileşimler']),
    g('9 · Sürdürülebilirlik', ['Kimya ve Sürdürülebilirlik']),
    g('10 · Etkileşim / Çeşitlilik', ['Mol Kavramı ve Kimyasal Hesaplamalar', 'Kimyasal Tepkimeler', 'Gazlar',
      'Çözeltiler ve Derişim', 'Koligatif Özellikler']),
    g('10 · Sürdürülebilirlik', ['Kimya, Çevre ve Sürdürülebilirlik']),
    g('11 · Etkileşim', ['Tepkimelerde Enerji (Entalpi, Bağ Enerjisi)', 'Tepkime Hızı']),
    g('11 · Çeşitlilik', ['Kimyasal Denge', 'Asit-Baz Dengesi (pH, Titrasyon)', 'Çözünürlük Dengesi']),
    g('11 · Sürdürülebilirlik', ['Nanoteknoloji, Yeşil Hidrojen ve Sürdürülebilirlik']),
    g('12 (kesinleşmedi)', ['Elektrokimya', 'Organik Kimya']),
  ],
  'Biyoloji': [
    g('9 · Yaşam ve Organizasyon', ['Canlıların Ortak Özellikleri', 'Canlıların Temel Bileşenleri', 'Hücre ve Organeller',
      'Hücre Zarından Madde Geçişi', 'Canlıların Sınıflandırılması', 'Biyolojik Çeşitlilik']),
    g('10 · Enerji', ['Fotosentez', 'Kemosentez', 'Hücresel Solunum', 'Sindirim Sistemi']),
    g('10 · Ekoloji', ['Ekosistem ve Madde Döngüleri', 'Komünite ve Popülasyon Ekolojisi']),
    g('11 · Tepki', ['Bitkilerde Tepki (Hormonlar, Tropizma, Nasti)', 'Nöron ve Sinaps', 'Sinir Sistemi ve Refleksler',
      'Duyu Organları', 'Destek ve Hareket Sistemi', 'Bağışıklık']),
    g('11 · Homeostazi', ['Geri Bildirim Mekanizmaları', 'Sistemlerin Homeostazideki Rolü', 'Homeostazi Bozuklukları']),
    g('12 · Üreme ve Gen (kesinleşmedi)', ['Mitoz ve Mayoz', 'Eşeyli ve Eşeysiz Üreme', 'İnsanda Üreme ve Gelişim',
      'Kalıtım', 'Genetik Şifre ve Protein Sentezi', 'Biyoteknoloji']),
  ],
  'Türkçe': [
    g('TYT Türkçe', ['Sözcükte Anlam', 'Cümlede Anlam', 'Paragraf', 'Anlatım Biçimleri ve Düşünceyi Geliştirme',
      'Metin Türleri', 'Yazım Kuralları', 'Noktalama İşaretleri', 'Anlatım Bozuklukları']),
    g('Dil Bilgisi (ortaokul bilgisi sayılıyor)', ['Ses Bilgisi', 'Sözcük Türleri', 'Fiiller ve Fiilimsiler',
      'Cümlenin Ögeleri', 'Cümle Türleri']),
  ],
  'Tarih': [
    g('9', ['Tarih Bilimi', 'Eski Çağ Medeniyetleri', 'Orta Çağ Medeniyetleri']),
    g('10', ["Türkistan'dan Türkiye'ye", 'Beylikten Devlete Osmanlı', 'Cihan Devleti Osmanlı']),
    g('Diğer', ['Millî Mücadele', 'Atatürk İlke ve İnkılapları']),
  ],
  'Coğrafya': [
    g('9-10', ['Coğrafyanın Doğası', 'Mekânsal Bilgi Teknolojileri (Harita)', 'Doğal Sistemler ve Süreçler (İklim, Yer Şekilleri)',
      'Beşerî Sistemler ve Süreçler (Nüfus, Yerleşme)', 'Ekonomik Faaliyetler', 'Afetler ve Sürdürülebilir Çevre',
      'Bölgeler, Ülkeler ve Küresel Bağlantılar']),
  ],
  'Felsefe': [
    g('10', ['Felsefenin Doğası', 'Mantık ve Argümantasyon', 'Varlık Felsefesi', 'Bilgi Felsefesi', 'Ahlak Felsefesi',
      'Estetik ve Sanat Felsefesi', 'Siyaset Felsefesi', 'Din ve Bilim Felsefesi']),
  ],
  'Din Kültürü': [
    g('9-10', ['İnanç Esasları', 'İbadetler', 'Ahlak İlkeleri', "Kur'an'a Göre Hz. Muhammed", 'İslam Düşüncesinde Yorumlar',
      'Din, Çevre ve Teknoloji']),
  ],
  'Genel': [
    g('Genel', ['Deneme Çözümü', 'Deneme Analizi', 'Genel Tekrar', 'Hata Tekrarı']),
  ],
};

export const SUBJECT_NAMES = Object.keys(SUBJECTS);

// Konunun ait olduğu grup (ör. "11 · Tepki"); özel konular için null
export function groupOf(subject, topic) {
  for (const gr of SUBJECTS[subject] || []) if (gr.topics.includes(topic)) return gr.group;
  return null;
}

// Deneme bölümleri: mevcut ÖSYM formatı. ÖSYM 2028 dağılımını açıklayınca güncellenecek.
export const EXAM_SECTIONS = {
  TYT: [
    { key: 'turkce', label: 'Türkçe', count: 40 },
    { key: 'sosyal', label: 'Sosyal', count: 20 },
    { key: 'mat', label: 'Matematik', count: 40 },
    { key: 'fen', label: 'Fen', count: 20 },
  ],
  AYT: [
    { key: 'mat', label: 'Matematik', count: 40 },
    { key: 'fizik', label: 'Fizik', count: 14 },
    { key: 'kimya', label: 'Kimya', count: 13 },
    { key: 'biyoloji', label: 'Biyoloji', count: 13 },
  ],
};

export const EXAM_MAX = { TYT: 120, AYT: 80 };

// Ders ikonları (js/icons.js) ve renkleri
export const SUBJECT_META = {
  'Matematik': { icon: 'ruler', color: '#3B6EF5', tint: '#DFE8FF' },
  'Fizik': { icon: 'atom', color: '#7A5CFF', tint: '#EAE3FF' },
  'Kimya': { icon: 'flask', color: '#0FA88E', tint: '#D4F5EE' },
  'Biyoloji': { icon: 'dna', color: '#1E9E5A', tint: '#DBF5E5' },
  'Türkçe': { icon: 'book', color: '#E8466F', tint: '#FFE2EA' },
  'Tarih': { icon: 'temple', color: '#C98A12', tint: '#FFF0CC' },
  'Coğrafya': { icon: 'globe', color: '#1C8FD6', tint: '#DCF0FF' },
  'Felsefe': { icon: 'bulb', color: '#E07B12', tint: '#FFE9D2' },
  'Din Kültürü': { icon: 'moon', color: '#5566D6', tint: '#E4E7FF' },
  'Genel': { icon: 'books', color: '#6B7491', tint: '#ECEFF5' },
};
