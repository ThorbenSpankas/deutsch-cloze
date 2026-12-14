// Story & Teaching Companions: Honig, Bombonig, Corazonig & Coconig.
// Pure module (no DOM / no globals) — fully unit-tested in Node.

export const COMPANIONS = {
  honig: {
    id: 'honig',
    name: 'Honig',
    origin: 'como «Honig» (miel)',
    role: 'Guía cálido · Día a día y calma',
    avatar: 'img/char_honig.webp',
    accent: 'var(--yellow)',
    bio: 'Dulce, paciente y amante del Heidehonig, del Tretboot junto al Schlossgarten y de pasear con Fidelio, Famiro y Rosi.',
    tips: [
      'En alemán todos los sustantivos se escriben con mayúscula: der Kaffee, das Brot, die Heide.',
      'Paso a paso como una gota de Heidehonig: 10 minutos al día valen más que 2 horas una vez al mes.',
      'Lee la frase completa en voz alta con 🔊: tu oído recuerda la música del alemán.',
      'Si una palabra lleva «-ung», «-heit» o «-keit», casi siempre es femenina (die).',
    ],
  },
  bombonig: {
    id: 'bombonig',
    name: 'Bombonig',
    origin: 'como «Bonbon» (caramelo)',
    role: 'Maestro juguetón · Combos, pistas y frases',
    avatar: 'img/char_bombonig.webp',
    accent: 'var(--red)',
    bio: 'Chispeante y festivo: celebra tus rachas, adora los pasteles junto al Lappan de Oldenburg y siempre guarda una pista dulce.',
    tips: [
      '¡Ojo con «bekommen»! No es «convertirse», significa «recibir / conseguir».',
      'Las partículas «doch», «mal» y «halt» hacen que tu alemán suene natural de verdad.',
      'En alemán «fast» no es rápido: significa «casi». ¡Una trampa clásica para hispanohablantes!',
      '«Gift» en alemán no es un regalo bonito... ¡significa veneno! Regalo es «das Geschenk».',
    ],
  },
  corazonig: {
    id: 'corazonig',
    name: 'Corazonig',
    origin: 'como «Corazón»',
    role: 'Alma y gramática · Reglas con sentido',
    avatar: 'img/char_corazonig.webp',
    accent: 'var(--purple)',
    bio: 'Cariñoso y clarísimo: convierte los casos, el Perfekt y las subordinadas en trucos sencillos que se quedan en el corazón.',
    tips: [
      'Truco de oro: «mit, nach, bei, seit, von, zu» piden siempre dativo.',
      'En el Satzklammer (con modales o Perfekt), el segundo verbo viaja al final de la frase.',
      'En frases subordinadas con «weil», «dass» u «obwohl», el verbo conjugado salta al final.',
      'Con «haben» van casi todos los verbos en Perfekt; «sein» es para movimiento o cambio de estado.',
    ],
  },
  coconig: {
    id: 'coconig',
    name: 'Coconig',
    origin: 'como «Coco»',
    role: 'Explorador · Oldenburg, Juist, Heide & Almtal',
    avatar: 'img/char_coconig.webp',
    accent: 'var(--green)',
    bio: 'Curioso y aventurero: pedalea por Oldenburg, cruza en ferry a Juist, camina por la Heide y sube hasta Grünau im Almtal.',
    tips: [
      'En Oldenburg casi todo el mundo va en bici («Fahrradstadt»): ¡fíjate siempre en el carril bici!',
      'En la isla de Juist («Töwerland») no hay coches: todo se mueve a pie, en bici o en «Pferdekutsche».',
      'En Austria (como en Grünau im Almtal) suelen saludar con un cálido «Grüß Gott!» o «Servus!».',
      'Atreverse con tarjetas un nivel por encima (i+1) es el atajo más rápido para subir de nivel.',
    ],
  },
};

export const COMPANION_LIST = [
  COMPANIONS.honig,
  COMPANIONS.bombonig,
  COMPANIONS.corazonig,
  COMPANIONS.coconig,
];

