// Pure Adaptive CEFR Level Engine, Placement Test, Topic Analytics & Smart Card Picker.
// No DOM / no globals — fully unit-tested in Node.

import { retrievability } from './fsrs.js';
import { BOOSTER_R } from './adapt.js';

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const CEFR_INDEX = { A1: 0, A2: 1, B1: 2, B2: 3, C1: 4 };
export const CEFR_META = {
  A1: { name: 'Principiante', desc: 'Bases esenciales, presente, artículos y frases cotidianas' },
  A2: { name: 'Elemental', desc: 'Pasado (Perfekt), rutinas, compras, viajes y diálogos' },
  B1: { name: 'Intermedio', desc: 'Subordinadas, trabajo, opiniones y conversación fluida' },
  B2: { name: 'Intermedio alto', desc: 'Konjunktiv II, pasiva, estilo profesional y matices' },
  C1: { name: 'Avanzado', desc: 'Expresión precisa, registro culto y vocabulario complejo' },
};

export const SOLID_STABILITY = 1.5;
const HYSTERESIS_DOWN = 0.18;
const RECENT_CAP = 16;

export function cefrToIndex(cefr) {
  return cefr in CEFR_INDEX ? CEFR_INDEX[cefr] : 1;
}

export function indexToCefr(idx) {
  return CEFR_LEVELS[Math.max(0, Math.min(CEFR_LEVELS.length - 1, Math.round(idx)))];
}

export function defaultLevelProfile() {
  return {
    mode: 'auto',      // 'auto' | 'ALL' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'
    score: 0.75,       // continuous [0.0 .. 4.95] -> starts gently at upper A1 / A2 bridge
    levelIdx: 0,       // discrete active CEFR (0=A1 .. 4=C1)
    samples: 0,
    recent: [],        // [{ d, v }] newest last, capped at RECENT_CAP
    calibrated: false,
  };
}

export function normalizeLevelProfile(raw) {
  const base = defaultLevelProfile();
  if (!raw || typeof raw !== 'object') return base;
  const mode = (raw.mode === 'auto' || raw.mode === 'ALL' || raw.mode in CEFR_INDEX) ? raw.mode : 'auto';
  const score = Number.isFinite(Number(raw.score)) ? Math.max(0, Math.min(4.95, Number(raw.score))) : base.score;
  const levelIdx = Number.isInteger(raw.levelIdx)
    ? Math.max(0, Math.min(4, raw.levelIdx))
    : Math.max(0, Math.min(4, Math.floor(score)));
  const samples = Math.max(0, Number(raw.samples) || 0);
  const recent = Array.isArray(raw.recent) ? raw.recent.slice(-RECENT_CAP) : [];
  return { mode, score, levelIdx, samples, recent, calibrated: Boolean(raw.calibrated) };
}

export function setStartingLevel(profile, cefr, keepAuto = true) {
  const p = normalizeLevelProfile(profile);
  if (cefr === 'ALL') {
    return { ...p, mode: 'ALL', calibrated: true };
  }
  const idx = cefrToIndex(cefr);
  return {
    ...p,
    mode: keepAuto ? 'auto' : cefr,
    levelIdx: idx,
    score: Math.min(4.8, idx + 0.35),
    calibrated: true,
  };
}

export function recentAccuracy(profile) {
  const rec = profile?.recent || [];
  if (!rec.length) return null;
  const sum = rec.reduce((acc, item) => acc + Number(item.v || 0), 0);
  return sum / rec.length;
}

