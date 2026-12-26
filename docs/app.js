import { Rating, reviewCard, retrievability } from './fsrs.js';
import {
  DAILY_NEW_LIMIT, BONUS_NEW_STEP, newToday, reviewsToday, areaHealth, intervalMultiplier,
} from './adapt.js';
import {
  CEFR_LEVELS, CEFR_META, defaultLevelProfile, normalizeLevelProfile, setStartingLevel,
  recentAccuracy, updateLevelProfile, createPlacementSession, nextPlacementItem,
  answerPlacement, computeLevelStats, computeTopicStats, sortTopics, pickNextCard,
  indexToCefr, cefrToIndex, isCardSolid,
} from './level.js';
import {
  TRANSLATE_P, TRANSLATE_MIN_REPS, gradeCloze, translationTask, gradeTranslation, progressiveHint,
} from './translate.js';
import {
  BADGES, defaultFunState, normalizeFunState, currentStreak, todayXpValue, recordFunOutcome,
} from './fun.js';
import {
  COMPANIONS, COMPANION_LIST, STORY_CHAPTERS, isStoryCard, pickCompanionForCard,
  teachingLineForCard, reactionLine, computeStoryProgress, findChapterByCategory, getChapterForCard,
} from './companions.js';
import {
  AMBIENT_MODES, suggestAmbientForCard, createAmbientEngine,
} from './ambient.js';
import { decodeCards } from './cards_codec.js';

const APP_VERSION = '3.2';
const STATE_KEY = 'deutsch_fsrs_state_v1';
const PREFS_KEY = 'deutsch_prefs_v2';
const BONUS_KEY = 'deutsch_bonus_new_v1';
const REVIEW_LOG_CAP = 800;

let allCards = [];
let topicsMeta = [];
let topicsById = new Map();
let cardById = new Map();
let state = loadState();
let prefs = loadPrefs();
let current = null;
let answered = false;
let usedHint = false;
let hintStep = 0;
let autoNextTimer = null;
let showingDone = false;
let tmode = null;
let pendingWrong = null;
let deferredInstallPrompt = null;

// Active view, storybook chapter session & filters
let activeTab = 'practice';
let topicFilter = 'ALL';
let subtopicFilter = 'ALL';
let topicCefrChip = 'ALL';
let expandedTopics = new Set();
let storyChaptersOpen = false;
let activeCompanion = COMPANIONS.honig;
let companionTipCursor = 0;
let selectedMapChapterIdx = 0;
let ambientDrawerOpen = false;
let activeStoryChapter = null;
let chapterQueue = [];
let chapterStepIdx = 0;
let storyStageMode = null; // null | 'intro' | 'epilogue'
let stageChapterIdx = 0;
const ambient = createAmbientEngine();

const COMP_SPARKLE = { honig: '🍯', bombonig: '🍬', corazonig: '❤️', coconig: '🥥', gemeinonig: '🌶️' };
const COMP_TOPIC = { honig: 'alltag', bombonig: 'ausdruecke', corazonig: 'grammatik', coconig: 'reisen', gemeinonig: 'grammatik' };

function setCompanion(comp, text, mood = 'idle', roleOverride = null) {
  activeCompanion = comp || COMPANIONS.honig;
  const bar = document.getElementById('companion-bar');
  if (!bar) return;
  bar.style.display = 'flex';
  const img = document.getElementById('companion-avatar');
  if (img) {
    if (img.getAttribute('src') !== activeCompanion.avatar) img.setAttribute('src', activeCompanion.avatar);
    img.alt = activeCompanion.name;
    img.className = `companion-avatar anim-${activeCompanion.id}`;
    if (mood !== 'idle') {
      void img.offsetWidth;
      img.classList.add(`mood-${mood}`);
    }
  }
  const sp = document.getElementById('companion-sparkle');
  if (sp && (mood === 'happy' || mood === 'squish')) {
    sp.textContent = COMP_SPARKLE[activeCompanion.id] || '✨';
    sp.classList.remove('pop');
    void sp.offsetWidth;
    sp.classList.add('pop');
  }
  document.getElementById('companion-name').textContent = activeCompanion.name;
  document.getElementById('companion-role').textContent = roleOverride || activeCompanion.role;
  document.getElementById('companion-text').textContent = text;
}

window.tapCompanion = () => {
  if (!activeCompanion) return;
  const tips = activeCompanion.tips || [];
  const tip = tips[companionTipCursor % tips.length] || '';
  companionTipCursor += 1;
  playSound('ok', 3);
  setCompanion(activeCompanion, tip, 'squish', 'Consejo rápido');
};

function hideStoryStage() {
  storyStageMode = null;
  const stage = document.getElementById('story-stage-card');
  const study = document.getElementById('study-card');
  if (stage) stage.style.display = 'none';
  if (study && !placement) study.style.display = 'block';
}

function exitChapterSession() {
  activeStoryChapter = null;
  chapterQueue = [];
  chapterStepIdx = 0;
  hideStoryStage();
  renderStoryTrailBar();
}

function renderStoryTrailBar() {
  const bar = document.getElementById('story-trail-bar');
  if (!bar) return;
  if (!activeStoryChapter || !chapterQueue.length) {
    bar.classList.remove('show');
    return;
  }
  const total = chapterQueue.length;
  const idx = Math.min(total - 1, Math.max(0, chapterStepIdx));
  const dotsEl = document.getElementById('story-dots');
  if (dotsEl) {
    dotsEl.innerHTML = Array.from({ length: total }, (_, i) => {
      const cls = i < idx ? 'done' : i === idx ? 'now' : '';
      return `<span class="story-dot ${cls}"></span>`;
    }).join('');
  }
  const lbl = document.getElementById('story-trail-label');
  if (lbl) {
    lbl.textContent = `Cap. ${activeStoryChapter.num} · Escena ${idx + 1} de ${total} · ${activeStoryChapter.region}`;
  }
  bar.classList.add('show');
}

window.beginCozyJourney = () => {
  state.level = { ...state.level, calibrated: true };
  saveState();
  const chaps = computeStoryProgress(allCards, state, isCardSolid);
  const firstOpen = chaps.findIndex(c => !c.done);
  selectedMapChapterIdx = firstOpen >= 0 ? firstOpen : 0;
  playSound('page');
  switchTab('journey');
  updateTopChrome();
  showToast('🗺 Toca cualquier parada en el mapa');
};

window.continueCurrentStory = () => {
  openChapterIntro(selectedMapChapterIdx);
};

function openChapterIntro(idx) {
  const safeIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, Number(idx) || 0));
  const ch = STORY_CHAPTERS[safeIdx];
  selectedMapChapterIdx = safeIdx;
  stageChapterIdx = safeIdx;
  storyStageMode = 'intro';
  activeStoryChapter = ch;
  state.level = { ...state.level, calibrated: true };
  saveState();

  if (ambient.getMode() !== 'off' && ch.ambient) {
    window.setAmbientMode(ch.ambient);
  }

  switchTab('practice');
  playSound('page');

  const stage = document.getElementById('story-stage-card');
  const study = document.getElementById('study-card');
  if (study) study.style.display = 'none';
  if (stage) stage.style.display = 'block';

  const comp = COMPANIONS[ch.lead] || COMPANIONS.honig;
  const ambObj = AMBIENT_MODES.find(m => m.id === ch.ambient) || AMBIENT_MODES[3];
  document.getElementById('stage-img')?.setAttribute('src', ch.image);
  document.getElementById('stage-kicker').textContent = `Capítulo ${ch.num} de ${STORY_CHAPTERS.length} · ${ch.region} · ${ch.cefr}`;
  document.getElementById('stage-title').textContent = ch.title.replace(/^Cap\.\s*\d+\s*·\s*/, '');
  document.getElementById('stage-quote').textContent = `«${ch.introDe || ch.region}»`;
  document.getElementById('stage-prose').textContent = ch.introEs || ch.summary;

  const av = document.getElementById('stage-comp-avatar');
  if (av) {
    av.setAttribute('src', comp.avatar);
    av.alt = comp.name;
    av.className = `companion-avatar anim-${comp.id}`;
  }
  document.getElementById('stage-comp-name').textContent = comp.name;
  document.getElementById('stage-comp-role').textContent = comp.role;
  document.getElementById('stage-comp-note').textContent =
    `4 escenas tranquilas te esperan aquí. Lee despacio, disfruta las ilustraciones y escucha el alemán a tu ritmo ${comp.sparkle || ''}`;

  const ambBtnHtml = ambient.getMode() === ch.ambient
    ? `<button type="button" class="pill ambient-on" onclick="toggleAmbientDrawer()">${ambObj.icon} ${esc(ambObj.label)} activo</button>`
    : `<button type="button" class="pill" onclick="activateChapterAmbient('${esc(ch.ambient)}')">${ambObj.icon} Activar ${esc(ambObj.label)}</button>`;

  document.getElementById('stage-actions').innerHTML = `
    <button type="button" class="primary" onclick="launchChapterScenes(${safeIdx})">Comenzar capítulo →</button>
    ${ambBtnHtml}
    <button type="button" onclick="switchTab('journey')">🗺 Volver al mapa</button>
  `;
  updateTopChrome();
}
window.openChapterIntro = openChapterIntro;

window.activateChapterAmbient = (mode) => {
  window.setAmbientMode(mode);
  if (storyStageMode === 'intro') openChapterIntro(stageChapterIdx);
  showToast('🌿 Ambiente y melodía suave activados');
};

window.launchChapterScenes = (idx) => {
  const safeIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, Number(idx) || 0));
  const ch = STORY_CHAPTERS[safeIdx];
  activeStoryChapter = ch;
  selectedMapChapterIdx = safeIdx;
  topicFilter = 'STORY';
  subtopicFilter = ch.category;
  chapterQueue = allCards
    .filter(c => (c.id || '').startsWith(ch.id + '_'))
    .sort((a, b) => a.id.localeCompare(b.id));
  const firstUnseen = chapterQueue.findIndex(c => Number(state.cards?.[c.id]?.reps || 0) === 0);
  chapterStepIdx = firstUnseen >= 0 ? firstUnseen : 0;

  hideStoryStage();
  playSound('page');
  updateTopChrome();
  renderCard(chapterQueue[chapterStepIdx] || pickNext());
};

