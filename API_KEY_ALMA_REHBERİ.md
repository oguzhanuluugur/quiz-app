# 🔑 API Keys Nasıl Alınır?

## 🅰️ Stripe API Keys

### Adım 1: Stripe Hesabı Oluştur

1. https://stripe.com adresine gidin
2. "Sign up" ile hesap oluşturun
3. Email doğrulaması yapın

### Adım 2: Stripe Dashboard

1. Giriş yapın
2. Sağ üstte **test mode** aktif olduğundan emin olun (Development için)
3. Sol menüden **"Developers"** → **"API keys"** tıklayın

### Adım 3: API Keys'i Görüntüle/Kopyala

```
📋 Publishable key (Frontend için):
pk_test_51ABC...xyz

📋 Secret key (Backend için):
sk_test_51ABC...xyz
```

**⚠️ ÖNEMLİ:**

- `pk_test_` ile başlayan → Frontend'de kullanılır (güvenli)
- `sk_test_` ile başlayan → Backend'de kullanılır (GİZLİ!)
- Secret key'i **ASLA** frontend'de kullanmayın!

### Adım 4: Webhook Endpoint Oluştur

1. Stripe Dashboard → **"Developers"** → **"Webhooks"**
2. **"Add endpoint"** tıklayın
3. URL: `http://localhost:3000/api/payment/webhook` (development için)
4. Event seçin: `payment_intent.succeeded`
5. Webhook signing secret'i kopyalayın

### Adım 5: .env Dosyası Oluştur

Proje klasörünüzde `.env` dosyası oluşturun:

```env
STRIPE_SECRET_KEY=sk_test_51ABC...xyz
STRIPE_PUBLISHABLE_KEY=pk_test_51ABC...xyz
STRIPE_WEBHOOK_SECRET=whsec_ABC...xyz
```

### Production Keys (Canlı Ortam)

- Test modundan **Live mode**'a geçin
- `pk_live_...` ve `sk_live_...` key'leri oluşturun
- **Production webhook URL**: `https://yourdomain.com/api/payment/webhook`

---

## 🅱️ Payoneer API Keys

### Adım 1: Payoneer Developer Hesabı

1. https://developer.payoneer.com adresine gidin
2. "Sign Up" ile hesap oluşturun
3. Business bilgilerinizi girin

### Adım 2: API Application Oluştur

1. Dashboard → **"My Apps"** → **"Create New App"**
2. App detaylarını girin:
   - App Name: "Quiz App Payment"
   - Redirect URI: `http://localhost:3000/payment-success`
3. **"Create App"** tıklayın

### Adım 3: API Credentials Al

1. App'in detay sayfasında:
   - **Client ID** (Public key)
   - **Client Secret** (Private key - GİZLİ!)
2. Bunları kopyalayın

### Adım 4: .env Dosyasına Ekle

```env
PAYONEER_CLIENT_ID=your_client_id_here
PAYONEER_CLIENT_SECRET=your_client_secret_here
```

### Production için:

- Payoneer'da **sandbox** ve **production** modları var
- Development'ta sandbox kullanın
- Production'da canlı credentials kullanın

---

## 📝 Projeye Entegrasyon

### 1. .env Dosyası Oluştur

Proje root klasöründe `.env` dosyası oluşturun:

```env
# Stripe Keys
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Payoneer Keys
PAYONEER_CLIENT_ID=...
PAYONEER_CLIENT_SECRET=...

# JWT Secret
JWT_SECRET=your-super-secret-key-change-this

# Server Port
PORT=3000
```

### 2. Server.js'i Güncelle

`server.js` dosyasının başına ekleyin:

```javascript
require("dotenv").config();

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const PAYONEER_CLIENT_ID = process.env.PAYONEER_CLIENT_ID;
const PAYONEER_CLIENT_SECRET = process.env.PAYONEER_CLIENT_SECRET;
```

### 3. .gitignore Ekleyin

`.gitignore` dosyasına zaten ekli ama kontrol edin:

```
.env
.env.local
*.log
node_modules/
```

### 4. Package Install (Stripe için)

```bash
npm install stripe
npm install dotenv
```

### 5. Test Et

```bash
npm start
```

---

## 🔐 Güvenlik İpuçları

### ✅ Yapın:

- `.env` dosyasını `.gitignore`'a ekleyin
- Her environment için farklı key'ler kullanın (test/production)
- Secret key'leri **ASLA** frontend'de kullanmayın
- API key'leri düzenli olarak rotate edin
- Production key'lerini sadece production'da kullanın

### ❌ Yapmayın:

- Secret key'leri GitHub'a commit etmeyin
- Secret key'leri frontend kodunda kullanmayın
- Production key'lerini development'ta test etmeyin
- API key'lerini herkesle paylaşmayın

---

## 🚀 Hızlı Başlangıç (Stripe)

### 1. Stripe Package Kur

```bash
npm install stripe dotenv
```

### 2. server.js'e Ekle

```javascript
require("dotenv").config();
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
```

### 3. .env Dosyası

```env
STRIPE_SECRET_KEY=sk_test_...
```

### 4. Test Payment

```javascript
// Test endpoint (server.js'e ekleyin)
app.post("/api/test-payment", async (req, res) => {
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: 2000, // $20.00 (cents)
      currency: "usd",
    });
    res.json({ client_secret: paymentIntent.client_secret });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

---

## 📞 Destek

### Stripe

- Dokümantasyon: https://stripe.com/docs
- Support: https://support.stripe.com
- Test Kartlar: https://stripe.com/docs/testing

### Payoneer

- Dokümantasyon: https://developer.payoneer.com/docs
- Support: https://community.payoneer.com
- Test Environment: Sandbox mode

---

## 💡 Önemli Notlar

1. **Test Mode**: Development'ta test key'leri kullanın (`test_` prefix)
2. **Webhook**: Lokal geliştirme için ngrok kullanın: `ngrok http 3000`
3. **SSL**: Production'da HTTPS gereklidir
4. **PCI Compliance**: Kendiniz kart bilgisi saklamayın, Stripe/Payoneer'e bırakın




