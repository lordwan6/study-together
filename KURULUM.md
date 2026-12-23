# Ortak Çalışma: Kurulum Rehberi

Bu rehber, uygulamanın sana ait bir kopyasını sıfırdan kurmak içindir.

Kurulum bir kez yapılır ve yaklaşık 20 dakika sürer. **Bilgisayar gerekiyor.** Sonrasında her şey telefondan kullanılır.
Her şey ücretsiz. Kredi kartı istenmez.

Hesaplar, veriler ve uygulamanın internet adresi Firebase'de (Google) durur.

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

## Adım 5: Uygulamayı internete koy

1. Bilgisayarda [Node.js](https://nodejs.org) kurulu olsun. Sonra Firebase aracını kur ve giriş yap:
   ```
   npm install -g firebase-tools
   firebase login
   ```
2. Bu klasörde şu komutu çalıştır. `<proje-kimliği>` yerine Adım 1'de açtığın projenin kimliğini yaz:
   ```
   firebase deploy --only hosting --project <proje-kimliği>
   ```
3. Komut bitince adres ekrana yazılır: `https://<proje-kimliği>.web.app`

Kodda değişiklik yaparsan `sw.js` içindeki `CACHE` sürümünü artırıp aynı komutu yeniden çalıştır. Veriler etkilenmez.

## Adım 6: Telefona yükle

**iPhone:**
1. Adresi **Safari**'de aç. Chrome'da olmaz, iPhone'da ana ekrana ekleme Safari'den yapılıyor.
2. Alttaki **Paylaş** düğmesine (kare ve yukarı ok) bas.
3. **"Ana Ekrana Ekle"** seçeneğine bas, sonra **Ekle**'ye bas.
4. Uygulamanın simgesi ana ekrana gelir.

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
Fazlasıyla. Firebase'in ücretsiz planı günde 50.000 okuma izni veriyor, siz ikiniz günde birkaç yüz okuma yaparsınız. Hosting için de ücretsiz plan yeterli.

**İnternet yokken çalışır mı?**
Uygulama açılır ve girdiğin kayıtlar telefonda bekler. İnternet gelince kendiliğinden gönderilir.

**Şifremi unuttum.**
Giriş ekranında e-postanı yazıp **"Şifremi unuttum"**'a bas, sıfırlama e-postası gelir.

**Müfredat neye göre?**
Konular Türkiye Yüzyılı Maarif Modeli'ne göre sınıf ve tema bazında hazırlandı. ÖSYM 2028 YKS'nin resmî konu kapsamını henüz açıklamadı. Eksik bir konu görürseniz kayıt ekranında **"+ Yeni konu ekle"** ile ikiniz için de ekleyebilirsiniz.