function showChapterEpilogue(ch) {
  const idx = STORY_CHAPTERS.findIndex(c => c.id === ch.id);
  stageChapterIdx = idx >= 0 ? idx : 0;
  storyStageMode = 'epilogue';
  const nextIdx = stageChapterIdx + 1;
  const nextCh = nextIdx < STORY_CHAPTERS.length ? STORY_CHAPTERS[nextIdx] : null;
  if (nextCh) selectedMapChapterIdx = nextIdx;

  playSound('chapter');
  burstSoftSparkles(34);

  const stage = document.getElementById('story-stage-card');
  const study = document.getElementById('study-card');
  if (study) study.style.display = 'none';
  if (stage) stage.style.display = 'block';

  const comp = COMPANIONS[ch.lead] || COMPANIONS.honig;
  document.getElementById('stage-img')?.setAttribute('src', ch.image);
  document.getElementById('stage-kicker').textContent = `✨ Capítulo ${ch.num} completado · ${ch.region}`;
  document.getElementById('stage-title').textContent = nextCh
    ? '¡Un paso más cerca de los tacos picantes!'
    : '¡Viaje completado junto al Kamin «K-Means»!';
  document.getElementById('stage-quote').textContent = nextCh
    ? `Siguiente parada: ${nextCh.region}`
    : '«Frohe Weihnachten, warme Tacos und viel Ruhe!»';
  document.getElementById('stage-prose').textContent = ch.epilogueEs || ch.summary;

  const av = document.getElementById('stage-comp-avatar');
  if (av) {
    av.setAttribute('src', comp.avatar);
    av.alt = comp.name;
    av.className = `companion-avatar anim-${comp.id} mood-happy`;
  }
  document.getElementById('stage-comp-name').textContent = comp.name;
  document.getElementById('stage-comp-role').textContent = 'Capítulo completado ✨';
  document.getElementById('stage-comp-note').textContent = nextCh
    ? `¡Qué bien lo hiciste! Cuando quieras seguimos caminando hacia ${nextCh.shortTitle}.`
    : '¡Toda la pandilla, Fidelio, Famiro, Rosi y Mr. y Mr. Pflanze celebran contigo!';

  document.getElementById('stage-actions').innerHTML = nextCh
    ? `
      <button type="button" class="primary" onclick="openChapterIntro(${nextIdx})">Seguir hacia: ${esc(nextCh.shortTitle)} →</button>
      <button type="button" onclick="switchTab('journey')">Ver en el mapa 🗺</button>
      <button type="button" class="pill" onclick="launchChapterScenes(${stageChapterIdx})">Repetir capítulo</button>
    `
    : `
      <button type="button" class="primary" onclick="switchTab('journey')">Ver el mapa completo 🗺</button>
      <button type="button" onclick="clearTopicFilter()">Practicar libremente</button>
    `;
  updateTopChrome();
}

window.startStory = (chapterCategory = 'ALL') => {
  if (chapterCategory && chapterCategory !== 'ALL') {
    const ch = findChapterByCategory(chapterCategory);
    if (ch) {
      const idx = STORY_CHAPTERS.findIndex(c => c.id === ch.id);
      if (idx >= 0) {
        openChapterIntro(idx);
        return;
      }
    }
  }
  exitChapterSession();
  topicFilter = 'STORY';
  subtopicFilter = chapterCategory;
  state.level = { ...state.level, calibrated: true };
  saveState();
  switchTab('practice');
  updateTopChrome();
  renderCard(pickNext());
};

window.toggleStoryChapters = () => {
  storyChaptersOpen = !storyChaptersOpen;
  const box = document.getElementById('story-chapters');
  const btn = document.getElementById('btn-story-toggle');
  if (box) box.style.display = storyChaptersOpen ? 'grid' : 'none';
  if (btn) btn.textContent = storyChaptersOpen ? 'Ocultar capítulos ▴' : 'Ver 8 capítulos ▾';
  if (storyChaptersOpen) renderStorySection();
};

// Ambient soundscape drawer, dreamy harp melody toggle & soft living bokeh atmosphere
function renderAmbientControls() {
  const row = document.getElementById('ambient-buttons');
  if (!row) return;
  const cur = ambient.getMode();
  row.innerHTML = AMBIENT_MODES.map((m) => `
    <button type="button" class="ambient-btn ${cur === m.id ? 'active' : ''}" onclick="setAmbientMode('${m.id}')">${m.icon} ${esc(m.label)}</button>
  `).join('');
  const pill = document.getElementById('btn-ambient-pill');
  const activeObj = AMBIENT_MODES.find(m => m.id === cur) || AMBIENT_MODES[0];
  const shortAmbient = { ocean: 'Juist', rain: 'Lluvia', heide: 'Heide', kamin: 'K-Means' };
  if (pill) {
    pill.classList.toggle('ambient-on', cur !== 'off');
    pill.innerHTML = cur === 'off'
      ? '🌿 Calma'
      : `<span class="ambient-live-dot"></span>${activeObj.icon} ${esc(shortAmbient[cur] || activeObj.label)}`;
  }
  const mBtn = document.getElementById('btn-ambient-music');
  if (mBtn) {
    const on = ambient.getMusic();
    mBtn.classList.toggle('active', on);
    mBtn.textContent = on ? '🎵 Melodía suave ✓' : '🎵 Melodía suave';
  }
  const desc = document.getElementById('ambient-desc');
  if (desc) desc.textContent = activeObj.desc;
}

window.toggleAmbientDrawer = () => {
  ambientDrawerOpen = !ambientDrawerOpen;
  document.getElementById('ambient-drawer')?.classList.toggle('open', ambientDrawerOpen);
  renderAmbientControls();
};

window.setAmbientMode = (mode) => {
  ambient.setMode(mode);
  renderAmbientControls();
  startAmbientParticles(mode);
};

window.toggleAmbientMusic = () => {
  const next = !ambient.getMusic();
  ambient.setMusic(next);
  prefs.ambientMusic = next;
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  applyVisualPrefs();
  renderAmbientControls();
  showToast(next ? '🎵 Melodía suave de arpa activada' : 'Solo sonido de naturaleza');
};

window.onAmbientVolume = (val) => {
  ambient.setVolume(Number(val));
};

// Gentle luminous ambient particles (fireflies/petals, soft snow + embers, sunlit mist, calm rain)
let ambAnimId = null;
let ambParticleMode = 'off';
function startAmbientParticles(mode) {
  ambParticleMode = mode;
  const canvas = document.getElementById('ambient-canvas');
  if (!canvas || typeof canvas.getContext !== 'function' || typeof requestAnimationFrame !== 'function') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (ambAnimId && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(ambAnimId);
    ambAnimId = null;
  }
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = window.innerWidth || 400);
  const h = (canvas.height = window.innerHeight || 700);
  ctx.clearRect(0, 0, w, h);
  if (mode === 'off') return;

  const count = mode === 'rain' ? 40 : 28;
  const parts = Array.from({ length: count }, (_, idx) => {
    const isEmber = mode === 'kamin' && idx % 3 === 0;
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: mode === 'rain' ? 1.1 : isEmber ? (2.2 + Math.random() * 2.4) : (2.6 + Math.random() * 4.2),
      vx: mode === 'rain' ? -0.85 : (Math.random() - 0.5) * 0.35,
      vy: mode === 'rain' ? (3.8 + Math.random() * 2.2)
        : isEmber ? (-0.42 - Math.random() * 0.48)
        : mode === 'kamin' ? (0.32 + Math.random() * 0.42)
        : (0.18 + Math.random() * 0.32),
      alpha: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      kind: isEmber ? 'ember' : (idx % 2 === 0 ? 'a' : 'b'),
    };
  });

  function drawGlowOrb(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function step() {
    if (ambParticleMode !== mode) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.phase += 0.014;
      p.x += p.vx + (mode === 'rain' ? 0 : Math.sin(p.phase) * 0.28);
      p.y += p.vy;
      if (p.y > h + 20) { p.y = -14; p.x = Math.random() * w; }
      if (p.y < -20) { p.y = h + 14; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 14;
      if (p.x > w + 20) p.x = -14;

      const shimmer = 0.65 + 0.35 * Math.sin(p.phase * 1.4);
      ctx.save();
      ctx.globalAlpha = p.alpha * shimmer;
      if (mode === 'rain') {
        ctx.strokeStyle = '#8cb4d6';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2.6, p.y + 12);
        ctx.stroke();
      } else if (mode === 'heide') {
        if (p.kind === 'a') {
          drawGlowOrb(p.x, p.y, p.r, 'rgba(235, 195, 110, 0.85)'); // warm honey firefly
        } else {
          ctx.fillStyle = '#b98ec4'; // gentle lilac heather petal
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.r * 1.25, p.r * 0.65, p.phase, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === 'kamin') {
        if (p.kind === 'ember') {
          drawGlowOrb(p.x, p.y, p.r, 'rgba(246, 160, 92, 0.9)'); // rising K-Means ember
        } else {
          drawGlowOrb(p.x, p.y, p.r, 'rgba(248, 245, 238, 0.85)'); // feathered alpine snow
        }
      } else {
        drawGlowOrb(p.x, p.y, p.r, p.kind === 'a' ? 'rgba(143, 196, 200, 0.85)' : 'rgba(245, 224, 168, 0.75)');
      }
      ctx.restore();
    }
    ambAnimId = requestAnimationFrame(step);
  }
  ambAnimId = requestAnimationFrame(step);
}

// Interactive Storybook Map (Viaje Tab)
window.selectMapStop = (idx) => {
  selectedMapChapterIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, Number(idx) || 0));
  playSound('page');
  renderJourneyView();
};

window.enterMapChapter = (idx) => {
  openChapterIntro(idx);
};

