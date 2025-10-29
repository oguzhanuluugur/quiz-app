# Stripe API Keys Nasıl Alınır

## Adım 1: Stripe Hesabı

1. https://stripe.com → Sign up
2. Email doğrulaması yapın

## Adım 2: Test API Keys Al

1. https://dashboard.stripe.com/test/apikeys
2. **Reveal test key token** tıklayın
3. **Secret key** kopyalayın (sk*test*... ile başlar)

## Adım 3: Server.js'de Güncelle

`server.js` dosyasında 8. satırı bulun:

```javascript
const stripe = require("stripe")(
  process.env.STRIPE_SECRET_KEY || "sk_test_YOUR_KEY_HERE"
);
```

`sk_test_YOUR_KEY_HERE` kısmını gerçek Stripe test key'inizle değiştirin:

```javascript
const stripe = require("stripe")(
  process.env.STRIPE_SECRET_KEY || "sk_test_51ABC123..."
);
```

## Adım 4: Server'ı Yeniden Başlat

```bash
# Ctrl+C ile durdurun
npm start
```

## Test Kartları

Stripe test modunda gerçek kart girişi yapabilirsiniz:

- Kart numarası: `4242 4242 4242 4242`
- Son kullanma: Herhangi bir gelecek tarih (örn: `12/34`)
- CVC: Herhangi 3 haneli sayı (örn: `123`)
- ZIP: Herhangi 5 haneli kod

## Hata Kontrolü

Eğer ödeme başarısız olursa:

1. **Console'u açın** (F12)
2. Hata mesajını kontrol edin
3. Stripe API key'in doğru olduğundan emin olun
4. Server loglarına bakın

## ✅ Başarı!

Ödeme yaptıktan sonra otomatik olarak quiz sayfasına yönlendirileceksiniz!



