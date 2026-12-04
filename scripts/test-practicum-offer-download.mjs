import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const source = readFileSync(new URL('../products/codex-for-leaders/research/prototype/script.js', import.meta.url), 'utf8');
function setup() {
  const listeners = new Map(), downloads = [];
  const offer = { href: 'https://example.test/documents/practicum/invoice-offer-3-lessons.pdf', addEventListener(type, fn) { listeners.set(type, fn); } };
  const node = { value: '', dataset: {}, elements: { namedItem: () => ({ value: '' }) }, querySelector() { return this; }, addEventListener() {} };
  const document = {
    querySelector: s => s === '.hero-portrait-scene' ? null : node,
    querySelectorAll: s => s === '[data-offer-preview]' ? [offer] : [],
    body: { appendChild() {} },
    createElement() { return { click() { downloads.push({ href: this.href, filename: this.download }); }, remove() {} }; },
  };
  vm.runInNewContext(source, { document, window: {}, Date });
  return { downloads, click(overrides = {}) { listeners.get('click')?.({ button: 0, currentTarget: offer, preventDefault() { throw new Error('Native PDF preview must remain available'); }, ...overrides }); } };
}
test('normal click downloads the same PDF and leaves native preview navigation intact', () => {
  const s = setup(); s.click();
  assert.deepEqual(s.downloads, [{ href: 'https://example.test/documents/practicum/invoice-offer-3-lessons.pdf', filename: 'invoice-offer-3-lessons.pdf' }]);
});
test('keyboard activation downloads the PDF too', () => {
  const s = setup(); s.click({ detail: 0 }); assert.equal(s.downloads.length, 1);
});
for (const modifier of ['ctrlKey','metaKey','shiftKey','altKey']) test('modified click preserves browser behavior: ' + modifier, () => {
  const s = setup(); s.click({ [modifier]: true }); assert.equal(s.downloads.length, 0);
});
test('non-primary clicks do not create an extra download', () => {
  const s = setup(); s.click({ button: 1 }); assert.equal(s.downloads.length, 0);
});
