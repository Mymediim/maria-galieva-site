import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const mode = process.argv[2];
assert.match(mode ?? '', /^(closed|open)$/, 'Usage: node scripts/verify-seo-build.mjs <closed|open>');

const dist = resolve('dist');
const read = (path) => readFile(resolve(dist, path), 'utf8');
const [home, privacy, agreement, robots, sitemap, casePage] = await Promise.all([
  read('index.html'),
  read('privacy/index.html'),
  read('agreement/index.html'),
  read('robots.txt'),
  read('sitemap.xml'),
  read('cases/avtomatizaciya-rabochego-mesta-myasnika/index.html'),
]);

const metaRobots = (html) => html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? '';
const canonical = (html) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '';
const urlCount = (xml) => (xml.match(/<url>/g) ?? []).length;

assert.equal(canonical(home), 'https://maria-galieva.ru/');
assert.equal(canonical(privacy), 'https://maria-galieva.ru/privacy/');
assert.equal(canonical(agreement), 'https://maria-galieva.ru/agreement/');
assert.equal(metaRobots(privacy), 'noindex, follow');
assert.equal(metaRobots(agreement), 'noindex, follow');
assert.equal(canonical(casePage), 'https://maria-galieva.ru/cases/avtomatizaciya-rabochego-mesta-myasnika/');
assert.match(home, /href="\/cases\/avtomatizaciya-rabochego-mesta-myasnika\/"/);
assert.match(casePage, /<title>Рабочее место мясника: автоматизация учёта/);
assert.match(casePage, /<meta property="og:type" content="article"/);
assert.match(casePage, /<meta name="twitter:image"/);
assert.match(casePage, /"@type":"Article"/);
assert.match(casePage, /"@type":"BreadcrumbList"/);
assert.equal((casePage.match(/<h1\b/g) ?? []).length, 1);
assert.match(casePage, /data-cookie-consent/);
assert.doesNotMatch(casePage, /<script[^>]+src="https:\/\/(?:mc\.yandex\.ru|www\.googletagmanager\.com)/i);
assert.match(casePage, /Поможет ли автоматизация выявлять воровство в магазинах/);

assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);

assert.match(home, /"@type":"ProfilePage"/);
assert.match(home, /"mainEntity":\{"@id":"https:\/\/maria-galieva\.ru\/#maria-galieva"/);
assert.match(home, /<meta property="og:image:width" content="1200"/);
assert.match(home, /<meta property="og:image:height" content="630"/);
assert.match(home, /<meta property="og:image:alt"/);
assert.match(home, /<meta name="twitter:image"/);

if (mode === 'open') {
  assert.equal(metaRobots(home), 'index, follow');
  assert.match(robots, /^User-agent: \*\nAllow: \/\nSitemap: https:\/\/maria-galieva\.ru\/sitemap\.xml\n$/);
  assert.equal(urlCount(sitemap), 12);
  assert.equal(metaRobots(casePage), 'index, follow');
  assert.match(sitemap, /<loc>https:\/\/maria-galieva\.ru\/cases\/avtomatizaciya-rabochego-mesta-myasnika\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/maria-galieva\.ru\/<\/loc>/);
} else {
  assert.equal(metaRobots(home), 'noindex, nofollow');
  assert.equal(metaRobots(casePage), 'noindex, nofollow');
  assert.match(robots, /^User-agent: \*\nDisallow: \/\n$/);
  assert.equal(urlCount(sitemap), 0);
}


const locapp = await read('cases/locapp-pervaya-versiya-prilozheniya/index.html');
assert.equal(canonical(locapp), 'https://maria-galieva.ru/cases/locapp-pervaya-versiya-prilozheniya/');
assert.equal(metaRobots(locapp), mode === 'open' ? 'index, follow' : 'noindex, nofollow');
assert.equal((locapp.match(/<h1\b/g) ?? []).length, 1);
assert.match(locapp, /"@type":"Article"/);
assert.match(locapp, /"@type":"BreadcrumbList"/);
assert.match(locapp, /<meta property="og:image"/);
assert.match(locapp, /data-cookie-consent/);
assert.match(home, /href="\/cases\/locapp-pervaya-versiya-prilozheniya\/"/);
if (mode === 'open') assert.ok(sitemap.includes('<loc>https://maria-galieva.ru/cases/locapp-pervaya-versiya-prilozheniya/</loc>'));

const practicumPath = '/uslugi/codex-dlya-rukovoditeley/';
const practicum = await read(practicumPath.slice(1) + 'index.html');
assert.ok(home.includes(`href="${practicumPath}"`));
assert.equal(canonical(practicum), 'https://maria-galieva.ru' + practicumPath);
assert.equal(metaRobots(practicum), mode === 'open' ? 'index, follow' : 'noindex, nofollow');
assert.match(practicum, /"@type":"Course"/);
assert.match(practicum, /"@type":"BreadcrumbList"/);
assert.equal((practicum.match(/<h1\b/g) ?? []).length, 1);
assert.match(practicum, /data-cookie-consent/);
if (mode === 'open') assert.ok(sitemap.includes('<loc>https://maria-galieva.ru' + practicumPath + '</loc>'));

const hmbPath = '/cases/hmb-bank/';
const hmb = await read(hmbPath.slice(1) + 'index.html');
assert.equal(canonical(hmb), 'https://maria-galieva.ru' + hmbPath);
assert.equal(metaRobots(hmb), mode === 'open' ? 'index, follow' : 'noindex, nofollow');
assert.ok(home.includes(`href="${hmbPath}"`));
assert.equal(sitemap.includes(hmbPath), mode === 'open');
assert.match(hmb, /"@type":"Article"/);
assert.match(hmb, /"@type":"BreadcrumbList"/);
assert.match(hmb, /<meta property="og:image" content="https:\/\/maria-galieva\.ru\/cases\/hmb-bank\/cover\.webp"/);
assert.match(hmb, /<meta name="twitter:image"/);

const bananaPath = '/cases/banana-traders/';
const banana = await read(bananaPath.slice(1) + 'index.html');
assert.equal(canonical(banana), 'https://maria-galieva.ru' + bananaPath);
assert.equal(metaRobots(banana), mode === 'open' ? 'index, follow' : 'noindex, nofollow');
assert.ok(home.includes(`href="${bananaPath}"`));
assert.equal(sitemap.includes(bananaPath), mode === 'open');
assert.equal((banana.match(/<h1\b/g) ?? []).length, 1);
assert.match(banana, /"@type":"Article"/);
assert.match(banana, /"@type":"BreadcrumbList"/);
assert.match(banana, /data-cookie-consent/);
assert.match(banana, /class="lc-button case-project-button" href="#case-request"/);
assert.match(banana, /id="case-request"/);
console.log(`SEO build verification passed (${mode}).`);

for (const slug of ['hmb-bank','banana-traders','tactus','ommt','artball']) {
  const path = `/cases/${slug}/`;
  const html = await read(path.slice(1) + 'index.html');
  assert.equal(metaRobots(html), mode === 'open' ? 'index, follow' : 'noindex, nofollow', path);
  assert.equal(canonical(html), 'https://maria-galieva.ru' + path);
  assert.equal(sitemap.includes(`<loc>https://maria-galieva.ru${path}</loc>`), mode === 'open');
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /<meta name="twitter:image"/);
}
const consent = await read('personal-data-consent/index.html');
assert.equal(metaRobots(consent), 'noindex, follow');
for (const path of ['/privacy/', '/personal-data-consent/', '/agreement/']) assert.ok(!sitemap.includes(path));

