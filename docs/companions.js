// Story & Teaching Companions: Honig, Bombonig, Corazonig, Coconig & Gemeinonig.
// Plus the 8-chapter interactive travel-map story: "La gran búsqueda de los tacos picantes".
// Pure module (no DOM / no globals) — fully unit-tested in Node.

export const COMPANIONS = {
  honig: {
    id: 'honig',
    name: 'Honig',
    origin: 'como «Honig» (miel)',
    role: 'Guía cálido · Calma y día a día',
    avatar: 'img/char_honig.webp',
    accent: 'var(--yellow)',
    sparkle: '🍯',
    bio: 'Dulce, paciente y amante del Heidehonig, del Tretboot junto al Schlossgarten y de pasear con Fidelio, Famiro y Rosi.',
    tips: [
      'En alemán todos los sustantivos se escriben con mayúscula: der Kaffee, das Brot, die Pflanze.',
      'Como Mr. y Mr. Pflanze: un poquito de agua y 10 minutos tranquilos al día hacen maravillas 🪴.',
      'Enciende el sonido ambiente del kamin «K-Means» (🌿 Calma) para aprender relajado junto al fuego 🔥.',
      'Las palabras terminadas en «-ung», «-heit» o «-keit» son casi siempre femeninas (die).',
    ],
  },
  bombonig: {
    id: 'bombonig',
    name: 'Bombonig',
    origin: 'como «Bonbon» (caramelo)',
    role: 'Maestro juguetón · Combos y pistas',
    avatar: 'img/char_bombonig.webp',
    accent: 'var(--red)',
    sparkle: '🍬',
    bio: 'Chispeante y dulce: celebra tus rachas, sueña con tacos picantes en Oldenburg y siempre guarda una pista amable.',
    tips: [
      'Las partículas «doch», «mal» y «halt» hacen que tu alemán suene natural y cercano.',
      'Con «Ich möchte…» pides cualquier café, pastel o taco con total cortesía en alemán.',
      'Aprender frases completas (chunks) es más rápido que memorizar palabras sueltas.',
      'Cuando encadenas 5 aciertos seguidos, ¡Bombonig saca el confeti!',
    ],
  },
  corazonig: {
    id: 'corazonig',
    name: 'Corazonig',
    origin: 'como «Corazón»',
    role: 'Alma y gramática · Reglas claras',
    avatar: 'img/char_corazonig.webp',
    accent: 'var(--purple)',
    sparkle: '❤️',
    bio: 'Cariñoso y clarísimo: convierte los casos, el Perfekt y las subordinadas en trucos sencillos que se quedan en el corazón.',
    tips: [
      'Truco de oro: «mit, nach, bei, seit, von, zu» piden siempre dativo.',
      'En el Satzklammer (con modales o Perfekt), el segundo verbo viaja al final de la frase.',
      'En subordinadas con «weil», «dass» u «obwohl», el verbo conjugado salta al final.',
      'Con «haben» van casi todos los verbos en Perfekt; «sein» es para movimiento o cambio de estado.',
    ],
  },
  coconig: {
    id: 'coconig',
    name: 'Coconig',
    origin: 'como «Coco»',
    role: 'Explorador · Lutzhansa, Juist & Almtal',
    avatar: 'img/char_coconig.webp',
    accent: 'var(--green)',
    sparkle: '🥥',
    bio: 'Aventurero curioso: vuela en la «Lutzhansa» con papá Lutz y Fidelio, pedalea por Oldenburg y esquía en Grünau im Almtal.',
    tips: [
      'En Oldenburg casi todo el mundo va en bici («Fahrradstadt»): ¡mira siempre el carril bici!',
      'En Juist («Töwerland») no hay coches: llegas en barco o en la «Lutzhansa» con papá Lutz y Fidelio.',
      'En Austria (Grünau im Almtal) te reciben con un cálido «Grüß Gott!» o «Servus!».',
      'Atreverse con tarjetas un nivel por encima (i+1) es el atajo más divertido para subir de nivel.',
    ],
  },
  gemeinonig: {
    id: 'gemeinonig',
    name: 'Gemeinonig',
    origin: 'como «gemein» (travieso / pícaro)',
    role: 'Pícaro · Verbos irregulares y trampas',
    avatar: 'img/char_gemeinonig.webp',
    accent: 'var(--orange)',
    sparkle: '🌶️',
    bio: '¡El travieso adorable del grupo! Esconde el chile picante para los tacos y vigila los verbos irregulares, excepciones y falsos amigos.',
    tips: [
      'Jeje, ¡trampa irregular! Muchos verbos fuertes cambian la vocal con du/er: fahren→fährt, sprechen→spricht, nehmen→nimmt.',
      '¡Ojo con «bekommen»! No es «convertirse», significa «recibir». ¡Casi te pillo!',
      '«Gift» en alemán no es un regalo bonito... ¡significa veneno! Regalo es «das Geschenk».',
      'En alemán «fast» no significa rápido, significa «casi». ¡Una de mis trampas favoritas!',
    ],
  },
};