function renderJourneyView() {
  const chaps = computeStoryProgress(allCards, state, isCardSolid);
  const doneCount = chaps.filter(c => c.done).length;
  const totalSolid = chaps.reduce((acc, c) => acc + c.solid, 0);
  const totalCards = chaps.reduce((acc, c) => acc + c.total, 0);
  const sub = document.getElementById('map-progress-sub');
  if (sub) {
    sub.textContent = `${doneCount}/${chaps.length} paradas exploradas · ${totalSolid}/${totalCards} escenas · Toca cualquier punto del mapa`;
  }

  const selIdx = Math.max(0, Math.min(chaps.length - 1, selectedMapChapterIdx));
  const sel = chaps[selIdx];

  // Build illustrated living SVG storybook map (Nordsee/Juist -> Oldenburg -> Heide -> Grünau im Almtal)
  const pts = chaps.map(c => ({ x: Math.round(c.mapX * 6), y: Math.round(c.mapY * 4.2), c }));
  const landPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const donePts = pts.slice(0, Math.max(1, doneCount));
  const donePath = donePts.length > 1 ? donePts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ') : '';
  const wrap = document.getElementById('story-map-wrap');
  if (wrap) {
    wrap.innerHTML = `
      <svg class="story-map-svg" viewBox="0 0 600 420" role="img" aria-label="Mapa interactivo de Juist, Oldenburg, la Heide y Grünau im Almtal">
        <defs>
          <linearGradient id="mParchment" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ede4cf"/>
            <stop offset="56%" stop-color="#e3d8bc"/>
            <stop offset="100%" stop-color="#dbe2e6"/>
          </linearGradient>
          <linearGradient id="mSea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7eb3c5"/>
            <stop offset="100%" stop-color="#add1db"/>
          </linearGradient>
          <radialGradient id="honigHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#f7d582" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#f7d582" stop-opacity="0"/>
          </radialGradient>
          <clipPath id="honigClip"><circle cx="${pts[selIdx].x}" cy="${pts[selIdx].y - 26}" r="15"/></clipPath>
        </defs>
        <rect width="600" height="420" fill="url(#mParchment)"/>

        <!-- North Sea (Top-Left) + Juist Island -->
        <path d="M0,0 L285,0 Q255,68 205,105 Q150,145 78,148 L0,160 Z" fill="url(#mSea)"/>
        <g class="map-wave" fill="none" stroke="#eef7fa" stroke-width="2" stroke-linecap="round">
          <path d="M22,42 Q40,36 58,42 M138,24 Q158,18 178,24 M108,98 Q126,92 144,98"/>
          <path d="M28,116 Q46,110 64,116 M184,60 Q200,54 216,60" opacity="0.6"/>
        </g>
        <!-- Soft drifting storybook clouds -->
        <g class="map-cloud" fill="#fffaf0" opacity="0.52">
          <ellipse cx="368" cy="48" rx="28" ry="10"/>
          <ellipse cx="384" cy="44" rx="18" ry="9"/>
          <ellipse cx="520" cy="112" rx="24" ry="8"/>
          <ellipse cx="534" cy="109" rx="14" ry="7"/>
        </g>
        <!-- Car-free Island Juist sandbar -->
        <ellipse cx="96" cy="72" rx="46" ry="13" fill="#f3e2c4" stroke="#c8ad82" stroke-width="1.5" transform="rotate(-8 96 72)"/>
        <text x="96" y="45" text-anchor="middle" font-size="11.5" font-weight="800" fill="#17384d" style="paint-order:stroke;stroke:#cde3ea;stroke-width:3px;stroke-linejoin:round">Insel Juist</text>

        <!-- Winding Hunte / Schlossgarten river through Oldenburg -->
        <path d="M205,105 Q255,152 292,188 Q326,220 278,258" fill="none" stroke="#85b9cb" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
        <!-- Schlossgarten green park trees -->
        <circle cx="322" cy="176" r="18" fill="#89ad7e" opacity="0.65"/>
        <circle cx="305" cy="192" r="14" fill="#6f9766" opacity="0.65"/>
        <text x="272" y="106" text-anchor="middle" font-size="12" font-weight="800" fill="#3a2f22" style="paint-order:stroke;stroke:#ece2ca;stroke-width:3.5px;stroke-linejoin:round">Oldenburg (Oldb)</text>

        <!-- Blooming Purple Heide Hills (Right-Center) -->
        <ellipse cx="430" cy="186" rx="68" ry="30" fill="#b48bc7" opacity="0.34"/>
        <ellipse cx="458" cy="198" rx="46" ry="20" fill="#9d6db8" opacity="0.30"/>
        <text x="442" y="148" text-anchor="middle" font-size="11.5" font-weight="800" fill="#513463" style="paint-order:stroke;stroke:#ece2ca;stroke-width:3.5px;stroke-linejoin:round">Die Heide 🌸</text>

        <!-- Alpine Snowy Region: Grünau im Almtal (South-East) -->
        <polygon points="355,395 415,282 475,395" fill="#c7d5de"/>
        <polygon points="415,282 396,318 415,310 434,318" fill="#ffffff"/>
        <polygon points="428,395 492,268 564,395" fill="#b8c9d4"/>
        <polygon points="492,268 470,312 492,302 515,312" fill="#ffffff"/>
        <!-- Emerald Almsee -->
        <ellipse cx="438" cy="366" rx="42" ry="12" fill="#5aa8a3" opacity="0.85"/>
        <!-- Cozy Cabin with Kamin K-Means Chimney Smoke + Glowing Christmas Tree -->
        <g transform="translate(310, 344)">
          <rect x="4" y="-12" width="5" height="9" rx="1" fill="#6b5c50"/>
          <circle class="map-smoke" cx="7" cy="-16" r="3.4" fill="#f7f2e8"/>
          <circle class="map-smoke-2" cx="9" cy="-18" r="2.8" fill="#f7f2e8"/>
          <rect x="-12" y="0" width="24" height="16" rx="2" fill="#7d5133"/>
          <polygon points="-15,1 0,-11 15,1" fill="#eef4f9"/>
          <rect x="-4" y="5" width="8" height="7" fill="#ffd166"/>
          <polygon points="22,-4 15,14 29,14" fill="#2d5c38"/>
          <circle cx="22" cy="-5" r="3.2" fill="#ffd166"/>
        </g>
        <text x="468" y="402" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1e364a" style="paint-order:stroke;stroke:#dce3e7;stroke-width:3.5px;stroke-linejoin:round">Grünau im Almtal 🎄</text>

        <!-- Storybook Route Path across all 8 chapters -->
        <path d="${landPath}" fill="none" stroke="#8a6c4b" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
        ${donePath ? `<path d="${donePath}" fill="none" stroke="#c99032" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` : ''}

        <!-- Animated Lutzhansa flight path from Oldenburg to Juist -->
        <path id="lutzhansa-arc" d="M258,151 Q180,82 96,72" fill="none" stroke="#2f5f8f" stroke-width="2" stroke-dasharray="3 5" opacity="0.72"/>
        <g font-size="14">
          <text text-anchor="middle" dominant-baseline="central">✈️</text>
          <animateMotion dur="10s" repeatCount="indefinite" rotate="auto">
            <mpath href="#lutzhansa-arc"/>
          </animateMotion>
        </g>

        <!-- Clickable Stop Pins (1..8) -->
        ${pts.map((p, i) => {
          const isSel = i === selIdx;
          const fill = p.c.done ? '#386641' : isSel ? '#23506c' : '#b85c34';
          return `
            <g class="map-pin" onclick="selectMapStop(${i})">
              ${isSel ? `<circle class="map-pin-ring" cx="${p.x}" cy="${p.y}" r="16" fill="none" stroke="#23506c" stroke-width="3"/>` : ''}
              <circle cx="${p.x}" cy="${p.y}" r="${isSel ? 13 : 11}" fill="${fill}" stroke="#fbf8f1" stroke-width="2.5"/>
              <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">${p.c.done ? '✓' : p.c.num}</text>
            </g>`;
        }).join('')}

        <!-- Softly bobbing Honig Traveler Pin above Selected Stop -->
        <g class="map-traveler">
          <circle cx="${pts[selIdx].x}" cy="${pts[selIdx].y - 26}" r="22" fill="url(#honigHalo)"/>
          <circle cx="${pts[selIdx].x}" cy="${pts[selIdx].y - 26}" r="16.5" fill="#fbf8f1" stroke="#d9a145" stroke-width="2.5"/>
          <image href="img/char_honig.webp" x="${pts[selIdx].x - 15}" y="${pts[selIdx].y - 41}" width="30" height="30" clip-path="url(#honigClip)"/>
        </g>
      </svg>
    `;
  }

  const strip = document.getElementById('stop-strip');
  if (strip) {
    strip.innerHTML = chaps.map((ch, i) => `
      <button type="button" class="stop-pill ${i === selIdx ? 'active' : ''} ${ch.done ? 'done' : ''}" onclick="selectMapStop(${i})">
        ${ch.num}. ${esc(ch.shortTitle)}
      </button>
    `).join('');
  }

  const prev = document.getElementById('map-stop-preview');
  if (prev && sel) {
    const ambObj = AMBIENT_MODES.find(m => m.id === sel.ambient) || AMBIENT_MODES[3];
    prev.innerHTML = `
      <div class="stop-preview-grid">
        <img class="stop-preview-img" src="${esc(sel.image)}" alt="${esc(sel.title)}">
        <div>
          <div class="stop-kicker">${esc(sel.region)} · ${esc(sel.cefr)} · con ${esc(sel.companion.name)} ${sel.companion.sparkle || ''}</div>
          <div class="stop-title">${esc(sel.title)}</div>
          <div class="stop-desc">${esc(sel.summary)}</div>
          <div class="progress-bar" style="margin-bottom:10px"><div class="progress-fill" style="width:${sel.progressPct}%"></div></div>
          <div class="actions">
            <button class="primary" onclick="enterMapChapter(${selIdx})">Abrir capítulo → (${sel.solid}/${sel.total})</button>
            <button class="pill" onclick="setAmbientMode('${esc(sel.ambient)}')">${ambObj.icon} ${esc(ambObj.label)}</button>
          </div>
        </div>
      </div>
    `;
  }
}

window.practiceWithCompanion = (compId) => {
  const tid = COMP_TOPIC[compId] || 'alltag';
  const comp = COMPANIONS[compId] || COMPANIONS.honig;
  showToast(`${COMP_SPARKLE[comp.id] || '✨'} ¡Practicando con ${comp.name}!`);
  selectTopic(tid);
};

function renderStorySection() {
  const chaps = computeStoryProgress(allCards, state, isCardSolid);
  const totalSolid = chaps.reduce((acc, c) => acc + c.solid, 0);
  const totalCards = chaps.reduce((acc, c) => acc + c.total, 0);
  const sub = document.getElementById('story-hero-sub');
  if (sub) {
    sub.textContent = `Oldenburg · Heide · Juist · Grünau im Almtal · ${totalSolid}/${totalCards} escenas dominadas`;
  }
  const box = document.getElementById('story-chapters');
  if (!box) return;
  box.innerHTML = chaps.map((ch) => `
    <button type="button" class="story-chap-card ${ch.done ? 'done' : ''}" data-cat="${esc(ch.category)}" onclick="startStory(this.dataset.cat)">
      <img class="story-chap-avatar" src="${esc(ch.companion.avatar)}" alt="${esc(ch.companion.name)}" loading="lazy">
      <div class="story-chap-info">
        <div class="story-chap-title">${esc(ch.title)}</div>
        <div class="story-chap-meta">${esc(ch.cefr)} · con ${esc(ch.companion.name)} · ${ch.solid}/${ch.total}</div>
      </div>
    </button>
  `).join('');
}

// Placement test state
let placement = null;
let placementCurrent = null;
let placementAnswered = false;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_KEY) || '{}') || {};
    if (!raw.cards) raw.cards = {};
    if (!Array.isArray(raw.reviews)) raw.reviews = [];
    raw.level = normalizeLevelProfile(raw.level);
    raw.fun = normalizeFunState(raw.fun);
    return raw;
  } catch {
    return { cards: {}, reviews: [], level: defaultLevelProfile(), fun: defaultFunState() };
  }
}

