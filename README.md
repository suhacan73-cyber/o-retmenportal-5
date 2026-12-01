# Hasibe Öğretmen Portalı

Paket, Node.js 24 veya üzeri çalıştırabilen bir sunucu içindir. Portalı bir alan adı veya alt alan adının kökünde yayımlayın. Giriş işlemleri Express üzerinden yürütüldüğü için yalnızca statik dosya sunan barındırma yeterli değildir.

1. ZIP dosyasını açın ve terminalde `sunucu` klasörüne geçin.
2. `.env.example` dosyasını `.env` adıyla kopyalayın veya barındırma panelinden aynı ortam değişkenlerini tanımlayın.
3. `PORTAL_USERNAME` ve `PORTAL_PASSCODE` için kendi kullanıcı adınızı ve güçlü bir parola belirleyin. `SESSION_SECRET` için aşağıdaki komutun ürettiği değeri kullanın.
4. `npm install --include=dev` ve ardından `npm run build` komutlarını çalıştırın.
5. `npm start` ile uygulamayı başlatın. Panel başlangıç dosyası istiyorsa `start.mjs` seçin. Panel port sağlıyorsa onun değerini kullanın. Varsayılan port 3000'dir.
6. Alan adını HTTPS üzerinden Node.js uygulamasına yönlendirin. Giriş ekranını açıp belirlediğiniz hesapla oturum açın.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Yoklama, notlar ve diğer portal kayıtları mevcut projede tarayıcıda tutulur. Yeni alan adı veya farklı tarayıcı kullanıldığında eski kayıtlar otomatik olarak taşınmaz.

## Vercel kurulumu

1. Bu arşivin içeriğini GitHub deponuza yükleyin. `api`, `src`, `public`, `package.json` ve `vercel.json` aynı dizinde olmalı.
2. Vercel'de doğru GitHub deposunu seçin. `package.json` depo kökündeyse Root Directory ayarını `./` bırakın.
3. Framework Preset olarak Vite kullanın. Build Command `npm run build`, Output Directory `dist`. Vercel bu dizini derleme sırasında oluşturur.
4. Settings → Environment Variables bölümünde Production için `PORTAL_USERNAME`, `PORTAL_PASSCODE` ve `SESSION_SECRET` tanımlayın. Oturum anahtarı için yukarıdaki komutu kullanabilirsiniz. Değerleri GitHub'a eklemeyin.
5. Yeni bir deployment başlatın. Yayımlanan adresin sonuna `/api/auth/status` eklediğinizde `{"needsSetup":false,"configuredViaEnv":true}` görmelisiniz. Sonra ana sayfadan giriş yapın.

Vercel, giriş API'sini Node.js Function olarak çalıştırır. Giriş denemesi sayacı ve çıkışta iptal edilen oturumlar işlem belleğinde tutulur. Bu durum farklı Function örnekleri arasında paylaşılmaz.
