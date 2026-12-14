import test from 'node:test';
import assert from 'node:assert/strict';
import { AMBIENT_MODES, suggestAmbientForCard, createAmbientEngine } from '../docs/ambient.js';

test('AMBIENT_MODES and suggestAmbientForCard match story locations', () => {
  assert.equal(AMBIENT_MODES.length, 5);
  assert.deepEqual(AMBIENT_MODES.map(m => m.id), ['off', 'ocean', 'rain', 'heide', 'kamin']);

  assert.equal(suggestAmbientForCard({ img: 'img/scene_lutzhansa.webp' }), 'ocean');
  assert.equal(suggestAmbientForCard({ img: 'img/scene_juist.webp' }), 'ocean');
  assert.equal(suggestAmbientForCard({ img: 'img/scene_regen.webp' }), 'rain');
  assert.equal(suggestAmbientForCard({ img: 'img/scene_almtal_ski.webp' }), 'kamin');
  assert.equal(suggestAmbientForCard({ img: 'img/scene_heide.webp' }), 'heide');
});

test('createAmbientEngine handles mode, dreamy melody toggle and volume changes cleanly without WebAudio', () => {
  const eng = createAmbientEngine();
  assert.equal(eng.getMode(), 'off');
  assert.equal(eng.getMusic(), true);
  assert.equal(eng.setMusic(false), false);
  assert.equal(eng.getMusic(), false);
  assert.equal(eng.setMusic(true), true);
  assert.equal(eng.setMode('kamin'), 'kamin');
  assert.equal(eng.getMode(), 'kamin');
  eng.setVolume(0.7);
  assert.equal(eng.getVolume(), 0.7);
  assert.equal(eng.setMode('invalid_mode'), 'off');
  eng.playChime('ok', 2, true);
  eng.playChime('page', 1, true);
  eng.playChime('chapter', 1, true);
});