function saveState() {
  if (!state.cards) state.cards = {};
  if (!Array.isArray(state.reviews)) state.reviews = [];
  state.level = normalizeLevelProfile(state.level);
  state.fun = normalizeFunState(state.fun);
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function loadPrefs() {
  const def = {
    dailyLimit: DAILY_NEW_LIMIT,
    showImages: true,
    soundFx: true,
    ambientMusic: true,
    autoAdvance: false,
    autoAudio: false,
    translateMode: true,
    hardMode: false,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {};
    return { ...def, ...raw };
  } catch {
    return def;
  }
}

window.savePrefs = () => {
  prefs = {
    dailyLimit: Number(document.getElementById('cfg-daily-limit').value) || DAILY_NEW_LIMIT,
    showImages: document.getElementById('cfg-show-images').checked,
    soundFx: document.getElementById('cfg-sound-fx').checked,
    ambientMusic: document.getElementById('cfg-ambient-music') ? document.getElementById('cfg-ambient-music').checked : true,
    autoAdvance: document.getElementById('cfg-auto-advance') ? document.getElementById('cfg-auto-advance').checked : false,
    autoAudio: document.getElementById('cfg-auto-audio').checked,
    translateMode: document.getElementById('cfg-translate-mode').checked,
    hardMode: document.getElementById('cfg-hard-mode').checked,
  };
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  ambient.setMusic(prefs.ambientMusic);
  applyVisualPrefs();
  renderAmbientControls();
  updateTopChrome();
  if (current && !showingDone && !answered && !storyStageMode) renderCard(current);
};

window.toggleVisualChallenge = () => {
  prefs.hardMode = !prefs.hardMode;
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  applyVisualPrefs();
  if (current && !showingDone && !answered && !storyStageMode) renderCard(current);
  showToast(prefs.hardMode ? 'Reto «Solo imagen» activo 🖼' : 'Pista inicial activada');
};

function applyVisualPrefs() {
  document.getElementById('cfg-daily-limit').value = String(prefs.dailyLimit);
  document.getElementById('cfg-show-images').checked = Boolean(prefs.showImages);
  document.getElementById('cfg-sound-fx').checked = Boolean(prefs.soundFx);
  const amEl = document.getElementById('cfg-ambient-music');
  if (amEl) amEl.checked = Boolean(prefs.ambientMusic);
  const aaEl = document.getElementById('cfg-auto-advance');
  if (aaEl) aaEl.checked = Boolean(prefs.autoAdvance);
  document.getElementById('cfg-auto-audio').checked = Boolean(prefs.autoAudio);
  document.getElementById('cfg-translate-mode').checked = Boolean(prefs.translateMode);
  document.getElementById('cfg-hard-mode').checked = Boolean(prefs.hardMode);
  const vmBtn = document.getElementById('btn-visual-mode');
  if (vmBtn) {
    vmBtn.classList.toggle('on', Boolean(prefs.hardMode));
    vmBtn.textContent = prefs.hardMode ? 'Solo imagen ✓' : 'Solo imagen';
  }
}

// Soft warm celesta/harp chimes powered by ambient.js
function playSound(kind, combo = 1) {
  ambient.playChime(kind, combo, Boolean(prefs.soundFx));
}

// Soft floating golden fireflies/petals shimmer for chapter completions & gentle milestones
function burstSoftSparkles(count = 32) {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas || typeof canvas.getContext !== 'function' || typeof requestAnimationFrame !== 'function') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = window.innerWidth || 400);
  const h = (canvas.height = window.innerHeight || 700);
  const colors = ['rgba(246, 209, 118, 0.92)', 'rgba(232, 162, 110, 0.85)', 'rgba(155, 196, 145, 0.85)', 'rgba(197, 163, 207, 0.82)'];
  const pieces = Array.from({ length: count }, () => ({
    x: w * (0.18 + Math.random() * 0.64),
    y: h * (0.36 + Math.random() * 0.25),
    vx: (Math.random() - 0.5) * 1.9,
    vy: -1.1 - Math.random() * 1.8,
    r: 3 + Math.random() * 4.5,
    phase: Math.random() * Math.PI * 2,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 0.95,
  }));
  let frame = 0;
  function tick() {
    frame += 1;
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of pieces) {
      p.phase += 0.06;
      p.x += p.vx + Math.sin(p.phase) * 0.65;
      p.y += p.vy;
      p.vy *= 0.992;
      p.alpha = Math.max(0, 1 - frame / 92);
      if (p.alpha > 0.02) alive = true;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (alive && frame < 95) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, w, h);
  }
  requestAnimationFrame(tick);
}

// Gentle warm burst alias for milestones
function burstConfetti(count = 36) {
  burstSoftSparkles(count);
}

function showXpPop(xp) {
  if (!xp) return;
  const el = document.getElementById('xp-float');
  if (!el) return;
  el.textContent = `+${xp} XP`;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function todayKey(now = Date.now()) { return new Date(now).toDateString(); }
function bonusNewToday(now = Date.now()) {
  try {
    const b = JSON.parse(localStorage.getItem(BONUS_KEY) || 'null');
    return b && b.day === todayKey(now) ? Number(b.extra || 0) : 0;
  } catch { return 0; }
}
function grantBonusNew() {
  localStorage.setItem(BONUS_KEY, JSON.stringify({ day: todayKey(), extra: bonusNewToday() + BONUS_NEW_STEP }));
}
function dailyCap(now = Date.now()) {
  return (Number(prefs.dailyLimit) || DAILY_NEW_LIMIT) + bonusNewToday(now);
}
function newQuotaLeft(now = Date.now()) {
  return dailyCap(now) - newToday(state.cards, state.reviews, now);
}

function clearAutoNext() {
  if (autoNextTimer) {
    clearTimeout(autoNextTimer);
    autoNextTimer = null;
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

// Lightbox for admiring card illustrations
window.openLightbox = () => {
  const imgEl = document.getElementById('hero-img');
  const src = imgEl?.getAttribute('src');
  if (!src) return;
  document.getElementById('lightbox-img').setAttribute('src', src);
  document.getElementById('lightbox-cap').textContent =
    `${document.getElementById('hero-topic-title').textContent} · ${document.getElementById('hero-cefr').textContent}`;
  document.getElementById('lightbox').classList.add('open');
};
window.closeLightbox = () => {
  document.getElementById('lightbox').classList.remove('open');
};

// Theme
function isLightActive() {
  const saved = localStorage.getItem('theme');
  if (saved === 'light') return true;
  if (saved === 'dark') return false;
  return window.matchMedia('(prefers-color-scheme: light)').matches;
}
function applyTheme() {
  const saved = localStorage.getItem('theme');
  const root = document.documentElement;
  if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);
  else root.removeAttribute('data-theme');
  const light = isLightActive();
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) btn.textContent = light ? '☀' : '🌙';
  const metaTheme = document.getElementById('meta-theme-color');
  if (metaTheme) metaTheme.setAttribute('content', light ? '#efe9dc' : '#17161e');
}
window.toggleTheme = () => {
  localStorage.setItem('theme', isLightActive() ? 'dark' : 'light');
  applyTheme();
};
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);

// PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('btn-install');
  if (btn) btn.style.display = 'inline-block';
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  const btn = document.getElementById('btn-install');
  if (btn) btn.style.display = 'none';
});
window.installApp = async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  try { await deferredInstallPrompt.userChoice; } catch {}
  deferredInstallPrompt = null;
  const btn = document.getElementById('btn-install');
  if (btn) btn.style.display = 'none';
};

// Audio TTS (de-DE)
const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
function pickGermanVoice() {
  if (!hasSpeech) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.find(v => /^de(-DE)?$/i.test(v.lang))
    || voices.find(v => /^de/i.test(v.lang))
    || null;
}
function speakGerman(text) {
  if (!hasSpeech || !text) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    u.rate = 0.94;
    const v = pickGermanVoice();
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  } catch {}
}
window.speakCurrent = () => {
  if (!current) return;
  if (tmode) {
    if (answered) speakGerman(tmode.de);
    else showToast('Responde primero para escuchar la frase en alemán');
    return;
  }
  const full = current.sentence.replace('____', current.target);
  if (answered) speakGerman(full);
  else speakGerman(current.sentence.replace('____', ', ... ,'));
};

// Insert German special characters at cursor without closing mobile keyboard
window.insertChar = (ch, inputId = 'cloze-input') => {
  const inp = document.getElementById(inputId);
  if (!inp || inp.disabled) return;
  const start = inp.selectionStart ?? inp.value.length;
  const end = inp.selectionEnd ?? inp.value.length;
  let outChar = ch;
  const startsSentence = current?.sentence?.trim().startsWith('____') || placementCurrent?.item?.sentence?.trim().startsWith('____');
  if (start === 0 && startsSentence && ch !== 'ß') outChar = ch.toUpperCase();
  inp.value = inp.value.slice(0, start) + outChar + inp.value.slice(end);
  const pos = start + outChar.length;
  inp.focus();
  try { inp.setSelectionRange(pos, pos); } catch {}
};

function bootstrapLegacyLevelIfNeeded() {
  if (state.level.calibrated || state.level.samples > 0) return;
  const startedIds = Object.keys(state.cards || {}).filter(id => Number(state.cards[id]?.reps || 0) > 0);
  if (!startedIds.length) return;
  let p = defaultLevelProfile();
  const recentRevs = [...(state.reviews || [])].reverse().slice(-30);
  for (const rv of recentRevs) {
    const c = cardById.get(rv.id);
    if (!c) continue;
    p = updateLevelProfile(p, c.cefr, { ok: Boolean(rv.ok), ratingName: rv.ok ? 'Good' : 'Again' }).profile;
  }
  p.calibrated = true;
  state.level = p;
  saveState();
}

function activeLevelLabel() {
  const lp = state.level;
  if (lp.mode === 'ALL') return 'Todos';
  if (lp.mode === 'auto') return `${indexToCefr(lp.levelIdx)} · Auto`;
  return `${lp.mode} (fijo)`;
}

function currentHealthMap() {
  return areaHealth(state.reviews, id => cardById.get(id)?.topic);
}

function updateTopChrome() {
  const now = Date.now();
  const nt = newToday(state.cards, state.reviews, now);
  const cap = dailyCap(now);
  const rt = reviewsToday(state.reviews, now);
  const activeCefr = state.level.mode === 'auto' ? indexToCefr(state.level.levelIdx) : state.level.mode;
  const st = currentStreak(state.fun, now);
  const txp = todayXpValue(state.fun, now);

  const lvlPill = document.getElementById('btn-level-pill');
  if (lvlPill) lvlPill.textContent = activeCefr === 'ALL' ? 'Todos' : activeCefr;
  document.getElementById('badge-quota').textContent = `${nt}/${cap}`;
  const chapsDone = computeStoryProgress(allCards, state, isCardSolid).filter(c => c.done).length;
  const bj = document.getElementById('badge-journey');
  if (bj) bj.textContent = `${chapsDone}/${STORY_CHAPTERS.length}`;
  document.getElementById('badge-topics').textContent = String(topicsMeta.length || 12);
  document.getElementById('badge-level').textContent = activeCefr === 'ALL' ? '∞' : activeCefr;
  document.getElementById('footer-today').textContent = `Hoy: ${nt}/${cap} nuevas · 🔥 ${st} · ${txp} XP`;
  document.getElementById('footer-level').textContent = `Nivel ${activeLevelLabel()}`;

  const ribbonPct = Math.min(100, Math.round(((nt + Math.min(rt, 10) * 0.2) / Math.max(1, cap)) * 100));
  document.getElementById('daily-ribbon-fill').style.width = `${ribbonPct}%`;

  const comboEl = document.getElementById('combo-badge');
  const combo = state.fun?.combo || 0;
  if (comboEl) {
    if (combo >= 3) {
      comboEl.textContent = combo >= 10 ? `✨ ×${combo} ¡Fluidez total!` : combo >= 5 ? `✨ ×${combo} ¡En calma!` : `✨ ×${combo}`;
      comboEl.classList.add('show');
    } else {
      comboEl.classList.remove('show');
    }
  }

  const showOnboard = !state.level.calibrated && state.level.samples === 0 && Object.keys(state.cards || {}).length === 0 && !placement && !storyStageMode;
  document.getElementById('onboard-card').style.display = showOnboard ? 'block' : 'none';

  renderActiveFilters();
  renderStoryTrailBar();
  updateModalStats();
}