// Smooth IRT/Elo-inspired continuous CEFR level update with hysteresis so level adapts naturally without jitter.
export function updateLevelProfile(rawProfile, cardCefr, { ok, ratingName }) {
  const p = normalizeLevelProfile(rawProfile);
  const d = cefrToIndex(cardCefr);
  const actual = !ok ? 0 : (ratingName === 'Hard' ? 0.68 : 1.0);
  const expected = 1 / (1 + Math.exp(-1.35 * (p.score - d)));
  let delta = actual - expected;

  // Guardrails: don't over-penalize missing stretch cards far above level, or over-reward trivial cards far below.
  if (delta < 0 && d > p.score + 0.9) delta *= 0.45;
  if (delta > 0 && d < p.score - 0.9) delta *= 0.45;

  const k = p.samples < 12 ? 0.26 : p.samples < 25 ? 0.17 : 0.11;
  const nextScore = Math.max(0, Math.min(4.95, p.score + k * delta));

  let nextIdx = p.levelIdx;
  let changed = null;
  while (nextIdx < 4 && nextScore >= nextIdx + 1.0) {
    nextIdx += 1;
    changed = 'up';
  }
  while (nextIdx > 0 && nextScore < nextIdx - HYSTERESIS_DOWN) {
    nextIdx -= 1;
    changed = 'down';
  }

  const recent = [...p.recent, { d, v: actual }].slice(-RECENT_CAP);
  const nextProfile = {
    ...p,
    score: Number(nextScore.toFixed(4)),
    levelIdx: nextIdx,
    samples: p.samples + 1,
    recent,
  };

  return {
    profile: nextProfile,
    changed,
    prevLevel: indexToCefr(p.levelIdx),
    newLevel: indexToCefr(nextIdx),
  };
}

// Curated 15-item adaptive placement bank (3 clear items per CEFR level A1..C1).
export const PLACEMENT_BANK = [
  // A1
  { cefr: 'A1', sentence: 'Hallo, ich ____ Carlos und komme aus Madrid.', target: 'bin', cue: 'ser / estar (1.ª sg., presente)', translation: 'Hola, soy Carlos y vengo de Madrid.' },
  { cefr: 'A1', sentence: 'Tut mir leid, heute habe ich leider ____ Zeit.', target: 'keine', cue: 'negación de sustantivo femenino («ninguna / no tengo»)', translation: 'Lo siento, hoy lamentablemente no tengo tiempo.' },
  { cefr: 'A1', sentence: 'Bringst du uns bitte noch eine Flasche stilles ____?', target: 'Wasser', cue: 'bebida básica (neutro)', translation: '¿Nos traes por favor una botella de agua sin gas?' },
  // A2
  { cefr: 'A2', sentence: 'Mit ____ U-Bahn bist du doppelt so schnell in der Stadt.', target: 'der', cue: 'artículo definido femenino en dativo (mit + die → ...)', translation: 'Con el metro llegas el doble de rápido al centro.' },
  { cefr: 'A2', sentence: 'Zum Glück habe ich meinen Regenschirm heute nicht ____.', target: 'vergessen', cue: 'participio II de «olvidar»', translation: 'Por suerte hoy no he olvidado mi paraguas.' },
  { cefr: 'A2', sentence: 'Beeilen wir uns lieber, damit wir die Bahn nicht ____.', target: 'verpassen', cue: 'verbo: «perder (un tren / autobús)»', translation: 'Démonos prisa mejor para no perder el tren.' },
  // B1
  { cefr: 'B1', sentence: 'Wegen der Verspätung ____ ich den Anschlusszug nicht erreichen.', target: 'konnte', cue: 'Präteritum de können (1.ª sg.: «pude»)', translation: 'Por el retraso no pude coger el tren de enlace.' },
  { cefr: 'B1', sentence: 'Bei diesem Regen ____ du unbedingt einen Schirm mitnehmen.', target: 'solltest', cue: 'consejo en Konjunktiv II («deberías»)', translation: 'Con esta lluvia deberías llevarte sin falta un paraguas.' },
  { cefr: 'B1', sentence: 'Wir müssen uns heute ____, welches Angebot wir annehmen.', target: 'entscheiden', cue: 'verbo reflexivo: «decidirse»', translation: 'Tenemos que decidir hoy qué oferta aceptamos.' },
  // B2
  { cefr: 'B2', sentence: 'Für diese Stelle ist fließendes Deutsch eine wichtige ____.', target: 'Voraussetzung', cue: 'sustantivo femenino: «requisito previo»', translation: 'Para este puesto el alemán fluido es un requisito importante.' },
  { cefr: 'B2', sentence: 'Diese neue Regelung hat direkte ____ auf unseren Alltag.', target: 'Auswirkungen', cue: 'sustantivo plural: «repercusiones / efectos»', translation: 'Esta nueva normativa tiene repercusiones directas en nuestro día a día.' },
  { cefr: 'B2', sentence: 'Bei der Planung müssen wir alle Risiken ____.', target: 'berücksichtigen', cue: 'verbo: «tener en cuenta / considerar»', translation: 'En la planificación debemos tener en cuenta todos los riesgos.' },
  // C1
  { cefr: 'C1', sentence: 'Das Projekt wurde trotz großer Hürden erfolgreich ____.', target: 'umgesetzt', cue: 'participio II: «implementado / llevado a la práctica»', translation: 'El proyecto se implementó con éxito a pesar de grandes obstáculos.' },
  { cefr: 'C1', sentence: '____ des starken Verkehrs erreichten wir den Bahnhof rechtzeitig.', target: 'Trotz', cue: 'preposición con genitivo: «a pesar de»', translation: 'A pesar del fuerte tráfico llegamos a tiempo a la estación.' },
  { cefr: 'C1', sentence: 'Diese These lässt sich durch klare Daten ____.', target: 'belegen', cue: 'verbo: «respaldar / demostrar con pruebas»', translation: 'Esta tesis se puede respaldar con datos claros.' },
];

