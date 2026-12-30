/**
 * Client-side video analyzer using <video> + <canvas>.
 * Extracts real metadata, smart keyframes (extra dense in the 0-3s hook window),
 * brightness/contrast metrics, and frame-to-frame motion/cut telemetry.
 */

export function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export async function inspectVideoMetadata(file) {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;
  video.src = url;

  await new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Video okunamadı. Desteklenen bir MP4/WebM/MOV dosyası deneyin.'));
  });

  const width = video.videoWidth || 0;
  const height = video.videoHeight || 0;
  const duration = Number.isFinite(video.duration) ? video.duration : 0;
  const ratio = height > 0 ? width / height : 0;
  const isVertical9x16 = ratio > 0.5 && ratio < 0.62;
  const aspectLabel = isVertical9x16
    ? '9:16 ✓'
    : ratio >= 0.9 && ratio <= 1.1
      ? '1:1 (Kare)'
      : ratio > 1.3
        ? '16:9 (Yatay!)'
        : `${width}:${height}`;

  const bitrateMbps = duration > 0 ? (file.size * 8) / (duration * 1_000_000) : 0;

  return {
    url,
    video,
    fileName: file.name,
    mimeType: file.type || 'video/mp4',
    sizeBytes: file.size,
    sizeLabel: formatBytes(file.size),
    duration,
    durationLabel: formatDuration(duration),
    width,
    height,
    resolutionLabel: `${width}×${height}`,
    aspectRatio: Number(ratio.toFixed(2)),
    aspectLabel,
    isVertical9x16,
    bitrateMbps: Number(bitrateMbps.toFixed(2)),
  };
}

function seekVideo(video, time) {
  return new Promise((resolve, reject) => {
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('Video karesi okunurken hata oluştu.'));
    };
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    video.currentTime = Math.max(0, Math.min(time, Math.max(0, (video.duration || 0) - 0.05)));
  });
}

function computeImageStats(imgData) {
  const d = imgData.data;
  const len = d.length / 4;
  let lumSum = 0;
  let lumSq = 0;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    lumSum += l;
    lumSq += l * l;
  }
  const mean = lumSum / len;
  const variance = Math.max(0, lumSq / len - mean * mean);
  return { brightness: mean, contrast: Math.sqrt(variance) };
}

function computeFrameDelta(prevData, currData) {
  if (!prevData || !currData || prevData.length !== currData.length) return 0;
  let diffSum = 0;
  const step = 16; // fast sampling
  let count = 0;
  for (let i = 0; i < currData.length; i += step) {
    diffSum +=
      Math.abs(currData[i] - prevData[i]) +
      Math.abs(currData[i + 1] - prevData[i + 1]) +
      Math.abs(currData[i + 2] - prevData[i + 2]);
    count++;
  }
  return count > 0 ? diffSum / (count * 3) : 0; // 0-255
}

export function buildSampleTimestamps(duration, maxFrames = 14) {
  if (duration <= 0.5) return [0];
  const points = new Set([0.05]);
  // Dense sampling in the critical first 3 seconds (Shorts hook!)
  [0.5, 1.2, 2.0, 3.0].forEach((t) => {
    if (t < duration - 0.15) points.add(Number(t.toFixed(2)));
  });

  const remaining = Math.max(2, maxFrames - points.size - 1);
  const bodyStart = Math.min(3.5, duration * 0.2);
  const bodyEnd = Math.max(bodyStart + 0.2, duration - 0.35);
  for (let i = 1; i <= remaining; i++) {
    const t = bodyStart + ((bodyEnd - bodyStart) * i) / (remaining + 1);
    if (t < duration - 0.15) points.add(Number(t.toFixed(2)));
  }

  points.add(Number(Math.max(0.1, duration - 0.25).toFixed(2)));
  return Array.from(points).sort((a, b) => a - b).slice(0, maxFrames);
}

/**
 * Extracts frames as JPEG data URLs and computes motion/pacing telemetry.
 */
export async function extractFramesAndTelemetry(meta, options = {}, onProgress = () => {}) {
  const maxFrames = options.maxFrames || 12;
  const maxDim = options.maxDim || 512;
  const video = meta.video;
  const timestamps = buildSampleTimestamps(meta.duration, maxFrames);

  // Canvas for AI JPEG frames
  const scale = Math.min(1, maxDim / Math.max(meta.width || 1, meta.height || 1));
  const cw = Math.max(120, Math.round((meta.width || 360) * scale));
  const ch = Math.max(120, Math.round((meta.height || 640) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  // Smaller canvas for fast motion/cut detection
  const statCanvas = document.createElement('canvas');
  statCanvas.width = 64;
  statCanvas.height = 64;
  const statCtx = statCanvas.getContext('2d', { willReadFrequently: true });

  const frames = [];
  let prevData = null;
  let totalDelta = 0;
  let hookDelta = 0;
  let hookCount = 0;
  let cutCount = 0;
  let brightnessSum = 0;
  let contrastSum = 0;

  for (let i = 0; i < timestamps.length; i++) {
    const t = timestamps[i];
    await seekVideo(video, t);
    ctx.drawImage(video, 0, 0, cw, ch);
    statCtx.drawImage(video, 0, 0, 64, 64);

    const imgData = statCtx.getImageData(0, 0, 64, 64);
    const stats = computeImageStats(imgData);
    brightnessSum += stats.brightness;
    contrastSum += stats.contrast;

    const delta = prevData ? computeFrameDelta(prevData, imgData.data) : 0;
    if (prevData) {
      totalDelta += delta;
      if (delta > 30) cutCount++;
      if (t <= 3.5) {
        hookDelta += delta;
        hookCount++;
      }
    }
    prevData = new Uint8ClampedArray(imgData.data);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    frames.push({
      time: t,
      timeLabel: `${t.toFixed(1)}s`,
      dataUrl,
      base64: dataUrl.split(',')[1],
      motionDelta: Number(delta.toFixed(1)),
      brightness: Math.round(stats.brightness),
    });

    onProgress(Math.round(((i + 1) / timestamps.length) * 100), `Kareler çıkarılıyor (${i + 1}/${timestamps.length})...`);
  }

  const comparisons = Math.max(1, timestamps.length - 1);
  const avgMotion = totalDelta / comparisons;
  const hookMotion = hookCount > 0 ? hookDelta / hookCount : avgMotion;
  const estimatedCuts = Math.round(cutCount * Math.max(1, meta.duration / Math.max(1, timestamps.length * 1.4)));
  const energyLabel =
    avgMotion >= 28 ? 'Yüksek 🔥' :
    avgMotion >= 15 ? 'Orta ⚡' :
    'Düşük / Statik 🐢';

  return {
    frames,
    telemetry: {
      avgMotion: Number(avgMotion.toFixed(1)),
      hookMotion: Number(hookMotion.toFixed(1)),
      estimatedCuts,
      avgBrightness: Math.round(brightnessSum / Math.max(1, frames.length)),
      avgContrast: Math.round(contrastSum / Math.max(1, frames.length)),
      energyLabel,
      sampledFrameCount: frames.length,
    },
  };
}
