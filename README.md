# Deutsch Cloze · FSRS-6 (Spanisch → Deutsch)

App móvil (Android Chrome / iPhone Safari PWA) para practicar alemán por huecos y traducción (**ES → DE**) con **4.467 tarjetas**, **FSRS-6 exacto**, **nivel adaptativo A1–C1**, **12 temas ilustrados ordenables**, teclado rápido `ä/ö/ü/ß`, pronunciación `de-DE` y almacenamiento 100 % local offline.

- **PWA (Móvil y navegador):** `https://thorbenspankas.github.io/deutsch-cloze/`
- **Actualizar desde el móvil:** la PWA comprueba nuevas versiones automáticamente al abrirse con conexión (via Service Worker) y también desde **⚙ → Actualizar app y tarjetas** (o **Recarga limpia**, conservando tu progreso local).

## Novedades v3.0 · Ambient Storybook Edition
- **Mapa interactivo del viaje («Viaje»):** recorre punto por punto **Oldenburg** (Mettbrötchen, Grünkohl, Krabbensalat, Fidelio, Famiro & Rosi y Tretboot en el Schlossgarten), **la Heide en flor**, el vuelo en la avioneta **«Lutzhansa»** de papá Lutz (¡con Fidelio llevando su propio headset!) hasta la isla sin coches de **Juist**, y el invierno esquiando en **Grünau im Almtal (Austria)** hasta el gran final frente al **árbol de Navidad y la chimenea** con tacos caseros con chile picante (8 capítulos, 32 tarjetas A1→B2).
- **5 mascotas animadas (`docs/companions.js`):** **Honig, Bombonig, Corazonig, Coconig** y el travieso **Gemeinonig** (especialista en verbos irregulares, trampas y falsos amigos).
- **Sonido ambiente y atmósfera relajante (`docs/ambient.js`):** 4 paisajes sonoros 100 % offline sintetizados con Web Audio (*Nordsee · Juist*, *Lluvia en Oldenburg*, *Heide & Schlossgarten*, *Chimenea · Almtal*), partículas ambientales suaves y tonos acústicos cálidos de celesta.
- **99 ilustraciones editoriales:** 6 de personajes/grupo + 12 portadas de tema + 80 escenas WebP (Nano Banana) + escena animada de chimenea y árbol de Navidad (`scene_weihnachten_kamin.svg`).
- **Experiencia lúdica y motivadora (`docs/fun.js`):** racha diaria (`🔥`), combos (`⚡ ×5`, `🔥 ×10`), XP diaria y barra de progreso, 12 medallas desbloqueables, sonidos suaves sintetizados (marimba Web Audio, 100 % offline) y confeti en hitos y subidas de nivel.
- **Nivel adaptativo (A1–C1) y test rápido:** elige tu nivel inicial o haz el test adaptativo de 8 preguntas (`docs/level.js`). La app ajusta dinámicamente la dificultad (`i+1` cuando aciertas ≥ 85 %, refuerzo `i-1` cuando bajas de 62 %) con histéresis suave para subir o bajar de nivel sin saltos bruscos.
- **12 temas ilustrados con ordenación y filtros:** todas las tarjetas (núcleo + 3.800 frases Tatoeba) están clasificadas en 12 temas (`tools/classify_topics.py` → `docs/topics.json` + ilustraciones en `docs/img/*.webp`). Ordena por *Recomendado*, *Más débiles*, *Pendientes hoy*, *Nivel A1↔C1*, *Progreso*, *Cantidad* o *A–Z*, filtra por nivel CEFR y despliega subtemas (p. ej. bloques de Gramática).
- **FSRS-6 exacto + salud por tema:** paridad 1:1 con `py-fsrs` (`docs/fsrs.js`), meta diaria configurable (15/30/50 nuevas + botón `+10`), refuerzo en temas débiles (`×0,7`, booster `R < 0,85`) y aceleración en temas fuertes (`×1,15`).
- **Mejor experiencia diaria:** pista contextual visible sin penalización, pista progresiva de letras, teclas rápidas `ä ö ü ß`, tolerancia a diéresis/errores tipográficos, botón **«También era correcto ✓»** para variantes válidas, modo traducción **ES → DE** en tarjetas conocidas y audio alemán (`🔊`).

## Actualizar datos y tests
```bash
python3 export_static.py
node --test tests/*.test.mjs
.venv/bin/python tests/test_fsrs_parity.py
```

`docs/cards.json` se publica en formato compacto (diccionarios + filas) para reducir el payload inicial. `export_static.py` y el workflow de GitHub Actions escriben ese formato; la PWA lo decodifica en `docs/cards_codec.js` al mismo objeto de tarjeta que usa FSRS. CSS y JS de la app viven en `docs/app.css` y `docs/app.js` para que el navegador y el Service Worker puedan cachearlos por separado.

## Licencias de datos
- Frases de expansión (`t_*`): [Tatoeba](https://tatoeba.org/) vía OPUS (`de-es`), licencia **CC-BY 2.0 FR**.
- Ranking de frecuencia hablada en alemán: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (`de_50k.txt`), licencia **MIT**.
