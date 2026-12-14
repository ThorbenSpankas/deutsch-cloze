import test from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultFunState, recordFunOutcome, currentStreak, todayXpValue,
} from '../docs/fun.js';

test('recordFunOutcome awards XP, combos, praises, streaks, and unlocks badges', () => {
  const day1 = new Date('2026-12-10T10:00:00').getTime();
  const day2 = new Date('2026-12-11T11:00:00').getTime();
  const day3 = new Date('2026-12-12T12:00:00').getTime();

  let fun = defaultFunState();
  let r = recordFunOutcome(fun, { ok: true, exact: true, topic: 'essen', hadUmlaut: true }, day1);
  fun = r.fun;
  assert.equal(r.xpEarned, 10);
  assert.equal(fun.streak, 1);
  assert.equal(fun.combo, 1);
  assert.equal(r.newBadges.some(b => b.id === 'first_spark'), true);

  // Reach 5-combo on day 1
  for (let i = 0; i < 4; i++) {
    r = recordFunOutcome(fun, { ok: true, exact: true, topic: `t${i}`, isStretch: true }, day1 + 1000 * (i + 1));
    fun = r.fun;
  }
  assert.equal(fun.combo, 5);
  assert.equal(r.milestoneCombo, 5);
  assert.equal(r.newBadges.some(b => b.id === 'combo_5'), true);
  assert.equal(r.newBadges.some(b => b.id === 'explorer_5'), true);

  // Wrong answer resets combo to 0 but preserves bestCombo and streak
  r = recordFunOutcome(fun, { ok: false, exact: false, topic: 'essen' }, day1 + 9000);
  fun = r.fun;
  assert.equal(fun.combo, 0);
  assert.equal(fun.bestCombo, 5);
  assert.equal(r.xpEarned, 0);

  // Consecutive days increment streak and unlock streak_3
  r = recordFunOutcome(fun, { ok: true, exact: true, topic: 'reisen' }, day2);
  fun = r.fun;
  assert.equal(fun.streak, 2);
  assert.equal(todayXpValue(fun, day2), 10);

  r = recordFunOutcome(fun, { ok: true, exact: true, topic: 'reisen', levelUp: true }, day3);
  fun = r.fun;
  assert.equal(fun.streak, 3);
  assert.equal(currentStreak(fun, day3), 3);
  assert.equal(r.newBadges.some(b => b.id === 'streak_3'), true);
  assert.equal(r.newBadges.some(b => b.id === 'level_up'), true);
});