function renderActiveFilters() {
  const bar = document.getElementById('active-filters');
  const chips = [];
  if (activeStoryChapter && !storyStageMode) {
    // Trail bar inside card handles chapter indicator cleanly; keep chip only in free STORY or topic modes
  } else if (topicFilter === 'STORY') {
    chips.push(`<span class="chip" onclick="clearTopicFilter()">Historia · Honig &amp; amigos <span class="chip-clear">×</span></span>`);
  } else if (topicFilter !== 'ALL') {
    const t = topicsById.get(topicFilter);
    chips.push(`<span class="chip" onclick="clearTopicFilter()">Tema: ${esc(t?.title || topicFilter)} <span class="chip-clear">×</span></span>`);
  }
  if (subtopicFilter !== 'ALL' && !activeStoryChapter) {
    chips.push(`<span class="chip" onclick="clearSubtopicFilter()">Subtema: ${esc(subtopicFilter.replace(/^[^·]+·\s*/, ''))} <span class="chip-clear">×</span></span>`);
  }
  if (state.level.mode !== 'auto') {
    const lbl = state.level.mode === 'ALL' ? 'Todos los niveles' : `Solo ${state.level.mode}`;
    chips.push(`<span class="chip" onclick="setLevelMode('auto')">${esc(lbl)} <span class="chip-clear">×</span></span>`);
  }
  bar.innerHTML = chips.join('');
  bar.classList.toggle('show', chips.length > 0 && !placement && !storyStageMode);
}

function clearTopicFilter() {
  exitChapterSession();
  topicFilter = 'ALL';
  subtopicFilter = 'ALL';
  updateTopChrome();
  renderCard(pickNext());
}
window.clearTopicFilter = clearTopicFilter;

function clearSubtopicFilter() {
  exitChapterSession();
  subtopicFilter = 'ALL';
  updateTopChrome();
  renderCard(pickNext());
}
window.clearSubtopicFilter = clearSubtopicFilter;

function switchTab(tab) {
  clearAutoNext();
  flushPending();
  activeTab = tab;
  for (const name of ['practice', 'journey', 'topics', 'level']) {
    document.getElementById(`view-${name}`)?.classList.toggle('active', name === tab);
    document.getElementById(`tab-${name}`)?.classList.toggle('active', name === tab);
  }
  if (tab === 'journey') renderJourneyView();
  if (tab === 'topics') renderTopics();
  if (tab === 'level') renderLevelView();
  if (tab === 'practice' && !placement && !storyStageMode && !current && !showingDone && allCards.length) {
    renderCard(pickNext());
  }
}
window.switchTab = switchTab;

window.pickInitialLevel = (cefr) => {
  exitChapterSession();
  state.level = setStartingLevel(state.level, cefr, true);
  saveState();
  updateTopChrome();
  playSound('ok', 2);
  showToast(`Nivel inicial ${cefr} · Adaptación automática activa`);
  renderCard(pickNext());
};
window.dismissOnboard = () => {
  state.level = { ...state.level, calibrated: true };
  saveState();
  updateTopChrome();
};

// Adaptive Placement Test
window.startPlacement = () => {
  clearAutoNext();
  flushPending();
  exitChapterSession();
  placement = createPlacementSession();
  placementAnswered = false;
  switchTab('practice');
  document.getElementById('onboard-card').style.display = 'none';
  document.getElementById('story-stage-card').style.display = 'none';
  document.getElementById('study-card').style.display = 'none';
  document.getElementById('placement-card').style.display = 'block';
  renderActiveFilters();
  renderPlacementStep();
};

window.cancelPlacement = () => {
  placement = null;
  placementCurrent = null;
  document.getElementById('placement-card').style.display = 'none';
  document.getElementById('study-card').style.display = 'block';
  updateTopChrome();
  renderCard(pickNext());
};

function renderPlacementStep() {
  placementCurrent = nextPlacementItem(placement);
  if (!placementCurrent) {
    finishPlacement();
    return;
  }
  placementAnswered = false;
  const { item } = placementCurrent;
  const qNum = placement.step + 1;
  document.getElementById('pl-progress').textContent = `Test de nivel · Pregunta ${qNum} / 8`;
  document.getElementById('pl-cefr').textContent = item.cefr;
  document.getElementById('pl-bar').style.width = `${Math.round((qNum / 8) * 100)}%`;
  const plSay = qNum === 1
    ? '¡Vamos de expedición por tu alemán! 8 paradas rápidas y calibramos tu nivel.'
    : `Parada ${qNum} (${item.cefr}): ¡sigue así, ya casi tengo tu nivel exacto!`;
  const plComp = document.getElementById('pl-companion-text');
  if (plComp) plComp.textContent = plSay;

  const box = document.getElementById('pl-sentence');
  box.innerHTML = '';
  const parts = item.sentence.split('____');
  box.appendChild(document.createTextNode(parts[0] || ''));
  const inp = document.createElement('input');
  inp.id = 'pl-input';
  inp.className = 'cloze-input';
  inp.style.width = `${Math.max(110, Math.min(240, item.target.length * 13 + 34))}px`;
  inp.autocomplete = 'off';
  inp.autocapitalize = 'none';
  inp.spellcheck = false;
  inp.setAttribute('enterkeyhint', 'go');
  inp.placeholder = '…';
  box.appendChild(inp);
  box.appendChild(document.createTextNode(parts[1] || ''));

  const cue = document.getElementById('pl-cue');
  cue.innerHTML = `<strong>Pista:</strong> ${esc(item.cue)}`;
  document.getElementById('pl-feedback').className = 'feedback';
  document.getElementById('pl-submit').style.display = 'inline-block';
  document.getElementById('pl-skip').style.display = 'inline-block';
  document.getElementById('pl-next').style.display = 'none';
  inp.focus();
}

function showPlacementFeedback(item, ok, exact, msg) {
  placementAnswered = true;
  playSound(ok ? 'ok' : 'wrong', ok ? 2 : 0);
  const inp = document.getElementById('pl-input');
  if (inp) {
    inp.disabled = true;
    inp.classList.add(ok ? (exact ? 'ok' : 'mid') : 'err');
  }
  const fb = document.getElementById('pl-feedback');
  fb.className = 'feedback ' + (ok ? (exact ? 'ok' : 'mid') : 'err');
  document.getElementById('pl-fb-text').textContent = msg;
  document.getElementById('pl-fb-trans').textContent = `ES: ${item.translation}`;
  document.getElementById('pl-submit').style.display = 'none';
  document.getElementById('pl-skip').style.display = 'none';
  const nextBtn = document.getElementById('pl-next');
  nextBtn.textContent = placement.done ? 'Ver mi nivel →' : 'Siguiente';
  nextBtn.style.display = 'inline-block';
}

window.submitPlacement = () => {
  if (!placement || !placementCurrent || placementAnswered) return;
  const inp = document.getElementById('pl-input');
  const ans = (inp?.value || '').trim();
  if (!ans) return;
  const { bankIndex, item } = placementCurrent;
  const g = gradeCloze(ans, item.target);
  placement = answerPlacement(placement, bankIndex, { ok: g.ok, exact: g.kind === 'exact' });
  const msg = g.ok
    ? (g.kind === 'exact' ? `✓ ${item.target}` : `~ ${item.target}`)
    : `✗ ${item.target}`;
  showPlacementFeedback(item, g.ok, g.kind === 'exact', msg);
};

window.skipPlacementItem = () => {
  if (!placement || !placementCurrent || placementAnswered) return;
  const { bankIndex, item } = placementCurrent;
  placement = answerPlacement(placement, bankIndex, { ok: false, exact: false });
  showPlacementFeedback(item, false, false, `Solución: ${item.target}`);
};

window.nextPlacementStep = () => {
  if (!placement) return;
  if (placement.done) finishPlacement();
  else renderPlacementStep();
};

function finishPlacement() {
  const res = placement.result;
  state.level = {
    ...state.level,
    mode: 'auto',
    levelIdx: res.levelIdx,
    score: res.score,
    calibrated: true,
  };
  saveState();
  placement = null;
  placementCurrent = null;
  document.getElementById('placement-card').style.display = 'none';
  document.getElementById('study-card').style.display = 'block';
  updateTopChrome();
  playSound('celebrate');
  burstConfetti(48);
  showToast(`🎉 ¡Nivel calibrado: ${res.cefr}! (${res.correctCount}/${res.total} aciertos)`);
  renderCard(pickNext());
}

function pickNext() {
  const now = Date.now();
  return pickNextCard({
    cards: allCards,
    state,
    levelProfile: state.level,
    topicFilter,
    subtopicFilter,
    curCard: current,
    nowMs: now,
    quotaLeft: newQuotaLeft(now),
    healthMap: currentHealthMap(),
  });
}

function flushPending() {
  if (pendingWrong) {
    const out = pendingWrong;
    pendingWrong = null;
    recordOutcome(out);
  }
}

