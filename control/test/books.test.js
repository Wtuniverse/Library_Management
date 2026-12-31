'use strict';

/**
 * test/books.test.js — 图书 CRUD + 搜索/分页 + check-isbn + 删除有在借 409。
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

require('./support/fixtures');
const { startServer, stopServer, api } = require('./support/helpers');

let baseUrl;
let token;
let adminToken;

before(async () => {
  baseUrl = await startServer();
  const login = await api('POST', '/api/auth/login', { body: { username: 'kzy', password: 'pass123' } });
  token = login.body.token;
  const al = await api('POST', '/api/auth/admin/login', { body: { username: 'admin1', password: 'adminpass' } });
  adminToken = al.body.token;
});
after(async () => {
  await stopServer();
});

test('GET /api/books 无 page → 全量 items 数组，total=length（旧前端兼容）', async () => {
  const res = await api('GET', '/api/books', { token });
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.items));
  assert.equal(res.body.total, res.body.items.length);
  assert.equal(res.body.items.length, 3);
  assert.equal(res.body.page, 1);
});

test('GET /api/books?page=1&pageSize=2 → 分页分支', async () => {
  const res = await api('GET', '/api/books?page=1&pageSize=2', { token });
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 2);
  assert.equal(res.body.total, 3);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.pageSize, 2);
});

test('GET /api/books?q= 搜索 name/author/isbn；AvailableOnly=true 只返回 number>0', async () => {
  const byAuthor = await api('GET', '/api/books?q=' + encodeURIComponent('东野圭吾'), { token });
  assert.equal(byAuthor.body.total, 1);

  const byIsbn = await api('GET', '/api/books?q=9787505414709', { token });
  assert.equal(byIsbn.body.total, 1);

  const avail = await api('GET', '/api/books?AvailableOnly=true', { token });
  assert.ok(avail.body.items.every((b) => b.number > 0));
  assert.equal(avail.body.total, 2);
});

test('GET /api/books/:id → 200 Book；不存在 404', async () => {
  const ok = await api('GET', '/api/books/1', { token });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.bookId, 1);
  assert.equal(ok.body.name, '大雪中的山庄');

  const nf = await api('GET', '/api/books/9999', { token });
  assert.equal(nf.status, 404);
  assert.ok(nf.body.error);
});

test('POST /api/books 创建 201；ISBN 重复 409；必填缺失 400；price/number 非法 400', async () => {
  const created = await api('POST', '/api/books', {
    token,
    body: { name: '新书', author: '作者', publish: '出版社', isbn: '1111111111111', price: 10, number: 3 },
  });
  assert.equal(created.status, 201);
  assert.ok(created.body.bookId > 0);
  assert.equal(created.body.number, 3);

  const dup = await api('POST', '/api/books', {
    token,
    body: { name: '书2', author: '作者', publish: '出版社', isbn: '1111111111111', price: 10, number: 1 },
  });
  assert.equal(dup.status, 409);

  const missing = await api('POST', '/api/books', { token, body: { name: '缺东西' } });
  assert.equal(missing.status, 400);

  const negPrice = await api('POST', '/api/books', {
    token,
    body: { name: '书3', author: 'a', publish: 'b', isbn: '2222', price: -1, number: 1 },
  });
  assert.equal(negPrice.status, 400);

  const badNumber = await api('POST', '/api/books', {
    token,
    body: { name: '书4', author: 'a', publish: 'b', isbn: '3333', price: 1, number: 1.5 },
  });
  assert.equal(badNumber.status, 400);
});

test('PUT /api/books/:id 更新 200；404 不存在；能改字段', async () => {
  const created = await api('POST', '/api/books', {
    token,
    body: { name: '待改', author: 'a', publish: 'b', isbn: '4444', price: 1, number: 1 },
  });
  const id = created.body.bookId;
  const upd = await api('PUT', `/api/books/${id}`, { token, body: { name: '改后', number: 5 } });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.name, '改后');
  assert.equal(upd.body.number, 5);
  assert.equal(upd.body.bookId, id);

  const nf = await api('PUT', '/api/books/9999', { token, body: { name: 'x' } });
  assert.equal(nf.status, 404);
});

test('DELETE /api/books/:id 成功；有在借记录 → 409；不存在 404', async () => {
  const created = await api('POST', '/api/books', {
    token,
    body: { name: '待删', author: 'a', publish: 'b', isbn: '5555', price: 1, number: 1 },
  });
  const id = created.body.bookId;
  const del = await api('DELETE', `/api/books/${id}`, { token });
  assert.equal(del.status, 200);

  const again = await api('DELETE', `/api/books/${id}`, { token });
  assert.equal(again.status, 404);

  // 书 3 有旧的在借记录（fixtures 里 returnDate 旧格式 → 迁移后 status borrowed）
  const conflict = await api('DELETE', '/api/books/3', { token });
  assert.equal(conflict.status, 409);
});

test('check-isbn 两个路径都存在：/api/books/check-isbn 与 /api/check-isbn', async () => {
  const a = await api('GET', '/api/books/check-isbn?isbn=9787530216835', { token });
  assert.equal(a.status, 200);
  assert.equal(a.body.exists, true);

  const b = await api('GET', '/api/books/check-isbn?isbn=NOPE', { token });
  assert.equal(b.body.exists, false);

  const legacy = await api('GET', '/api/check-isbn?isbn=9787530216835');
  assert.equal(legacy.status, 200);
  assert.equal(legacy.body.exists, true);
});

test('图书接口需登录：无 token 401', async () => {
  const res = await api('GET', '/api/books');
  assert.equal(res.status, 401);
});

test('Book.cover：老数据缺字段 → 默认空串；POST 带 cover 原样返回并可 GET 回读', async () => {
  // fixtures 的 books 没有 cover 字段 → normalizeBook 补 ''
  const old = await api('GET', '/api/books/1', { token });
  assert.equal(old.status, 200);
  assert.equal(old.body.cover, '');

  const created = await api('POST', '/api/books', {
    token,
    body: { name: '有封面', author: 'a', publish: 'b', isbn: '77770001', price: 1, number: 1, cover: 'covers/77770001.jpg' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.cover, 'covers/77770001.jpg');

  const got = await api('GET', `/api/books/${created.body.bookId}`, { token });
  assert.equal(got.body.cover, 'covers/77770001.jpg');

  // PUT 可改 cover
  const upd = await api('PUT', `/api/books/${created.body.bookId}`, { token, body: { cover: '' } });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.cover, '');
});
