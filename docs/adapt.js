// Pure adaptive-learning helpers (no DOM / no globals) — unit-tested in Node.
// Tracks daily new-card quota + per-area health from repeat reviews
// -> interval multiplier, new-card brake, and weak-area booster repetitions.

export const DAILY_NEW_LIMIT = 30;
export const BONUS_NEW_STEP = 10;
export const HEALTH_WINDOW = 20;
export const WEAK_MIN_N = 6;
export const STRONG_MIN_N = 10;
export const WEAK_ACC = 0.75;
export const STRONG_ACC = 0.92;
export const WEAK_INTERVAL_MULT = 0.7;
export const STRONG_INTERVAL_MULT = 1.15;
export const BOOSTER_R = 0.85;

export function dayStart(nowMs) {
  const d = new Date(nowMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function firstTs(id, card, reviews) {
  if (card && Number(card.first) > 0) return Number(card.first);
  let min = 0;
  for (const rv of reviews || []) {
    if (rv.id !== id) continue;
    const t = Number(rv.ts || 0);
    if (t > 0 && (min === 0 || t < min)) min = t;
  }
  return min;
}

export function newToday(cards, reviews, nowMs) {
  const start = dayStart(nowMs);
  let n = 0;
  for (const [id, c] of Object.entries(cards || {})) {
    if (!c || !(Number(c.reps) > 0)) continue;
    const f = firstTs(id, c, reviews);
    if (f >= start) n += 1;
  }
  return n;
}

export function reviewsToday(reviews, nowMs) {
  const start = dayStart(nowMs);
  let n = 0;
  for (const rv of reviews || []) {
    if (Number(rv?.ts || 0) >= start) n += 1;
  }
  return n;
}

// reviews: newest first, items {id, ok, ts}. areaOf: id -> topic or node id.
// First exposure of a card is excluded from accuracy (only repeat recalls count).
export function areaHealth(reviews, areaOf) {
  const seenIds = new Set();
  const repeatsOldestFirst = [];
  for (let i = (reviews || []).length - 1; i >= 0; i--) {
    const rv = reviews[i];
    if (!rv || !rv.id) continue;
    if (!seenIds.has(rv.id)) {
      seenIds.add(rv.id);
      continue;
    }
    repeatsOldestFirst.push(rv);
  }
  const perArea = new Map();
  for (let i = repeatsOldestFirst.length - 1; i >= 0; i--) {
    const rv = repeatsOldestFirst[i];
    const aid = areaOf(rv.id);
    if (!aid) continue;
    let h = perArea.get(aid);
    if (!h) {
      h = { n: 0, ok: 0 };
      perArea.set(aid, h);
    }
    if (h.n >= HEALTH_WINDOW) continue;
    h.n += 1;
    if (rv.ok) h.ok += 1;
  }
  const out = new Map();
  for (const [aid, h] of perArea) {
    const acc = h.n ? h.ok / h.n : 1;
    let status = 'ok';
    if (h.n >= WEAK_MIN_N && acc < WEAK_ACC) status = 'weak';
    else if (h.n >= STRONG_MIN_N && acc >= STRONG_ACC) status = 'strong';
    out.set(aid, { n: h.n, acc, status });
  }
  return out;
}

export function intervalMultiplier(status) {
  if (status === 'weak') return WEAK_INTERVAL_MULT;
  if (status === 'strong') return STRONG_INTERVAL_MULT;
  return 1;
}