export const COMPANION_LIST = [
  COMPANIONS.honig,
  COMPANIONS.bombonig,
  COMPANIONS.corazonig,
  COMPANIONS.coconig,
  COMPANIONS.gemeinonig,
];

export const STORY_CHAPTERS = [
  {
    id: 'story_01',
    num: 1,
    cefr: 'A1',
    region: 'Oldenburg (Oldb)',
    title: 'Cap. 1 · Oldenburg: Mett, Grünkohl y ¡sin chile!',
    shortTitle: 'Oldenburg · Sin tacos',
    category: 'Historia · Cap. 1 · Oldenburg: Mett, Grünkohl y sin chile',
    lead: 'honig',
    ambient: 'rain',
    mapX: 43,
    mapY: 36,
    image: 'img/scene_oldenburg_essen.webp',
    summary: 'En Oldenburg hay Mettbrötchen, Grünkohl y Krabbensalat... pero ¡ningún taco picante! Y Gemeinonig se ríe escondiendo el chile.',
    introDe: 'Ein gemütlicher Morgen in Oldenburg…',
    introEs: 'Cae una lluvia suave sobre los tejados de Oldenburg. En la mesa hay Mettbrötchen, Grünkohl y Krabbensalat — deliciosos, sí… pero toda la pandilla sueña con tacos bien picantes con chile. ¡Y el travieso Gemeinonig sabe exactamente dónde se esconden!',
    epilogueEs: '¡Primer capítulo saboreado con calma! Aunque en Oldenburg no aparecieron los tacos todavía, Honig propone dar un paseo relajante junto al agua con Fidelio, Famiro y Rosi.',
  },
  {
    id: 'story_02',
    num: 2,
    cefr: 'A1–A2',
    region: 'Schlossgarten · Oldenburg',
    title: 'Cap. 2 · Fidelio, Famiro, Rosi y Tretboot',
    shortTitle: 'Schlossgarten · Tretboot',
    category: 'Historia · Cap. 2 · Fidelio, Famiro, Rosi y Tretboot',
    lead: 'honig',
    ambient: 'heide',
    mapX: 52,
    mapY: 43,
    image: 'img/scene_tretboot.webp',
    summary: 'Calma en Oldenburg: paseo con Fidelio, manzanas para Famiro y Rosi, y barca a pedales (Tretboot) en el pequeño río del Schlossgarten.',
    introDe: 'Langsam über das Wasser am Schlossgarten…',
    introEs: 'El sol se cuela entre los árboles centenarios del Schlossgarten. Fidelio corre feliz por el sendero, Famiro y Rosi esperan sus manzanas dulces y una barca a pedales (Tretboot) se mece despacio en el pequeño río.',
    epilogueEs: 'Qué paz sobre el agua del Schlossgarten… Al bajar del Tretboot, el viento trae aroma a miel y flores moradas: la siguiente parada es la Heide.',
  },
  {
    id: 'story_03',
    num: 3,
    cefr: 'A2',
    region: 'La Heide en flor',
    title: 'Cap. 3 · La Heide y las trampas de Gemeinonig',
    shortTitle: 'La Heide en flor',
    category: 'Historia · Cap. 3 · La Heide y las trampas de Gemeinonig',
    lead: 'gemeinonig',
    ambient: 'heide',
    mapX: 70,
    mapY: 44,
    image: 'img/scene_heide.webp',
    summary: 'Brezo lila, ovejas y Heidehonig para Honig... hasta que Gemeinonig intenta liar a todos con verbos irregulares.',
    introDe: 'Lila Blumen, warme Luft und ein kleiner Trick…',
    introEs: 'Hasta donde alcanza la vista, la Heide brilla en tonos lila y dorado. Honig huele el Heidehonig recién hecho… pero entre las ovejas asoma Gemeinonig con una sonrisa pícara y un par de verbos irregulares.',
    epilogueEs: '¡Ni las travesuras de Gemeinonig pudieron con tu calma! En la distancia se escucha un pequeño motor de hélice: papá Lutz ya calienta la «Lutzhansa».',
  },
  {
    id: 'story_04',
    num: 4,
    cefr: 'A2',
    region: 'Vuelo «Lutzhansa»',
    title: 'Cap. 4 · En la «Lutzhansa» con papá Lutz y Fidelio',
    shortTitle: 'Vuelo Lutzhansa',
    category: 'Historia · Cap. 4 · En la Lutzhansa con papá Lutz y Fidelio',
    lead: 'coconig',
    ambient: 'ocean',
    mapX: 30,
    mapY: 25,
    image: 'img/scene_lutzhansa.webp',
    summary: 'Papá Lutz pilota su avioneta «Lutzhansa» hacia la costa — ¡hasta Fidelio lleva su propio headset en las orejas!',
    introDe: 'Über den Wolken Richtung Nordsee…',
    introEs: 'Papá Lutz sonríe desde la cabina de su pequeña avioneta de hélice, nuestra querida «Lutzhansa». En el asiento de al lado, Fidelio lleva puesto su propio headset para las orejas mientras despegamos hacia el mar del Norte.',
    epilogueEs: '¡Vuelo perfecto por encima del Wattenmeer! Abajo ya brilla la playa interminable y blanca de la isla de Juist.',
  },
  {
    id: 'story_05',
    num: 5,
    cefr: 'A2–B1',
    region: 'Insel Juist (Nordsee)',
    title: 'Cap. 5 · Isla de Juist: Krabbenbrötchen y olas',
    shortTitle: 'Insel Juist',
    category: 'Historia · Cap. 5 · Isla de Juist: Krabbenbrötchen y olas',
    lead: 'bombonig',
    ambient: 'ocean',
    mapX: 16,
    mapY: 17,
    image: 'img/scene_juist.webp',
    summary: 'Aterrizaje en la isla sin coches, coche de caballos, panecillo de Krabbensalat en el Strandkorb y la brisa del mar del Norte.',
    introDe: 'Meeresluft, Dünen und kein einziges Auto…',
    introEs: 'En Töwerland —la isla mágica de Juist— solo se oyen las olas, las gaviotas y el trote suave de los coches de caballos. Con un Krabbenbrötchen en el Strandkorb el tiempo parece detenerse.',
    epilogueEs: 'Con sal marina en el aire y la mente despejada, volvemos a casa en Oldenburg… donde Mr. y Mr. Pflanze nos esperan en la ventana.',
  },
  {
    id: 'story_06',
    num: 6,
    cefr: 'B1',
    region: 'Hunte · Oldenburg',
    title: 'Cap. 6 · Noche de Grünkohl junto al Hunte',
    shortTitle: 'Fiesta en Oldenburg',
    category: 'Historia · Cap. 6 · Noche de Grünkohl junto al Hunte',
    lead: 'corazonig',
    ambient: 'rain',
    mapX: 46,
    mapY: 54,
    image: 'img/scene_party.webp',
    summary: 'De vuelta en Oldenburg junto a Mr. y Mr. Pflanze: Bürgerbüro, Grünkohl calentito, guitarra y una postal misteriosa desde Austria.',
    introDe: 'Warme Lichter am Abend in Oldenburg…',
    introEs: 'Al anochecer llueve mansamente junto al Hunte. En casa, Mr. y Mr. Pflanze disfrutan de su agüita fresca mientras suena una guitarra, huele a Grünkohl casero y llega una postal nevada desde Austria con una pista sobre el chile picante.',
    epilogueEs: '¡Esa postal lo cambia todo! Las maletas y los esquís están listos: ponemos rumbo a las montañas de Grünau im Almtal.',
  },
  {
    id: 'story_07',
    num: 7,
    cefr: 'B1–B2',
    region: 'Grünau im Almtal',
    title: 'Cap. 7 · Esquí y nieve en Grünau im Almtal',
    shortTitle: 'Almtal · Esquí',
    category: 'Historia · Cap. 7 · Esquí y nieve en Grünau im Almtal',
    lead: 'coconig',
    ambient: 'kamin',
    mapX: 73,
    mapY: 75,
    image: 'img/scene_almtal_ski.webp',
    summary: 'Pistas nevadas entre abetos en Grünau im Almtal, bajadas en esquí y el lago Almsee brillando bajo las montañas.',
    introDe: 'Frischer Pulverschnee im Almtal…',
    introEs: 'El aire alpino de Grünau im Almtal es puro y cristalino. Entre abetos nevados, bajadas suaves en esquí y el lago Almsee reflejando las cumbres, ya casi podemos ver el humo acogedor de nuestra cabaña.',
    epilogueEs: 'Con las mejillas rosadas por la nieve y una sonrisa enorme, abrimos la puerta de la cabaña… ¡nos espera el gran final junto al kamin «K-Means»!',
  },
  {
    id: 'story_08',
    num: 8,
    cefr: 'B2',
    region: 'Cabaña · Almtal',
    title: 'Cap. 8 · Árbol de Navidad, Kamin «K-Means» y ¡tacos picantes!',
    shortTitle: 'K-Means, Navidad y Tacos',
    category: 'Historia · Cap. 8 · Árbol de Navidad, chimenea y tacos picantes',
    lead: 'gemeinonig',
    ambient: 'kamin',
    mapX: 56,
    mapY: 85,
    image: 'img/scene_weihnachten_kamin.svg',
    summary: 'Junto al árbol de Navidad, Mr. y Mr. Pflanze y el calor del kamin «K-Means», Gemeinonig saca su tarro de chile picante: ¡tacos caseros para todos!',
    introDe: 'Am Kamin «K-Means» unter dem Weihnachtsbaum…',
    introEs: 'Afuera nieva en silencio sobre el Almtal. Adentro crepita el kamin «K-Means», brilla el árbol de Navidad, Mr. y Mr. Pflanze reposan en la ventana, Fidelio duerme en la alfombra… y Gemeinonig saca por fin su secreto mejor guardado.',
    epilogueEs: '¡Misión cumplida! Entre tacos picantes caseros, el calor del kamin «K-Means» y toda la pandilla reunida, has recorrido el viaje entero de Oldenburg al Almtal. ¡Wunderbar! 🌶️🎄🔥',
  },
];

