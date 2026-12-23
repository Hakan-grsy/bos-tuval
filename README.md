# Boş Tuval

Boş başlayan, sen istedikçe dolan bir sayfa. Ne istediğini yazarsın, kutusu önizleme olarak gelir, "Saklayayım mı?" diye sorar. YZM301 bonus ödevi, 2. kısım.

- **Canlı:** https://hakan-grsy.github.io/bos-tuval/
- **Demo videosu:** https://youtu.be/I6WdTrkx8mQ

| Boş | Dolu |
|---|---|
| ![Boş tuval](ekran/bos-tuval.jpg) | ![Beş kutulu tuval](ekran/dolu-tuval.jpg) |

## Kurulum

Node 20 veya üstü yeterli, paket kurulumu yok.

```bash
npm start   # http://localhost:4174
npm test    # 17 test
```

## Mimari

```
istek ─► niyet.js (Türkçe kurallar) ──────┐
     └─► model.js (isteğe bağlı Gemini) ──┤
                                          ▼
                     sema.js: katalog + doğrulama ─► önizleme ─► "Saklayayım mı?" ─► localStorage
```

Ne kural katmanı ne de model HTML üretir. İkisi de yedi hazır bileşenden birini seçip alanlarını doldurur: not, yapılacaklar, geri sayım, saat, hava durumu, bağlantı, grafik. Şemaya uymayan çıktı reddedilir, metinler ekrana yalnız `textContent` ile yazılır.

- **Anahtarsız çalışır.** İstekleri varsayılan olarak yerleşik kurallar anlar. Bu katman yapay zekâ değildir; kalıba uymayan cümleleri anlamaz ve bunu söyler.
- **Gemini isteğe bağlıdır.** Kullanıcı kendi anahtarını girerse istek `gemini-3.5-flash-lite` modeline gider (`temperature: 0`, JSON şeması, 9 sn zaman aşımı). Hata olursa kurallara dönülür. Anahtar repoda yoktur, yalnız kullanıcının tarayıcısında durur.
- **Hava durumu** Open-Meteo'dan gelir, anahtar istemez.

## Zorunlu özellikler

| # | Nasıl karşılandı |
|---|---|
| Z1 | Kullanıcı adıyla yerel oturum. Her ad kendi tuvalini görür. **Şifre yoktur**, aynı tarayıcıyı kullanan biri aynı adla girebilir. |
| Z2 | İlk girişte kutu yok |
| Z3 | Yazı ya da (tarayıcı destekliyorsa) ses |
| Z4 | Kesik çizgili önizleme, Evet / Hayır |
| Z5 | Sürükleme ve köşeden boyutlandırma. Klavyede ok tuşları ve Shift + ok. Telefonda kutular alt alta dizilir, taşıma kapalıdır. |
| Z6 | Düzenle ("ilerleme çubuğu ekle", "mavi yap", "büyüt") ve geri alınabilir silme |
| Z7 | `localStorage`; konum ve boyut korunur, bozuk kayıt atlanır |
| Z8 | GitHub Pages |
| Z9 | Ağ hatası, zaman aşımı, kota ve bozuk çıktı mesajla gösterilir |

## Testler

`tests/golden.json` 12 örnek niyet içerir; tür ve alanlar beklenenle karşılaştırılır. Diğer testler zararlı tanımları (`javascript:` adresi, fazla alan), olmayan tarihleri, kutu çakışmasını ve model hatalarını dener. Son koşu 17/17.

Sınırları: altın seti kuralları yazan aynı araç yazdı, bu yüzden 12/12 gerçek kullanıcı başarısı anlamına gelmez. Gemini katmanı sahte yanıtlarla test edildi, gerçek anahtarla ölçülmedi. Ekran görüntüsü karşılaştırma testi yok.

## Yapay zekâ beyanı

Kod, testler ve bu README 23 Aralık 2026'da **Claude Code** ile yazıldı.
