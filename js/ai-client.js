/**
 * Multi-provider BYO-API Client for deep YouTube Shorts analysis.
 * Supports:
 *  - Google Gemini (Direct Video via Files API / inline data, OR keyframes)
 *  - OpenAI / OpenRouter / Compatible Chat Completions API (keyframe vision)
 * Plus rich Demo reports (24, 58, 79, 94) so users can preview the app immediately.
 */

function buildAnalysisPrompt({ meta, telemetry, context, strictness }) {
  const strictnessText =
    strictness === 'strict'
      ? 'ULTRA SERT MOD: Gerçek bir YouTube Shorts algoritma mühendisi ve acımasız editör gibi davran. Sıradan videoları asla pohpohlama; 40-55 puan aralığı normal ortalama videolar içindir.'
      : strictness === 'balanced'
        ? 'YAPICI VE DENGELİ MOD: Dürüst puan ver ama güçlü yönleri de net öne çıkar ve uygulanabilir öneriler sun.'
        : 'GERÇEKÇİ VE DÜRÜST MOD: Asla gereksiz yüksek puan verme. Vasat bir kanca varsa açıkça söyle, izlenme tahminini kanal büyüklüğüne ve kategoriye göre ayakları yere basan şekilde hesapla.';

  return `Sen dünyanın en iyi YouTube Shorts algoritma stratejisti, kurgu yönetmeni ve izleyici psikolojisi uzmanısın.
Görevin: Kullanıcının yüklediği videoyu yüzeysel geçiştirmeden, kare kare / saniye saniye ÇOK DETAYLI analiz etmek ve SADECE geçerli JSON döndürmek.

${strictnessText}

### Video Teknik Verileri (Tarayıcıdan gerçek ölçümler):
- Dosya: ${meta.fileName}
- Süre: ${meta.duration.toFixed(1)} saniye
- Çözünürlük: ${meta.resolutionLabel} (${meta.aspectLabel}, 9:16 uygun mu: ${meta.isVertical9x16 ? 'EVET' : 'HAYIR'})
- Boyut: ${meta.sizeLabel} | Tahmini Bitrate: ${meta.bitrateMbps} Mbps
- Tarayıcı Hareket / Kesme Analizi: Ortalama hareket=${telemetry.avgMotion}, İlk 3sn kanca hareketi=${telemetry.hookMotion}, Tahmini sahne kesmesi=${telemetry.estimatedCuts}, Tempo enerjisi=${telemetry.energyLabel}
- Ortalama parlaklık: ${telemetry.avgBrightness}/255, Kontrast: ${telemetry.avgContrast}

### Kullanıcı Bağlamı:
- Kategori / Niş: ${context.niche}
- Kanal Abone Sayısı: ${context.channelSize}
- Dil: ${context.language}
- Planlanan Başlık: ${context.title || '(Girilmedi)'}
- Ek Not: ${context.notes || '(Yok)'}

### Analiz Kuralları:
1. "overallScore" 0 ile 100 arasında tam sayı olmalı. "scoreOutOfTen" bunun 10 üzerinden 1 ondalıklı hali olmalı (örn: 76 -> 7.6).
2. YouTube Shorts algoritmasının en kritik 3 metriğine odaklan:
   - Viewed vs Swiped Away (İlk 0-3 sn kanca tutma)
   - Average Percentage Viewed (APV / Ortalama izlenme yüzdesi & döngü)
   - Replay / Paylaşım / Yorum tetikleyicisi
3. İzlenme tahminini abartmadan ama gerçekçi şekilde 3 senaryo olarak ver ("low", "expected", "viral"). Örn: "800 - 2.5K", "12K - 35K", "180K - 600K".
4. "faceReaction" alanı uygulamanın sol üstündeki tepki veren insan yüzünün söyleyeceği 1 kısa Türkçe cümle olmalı (puan düşükse sitem/hayal kırıklığı, yüksekse heyecan/övgü).
5. "retentionCurve" en az 6 noktadan oluşmalı (0s, 3s, ve videonun sonuna kadar dağılmış saniyeler).
6. "timestampedFixes" alanında somut saniye aralıkları ver ("0:00-0:02", "0:05-0:09" gibi) ve tam olarak ne değişmesi gerektiğini yaz.
7. SADECE JSON döndür. Markdown kod bloğu (\`\`\`json) kullanma, JSON dışında hiçbir metin yazma.

### Beklenen JSON Şeması:
{
  "overallScore": 74,
  "scoreOutOfTen": 7.4,
  "verdictTag": "GÜÇLÜ POTANSİYEL",
  "headline": "Kısa çarpıcı özet başlık (maks 8 kelime)",
  "summary": "2-3 cümlelik net ve dürüst genel değerlendirme.",
  "faceReaction": "Sol üstteki insan yüzünün söyleyeceği 1 samimi cümle.",
  "predictions": {
    "viewsLow": "4K - 9K",
    "viewsExpected": "18K - 45K",
    "viewsViral": "150K - 400K",
    "avdPercent": 82,
    "completionRate": "%64",
    "hookRetention3s": "%74",
    "swipeAwayRate": "%26",
    "viralProbability": "%28",
    "loopStrength": "Orta-Yüksek",
    "reasoning": "Neden bu izlenme ve tutma rakamlarını tahmin ettiğinin 2-3 cümlelik veri temelli açıklaması."
  },
  "subscores": [
    { "key": "hook", "label": "İlk 3 Saniye Kanca", "score": 7.5, "note": "Kısa gerekçe" },
    { "key": "pacing", "label": "Tempo & Kurgu Akışı", "score": 7.2, "note": "Kısa gerekçe" },
    { "key": "visual", "label": "Görsel Kalite & Çerçeve", "score": 8.0, "note": "Kısa gerekçe" },
    { "key": "story", "label": "Hikaye & Merak Eğrisi", "score": 7.0, "note": "Kısa gerekçe" },
    { "key": "audio", "label": "Ses / Altyazı Tahmini", "score": 6.8, "note": "Kısa gerekçe" },
    { "key": "loop", "label": "Tekrar İzleme / Döngü", "score": 7.1, "note": "Kısa gerekçe" }
  ],
  "retentionCurve": [
    { "second": 0, "retention": 100 },
    { "second": 3, "retention": 74 },
    { "second": 7, "retention": 64 },
    { "second": 15, "retention": 55 },
    { "second": 22, "retention": 49 },
    { "second": 30, "retention": 44 }
  ],
  "strengths": ["Somut güçlü yön 1", "Somut güçlü yön 2", "Somut güçlü yön 3"],
  "weaknesses": ["Somut zayıf yön 1", "Somut zayıf yön 2", "Somut zayıf yön 3"],
  "timestampedFixes": [
    { "time": "0:00 - 0:02", "title": "Kısa başlık", "impact": "yuksek", "action": "Tam olarak ne yapılmalı" }
  ],
  "suggestedTitles": ["Başlık 1", "Başlık 2", "Başlık 3"],
  "suggestedHashtags": ["#shorts", "#kesfet", "#etiket3", "#etiket4", "#etiket5"],
  "deepNotes": {
    "algorithmFit": "Algoritmanın videoyu hangi kitleye test edeceği ve neden tutacağı/düşeceği.",
    "viewerPsychology": "İzleyicide hangi duyguyu tetiklediği veya neden sıkılıp kaydıracağı.",
    "formatCheck": "9:16 oran, metin güvenliği alanı (safe zone), çözünürlük ve aydınlatma değerlendirmesi.",
    "bestPostStrategy": "Paylaşım sonrası yorum sabitleme, ilk 1 saat stratejisi ve bir sonraki video önerisi."
  }
}`;
}