export function findChapterByCategory(cat) {
  if (!cat || cat === 'ALL') return null;
  return STORY_CHAPTERS.find(c => c.category === cat) || null;
}

export function getChapterForCard(card) {
  const cid = String(card?.id || '');
  if (!cid.startsWith('story_')) return null;
  return STORY_CHAPTERS.find(c => cid.startsWith(c.id + '_')) || null;
}

const GRAMMAR_TEACHING = {
  g_sein: 'Verbos base «sein/haben» y preguntas W-: fíjate bien en el sujeto (ich/du/er/wir/ihr).',
  g_pres: '¡Trampa irregular de Gemeinonig! En presente algunos verbos cambian la vocal en du/er (e→i, e→ie, a→ä).',
  g_art: 'El artículo depende de género y caso: Nominativo (sujeto), Acusativo (objeto directo) o Dativo.',
  g_modal: 'Satzklammer: el verbo modal va conjugado en posición 2 y el infinitivo cierra al final.',
  g_trenn: 'Verbo separable: el prefijo (auf, mit, ein, ab…) vuela al final en frases principales.',
  g_akk_dat: 'Acusativo vs. Dativo: «mit, nach, bei, seit, von, zu» piden siempre dativo.',
  g_perf: 'Perfekt: «sein» con desplazamiento/cambio de estado; ¡cuidado con participios irregulares en -en!',
  g_praep: 'Wechselpräpositionen: ¿dónde? (Wo → Dativo) vs. ¿adónde? (Wohin → Acusativo).',
  g_praet: '¡Zona traviesa de Gemeinonig! Los verbos irregulares en Präteritum cambian su raíz (ging, sah, sprach…).',
  g_neb: 'Subordinadas con «weil, dass, wenn, obwohl»: el verbo conjugado salta al final.',
  g_konj: 'Konjunktiv II irregular (wäre, hätte, könnte, würde): cortesía, deseos e hipótesis.',
  g_c1: 'Nivel avanzado: genitivo y preposiciones fijas — ¡ni Gemeinonig te frena!',
  a_trampas: '¡Alerta de falso amigo ES→DE de Gemeinonig! No te fíes de cómo suena en español.',
  a_alltag: 'Vocabulario práctico para moverte con calma por Oldenburg y toda Alemania.',
  a_buro: 'Registro profesional alemán: claro, directo y cortés con «Sie».',
};

