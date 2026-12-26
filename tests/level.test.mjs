import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  defaultLevelProfile, setStartingLevel, updateLevelProfile,
  createPlacementSession, nextPlacementItem, answerPlacement,
  computeTopicStats, sortTopics, computeLevelStats, pickNextCard,
} from '../docs/level.js';
import { decodeCards } from '../docs/cards_codec.js';

const cards = decodeCards(JSON.parse(fs.readFileSync(new URL('../docs/cards.json', import.meta.url), 'utf8')));
const topics = JSON.parse(fs.readFileSync(new URL('../docs/topics.json', import.meta.url), 'utf8'));

test('updateLevelProfile promotes on sustained mastery and resists single-miss hysteresis', () => {
  let p = setStartingLevel(defaultLevelProfile(), 'A2', true); // levelIdx = 1, score = 1.35
  assert.equal(p.levelIdx, 1);

  // Sustained exact answers on A2/B1 should promote to B1
  let promoted = false;
  for (let i = 0; i < 18; i++) {
    const r = updateLevelProfile(p, i % 2 === 0 ? 'A2' : 'B1', { ok: true, ratingName: 'Good' });
    p = r.profile;
    if (r.changed === 'up') promoted = true;
  }
  assert.equal(promoted, true);
  assert.ok(p.levelIdx >= 2, `Expected promotion to >= B1, got ${p.levelIdx}`);

  // A single miss just after promotion must NOT immediately demote (hysteresis)
  const boundaryProfile = { ...p, levelIdx: 2, score: 2.02, samples: 25 };
  const oneMiss = updateLevelProfile(boundaryProfile, 'B1', { ok: false, ratingName: 'Again' });
  assert.equal(oneMiss.changed, null);
  assert.equal(oneMiss.profile.levelIdx, 2);

  // Sustained misses should demote gently
  let demoted = false;
  let cur = boundaryProfile;
  for (let i = 0; i < 10; i++) {
    const r = updateLevelProfile(cur, 'B1', { ok: false, ratingName: 'Again' });
    cur = r.profile;
    if (r.changed === 'down') demoted = true;
  }
  assert.equal(demoted, true);
  assert.ok(cur.levelIdx < 2);
});

test('adaptive placement staircase separates A1, B1, and C1 learners accurately', () => {
  // C1 learner: answers everything exactly right
  let sHigh = createPlacementSession();
  while (!sHigh.done) {
    const nxt = nextPlacementItem(sHigh);
    assert.ok(nxt);
    sHigh = answerPlacement(sHigh, nxt.bankIndex, { ok: true, exact: true });
  }
  assert.equal(sHigh.result.cefr, 'C1');

  // A1 learner: misses everything
  let sLow = createPlacementSession();
  while (!sLow.done) {
    const nxt = nextPlacementItem(sLow);
    assert.ok(nxt);
    sLow = answerPlacement(sLow, nxt.bankIndex, { ok: false, exact: false });
  }
  assert.equal(sLow.result.cefr, 'A1');

  // Mid learner: passes A1/A2/B1, misses B2/C1
  let sMid = createPlacementSession();
  while (!sMid.done) {
    const nxt = nextPlacementItem(sMid);
    const ok = ['A1', 'A2', 'B1'].includes(nxt.item.cefr);
    sMid = answerPlacement(sMid, nxt.bankIndex, { ok, exact: ok });
  }
  assert.ok(['B1', 'B2'].includes(sMid.result.cefr), `Expected B1/B2, got ${sMid.result.cefr}`);
});

test('all 4,467 real cards classify into valid topics and support every sort mode', () => {
  const validTopicIds = new Set(topics.map(t => t.id));
  assert.equal(cards.length, 4499);
  assert.equal(topics.length, 12);
  for (const c of cards) {
    assert.ok(validTopicIds.has(c.topic), `Card ${c.id} has invalid topic ${c.topic}`);
    assert.ok(c.sentence.includes('____'), `Card ${c.id} missing blank`);
  }

  const now = Date.now();
  const mockState = {
    cards: {
      [cards[0].id]: { reps: 3, stability: 4.0, due: now - 1000, correct: 3 },
      [cards[1].id]: { reps: 2, stability: 0.4, due: now - 500, correct: 1 },
    },
    reviews: [],
  };
  const healthMap = new Map([['essen', { n: 8, acc: 0.5, status: 'weak' }]]);
  const stats = computeTopicStats(cards, topics, mockState, now, 1, healthMap);
  assert.equal(stats.length, 12);
  assert.equal(stats.reduce((acc, s) => acc + s.total, 0), cards.length);

  for (const mode of ['recommended', 'weak', 'due', 'level_asc', 'level_desc', 'progress_asc', 'progress_desc', 'cards_desc', 'alpha']) {
    const sorted = sortTopics(stats, mode);
    assert.equal(sorted.length, 12);
  }
  assert.equal(sortTopics(stats, 'weak')[0].id, 'essen');
  assert.equal(sortTopics(stats, 'alpha')[0].title.startsWith('Alemania'), true);

  const lvlStats = computeLevelStats(cards, mockState);
  assert.equal(lvlStats.length, 5);
  assert.equal(lvlStats.reduce((acc, l) => acc + l.total, 0), cards.length);
});

test('pickNextCard respects due priority, topic filter, pinned level, and daily quota', () => {
  const now = Date.now();
  const essenCards = cards.filter(c => c.topic === 'essen');
  assert.ok(essenCards.length > 50);

  // 1. Overdue review wins over unseen
  const dueCard = essenCards[0];
  const stateDue = { cards: { [dueCard.id]: { reps: 2, stability: 2, due: now - 10000 } }, reviews: [] };
  const pick1 = pickNextCard({
    cards, state: stateDue, levelProfile: defaultLevelProfile(), topicFilter: 'essen', nowMs: now, quotaLeft: 30,
  });
  assert.equal(pick1.id, dueCard.id);

  // 2. Daily quota reached -> done screen
  const pickDone = pickNextCard({
    cards, state: { cards: {}, reviews: [] }, levelProfile: defaultLevelProfile(), topicFilter: 'ALL', nowMs: now, quotaLeft: 0,
  });
  assert.deepEqual(pickDone, { done: true });

  // 3. Pinned CEFR + topic filter picks matching card
  const pinnedB2 = setStartingLevel(defaultLevelProfile(), 'B2', false);
  const pickB2 = pickNextCard({
    cards, state: { cards: {}, reviews: [] }, levelProfile: pinnedB2, topicFilter: 'essen', nowMs: now, quotaLeft: 10, rng: () => 0.3,
  });
  assert.equal(pickB2.topic, 'essen');
  assert.equal(pickB2.cefr, 'B2');

  // 4. Auto level at C1 predominantly draws C1/B2 cards (not stuck in A1!)
  const c1Profile = setStartingLevel(defaultLevelProfile(), 'C1', true);
  let highCount = 0;
  for (let i = 0; i < 40; i++) {
    const p = pickNextCard({
      cards, state: { cards: {}, reviews: [] }, levelProfile: c1Profile, topicFilter: 'ALL', nowMs: now, quotaLeft: 30, rng: () => (i + 0.5) / 40,
    });
    if (p.cefr === 'C1' || p.cefr === 'B2') highCount += 1;
  }
  assert.ok(highCount >= 32, `Expected C1 auto mode to pick mostly C1/B2, got ${highCount}/40`);
});