function renderCard(card) {
  clearAutoNext();
  flushPending();
  hideStoryStage();
  tmode = null;
  hintStep = 0;
  document.getElementById('btn-override').style.display = 'none';
  showingDone = Boolean(card?.done);

  const studyCard = document.getElementById('study-card');
  studyCard.classList.remove('anim-in');
  void studyCard.offsetWidth;
  studyCard.classList.add('anim-in');

  const nextBtn = document.getElementById('btn-next');
  nextBtn.textContent = 'Siguiente →';

  if (showingDone) {
    current = null;
    answered = true;
    playSound('celebrate');
    burstConfetti(55);
    document.getElementById('card-hero').style.display = 'none';
    document.getElementById('c-meta-bar').style.display = 'flex';
    document.getElementById('c-meta').textContent = '🎉 Meta diaria cumplida';
    setCompanion(COMPANIONS.honig, '¡Wunderbar! Toda la pandilla está súper orgullosa de tu constancia hoy.', 'happy', 'Celebración diaria');
    document.getElementById('btn-audio-inline').style.display = 'none';
    document.getElementById('sentence-box').textContent =
      `¡Wunderbar! Aprendiste ${dailyCap()} tarjetas nuevas hoy (${todayXpValue(state.fun)} XP) y completaste todos los repasos.`;
    document.getElementById('cue-box').style.display = 'none';
    document.getElementById('hint-box').innerHTML = '';
    document.getElementById('umlaut-bar').style.display = 'none';
    document.getElementById('feedback').className = 'feedback';
    document.getElementById('btn-submit').style.display = 'none';
    document.getElementById('btn-hint').style.display = 'none';
    document.getElementById('btn-trans').style.display = 'none';
    nextBtn.textContent = `+${BONUS_NEW_STEP} nuevas hoy`;
    nextBtn.style.display = 'inline-block';
    updateTopChrome();
    return;
  }

  current = card;
  answered = false;
  usedHint = false;
  if (!card) return;

  const topicObj = topicsById.get(card.topic) || { title: 'Alemán', image: 'img/topic_alltag.webp' };
  const isTatoeba = card.id.startsWith('t_');

  if (prefs.translateMode && Number(state.cards?.[card.id]?.reps || 0) >= TRANSLATE_MIN_REPS && Math.random() < TRANSLATE_P) {
    tmode = translationTask(card);
  }

  const isStretch = state.level.mode === 'auto' && cefrToIndex(card.cefr) > state.level.levelIdx;
  const comp = pickCompanionForCard(card, { isStretch });
  const teachLine = teachingLineForCard(card, comp, {
    isStretch,
    isTranslation: Boolean(tmode),
    isVisualOnly: Boolean(prefs.hardMode),
  });
  setCompanion(comp, teachLine, comp.id === 'gemeinonig' ? 'squish' : 'idle', isStoryCard(card) ? 'Historia · Viaje' : null);
  if (comp.id === 'gemeinonig' && prefs.soundFx) {
    playSound('trick');
  }

  const heroEl = document.getElementById('card-hero');
  const metaBar = document.getElementById('c-meta-bar');
  const subLabel = tmode
    ? 'Traduce al alemán (ES → DE)'
    : (card.category && !card.category.startsWith('Frases · Tatoeba') ? card.category.replace(/^[^·]+·\s*/, '') : topicObj.de || '');

  const cardImg = card.img || topicObj.image;
  if (prefs.showImages && cardImg) {
    heroEl.style.display = 'block';
    metaBar.style.display = 'none';
    const imgEl = document.getElementById('hero-img');
    if (imgEl.getAttribute('src') !== cardImg) imgEl.setAttribute('src', cardImg);
    imgEl.alt = topicObj.title;
    document.getElementById('hero-topic-title').textContent = topicObj.title;
    document.getElementById('hero-subtopic').textContent = subLabel;
    document.getElementById('hero-cefr').textContent = card.cefr;
    document.getElementById('btn-audio-hero').style.display = hasSpeech ? 'inline-flex' : 'none';
  } else {
    heroEl.style.display = 'none';
    metaBar.style.display = 'flex';
    document.getElementById('c-meta').textContent = `${topicObj.title}${subLabel ? ' · ' + subLabel : ''} · ${card.cefr}`;
    document.getElementById('btn-audio-inline').style.display = hasSpeech ? 'inline-block' : 'none';
  }

  document.getElementById('hint-box').innerHTML = '';
  document.getElementById('feedback').className = 'feedback';
  document.getElementById('umlaut-bar').style.display = 'flex';
  document.getElementById('btn-submit').style.display = 'inline-block';
  document.getElementById('btn-hint').style.display = 'inline-block';
  document.getElementById('btn-trans').style.display = isTatoeba && !prefs.hardMode && !tmode ? 'none' : 'inline-block';
  document.getElementById('btn-next').style.display = 'none';

  const box = document.getElementById('sentence-box');
  box.innerHTML = '';
  const cueEl = document.getElementById('cue-box');

  if (tmode) {
    const promptDiv = document.createElement('div');
    promptDiv.textContent = tmode.es;
    box.appendChild(promptDiv);
    const tinp = document.createElement('input');
    tinp.id = 'cloze-input';
    tinp.className = 'cloze-input full';
    tinp.autocomplete = 'off';
    tinp.autocapitalize = 'none';
    tinp.spellcheck = false;
    tinp.setAttribute('enterkeyhint', 'go');
    tinp.placeholder = 'Escribe la frase en alemán…';
    box.appendChild(tinp);
    cueEl.style.display = 'none';
    document.getElementById('btn-trans').style.display = 'none';
    tinp.focus();
    updateTopChrome();
    return;
  }

  const parts = card.sentence.split('____');
  box.appendChild(document.createTextNode(parts[0] || ''));
  const inp = document.createElement('input');
  inp.id = 'cloze-input';
  inp.className = 'cloze-input';
  const dynWidth = Math.max(115, Math.min(265, (card.target || '').length * 13 + 36));
  inp.style.width = `${dynWidth}px`;
  inp.autocomplete = 'off';
  inp.autocapitalize = 'none';
  inp.spellcheck = false;
  inp.setAttribute('enterkeyhint', 'go');
  inp.placeholder = '…';
  box.appendChild(inp);
  box.appendChild(document.createTextNode(parts[1] || ''));

  if (!prefs.hardMode) {
    const cueText = isTatoeba ? (card.translation || '') : (card.hint || '');
    if (cueText) {
      cueEl.style.display = 'block';
      cueEl.innerHTML = isTatoeba
        ? `<strong>ES:</strong> ${esc(cueText)}`
        : `<strong>Clave:</strong> ${esc(cueText)}`;
    } else {
      cueEl.style.display = 'none';
    }
  } else {
    cueEl.style.display = 'none';
  }

  inp.focus();
  updateTopChrome();
}

window.loadNext = () => {
  clearAutoNext();
  flushPending();
  if (showingDone) {
    grantBonusNew();
    renderCard(pickNext());
    return;
  }
  if (activeStoryChapter && chapterQueue.length) {
    chapterStepIdx += 1;
    if (chapterStepIdx < chapterQueue.length) {
      renderCard(chapterQueue[chapterStepIdx]);
    } else {
      showChapterEpilogue(activeStoryChapter);
    }
    return;
  }
  renderCard(pickNext());
};

window.showHint = () => {
  if (!current || answered) return;
  usedHint = true;
  hintStep += 1;
  const el = document.getElementById('hint-box');
  el.textContent = tmode ? 'Palabra clave: ' : 'Pista: ';
  const sp = document.createElement('span');
  sp.textContent = tmode
    ? (hintStep === 1 ? progressiveHint(current.target, 1) : current.target)
    : progressiveHint(current.target, hintStep);
  el.appendChild(sp);
  setCompanion(COMPANIONS.bombonig, `¡Psst! Aquí tienes una pista dulce: empieza por «${(current.target || '').slice(0, 1)}…»`, 'squish', 'Pista dulce');
  document.getElementById('cloze-input')?.focus();
};

window.showTrans = () => {
  if (!current) return;
  if (!answered && prefs.hardMode) usedHint = true;
  const el = document.getElementById('hint-box');
  el.textContent = 'ES: ';
  const sp = document.createElement('span');
  sp.textContent = current.translation || current.hint;
  el.appendChild(sp);
  setCompanion(COMPANIONS.corazonig, 'Aquí tienes el sentido en español — léelo con calma y siente cómo suena en alemán ❤️', 'squish', 'Traducción amable');
  document.getElementById('cloze-input')?.focus();
};

function recordOutcome(out, card = current) {
  if (!card) return { updated: null, funRes: null };
  const prev = state.cards?.[card.id];
  const h = currentHealthMap().get(card.topic);
  const updated = reviewCard(prev, out.rating, Date.now(), intervalMultiplier(h?.status));
  if (!state.cards) state.cards = {};
  if (!Array.isArray(state.reviews)) state.reviews = [];
  state.cards[card.id] = updated;
  state.reviews.unshift({
    id: card.id,
    topic: card.topic,
    cat: card.category,
    cefr: card.cefr,
    ok: out.ok,
    errType: out.errType,
    ts: Date.now(),
  });
  if (state.reviews.length > REVIEW_LOG_CAP) state.reviews.length = REVIEW_LOG_CAP;

  const prevLevelIdx = state.level.levelIdx;
  const lvlRes = updateLevelProfile(state.level, card.cefr, { ok: out.ok, ratingName: out.ratingName });
  state.level = { ...lvlRes.profile, calibrated: true };

  const solidCount = Object.values(state.cards).filter(isCardSolid).length;
  const isStretch = cefrToIndex(card.cefr) > prevLevelIdx;
  const hadUmlaut = /[äöüß]/i.test(card.target || '');
  const funRes = recordFunOutcome(state.fun, {
    ok: out.ok,
    exact: out.ok && out.errType === 'none',
    isTranslation: Boolean(tmode),
    isStretch,
    topic: card.topic,
    hadUmlaut,
    solidCount,
    levelUp: state.level.mode === 'auto' && lvlRes.changed === 'up',
  });
  state.fun = funRes.fun;
  saveState();

  let celebrated = false;
  if (state.level.mode === 'auto' && lvlRes.changed === 'up') {
    showToast(`🚀 ¡Subiste a nivel ${lvlRes.newLevel}!`);
    celebrated = true;
  } else if (state.level.mode === 'auto' && lvlRes.changed === 'down') {
    showToast(`↘ Ajustado a ${lvlRes.newLevel} para reforzar base`);
  } else if (funRes.newBadges.length) {
    const b = funRes.newBadges[0];
    showToast(`${b.icon} ¡Medalla desbloqueada: ${b.title}!`);
    celebrated = true;
  } else if (funRes.milestoneCombo) {
    showToast(`🔥 ¡Racha de ×${funRes.milestoneCombo} seguidas!`);
    celebrated = true;
  }

  if (celebrated) {
    playSound('celebrate');
    burstConfetti(42);
  }
  return { updated, funRes };
}

function humanReviewHint(updated) {
  if (!updated || !Number.isFinite(updated.stability)) return 'Guardado con calma en tu memoria';
  if (updated.stability >= 2) {
    const d = Math.round(updated.stability);
    return `Próximo repaso suave en ${d} días · guardado`;
  }
  if (updated.stability >= 0.85) return 'Próximo repaso suave mañana · guardado';
  return 'La volveremos a ver pronto para fijarla bien';
}

function showOutcome(out, updated, fbText, funRes = null) {
  answered = true;
  const inp = document.getElementById('cloze-input');
  const isMid = out.ok && out.errType !== 'none' && out.errType !== 'variante';
  if (inp) {
    inp.disabled = true;
    inp.classList.remove('ok', 'mid', 'err');
    inp.classList.add(out.ok ? (isMid ? 'mid' : 'ok') : 'err');
  }
  const fb = document.getElementById('feedback');
  fb.className = 'feedback ' + (out.ok ? (isMid ? 'mid' : 'ok') : 'err');
  const fbTextEl = document.getElementById('fb-text');
  fbTextEl.textContent = fbText;
  if (out.ok && funRes?.praise) {
    const sp = document.createElement('span');
    sp.className = 'fb-praise';
    sp.textContent = `${funRes.praise} +${funRes.xpEarned} XP`;
    fbTextEl.appendChild(sp);
  }
  document.getElementById('fb-trans').textContent = current.translation ? `ES: ${current.translation}` : '';
  document.getElementById('fb-meta').textContent = humanReviewHint(updated);
  document.getElementById('btn-override').style.display = 'none';

  if (out.ok) {
    if (!funRes?.milestoneCombo && !(funRes?.newBadges?.length)) {
      playSound('ok', state.fun?.combo || 1);
    }
    showXpPop(funRes?.xpEarned || 0);
    const reactComp = (state.fun?.combo || 0) >= 5 ? COMPANIONS.bombonig : activeCompanion;
    setCompanion(reactComp, reactionLine(reactComp, {
      ok: true,
      exact: out.errType === 'none',
      errType: out.errType,
      combo: state.fun?.combo || 0,
      target: tmode ? tmode.de : current.target,
      isStory: isStoryCard(current),
    }), 'happy');
  }

  if (prefs.autoAudio && current) {
    speakGerman(current.sentence.replace('____', current.target));
  }

  const nextBtn = document.getElementById('btn-next');
  const isLastChapterScene = activeStoryChapter && chapterQueue.length > 0 && chapterStepIdx >= chapterQueue.length - 1;
  nextBtn.textContent = isLastChapterScene ? 'Terminar capítulo ✨' : 'Siguiente →';

  const exactOk = out.ok && out.errType === 'none';
  document.getElementById('hint-box').innerHTML = '';
  document.getElementById('umlaut-bar').style.display = 'none';
  document.getElementById('btn-submit').style.display = 'none';
  document.getElementById('btn-hint').style.display = 'none';
  document.getElementById('btn-trans').style.display = 'none';
  nextBtn.style.display = 'inline-block';
  if (out.ok && prefs.autoAdvance && !isLastChapterScene) {
    autoNextTimer = setTimeout(() => {
      autoNextTimer = null;
      window.loadNext();
    }, exactOk ? 2200 : 2800);
  }
  updateTopChrome();
}

