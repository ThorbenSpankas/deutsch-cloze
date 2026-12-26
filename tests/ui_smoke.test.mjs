import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const DOCS = path.join(ROOT, 'docs');

function makeElement(id = '', tag = 'div') {
  const classes = new Set();
  const children = [];
  const attrs = new Map();
  return {
    id,
    tagName: tag.toUpperCase(),
    style: {},
    dataset: {},
    value: '',
    checked: false,
    disabled: false,
    textContent: '',
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v); children.length = 0; },
    children,
    classList: {
      add: (...cs) => cs.forEach(c => classes.add(c)),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
      contains: (c) => classes.has(c),
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v).split(/\s+/).filter(Boolean).forEach(c => classes.add(c)); },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    removeAttribute: (k) => attrs.delete(k),
    appendChild: (node) => { children.push(node); if (node?.id) elements.set(node.id, node); return node; },
    focus: () => {},
    setSelectionRange: () => {},
    click: () => {},
  };
}

const elements = new Map();

test('index.html inline module boots, renders cards, sorts topics, runs placement, and grades answers cleanly', async () => {
  const html = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
  assert.match(html, /<script type="module" src="app\.js"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="app\.css">/);
  const scriptSource = fs.readFileSync(path.join(DOCS, 'app.js'), 'utf8');
  assert.ok(scriptSource.includes("from './cards_codec.js'"), 'Deck codec import missing');

  // Seed all static HTML IDs into fake DOM
  elements.clear();
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    const id = m[1];
    elements.set(id, makeElement(id));
  }
  elements.get('cfg-daily-limit').value = '30';
  elements.get('cfg-show-images').checked = true;
  elements.get('cfg-sound-fx').checked = true;
  elements.get('cfg-translate-mode').checked = true;
  elements.get('topic-sort').value = 'recommended';

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  globalThis.window = {
    addEventListener: () => {},
    matchMedia: () => ({ matches: true, addEventListener: () => {} }),
  };
  globalThis.document = {
    hidden: false,
    documentElement: makeElement('html', 'html'),
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => [],
    createElement: (tag) => makeElement('', tag),
    createTextNode: (text) => ({ textContent: String(text) }),
    addEventListener: () => {},
  };
  globalThis.fetch = async (url) => {
    const fname = String(url).replace(/^\.\//, '');
    const data = fs.readFileSync(path.join(DOCS, fname), 'utf8');
    return { ok: true, json: async () => JSON.parse(data) };
  };

  // Rewrite relative imports inside app.js to absolute file URLs in docs/
  const rewritten = scriptSource.replace(
    /from\s+'\.\/([^']+)'/g,
    (_, file) => `from '${pathToFileURL(path.join(DOCS, file)).href}'`
  );
  const tmpFile = path.join(ROOT, 'tests', '.tmp_index_smoke.mjs');
  fs.writeFileSync(tmpFile, rewritten, 'utf8');

  try {
    await import(pathToFileURL(tmpFile).href + `?t=${Date.now()}`);

    // 1. App booted, rendered initial card & onboarding
    assert.equal(elements.get('onboard-card').style.display, 'block');
    assert.ok(elements.get('cloze-input'), 'Cloze input rendered');
    assert.equal(elements.get('badge-topics').textContent, '12');

    // 2. Pick B1 starting level -> hides onboarding & updates header pill
    window.pickInitialLevel('B1');
    assert.equal(elements.get('onboard-card').style.display, 'none');
    assert.ok(elements.get('btn-level-pill').textContent.includes('B1'));

    // 3. Switch to Topics tab & test every sort mode + search + CEFR filter
    window.switchTab('topics');
    const grid = elements.get('topics-grid');
    assert.ok(grid.innerHTML.includes('Comida y bebida'), 'Topics grid rendered');
    assert.ok(grid.innerHTML.includes('img/topic_essen.webp'), 'Nano Banana artwork referenced in grid');
    elements.get('topic-sort').value = 'level_asc';
    window.renderTopics();
    assert.ok(grid.innerHTML.includes('Gramática'));
    window.setTopicCefrChip('B2');
    assert.ok(grid.innerHTML.includes('article class="topic-card'));
    window.setTopicCefrChip('ALL');

    // 4. Select a specific topic -> switches back to practice with active filter chip
    window.selectTopic('essen');
    assert.ok(elements.get('active-filters').innerHTML.includes('Comida y bebida'));
    assert.equal(elements.get('hero-topic-title').textContent, 'Comida y bebida');

    // 5. Submit a wrong answer -> shows override button (no jarring shake), then click override -> calm self-paced next button + XP & streak
    elements.get('cloze-input').value = 'totallywronganswerxyz';
    window.submitAnswer();
    assert.equal(elements.get('btn-override').style.display, 'inline-block');
    assert.equal(elements.get('study-card').classList.contains('shake'), false);
    assert.ok(elements.get('fb-text').textContent.includes('Casi'));
    window.overrideCorrect();
    assert.equal(elements.get('btn-override').style.display, 'none');
    assert.equal(elements.get('btn-next').style.display, 'inline-block');
    assert.ok(elements.get('fb-text').textContent.startsWith('✓'));
    assert.ok(elements.get('footer-today').textContent.includes('🔥 1'));
    assert.ok(!elements.get('footer-today').textContent.includes('· 0 XP'));

    // 5b. Lightbox, Solo imagen toggle, and Corazonig showTrans fix work cleanly
    window.openLightbox();
    assert.equal(elements.get('lightbox').classList.contains('open'), true);
    window.closeLightbox();
    window.toggleVisualChallenge();
    assert.equal(elements.get('btn-visual-mode').textContent, 'Solo imagen ✓');
    window.toggleVisualChallenge();
    window.showTrans();
    assert.equal(elements.get('companion-name').textContent, 'Corazonig');

    // 6. Test progressive hint & German special character insertion
    window.loadNext();
    window.showHint();
    assert.ok(elements.get('hint-box').children.length > 0);
    elements.get('cloze-input').value = '';
    window.insertChar('ä');
    assert.ok(['ä', 'Ä'].includes(elements.get('cloze-input').value));

    // 7. Run complete adaptive placement test from start to finish
    window.startPlacement();
    assert.equal(elements.get('placement-card').style.display, 'block');
    for (let i = 0; i < 10; i++) {
      if (elements.get('placement-card').style.display === 'none') break;
      window.skipPlacementItem();
      window.nextPlacementStep();
    }
    assert.equal(elements.get('placement-card').style.display, 'none');
    assert.equal(elements.get('study-card').style.display, 'block');
    assert.ok(elements.get('btn-level-pill').textContent.includes('A1'));

    // 8. Level view renders all 5 mascots, 5 CEFR rows and badges cleanly
    window.switchTab('level');
    assert.ok(elements.get('squad-grid').innerHTML.includes('Honig'));
    assert.ok(elements.get('squad-grid').innerHTML.includes('Bombonig'));
    assert.ok(elements.get('squad-grid').innerHTML.includes('Corazonig'));
    assert.ok(elements.get('squad-grid').innerHTML.includes('Coconig'));
    assert.ok(elements.get('squad-grid').innerHTML.includes('Gemeinonig'));
    assert.ok(elements.get('lvl-breakdown').innerHTML.includes('A1'));
    assert.ok(elements.get('lvl-breakdown').innerHTML.includes('C1'));
    assert.ok(elements.get('badges-grid').innerHTML.includes('Primera chispa'));

    // 8b. Interactive Journey Map, Ambient soundscapes + dreamy melody, and full Storybook Chapter Intro -> 4 Scenes -> Epilogue flow
    window.switchTab('journey');
    assert.ok(elements.get('story-map-wrap').innerHTML.includes('Insel Juist'));
    assert.ok(elements.get('story-map-wrap').innerHTML.includes('Oldenburg (Oldb)'));
    assert.ok(elements.get('story-map-wrap').innerHTML.includes('Grünau im Almtal'));
    window.selectMapStop(7);
    assert.ok(elements.get('map-stop-preview').innerHTML.includes('Navidad'));
    window.toggleAmbientDrawer();
    window.setAmbientMode('kamin');
    assert.ok(elements.get('btn-ambient-pill').innerHTML.includes('K-Means'));
    window.toggleAmbientMusic();
    assert.equal(elements.get('btn-ambient-music').classList.contains('active'), false);
    window.toggleAmbientMusic();
    assert.equal(elements.get('btn-ambient-music').classList.contains('active'), true);
    window.setAmbientMode('off');

    // Open Chapter 1 storybook intro -> launch 4 scenes -> complete chapter -> warm epilogue to Chapter 2!
    window.enterMapChapter(0);
    assert.equal(elements.get('story-stage-card').style.display, 'block');
    assert.equal(elements.get('study-card').style.display, 'none');
    assert.ok(elements.get('stage-prose').textContent.includes('Oldenburg'));
    window.launchChapterScenes(0);
    assert.equal(elements.get('story-stage-card').style.display, 'none');
    assert.equal(elements.get('study-card').style.display, 'block');
    assert.ok(elements.get('story-trail-bar').classList.contains('show'));
    assert.ok(elements.get('story-trail-label').textContent.includes('Escena 1 de 4'));
    for (let s = 0; s < 4; s++) window.loadNext();
    assert.equal(elements.get('story-stage-card').style.display, 'block');
    assert.ok(elements.get('stage-kicker').textContent.includes('Capítulo 1 completado'));
    assert.ok(elements.get('stage-actions').innerHTML.includes('Schlossgarten'));

    window.toggleStoryChapters();
    assert.ok(elements.get('story-chapters').innerHTML.includes('Oldenburg'));
    window.startStory();
    assert.ok(elements.get('active-filters').innerHTML.includes('Historia'));
    window.tapCompanion();
    assert.ok(elements.get('companion-text').textContent.length > 10);

    // 9. Settings modal & updateApp work cleanly
    window.openSettingsModal();
    await window.updateApp();
    assert.ok(elements.get('cfg-status').textContent.includes('4499 tarjetas'));
    assert.ok(elements.get('cfg-status').textContent.includes('99 ilustraciones'));
    window.closeSettingsModal();
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});
