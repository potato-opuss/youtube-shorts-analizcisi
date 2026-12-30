/**
 * Expressive Code-Drawn Human Face (100% procedural SVG + smooth morphing)
 * Reacts smoothly to YouTube Shorts scores from 0 to 100:
 *  - 0–29:  Buruşmuş / tiksinmiş / çok beğenmemiş (wrinkled nose/forehead, pinched brows, deep frown, shake)
 *  - 30–49: Şüpheci / memnuniyetsiz (asymmetrical brows, tight wavy grimace, slight side-eye)
 *  - 50–69: Nötr / düşünceli (relaxed straight/mild mouth, calm eyes)
 *  - 70–79: Keyifli / beğenmiş (lifted brows, warm curved smile, soft blush)
 *  - 80–89: Çok mutlu / heyecanlı (Duchenne smile with teeth, rosy cheeks, eye crinkles)
 *  - 90–100: Efsane / viral (beaming laugh, sparkling eyes, glowing cheeks, animated sparkles!)
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

const KEYFRAMES = [
  {
    score: 0,
    browLY: 41, browRY: 41, browLRot: 18, browRRot: -18, browLCurve: -4, browRCurve: -4,
    eyeOpenL: 0.42, eyeOpenR: 0.42, pupilScale: 0.72, lookX: 0, lookY: 1,
    squint: 1, cheekBlush: 0, foreheadWrinkles: 1, noseWrinkle: 1,
    mouthW: 20, mouthY: 79, mouthCurve: -14, mouthOpen: 4, mouthSkew: -3, teethOpacity: 0.25,
    tongueOpacity: 0, headTilt: -3, headDrop: 2, skinTint: 0.22, glowOpacity: 0,
    sparkleOpacity: 0, sweatOpacity: 0.85, angerOpacity: 0.85, eyeCrinkle: 0.85,
  },
  {
    score: 28,
    browLY: 42, browRY: 43, browLRot: 14, browRRot: -12, browLCurve: -3, browRCurve: -2,
    eyeOpenL: 0.56, eyeOpenR: 0.56, pupilScale: 0.82, lookX: -1, lookY: 0.6,
    squint: 0.75, cheekBlush: 0, foreheadWrinkles: 0.78, noseWrinkle: 0.75,
    mouthW: 20, mouthY: 78, mouthCurve: -10, mouthOpen: 1.5, mouthSkew: -4, teethOpacity: 0.1,
    tongueOpacity: 0, headTilt: -2, headDrop: 1.5, skinTint: 0.12, glowOpacity: 0,
    sparkleOpacity: 0, sweatOpacity: 0.5, angerOpacity: 0.25, eyeCrinkle: 0.55,
  },
  {
    score: 48,
    browLY: 40, browRY: 43, browLRot: 5, browRRot: -11, browLCurve: 1, browRCurve: -2,
    eyeOpenL: 0.8, eyeOpenR: 0.72, pupilScale: 0.92, lookX: 1.5, lookY: 0,
    squint: 0.28, cheekBlush: 0.05, foreheadWrinkles: 0.28, noseWrinkle: 0.18,
    mouthW: 19, mouthY: 76.5, mouthCurve: -4, mouthOpen: 0, mouthSkew: 2.5, teethOpacity: 0,
    tongueOpacity: 0, headTilt: 1.5, headDrop: 0.5, skinTint: 0, glowOpacity: 0,
    sparkleOpacity: 0, sweatOpacity: 0, angerOpacity: 0, eyeCrinkle: 0.12,
  },
  {
    score: 64,
    browLY: 39.5, browRY: 39.5, browLRot: -1, browRRot: 1, browLCurve: 2.5, browRCurve: 2.5,
    eyeOpenL: 0.96, eyeOpenR: 0.96, pupilScale: 1, lookX: 0, lookY: 0,
    squint: 0, cheekBlush: 0.18, foreheadWrinkles: 0, noseWrinkle: 0,
    mouthW: 19, mouthY: 75.5, mouthCurve: 3, mouthOpen: 0, mouthSkew: 0, teethOpacity: 0,
    tongueOpacity: 0, headTilt: 0, headDrop: 0, skinTint: 0, glowOpacity: 0,
    sparkleOpacity: 0, sweatOpacity: 0, angerOpacity: 0, eyeCrinkle: 0,
  },
  {
    score: 76,
    browLY: 37.5, browRY: 37.5, browLRot: -5, browRRot: 5, browLCurve: 5, browRCurve: 5,
    eyeOpenL: 1.04, eyeOpenR: 1.04, pupilScale: 1.08, lookX: 0, lookY: -0.4,
    squint: 0, cheekBlush: 0.45, foreheadWrinkles: 0, noseWrinkle: 0,
    mouthW: 23, mouthY: 74.5, mouthCurve: 9, mouthOpen: 3, mouthSkew: 0, teethOpacity: 0.72,
    tongueOpacity: 0, headTilt: 1.2, headDrop: -0.6, skinTint: 0, glowOpacity: 0.25,
    sparkleOpacity: 0, sweatOpacity: 0, angerOpacity: 0, eyeCrinkle: 0.35,
  },
  {
    score: 88,
    browLY: 35.8, browRY: 35.8, browLRot: -8, browRRot: 8, browLCurve: 7, browRCurve: 7,
    eyeOpenL: 1.08, eyeOpenR: 1.08, pupilScale: 1.15, lookX: 0, lookY: -0.6,
    squint: 0, cheekBlush: 0.72, foreheadWrinkles: 0, noseWrinkle: 0,
    mouthW: 26, mouthY: 74, mouthCurve: 13.5, mouthOpen: 7.5, mouthSkew: 0, teethOpacity: 0.96,
    tongueOpacity: 0.65, headTilt: 1.8, headDrop: -1.4, skinTint: 0, glowOpacity: 0.55,
    sparkleOpacity: 0.55, sweatOpacity: 0, angerOpacity: 0, eyeCrinkle: 0.68,
  },
  {
    score: 100,
    browLY: 34.5, browRY: 34.5, browLRot: -11, browRRot: 11, browLCurve: 8.5, browRCurve: 8.5,
    eyeOpenL: 1.12, eyeOpenR: 1.12, pupilScale: 1.22, lookX: 0, lookY: -0.8,
    squint: 0, cheekBlush: 0.9, foreheadWrinkles: 0, noseWrinkle: 0,
    mouthW: 29, mouthY: 73.5, mouthCurve: 16, mouthOpen: 11, mouthSkew: 0, teethOpacity: 1,
    tongueOpacity: 0.9, headTilt: 0, headDrop: -2.2, skinTint: 0, glowOpacity: 0.85,
    sparkleOpacity: 1, sweatOpacity: 0, angerOpacity: 0, eyeCrinkle: 0.9,
  },
];

function samplePose(score) {
  const s = clamp(score, 0, 100);
  let a = KEYFRAMES[0];
  let b = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (s >= KEYFRAMES[i].score && s <= KEYFRAMES[i + 1].score) {
      a = KEYFRAMES[i];
      b = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = b.score - a.score || 1;
  const t = clamp((s - a.score) / span, 0, 1);
  const out = {};
  for (const key of Object.keys(a)) {
    if (key === 'score') continue;
    out[key] = lerp(a[key], b[key], t);
  }
  return out;
}

export function getMoodMeta(score) {
  if (score === null || score === undefined) {
    return { cls: 'mood-mid', badge: 'Hazır', color: '#9aa4b8', bubble: 'Videonu yükle, bakalım Shorts algoritması sevecek mi...' };
  }
  if (score < 30) {
    return { cls: 'mood-bad', badge: 'Buruştu / Kötü', color: '#ef4444', bubble: 'Öf... bu video izleyiciyi ilk 2 saniyede kaçırır. Yüzüm buruştu!' };
  }
  if (score < 50) {
    return { cls: 'mood-meh', badge: 'Beğenmedi', color: '#f97316', bubble: 'Hmm... pek tatmin etmedi, kanca ve tempo ciddi düzeltme istiyor.' };
  }
  if (score < 70) {
    return { cls: 'mood-mid', badge: 'Orta / Nötr', color: '#eab308', bubble: 'Fena değil ama viral olmak için daha keskin bir kanca lazım.' };
  }
  if (score < 80) {
    return { cls: 'mood-good', badge: 'Keyfi Yerinde!', color: '#22c55e', bubble: 'Güzel iş! Bu tempo ve kurgu izleyiciyi içeride tutar.' };
  }
  if (score < 90) {
    return { cls: 'mood-good', badge: 'Çok Beğendi!', color: '#10b981', bubble: 'Vay canına! Shorts akışında çok güçlü performans gösterir!' };
  }
  return { cls: 'mood-viral', badge: 'Viral Efsane!', color: '#facc15', bubble: 'Harika! Algoritma bunu havada kapar, keyfim tavan yaptı!' };
}

export class ExpressiveFace {
  constructor(containerEl, widgetEl, scorePillEl, moodBadgeEl, bubbleEl) {
    this.container = containerEl;
    this.widget = widgetEl;
    this.scorePill = scorePillEl;
    this.moodBadge = moodBadgeEl;
    this.bubble = bubbleEl;

    this.current = samplePose(64);
    this.target = samplePose(64);
    this.animStart = null;
    this.animFrom = null;
    this.animDuration = 550;

    this.blink = 0; // 0 = open, 1 = closed
    this.cursorLookX = 0;
    this.cursorLookY = 0;
    this.analyzing = false;
    this.idleScore = 64;
    this.rafId = null;

    this.buildSvg();
    this.bindPointerTracking();
    this.scheduleBlink();
    this.startLoop();
    this.renderPose(this.current);
  }

  buildSvg() {
    this.container.innerHTML = `
      <svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tepki veren insan yüzü">
        <defs>
          <radialGradient id="faceSkinGrad" cx="42%" cy="32%" r="72%">
            <stop offset="0%" stop-color="#ffd9bd"/>
            <stop offset="68%" stop-color="#f2b891"/>
            <stop offset="100%" stop-color="#dd9970"/>
          </radialGradient>
          <radialGradient id="faceGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#facc15" stop-opacity="0.6"/>
            <stop offset="100%" stop-color="#facc15" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="cheekGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ff5a7a" stop-opacity="0.8"/>
            <stop offset="100%" stop-color="#ff5a7a" stop-opacity="0"/>
          </radialGradient>
          <clipPath id="mouthClip">
            <path id="fMouthClipPath" d="M 35 74 Q 55 82 75 74 Q 55 84 35 74 Z"/>
          </clipPath>
          <clipPath id="eyeLClip">
            <ellipse id="fEyeLClip" cx="40.5" cy="53" rx="8.5" ry="6.2"/>
          </clipPath>
          <clipPath id="eyeRClip">
            <ellipse id="fEyeRClip" cx="69.5" cy="53" rx="8.5" ry="6.2"/>
          </clipPath>
        </defs>

        <!-- Aura Glow (high score) -->
        <circle id="fGlow" cx="55" cy="56" r="46" fill="url(#faceGlowGrad)" opacity="0"/>

        <!-- Main Head Group -->
        <g id="fHeadGroup" transform="translate(0, 0)">
          <!-- Ears -->
          <ellipse cx="18.5" cy="56" rx="5.5" ry="8.8" fill="#e5a67f" stroke="#a66847" stroke-width="1.2"/>
          <path d="M 18 51.5 Q 20.5 55.5 18 60" fill="none" stroke="#a66847" stroke-width="1.1" stroke-linecap="round"/>
          <ellipse cx="91.5" cy="56" rx="5.5" ry="8.8" fill="#e5a67f" stroke="#a66847" stroke-width="1.2"/>
          <path d="M 92 51.5 Q 89.5 55.5 92 60" fill="none" stroke="#a66847" stroke-width="1.1" stroke-linecap="round"/>

          <!-- Neck & subtle shirt collar -->
          <path d="M 43 88 L 43 102 Q 55 107 67 102 L 67 88 Z" fill="#e1a079"/>
          <path d="M 27 109 Q 36 96 44 97 Q 55 104 66 97 Q 74 96 83 109 Z" fill="#1f2937" stroke="#374151" stroke-width="1"/>

          <!-- Head base -->
          <path d="M 22 49 C 22 25 36 16 55 16 C 74 16 88 25 88 49 C 88 73 73 91.5 55 91.5 C 37 91.5 22 73 22 49 Z"
                fill="url(#faceSkinGrad)" stroke="#a86d4d" stroke-width="1.4"/>

          <!-- Disgust / red tint overlay -->
          <path id="fSkinTint" d="M 22 49 C 22 25 36 16 55 16 C 74 16 88 25 88 49 C 88 73 73 91.5 55 91.5 C 37 91.5 22 73 22 49 Z"
                fill="#88a87e" opacity="0"/>

          <!-- Hair -->
          <path d="M 20 48 C 19 25 33 10 56 10 C 77 10 91 24 90 48 C 87 38 82 32 76 30 C 66 26 60 30 51 27 C 41 24 31 29 24 41 Z"
                fill="#271c19"/>
          <path d="M 33 22 Q 48 16 64 21" fill="none" stroke="#473630" stroke-width="2" stroke-linecap="round" opacity="0.65"/>

          <!-- Forehead wrinkles (frown / disgust) -->
          <g id="fWrinkles" opacity="0" stroke="#9e6243" stroke-linecap="round" fill="none">
            <path d="M 41 31 Q 55 34.5 69 31" stroke-width="1.35"/>
            <path d="M 44 35.5 Q 55 38 66 35.5" stroke-width="1.15"/>
            <path d="M 52 40 L 52.5 46" stroke-width="1.3"/>
            <path d="M 58 40 L 57.5 46" stroke-width="1.3"/>
          </g>

          <!-- Cheeks blush -->
          <ellipse id="fCheekL" cx="31.5" cy="66.5" rx="9" ry="5.5" fill="url(#cheekGrad)" opacity="0"/>
          <ellipse id="fCheekR" cx="78.5" cy="66.5" rx="9" ry="5.5" fill="url(#cheekGrad)" opacity="0"/>

          <!-- Eyebrows -->
          <path id="fBrowL" d="M 31 41 Q 40 38 49 41" fill="none" stroke="#2d201c" stroke-width="3.6" stroke-linecap="round"/>
          <path id="fBrowR" d="M 61 41 Q 70 38 79 41" fill="none" stroke="#2d201c" stroke-width="3.6" stroke-linecap="round"/>

          <!-- Eyes -->
          <g id="fEyeLGroup">
            <ellipse id="fEyeLWhite" cx="40.5" cy="53" rx="8.5" ry="6.2" fill="#fffdfd" stroke="#80503a" stroke-width="1.2"/>
            <g clip-path="url(#eyeLClip)">
              <circle id="fIrisL" cx="40.5" cy="53" r="4.1" fill="#3b2f2f"/>
              <circle id="fPupilL" cx="40.5" cy="53" r="2.1" fill="#111111"/>
              <circle id="fShineL" cx="42.1" cy="51.3" r="1.2" fill="#ffffff"/>
            </g>
            <!-- Happy / squint lower lid curve -->
            <path id="fLidLowL" d="M 32 56.5 Q 40.5 59 49 56.5" fill="none" stroke="#a86d4d" stroke-width="1.2" stroke-linecap="round" opacity="0"/>
            <!-- Side crinkles -->
            <path id="fCrinkleL" d="M 29.5 51 L 26.5 49.5 M 29.5 54 L 26 54.5" stroke="#a86d4d" stroke-width="1.1" stroke-linecap="round" opacity="0"/>
          </g>

          <g id="fEyeRGroup">
            <ellipse id="fEyeRWhite" cx="69.5" cy="53" rx="8.5" ry="6.2" fill="#fffdfd" stroke="#80503a" stroke-width="1.2"/>
            <g clip-path="url(#eyeRClip)">
              <circle id="fIrisR" cx="69.5" cy="53" r="4.1" fill="#3b2f2f"/>
              <circle id="fPupilR" cx="69.5" cy="53" r="2.1" fill="#111111"/>
              <circle id="fShineR" cx="71.1" cy="51.3" r="1.2" fill="#ffffff"/>
            </g>
            <path id="fLidLowR" d="M 61 56.5 Q 69.5 59 78 56.5" fill="none" stroke="#a86d4d" stroke-width="1.2" stroke-linecap="round" opacity="0"/>
            <path id="fCrinkleR" d="M 80.5 51 L 83.5 49.5 M 80.5 54 L 84 54.5" stroke="#a86d4d" stroke-width="1.1" stroke-linecap="round" opacity="0"/>
          </g>

          <!-- Nose + disgust nose bridge wrinkles -->
          <path id="fNoseWrinkle" d="M 49.5 58.5 Q 55 56.5 60.5 58.5 M 51 61 Q 55 59.5 59 61" fill="none" stroke="#a86d4d" stroke-width="1.15" stroke-linecap="round" opacity="0"/>
          <path d="M 55 52 Q 58 62.5 55 64.5 Q 51.5 65.5 50 63.5" fill="none" stroke="#b37452" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M 57.5 63.5 Q 59.8 64.5 60 63" fill="none" stroke="#b37452" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>

          <!-- Mouth with clip for teeth & tongue -->
          <g id="fMouthGroup">
            <path id="fMouthBg" d="M 36 75 Q 55 82 74 75 Z" fill="#6b1d28" stroke="#6b1d28" stroke-width="1.8" stroke-linejoin="round"/>
            <g clip-path="url(#mouthClip)">
              <rect id="fTeeth" x="30" y="65" width="50" height="10" rx="2" fill="#ffffff" opacity="0"/>
              <ellipse id="fTongue" cx="55" cy="83" rx="10" ry="6" fill="#ff6b81" opacity="0"/>
            </g>
            <path id="fMouthLine" d="M 36 75 Q 55 80 74 75" fill="none" stroke="#6b2e26" stroke-width="2.6" stroke-linecap="round"/>
          </g>

          <!-- Sweat drop (bad score) -->
          <g id="fSweat" class="sweat-anim" opacity="0">
            <path d="M 83 34 C 83 34 88 41 88 44 C 88 47 85.8 49 83 49 C 80.2 49 78 47 78 44 C 78 41 83 34 83 34 Z"
                  fill="#67e8f9" stroke="#0891b2" stroke-width="0.9"/>
          </g>

          <!-- Small frustration mark (very bad score) -->
          <g id="fAnger" opacity="0" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" fill="none" transform="translate(18, 22)">
            <path d="M 0 4 Q 4 4 4 0"/>
            <path d="M 9 4 Q 5 4 5 0"/>
            <path d="M 0 7 Q 4 7 4 11"/>
            <path d="M 9 7 Q 5 7 5 11"/>
          </g>
        </g>

        <!-- Sparkles (high / viral score) -->
        <g id="fSparkles" opacity="0" fill="#fde047">
          <path class="sparkle-anim" d="M 14 22 L 16 15 L 18 22 L 25 24 L 18 26 L 16 33 L 14 26 L 7 24 Z"/>
          <path class="sparkle-anim" style="animation-delay:0.45s" d="M 94 20 L 95.8 14 L 97.6 20 L 103 21.8 L 97.6 23.6 L 95.8 29 L 94 23.6 L 88.6 21.8 Z"/>
          <path class="sparkle-anim" style="animation-delay:0.85s" d="M 95 75 L 96.2 71 L 97.4 75 L 101 76.2 L 97.4 77.4 L 96.2 81 L 95 77.4 L 91.4 76.2 Z"/>
        </g>
      </svg>
    `;

    const q = (id) => this.container.querySelector(`#${id}`);
    this.el = {
      glow: q('fGlow'),
      headGroup: q('fHeadGroup'),
      skinTint: q('fSkinTint'),
      wrinkles: q('fWrinkles'),
      cheekL: q('fCheekL'),
      cheekR: q('fCheekR'),
      browL: q('fBrowL'),
      browR: q('fBrowR'),
      eyeLWhite: q('fEyeLWhite'),
      eyeRWhite: q('fEyeRWhite'),
      eyeLClip: q('fEyeLClip'),
      eyeRClip: q('fEyeRClip'),
      irisL: q('fIrisL'),
      irisR: q('fIrisR'),
      pupilL: q('fPupilL'),
      pupilR: q('fPupilR'),
      shineL: q('fShineL'),
      shineR: q('fShineR'),
      lidLowL: q('fLidLowL'),
      lidLowR: q('fLidLowR'),
      crinkleL: q('fCrinkleL'),
      crinkleR: q('fCrinkleR'),
      noseWrinkle: q('fNoseWrinkle'),
      mouthBg: q('fMouthBg'),
      mouthClipPath: q('fMouthClipPath'),
      mouthLine: q('fMouthLine'),
      teeth: q('fTeeth'),
      tongue: q('fTongue'),
      sweat: q('fSweat'),
      anger: q('fAnger'),
      sparkles: q('fSparkles'),
    };
  }

  bindPointerTracking() {
    window.addEventListener('pointermove', (e) => {
      if (this.analyzing) return;
      const rect = this.container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / 360;
      const dy = (e.clientY - cy) / 360;
      this.cursorLookX = clamp(dx, -1, 1) * 2.2;
      this.cursorLookY = clamp(dy, -1, 1) * 1.4;
    }, { passive: true });
  }

  scheduleBlink() {
    const delay = 2200 + Math.random() * 3400;
    this.blinkTimer = setTimeout(() => {
      this.blink = 1;
      setTimeout(() => {
        this.blink = 0;
        this.scheduleBlink();
      }, 125);
    }, delay);
  }

  setAnalyzing(active, text = 'Videoyu kare kare inceliyorum...') {
    this.analyzing = active;
    if (active) {
      this.widget.classList.remove('mood-bad', 'mood-meh', 'mood-mid', 'mood-good', 'mood-viral');
      this.widget.classList.add('mood-analyzing');
      this.moodBadge.textContent = 'İnceliyor';
      this.moodBadge.style.color = '#7dd3fc';
      this.bubble.textContent = text;
      this.scorePill.textContent = '...';
      this.animateToPose({
        ...samplePose(62),
        browLY: 38.5, browRY: 40.5, browLRot: -4, browRRot: 6,
        mouthW: 16, mouthCurve: 0, mouthOpen: 0, eyeOpenL: 1.02, eyeOpenR: 0.92,
      }, 300);
    } else {
      this.widget.classList.remove('mood-analyzing');
    }
  }

  setScore(score, customBubble = null, triggerReaction = true) {
    this.analyzing = false;
    this.widget.classList.remove('mood-bad', 'mood-meh', 'mood-mid', 'mood-good', 'mood-viral', 'mood-analyzing');
    const s = clamp(Math.round(score), 0, 100);
    this.idleScore = s;
    const meta = getMoodMeta(s);

    this.widget.classList.add(meta.cls);
    this.moodBadge.textContent = meta.badge;
    this.moodBadge.style.color = meta.color;
    this.bubble.textContent = customBubble || meta.bubble;
    this.scorePill.textContent = `${s}`;
    this.scorePill.style.background = meta.color;
    this.scorePill.style.color = s >= 50 && s < 70 || s >= 90 ? '#0b0e14' : '#ffffff';

    this.animateToPose(samplePose(s), 520);

    if (triggerReaction) {
      this.container.classList.remove('face-shake', 'face-bounce');
      void this.container.offsetWidth;
      if (s < 40) {
        this.container.classList.add('face-shake');
      } else if (s >= 72) {
        this.container.classList.add('face-bounce');
      }
    }
  }

  animateToPose(targetPose, duration = 500) {
    this.animFrom = { ...this.current };
    this.target = { ...targetPose };
    this.animDuration = duration;
    this.animStart = performance.now();
  }

  startLoop() {
    const tick = (now) => {
      if (this.animStart !== null) {
        const rawT = clamp((now - this.animStart) / this.animDuration, 0, 1);
        const t = easeOutCubic(rawT);
        for (const k of Object.keys(this.target)) {
          this.current[k] = lerp(this.animFrom[k], this.target[k], t);
        }
        if (rawT >= 1) {
          this.animStart = null;
        }
      }

      // Gentle breathing + analyzing scan gaze
      const breathY = Math.sin(now / 950) * 0.7;
      let scanX = this.cursorLookX;
      let scanY = this.cursorLookY;
      if (this.analyzing) {
        scanX = Math.sin(now / 280) * 3.1;
        scanY = Math.cos(now / 520) * 0.7;
      }

      this.renderPose(this.current, breathY, scanX, scanY);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  renderPose(p, breathY = 0, extraLookX = 0, extraLookY = 0) {
    const e = this.el;
    e.headGroup.setAttribute('transform', `translate(0, ${(p.headDrop + breathY).toFixed(2)}) rotate(${p.headTilt.toFixed(2)} 55 62)`);

    // Aura & tint
    e.glow.setAttribute('opacity', p.glowOpacity.toFixed(2));
    e.skinTint.setAttribute('opacity', p.skinTint.toFixed(2));

    // Wrinkles & cheeks
    e.wrinkles.setAttribute('opacity', p.foreheadWrinkles.toFixed(2));
    e.noseWrinkle.setAttribute('opacity', p.noseWrinkle.toFixed(2));
    e.cheekL.setAttribute('opacity', p.cheekBlush.toFixed(2));
    e.cheekR.setAttribute('opacity', p.cheekBlush.toFixed(2));

    // Eyebrows (individually angled & curved)
    const bL = `M 31 ${(p.browLY - p.browLRot * 0.14).toFixed(2)} Q 40.5 ${(p.browLY - p.browLCurve).toFixed(2)} 49 ${(p.browLY + p.browLRot * 0.18).toFixed(2)}`;
    const bR = `M 61 ${(p.browRY + p.browRRot * 0.18).toFixed(2)} Q 69.5 ${(p.browRY - p.browRCurve).toFixed(2)} 79 ${(p.browRY - p.browRRot * 0.14).toFixed(2)}`;
    e.browL.setAttribute('d', bL);
    e.browR.setAttribute('d', bR);

    // Eyes with blink
    const ryL = Math.max(0.7, 6.2 * p.eyeOpenL * (1 - this.blink * 0.92));
    const ryR = Math.max(0.7, 6.2 * p.eyeOpenR * (1 - this.blink * 0.92));
    e.eyeLWhite.setAttribute('ry', ryL.toFixed(2));
    e.eyeRWhite.setAttribute('ry', ryR.toFixed(2));
    e.eyeLClip.setAttribute('ry', ryL.toFixed(2));
    e.eyeRClip.setAttribute('ry', ryR.toFixed(2));

    const lx = clamp(p.lookX + extraLookX, -3.4, 3.4);
    const ly = clamp(p.lookY + extraLookY, -1.8, 1.8);
    e.irisL.setAttribute('cx', (40.5 + lx).toFixed(2));
    e.irisL.setAttribute('cy', (53 + ly).toFixed(2));
    e.irisR.setAttribute('cx', (69.5 + lx).toFixed(2));
    e.irisR.setAttribute('cy', (53 + ly).toFixed(2));
    e.irisL.setAttribute('r', (3.9 * p.pupilScale).toFixed(2));
    e.irisR.setAttribute('r', (3.9 * p.pupilScale).toFixed(2));

    e.pupilL.setAttribute('cx', (40.5 + lx).toFixed(2));
    e.pupilL.setAttribute('cy', (53 + ly).toFixed(2));
    e.pupilR.setAttribute('cx', (69.5 + lx).toFixed(2));
    e.pupilR.setAttribute('cy', (53 + ly).toFixed(2));

    e.shineL.setAttribute('cx', (42.1 + lx * 0.7).toFixed(2));
    e.shineL.setAttribute('cy', (51.3 + ly * 0.7).toFixed(2));
    e.shineR.setAttribute('cx', (71.1 + lx * 0.7).toFixed(2));
    e.shineR.setAttribute('cy', (51.3 + ly * 0.7).toFixed(2));

    e.lidLowL.setAttribute('opacity', (p.squint * 0.7 + p.eyeCrinkle * 0.45).toFixed(2));
    e.lidLowR.setAttribute('opacity', (p.squint * 0.7 + p.eyeCrinkle * 0.45).toFixed(2));
    e.crinkleL.setAttribute('opacity', p.eyeCrinkle.toFixed(2));
    e.crinkleR.setAttribute('opacity', p.eyeCrinkle.toFixed(2));

    // Mouth bezier morphing
    const cx = 55;
    const x1 = cx - p.mouthW;
    const x2 = cx + p.mouthW;
    const y1 = p.mouthY + p.mouthSkew * 0.45 - p.mouthCurve * 0.25;
    const y2 = p.mouthY - p.mouthSkew * 0.45 - p.mouthCurve * 0.25;
    const topCtrlY = p.mouthY + p.mouthCurve * 0.45;
    const botCtrlY = topCtrlY + p.mouthOpen * 1.45;

    const mouthOpenPath = p.mouthOpen > 0.8
      ? `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${cx} ${topCtrlY.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)} Q ${cx} ${botCtrlY.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)} Z`
      : `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${cx} ${(p.mouthY + p.mouthCurve).toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;

    const mouthLinePath = `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${cx} ${topCtrlY.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;

    if (p.mouthOpen > 0.8) {
      e.mouthBg.setAttribute('d', mouthOpenPath);
      e.mouthBg.setAttribute('opacity', '1');
      e.mouthClipPath.setAttribute('d', mouthOpenPath);
      e.mouthLine.setAttribute('d', mouthOpenPath);
      e.mouthLine.setAttribute('stroke-width', '1.8');
      e.teeth.setAttribute('y', (Math.min(y1, y2, topCtrlY) - 1.5).toFixed(2));
      e.teeth.setAttribute('opacity', p.teethOpacity.toFixed(2));
      e.tongue.setAttribute('cy', (botCtrlY - 1.8).toFixed(2));
      e.tongue.setAttribute('opacity', p.tongueOpacity.toFixed(2));
    } else {
      e.mouthBg.setAttribute('opacity', '0');
      e.mouthLine.setAttribute('d', mouthLinePath);
      e.mouthLine.setAttribute('stroke-width', '2.8');
      e.teeth.setAttribute('opacity', '0');
      e.tongue.setAttribute('opacity', '0');
    }

    // Extras
    e.sweat.setAttribute('opacity', p.sweatOpacity.toFixed(2));
    e.anger.setAttribute('opacity', p.angerOpacity.toFixed(2));
    e.sparkles.setAttribute('opacity', p.sparkleOpacity.toFixed(2));
  }
}