const TOPIC_DEFAULT_COMPANION = {
  grammatik: 'corazonig',
  gesellschaft: 'corazonig',
  alltag: 'honig',
  essen: 'honig',
  gesundheit: 'honig',
  natur: 'honig',
  freizeit: 'bombonig',
  menschen: 'bombonig',
  ausdruecke: 'bombonig',
  reisen: 'coconig',
  arbeit: 'coconig',
  deutschland: 'coconig',
};

// Irregular / tricky cards where cheeky Gemeinonig loves popping up!
const IRREGULAR_HINT_RE = /(irregular|e→i|e→ie|a→ä|au→äu|falso|trampa|Präteritum|Konjunktiv|genitivo)/i;

export function isStoryCard(card) {
  return String(card?.id || '').startsWith('story_');
}

export function isGemeinonigCard(card) {
  const cid = String(card?.id || '');
  if (cid.startsWith('a_trampas_') || cid.startsWith('g_praet_') || cid.startsWith('g_konj_') || cid.startsWith('g_c1_')) {
    return true;
  }
  if (cid.startsWith('g_pres_') && IRREGULAR_HINT_RE.test(card?.hint || '')) {
    return true;
  }
  return false;
}

export function pickCompanionForCard(card, { isStretch = false } = {}) {
  const full = `${card?.sentence || ''} ${card?.translation || ''}`;
  if (isStoryCard(card)) {
    if (/\bGemeinonig\b/.test(full)) return COMPANIONS.gemeinonig;
    if (/\bHonig\b/.test(full)) return COMPANIONS.honig;
    if (/\bBombonig\b/.test(full)) return COMPANIONS.bombonig;
    if (/\bCorazonig\b/.test(full)) return COMPANIONS.corazonig;
    if (/\bCoconig\b/.test(full)) return COMPANIONS.coconig;
    const ch = STORY_CHAPTERS.find(c => (card.id || '').startsWith(c.id));
    return COMPANIONS[ch?.lead || 'honig'];
  }
  if (isGemeinonigCard(card)) return COMPANIONS.gemeinonig;
  if (isStretch) return COMPANIONS.coconig;
  const cid = String(card?.id || '');
  if (cid.startsWith('g_')) return COMPANIONS.corazonig;
  if (cid.startsWith('c_')) return COMPANIONS.bombonig;
  if (cid.startsWith('a_alltag_') || cid.startsWith('a_buro_')) return COMPANIONS.coconig;
  const tid = TOPIC_DEFAULT_COMPANION[card?.topic] || 'honig';
  return COMPANIONS[tid];
}

