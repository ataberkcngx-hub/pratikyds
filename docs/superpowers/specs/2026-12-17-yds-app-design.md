# YDS Çalışma Uygulaması — Tasarım

## Amaç
Kullanıcının YDS'ye hazırlanırken her gün telefondan kısa, düzenli çalışabileceği; ücretsiz, reklamsız, hesapsız bir uygulama. Şimdilik kişisel kullanım; ileride yayınlanabilir.

## Hedefler
- Telefonda tarayıcıda açılan, ana ekrana eklenebilen web uygulaması; internetsiz çalışır.
- İlerleme yalnızca cihazda saklanır (sunucu yok).
- Ana ekran: günlük hedef (20 yeni kelime + vadesi gelen tekrarlar), seri (streak), "Çalışmaya başla".
- Kelime kartları: ~500 sık çıkan YDS akademik kelimesi; Türkçe anlam, örnek cümle, eş anlamlılar. Bildim / Zorlandım / Bilmedim → aralıklı tekrar.
- Test modu: YDS formatında A–E çoktan seçmeli; önce kelime ve gramer (zamanlar, bağlaçlar, edatlar). Cevaptan sonra Türkçe açıklama.
- Yanlışlarım: yanlış yapılan soru/kelimeler ayrı tekrar edilebilir.
- İstatistik: soru tipine göre başarı oranı.
- Kullanıcı kendi kelimesini/sorusunu ekleyebilir.

## Hedef dışı (şimdilik)
- Okuma parçaları, çeviri, süreli deneme (sonraki aşama).
- Hesap, senkronizasyon, sunucu, ücretli API.

## Anti-hedefler
- Reklam, ödeme duvarı, giriş zorunluluğu.
- ÖSYM çıkmış sorularının kopyalanması — sorular özgün yazılır.

## Yaklaşımlar
1. **Statik web uygulaması (HTML/CSS/JS, PWA, localStorage)** — seçilen. Kurulum yok, her telefonda çalışır, sonradan yayınlamak kolay.
2. Yerel mobil uygulama (Flutter/React Native) — mağaza/derleme yükü; şimdilik gereksiz.
3. Sunuculu web uygulaması — senkronizasyon getirir ama barındırma ve hesap gerektirir; hedeflere aykırı.

## Yapıcıya kalanlar
Aralıklı tekrar algoritmasının ayrıntıları (SM-2 benzeri), görsel tasarım, dosya yapısı, test altyapısı.
