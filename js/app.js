import { ExpressiveFace, getMoodMeta } from './face.js';
import { inspectVideoMetadata, extractFramesAndTelemetry } from './video-analyzer.js';
import { renderRetentionChart } from './charts.js';
import { runAiAnalysis, DEMO_REPORTS } from './ai-client.js';

const STORAGE_SETTINGS = 'ytsa_settings_v1';
const STORAGE_HISTORY = 'ytsa_history_v1';

const DEFAULT_SETTINGS = {
  provider: 'gemini',
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1',
  geminiMode: 'auto',
  strictness: 'realistic',
};

const MODEL_PRESETS = {
  gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  openai: ['gpt-4o-mini', 'gpt-4o', 'google/gemini-2.5-flash'],
};

const $ = (id) => document.getElementById(id);

let state = {
  file: null,
  meta: null,
  frames: null,
  telemetry: null,
  currentReport: null,
  settings: loadSettings(),
  history: loadHistory(),
};

// Initialize Expressive Code-Drawn Face in the top-left corner
const face = new ExpressiveFace(
  $('faceContainer'),
  $('faceWidget'),
  $('faceScorePill'),
  $('faceMoodBadge'),
  $('faceBubble')
);

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(STORAGE_SETTINGS)) || {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(next) {
  state.settings = next;
  localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(next));
  syncApiStatusUI();
}

function loadHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function pushHistory(report, fileName = 'Örnek Video', isDemo = false) {
  if (isDemo) return;
  const entry = {
    id: Date.now(),
    date: new Date().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }),
    fileName,
    score: report.overallScore,
    headline: report.headline,
    report,
  };
  state.history = [entry, ...state.history].slice(0, 20);
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(state.history));
  syncHistoryCount();
}

function syncHistoryCount() {
  $('historyCount').textContent = String(state.history.length);
}

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove('show'), 2800);
}

