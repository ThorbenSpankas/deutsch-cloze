import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newToday, reviewsToday, areaHealth, intervalMultiplier,
  WEAK_INTERVAL_MULT, STRONG_INTERVAL_MULT,
} from '../docs/adapt.js';

test('newToday counts cards first seen today', () => {
  const now = new Date('2026-12-14T18:00:00').getTime();
  const yesterday = now - 36 * 3600 * 1000;
  const cards = {
    c1: { reps: 1, first: now - 1000 },
    c2: { reps: 3, first: yesterday },
    c3: { reps: 1 }, // fallback to review log
    c4: { reps: 0, first: now },
  };
  const reviews = [
    { id: 'c3', ok: true, ts: now - 5000 },
    { id: 'c2', ok: true, ts: now - 2000 },
  ];
  assert.equal(newToday(cards, reviews, now), 2);
  assert.equal(reviewsToday(reviews, now), 2);
});

test('areaHealth ignores first exposure and classifies weak/strong accurately', () => {
  const areaOf = (id) => id.split('_')[0];
  // Build newest-first review log:
  // For 'essen': 1 exposure + 6 repeats (3 ok, 3 wrong => 50% => weak)
  // For 'reisen': 1 exposure + 10 repeats (10 ok => 100% => strong)
  const oldestFirst = [];
  oldestFirst.push({ id: 'essen_1', ok: false, ts: 1 }); // exposure ignored
  for (let i = 0; i < 6; i++) {
    oldestFirst.push({ id: 'essen_1', ok: i < 3, ts: 10 + i });
  }
  oldestFirst.push({ id: 'reisen_1', ok: false, ts: 1 }); // exposure ignored
  for (let i = 0; i < 10; i++) {
    oldestFirst.push({ id: 'reisen_1', ok: true, ts: 20 + i });
  }
  const reviewsNewestFirst = [...oldestFirst].reverse();
  const h = areaHealth(reviewsNewestFirst, areaOf);
  assert.equal(h.get('essen').status, 'weak');
  assert.equal(h.get('essen').n, 6);
  assert.equal(h.get('reisen').status, 'strong');
  assert.equal(h.get('reisen').n, 10);
  assert.equal(intervalMultiplier('weak'), WEAK_INTERVAL_MULT);
  assert.equal(intervalMultiplier('strong'), STRONG_INTERVAL_MULT);
  assert.equal(intervalMultiplier('ok'), 1);
});
