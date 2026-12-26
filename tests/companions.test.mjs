import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  COMPANIONS, COMPANION_LIST, STORY_CHAPTERS, isStoryCard, isGemeinonigCard,
  pickCompanionForCard, teachingLineForCard, reactionLine, computeStoryProgress,
  findChapterByCategory, getChapterForCard,
} from '../docs/companions.js';
import { pickNextCard, defaultLevelProfile, isCardSolid } from '../docs/level.js';
import { decodeCards } from '../docs/cards_codec.js';

const cards = decodeCards(JSON.parse(fs.readFileSync(new URL('../docs/cards.json', import.meta.url), 'utf8')));

test('5 companions and 8 story chapters cover all 32 taco-quest story cards', () => {
  assert.equal(COMPANION_LIST.length, 5);
  assert.deepEqual(
    COMPANION_LIST.map(c => c.id),
    ['honig', 'bombonig', 'corazonig', 'coconig', 'gemeinonig']
  );
  assert.equal(STORY_CHAPTERS.length, 8);

  const storyCards = cards.filter(isStoryCard);
  assert.equal(storyCards.length, 32);
  const progress = computeStoryProgress(cards, { cards: {} }, isCardSolid);
  assert.equal(progress.reduce((acc, ch) => acc + ch.total, 0), 32);
  for (const ch of progress) {
    assert.equal(ch.total, 4, `Chapter ${ch.id} should have 4 story cards`);
    assert.ok(Number.isFinite(ch.mapX) && Number.isFinite(ch.mapY));
    assert.ok(ch.introDe && ch.introDe.length > 8, `Chapter ${ch.id} missing introDe`);
    assert.ok(ch.introEs && ch.introEs.length > 25, `Chapter ${ch.id} missing introEs`);
    assert.ok(ch.epilogueEs && ch.epilogueEs.length > 25, `Chapter ${ch.id} missing epilogueEs`);
    assert.equal(findChapterByCategory(ch.category)?.id, ch.id);
  }
  assert.equal(getChapterForCard(storyCards[0])?.id, 'story_01');
});

test('pickCompanionForCard assigns Gemeinonig to irregulars/traps and story companions accurately', () => {
  const s1 = cards.find(c => c.id === 'story_01_01'); // Honig
  const s3 = cards.find(c => c.id === 'story_01_03'); // Bombonig
  const s4 = cards.find(c => c.id === 'story_01_04'); // Gemeinonig
  assert.equal(pickCompanionForCard(s1).id, 'honig');
  assert.equal(pickCompanionForCard(s3).id, 'bombonig');
  assert.equal(pickCompanionForCard(s4).id, 'gemeinonig');

  const trampa = cards.find(c => c.id.startsWith('a_trampas_'));
  assert.equal(isGemeinonigCard(trampa), true);
  assert.equal(pickCompanionForCard(trampa).id, 'gemeinonig');

  const gPraet = cards.find(c => c.id.startsWith('g_praet_'));
  assert.equal(pickCompanionForCard(gPraet).id, 'gemeinonig');

  const gPerf = cards.find(c => c.id.startsWith('g_perf_'));
  assert.equal(pickCompanionForCard(gPerf).id, 'corazonig');
  assert.ok(teachingLineForCard(gPerf, COMPANIONS.corazonig).includes('Perfekt'));

  assert.ok(reactionLine(COMPANIONS.gemeinonig, { ok: true, exact: true, target: 'fährt' }).includes('fährt'));
  assert.ok(reactionLine(COMPANIONS.gemeinonig, { ok: false, target: 'nimmt' }).includes('nimmt'));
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
