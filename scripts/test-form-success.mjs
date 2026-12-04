import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const consentSource = readFileSync(new URL('../src/components/CookieConsent.astro', import.meta.url), 'utf8').match(/<script is:inline>([\s\S]*?)<\/script>/)[1];
const formSource = readFileSync(new URL('../products/codex-for-leaders/research/prototype/script.js', import.meta.url), 'utf8');
function setup(consent = 'accepted', response = { ok: true, status: 200, json: async () => ({ status: 'mail_sent' }) }, formConsent = '1', phone = '+7 (999) 123-45-67', contact = '@private_test', message = 'Private message') {
  const listeners = new Map(), google = [], yandex = [], dispatched = [];
  const values = new Map(Object.entries({ name: 'Private name', contact, phone, message, tariff: '3 занятия', source: 'Private source', privacy_consent: formConsent, privacy_consent_version: '2026-12-04' }));
  const nodes = new Map();
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { hidden: true, disabled: false, dataset: {}, value: '', textContent: '', focus() {}, addEventListener(type, fn) { listeners.set(`${selector}:${type}`, fn); } });
    return nodes.get(selector);
  };
  const root = node('[data-cookie-consent]');
  root.dataset = { yandexId: '123', googleId: 'G-TEST123' };
  root.querySelector = node;
  const form = node('#question-form');
  form.dataset = { endpoint: 'https://example.test/form', contactFormId: '7' };
  form.querySelector = node;
  form.hidden = false;
  form.elements = { namedItem: name => ({ value: values.get(name) }) };
  form.reset = () => { values.set('tariff', ''); };
  node('#application-tariff').value = '3 занятия';
  const applicationCta = node('application-cta');
  applicationCta.dataset = { tariff: '1 занятие', applicationSource: 'Тариф: 1 занятие' };
  const document = {
    querySelector: selector => selector === '.hero-portrait-scene' ? null : node(selector),
    querySelectorAll: selector => selector === '[data-application-source]' ? [applicationCta] : [], createElement: () => ({}), head: { appendChild() {} },
    addEventListener(type, fn) { listeners.set(`document:${type}`, fn); },
    dispatchEvent(event) { dispatched.push(event); listeners.get(`document:${event.type}`)?.(event); },
  };
  let requests = 0;
  const context = vm.createContext({ document, window: { ym: (...args) => yandex.push(args), gtag: (...args) => google.push(args), location: { reload() {} } },
    localStorage: { getItem: () => consent, setItem: (key, value) => { consent = value; } }, Date,
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    FormData: class { get(key) { return values.get(key); } set(key, value) { values.set(key, value); } },
    AbortSignal: { timeout: () => ({}) },
    fetch: async () => { requests++; if (response instanceof Error) throw response; return response; },
  });
  vm.runInContext(consentSource, context);
  vm.runInContext(formSource, context);
  return { google, yandex, dispatched, submit: () => listeners.get('#question-form:submit')({ preventDefault() {} }), requests: () => requests, status: node('#application-status'), button: node('button[type="submit"]'), fields: values, form, panel: node('#application-success'), restart: () => listeners.get('application-cta:click')(), tariff: node('#application-tariff') };
}
const success = s => s.google.filter(args => args[1] === 'form_success');
test('confirmed submission reports one sanitized event to each counter before reset', async () => {
  const s = setup(); await s.submit();
  assert.equal(success(s).length, 1);
  assert.equal(s.yandex.filter(args => args[1] === 'reachGoal' && args[2] === 'form_success').length, 1);
  assert.equal(JSON.stringify(success(s)[0][2]), JSON.stringify({ service: 'codex_practicum', tariff: '3 занятия' }));
  assert.doesNotMatch(JSON.stringify([s.google, s.yandex, s.dispatched]), /Private|private@example/);
  assert.equal(s.status.textContent, 'Заявка отправлена');
});
for (const consent of [null, 'declined']) test(`no analytics without consent: ${consent}`, async () => {
  const s = setup(consent); await s.submit(); assert.equal(s.google.length, 0); assert.equal(s.yandex.length, 0);
  assert.equal(s.status.textContent, 'Заявка отправлена');
});
for (const [label, response] of [
  ['server error', { ok: false, status: 500 }], ['rate limit', { ok: false, status: 429 }],
  ['timeout', new Error('Timeout')], ['unconfirmed', { ok: true, status: 200, json: async () => ({ status: 'validation_failed' }) }],
]) test(`no false success on ${label}`, async () => {
  const s = setup('accepted', response); await s.submit(); assert.equal(success(s).length, 0);
  assert.notEqual(s.status.textContent, 'Заявка отправлена'); assert.equal(s.button.disabled, false);
});
test('double click while pending sends only one request and one success', async () => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const s = setup('accepted', { ok: true, status: 200, json: () => pending });
  const first = s.submit(); await Promise.resolve(); await s.submit();
  release({ status: 'mail_sent' }); await first;
  assert.equal(s.requests(), 1); assert.equal(success(s).length, 1);
});