export const PLACEMENT_MAX_STEPS = 8;

export function createPlacementSession() {
  return {
    step: 0,
    targetIdx: 1, // start at A2
    usedIndices: [],
    history: [],  // [{ cefrIdx, ok, exact }]
    done: false,
    result: null,
  };
}

export function nextPlacementItem(session) {
  if (!session || session.done || session.step >= PLACEMENT_MAX_STEPS) return null;
  const used = new Set(session.usedIndices);
  // Find unused item closest to session.targetIdx
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let i = 0; i < PLACEMENT_BANK.length; i++) {
    if (used.has(i)) continue;
    const d = Math.abs(cefrToIndex(PLACEMENT_BANK[i].cefr) - session.targetIdx);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx === -1) return null;
  return { bankIndex: bestIdx, item: PLACEMENT_BANK[bestIdx] };
}

export function finalizePlacement(session) {
  const hist = session.history || [];
  if (!hist.length) {
    return { levelIdx: 0, cefr: 'A1', score: 0.4, correctCount: 0, total: 0 };
  }
  // Estimate level using IRT-like pass boundary from placement staircase
  let score = 1.0;
  for (const h of hist) {
    const actual = h.ok ? (h.exact ? 1.0 : 0.72) : 0.0;
    const expected = 1 / (1 + Math.exp(-1.5 * (score - h.cefrIdx)));
    score = Math.max(0.15, Math.min(4.7, score + 0.85 * (actual - expected)));
  }
  // Also cap at highest level answered right + 1 (never place C1 if C1/B2 missed)
  const rightLevels = hist.filter(h => h.ok).map(h => h.cefrIdx);
  const maxRight = rightLevels.length ? Math.max(...rightLevels) : -1;
  if (maxRight < 0) {
    score = 0.25;
  } else {
    score = Math.min(score, maxRight + 0.75);
  }
  const levelIdx = Math.max(0, Math.min(4, Math.floor(score)));
  const correctCount = hist.filter(h => h.ok).length;
  return {
    levelIdx,
    cefr: indexToCefr(levelIdx),
    score: Number(score.toFixed(2)),
    correctCount,
    total: hist.length,
  };
}

export function answerPlacement(session, bankIndex, { ok, exact }) {
  const item = PLACEMENT_BANK[bankIndex];
  const cefrIdx = cefrToIndex(item.cefr);
  const history = [...session.history, { cefrIdx, ok: Boolean(ok), exact: Boolean(exact) }];
  const usedIndices = [...session.usedIndices, bankIndex];
  const step = session.step + 1;

  let nextTarget = session.targetIdx;
  if (ok && exact) nextTarget = Math.min(4, cefrIdx + 1);
  else if (!ok) nextTarget = Math.max(0, cefrIdx - 1);

  // Early stop if clearly at floor (3 A1 misses) or ceiling (3 C1 passes)
  const c1Passes = history.filter(h => h.cefrIdx === 4 && h.ok).length;
  const a1Misses = history.filter(h => h.cefrIdx === 0 && !h.ok).length;
  const done = step >= PLACEMENT_MAX_STEPS || c1Passes >= 3 || a1Misses >= 3 || usedIndices.length >= PLACEMENT_BANK.length;

  const updated = { step, targetIdx: nextTarget, usedIndices, history, done, result: null };
  if (done) updated.result = finalizePlacement(updated);
  return updated;
}

export function isCardSolid(cardState) {
  return Number(cardState?.reps || 0) > 0 && Number(cardState?.stability || 0) >= SOLID_STABILITY;
}