export function teachingLineForCard(card, companion, { isStretch = false, isTranslation = false, isVisualOnly = false } = {}) {
  const cid = String(card?.id || '');
  if (isStoryCard(card)) {
    const ch = STORY_CHAPTERS.find(c => cid.startsWith(c.id));
    return ch
      ? `${ch.title}`
      : '¡La gran búsqueda de los tacos picantes!';
  }
  if (isTranslation) {
    return '¡Modo producción! Traduce la idea completa al alemán con calma y a tu manera.';
  }
  if (isVisualOnly) {
    return '¡Reto visual! Mira la ilustración y completa el hueco solo por contexto.';
  }
  if (isStretch) {
    return `¡Reto +1 (${card.cefr})! Un escalón más arriba para subir tu nivel.`;
  }
  for (const [prefix, tip] of Object.entries(GRAMMAR_TEACHING)) {
    if (cid.startsWith(prefix + '_')) return tip;
  }
  const target = String(card?.target || '');
  if (/[äöüß]/i.test(target)) {
    return 'Pista de escritura: esta palabra lleva un carácter especial alemán (ä, ö, ü o ß).';
  }
  if (/^[A-ZÄÖÜ]/.test(target) && !(card?.sentence || '').trim().startsWith('____')) {
    return 'Fíjate en el contexto: aquí encaja un sustantivo o trato formal («Sie/Ihnen»).';
  }
  const tips = companion?.tips || COMPANIONS.honig.tips;
  const hash = [...cid].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return tips[hash % tips.length];
}

