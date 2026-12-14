import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  COMPANIONS, COMPANION_LIST, STORY_CHAPTERS, isStoryCard,
  pickCompanionForCard, teachingLineForCard, reactionLine, computeStoryProgress,
} from '../docs/companions.js';
import { pickNextCard, defaultLevelProfile, isCardSolid } from '../docs/level.js';

const cards = JSON.parse(fs.readFileSync(new URL('../docs/cards.json', import.meta.url), 'utf8'));

test('companions metadata and 7 story chapters cover all 28 story cards', () => {
  assert.equal(COMPANION_LIST.length, 4);
  assert.deepEqual(COMPANION_LIST.map(c => c.id), ['honig', 'bombonig', 'corazonig', 'coconig']);
  assert.equal(STORY_CHAPTERS.length, 7);

  const storyCards = cards.filter(isStoryCard);
  assert.equal(storyCards.length, 28);
  const progress = computeStoryProgress(cards, { cards: {} }, isCardSolid);
  assert.equal(progress.reduce((acc, ch) => acc + ch.total, 0), 28);
  for (const ch of progress) {
    assert.equal(ch.total, 4, `Chapter ${ch.id} should have 4 story cards`);
  }
});

test('pickCompanionForCard matches story characters, grammar, false friends, and stretch cards', () => {
  const s1 = cards.find(c => c.id === 'story_01_01');
  const s2 = cards.find(c => c.id === 'story_01_02');
  const s3 = cards.find(c => c.id === 'story_01_03');
  const s4 = cards.find(c => c.id === 'story_01_04');
  assert.equal(pickCompanionForCard(s1).id, 'honig');
  assert.equal(pickCompanionForCard(s2).id, 'bombonig');
  assert.equal(pickCompanionForCard(s3).id, 'corazonig');
  assert.equal(pickCompanionForCard(s4).id, 'coconig');

  const gCard = cards.find(c => c.id.startsWith('g_perf_'));
  assert.equal(pickCompanionForCard(gCard).id, 'corazonig');
  assert.ok(teachingLineForCard(gCard, COMPANIONS.corazonig).includes('Perfekt'));

  const stretch = pickCompanionForCard({ id: 't_00_001', topic: 'alltag', cefr: 'B2' }, { isStretch: true });
  assert.equal(stretch.id, 'coconig');

  assert.ok(reactionLine(COMPANIONS.bombonig, { ok: true, exact: true, combo: 5, target: 'Brot' }).includes('×5'));
  assert.ok(reactionLine(COMPANIONS.honig, { ok: false, target: 'Schlüssel' }).includes('Schlüssel'));
});

test('pickNextCard plays STORY mode in exact narrative sequence', () => {
  const state = { cards: {}, reviews: [] };
  const first = pickNextCard({
    cards, state, levelProfile: defaultLevelProfile(), topicFilter: 'STORY', nowMs: Date.now(), quotaLeft: 30,
  });
  assert.equal(first.id, 'story_01_01');

  state.cards['story_01_01'] = { reps: 1, stability: 2, due: Date.now() + 86400000 };
  const second = pickNextCard({
    cards, state, levelProfile: defaultLevelProfile(), topicFilter: 'STORY', curCard: first, nowMs: Date.now(), quotaLeft: 30,
  });
  assert.equal(second.id, 'story_01_02');
});