test('missing separate form consent blocks request even when analytics consent is accepted', async () => {
  const s = setup('accepted', undefined, ''); await s.submit();
  assert.equal(s.requests(), 0); assert.equal(success(s).length, 0);
  assert.match(s.status.textContent, /согласие/i);
});

// A phone is required for individual applications and must reach the existing mail template.
test('phone is included in the existing message field, without leaking into analytics', async () => {
  const s = setup(); await s.submit();
  assert.match(s.fields.get('message'), /Телефон: \+7 \(999\) 123-45-67/);
  assert.match(s.fields.get('message'), /Private message/);
  assert.doesNotMatch(JSON.stringify([s.google, s.yandex, s.dispatched]), /999|123-45-67/);
});
for (const phone of ['', 'abc', '123', '+7 999 123 45 67\nInjected: yes']) {
  test('invalid phone blocks sending: ' + JSON.stringify(phone), async () => {
    const s = setup('accepted', undefined, '1', phone); await s.submit();
    assert.equal(s.requests(), 0);
    assert.match(s.status.textContent, /телефон/i);
  });
}

test('success panel is shown only after the server confirms mail_sent', async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const s = setup('accepted', { ok: true, status: 200, json: () => pending });
  assert.equal(s.panel.hidden, true);
  const submission = s.submit(); await Promise.resolve();
  assert.equal(s.panel.hidden, true); assert.equal(s.form.hidden, false);
  release({ status: 'mail_sent' }); await submission;
  assert.equal(s.panel.hidden, false); assert.equal(s.form.hidden, true);
});
for (const state of ['validation_failed','spam','mail_failed']) test('no invoice panel on ' + state, async () => {
  const s = setup('accepted', { ok:true, status:200, json:async()=>({status:state}) }); await s.submit();
  assert.equal(s.panel.hidden,true); assert.equal(s.form.hidden,false);
});
for (const contact of ['', '@private_test', 'private@example.test']) test('phone-only or optional contact is delivered through the known common form fields: ' + JSON.stringify(contact), async () => {
  const s=setup('accepted',undefined,'1',undefined,contact,''); await s.submit();
  assert.equal(s.requests(),1); assert.equal(s.fields.get('your-name'),'Private name');
  assert.equal(s.fields.get('your-phone'),'+7 (999) 123-45-67');
  assert.match(s.fields.get('textarea'),/ИИ-практикум/);
  assert.match(s.fields.get('textarea'),/3 занятия/);
  if(contact) assert.ok(s.fields.get('textarea').includes(contact));
  assert.equal(s.fields.get('email'),undefined);
  assert.doesNotMatch(JSON.stringify([s.google,s.yandex,s.dispatched]),/Private|private_test|private@example|999/);
});

test('a new tariff application restores the form and hides invoices after success', async () => {
  const s=setup(); await s.submit(); assert.equal(s.panel.hidden,false);
  s.restart(); assert.equal(s.form.hidden,false); assert.equal(s.panel.hidden,true);
  assert.equal(s.tariff.value,'1 занятие');
});
