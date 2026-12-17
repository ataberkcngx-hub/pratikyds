# PratikYDS

Kişisel, ücretsiz ve reklamsız YDS hazırlık uygulaması.

- **Kartlar:** Türkçe şıklı kelime kartları, aralıklı tekrar (günde 20 yeni kelime + zamanı gelen tekrarlar)
- **Test:** YDS formatında A–E şıklı sorular; bölümlere göre filtre (Kelime-Gramer, Cümle, Okuma, Diyalog)
- **Yanlışlarım** ve **İstatistik** ekranları, kendi kelimeni ekleme

Derleme adımı yok: düz HTML, CSS ve JavaScript modülleri. Herhangi bir statik sunucuyla açılır
(ör. `python3 -m http.server`, sonra `http://localhost:8000`).

## Testler

```
npm test               # birim testleri
node tests/smoke.mjs   # tarayıcıda uçtan uca test (Playwright gerekir)
```

## İçerik kaynağı

Kelime listesi (1124 kelime) ve deneme sınavı (80 soru) **Zafer Hoca Dil Akademisi**'nin
([zaferhoca.com.tr](https://zaferhoca.com.tr)) ücretsiz kaynaklarından alınmıştır:
"YDS ve YÖKDİL Çıkmış Kelimeler Modülü" ve "YDS Deneme Sınavı 1". Kaynaklar, adın ve
logonun korunması şartıyla çoğaltılıp paylaşılabilir. `tools/` altındaki betikler
PDF'lerden `data/` dosyalarını üretir.