export function computeLevelStats(cards, state) {
  const byLevel = CEFR_LEVELS.map(cefr => ({
    cefr,
    ...CEFR_META[cefr],
    total: 0,
    seen: 0,
    solid: 0,
    due: 0,
    correct: 0,
    attempts: 0,
  }));
  const now = Date.now();
  const cardState = state?.cards || {};
  for (const c of cards || []) {
    const idx = cefrToIndex(c.cefr);
    const row = byLevel[idx];
    row.total += 1;
    const cs = cardState[c.id];
    if (cs && Number(cs.reps) > 0) {
      row.seen += 1;
      if (isCardSolid(cs)) row.solid += 1;
      if (Number(cs.due || 0) <= now) row.due += 1;
      row.correct += Number(cs.correct || 0);
      row.attempts += Number(cs.reps || 0);
    }
  }
  for (const row of byLevel) {
    row.progressPct = row.total ? Math.round((row.solid / row.total) * 100) : 0;
    row.accPct = row.attempts ? Math.round((row.correct / row.attempts) * 100) : null;
  }
  return byLevel;
}

export function computeTopicStats(cards, topicsMeta, state, nowMs, activeLevelIdx, healthMap) {
  const cardState = state?.cards || {};
  const byId = new Map();
  for (const t of topicsMeta || []) {
    byId.set(t.id, {
      ...t,
      total: 0,
      atLevel: 0,
      seen: 0,
      solid: 0,
      due: 0,
      unseen: 0,
      cefrSum: 0,
      cefrCounts: { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 },
      subtopicsMap: new Map(),
      health: healthMap?.get(t.id) || { n: 0, acc: 1, status: 'ok' },
    });
  }

  for (const c of cards || []) {
    const tid = c.topic || 'alltag';
    const row = byId.get(tid);
    if (!row) continue;
    const cIdx = cefrToIndex(c.cefr);
    row.total += 1;
    row.cefrSum += cIdx;
    if (c.cefr in row.cefrCounts) row.cefrCounts[c.cefr] += 1;
    if (Math.abs(cIdx - activeLevelIdx) <= 1) row.atLevel += 1;

    const cs = cardState[c.id];
    const isSeen = Number(cs?.reps || 0) > 0;
    const isDue = isSeen && Number(cs?.due || 0) <= nowMs;
    if (isSeen) {
      row.seen += 1;
      if (isCardSolid(cs)) row.solid += 1;
      if (isDue) row.due += 1;
    } else {
      row.unseen += 1;
    }

    const cat = c.category || row.title;
    let sub = row.subtopicsMap.get(cat);
    if (!sub) {
      sub = { name: cat, total: 0, seen: 0, solid: 0, due: 0, cefrSum: 0 };
      row.subtopicsMap.set(cat, sub);
    }
    sub.total += 1;
    sub.cefrSum += cIdx;
    if (isSeen) {
      sub.seen += 1;
      if (isCardSolid(cs)) sub.solid += 1;
      if (isDue) sub.due += 1;
    }
  }

  const out = [];
  for (const row of byId.values()) {
    row.avgCefr = row.total ? row.cefrSum / row.total : 1;
    row.minCefr = CEFR_LEVELS.find(l => row.cefrCounts[l] > 0) || 'A2';
    row.maxCefr = [...CEFR_LEVELS].reverse().find(l => row.cefrCounts[l] > 0) || 'B2';
    row.progressPct = row.total ? Math.round((row.solid / row.total) * 100) : 0;
    row.subtopics = [...row.subtopicsMap.values()]
      .map(s => ({ ...s, avgCefr: s.total ? s.cefrSum / s.total : 1 }))
      .sort((a, b) => a.avgCefr - b.avgCefr || a.name.localeCompare(b.name, 'es'));
    delete row.subtopicsMap;
    delete row.cefrSum;
    out.push(row);
  }
  return out;
}

