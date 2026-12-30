# 🎬 YouTube Shorts Analizcisi

Videonu yükle, **kendi AI API anahtarını** yapıştır ve yüzeysel değil **detaylı, acımasızca dürüst** bir YouTube Shorts analizi al!

Sol üstte **tamamen kodla (prosedürel SVG + canlı animasyon) çizilmiş insan yüzü**, videonun aldığı puana göre anında mimik değiştirir:
- **0 – 29 puan:** Yüzü buruşur, kaşları çatılır, alnı/burnu kırışır, başını sallar (hiç beğenmedi).
- **30 – 49 puan:** Şüpheci ve memnuniyetsiz ifade.
- **50 – 69 puan:** Nötr, düşünceli bakış.
- **70 – 79 puan:** Keyfi yerine gelir, sıcak gülümseme ve hafif yanak kızarması.
- **80 – 89 puan:** Dişleri görünen geniş gülümseme, mutlu göz çizgileri.
- **90 – 100 puan:** Işıl ışıl kahkaha, parlayan aura ve yıldız parıltıları (Viral efsane!).

## ✨ Özellikler
- **10 üzerinden & 100 üzerinden puanlama** (İlk 3sn kanca, tempo, görsel kalite, hikaye, ses/altyazı, döngü/loop)
- **İzlenme Tahmini:** Kanal büyüklüğüne ve nişe göre **Düşük / Gerçekçi / Viral** izlenme aralıkları
- **İnteraktif Tutma Eğrisi (Retention Chart):** Viral Shorts benchmark çizgisiyle karşılaştırmalı SVG grafik
- **Gerçek Tarayıcı Video Telemetrisi:** Çözünürlük, 9:16 oran kontrolü, tahmini sahne kesme sayısı, ilk 3sn kanca hareket enerjisi
- **Saniye Saniye Geliştirme Önerileri** + tıklanma odaklı başlık ve hashtag paketleri
- **Kendi API Anahtarın (BYO-API):**
  - **Google Gemini API** (Önerilen — doğrudan video + ses dosyası analizi veya akıllı kare modu)
  - **OpenAI / OpenRouter / Uyumlu API** (Kare tabanlı multimodal görsel analiz)
  - API anahtarı **yalnızca tarayıcında (`localStorage`)** tutulur.
- **Canlı Mimik Test Kaydırıcısı & Örnek Analiz Modu:** API anahtarı girmeden bile 24 / 58 / 79 / 94 puanlı raporları ve tüm mimikleri anında test edebilirsin.
- **Yerel Geçmiş & Dışa Aktarma:** Önceki analizleri kaydet, Markdown kopyala veya JSON indir.

## 🚀 Çalıştırma
Kurulum veya build gerektirmez.

```bash
git clone https://github.com/potato-opuss/youtube-shorts-analizcisi.git
cd youtube-shorts-analizcisi
python3 -m http.server 8080
```
Ardından tarayıcıda `http://localhost:8080` adresini aç.

### Gemini API Anahtarı Alma
1. [Google AI Studio](https://aistudio.google.com/) adresine gir ve ücretsiz bir API anahtarı oluştur.
2. Uygulamada sağ üstteki **API Ayarları** butonuna tıkla.
3. Anahtarını yapıştır ve **Kaydet**'e bas.

## 📄 Lisans
MIT