function parseJsonSafe(rawText) {
  let cleaned = (rawText || '').trim();
  // Remove markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Yapay zeka geçerli JSON yanıtı döndürmedi. Tekrar deneyin.');
  }
}

async function uploadToGeminiFilesApi(file, apiKey, onProgress) {
  onProgress(22, 'Video Gemini sunucusuna yükleniyor (ses + tam akış)...');
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(file.size),
        'X-Goog-Upload-Header-Content-Type': file.type || 'video/mp4',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ file: { display_name: file.name } }),
    }
  );
  if (!startRes.ok) {
    const txt = await startRes.text();
    throw new Error(`Gemini dosya yükleme başlatılamadı (${startRes.status}): ${txt.slice(0, 180)}`);
  }

  const uploadUrl = startRes.headers.get('X-Goog-Upload-URL');
  if (!uploadUrl) {
    throw new Error('Gemini upload URL alınamadı. "Sadece seçilen kareler" modunu deneyin.');
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(file.size),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: file,
  });
  if (!uploadRes.ok) {
    const txt = await uploadRes.text();
    throw new Error(`Video yükleme hatası (${uploadRes.status}): ${txt.slice(0, 180)}`);
  }

  const uploaded = await uploadRes.json();
  let fileInfo = uploaded.file || uploaded;

  // Poll until ACTIVE
  let attempts = 0;
  while (fileInfo.state === 'PROCESSING' && attempts < 30) {
    onProgress(35 + Math.min(25, attempts * 2), 'Gemini videoyu işliyor...');
    await new Promise((r) => setTimeout(r, 2000));
    const checkRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileInfo.name}?key=${encodeURIComponent(apiKey)}`
    );
    if (checkRes.ok) {
      fileInfo = await checkRes.json();
    }
    attempts++;
  }

  if (fileInfo.state === 'FAILED') {
    throw new Error('Gemini videoyu işleyemedi. Kare tabanlı modu deneyebilirsiniz.');
  }
  return fileInfo;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.split(',')[1] || '');
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

async function analyzeWithGemini({ file, meta, frames, telemetry, context, settings, onProgress }) {
  const apiKey = settings.apiKey.trim();
  const model = (settings.model || 'gemini-2.5-flash').trim();
  const prompt = buildAnalysisPrompt({ meta, telemetry, context, strictness: settings.strictness });

  const useDirectVideo =
    settings.geminiMode === 'video' ||
    (settings.geminiMode === 'auto' && file.size <= 19 * 1024 * 1024);

  const parts = [{ text: prompt }];

  if (useDirectVideo) {
    if (file.size <= 14 * 1024 * 1024) {
      onProgress(35, 'Video doğrudan Gemini\'ye hazırlanıyor (ses dahil)...');
      const b64 = await fileToBase64(file);
      parts.push({
        inline_data: {
          mime_type: file.type || 'video/mp4',
          data: b64,
        },
      });
    } else {
      const fileInfo = await uploadToGeminiFilesApi(file, apiKey, onProgress);
      parts.push({
        file_data: {
          mime_type: fileInfo.mimeType || file.type || 'video/mp4',
          file_uri: fileInfo.uri,
        },
      });
    }
  } else {
    onProgress(40, `${frames.length} akıllı kare Gemini'ye gönderiliyor...`);
    frames.forEach((f) => {
      parts.push({ text: `[Kare @ ${f.timeLabel}]` });
      parts.push({
        inline_data: {
          mime_type: 'image/jpeg',
          data: f.base64,
        },
      });
    });
  }

  onProgress(68, `${model} çok detaylı Shorts analizi yapıyor...`);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.45,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API Hatası (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) {
    throw new Error('Gemini boş yanıt döndürdü. Video boyutunu küçültün veya kare modunu deneyin.');
  }

  onProgress(92, 'Rapor ve tutma eğrisi çiziliyor...');
  return parseJsonSafe(text);
}

