/** Decode docs/cards.json from the packed PWA format or a legacy object array. */

const PACK_VERSION = 1;

export function decodeCards(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || payload.v !== PACK_VERSION || !payload.dicts || !Array.isArray(payload.rows)) {
    throw new Error('Unsupported cards payload');
  }

  const { dicts, rows } = payload;
  return rows.map((row) => ({
    id: row[0],
    category: dicts.category[row[1]],
    cefr: dicts.cefr[row[2]],
    target: row[3],
    hint: row[4],
    sentence: row[5],
    translation: row[6],
    topic: dicts.topic[row[7]],
    img: dicts.img[row[8]],
  }));
}