export function sortTopics(topicStats, sortBy = 'recommended') {
  const list = [...topicStats];
  const scoreRec = (t) => {
    let s = 0;
    if (t.health?.status === 'weak') s += 400;
    s += Math.min(200, t.due * 18);
    if (t.seen > 0 && t.progressPct < 80) s += 40;
    if (t.atLevel > 0) s += 25;
    if (t.id === 'grammatik' && t.progressPct < 50) s += 30;
    return s;
  };
  switch (sortBy) {
    case 'weak':
      return list.sort((a, b) => {
        const aw = a.health?.status === 'weak' ? 0 : a.health?.n >= 4 ? 1 : 2;
        const bw = b.health?.status === 'weak' ? 0 : b.health?.n >= 4 ? 1 : 2;
        if (aw !== bw) return aw - bw;
        if ((a.health?.acc ?? 1) !== (b.health?.acc ?? 1)) return (a.health?.acc ?? 1) - (b.health?.acc ?? 1);
        return b.due - a.due;
      });
    case 'due':
      return list.sort((a, b) => b.due - a.due || b.unseen - a.unseen);
    case 'level_asc':
      return list.sort((a, b) => a.avgCefr - b.avgCefr || a.title.localeCompare(b.title, 'es'));
    case 'level_desc':
      return list.sort((a, b) => b.avgCefr - a.avgCefr || a.title.localeCompare(b.title, 'es'));
    case 'progress_asc':
      return list.sort((a, b) => a.progressPct - b.progressPct || b.due - a.due);
    case 'progress_desc':
      return list.sort((a, b) => b.progressPct - a.progressPct || b.solid - a.solid);
    case 'cards_desc':
      return list.sort((a, b) => b.total - a.total);
    case 'alpha':
      return list.sort((a, b) => a.title.localeCompare(b.title, 'es'));
    case 'recommended':
    default:
      return list.sort((a, b) => scoreRec(b) - scoreRec(a) || a.avgCefr - b.avgCefr);
  }
}

