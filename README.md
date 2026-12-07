# Deutsch Cloze · FSRS (Spanisch → Deutsch)

App móvil (Google Phone / Android Chrome PWA) para practicar alemán por huecos (**ES → DE**) con **4.467 tarjetas** (`667` núcleo estructurado + `3.800` frases reales A2–C1), **FSRS-5**, **árbol asíncrono multi-ruta (KST + regla del 85 %)** y almacenamiento 100 % local offline.

- **PWA (Android / Google Phone):** `https://thorbenspankas.github.io/deutsch-cloze/`
- **Actualizar o añadir frases:** editar `custom_cards.json` (o ejecutar `build_deck.py` / `import_tatoeba.py` / `export_static.py`) y hacer push a `main`.

## Licencias de datos
- Frases de expansión (`t_*`): [Tatoeba](https://tatoeba.org/) vía OPUS (`de-es`), licencia **CC-BY 2.0 FR**.
- Ranking de frecuencia hablada en alemán: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (`de_50k.txt`), licencia **MIT**.
