# 🔑 Stripe API Key Alma Rehberi

## 🎯 Adım 1: Stripe Hesabı Oluştur

1. **https://stripe.com** adresine gidin
2. Sağ üstte **"Sign up"** butonuna tıklayın
3. Email ve şifre ile hesap oluşturun
4. Email'inizi doğrulayın (gelen maile bakın)

---

## 🔑 Adım 2: Test API Keys Al

### Dashboard'a Giriş:

1. **https://dashboard.stripe.com** adresine gidin
2. Login olun

### API Keys Sayfasına Giriş:

1. Sol menüden **"Developers"** bölümüne tıklayın
2. **"API keys"** sekmesine tıklayın

### Test Keys Görüntüleme:

1. Sayfada **2 tür** key göreceksiniz:
   - 🔓 **Publishable key** (pk*test* ile başlar) - Güvenli, herkes görebilir
   - 🔒 **Secret key** (sk*test* ile başlar) - GİZLİ! Sadece backend'de

### Secret Key'i Kopyalama:

1. **Secret key** yanındaki **"Reveal test key token"** linkine tıklayın
2. Key görünecek: `sk_test_51AbC123...`
3. **Kopyalayın** (Ctrl+C)
4. ⚠️ **DİKKAT:** Bu key'i kimseyle paylaşmayın!

---

## 📝 Adım 3: Server.js'e Ekle

### Server.js Dosyasını Açın:

1. VS Code veya herhangi bir text editörü açın
2. Projenizdeki `server.js` dosyasını açın
3. İlk satırları bulun (satır 8-11)

### Eski Kod:

```javascript
// Stripe is optional - only needed for real payments
let stripe = null;
if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== "sk_test_YOUR_KEY_HERE") {
  try {
    stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
```

### Değişiklik:

Şu satırı bulun ve değiştirin:

```javascript
const stripe = require("stripe")(
  process.env.STRIPE_SECRET_KEY || "sk_test_YOUR_KEY_HERE"
);
```

Yeni key'inizi buraya yapıştırın:

```javascript
const stripe = require("stripe")(
  "sk_test_5123456789abcdefghijklmnopqrstuvwxyz123456789"
);
```

**Örnek** - Kendi key'inizle değiştirin:

```javascript
// Replace with your actual Stripe test secret key
const stripe = require("stripe")("sk_test_512345..."); // Buraya gerçek key'inizi yazın!
```

---

## 🚀 Adım 4: Server'ı Yeniden Başlat

### Terminal'de:

```bash
# Önce durdurma (Ctrl+C)
# Sonra başlatma
npm start
```

### Başarılı Mesaj:

```
✅ Stripe initialized with real API key
Quiz app running on http://localhost:3000
```

### Hata Mesajı (Normal):

```
⚠️ Stripe not configured - using payment simulation mode
```

> Bu mesaj Stripe olmadan çalıştığını gösterir, yine de simüle ödeme yapabilirsiniz.

---

## 🧪 Test Kartları (Test Modu)

Stripe test modunda gerçek kart bilgileri **GEREKMEZ**. Test kartları kullanabilirsiniz:

### Başarılı Ödeme İçin:

- **Kart No:** `4242 4242 4242 4242`
- **Son Kullanma:** `12/34` (gelecek bir tarih)
- **CVC:** `123` (herhangi 3 haneli)
- **ZIP:** `12345` (herhangi 5 haneli)

### 3D Secure (3DS) İçin:

- **Kart No:** `4000 0027 6000 3184`
- Kullanıcı onaylarsa başarılı, reddederse başarısız olur.

### Declined Card (Reddedilen Kart):

- **Kart No:** `4000 0000 0000 0002`

### Daha Fazla Test Kartı:

🔗 https://stripe.com/docs/testing

---

## 🔍 Hata Kontrolü

### Hata 1: "Invalid API Key"

```
StripeAuthenticationError: Invalid API Key provided
```

**Çözüm:**

1. Stripe Dashboard'da key'i tekrar kopyalayın
2. Key'in tamamını kopyaladığınızdan emin olun
3. Server.js'de boşluk olmadığından emin olun

### Hata 2: "Test mode" Beklenirken "Live key"

```
Only test keys are supported in test mode
```

**Çözüm:**

- `sk_test_` ile başlayan key kullanın (sk*live* değil!)

### Hata 3: Server Çalışmıyor

```
Error: listen EADDRINUSE: address already in use
```

**Çözüm:**

```bash
# Port 3000'de çalışan process'i bul ve durdur
netstat -ano | findstr :3000
taskkill /PID [PID_NUMBER] /F
```

---

## 📸 Görsel Rehber

### Dashboard Görünümü:

```
┌─────────────────────────────────────┐
│ Stripe Dashboard                    │
├─────────────────────────────────────┤
│ Developers → API keys               │
│                                     │
│ 🔓 Publishable key:                 │
│    pk_test_5123456...               │
│                                     │
│ 🔒 Secret key:                      │
│    [Reveal test key token] ← Tıkla   │
│    sk_test_5123456...               │
│                                     │
│ Copy ↓                              │
└─────────────────────────────────────┘
```

---

## ✅ Kontrol Listesi

- [ ] Stripe hesabı oluşturuldu
- [ ] Login olundu (https://dashboard.stripe.com)
- [ ] Developers → API keys sayfasına gidildi
- [ ] Secret key kopyalandı (sk*test* ile başlayan)
- [ ] server.js dosyası açıldı
- [ ] Key yapıştırıldı (tedbirli olun!)
- [ ] Server yeniden başlatıldı (npm start)
- [ ] "✅ Stripe initialized" mesajı göründü

---

## 🎓 Production (Canlı) Keys

Production'da gerçek ödeme almak için:

1. Stripe Dashboard'da **"Test mode"** switch'ini kapat
2. **"Live mode"**'a geç
3. Yeni **Live API keys** oluşturulsun
4. Bu key'leri kullan (sk*live*... ile başlayan)
5. ⚠️ **DİKKAT:** Canlı modda GERÇEK para işlemleri olur!

---

## 🆘 Yardım

### Stripe Dokümantasyon:

- 🔗 https://stripe.com/docs
- 🔗 https://stripe.com/docs/testing
- 🔗 https://dashboard.stripe.com/settings/apikeys

### Sorun Yaşıyorsanız:

1. Console'u açın (F12)
2. Network sekmesine bakın
3. Server loglarını kontrol edin
4. Stripe Dashboard'da **Logs** bölümüne bakın

---

## 🎉 Başarı!

Artık gerçek Stripe ödemeleri yapabilirsiniz!

Test modunda hiçbir gerçek ödeme yapılmaz, sadece test kartları kullanılır.