function scoreColor(score100) {
  if (score100 < 30) return '#ef4444';
  if (score100 < 50) return '#f97316';
  if (score100 < 70) return '#eab308';
  if (score100 < 85) return '#22c55e';
  return '#facc15';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function syncApiStatusUI() {
  const dot = $('apiStatusDot');
  const badge = $('apiProviderBadge');
  const hasKey = Boolean(state.settings.apiKey && state.settings.apiKey.trim());
  const providerLabel = state.settings.provider === 'openai' ? 'OpenAI/Uyumlu' : 'Gemini';

  if (hasKey) {
    dot.classList.add('connected');
    badge.textContent = `${providerLabel} • ${state.settings.model}`;
    badge.style.color = '#86efac';
  } else {
    dot.classList.remove('connected');
    badge.textContent = `${providerLabel} Bağlanmadı`;
    badge.style.color = '';
  }
}

function populateModelSuggestions(provider) {
  const list = $('modelSuggestions');
  list.innerHTML = (MODEL_PRESETS[provider] || [])
    .map((m) => `<option value="${escapeHtml(m)}"></option>`)
    .join('');

  $('cfgBaseUrlWrap').classList.toggle('hidden', provider !== 'openai');
  $('cfgGeminiModeWrap').classList.toggle('hidden', provider !== 'gemini');
  $('cfgKeyHint').textContent =
    provider === 'gemini'
      ? 'Ücretsiz Gemini anahtarı: Google AI Studio (aistudio.google.com)'
      : 'OpenAI veya OpenRouter API anahtarını gir (örn: https://openrouter.ai/api/v1)';
}

function openSettings() {
  const s = state.settings;
  $('cfgProvider').value = s.provider;
  $('cfgApiKey').value = s.apiKey;
  $('cfgModel').value = s.model;
  $('cfgBaseUrl').value = s.baseUrl;
  $('cfgGeminiMode').value = s.geminiMode;
  $('cfgStrictness').value = s.strictness;
  populateModelSuggestions(s.provider);
  $('settingsModal').classList.remove('hidden');
}

function closeSettings() {
  $('settingsModal').classList.add('hidden');
}

function renderFramesStrip(frames) {
  const wrap = $('framesStripWrap');
  const strip = $('framesStrip');
  if (!frames || !frames.length) {
    wrap.classList.add('hidden');
    return;
  }
  $('framesCount').textContent = `${frames.length} kare`;
  strip.innerHTML = frames
    .map(
      (f) => `
      <div class="frame-thumb" title="${f.timeLabel} • Hareket: ${f.motionDelta}">
        <img src="${f.dataUrl}" alt="Kare ${f.timeLabel}" loading="lazy" />
        <span>${f.timeLabel}</span>
      </div>`
    )
    .join('');
  wrap.classList.remove('hidden');
}

async function handleVideoSelected(file) {
  if (!file || !file.type.startsWith('video/')) {
    showToast('Lütfen geçerli bir video dosyası seç (MP4, WebM, MOV).');
    return;
  }
  try {
    if (state.meta?.url) URL.revokeObjectURL(state.meta.url);
    const meta = await inspectVideoMetadata(file);
    state.file = file;
    state.meta = meta;
    state.frames = null;
    state.telemetry = null;

    $('dropzoneEmpty').classList.add('hidden');
    $('videoPreviewWrap').classList.remove('hidden');
    $('videoPreview').src = meta.url;

    $('telemetryGrid').classList.remove('hidden');
    $('teleDuration').textContent = meta.durationLabel;
    $('teleResolution').textContent = meta.resolutionLabel;
    $('teleAspect').textContent = meta.aspectLabel;
    $('teleSize').textContent = meta.sizeLabel;
    $('teleCuts').textContent = 'Hazır';
    $('teleEnergy').textContent = 'Analizde';

    $('btnAnalyze').disabled = false;
    $('framesStripWrap').classList.add('hidden');

    if (meta.duration > 180) {
      showToast('Uyarı: Video 3 dakikadan uzun, Shorts genelde ≤ 60sn olur.');
    } else if (!meta.isVertical9x16) {
      showToast('İpucu: Video tam 9:16 dikey değil, bu puanı düşürebilir.');
    } else {
      showToast('Video yüklendi! Detaylı analizi başlatabilirsin.');
    }
  } catch (err) {
    showToast(err.message || 'Video yüklenemedi.');
  }
}

function setProgress(pct, stepText) {
  const box = $('progressBox');
  box.classList.remove('hidden');
  $('progressPct').textContent = `${Math.round(pct)}%`;
  $('progressStep').textContent = stepText;
  $('progressFill').style.width = `${Math.max(0, Math.min(100, pct))}%`;
}

function hideProgress() {
  $('progressBox').classList.add('hidden');
}

function renderReport(report, options = {}) {
  const { isDemo = false, duration = 30, fileName = '' } = options;
  state.currentReport = report;

  $('reportEmpty').classList.add('hidden');
  $('reportContent').classList.remove('hidden');

  const score100 = Math.max(0, Math.min(100, Math.round(Number(report.overallScore) || 0)));
  const score10 = Number((score100 / 10).toFixed(1));
  const color = scoreColor(score100);

  // Drive the top-left expressive face!
  face.setScore(score100, report.faceReaction || getMoodMeta(score100).bubble, true);
  $('faceTestSlider').value = String(score100);
  $('faceTestVal').textContent = String(score100);

  // Tags & meta
  $('reportVerdictTag').textContent = report.verdictTag || 'ANALİZ';
  $('reportVerdictTag').style.color = color;
  $('reportDemoTag').classList.toggle('hidden', !isDemo);
  $('reportTimestamp').textContent = fileName
    ? `${fileName} • ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
    : new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  // Score ring animation
  const circumference = 2 * Math.PI * 50; // 314.16
  const fg = $('scoreRingFg');
  fg.style.stroke = color;
  fg.style.strokeDashoffset = String(circumference);
  requestAnimationFrame(() => {
    fg.style.strokeDashoffset = String(circumference * (1 - score100 / 100));
  });

  $('scoreOutOfTen').textContent = score10.toFixed(1);
  $('scoreOutOfTen').style.color = color;
  $('scoreOutOfHundred').textContent = String(score100);
  $('reportHeadline').textContent = report.headline || '—';
  $('reportSummary').textContent = report.summary || '—';

  // Predictions
  const p = report.predictions || {};
  $('predExpectedViews').textContent = p.viewsExpected || '—';
  $('predLowViews').textContent = p.viewsLow || '—';
  $('predViralViews').textContent = p.viewsViral || '—';
  $('predAvd').textContent = p.avdPercent !== undefined ? `%${p.avdPercent}` : '—';
  $('predCompletion').textContent = `Tamamlama: ${p.completionRate || '—'}`;
  $('predHookRet').textContent = p.hookRetention3s || '—';
  $('predSwipeAway').textContent = `Kaydırma: ${p.swipeAwayRate || '—'}`;
  $('predViralProb').textContent = p.viralProbability || '—';
  $('predLoop').textContent = `Döngü: ${p.loopStrength || '—'}`;
  $('predictionReasoning').textContent = p.reasoning || '—';

  // Subscores
  const subscores = Array.isArray(report.subscores) ? report.subscores : [];
  $('subscoresGrid').innerHTML = subscores
    .map((s) => {
      const val = Math.max(0, Math.min(10, Number(s.score) || 0));
      const c = scoreColor(val * 10);
      return `
        <div class="subscore-card">
          <div class="subscore-head">
            <span>${escapeHtml(s.label)}</span>
            <span class="subscore-val" style="color:${c}">${val.toFixed(1)}/10</span>
          </div>
          <div class="subscore-bar"><i style="width:${val * 10}%;background:${c}"></i></div>
          <p class="subscore-note">${escapeHtml(s.note)}</p>
        </div>
      `;
    })
    .join('');

  // Retention curve SVG chart
  renderRetentionChart($('retentionChartBox'), report.retentionCurve, duration);

  // Strengths / Weaknesses
  $('strengthsList').innerHTML = (report.strengths || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');
  $('weaknessesList').innerHTML = (report.weaknesses || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  // Timestamped Fixes
  $('fixesList').innerHTML = (report.timestampedFixes || [])
    .map((f) => {
      const imp = String(f.impact || 'orta').toLowerCase();
      const impClass = imp.includes('y') ? 'impact-yuksek' : imp.includes('d') ? 'impact-dusuk' : 'impact-orta';
      const impLabel = imp.includes('y') ? 'Yüksek Etki' : imp.includes('d') ? 'Düşük Etki' : 'Orta Etki';
      return `
        <div class="fix-item">
          <span class="fix-time">${escapeHtml(f.time)}</span>
          <div class="fix-body">
            <div class="fix-head">
              <strong>${escapeHtml(f.title)}</strong>
              <span class="impact-tag ${impClass}">${impLabel}</span>
            </div>
            <p>${escapeHtml(f.action)}</p>
          </div>
        </div>
      `;
    })
    .join('');

  // Titles & Hashtags
  $('titlesList').innerHTML = (report.suggestedTitles || [])
    .map(
      (t) => `
      <div class="title-card">
        <span>${escapeHtml(t)}</span>
        <button class="btn btn-sm btn-ghost btn-copy-text" data-copy="${escapeHtml(t)}" type="button">Kopyala</button>
      </div>`
    )
    .join('');

  $('hashtagsWrap').innerHTML = (report.suggestedHashtags || [])
    .map((tag) => `<button class="hashtag-chip" type="button" data-copy="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`)
    .join('');

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.copy || '');
      showToast('Kopyalandı!');
    });
  });

  // Deep Notes
  const dn = report.deepNotes || {};
  $('deepNotesGrid').innerHTML = `
    <div class="deep-card"><h5>Algoritma Uyumu</h5><p>${escapeHtml(dn.algorithmFit || '—')}</p></div>
    <div class="deep-card"><h5>İzleyici Psikolojisi</h5><p>${escapeHtml(dn.viewerPsychology || '—')}</p></div>
    <div class="deep-card"><h5>Format &amp; Safe Zone</h5><p>${escapeHtml(dn.formatCheck || '—')}</p></div>
    <div class="deep-card"><h5>Yayın Stratejisi</h5><p>${escapeHtml(dn.bestPostStrategy || '—')}</p></div>
  `;

  if (window.innerWidth < 1120) {
    $('reportPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function startAnalysis() {
  if (!state.file || !state.meta) {
    showToast('Önce bir video yükle.');
    return;
  }
  if (!state.settings.apiKey || !state.settings.apiKey.trim()) {
    openSettings();
    showToast('Devam etmek için API anahtarını yapıştır.');
    return;
  }

  const btn = $('btnAnalyze');
  btn.disabled = true;
  btn.querySelector('.btn-analyze-text').textContent = 'Analiz Ediliyor...';
  face.setAnalyzing(true, 'Videonu kare kare ve algoritma gözüyle inceliyorum...');

  try {
    setProgress(5, 'Video kareleri ve tempo verisi çıkarılıyor...');
    const { frames, telemetry } = await extractFramesAndTelemetry(
      state.meta,
      { maxFrames: 12, maxDim: 512 },
      (pct, label) => setProgress(5 + pct * 0.28, label)
    );
    state.frames = frames;
    state.telemetry = telemetry;
    renderFramesStrip(frames);

    $('teleCuts').textContent = `~${telemetry.estimatedCuts} kesme`;
    $('teleEnergy').textContent = telemetry.energyLabel;

    const context = {
      niche: $('inputNiche').value,
      channelSize: $('inputChannelSize').value,
      language: $('inputLang').value,
      title: $('inputTitle').value.trim(),
      notes: $('inputNotes').value.trim(),
    };

    const report = await runAiAnalysis({
      file: state.file,
      meta: state.meta,
      frames,
      telemetry,
      context,
      settings: state.settings,
      onProgress: (pct, msg) => setProgress(pct, msg),
    });

    setProgress(100, 'Tamamlandı!');
    renderReport(report, { isDemo: false, duration: state.meta.duration, fileName: state.meta.fileName });
    pushHistory(report, state.meta.fileName, false);
    showToast(`Analiz tamamlandı! Puan: ${report.scoreOutOfTen}/10 (${report.overallScore}/100)`);
    setTimeout(hideProgress, 1200);
  } catch (err) {
    hideProgress();
    face.setScore(32, 'Bir hata oldu... API anahtarını veya video boyutunu kontrol et!', true);
    showToast(err.message || 'Analiz sırasında bir hata oluştu.');
  } finally {
    btn.disabled = false;
    btn.querySelector('.btn-analyze-text').textContent = 'Detaylı AI Analizini Başlat';
  }
}

function renderHistoryModal() {
  const list = $('historyList');
  if (!state.history.length) {
    list.innerHTML = '<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:18px 0;">Henüz kaydedilmiş analiz yok.</p>';
    return;
  }
  list.innerHTML = state.history
    .map(
      (item, idx) => `
      <div class="history-item" data-hidx="${idx}">
        <div>
          <strong style="display:block;font-size:13px;">${escapeHtml(item.fileName)}</strong>
          <span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(item.headline)} • ${escapeHtml(item.date)}</span>
        </div>
        <span class="history-score" style="color:${scoreColor(item.score)}">${item.score}</span>
      </div>`
    )
    .join('');

  list.querySelectorAll('.history-item').forEach((el) => {
    el.addEventListener('click', () => {
      const item = state.history[Number(el.dataset.hidx)];
      if (item) {
        renderReport(item.report, { isDemo: false, fileName: item.fileName });
        $('historyModal').classList.add('hidden');
      }
    });
  });
}

function loadDemo(key) {
  const demo = DEMO_REPORTS[key];
  if (!demo) return;
  $('demoModal').classList.add('hidden');
  renderReport(demo, { isDemo: true, duration: 30, fileName: `Örnek (${key.toUpperCase()})` });
  showToast(`Örnek rapor yüklendi: ${demo.overallScore}/100`);
}

function buildMarkdownReport(r) {
  const p = r.predictions || {};
  return `# YouTube Shorts Analiz Raporu
- **Puan:** ${r.scoreOutOfTen}/10 (${r.overallScore}/100) — ${r.verdictTag}
- **Özet:** ${r.headline}
- **Değerlendirme:** ${r.summary}

## Tahminler
- Gerçekçi İzlenme: ${p.viewsExpected} (Düşük: ${p.viewsLow} / Viral: ${p.viewsViral})
- Ortalama Tutma (AVD): %${p.avdPercent} | Tamamlama: ${p.completionRate}
- İlk 3sn Kanca Tutma: ${p.hookRetention3s} | Kaydırma: ${p.swipeAwayRate}
- Viral İhtimali: ${p.viralProbability}

## Güçlü Yönler
${(r.strengths || []).map((s) => `- ${s}`).join('\n')}

## Kritik Zayıflıklar
${(r.weaknesses || []).map((w) => `- ${w}`).join('\n')}

## Saniye Saniye Öneriler
${(r.timestampedFixes || []).map((f) => `- **[${f.time}] ${f.title}:** ${f.action}`).join('\n')}

## Önerilen Başlıklar
${(r.suggestedTitles || []).map((t) => `- ${t}`).join('\n')}
`;
}

// Event Bindings
function bindEvents() {
  // Dropzone
  const dz = $('dropzone');
  const input = $('videoInput');
  dz.addEventListener('click', (e) => {
    if (e.target.closest('video') || e.target.closest('#btnChangeVideo')) return;
    input.click();
  });
  $('btnChangeVideo').addEventListener('click', (e) => {
    e.stopPropagation();
    input.value = '';
    input.click();
  });
  input.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) handleVideoSelected(f);
  });
  dz.addEventListener('dragover', (e) => {
    e.preventDefault();
    dz.classList.add('dragover');
  });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    const f = e.dataTransfer?.files?.[0];
    if (f) handleVideoSelected(f);
  });

  // Analyze button
  $('btnAnalyze').addEventListener('click', startAnalysis);

  // Face interactive mood test slider (0-100)
  const slider = $('faceTestSlider');
  slider.addEventListener('input', () => {
    const val = Number(slider.value);
    $('faceTestVal').textContent = String(val);
    face.setScore(val, null, false);
  });
  slider.addEventListener('change', () => {
    const val = Number(slider.value);
    face.setScore(val, null, true);
  });

  // Demo pickers
  $('btnDemoMenu').addEventListener('click', () => $('demoModal').classList.remove('hidden'));
  $('btnCloseDemo').addEventListener('click', () => $('demoModal').classList.add('hidden'));
  document.querySelectorAll('[data-demo]').forEach((btn) => {
    btn.addEventListener('click', () => loadDemo(btn.dataset.demo));
  });

  // Settings modal
  $('btnOpenSettings').addEventListener('click', openSettings);
  $('btnCloseSettings').addEventListener('click', closeSettings);
  $('cfgProvider').addEventListener('change', (e) => {
    const prov = e.target.value;
    populateModelSuggestions(prov);
    $('cfgModel').value = MODEL_PRESETS[prov][0];
  });
  $('btnToggleKey').addEventListener('click', () => {
    const inp = $('cfgApiKey');
    const isPass = inp.type === 'password';
    inp.type = isPass ? 'text' : 'password';
    $('btnToggleKey').textContent = isPass ? 'Gizle' : 'Göster';
  });
  $('btnSaveSettings').addEventListener('click', () => {
    saveSettings({
      provider: $('cfgProvider').value,
      apiKey: $('cfgApiKey').value.trim(),
      model: $('cfgModel').value.trim() || MODEL_PRESETS[$('cfgProvider').value][0],
      baseUrl: $('cfgBaseUrl').value.trim() || 'https://api.openai.com/v1',
      geminiMode: $('cfgGeminiMode').value,
      strictness: $('cfgStrictness').value,
    });
    closeSettings();
    showToast('API ayarları kaydedildi!');
  });
  $('btnClearKey').addEventListener('click', () => {
    $('cfgApiKey').value = '';
    saveSettings({ ...state.settings, apiKey: '' });
    showToast('API anahtarı tarayıcıdan silindi.');
  });

  // History modal
  $('btnHistory').addEventListener('click', () => {
    renderHistoryModal();
    $('historyModal').classList.remove('hidden');
  });
  $('btnCloseHistory').addEventListener('click', () => $('historyModal').classList.add('hidden'));
  $('btnCloseHistory2').addEventListener('click', () => $('historyModal').classList.add('hidden'));
  $('btnClearHistory').addEventListener('click', () => {
    state.history = [];
    localStorage.removeItem(STORAGE_HISTORY);
    syncHistoryCount();
    renderHistoryModal();
    showToast('Geçmiş temizlendi.');
  });

  // Export
  $('btnCopyReport').addEventListener('click', () => {
    if (!state.currentReport) return;
    navigator.clipboard?.writeText(buildMarkdownReport(state.currentReport));
    showToast('Rapor Markdown olarak kopyalandı!');
  });
  $('btnExportJson').addEventListener('click', () => {
    if (!state.currentReport) return;
    const blob = new Blob([JSON.stringify(state.currentReport, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `shorts-analiz-${state.currentReport.overallScore}.json`;
    a.click();
    showToast('JSON indirildi.');
  });

  // Close modals on backdrop click
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.add('hidden');
    });
  });
}

// Init
syncApiStatusUI();
syncHistoryCount();
bindEvents();
