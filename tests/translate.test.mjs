import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gradeCloze, translationTask, gradeTranslation, progressiveHint,
} from '../docs/translate.js';

test('gradeCloze handles exact, case, umlaut/digraph, long typo, and wrong', () => {
  assert.equal(gradeCloze('Wasser', 'Wasser').kind, 'exact');
  assert.equal(gradeCloze('  wasser  ', 'Wasser').kind, 'exact');
  assert.equal(gradeCloze('weiss', 'weiß').kind, 'umlaut');
  assert.equal(gradeCloze('Fruehstueck', 'Frühstück').kind, 'umlaut');
  assert.equal(gradeCloze('Fruhstuck', 'Frühstück').kind, 'umlaut');
  assert.equal(gradeCloze('entscheidn', 'entscheiden').kind, 'typo'); // 1 char off on len >= 6
  assert.equal(gradeCloze('kalt', 'halt').ok, false); // short word 1 char off is wrong!
  assert.equal(gradeCloze('Haus', 'Wohnung').ok, false);
});

test('translationTask filters valid sentences and gradeTranslation scores tolerantly', () => {
  const card = {
    sentence: 'Ich ____ heute Abend einen Film.',
    target: 'sehe',
    translation: 'Veo una película esta noche.',
  };
  const task = translationTask(card);
  assert.deepEqual(task, { de: 'Ich sehe heute Abend einen Film.', es: 'Veo una película esta noche.' });

  assert.equal(gradeTranslation('ich sehe heute abend einen film', task.de).kind, 'exact');
  assert.equal(gradeTranslation('Ich sehe heute Abend einn Film.', task.de).kind, 'close');
  assert.equal(gradeTranslation('Ich esse heute Pizza.', task.de).ok, false);
});

test('progressiveHint reveals step 1 and step 2 cleanly', () => {
  assert.equal(progressiveHint('Frühstück', 1), 'F _ _ _ _ _ _ _ _ (9)');
  assert.equal(progressiveHint('Frühstück', 2), 'FrühS _ _ _ _ (9)'.replace('S', 's'));
});