function pickWeighted(items, weightFn, rng = Math.random) {
  let total = 0;
  const weights = items.map((item) => {
    const w = Math.max(0.0001, weightFn(item));
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

// Adaptive card picker combining FSRS due queue, weak-area booster, daily quota,
// topic/subtopic filter, and CEFR level adaptation (with smooth i+1 / i-1 mixing).
export function pickNextCard({
  cards,
  state,
  levelProfile,
  topicFilter = 'ALL',
  subtopicFilter = 'ALL',
  curCard = null,
  nowMs = Date.now(),
  quotaLeft = 30,
  healthMap = new Map(),
  rng = Math.random,
}) {
  if (!cards || !cards.length) return null;
  const cardState = state?.cards || {};
  const profile = normalizeLevelProfile(levelProfile);
  const curId = curCard?.id;
  const curTopic = curCard?.topic;
  const curCat = curCard?.category;

  let pool = cards;
  const isStoryMode = topicFilter === 'STORY' || String(subtopicFilter || '').startsWith('Historia · ');
  if (topicFilter === 'STORY') {
    pool = pool.filter(c => String(c.id || '').startsWith('story_'));
  } else if (topicFilter && topicFilter !== 'ALL') {
    pool = pool.filter(c => c.topic === topicFilter);
  }
  if (subtopicFilter && subtopicFilter !== 'ALL') {
    pool = pool.filter(c => c.category === subtopicFilter);
  }
  if (!pool.length) pool = cards;

  // Story mode plays episodes in exact narrative order without CEFR pinning hiding the next scene
  if (isStoryMode) {
    const dueStory = pool
      .filter(c => Number(cardState[c.id]?.reps || 0) > 0 && Number(cardState[c.id]?.due || 0) <= nowMs && c.id !== curId)
      .sort((a, b) => Number(cardState[a.id].due) - Number(cardState[b.id].due));
    if (dueStory.length) return dueStory[0];

    const unseenStory = pool
      .filter(c => !Number(cardState[c.id]?.reps || 0) && c.id !== curId)
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    if (unseenStory.length) {
      if (quotaLeft <= 0) return { done: true };
      return unseenStory[0];
    }
    const sortedStory = [...pool].sort((a, b) => (Number(cardState[a.id]?.due || 0)) - (Number(cardState[b.id]?.due || 0)));
    return sortedStory.find(c => c.id !== curId) || sortedStory[0];
  }

  // When pinned to a specific CEFR level (e.g. "B1"), filter pool for new cards and due prioritization
  const pinnedIdx = profile.mode in CEFR_INDEX ? CEFR_INDEX[profile.mode] : null;
  const reviewPool = pinnedIdx !== null
    ? (pool.some(c => cefrToIndex(c.cefr) === pinnedIdx) ? pool.filter(c => cefrToIndex(c.cefr) === pinnedIdx) : pool)
    : pool;

  // 1. Overdue started cards first (strict FSRS order)
  const due = reviewPool
    .filter(c => Number(cardState[c.id]?.reps || 0) > 0 && Number(cardState[c.id]?.due || 0) <= nowMs && c.id !== curId)
    .sort((a, b) => Number(cardState[a.id].due) - Number(cardState[b.id].due));
  if (due.length) return due[0];

  // 1b. Weak-area booster: re-drill seen cards in weak topics whose recall probability dropped < BOOSTER_R
  let boost = null;
  let boostR = BOOSTER_R;
  for (const c of reviewPool) {
    if (c.id === curId) continue;
    const h = healthMap?.get(c.topic);
    if (h?.status !== 'weak') continue;
    const r = retrievability(cardState[c.id], nowMs);
    if (r !== null && r < boostR) {
      boostR = r;
      boost = c;
    }
  }
  if (boost) return boost;

  // 2. New unseen cards (respecting daily new-card quota)
  const unseenAll = pool.filter(c => !Number(cardState[c.id]?.reps || 0) && c.id !== curId);
  if (unseenAll.length) {
    if (quotaLeft <= 0) return { done: true };

    // Avoid adding new cards to weak topics when healthy topics have unseen cards (in global mode)
    let unseen = unseenAll;
    if (topicFilter === 'ALL') {
      const healthyUnseen = unseenAll.filter(c => healthMap?.get(c.topic)?.status !== 'weak');
      if (healthyUnseen.length) unseen = healthyUnseen;
    }

    // Determine target CEFR bucket
    let chosenList = unseen;
    if (pinnedIdx !== null) {
      const exact = unseen.filter(c => cefrToIndex(c.cefr) === pinnedIdx);
      if (exact.length) {
        chosenList = exact;
      } else {
        // Fallback to nearest CEFR inside this topic so user never hits an empty screen
        let minDist = Infinity;
        for (const c of unseen) {
          minDist = Math.min(minDist, Math.abs(cefrToIndex(c.cefr) - pinnedIdx));
        }
        chosenList = unseen.filter(c => Math.abs(cefrToIndex(c.cefr) - pinnedIdx) === minDist);
      }
    } else if (profile.mode === 'auto') {
      const buckets = new Map();
      for (const c of unseen) {
        const idx = cefrToIndex(c.cefr);
        if (!buckets.has(idx)) buckets.set(idx, []);
        buckets.get(idx).push(c);
      }
      const availIdxs = [...buckets.keys()].sort((a, b) => a - b);
      const acc = recentAccuracy(profile);
      let shift = 0;
      if (acc !== null && profile.recent.length >= 6 && acc >= 0.85) shift = 0.35;       // i+1 stretch
      else if (acc !== null && profile.recent.length >= 5 && acc < 0.62) shift = -0.38;  // gentle scaffold
      const desired = Math.max(availIdxs[0], Math.min(availIdxs[availIdxs.length - 1], profile.score + shift));
      const pickedIdx = pickWeighted(
        availIdxs,
        idx => Math.exp(-1.55 * Math.pow(idx - desired, 2)),
        rng
      );
      chosenList = buckets.get(pickedIdx);
    }

    // Variety: avoid repeating exact same topic or category consecutively when alternatives exist
    let varied = chosenList;
    if (topicFilter === 'ALL' && curTopic) {
      const diffTopic = chosenList.filter(c => c.topic !== curTopic);
      if (diffTopic.length) varied = diffTopic;
    } else if (curCat) {
      const diffCat = chosenList.filter(c => c.category !== curCat);
      if (diffCat.length) varied = diffCat;
    }

    // Favor curated curriculum cards gently alongside Tatoeba sentences, and boost strong topics slightly
    return pickWeighted(
      varied,
      (c) => {
        let w = c.id.startsWith('t_') ? 1.0 : 2.2;
        if (healthMap?.get(c.topic)?.status === 'strong') w *= 1.3;
        return w;
      },
      rng
    );
  }

  // 3. Fallback: soonest-due started card in pool
  const started = reviewPool.filter(c => Number(cardState[c.id]?.reps || 0) > 0);
  const fallbackPool = started.length ? started : pool;
  const sorted = [...fallbackPool].sort((a, b) => (Number(cardState[a.id]?.due || 0)) - (Number(cardState[b.id]?.due || 0)));
  return sorted.find(c => c.id !== curId) || sorted[0];
}
