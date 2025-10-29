# 🔐 Güvenlik Özellikleri

## Admin Paneli Erişim Güvenliği

### ✅ Güvenlik Özellikleri

1. **Ayrı Admin Giriş Sayfası**

   - Admin paneli artık ayrı bir giriş sayfasından erişiliyor: `/admin-login.html`
   - Normal kullanıcılar admin panel butonunu göremez
   - Sadece admin yetkisi olanlar giriş yapabilir

2. **Çift Katmanlı Kontrol**

   - Tarayıcı tarafında (frontend): Admin değilse yönlendirme
   - Sunucu tarafında (backend): Admin middleware ile koruma

3. **Server-Side Koruması**
   - Tüm admin endpoint'leri `authenticateToken` ve `isAdmin` middleware'i ile korunuyor
   - Backend kontrolü her zaman aktif

### 🛡️ Nasıl Çalışıyor?

#### Normal Kullanıcı Akışı:

1. `http://localhost:3000` → Ana sayfa
2. Kayıt/Giriş yap
3. Quiz oynar, leaderboard görür
4. Admin paneline **ERİŞEMEZ** ❌

#### Admin Akışı:

1. `http://localhost:3000` → Ana sayfada **"🔐 Admin Girişi"** linkine tıkla
2. `http://localhost:3000/admin-login.html` → Admin giriş sayfası
3. Email: `admin@quiz.com` / Password: `admin123`
4. Sistemi admin yetkisini kontrol eder
5. Admin değilse → Ana sayfaya yönlendirir
6. Admin ise → `/admin.html` açılır

#### Aynı Zamanda:

- `/admin.html` sayfası açıldığında otomatik kontrol yapılır
- Eğer admin değilse → `/admin-login.html`'e yönlendirilir

### 🔒 Backend Koruması

Tüm admin API endpoint'leri:

```javascript
// Server-side protection
app.get('/api/admin/questions', authenticateToken, isAdmin, ...)
app.post('/api/admin/questions', authenticateToken, isAdmin, ...)
```

### ⚠️ Güvenlik Notları

1. **Asla güvenlik için sadece frontend kontrolüne güvenmeyin!**

   - Backend her zaman kontrol yapar
   - Admin middleware var ve çalışıyor

2. **Admin Password'ü değiştirin!**

   - Default: `admin123`
   - Production'da kesinlikle değiştirin

3. **JWT Secret'ı değiştirin**
   - `server.js` dosyasında `JWT_SECRET` değişkeni
   - Production'da güçlü bir secret kullanın

### 📝 Admin Paneli Yapısı

```
/admin-login.html  → Admin giriş sayfası
/admin.html        → Admin panel (sadece admin erişir)
```

### 🔗 Erişim Kontrolü

- **Normal kullanıcı:** Ana sayfa → Quiz → Leaderboard
- **Admin:** Ana sayfa → Admin Giriş → Admin Panel