window.overrideCorrect = () => {
  if (!pendingWrong || !current) return;
  pendingWrong = null;
  const out = {
    ok: true,
    rating: usedHint ? Rating.Hard : Rating.Good,
    ratingName: usedHint ? 'Hard' : 'Good',
    errType: 'variante',
  };
  const { updated, funRes } = recordOutcome(out);
  const fullAns = tmode ? tmode.de : current.target;
  showOutcome(out, updated, `✓ ${fullAns} (tu variante cuenta como correcta)`, funRes);
};

window.submitAnswer = () => {
  if (!current || answered) return;
  const inp = document.getElementById('cloze-input');
  const ans = (inp?.value || '').trim();
  if (!ans) return;

  if (tmode) {
    const g = gradeTranslation(ans, tmode.de);
    if (!g.ok) {
      pendingWrong = { ok: false, rating: Rating.Again, ratingName: 'Again', errType: current.topic };
      answered = true;
      playSound('wrong');
      inp.disabled = true;
      inp.classList.add('err');
      document.getElementById('feedback').className = 'feedback err';
      document.getElementById('fb-text').textContent = `Casi · La forma natural es: ${tmode.de}`;
      document.getElementById('fb-trans').textContent = `Similitud ${Math.round(g.ratio * 100)}% · ¿tu variante también era válida?`;
      document.getElementById('fb-meta').textContent = 'Sin prisa: pulsa «Siguiente →» o «También era correcto ✓».';
      document.getElementById('hint-box').innerHTML = '';
      document.getElementById('umlaut-bar').style.display = 'none';
      document.getElementById('btn-submit').style.display = 'none';
      document.getElementById('btn-hint').style.display = 'none';
      document.getElementById('btn-trans').style.display = 'none';
      document.getElementById('btn-next').style.display = 'inline-block';
      document.getElementById('btn-override').style.display = 'inline-block';
      setCompanion(activeCompanion, reactionLine(activeCompanion, { ok: false, target: tmode.de }), 'comfort');
      if (prefs.autoAudio) speakGerman(tmode.de);
      return;
    }
    const exact = g.kind === 'exact';
    const out = {
      ok: true,
      rating: exact && !usedHint ? Rating.Good : Rating.Hard,
      ratingName: exact && !usedHint ? 'Good' : 'Hard',
      errType: exact ? 'none' : (g.kind === 'umlaut' ? 'umlaut' : 'typo'),
    };
    const fb = exact
      ? `✓ ${tmode.de}`
      : `~ ${tmode.de} (${g.kind === 'umlaut' ? 'ä/ö/ü/ß' : 'pequeño error'})`;
    const { updated, funRes } = recordOutcome(out);
    showOutcome(out, updated, fb, funRes);
    return;
  }

  const g = gradeCloze(ans, current.target);
  if (!g.ok) {
    pendingWrong = { ok: false, rating: Rating.Again, ratingName: 'Again', errType: current.topic };
    answered = true;
    playSound('wrong');
    inp.disabled = true;
    inp.classList.add('err');
    document.getElementById('feedback').className = 'feedback err';
    document.getElementById('fb-text').textContent = `Casi · Aquí va: ${current.target}`;
    document.getElementById('fb-trans').textContent = current.translation ? `ES: ${current.translation}` : '';
    document.getElementById('fb-meta').textContent = '¿Era un sinónimo válido? Puedes marcar «También era correcto ✓».';
    document.getElementById('hint-box').innerHTML = '';
    document.getElementById('umlaut-bar').style.display = 'none';
    document.getElementById('btn-submit').style.display = 'none';
    document.getElementById('btn-hint').style.display = 'none';
    document.getElementById('btn-trans').style.display = 'none';
    document.getElementById('btn-next').style.display = 'inline-block';
    document.getElementById('btn-override').style.display = 'inline-block';
    setCompanion(activeCompanion, reactionLine(activeCompanion, { ok: false, target: current.target }), 'comfort');
    if (prefs.autoAudio) speakGerman(current.sentence.replace('____', current.target));
    return;
  }

  const exact = g.kind === 'exact';
  const out = {
    ok: true,
    rating: exact && !usedHint ? Rating.Good : Rating.Hard,
    ratingName: exact && !usedHint ? 'Good' : 'Hard',
    errType: exact ? 'none' : g.kind,
  };
  const note = g.kind === 'umlaut' ? ' (ä/ö/ü/ß)' : g.kind === 'typo' ? ' (pequeño error tipográfico)' : '';
  const fbText = exact ? `✓ ${current.target}` : `~ ${current.target}${note}`;
  const { updated, funRes } = recordOutcome(out);
  showOutcome(out, updated, fbText, funRes);
};

// TEMAS VIEW
window.setTopicCefrChip = (cefr) => {
  topicCefrChip = cefr;
  document.querySelectorAll('#topic-cefr-chips .cefr-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cefr === cefr);
  });
  renderTopics();
};

function selectTopic(tid, subcat = 'ALL') {
  exitChapterSession();
  topicFilter = tid;
  subtopicFilter = subcat;
  if (topicCefrChip !== 'ALL') {
    state.level = setStartingLevel(state.level, topicCefrChip, false);
    saveState();
  }
  switchTab('practice');
  updateTopChrome();
  renderCard(pickNext());
}
window.selectTopic = selectTopic;

function toggleSubtopics(tid) {
  if (expandedTopics.has(tid)) expandedTopics.delete(tid);
  else expandedTopics.add(tid);
  renderTopics();
}
window.toggleSubtopics = toggleSubtopics;

function renderTopics() {
  renderStorySection();
  const grid = document.getElementById('topics-grid');
  if (!grid || !topicsMeta.length) return;
  const query = (document.getElementById('topic-search')?.value || '').trim().toLowerCase();
  const sortBy = document.getElementById('topic-sort')?.value || 'recommended';
  const healthMap = currentHealthMap();
  const activeIdx = state.level.levelIdx;

  const scopedCards = topicCefrChip === 'ALL'
    ? allCards
    : allCards.filter(c => c.cefr === topicCefrChip);

  let stats = computeTopicStats(scopedCards, topicsMeta, state, Date.now(), activeIdx, healthMap);
  if (topicCefrChip !== 'ALL') stats = stats.filter(t => t.total > 0);
  if (query) {
    stats = stats.filter((t) =>
      t.title.toLowerCase().includes(query)
      || (t.de || '').toLowerCase().includes(query)
      || (t.desc || '').toLowerCase().includes(query)
      || t.subtopics.some(s => s.name.toLowerCase().includes(query))
    );
  }
  stats = sortTopics(stats, sortBy);

  if (!stats.length) {
    grid.innerHTML = `<div class="panel" style="grid-column:1/-1"><p>No hay temas que coincidan con «${esc(query)}» en este nivel.</p></div>`;
    return;
  }

  grid.innerHTML = stats.map((t) => {
    const isSel = topicFilter === t.id;
    const isExp = expandedTopics.has(t.id);
    const hasSub = t.subtopics.length > 1 && t.subtopics.some(s => !s.name.startsWith('Frases · Tatoeba'));
    const healthBadge = t.health.status === 'weak'
      ? `<span class="topic-badge weak">Débil · ${Math.round(t.health.acc * 100)}%</span>`
      : t.health.status === 'strong'
      ? `<span class="topic-badge strong">Fuerte · ${Math.round(t.health.acc * 100)}%</span>`
      : t.due > 0
      ? `<span class="topic-badge due">${t.due} pendientes</span>`
      : '';
    const cefrRange = t.minCefr === t.maxCefr ? t.minCefr : `${t.minCefr}–${t.maxCefr}`;

    const subsHtml = hasSub ? `
      <div class="subtopics-list ${isExp ? 'open' : ''}">
        ${t.subtopics.map(s => `
          <button type="button" class="subtopic-item" data-topic="${esc(t.id)}" data-sub="${esc(s.name)}" onclick="selectTopic(this.dataset.topic, this.dataset.sub)">
            <span>${esc(s.name.replace(/^[^·]+·\s*/, ''))}</span>
            <span style="color:var(--muted);white-space:nowrap">${s.solid}/${s.total}${s.due ? ` · ${s.due} pend.` : ''}</span>
          </button>
        `).join('')}
      </div>` : '';

    return `
      <article class="topic-card ${isSel ? 'selected' : ''}">
        <div class="topic-img-wrap" onclick="selectTopic('${esc(t.id)}')">
          <img src="${esc(t.image)}" alt="${esc(t.title)}" loading="lazy">
          <div class="topic-img-badges">
            <span class="topic-badge">${esc(cefrRange)}</span>
            ${healthBadge}
          </div>
        </div>
        <div class="topic-content">
          <div class="topic-title">${esc(t.title)}</div>
          <div class="topic-de">${esc(t.de)}</div>
          <div class="topic-desc">${esc(t.desc)}</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${t.progressPct}%"></div></div>
          <div class="topic-meta-row">
            <span>${t.solid}/${t.total} dominadas (${t.progressPct}%)</span>
            <span>${t.seen} vistas</span>
          </div>
          <div class="topic-actions">
            <button class="primary" style="flex:1" onclick="selectTopic('${esc(t.id)}')">Practicar</button>
            ${hasSub ? `<button onclick="toggleSubtopics('${esc(t.id)}')">${isExp ? 'Ocultar' : `Subtemas (${t.subtopics.length})`}</button>` : ''}
          </div>
          ${subsHtml}
        </div>
      </article>
    `;
  }).join('');
}
window.renderTopics = renderTopics;

