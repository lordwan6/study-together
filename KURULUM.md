# Ortak Çalışma: Kurulum Rehberi

> **Durum (14 Aralık 2026):** Kurulum tamamlandı. Firebase projesi `ortak-calisma`, uygulama
> https://ortak-calisma.web.app adresinde yayında. Kod değişince yeniden yüklemek için bu klasörde:
> `firebase deploy --only hosting` (kurallar değişirse: `firebase deploy --only firestore:rules`).
> Aşağıdaki adımlar sadece sıfırdan yeni bir proje kurmak gerekirse diye duruyor.

Kurulum bir kez yapılır ve yaklaşık 20 dakika sürer. **Bilgisayar gerekiyor.** Sonrasında her şey telefondan kullanılır.
Her şey ücretsiz. Kredi kartı istenmez.

Kullanılan iki ücretsiz servis var:
- **Firebase (Google):** hesaplar ve veriler burada tutulur.
- **Netlify:** uygulamanın internet adresi buradan yayınlanır.

---

## Adım 1: Firebase projesi oluştur

1. https://console.firebase.google.com adresine git ve Google hesabınla giriş yap.
2. **"Proje oluştur"** (Create a project) seçeneğine tıkla.
3. Proje adı olarak örneğin `ortak-calisma` yaz ve devam et.
4. Google Analytics sorulursa **kapat**, gerek yok. Ardından **Proje oluştur**'a tıkla.

## Adım 2: Giriş sistemini aç

1. Sol menüden **Build → Authentication**'a git ve **Get started**'a tıkla.
2. **Sign-in method** sekmesinde **Email/Password**'ü seç, **Enable** yap ve **Save**'e bas.

## Adım 3: Veritabanını oluştur

1. Sol menüden **Build → Firestore Database**'e git ve **Create database**'e tıkla.
2. Konum olarak **eur3 (Europe)** ya da `europe-west` ile başlayan bir yer seç.
3. **"Start in production mode"** seçeneğini seç ve **Create**'e bas.
4. Üstteki **Rules** sekmesine geç. Oradaki her şeyi sil, bu klasördeki `firestore.rules` dosyasının içeriğini kopyalayıp yapıştır ve **Publish**'e bas.
   > Bu kurallar sayesinde sadece siz ikiniz kendi verinizi görebilirsiniz.

## Adım 4: Uygulama ayarlarını al

1. Sol üstteki ⚙️ simgesinden **Project settings**'e git.
2. Aşağıda **"Your apps"** bölümünde **`</>`** (Web) simgesine tıkla.
3. Takma ad olarak örneğin `web` yaz. **Firebase Hosting'i işaretleme.** Sonra **Register app**'e bas.
4. Ekranda `const firebaseConfig = { apiKey: ..., ... }` diye bir kod çıkacak. **Süslü parantezler `{ ... }` arasındaki kısmı kopyala.**
5. Bu klasördeki `js/config.js` dosyasını aç ve
   ```js
   export const firebaseConfig = null;
   ```
   satırını şöyle değiştir:
   ```js
   export const firebaseConfig = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
   > Bu ayarlar gizli değil, bir sayfada görünmelerinde sakınca yok. Güvenliği Adım 3'teki kurallar sağlıyor.

## Adım 5: Uygulamayı internete koy (Netlify)

1. https://app.netlify.com/drop adresine git.
2. Ücretsiz hesap aç. Google ile giriş yapabilirsin. Hesap açmazsan site 1 saat sonra silinir.
3. **Bu klasörün tamamını** (içinde `index.html` olan klasörü) sayfadaki kutuya sürükle-bırak.
4. Birkaç saniye içinde `https://bir-isim-12345.netlify.app` gibi bir adres verilir.
5. İstersen **Site configuration → Change site name** ile adresi `ortak-calisma-xyz.netlify.app` gibi bir şeyle değiştirebilirsin.

> **Sonradan güncelleme:** Kodda değişiklik olursa Netlify'da sitenin **Deploys** sekmesine gidip klasörü yine sürükle-bırak yapman yeterli. Verilerin Firebase'de olduğu için hiçbir şey silinmez.

## Adım 6: Telefona yükle

**iPhone:**
1. Adresi **Safari**'de aç. Chrome'da olmaz, iPhone'da ana ekrana ekleme Safari'den yapılıyor.
2. Alttaki **Paylaş** düğmesine (kare ve yukarı ok) bas.
3. **"Ana Ekrana Ekle"** seçeneğine bas, sonra **Ekle**'ye bas.
4. Artık ana ekranında 🔥 simgeli bir uygulama var.

**Android:** Adresi Chrome'da aç, **⋮ menüsü → "Ana ekrana ekle"** (ya da "Uygulamayı yükle") seçeneğine bas.

## Adım 7: Hesapları aç ve eşleş

1. İkiniz de uygulamada **Hesap oluştur** ile kendi e-postanız ve şifrenizle kayıt olun.
2. Biriniz **"Grup oluştur"** desin. Ekranda 6 haneli bir kod çıkar.
3. Bu kodu WhatsApp'tan diğerine gönderin. O da **"Kodla katıl"** kısmına yazsın.
4. Bitti. **Ayarlar** sekmesinden ikiniz de şunları girin:
   - hedef bölümünüz,
   - günlük hedefiniz (en az 2 saat; istersen her ay otomatik artsın),
   - hedef netleriniz.

---

## Sık sorulanlar

**Ücretsiz plan yeter mi?**
Fazlasıyla. Firebase'in ücretsiz planı günde 50.000 okuma izni veriyor, siz ikiniz günde birkaç yüz okuma yaparsınız. Netlify'ın ücretsiz planı da bu boyutta bir site için yeterli.

**İnternet yokken çalışır mı?**
Uygulama açılır ve girdiğin kayıtlar telefonda bekler. İnternet gelince kendiliğinden gönderilir.

**Şifremi unuttum.**
Giriş ekranında e-postanı yazıp **"Şifremi unuttum"**'a bas, sıfırlama e-postası gelir.

**Müfredat neye göre?**
Konular Türkiye Yüzyılı Maarif Modeli'ne göre sınıf ve tema bazında hazırlandı. ÖSYM 2028 YKS'nin resmî konu kapsamını henüz açıklamadı. Eksik bir konu görürseniz kayıt ekranında **"+ Yeni konu ekle"** ile ikiniz için de ekleyebilirsiniz.
