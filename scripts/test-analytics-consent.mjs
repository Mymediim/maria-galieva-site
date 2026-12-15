import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const source = readFileSync(new URL('../src/components/CookieConsent.astro', import.meta.url), 'utf8').match(/<script is:inline>([\s\S]*?)<\/script>/)[1];
function setup(consent, storageBlocked = false, pathname = '/') {
  const handlers = {};
  const element = name => ({ hidden: true, dataset: {}, focus() {}, addEventListener(type, fn) { handlers[`${name}:${type}`] = fn; } });
  const root = element('root');
  root.dataset = { yandexId: '123', googleId: 'G-TEST123' };
  const settings = element('settings');
  const accept = element('accept');
  root.querySelector = selector => selector.includes('accept') ? accept : element('decline');
  const scripts = [], yandex = [], google = [];
  let reloads = 0;
  const window = { ym: (...args) => yandex.push(args), gtag: (...args) => google.push(args), location: { pathname, reload() { reloads++; } } };
  vm.runInNewContext(source, {
    window, Date,
    localStorage: { getItem: () => { if (storageBlocked) throw new Error('blocked'); return consent; }, setItem: (key, value) => { if (storageBlocked) throw new Error('blocked'); consent = value; } },
    document: { querySelector: selector => selector.includes('consent') ? root : settings, createElement: () => ({}), head: { appendChild: script => scripts.push(script) }, addEventListener: (type, fn) => { handlers[`document:${type}`] = fn; } },
  });
  const clickCTA = () => handlers['document:click']?.({ target: { closest: () => ({ dataset: { analyticsEvent: 'case_click', analyticsPlacement: 'cases', analyticsCaseName: 'locapp' } }) } });
  return { root, settings, handlers, scripts, yandex, google, clickCTA, reloads: () => reloads };
}
test('confirmed service and lesson requests have separate goals', () => {
  for (const [path, goal] of [
    ['razrabotka-tz', 'service_tz_success'],
    ['razrabotka-mvp', 'service_mvp_success'],
    ['avtomatizaciya-biznes-processov', 'service_automation_success'],
  ]) {
    const s = setup('accepted', false, '/uslugi/' + path + '/');
    s.handlers['document:maria:form-success']({ detail: { service: 'site_enquiry' } });
    assert.deepEqual(s.yandex.filter(a => a[1] === 'reachGoal').map(a => a[2]), ['form_success', 'site_form_success', goal]);
  }
  for (const [tariff, goal] of [
    ['Пробный урок', 'practicum_trial_success'],
    ['1 занятие', 'practicum_package_1_success'],
    ['3 занятия', 'practicum_package_3_success'],
    ['4 занятия + сайт', 'practicum_package_4_success'],
    ['not_selected', null],
  ]) {
    const s = setup('accepted');
    s.handlers['document:maria:form-success']({ detail: { service: 'codex_practicum', tariff } });
    assert.deepEqual(s.yandex.filter(a => a[1] === 'reachGoal').map(a => a[2]),
      ['form_success', 'practicum_form_success', ...goal ? [goal] : []]);
  }
});
test('contact links report once and do not include addresses', () => {
  for (const consent of ['accepted', 'declined', null]) {
    const s = setup(consent);
    for (const [href, dataset] of [['https://t.me/Mediim', {}], ['https://t.me/Mediim', { analyticsEvent: 'telegram_click' }],
      ['mailto:private@example.org', {}], ['https://t.me/other', {}], ['#contacts', {}]]) {
      s.handlers['document:click']({ target: { closest: () => ({ dataset, getAttribute: () => href }) } });
    }
    assert.deepEqual(s.yandex.filter(a => a[1] === 'reachGoal').map(a => a[2]),
      consent === 'accepted' ? ['telegram_click', 'telegram_click', 'email_click'] : []);
    assert.doesNotMatch(JSON.stringify(s.yandex), /private@example|Mediim/);
  }
});
test('partner links report distinct goals only with consent', () => {
  const html = readFileSync(new URL('../products/codex-for-leaders/research/prototype/index.html', import.meta.url), 'utf8');
  const links = html.match(/<a\b[^>]*href="https:\/\/platipomiru\.com\/[^"]*"[^>]*>[^<]+<\/a>/g);
  assert.equal(links.length, 2);
  const faq = html.match(/<details id="subscription-payment">[\s\S]*?<\/details>/)[0];
  assert.doesNotMatch(faq.match(/<summary[^>]*>/)[0], /data-analytics-event/);
  for (const [label, goal] of [['Выбрать карту', 'platipomiru_card_click'], ['Плати по всему миру', 'platipomiru_faq_click']]) {
    const link = links.find(tag => tag.includes(label));
    const analyticsEvent = link.match(/data-analytics-event="([^"]+)"/)[1];
    assert.equal(analyticsEvent, goal);
    for (const consent of [null, 'declined', 'accepted']) {
      const s = setup(consent);
      s.handlers['document:click']({ target: { closest: () => ({ dataset: { analyticsEvent } }) } });
      const events = s.yandex.filter(args => args[1] === 'reachGoal').map(args => args[2]);
      assert.deepEqual(events, consent === 'accepted' ? [goal] : []);
    }
  }
});
test('returning visitor retains settings, CTA events and withdrawal', () => {
  const s = setup('accepted');
  s.clickCTA();
  assert.equal(s.google.filter(x => x[1] === 'case_click').length, 1, 'GA4 receives returning visitor CTA');
  assert.equal(s.yandex.filter(x => x[1] === 'reachGoal').length, 1);
  s.handlers['settings:click']();
  assert.equal(s.root.hidden, false);
  s.handlers['decline:click']();
  s.clickCTA();
  assert.equal(s.google.filter(x => x[1] === 'case_click').length, 1);
  assert.equal(s.reloads(), 1);
});
for (const consent of [null, 'declined']) test(`consent lifecycle: ${consent}`, () => {
  const s = setup(consent);
  s.clickCTA();
  assert.equal(s.scripts.length, 0);
  assert.equal(s.google.length, 0);
  s.handlers['accept:click']();
  assert.equal(s.scripts.length, 2);
  s.handlers['accept:click']();
  assert.equal(s.scripts.length, 2);
  s.clickCTA();
  assert.equal(s.google.filter(x => x[1] === 'case_click').length, 1);
});


test('blocked storage fails closed, permits explicit choice and withdrawal', () => {
  const s = setup(null, true);
  assert.equal(s.root.hidden, false);
  s.clickCTA();
  assert.equal(s.scripts.length, 0);
  s.handlers['decline:click']();
  assert.equal(s.scripts.length, 0);
  assert.equal(s.settings.hidden, false);
  s.handlers['settings:click']();
  assert.equal(s.root.hidden, false);
  s.handlers['accept:click']();
  assert.equal(s.scripts.length, 2);
  s.clickCTA();
  assert.equal(s.google.filter(x => x[1] === 'case_click').length, 1);
  s.handlers['decline:click']();
  s.clickCTA();
  assert.equal(s.google.filter(x => x[1] === 'case_click').length, 1);
  assert.equal(s.reloads(), 1);
});
