'use strict';

/**
 * test/static.test.js — 单端口静态托管（view/dist 的静态 + SPA fallback）。
 *
 * 用一个**临时 dist 目录**（STATIC_DIR 环境变量）验证，不依赖真 view/dist：
 *   /            → 200 text/html（index.html）
 *   /api/health  → 200 {ok:true}（不受静态托管影响）
 *   未知路径     → SPA fallback → index.html
 *   /api/未知    → 404 JSON
 *   旧 API 别名 /login → 不被 fallback 吞（→ 404 JSON / 400）
 *   assets 长缓存、index.html no-cache
 *   dist 不存在 → 200 中文提示页，不 500
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

require('./support/fixtures'); // DATA_DIR 临时目录 + 种子数据（必须在 require app 之前）

// 临时 dist：index.html + 带 hash 的 assets
const DIST = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-mgmt-dist-'));
fs.writeFileSync(path.join(DIST, 'index.html'), '<!doctype html><html><body><div id="app">SPA</div></body></html>', 'utf8');
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'assets', 'index-abc123.js'), 'console.log("app");', 'utf8');
process.env.STATIC_DIR = DIST;

// 临时 covers：一张能认出是 jpeg 的假封面（SOI ... EOI 最小字节）
const COVERS = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-mgmt-covers-'));
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
fs.writeFileSync(path.join(COVERS, '9787530216835.jpg'), JPEG_BYTES);
process.env.COVERS_DIR = COVERS;

const { startServer, stopServer } = require('./support/helpers');

let baseUrl;

/** 直接 fetch 拿原始响应（要读 content-type / cache-control / 文本）。 */
async function raw(urlPath, opts = {}) {
  const res = await fetch(baseUrl + urlPath, { redirect: 'manual', ...opts });
  const text = await res.text();
  return { status: res.status, text, ct: res.headers.get('content-type') || '', cc: res.headers.get('cache-control') || '' };
}

before(async () => {
  baseUrl = await startServer();
});
after(async () => {
  await stopServer();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.rmSync(COVERS, { recursive: true, force: true });
});

test('GET / (Accept: text/html) → 200 index.html', async () => {
  const r = await raw('/', { headers: { Accept: 'text/html' } });
  assert.equal(r.status, 200);
  assert.match(r.ct, /text\/html/);
  assert.match(r.text, /id="app"/);
  assert.equal(r.cc, 'no-cache');
});

test('GET /api/health 不受静态托管影响 → 200 {ok:true} JSON', async () => {
  const r = await raw('/api/health', { headers: { Accept: 'text/html' } });
  assert.equal(r.status, 200);
  assert.match(r.ct, /application\/json/);
  assert.equal(JSON.parse(r.text).ok, true);
});

test('未知路径（Accept: text/html）→ SPA fallback 到 index.html', async () => {
  const r = await raw('/reader/books', { headers: { Accept: 'text/html' } });
  assert.equal(r.status, 200);
  assert.match(r.ct, /text\/html/);
  assert.match(r.text, /id="app"/);
});

test('未知 /api 路径 → 404 JSON（不被 fallback 吞）', async () => {
  const r = await raw('/api/nope', { headers: { Accept: 'text/html' } });
  assert.equal(r.status, 404);
  assert.match(r.ct, /application\/json/);
  assert.ok(JSON.parse(r.text).error);
});

test('旧 API 别名（/login、/register …）不被 SPA fallback 吞', async () => {
  const l = await raw('/login', { headers: { Accept: 'text/html' } }); // GET 没这个路由 → 404 JSON
  assert.equal(l.status, 404);
  assert.match(l.ct, /application\/json/);

  const lr = await raw('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'kzy', password: 'pass123' }),
  });
  assert.equal(lr.status, 200); // 旧 /login 仍工作
});

test('带 hash 的 assets 长缓存；index.html no-cache', async () => {
  const a = await raw('/assets/index-abc123.js');
  assert.equal(a.status, 200);
  assert.equal(a.cc, 'public, max-age=31536000, immutable');

  const i = await raw('/', { headers: { Accept: 'text/html' } });
  assert.equal(i.cc, 'no-cache');
});

test('非 text/html Accept 的未知路径 → 404 JSON（不返回页面）', async () => {
  const r = await raw('/nope', { headers: { Accept: 'application/json' } });
  assert.equal(r.status, 404);
  assert.match(r.ct, /application\/json/);
});

test('dist 不存在 → 200 中文提示页（不是 500）；/api 仍 JSON 404', async () => {
  const prev = process.env.STATIC_DIR;
  process.env.STATIC_DIR = path.join(os.tmpdir(), 'lib-mgmt-no-such-dist-xyz');
  try {
    const r = await raw('/', { headers: { Accept: 'text/html' } });
    assert.equal(r.status, 200);
    assert.match(r.ct, /text\/html/);
    assert.match(r.text, /npm run build/);

    const api = await raw('/api/nope');
    assert.equal(api.status, 404);
    assert.match(api.ct, /application\/json/);

    const health = await raw('/api/health');
    assert.equal(health.status, 200);
  } finally {
    process.env.STATIC_DIR = prev;
  }
});

// ---- 图书封面托管：/covers/* → control/data/covers/ ----

test('GET /covers/{isbn}.jpg → 200 image/jpeg + Cache-Control: public, max-age=604800', async () => {
  const r = await raw('/covers/9787530216835.jpg');
  assert.equal(r.status, 200);
  assert.match(r.ct, /image\/jpeg/);
  assert.equal(r.cc, 'public, max-age=604800');
});

test('GET /covers/不存在.jpg → 404（不被 SPA fallback 吞成 index.html）', async () => {
  const r = await raw('/covers/does-not-exist.jpg', { headers: { Accept: 'text/html' } });
  assert.equal(r.status, 404);
  // 404 是 JSON 还是空 404 都行（这里实现为 JSON）
  assert.match(r.ct, /application\/json/);
});
