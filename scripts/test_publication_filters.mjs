import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const script = readFileSync(new URL('../assets/js/publications.js', import.meta.url), 'utf8');
function element(extra = {}) {
  return Object.assign({ value: '', hidden: false, textContent: '', handlers: {}, children: [],
    addEventListener(type, fn) { this.handlers[type] = fn; },
    appendChild(child) { this.children.push(child); }, focus() {}
  }, extra);
}
function setup(query = '') {
  const cards = [
    element({ textContent: 'Published malaria Abrams', dataset: { category: 'manuscripts', filterYear: '2025', topics: 'Infectious diseases' } }),
    element({ textContent: 'Published splines Abrams', dataset: { category: 'manuscripts', filterYear: '2026', topics: 'Statistical methods' } }),
    element({ textContent: 'Beynaerts accepted splines Abrams', dataset: { category: 'accepted', year: '2027', filterYear: '2026', topics: 'Statistical methods' } }),
    element({ textContent: 'Gozzi accepted RespiCast Abrams', dataset: { category: 'accepted', year: '2027', filterYear: '2026', topics: 'Infectious diseases' } })
  ];
  const ids = {};
  for (const id of ['pub-search', 'pub-year', 'pub-topic', 'pub-status', 'pub-count', 'no-results', 'pub-reset', 'publication-filters', 'accepted-count']) ids[id] = element();
  ids['journal-publications'] = element({ querySelectorAll: () => cards.slice(0, 2) });
  ids['accepted-publications'] = element({ querySelectorAll: () => cards.slice(2) });
  vm.runInNewContext(script, { document: { getElementById: id => ids[id], createElement: () => element() }, window: { location: { search: query } }, URLSearchParams });
  const change = (id, value) => { ids[id].value = value; ids[id].handlers[id === 'pub-search' ? 'input' : 'change'](); };
  const visible = () => cards.filter(c => !c.hidden).map(c => c.textContent);
  return { ids, cards, change, visible };
}
let t = setup();
assert.equal(t.visible().length, 4);
t.change('pub-search', 'malaria');
assert.deepEqual(t.visible(), ['Published malaria Abrams']);
assert.equal(t.ids['accepted-publications'].hidden, true);
t.change('pub-search', 'beynaerts');
assert.equal(t.visible().length, 1);
assert.equal(t.cards[2].hidden, false);
assert.equal(t.ids['accepted-count'].textContent, '1');
t.change('pub-topic', 'Infectious diseases');
assert.equal(t.visible().length, 0);
assert.equal(t.ids['no-results'].hidden, false);
assert.equal(t.ids['accepted-publications'].hidden, true);
t.ids['pub-reset'].handlers.click();
assert.equal(t.visible().length, 4);
t.change('pub-status', 'accepted');
assert.equal(t.visible().length, 2);
t.change('pub-year', '2025');
assert.equal(t.visible().length, 0);
t.change('pub-year', '2026');
assert.equal(t.visible().length, 2); // Acceptance year, not the build/default date.
t.change('pub-topic', 'Statistical methods');
assert.deepEqual(t.visible(), ['Beynaerts accepted splines Abrams']);
t.ids['pub-reset'].handlers.click();
t.change('pub-status', 'published');
assert.equal(t.visible().length, 2);
assert.equal(t.ids['accepted-publications'].hidden, true);
t = setup('?year=2026&status=published');
assert.deepEqual(t.visible(), ['Published splines Abrams']);
t = setup('?status=accepted');
assert.equal(t.visible().length, 2);
assert.equal(t.ids['accepted-publications'].hidden, false);
console.log('PASS: accepted/published search, combined filters, acceptance year, empty sections, reset and chart/summary links.');
