import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeCards } from '../docs/cards_codec.js';

const payload = JSON.parse(fs.readFileSync(new URL('../docs/cards.json', import.meta.url), 'utf8'));

test('packed cards.json decodes to the original 4499-card object shape', () => {
  assert.equal(Array.isArray(payload), false);
  assert.equal(payload.v, 1);
  const cards = decodeCards(payload);
  assert.equal(cards.length, 4499);
  const first = cards[0];
  assert.deepEqual(Object.keys(first), [
    'id', 'category', 'cefr', 'target', 'hint', 'sentence', 'translation', 'topic', 'img',
  ]);
  assert.equal(first.id, 'g_sein_001');
  assert.equal(first.target, 'bin');
  assert.equal(first.sentence.includes('____'), true);
  assert.equal(first.img.startsWith('img/'), true);
  assert.equal(new Set(cards.map((c) => c.id)).size, 4499);
});

test('decodeCards still accepts a legacy array-of-objects deck', () => {
  const legacy = [{
    id: 'x', category: 'A', cefr: 'A1', target: 'bin', hint: 'h',
    sentence: 'ich ____', translation: 'yo', topic: 'grammatik', img: 'img/topic_grammatik.webp',
  }];
  assert.deepEqual(decodeCards(legacy), legacy);
});