export const STORY_CHAPTERS = [
  {
    id: 'story_01',
    num: 1,
    cefr: 'A1',
    title: 'Cap. 1 · Llegada a Oldenburg',
    category: 'Historia · Cap. 1 · Llegada a Oldenburg',
    lead: 'honig',
    image: 'img/scene_zug.webp',
    summary: 'Honig, Bombonig, Corazonig y Coconig llegan en tren a Oldenburg y estrenan piso junto al Schlossgarten.',
  },
  {
    id: 'story_02',
    num: 2,
    cefr: 'A1–A2',
    title: 'Cap. 2 · Fidelio, Famiro, Rosi y Tretboot',
    category: 'Historia · Cap. 2 · Fidelio, Famiro, Rosi y Tretboot',
    lead: 'honig',
    image: 'img/scene_tretboot.webp',
    summary: 'Paseo con Fidelio, manzanas para los caballos Famiro y Rosi, y barca a pedales (Tretboot) junto al Schlossgarten.',
  },
  {
    id: 'story_03',
    num: 3,
    cefr: 'A1–A2',
    title: 'Cap. 3 · En bici y panadería por Oldenburg',
    category: 'Historia · Cap. 3 · En bici y panadería por Oldenburg',
    lead: 'bombonig',
    image: 'img/scene_fahrrad.webp',
    summary: 'Pan fresco junto al Lappan, tarta de manzana para Bombonig y ruta ciclista por Oldenburg.',
  },
  {
    id: 'story_04',
    num: 4,
    cefr: 'A2',
    title: 'Cap. 4 · Paseo por la Heide en flor',
    category: 'Historia · Cap. 4 · Paseo por la Heide en flor',
    lead: 'honig',
    image: 'img/scene_heide.webp',
    summary: 'Brezo lila en flor, ovejas Heidschnucken entre abedules, Fidelio olfateando y Heidehonig para Honig.',
  },
  {
    id: 'story_05',
    num: 5,
    cefr: 'A2–B1',
    title: 'Cap. 5 · En ferry a la isla de Juist',
    category: 'Historia · Cap. 5 · En ferry a la isla de Juist',
    lead: 'coconig',
    image: 'img/scene_juist.webp',
    summary: 'Ferry al «Töwerland» sin coches, coche de caballos, sillas de playa y tarde acogedora con lluvia.',
  },
  {
    id: 'story_06',
    num: 6,
    cefr: 'B1',
    title: 'Cap. 6 · Trámites y fiesta en Oldenburg',
    category: 'Historia · Cap. 6 · Trámites y fiesta en Oldenburg',
    lead: 'corazonig',
    image: 'img/scene_party.webp',
    summary: 'Del Bürgerbüro Oldenburg a una noche con sopa casera, Fidelio en la cocina, guitarra y brindis junto al Hunte.',
  },
  {
    id: 'story_07',
    num: 7,
    cefr: 'B1–B2',
    title: 'Cap. 7 · Grünau im Almtal (Austria)',
    category: 'Historia · Cap. 7 · Grünau im Almtal (Austria)',
    lead: 'coconig',
    image: 'img/scene_almtal.webp',
    summary: 'Senderos alpinos en Grünau im Almtal, el lago Almsee esmeralda y expresiones B2 entre montañas.',
  },
];

