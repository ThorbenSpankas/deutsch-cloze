// German answer grading: tolerant Cloze evaluation + ES -> DE sentence translation mode.
// Pure helpers (no DOM / no globals) so they can be unit-tested in Node.

export const TRANSLATE_P = 0.25;      // chance that a known card (>=2 reps) is asked as ES -> DE translation
export const TRANSLATE_MIN_REPS = 2;
export const CLOSE_RATIO = 0.90;      // >= similarity counts as "casi exacto" (Hard) on full sentence translations

const countWords = s => (s.trim() ? s.trim().split(/\s+/).length : 0);

export function normDeStrip(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normDeDigraph(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normalizeSentence(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[¿?¡!.,;:"“”„«»'’()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}

// Cloze grading:
// - exact match (case-insensitive, trimmed, collapsed spaces) -> { kind: 'exact', ok: true }
// - umlaut/ß/digraph equivalent (ae/oe/ue/ss or missing umlaut) -> { kind: 'umlaut', ok: true }
// - 1-char typo on longer words (>= 6 chars) -> { kind: 'typo', ok: true }
// - otherwise -> { kind: 'wrong', ok: false, ratio }
export function gradeCloze(answer, expected) {
  const a = String(answer || '').trim().replace(/\s+/g, ' ');
  const e = String(expected || '').trim().replace(/\s+/g, ' ');
  const aLow = a.toLowerCase();
  const eLow = e.toLowerCase();

  if (aLow === eLow) return { kind: 'exact', ok: true, ratio: 1 };

  const aStrip = normDeStrip(aLow);
  const eStrip = normDeStrip(eLow);
  const aDig = normDeDigraph(aLow);
  const eDig = normDeDigraph(eLow);
  if (aStrip === eStrip || aDig === eDig) {
    return { kind: 'umlaut', ok: true, ratio: 1 };
  }

  const dist = levenshtein(aStrip, eStrip);
  const maxLen = Math.max(aStrip.length, eStrip.length, 1);
  const ratio = 1 - dist / maxLen;
  if (eStrip.length >= 6 && dist === 1) {
    return { kind: 'typo', ok: true, ratio };
  }
  return { kind: 'wrong', ok: false, ratio };
}

// { de: full German sentence, es: Spanish sentence } or null if card isn't suitable for translation production.
export function translationTask(card) {
  const sentence = (card?.sentence || '').trim();
  const target = (card?.target || '').trim();
  const es = (card?.translation || '').trim();
  if (!sentence || !target || !es) return null;
  if (sentence.split('____').length !== 2) return null;
  if (/[…;]|\.\.\./.test(sentence) || /[…;]|\.\.\./.test(es) || target.includes('/')) return null;
  const de = sentence.replace('____', target);
  if (countWords(de) < 4 || countWords(de) > 13 || countWords(es) < 3) return null;
  return { de, es };
}

// -> { kind: 'exact'|'umlaut'|'close'|'wrong', ok, ratio }
export function gradeTranslation(answer, expected) {
  const a = normalizeSentence(answer);
  const e = normalizeSentence(expected);
  if (a === e) return { kind: 'exact', ok: true, ratio: 1 };

  const sa = normDeStrip(a), se = normDeStrip(e);
  const da = normDeDigraph(a), de = normDeDigraph(e);
  if (sa === se || da === de) return { kind: 'umlaut', ok: true, ratio: 1 };

  const ratio = 1 - levenshtein(sa, se) / Math.max(sa.length, se.length, 1);
  return ratio >= CLOSE_RATIO
    ? { kind: 'close', ok: true, ratio }
    : { kind: 'wrong', ok: false, ratio };
}

// Progressive hint: step 1 reveals first letter + word length, step 2 reveals ~40% of letters.
export function progressiveHint(target, step = 1) {
  const t = String(target || '').trim();
  if (!t) return '';
  return t
    .split(/\s+/)
    .map((word) => {
      const chars = [...word];
      const show = step <= 1 ? 1 : Math.min(chars.length - 1, Math.max(2, Math.ceil(chars.length * 0.45)));
      if (chars.length <= 2) return `${chars[0]}… (${chars.length})`;
      return `${chars.slice(0, show).join('')}${' _'.repeat(chars.length - show)} (${chars.length})`;
    })
    .join('   ');
}
