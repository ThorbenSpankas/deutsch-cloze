# Deutsch Cloze · FSRS-6 (Spanisch → Deutsch)

App móvil (Android Chrome / iPhone Safari PWA) para practicar alemán por huecos y traducción (**ES → DE**) con **4.467 tarjetas**, **FSRS-6 exacto**, **nivel adaptativo A1–C1**, **12 temas ilustrados ordenables**, teclado rápido `ä/ö/ü/ß`, pronunciación `de-DE` y almacenamiento 100 % local offline.

- **PWA (Móvil y navegador):** `https://thorbenspankas.github.io/deutsch-cloze/`
- **Actualizar desde el móvil:** la PWA comprueba nuevas versiones automáticamente al abrirse con conexión (via Service Worker) y también desde **⚙ → Actualizar app y tarjetas** (o **Recarga limpia**, conservando tu progreso local).

## Novedades v2.3
- **Honig, Bombonig, Corazonig y Coconig + Fidelio, Famiro y Rosi (`docs/companions.js`):** 4 mascotas animadas con personalidad propia (retratos y escena grupal en Oldenburg en `docs/img/char_*.webp`) que enseñan gramática, pistas, expresiones y cultura en cada tarjeta, reaccionan con animaciones físicas y protagonizan una **historia interactiva de 7 capítulos (28 tarjetas A1→B2)** por **Oldenburg (con Fidelio, los caballos Famiro y Rosi y Tretboot en el Schlossgarten), la Heide en flor, la isla de Juist y Grünau im Almtal (Austria)**.
- **94 ilustraciones editoriales (Nano Banana):** 5 de personajes + 12 portadas de tema + 77 escenas específicas por concepto (incl. `scene_tretboot`, `scene_fidelio_pferde`, `scene_heide`, `scene_juist` y `scene_almtal`), zoom al tocar la imagen y modo reto **«Solo imagen»**.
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

## Licencias de datos
- Frases de expansión (`t_*`): [Tatoeba](https://tatoeba.org/) vía OPUS (`de-es`), licencia **CC-BY 2.0 FR**.
- Ranking de frecuencia hablada en alemán: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (`de_50k.txt`), licencia **MIT**.