const GRAMMAR_TEACHING = {
  g_sein: 'Verbos base «sein/haben» y preguntas W-: fíjate bien en el sujeto (ich/du/er/wir/ihr).',
  g_pres: 'En presente algunos verbos cambian la vocal en 2.ª/3.ª sg. (e→i, e→ie, a→ä).',
  g_art: 'El artículo depende de género y caso: Nominativo (sujeto), Acusativo (objeto directo) o Dativo.',
  g_modal: 'Satzklammer: el verbo modal va conjugado en posición 2 y el infinitivo cierra al final.',
  g_trenn: 'Verbo separable: el prefijo (auf, mit, ein, ab…) vuela al final en frases principales.',
  g_akk_dat: 'Acusativo vs. Dativo: «mit, nach, bei, seit, von, zu» piden siempre dativo.',
  g_perf: 'Perfekt: «sein» con desplazamiento/cambio de estado; «haben» en la gran mayoría.',
  g_praep: 'Wechselpräpositionen: ¿dónde? (Wo → Dativo) vs. ¿adónde? (Wohin → Acusativo).',
  g_praet: 'En narración escrita y con «sein/haben/modales» los alemanes prefieren Präteritum.',
  g_neb: 'Subordinadas con «weil, dass, wenn, obwohl»: el verbo conjugado salta al final.',
  g_konj: 'Konjunktiv II (wäre, hätte, könnte, würde): perfecto para cortesía e hipótesis.',
  g_c1: 'Nivel avanzado: presta atención al genitivo y a la preposición fija de cada verbo.',
  a_trampas: '¡Alerta de falso amigo ES→DE! No te fíes de cómo suena en español.',
  a_alltag: 'Vocabulario práctico para moverte como local en Oldenburg y toda Alemania.',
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

export function isStoryCard(card) {
  return String(card?.id || '').startsWith('story_');
}

export function pickCompanionForCard(card, { isStretch = false } = {}) {
  const full = `${card?.sentence || ''} ${card?.translation || ''}`;
  if (isStoryCard(card)) {
    if (/\bHonig\b/.test(full)) return COMPANIONS.honig;
    if (/\bBombonig\b/.test(full)) return COMPANIONS.bombonig;
    if (/\bCorazonig\b/.test(full)) return COMPANIONS.corazonig;
    if (/\bCoconig\b/.test(full)) return COMPANIONS.coconig;
    const ch = STORY_CHAPTERS.find(c => (card.id || '').startsWith(c.id));
    return COMPANIONS[ch?.lead || 'honig'];
  }
  if (isStretch) return COMPANIONS.coconig;
  const cid = String(card?.id || '');
  if (cid.startsWith('g_')) return COMPANIONS.corazonig;
  if (cid.startsWith('a_trampas_') || cid.startsWith('c_')) return COMPANIONS.bombonig;
  if (cid.startsWith('a_alltag_') || cid.startsWith('a_buro_')) return COMPANIONS.coconig;
  const tid = TOPIC_DEFAULT_COMPANION[card?.topic] || 'honig';
  return COMPANIONS[tid];
}

export function teachingLineForCard(card, companion, { isStretch = false, isTranslation = false, isVisualOnly = false } = {}) {
  const cid = String(card?.id || '');
  if (isStoryCard(card)) {
    const ch = STORY_CHAPTERS.find(c => cid.startsWith(c.id));
    return ch
      ? `${ch.title}: ¡sigue nuestra aventura!`
      : '¡Aventura de Honig, Bombonig, Corazonig y Coconig!';
  }
  if (isTranslation) {
    return '¡Modo producción! Traduce la idea completa al alemán sin miedo a probar tu propia variante.';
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
    if (id === 'honig') return `¡Sin prisa! Era «${target}». La repetiremos pronto y verás que se queda.`;
    if (id === 'bombonig') return `¡Uy, casi! Apúntate «${target}» — la próxima cae segurísimo.`;
    if (id === 'corazonig') return `Cada fallo fija mejor la regla: «${target}». ¡Sigue con cariño y ritmo!`;
    return `¡Buen intento de explorador! La palabra exacta era «${target}».`;
  }
  if (!exact) {
    if (errType === 'umlaut') return `¡Muy bien! Solo recuerda la diéresis/ß en «${target}».`;
    if (errType === 'typo') return `¡La sabías! Pequeño baile de dedos en «${target}».`;
    return `¡Bien resuelto con ayuda! «${target}» ya va entrando en memoria.`;
  }
  if (combo >= 10) return `¡×${combo} seguidas! Toda la pandilla (Honig, Bombonig, Corazonig y Coconig) te aplaude.`;
  if (combo >= 5) return `¡Racha ×${combo}! Más dulce que Bombonig — ¡sigue así!`;
  if (isStory) return `¡Capítulo en marcha! «${target}» encaja perfecto en la historia.`;
  if (id === 'honig') return `¡Qué suave! «${target}» salió natural y redondo.`;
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