export function reactionLine(companion, { ok, exact, errType, combo = 0, target = '', isStory = false }) {
  const id = companion?.id || 'honig';
  if (!ok) {
    if (id === 'gemeinonig') return `¡Jeje, te pillé con «${target}»! Pero la próxima vez seguro que me ganas 🌶️`;
    if (id === 'honig') return `¡Sin prisa! Era «${target}». Respira hondo, la repetiremos pronto con calma.`;
    if (id === 'bombonig') return `¡Uy, casi! Apúntate «${target}» — la próxima cae segurísimo.`;
    if (id === 'corazonig') return `Cada fallo fija mejor la regla: «${target}». ¡Sigue con cariño y ritmo!`;
    return `¡Buen intento de explorador! La palabra exacta era «${target}».`;
  }
  if (!exact) {
    if (errType === 'umlaut') return `¡Muy bien! Solo recuerda la diéresis/ß en «${target}».`;
    if (errType === 'typo') return `¡La sabías! Pequeño baile de dedos en «${target}».`;
    return `¡Bien resuelto con ayuda! «${target}» ya va entrando en memoria.`;
  }
  if (id === 'gemeinonig') return `¡Agh, me pillaste! Ni mi trampa con «${target}» pudo contigo 🌶️`;
  if (combo >= 10) return `¡×${combo} seguidas! Honig, Bombonig, Corazonig, Coconig y hasta Gemeinonig aplauden.`;
  if (combo >= 5) return `¡Racha ×${combo}! Más dulce que Bombonig — ¡qué calma y qué ritmo!`;
  if (isStory) return `¡Escena superada! «${target}» nos acerca un paso más a los tacos picantes.`;
  if (id === 'honig') return `¡Qué suave! «${target}» salió natural y tranquilo.`;
  if (id === 'bombonig') return `¡Dulce acierto! «${target}» directo a tu vocabulario.`;
  if (id === 'corazonig') return `¡De corazón, clavado! Dominas «${target}».`;
  return `¡Ruta despejada! «${target}» superado como un local.`;
}

export function computeStoryProgress(cards, state, isSolidFn) {
  const cardState = state?.cards || {};
  return STORY_CHAPTERS.map((ch) => {
    const chCards = (cards || []).filter(c => (c.id || '').startsWith(ch.id + '_'));
    const seen = chCards.filter(c => Number(cardState[c.id]?.reps || 0) > 0).length;
    const solid = chCards.filter(c => isSolidFn(cardState[c.id])).length;
    return {
      ...ch,
      companion: COMPANIONS[ch.lead],
      total: chCards.length,
      seen,
      solid,
      progressPct: chCards.length ? Math.round((solid / chCards.length) * 100) : 0,
      done: chCards.length > 0 && seen >= chCards.length,
    };
  });
}
