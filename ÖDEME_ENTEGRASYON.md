# 💳 Ödeme Entegrasyonu Dokümantasyonu

## 📍 Mevcut Yapı

Ödeme sistemi için **hazır altyapı** kuruldu. Stripe veya Payoneer entegrasyonu için gereken tüm yapı mevcut.

## 🗄️ Veritabanı Yapısı

### 1. `payments` Tablosu

```sql
- id (Primary Key)
- user_id (Foreign Key to users)
- amount (Ödeme tutarı)
- currency (Para birimi: USD, EUR, TRY)
- payment_method (Ödeme yöntemi)
- status (pending, completed, failed)
- transaction_id (Unique transaction ID)
- payment_gateway (stripe, payoneer, etc.)
- created_at
```

### 2. `payment_plans` Tablosu

```sql
- id (Primary Key)
- name (Plan adı)
- description (Açıklama)
- amount (Fiyat)
- currency (Para birimi)
- duration_days (Süre gün)
- is_active (Aktif mi?)
- created_at
```

## 🔌 API Endpoints

### 1. Payment Plans

```javascript
// Tüm aktif planları getir
GET /api/payment-plans

// Admin: Yeni plan oluştur
POST /api/admin/payment-plans
Body: {
  name: "Premium Membership",
  description: "1 yıl premium üyelik",
  amount: 99.99,
  currency: "USD",
  duration_days: 365
}
```

### 2. Payment İşlemleri

```javascript
// Ödeme oluştur
POST /api/payment/create
Body: {
  plan_id: 1,
  amount: 99.99,
  currency: "USD"
}

Response: {
  success: true,
  payment_id: 123,
  transaction_id: "TXN-...",
  amount: 99.99,
  currency: "USD"
}
```

### 3. Payment History

```javascript
// Kullanıcının ödeme geçmişi
GET / api / payments;

// Admin: Tüm ödemeler
GET / api / admin / payments;
```

### 4. Webhook (Ödeme Gateway)

```javascript
// Payment gateway'den gelen webhook
POST /api/payment/webhook
Body: {
  transaction_id: "TXN-...",
  status: "completed",
  payment_gateway: "stripe"
}
```

## 🔗 Stripe Entegrasyonu

### Adım 1: Package Install

```bash
npm install stripe
```

### Adım 2: Server.js'e Stripe Ekle

```javascript
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

// Payment oluştur endpoint'ini güncelle
app.post("/api/payment/create", authenticateToken, async (req, res) => {
  const { plan_id, amount, currency } = req.body;
  const userId = req.user.id;

  try {
    // Create Stripe Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // Stripe cents kullanır
      currency: currency || "usd",
      metadata: {
        user_id: userId,
        plan_id: plan_id,
      },
    });

    // Generate transaction ID
    const transactionId = `TXN-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Save to database
    db.run(
      "INSERT INTO payments (user_id, amount, currency, status, transaction_id, payment_gateway) VALUES (?, ?, ?, ?, ?, ?)",
      [userId, amount, currency || "USD", "pending", transactionId, "stripe"],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });

        res.json({
          success: true,
          payment_id: this.lastID,
          transaction_id: transactionId,
          client_secret: paymentIntent.client_secret, // Frontend için
          amount: amount,
          currency: currency || "USD",
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Stripe webhook
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const sig = req.headers["stripe-signature"];

    try {
      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );

      if (event.type === "payment_intent.succeeded") {
        const paymentIntent = event.data.object;
        // Update payment status in database
        db.run("UPDATE payments SET status = ? WHERE transaction_id = ?", [
          "completed",
          paymentIntent.metadata.transaction_id,
        ]);
      }

      res.json({ received: true });
    } catch (err) {
      res.status(400).send(`Webhook Error: ${err.message}`);
    }
  }
);
```

### Adım 3: Frontend'de Stripe Checkout

```html
<!-- stripe.html -->
<script src="https://js.stripe.com/v3/"></script>
<script>
  const stripe = Stripe("YOUR_PUBLISHABLE_KEY");

  async function payWithStripe(amount) {
    const result = await fetch("/api/payment/create", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ plan_id: 1, amount, currency: "USD" }),
    });

    const data = await result.json();

    const { error } = await stripe.confirmCardPayment(data.client_secret, {
      payment_method: {
        card: cardElement,
      },
    });

    if (error) {
      alert(error.message);
    } else {
      alert("Payment successful!");
    }
  }
</script>
```

## 🔗 Payoneer Entegrasyonu

### Adım 1: Package Install

```bash
npm install payoneer-js-sdk
```

### Adım 2: Server.js'e Payoneer Ekle

```javascript
const Payoneer = require("payoneer-js-sdk");

const payoneer = new Payoneer({
  client_id: process.env.PAYONEER_CLIENT_ID,
  client_secret: process.env.PAYONEER_CLIENT_SECRET,
});

// Payment oluştur
app.post("/api/payment/create", authenticateToken, async (req, res) => {
  const { plan_id, amount, currency } = req.body;
  const userId = req.user.id;

  try {
    const payment = await payoneer.createPayment({
      amount: amount,
      currency: currency || "USD",
      return_url: "http://localhost:3000/payment-success",
      cancel_url: "http://localhost:3000/payment-cancel",
    });

    const transactionId = `TXN-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    db.run(
      "INSERT INTO payments (user_id, amount, currency, status, transaction_id, payment_gateway) VALUES (?, ?, ?, ?, ?, ?)",
      [userId, amount, currency || "USD", "pending", transactionId, "payoneer"],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });

        res.json({
          success: true,
          payment_id: this.lastID,
          transaction_id: transactionId,
          payment_url: payment.checkout_url,
          amount: amount,
          currency: currency || "USD",
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

## 📝 Örnek Kullanım

### Backend Test

```bash
# Payment plan oluştur (admin)
curl -X POST http://localhost:3000/api/admin/payment-plans \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Premium","description":"1 Year","amount":99.99,"currency":"USD","duration_days":365}'

# Payment oluştur
curl -X POST http://localhost:3000/api/payment/create \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"plan_id":1,"amount":99.99,"currency":"USD"}'
```

## ✅ Mevcut Özellikler

- ✅ Payment plan sistemi
- ✅ Transaction ID generation
- ✅ Payment history tracking
- ✅ Webhook support
- ✅ Multi-currency support
- ✅ Admin payment management
- ✅ User payment history

## 🔜 Entegrasyon İçin Gerekenler

1. **Stripe İçin:**

   - Stripe hesabı açın
   - API keys alın
   - `npm install stripe`
   - Webhook URL'i yapılandırın

2. **Payoneer İçin:**
   - Payoneer developer hesabı
   - API credentials
   - `npm install payoneer-js-sdk`
   - Return URL'leri yapılandırın

## 📌 Notlar

- Tüm ödemeler veritabanında loglanır
- Webhook endpoint'i payment status güncellemesi için hazır
- Multi-currency desteği var
- Admin panelinden tüm ödemeler görüntülenebilir
- Stripe ve Payoneer için eşleştirilebilir altyapı var