async function analyzeWithOpenAICompat({ meta, frames, telemetry, context, settings, onProgress }) {
  const apiKey = settings.apiKey.trim();
  const baseUrl = (settings.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = (settings.model || 'gpt-4o-mini').trim();
  const prompt = buildAnalysisPrompt({ meta, telemetry, context, strictness: settings.strictness });

  onProgress(48, `${frames.length} video karesi ${model} modeline gönderiliyor...`);
  const userContent = [{ type: 'text', text: prompt }];
  frames.forEach((f) => {
    userContent.push({ type: 'text', text: `[Kare @ ${f.timeLabel}]` });
    userContent.push({
      type: 'image_url',
      image_url: { url: f.dataUrl, detail: 'low' },
    });
  });

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.45,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Sen uzman bir YouTube Shorts analistisin. Sadece geçerli JSON döndür.' },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API Hatası (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  onProgress(92, 'Rapor hazırlanıyor...');
  return parseJsonSafe(text);
}

export async function runAiAnalysis(params) {
  const { settings } = params;
  if (!settings.apiKey || !settings.apiKey.trim()) {
    throw new Error('Önce sağ üstteki "API Ayarları" butonundan API anahtarını yapıştır.');
  }
  const report =
    settings.provider === 'openai'
      ? await analyzeWithOpenAICompat(params)
      : await analyzeWithGemini(params);

  // Normalize score fields
  const overall = Math.max(0, Math.min(100, Math.round(Number(report.overallScore) || 50)));
  report.overallScore = overall;
  report.scoreOutOfTen = Number((overall / 10).toFixed(1));
  return report;
}

export const DEMO_REPORTS = {
  bad: {
    overallScore: 24,
    scoreOutOfTen: 2.4,
    verdictTag: 'ZAYIF / KAYDIRILIR',
    headline: 'İlk 2 saniyede izleyiciyi kaybeden ağır giriş',
    summary: 'Video yatay çerçeve ve hareketsiz bir girişle açılıyor. Ekranda merak uyandıran bir metin kancası olmadığı için izleyici kitlenin yaklaşık dörtte üçü ilk 3 saniyede yukarı kaydırır.',
    faceReaction: 'Offf... 24 puan! İlk 2 saniye çok durağan, yüzüm buruştu resmen!',
    predictions: {
      viewsLow: '120 - 400',
      viewsExpected: '450 - 1.2K',
      viewsViral: '2K - 5K',
      avdPercent: 31,
      completionRate: '%14',
      hookRetention3s: '%28',
      swipeAwayRate: '%72',
      viralProbability: '%2',
      loopStrength: 'Çok Düşük',
      reasoning: 'Shorts algoritması ilk test havuzunda (200-500 gösterim) %70+ kaydırma oranı gördüğünde videonun dağıtımını anında keser. Tempo ve format düzeltilmeden 1.5K bandını aşması oldukça zor.',
    },
    subscores: [
      { key: 'hook', label: 'İlk 3 Saniye Kanca', score: 1.8, note: 'İlk karede ne hareket ne de merak uyandıran başlık var.' },
      { key: 'pacing', label: 'Tempo & Kurgu Akışı', score: 2.5, note: 'Uzun ve kesmesiz planlar izleyiciyi hızla sıkıyor.' },
      { key: 'visual', label: 'Görsel Kalite & Çerçeve', score: 3.1, note: 'Aydınlatma düşük, kadraj 9:16 dikey alanı verimli kullanmıyor.' },
      { key: 'story', label: 'Hikaye & Merak Eğrisi', score: 2.2, note: 'Sonuna kadar izlemek için güçlü bir ödül/soru yok.' },
      { key: 'audio', label: 'Ses / Altyazı Tahmini', score: 2.6, note: 'Büyük ve okunaklı dinamik altyazı eksikliği var.' },
      { key: 'loop', label: 'Tekrar İzleme / Döngü', score: 2.0, note: 'Bitiş ani kesiliyor, başa bağlanan bir döngü kurulmamış.' },
    ],
    retentionCurve: [
      { second: 0, retention: 100 },
      { second: 2, retention: 41 },
      { second: 3, retention: 28 },
      { second: 8, retention: 19 },
      { second: 16, retention: 15 },
      { second: 25, retention: 14 },
    ],
    strengths: [
      'Konu fikri doğru kurgulanırsa niş kitleye hitap edebilir.',
      'Video süresi Shorts için aşırı uzun değil.',
    ],
    weaknesses: [
      'İlk 2 saniyede sıfır görsel kanca ve yavaş açılış.',
      'Ekranın ortasında dikkat çeken başlık/altyazı yok.',
      'Kesme sıklığı düşük olduğu için izlenme grafiği dikey düşüyor.',
    ],
    timestampedFixes: [
      { time: '0:00 - 0:02', title: 'Açılışı Tamamen Kes', impact: 'yuksek', action: 'Boş bekleme ve selamlama kısmını sil; en çarpıcı anı en başa al ve 3-5 kelimelik büyük merak metni koy.' },
      { time: '0:02 - 0:10', title: 'Her 1.8 Saniyede Değişim', impact: 'yuksek', action: 'Yakınlaştırma (zoom punch), B-roll veya açı değişimi ekleyerek dikkati sıfırla.' },
      { time: '0:18 - Son', title: 'Sert Kapanışı Döngüye Çevir', impact: 'orta', action: '"Beğenmeyi unutmayın" demek yerine son cümleyi ilk cümleye bağla.' },
    ],
    suggestedTitles: [
      'Kimse sana bu hatayı söylemiyor! #shorts',
      'Bunu yapıyorsan hemen dur (Sonuç şaşırtıcı)',
      '3 saniyede farkı göreceksin #keşfet',
    ],
    suggestedHashtags: ['#shorts', '#keşfet', '#ipucu', '#hata', '#videoanaliz'],
    deepNotes: {
      algorithmFit: 'İlk 500 kişilik testte %28 kanca tutma ile algoritma dağıtımı erken durduracaktır.',
      viewerPsychology: 'İzleyici beyni ilk 1.2 saniyede "Buradan ne kazanacağım?" sorusuna cevap bulamadığı için refleks olarak kaydırır.',
      formatCheck: 'Tam dikey 9:16 kadraj, daha yüksek kontrast ve net altyazı konumlandırması şart.',
      bestPostStrategy: 'Bu halini yayınlamak yerine ilk 3 saniyeyi yeniden kurgulayıp yüklemen 5-10 kat daha iyi sonuç verir.',
    },
  },
  mid: {
    overallScore: 58,
    scoreOutOfTen: 5.8,
    verdictTag: 'ORTALAMA / GELİŞİR',
    headline: 'Fena olmayan fikir ama kanca ve tempo yarım kalmış',
    summary: 'İçerik anlaşılır ve izlenebilir seviyede; ancak Shorts akışında sıyrılmak için gereken keskin açılış ve yüksek tutma kurgusu eksik. Küçük dokunuşlarla 75+ bandına çıkabilir.',
    faceReaction: 'İdare eder... ama bu videoda daha fazlası var, biraz daha keskinleştir!',
    predictions: {
      viewsLow: '1.5K - 4K',
      viewsExpected: '5K - 14K',
      viewsViral: '25K - 60K',
      avdPercent: 61,
      completionRate: '%38',
      hookRetention3s: '%58',
      swipeAwayRate: '%42',
      viralProbability: '%11',
      loopStrength: 'Orta',
      reasoning: 'Küçük-orta bir kanalda ilk test dalgasını geçebilir ama %42 kaydırma oranı yüzünden büyük keşfet patlaması (100K+) yaşama ihtimali düşüktür.',
    },
    subscores: [
      { key: 'hook', label: 'İlk 3 Saniye Kanca', score: 5.6, note: 'Konu anlaşılıyor ama güçlü bir merak boşluğu yok.' },
      { key: 'pacing', label: 'Tempo & Kurgu Akışı', score: 5.9, note: 'Orta bölümde küçük bir tempo düşüşü yaşanıyor.' },
      { key: 'visual', label: 'Görsel Kalite & Çerçeve', score: 6.5, note: 'Temiz görüntü, kontrast biraz daha canlı olabilir.' },
      { key: 'story', label: 'Hikaye & Merak Eğrisi', score: 5.8, note: 'Akış mantıklı ama sürpriz/doruk anı zayıf.' },
      { key: 'audio', label: 'Ses / Altyazı Tahmini', score: 5.5, note: 'Altyazılar daha vurgulu kelimelerle öne çıkarılmalı.' },
      { key: 'loop', label: 'Tekrar İzleme / Döngü', score: 5.4, note: 'Final biraz tahmin edilebilir bitiyor.' },
    ],
    retentionCurve: [
      { second: 0, retention: 100 },
      { second: 3, retention: 58 },
      { second: 7, retention: 50 },
      { second: 14, retention: 44 },
      { second: 22, retention: 40 },
      { second: 30, retention: 38 },
    ],
    strengths: [
      'Konu net ve hedef kitle tarafından kolay anlaşılıyor.',
      'Görüntü kalitesi ve 9:16 dikey kullanım temiz.',
      'İzleyiciyi yarı yolda tamamen bezdiren büyük bir hata yok.',
    ],
    weaknesses: [
      'İlk 3 saniye merak yaratmak yerine sadece bilgi veriyor.',
      '10-16. saniyeler arası gereksiz duraksamalar tutmayı düşürüyor.',
      'Yorum veya paylaşım tetikleyecek bir soru/tez yok.',
    ],
    timestampedFixes: [
      { time: '0:00 - 0:03', title: 'Sayı veya Zıtlık Ekle', impact: 'yuksek', action: 'İlk ekrana "Çoğu kişinin yanlış yaptığı detay" gibi bir merak cümlesi yerleştir.' },
      { time: '0:10 - 0:16', title: 'Nefes Boşluklarını Budayın', impact: 'orta', action: 'Cümle arası sessizlikleri keserek tempoyu %15 hızlandır.' },
    ],
    suggestedTitles: [
      'Bunu bilseydim çok daha erken yapardım! #shorts',
      'Herkes atlıyor ama asıl fark burada',
      'Küçük detay, dev sonuç! #keşfet',
    ],
    suggestedHashtags: ['#shorts', '#keşfet', '#taktik', '#bilgi', '#youtube'],
    deepNotes: {
      algorithmFit: 'İlk 10K havuzunu görebilir ancak %60 civarı AVD ile uzun ömürlü büyüme yavaşlar.',
      viewerPsychology: 'İzleyici konuyu sevse de sonunu beklemeden tahmin edip çıkma eğiliminde.',
      formatCheck: 'Safe zone içinde dinamik altyazı ve hafif renk düzenlemesi algılanan kaliteyi artırır.',
      bestPostStrategy: 'Yorumlara tartışma başlatan bir soru sabitleyip ilk 1 saatte gelen yorumlara yanıt ver.',
    },
  },
  good: {
    overallScore: 79,
    scoreOutOfTen: 7.9,
    verdictTag: 'GÜÇLÜ PERFORMANS',
    headline: 'Tempo, kanca ve görsel dil gayet yerinde!',
    summary: 'İlk 3 saniyede izleyicinin dikkatini yakalıyor ve orta bölümde tempoyu koruyarak tutma grafiğini yüksekte tutuyor. Küçük bir döngü cilasıyla rahatça 85+ potansiyele ulaşır.',
    faceReaction: 'Ooh işte bu! Keyfim yerine geldi, bu video güzel izlenir!',
    predictions: {
      viewsLow: '12K - 25K',
      viewsExpected: '35K - 95K',
      viewsViral: '180K - 450K',
      avdPercent: 86,
      completionRate: '%68',
      hookRetention3s: '%77',
      swipeAwayRate: '%23',
      viralProbability: '%34',
      loopStrength: 'Yüksek',
      reasoning: '%77 kanca tutma ve %86 ortalama izlenme oranı Shorts algoritmasının en sevdiği eşiklerin üstündedir. Niş kitlede hızlı paylaşım alması beklenir.',
    },
    subscores: [
      { key: 'hook', label: 'İlk 3 Saniye Kanca', score: 8.1, note: 'Hızlı giriş ve güçlü görsel odak noktası.' },
      { key: 'pacing', label: 'Tempo & Kurgu Akışı', score: 7.9, note: 'Kesme ritmi dikkat dağılmadan izletiyor.' },
      { key: 'visual', label: 'Görsel Kalite & Çerçeve', score: 8.2, note: 'Net aydınlatma, temiz 9:16 dikey kompozisyon.' },
      { key: 'story', label: 'Hikaye & Merak Eğrisi', score: 7.7, note: 'Sonuna kadar tutan açık bir soru mevcut.' },
      { key: 'audio', label: 'Ses / Altyazı Tahmini', score: 7.5, note: 'Ritim güçlü; kritik kelimede ses efekti eklenebilir.' },
      { key: 'loop', label: 'Tekrar İzleme / Döngü', score: 7.8, note: 'Bitiş enerjisi tekrar izlemeye oldukça müsait.' },
    ],
    retentionCurve: [
      { second: 0, retention: 100 },
      { second: 3, retention: 77 },
      { second: 7, retention: 71 },
      { second: 14, retention: 68 },
      { second: 22, retention: 66 },
      { second: 30, retention: 64 },
    ],
    strengths: [
      'İlk 3 saniyede net değer vaadi ve hareketli giriş.',
      'Dengeli kesme hızı sayesinde izleyici kopmuyor.',
      'Görsel kontrast mobil ekranda anında öne çıkıyor.',
    ],
    weaknesses: [
      '18. saniye civarında ufak bir tekrar hissi oluşuyor.',
      'Paylaşım/yorum çağrısı daha doğal bir kancayla gizlenebilir.',
    ],
    timestampedFixes: [
      { time: '0:16 - 0:20', title: 'Ritim Patlaması Ekle', impact: 'orta', action: 'Beklenmedik bir açı değişimi veya kısa vurgu efektiyle izleyicinin %10 daha fazlasını finale taşı.' },
    ],
    suggestedTitles: [
      'Bunu denediğinde fikrin tamamen değişecek! #shorts',
      'Kimsenin anlatmadığı o hızlı yöntem',
      'Son 5 saniyeye dikkat! #keşfet',
    ],
    suggestedHashtags: ['#shorts', '#keşfet', '#viral', '#öneri', '#türkiye'],
    deepNotes: {
      algorithmFit: 'İlk 2 saatte yüksek tamamlanma oranı sayesinde geniş kitle testine açılma ihtimali yüksek.',
      viewerPsychology: 'Merak -> hızlı bilgi -> tatmin döngüsü temiz kurulmuş.',
      formatCheck: '9:16 standartlara tam uyumlu, başlık/altyazı mobil güvenli bölgede.',
      bestPostStrategy: 'Akşam 19:00-21:30 arası paylaşım ve ilk yorumda takip edenlere yönelik bonus ipucu bırak.',
    },
  },
  viral: {
    overallScore: 94,
    scoreOutOfTen: 9.4,
    verdictTag: 'VİRAL ADAYI 🔥',
    headline: 'Algoritmanın bayılacağı kusursuz Shorts kurgusu!',
    summary: 'Elektrikli açılış kancası, kusursuz kesme ritmi ve yüksek tekrar izleme (loop) gücüyle bu video 100%+ ortalama izlenme yüzdesine oynuyor. Çok yüksek viral potansiyele sahip!',
    faceReaction: 'OHAAA 94 PUAN! Efsane olmuş, algoritma bunu havada kapar!',
    predictions: {
      viewsLow: '45K - 120K',
      viewsExpected: '180K - 650K',
      viewsViral: '1.2M - 4.5M+',
      avdPercent: 112,
      completionRate: '%89',
      hookRetention3s: '%88',
      swipeAwayRate: '%12',
      viralProbability: '%74',
      loopStrength: 'Kusursuz (Loop)',
      reasoning: '%12 gibi aşırı düşük kaydırma oranı ve %100 üstü tekrar izlenme tahmini, videoyu birden fazla viral dalgada milyonlara taşıyabilecek nadir bir metrik birleşimidir.',
    },
    subscores: [
      { key: 'hook', label: 'İlk 3 Saniye Kanca', score: 9.6, note: 'İlk 0.5 saniyede anında durduran güçlü görsel + merak kancası.' },
      { key: 'pacing', label: 'Tempo & Kurgu Akışı', score: 9.4, note: 'Sıfır ölü saniye, her kare yeni bir uyaran sunuyor.' },
      { key: 'visual', label: 'Görsel Kalite & Çerçeve', score: 9.2, note: 'Sinematik netlik, mobil ekranda göz alıcı renkler.' },
      { key: 'story', label: 'Hikaye & Merak Eğrisi', score: 9.5, note: 'İzleyici sonunu görmeden kesinlikle kaydıramıyor.' },
      { key: 'audio', label: 'Ses / Altyazı Tahmini', score: 9.1, note: 'Yüksek enerji ve ritim senkronizasyonu.' },
      { key: 'loop', label: 'Tekrar İzleme / Döngü', score: 9.6, note: 'Final başlangıca kusursuz bağlanarak otomatik replay yaratıyor.' },
    ],
    retentionCurve: [
      { second: 0, retention: 100 },
      { second: 3, retention: 88 },
      { second: 7, retention: 85 },
      { second: 14, retention: 86 },
      { second: 22, retention: 88 },
      { second: 30, retention: 91 },
    ],
    strengths: [
      'İlk yarım saniyede durdurucu kanca ve yüksek enerji.',
      'Tekrar izlemeyi tetikleyen pürüzsüz döngü kurgusu.',
      'Yorum ve arkadaşla paylaşma dürtüsü çok yüksek.',
      'Mobil dikey formatta profesyonel yayın kalitesi.',
    ],
    weaknesses: [
      'Hemen hemen kusursuz — sadece açıklama metninde kısa bir anahtar kelime eklenebilir.',
    ],
    timestampedFixes: [
      { time: 'Yayın Öncesi', title: 'Kapak Karesini Seç', impact: 'dusuk', action: 'En yüksek kontrastlı ve merak uyandıran kareyi YouTube mobil uygulamasından thumbnail seç.' },
    ],
    suggestedTitles: [
      'Bunu daha önce nasıl fark etmedik?! 🤯 #shorts',
      'İzleyen herkes ikinci kez izliyor!',
      'Sonu gerçekten beklenmedikti... #keşfet',
    ],
    suggestedHashtags: ['#shorts', '#viral', '#keşfet', '#trending', '#efsane'],
    deepNotes: {
      algorithmFit: 'Çok yüksek Viewed vs Swiped (%88/%12) ve replay oranı sayesinde uluslararası önerilenlere bile çıkabilir.',
      viewerPsychology: 'Hem merak hem duygusal tatmin yüksek olduğu için doğal paylaşım ve yorum patlaması üretir.',
      formatCheck: 'Kusursuz 9:16 oran, canlı dinamik aralık ve net safe-zone yerleşimi.',
      bestPostStrategy: 'Yayınladıktan hemen sonra aynı serinin 2. bölümünü hazırlamaya başla ve yorumlara seri yanıt ver!',
    },
  },
};
