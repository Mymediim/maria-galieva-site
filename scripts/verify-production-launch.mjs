import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';

const baseUrl = (process.env.PUBLIC_SITE_URL || 'https://maria-galieva.ru').replace(/\/$/, '');
const requestTimeoutMs = 15_000;

const fetchText = async (path) => {
  const response = await fetch(`${baseUrl}${path}`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
  return { response, text: await response.text() };
};

const head = (url) => new Promise((resolve, reject) => {
  const parsed = new URL(url);
  const transport = parsed.protocol === 'https:' ? https : http;
  const request = transport.request({
    hostname: parsed.hostname,
    port: parsed.port || undefined,
    path: `${parsed.pathname}${parsed.search}`,
    method: 'HEAD',
    servername: parsed.hostname,
    timeout: requestTimeoutMs,
  }, (response) => {
    resolve({
      status: response.statusCode,
      location: response.headers.location || '',
      tlsAuthorized: parsed.protocol === 'https:' ? response.socket.authorized : null,
    });
    response.resume();
  });
  request.on('timeout', () => request.destroy(new Error(`Timed out: ${url}`)));
  request.on('error', reject);
  request.end();
});

const [home, privacy, agreement, robots, sitemap, missing, casePage] = await Promise.all([
  fetchText('/'),
  fetchText('/privacy/'),
  fetchText('/agreement/'),
  fetchText('/robots.txt'),
  fetchText('/sitemap.xml'),
  fetchText('/definitely-missing-production-check'),
  fetchText('/cases/avtomatizaciya-rabochego-mesta-myasnika/'),
]);

assert.equal(home.response.status, 200, 'home must return 200');
assert.equal(casePage.response.status, 200, 'case must return 200');
assert.match(home.text, /href="\/cases\/avtomatizaciya-rabochego-mesta-myasnika\/"/, 'homepage must link to case');
assert.match(casePage.text, /<meta name="robots" content="index, follow">/, 'case must be indexable');
assert.match(casePage.text, /<link rel="canonical" href="https:\/\/maria-galieva\.ru\/cases\/avtomatizaciya-rabochego-mesta-myasnika\/">/, 'case canonical');
assert.match(casePage.text, /"@type":"Article"/, 'case structured data');
assert.match(casePage.text, /data-cookie-consent/, 'case analytics consent');
assert.equal(privacy.response.status, 200, 'privacy page must return 200');
assert.equal(agreement.response.status, 200, 'agreement page must return 200');
assert.equal(robots.response.status, 200, 'robots.txt must return 200');
assert.equal(sitemap.response.status, 200, 'sitemap.xml must return 200');
assert.equal(missing.response.status, 404, 'unknown URL must return 404');

assert.match(home.text, /<meta name="robots" content="index, follow">/, 'home must be indexable');
assert.match(home.text, /<link rel="canonical" href="https:\/\/maria-galieva\.ru\/">/, 'home canonical is invalid');
assert.match(home.text, /"@type":"ProfilePage"/, 'ProfilePage structured data is missing');
assert.match(home.text, /"@type":"Person"/, 'Person structured data is missing');
assert.match(home.text, /data-yandex-id="\d+"/, 'Yandex Metrika is not configured');
assert.match(home.text, /data-google-id="G-[A-Z0-9]+"/i, 'GA4 is not configured');
assert.doesNotMatch(
  home.text,
  /<script[^>]+src="https:\/\/(?:mc\.yandex\.ru|www\.googletagmanager\.com)/i,
  'analytics must not load statically before consent',
);
assert.match(privacy.text, /<meta name="robots" content="noindex, follow">/, 'privacy page must be noindex, follow');
assert.match(agreement.text, /<meta name="robots" content="noindex, follow">/, 'agreement page must be noindex, follow');

assert.match(robots.text, /^User-agent: \*\nAllow: \/\nSitemap: https:\/\/maria-galieva\.ru\/sitemap\.xml\n$/);
assert.match(sitemap.text, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
const expectedSitemapPaths = ['/', '/cases/avtomatizaciya-rabochego-mesta-myasnika/', '/cases/locapp-pervaya-versiya-prilozheniya/', '/uslugi/codex-dlya-rukovoditeley/', '/cases/hmb-bank/', '/cases/banana-traders/', '/cases/tactus/', '/cases/ommt/', '/cases/artball/', '/uslugi/razrabotka-tz/', '/uslugi/avtomatizaciya-biznes-processov/', '/uslugi/razrabotka-mvp/'];
const sitemapUrls = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.deepEqual(sitemapUrls.sort(), expectedSitemapPaths.map((path) => 'https://maria-galieva.ru' + path).sort());
assert.match(sitemap.text, /<loc>https:\/\/maria-galieva\.ru\/cases\/avtomatizaciya-rabochego-mesta-myasnika\/<\/loc>/);
assert.match(sitemap.text, /<loc>https:\/\/maria-galieva\.ru\/<\/loc>/);

const redirectChecks = [
  'http://maria-galieva.ru/',
  'https://www.maria-galieva.ru/',
  'http://xn----7sbbajepud3af3c2m.xn--p1ai/',
  'https://xn----7sbbajepud3af3c2m.xn--p1ai/',
];

for (const source of redirectChecks) {
  const result = await head(source);
  assert.equal(result.status, 301, `${source} must return 301`);
  assert.equal(new URL(result.location, source).href, 'https://maria-galieva.ru/', `${source} has an invalid redirect target`);
  if (source.startsWith('https://')) assert.equal(result.tlsAuthorized, true, `${source} has an invalid TLS certificate`);
}


const locapp = await fetchText('/cases/locapp-pervaya-versiya-prilozheniya/');
assert.equal(locapp.response.status, 200, 'LocApp must return 200');
assert.match(locapp.text, /<meta name="robots" content="index, follow"/);
assert.match(locapp.text, /"@type":"Article"/);
assert.match(locapp.text, /data-cookie-consent/);
assert.ok(locapp.text.includes('https://maria-galieva.ru/cases/locapp-pervaya-versiya-prilozheniya/'));
assert.ok(sitemap.text.includes('<loc>https://maria-galieva.ru/cases/locapp-pervaya-versiya-prilozheniya/</loc>'));
assert.ok(home.text.includes('href="/cases/locapp-pervaya-versiya-prilozheniya/"'));

const banana = await fetchText('/cases/banana-traders/');
assert.equal(banana.response.status, 200, 'Banana Traders must return 200');
assert.match(banana.text, /<meta name="robots" content="index, follow"/);
assert.match(banana.text, /<link rel="canonical" href="https:\/\/maria-galieva\.ru\/cases\/banana-traders\/"/);
assert.match(banana.text, /data-cookie-consent/);
assert.ok(home.text.includes('href="/cases/banana-traders/"'));
assert.ok(sitemap.text.includes('/cases/banana-traders/'));

console.log('Production launch verification passed: indexability, sitemap, canonical, analytics consent gate, redirects and TLS are valid.');

for (const slug of ['hmb-bank','tactus','ommt','artball']) {
  const path = `/cases/${slug}/`;
  const page = await fetchText(path);
  assert.equal(page.response.status, 200, path);
  assert.match(page.text, /<meta name="robots" content="index, follow"/);
  assert.ok(page.text.includes(`<link rel="canonical" href="https://maria-galieva.ru${path}"`));
  assert.match(page.text, /"@type":"Article"/);
  assert.match(page.text, /"@type":"BreadcrumbList"/);
}

const tzService = await fetchText('/uslugi/razrabotka-tz/');
assert.equal(tzService.response.status, 200);
assert.match(tzService.text, /<meta name="robots" content="index, follow"/);
assert.match(tzService.text, /<link rel="canonical" href="https:\/\/maria-galieva\.ru\/uslugi\/razrabotka-tz\/"/);
assert.match(home.text, /href="\/uslugi\/razrabotka-tz\/">Подробнее<\/a>/);
assert.doesNotMatch(home.text, /Проектирование многостраничного сайта/);

const automationService = await fetchText("/uslugi/avtomatizaciya-biznes-processov/");
assert.equal(automationService.response.status,200);
assert.match(automationService.text, /<meta name="robots" content="index, follow"/);
assert.ok(home.text.includes('href="/uslugi/avtomatizaciya-biznes-processov/">Подробнее</a>'));

const mvpService = await fetchText('/uslugi/razrabotka-mvp/');
assert.ok(mvpService.text.includes('От 75 000 ₽'));
assert.ok(mvpService.text.includes('Разработка MVP'));
assert.ok(mvpService.text.includes('content="index, follow"'));
assert.ok(home.text.includes('href="/uslugi/razrabotka-mvp/">Подробнее</a>'));

assert.equal(mvpService.response.status, 200);
assert.ok(mvpService.text.includes('<link rel="canonical" href="https://maria-galieva.ru/uslugi/razrabotka-mvp/"'));
assert.ok(mvpService.text.includes('"@type":"Service"'));
assert.ok(mvpService.text.includes('"@type":"BreadcrumbList"'));
