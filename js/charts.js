/**
 * Interactive SVG Retention Curve Chart comparing the uploaded video
 * against a strong YouTube Shorts viral benchmark.
 */

export function renderRetentionChart(container, curveData, durationSeconds = 30) {
  if (!container) return;
  const points = Array.isArray(curveData) && curveData.length >= 2
    ? curveData
    : [
        { second: 0, retention: 100 },
        { second: 3, retention: 65 },
        { second: 10, retention: 48 },
        { second: 20, retention: 36 },
        { second: Math.max(30, Math.round(durationSeconds)), retention: 26 },
      ];

  const maxSec = Math.max(1, ...points.map((p) => Number(p.second) || 0));
  const W = 680;
  const H = 240;
  const pad = { top: 20, right: 20, bottom: 34, left: 44 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;

  const xOf = (sec) => pad.left + (sec / maxSec) * innerW;
  const yOf = (pct) => pad.top + ((100 - Math.max(0, Math.min(100, pct))) / 100) * innerH;

  // Typical viral Shorts benchmark curve
  const benchmark = points.map((p) => {
    const r = p.second / maxSec;
    const val = Math.round(100 - 14 * Math.pow(r, 0.38) - 18 * r);
    return { second: p.second, retention: Math.max(58, Math.min(100, val)) };
  });

  const makePath = (arr) =>
    arr
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.second).toFixed(1)} ${yOf(pt.retention).toFixed(1)}`)
      .join(' ');

  const videoPath = makePath(points);
  const benchPath = makePath(benchmark);
  const areaPath = `${videoPath} L ${xOf(points[points.length - 1].second).toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${xOf(points[0].second).toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`;

  const gridLines = [0, 25, 50, 75, 100]
    .map((pct) => {
      const y = yOf(pct).toFixed(1);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="rgba(255,255,255,0.07)" stroke-dasharray="${pct === 0 ? '0' : '4 4'}"/>
        <text x="${pad.left - 8}" y="${Number(y) + 4}" text-anchor="end" fill="#7c879e" font-size="11">${pct}%</text>
      `;
    })
    .join('');

  const xLabels = points
    .map((p) => {
      const x = xOf(p.second).toFixed(1);
      return `<text x="${x}" y="${H - 10}" text-anchor="middle" fill="#7c879e" font-size="11">${p.second}sn</text>`;
    })
    .join('');

  const dots = points
    .map((p, i) => {
      const cx = xOf(p.second).toFixed(1);
      const cy = yOf(p.retention).toFixed(1);
      return `<circle class="ret-dot" data-idx="${i}" cx="${cx}" cy="${cy}" r="5" fill="#ff2e4c" stroke="#111520" stroke-width="2" style="cursor:pointer"/>`;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tahmini izleyici tutma eğrisi">
      <defs>
        <linearGradient id="retAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ff2e4c" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#ff2e4c" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${xLabels}
      <path d="${areaPath}" fill="url(#retAreaGrad)"/>
      <path d="${benchPath}" fill="none" stroke="#22c55e" stroke-width="2.2" stroke-dasharray="6 5" opacity="0.85"/>
      <path d="${videoPath}" fill="none" stroke="#ff2e4c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}
    </svg>
    <div class="chart-tooltip hidden"></div>
  `;

  const tooltip = container.querySelector('.chart-tooltip');
  container.querySelectorAll('.ret-dot').forEach((dot) => {
    dot.addEventListener('pointerenter', () => {
      const idx = Number(dot.dataset.idx);
      const pt = points[idx];
      const bench = benchmark[idx];
      tooltip.innerHTML = `<strong>${pt.second}. saniye</strong><br/>Bu video: <b>%${pt.retention}</b> • Viral hedef: %${bench.retention}`;
      tooltip.classList.remove('hidden');
      const rect = container.getBoundingClientRect();
      const dotRect = dot.getBoundingClientRect();
      tooltip.style.left = `${Math.min(rect.width - 150, Math.max(8, dotRect.left - rect.left - 55))}px`;
      tooltip.style.top = `${Math.max(4, dotRect.top - rect.top - 52)}px`;
    });
    dot.addEventListener('pointerleave', () => {
      tooltip.classList.add('hidden');
    });
  });
}
