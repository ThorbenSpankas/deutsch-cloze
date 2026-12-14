import fs from 'node:fs';
import { reviewCard, retrievability } from '../docs/fsrs.js';

const traces = JSON.parse(fs.readFileSync(0, 'utf8'));
const out = traces.map((trace) => {
  let card = null;
  return trace.map(({ rating, nowMs }) => {
    const rBefore = card ? retrievability(card, nowMs) : null;
    card = reviewCard(card, rating, nowMs, 1);
    const rAfter = retrievability(card, nowMs);
    return {
      stability: card.stability,
      difficulty: card.difficulty,
      state: card.state,
      step: card.step,
      due: card.due,
      rBefore,
      rAfter,
    };
  });
});
process.stdout.write(JSON.stringify(out));
