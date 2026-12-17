// Tarayıcıda uçtan uca duman testi: node tests/smoke.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { shortMeaning } from '../src/quiz.js';

const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^\/+/, '') || 'index.html';
  try { const body = await readFile(join(root, p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'text/plain' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}/index.html`;
const trOf = Object.fromEntries(JSON.parse(await readFile(join(root, 'data/words.json'), 'utf8')).map(w => [w.en, shortMeaning(w.tr)]));
const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + '#home');
  assert.equal(await page.title(), 'PratikYDS');
  assert.equal((await page.locator('.brand').textContent()).trim(), 'PratikYDS');
  await page.locator('.tiles').waitFor();
  assert.ok(!(await page.locator('body').textContent()).includes('Zafer Hoca'), 'no credit text');
  await page.getByRole('button', { name: 'Çalışmaya başla' }).click();
  for (let i = 0; i < 3; i++) {
    await page.locator('.copt').first().waitFor();
    assert.equal(await page.locator('.copt').count(), 4);
    const en = (await page.locator('#front').textContent()).trim();
    const k = await page.$$eval('.copt span', (els, t) => els.findIndex(e => e.textContent === t), trOf[en]);
    assert.ok(k >= 0, `no option for ${en}`);
    await page.locator('.copt').nth(k).click();
    assert.match(await page.locator('#exp').textContent(), /Doğru!/);
    await page.locator('.copt.right').waitFor();
    await page.getByRole('button', { name: 'Sonraki' }).click();
  }
  assert.match(await page.locator('#progress').textContent(), /3 \/ \d+/);

  await page.goto(base + '#quiz');
  await page.getByRole('button', { name: 'Okuma' }).click();
  let answered = 2;
  for (let i = 0; i < 10 && !(await page.locator('p.meta').textContent()).startsWith('Okuma ·'); i++) {
    await page.locator('.opt').first().click(); answered++;
    await page.getByRole('button', { name: /Sonraki|Bitir/ }).click();
  }
  assert.ok((await page.locator('.passage').textContent()).length > 200, 'reading passage shown');
  await page.getByRole('button', { name: 'Hepsi' }).click();
  for (let i = 0; i < 2; i++) {
    await page.locator('.opt').first().click();
    await page.locator('#exp').waitFor();
    await page.getByRole('button', { name: /Sonraki|Bitir/ }).click();
  }

  await page.goto(base + '#add');
  await page.fill('#f-en', 'serendipity');
  await page.fill('#f-tr', 'şans eseri güzel bir şey bulma');
  await page.getByRole('button', { name: 'Kaydet' }).click();
  await page.goto(base + '#cards');
  assert.equal((await page.locator('#front').textContent()).trim(), 'serendipity');
  await page.getByRole('button', { name: 'Bilmiyorum' }).click();
  await page.locator('.copt.right').waitFor();
  assert.match(await page.locator('#exp').textContent(), /Doğrusu: şans eseri/);
  assert.ok(!(await page.locator('main').textContent()).includes('undefined'), 'undefined shown');

  await page.reload();
  await page.goto(base + '#stats');
  assert.equal((await page.locator('#total-answers').textContent()).trim(), String(answered));
  await page.goto(base + '#home');
  assert.equal((await page.locator('#streak').textContent()).trim(), '1');
  for (const v of ['#home', '#cards', '#quiz', '#wrong', '#stats', '#add']) {
    await page.goto(base + v);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 360, `${v} is ${w}px wide`);
  }
  // Bugünlük kotası dolmuşken Kartlar sekmesi "Bugünlük bitti" demeli ve ekstra iki kez çalışmalı
  await page.evaluate(() => {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const t = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    localStorage.setItem('yds1:meta', JSON.stringify({ streak: 1, lastStudy: t, newDone: { date: t, count: 30 } }));
    localStorage.setItem('yds1:cards', '{}');
  });
  await page.goto(base + '#home'); await page.reload();
  await page.goto(base + '#cards');
  assert.match(await page.locator('main').textContent(), /Bugünlük bitti/);
  await page.getByRole('button', { name: 'Ekstra 10 kelime' }).click();
  assert.match(await page.locator('#progress').textContent(), /0 \/ 10/);
  // Ana ekrana eklenebilir uygulama: manifest, simgeler ve internetsiz açılış
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const pw = await ctx.newPage();
  pw.on('pageerror', e => errors.push(e.message));
  await pw.goto(base + '#home');
  const man = await (await pw.request.get(new URL('manifest.webmanifest', base).href)).json();
  assert.equal(man.display, 'standalone');
  for (const ic of man.icons) assert.ok((await pw.request.get(new URL(ic.src, base).href)).ok(), ic.src);
  await pw.evaluate(() => navigator.serviceWorker.ready);
  await pw.reload(); await pw.locator('.tiles').waitFor();
  await ctx.setOffline(true);
  await pw.reload();
  await pw.locator('.tiles').waitFor();
  await pw.goto(base + '#quiz');
  await pw.locator('.opt').first().waitFor();
  await ctx.setOffline(false);
  await ctx.close();
  assert.deepEqual(errors, []);
  console.log('SMOKE OK');
} finally { await browser.close(); server.close(); }
