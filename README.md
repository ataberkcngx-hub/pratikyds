# PratikYDS

Kişisel, ücretsiz ve reklamsız YDS hazırlık uygulaması.

- **Kartlar:** Türkçe şıklı kelime kartları, aralıklı tekrar (günde 20 yeni kelime + zamanı gelen tekrarlar)
- **Test:** YDS formatında A–E şıklı sorular; bölümlere göre filtre (Kelime-Gramer, Cümle, Okuma, Diyalog)
- **Yanlışlarım** ve **İstatistik** ekranları, kendi kelimeni ekleme

**Uygulama:** https://ataberkcngx-hub.github.io/pratikyds/

Telefona kurmak için adresi açıp ana ekrana ekle (iPhone: Safari → Paylaş → Ana Ekrana Ekle;
Android: Chrome → ⋮ → Ana ekrana ekle / Uygulamayı yükle). İlk açılıştan sonra internetsiz de çalışır.
İlerleme her cihazda o cihazın kendisinde saklanır; oturum açma yoktur.

Derleme adımı yok: düz HTML, CSS ve JavaScript modülleri. Herhangi bir statik sunucuyla açılır
(ör. `python3 -m http.server`, sonra `http://localhost:8000`).

## Testler

```
npm test               # birim testleri
node tests/smoke.mjs   # tarayıcıda uçtan uca test (Playwright gerekir)
```

## İçerik

`tools/` altındaki betikler, `content/` içindeki kaynaklardan `data/` dosyalarını üretir.
