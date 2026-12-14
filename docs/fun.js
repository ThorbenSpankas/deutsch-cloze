// Pure playful gamification engine: daily streak, combo, XP, cheers & badges.
// No DOM / no globals — fully unit-tested in Node.

export const PRAISES_EXACT = [
  '¡Sehr gut!',
  '¡Klasse!',
  '¡Wunderbar!',
  '¡Spitze!',
  '¡Genial!',
  '¡Ausgezeichnet!',
  '¡Perfekt!',
  '¡Toll gemacht!',
];

export const BADGES = [
  { id: 'first_spark', icon: '✨', title: 'Primera chispa', desc: 'Tu primer acierto en alemán' },
  { id: 'combo_5', icon: '⚡', title: 'En racha ×5', desc: '5 respuestas correctas seguidas' },
  { id: 'combo_10', icon: '🔥', title: 'Imparable ×10', desc: '10 respuestas correctas seguidas' },
  { id: 'streak_3', icon: '🌱', title: '3 días seguidos', desc: 'Practicaste 3 días consecutivos' },
  { id: 'streak_7', icon: '🏆', title: 'Semana perfecta', desc: '7 días consecutivos de alemán' },
  { id: 'explorer_5', icon: '🧭', title: 'Explorador', desc: 'Practicaste 5 temas distintos' },
  { id: 'explorer_all', icon: '🌍', title: 'Viajero total', desc: 'Probaste los 12 temas' },
  { id: 'umlaut_master', icon: '🎯', title: 'Maestro äöüß', desc: '10 aciertos exactos con ä/ö/ü/ß' },
  { id: 'xp_250', icon: '⭐', title: '250 XP', desc: 'Acumulaste 250 puntos de experiencia' },
  { id: 'xp_1000', icon: '💎', title: '1.000 XP', desc: 'Acumulaste 1.000 puntos de experiencia' },
  { id: 'solid_25', icon: '📚', title: '25 sólidas', desc: '25 tarjetas bien afianzadas' },
  { id: 'level_up', icon: '🚀', title: 'Subida de nivel', desc: 'Subiste de nivel CEFR automáticamente' },
];

export function localDayIso(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function yesterdayIso(nowMs = Date.now()) {
  const d = new Date(nowMs);
  d.setDate(d.getDate() - 1);
  return localDayIso(d.getTime());
}

export function defaultFunState() {
  return {
    xp: 0,
    todayXp: 0,
    todayDay: '',
    streak: 0,
    lastDay: '',
    combo: 0,
    bestCombo: 0,
    badges: [],
    topicsTouched: [],
    umlautHits: 0,
  };
}

export function normalizeFunState(raw) {
  const base = defaultFunState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    xp: Math.max(0, Number(raw.xp) || 0),
    todayXp: Math.max(0, Number(raw.todayXp) || 0),
    todayDay: String(raw.todayDay || ''),
    streak: Math.max(0, Number(raw.streak) || 0),
    lastDay: String(raw.lastDay || ''),
    combo: Math.max(0, Number(raw.combo) || 0),
    bestCombo: Math.max(0, Number(raw.bestCombo) || 0),
    badges: Array.isArray(raw.badges) ? [...new Set(raw.badges)] : [],
    topicsTouched: Array.isArray(raw.topicsTouched) ? [...new Set(raw.topicsTouched)] : [],
    umlautHits: Math.max(0, Number(raw.umlautHits) || 0),
  };
}

export function currentStreak(rawFun, nowMs = Date.now()) {
  const f = normalizeFunState(rawFun);
  const today = localDayIso(nowMs);
  const yest = yesterdayIso(nowMs);
  if (f.lastDay === today || f.lastDay === yest) return f.streak;
  return 0;
}

export function todayXpValue(rawFun, nowMs = Date.now()) {
  const f = normalizeFunState(rawFun);
  return f.todayDay === localDayIso(nowMs) ? f.todayXp : 0;
}

export function recordFunOutcome(
  rawFun,
  {
    ok = false,
    exact = false,
    isTranslation = false,
    isStretch = false,
    topic = '',
    hadUmlaut = false,
    solidCount = 0,
    levelUp = false,
  },
  nowMs = Date.now()
) {
  const f = normalizeFunState(rawFun);
  const today = localDayIso(nowMs);
  const yest = yesterdayIso(nowMs);

  let streak = f.streak;
  if (f.lastDay !== today) {
    streak = f.lastDay === yest ? f.streak + 1 : 1;
  }

  let todayXp = f.todayDay === today ? f.todayXp : 0;
  let xpEarned = 0;
  let combo = f.combo;

  if (ok) {
    combo += 1;
    xpEarned = exact ? 10 : 7;
    if (isTranslation) xpEarned += 5;
    if (isStretch) xpEarned += 4;
    if (combo >= 10) xpEarned += 5;
    else if (combo >= 5) xpEarned += 3;
    todayXp += xpEarned;
  } else {
    combo = 0;
  }

  const bestCombo = Math.max(f.bestCombo, combo);
  const xp = f.xp + xpEarned;
  const topicsTouched = topic && !f.topicsTouched.includes(topic)
    ? [...f.topicsTouched, topic]
    : f.topicsTouched;
  const umlautHits = f.umlautHits + (ok && exact && hadUmlaut ? 1 : 0);

  const unlocked = new Set(f.badges);
  const newBadges = [];
  const check = (id, cond) => {
    if (cond && !unlocked.has(id)) {
      unlocked.add(id);
      const meta = BADGES.find(b => b.id === id);
      if (meta) newBadges.push(meta);
    }
  };

  check('first_spark', ok);
  check('combo_5', combo >= 5);
  check('combo_10', combo >= 10);
  check('streak_3', streak >= 3);
  check('streak_7', streak >= 7);
  check('explorer_5', topicsTouched.length >= 5);
  check('explorer_all', topicsTouched.length >= 12);
  check('umlaut_master', umlautHits >= 10);
  check('xp_250', xp >= 250);
  check('xp_1000', xp >= 1000);
  check('solid_25', solidCount >= 25);
  check('level_up', Boolean(levelUp));

  const milestoneCombo = ok && combo > 0 && combo % 5 === 0 ? combo : 0;
  const praise = ok && exact ? PRAISES_EXACT[(combo + xp) % PRAISES_EXACT.length] : '';

  return {
    fun: {
      xp,
      todayXp,
      todayDay: today,
      streak,
      lastDay: today,
      combo,
      bestCombo,
      badges: [...unlocked],
      topicsTouched,
      umlautHits,
    },
    xpEarned,
    newBadges,
    milestoneCombo,
    praise,
  };
}