const tzPath = '/uslugi/razrabotka-tz/';
const tzPage = await read(tzPath.slice(1) + 'index.html');
assert.equal(canonical(tzPage), 'https://maria-galieva.ru' + tzPath);
assert.equal(metaRobots(tzPage), mode === 'open' ? 'index, follow' : 'noindex, nofollow');
assert.equal(sitemap.includes('<loc>https://maria-galieva.ru' + tzPath + '</loc>'), mode === 'open');
assert.equal((tzPage.match(/<h1\b/g) ?? []).length, 1);
assert.match(tzPage, /"@type":"Service"/);
assert.match(tzPage, /"@type":"BreadcrumbList"/);
assert.match(tzPage, /id="tz-form" method="post"/);
assert.match(tzPage, /data-cookie-consent/);
assert.match(tzPage, /от 50 000 ₽/);
assert.match(tzPage, /от 100 000 ₽/);
assert.match(home, /class="offer tz-service-offer"/);
assert.match(home, /href="\/uslugi\/razrabotka-tz\/">Подробнее<\/a>/);
assert.doesNotMatch(home, /Проектирование многостраничного сайта/);

const automation = await read('uslugi/avtomatizaciya-biznes-processov/index.html');
assert.match(automation, /Аудит и автоматизация бизнес-процессов/);
assert.ok(automation.includes('5 000 ₽'));
assert.ok(automation.includes('Процесс до') && automation.includes('Процесс после'));
assert.ok(!automation.includes('class="au-transform-arrow"'));
assert.ok(automation.includes('<meta name="robots" content="'+(mode==='open'?'index, follow':'noindex, nofollow')+'"'));

assert.equal((home.match(/class="offer tz-service-offer"/g)||[]).length,3);
assert.ok(!home.includes("Обсудить стоимость на бесплатной встрече"));

const mvp = await read('uslugi/razrabotka-mvp/index.html');
assert.equal(metaRobots(mvp), mode === 'open' ? 'index, follow' : 'noindex, nofollow');
assert.equal(canonical(mvp), 'https://maria-galieva.ru/uslugi/razrabotka-mvp/');
assert.equal((mvp.match(/<h1\b/g)||[]).length,1);
assert.ok(mvp.includes('"@type":"Service"') && mvp.includes('"@type":"BreadcrumbList"'));
assert.ok(home.includes('href="/uslugi/razrabotka-mvp/">Подробнее</a>'));
assert.equal(sitemap.includes('/uslugi/razrabotka-mvp/'),mode==='open');
assert.equal((mvp.match(/<form\b/g)||[]).length,1);