// NIVEL & LOGROS VIEW
function setLevelMode(mode) {
  if (mode === 'auto') {
    state.level = { ...state.level, mode: 'auto', calibrated: true };
    showToast(`Modo adaptativo activo (${indexToCefr(state.level.levelIdx)})`);
  } else if (mode === 'ALL') {
    state.level = { ...state.level, mode: 'ALL', calibrated: true };
    showToast('Todos los niveles mezclados');
  } else {
    state.level = setStartingLevel(state.level, mode, false);
    showToast(`Nivel fijado en ${mode}`);
  }
  saveState();
  updateTopChrome();
  if (activeTab === 'level') renderLevelView();
  else renderCard(pickNext());
}
window.setLevelMode = setLevelMode;

function practiceLevel(cefr) {
  exitChapterSession();
  state.level = setStartingLevel(state.level, cefr, false);
  topicFilter = 'ALL';
  subtopicFilter = 'ALL';
  saveState();
  switchTab('practice');
  updateTopChrome();
  renderCard(pickNext());
}
window.practiceLevel = practiceLevel;

function renderLevelView() {
  const lp = state.level;
  const activeCefr = lp.mode === 'auto' ? indexToCefr(lp.levelIdx) : (lp.mode === 'ALL' ? indexToCefr(lp.levelIdx) : lp.mode);
  const meta = CEFR_META[activeCefr] || CEFR_META.A2;

  document.getElementById('kpi-streak').textContent = `🔥 ${currentStreak(state.fun)}`;
  document.getElementById('kpi-xp').textContent = `⭐ ${state.fun?.xp || 0}`;
  document.getElementById('kpi-combo').textContent = `⚡ ×${state.fun?.bestCombo || 0}`;

  document.getElementById('lvl-code').textContent = activeCefr;
  document.getElementById('lvl-name').textContent = `${meta.name} ${lp.mode === 'auto' ? '(Auto adaptativo)' : lp.mode === 'ALL' ? '(Todos)' : '(Fijo)'}`;
  document.getElementById('lvl-desc').textContent = meta.desc;

  const pct = Math.max(6, Math.min(100, Math.round((lp.score / 4.8) * 100)));
  document.getElementById('lvl-scale-fill').style.width = `${pct}%`;
  const labels = document.getElementById('lvl-scale-labels');
  labels.innerHTML = CEFR_LEVELS.map(l => `<span class="${l === activeCefr ? 'cur' : ''}">${l}</span>`).join('');

  const recAcc = recentAccuracy(lp);
  const accStr = recAcc === null
    ? 'Responde algunas tarjetas o haz el test rápido para calibrar tu ritmo.'
    : `Precisión reciente: ${Math.round(recAcc * 100)}% (${lp.recent.length} últimas respuestas) · Puntuación estimada: ${lp.score.toFixed(2)}/5.0`;
  document.getElementById('lvl-adapt-summary').textContent = accStr;

  document.querySelectorAll('#lvl-mode-chips .cefr-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === lp.mode);
  });

  // Meet the Squad gallery
  const squadGrid = document.getElementById('squad-grid');
  if (squadGrid) {
    squadGrid.innerHTML = COMPANION_LIST.map((c) => `
      <div class="squad-card">
        <img class="squad-avatar anim-${esc(c.id)}" src="${esc(c.avatar)}" alt="${esc(c.name)}" loading="lazy">
        <div class="squad-info">
          <div class="squad-name">${esc(c.name)} ${COMP_SPARKLE[c.id] || ''}</div>
          <div class="squad-origin">${esc(c.origin)} · ${esc(c.role.split(' · ')[0])}</div>
          <div class="squad-bio">${esc(c.bio)}</div>
          <button class="pill" onclick="practiceWithCompanion('${esc(c.id)}')">Practicar con ${esc(c.name)}</button>
        </div>
      </div>
    `).join('');
  }

  // Badges gallery
  const unlockedSet = new Set(state.fun?.badges || []);
  document.getElementById('badges-summary').textContent =
    `${unlockedSet.size} / ${BADGES.length} medallas desbloqueadas.`;
  document.getElementById('badges-grid').innerHTML = BADGES.map((b) => `
    <div class="badge-card ${unlockedSet.has(b.id) ? 'unlocked' : ''}">
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-title">${esc(b.title)}</div>
      <div class="badge-desc">${esc(b.desc)}</div>
    </div>
  `).join('');

  const rows = computeLevelStats(allCards, state);
  document.getElementById('lvl-breakdown').innerHTML = rows.map(r => `
    <div class="level-row">
      <div class="level-row-code ${r.cefr === activeCefr ? 'active' : ''}">${r.cefr}</div>
      <div>
        <div style="font-size:0.86rem;font-weight:700;color:var(--sentence-fg)">${esc(r.name)} <span style="font-weight:500;color:var(--muted)">· ${r.solid}/${r.total} dominadas</span></div>
        <div class="progress-bar" style="margin:5px 0 3px"><div class="progress-fill" style="width:${r.progressPct}%"></div></div>
        <div class="level-row-meta">${r.seen} vistas${r.due ? ` · ${r.due} pendientes` : ''}${r.accPct !== null ? ` · ${r.accPct}% acierto` : ''}</div>
      </div>
      <button class="pill" onclick="practiceLevel('${r.cefr}')">Practicar</button>
    </div>
  `).join('');

  const hm = currentHealthMap();
  const healthItems = topicsMeta
    .map(t => ({ t, h: hm.get(t.id) }))
    .filter(x => x.h && x.h.n >= 4)
    .sort((a, b) => a.h.acc - b.h.acc);

  const hp = document.getElementById('lvl-health-pills');
  if (!healthItems.length) {
    hp.innerHTML = `<span class="pill" style="cursor:default">Aún no hay suficientes repasos repetidos por tema.</span>`;
  } else {
    hp.innerHTML = healthItems.map(({ t, h }) => {
      const cls = h.status === 'weak' ? 'warn' : h.status === 'strong' ? 'ok' : '';
      const tag = h.status === 'weak' ? 'Reforzar' : h.status === 'strong' ? 'Fuerte' : 'Bien';
      return `<button class="pill ${cls}" onclick="selectTopic('${esc(t.id)}')">${esc(t.title)} · ${Math.round(h.acc * 100)}% (${tag})</button>`;
    }).join('');
  }
}

// Settings modal & phone update
function updateModalStats() {
  const el = document.getElementById('cfg-stats');
  if (!el) return;
  const learned = Object.values(state.cards || {}).filter(c => Number(c?.reps || 0) > 0).length;
  const revCount = (state.reviews || []).length;
  el.textContent = `Versión v${APP_VERSION} · ${allCards.length} tarjetas · 99 ilustraciones · ${learned} aprendidas · ${revCount} repasos · ${state.fun?.xp || 0} XP`;
}

window.openSettingsModal = () => {
  document.getElementById('cfg-status').textContent = '';
  applyVisualPrefs();
  updateModalStats();
  document.getElementById('sync-modal').classList.add('open');
};
window.closeSettingsModal = () => {
  document.getElementById('sync-modal').classList.remove('open');
};

async function fetchDeck(forceNetwork = false) {
  const opts = forceNetwork ? { cache: 'no-store' } : {};
  const [cardsRes, topicsRes] = await Promise.all([
    fetch('./cards.json', opts),
    fetch('./topics.json', opts),
  ]);
  allCards = decodeCards(await cardsRes.json());
  topicsMeta = await topicsRes.json();
  topicsById = new Map(topicsMeta.map(t => [t.id, t]));
  cardById = new Map(allCards.map(c => [c.id, c]));
}

window.updateApp = async () => {
  const stEl = document.getElementById('cfg-status');
  if (stEl) stEl.textContent = 'Buscando actualizaciones…';
  try {
    if (swReg) {
      await swReg.update();
      if (swReg.waiting) {
        swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
        if (stEl) stEl.textContent = 'Nueva versión instalada. Recargando…';
        return;
      }
    }
    await fetchDeck(true);
    updateTopChrome();
    if (activeTab === 'topics') renderTopics();
    if (stEl) stEl.textContent = `Al día (v${APP_VERSION}): ${allCards.length} tarjetas y 99 ilustraciones listas.`;
  } catch {
    if (stEl) stEl.textContent = 'Sin conexión (se mantiene tu copia offline local).';
  }
};

window.forceReloadApp = async () => {
  const stEl = document.getElementById('cfg-status');
  if (stEl) stEl.textContent = 'Limpiando caché y recargando…';
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if (swReg) await swReg.update().catch(() => {});
  } catch {}
  location.reload();
};

window.exportProgress = () => {
  const blob = new Blob([JSON.stringify({ state, prefs }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `deutsch_fsrs_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
};

window.importProgress = (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const parsed = JSON.parse(rd.result);
      const importedState = parsed.state || parsed;
      if (importedState && typeof importedState === 'object') {
        state = {
          cards: importedState.cards || {},
          reviews: Array.isArray(importedState.reviews) ? importedState.reviews : [],
          level: normalizeLevelProfile(importedState.level),
          fun: normalizeFunState(importedState.fun),
        };
        saveState();
      }
      if (parsed.prefs) {
        prefs = { ...prefs, ...parsed.prefs };
        localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        applyVisualPrefs();
      }
      updateTopChrome();
      renderCard(pickNext());
      showToast('Copia restaurada ✓');
    } catch {
      showToast('Error al leer el archivo de copia');
    }
  };
  rd.readAsText(f);
};

// Keyboard Enter & Escape handling
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    window.closeLightbox();
    window.closeSettingsModal();
    return;
  }
  if (e.key !== 'Enter') return;
  if (document.getElementById('sync-modal').classList.contains('open')) return;
  if (document.getElementById('lightbox').classList.contains('open')) {
    window.closeLightbox();
    return;
  }
  const tag = document.activeElement?.tagName;
  if (activeTab !== 'practice' || tag === 'SELECT') return;
  e.preventDefault();
  if (placement) {
    if (placementAnswered) window.nextPlacementStep();
    else window.submitPlacement();
    return;
  }
  if (storyStageMode === 'intro') {
    window.launchChapterScenes(stageChapterIdx);
    return;
  }
  if (storyStageMode === 'epilogue') {
    if (stageChapterIdx + 1 < STORY_CHAPTERS.length) window.openChapterIntro(stageChapterIdx + 1);
    else window.switchTab('journey');
    return;
  }
  if (showingDone) return;
  if (answered) window.loadNext();
  else window.submitAnswer();
});

// Service Worker automatic phone updates
let swReg = null;
let swReloading = false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!swReloading) {
      swReloading = true;
      location.reload();
    }
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    swReg = reg;
    reg.update().catch(() => {});
  }).catch(() => {});
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    ambient.pauseIfHidden();
  } else {
    ambient.resumeIfVisible();
    swReg?.update().catch(() => {});
    updateTopChrome();
    if (showingDone && allCards.length) {
      const next = pickNext();
      if (next && !next.done) renderCard(next);
    }
  }
});

// Boot
ambient.setMusic(prefs.ambientMusic);
applyTheme();
applyVisualPrefs();
renderAmbientControls();
await fetchDeck();
bootstrapLegacyLevelIfNeeded();
updateTopChrome();
renderCard(pickNext());
