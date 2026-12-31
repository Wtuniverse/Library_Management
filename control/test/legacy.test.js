'use strict';

/**
 * test/legacy.test.js — 旧路径兼容（老前端仍能用的证明）+ store 迁移单元测试。
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

require('./support/fixtures');
const { startServer, stopServer, api } = require('./support/helpers');

let baseUrl;
let zbToken;
let adminToken;

before(async () => {
  baseUrl = await startServer();
  zbToken = (await api('POST', '/api/auth/login', { body: { username: 'zb', password: 'pass456' } })).body.token;
  adminToken = (await api('POST', '/api/auth/admin/login', { body: { username: 'admin1', password: 'adminpass' } })).body.token;
});
after(async () => {
  await stopServer();
});

test('旧 GET /api/lend_list · /api/user_lend_list 公开读（不带 token 也行）', async () => {
  const all = await api('GET', '/api/lend_list');
  assert.equal(all.status, 200);
  assert.ok(Array.isArray(all.body));

  const mine = await api('GET', '/api/user_lend_list?username=kzy');
  assert.equal(mine.status, 200);
  assert.ok(mine.body.length >= 1);
  assert.ok(mine.body.every((r) => r.username === 'kzy'));
});

test('旧 GET /api/check-lend-status?bookId= → { isLent }', async () => {
  const lent = await api('GET', '/api/check-lend-status?bookId=3');
  assert.equal(lent.status, 200);
  assert.equal(lent.body.isLent, true);

  const notLent = await api('GET', '/api/check-lend-status?bookId=10');
  assert.equal(notLent.body.isLent, false);
});

test('旧 GET /api/check-borrower?bookId= → { exists }', async () => {
  const res = await api('GET', '/api/check-borrower?bookId=3');
  assert.equal(res.status, 200);
  assert.equal(res.body.exists, true);
});

test('旧 POST /api/lend：body 带 username + 旧字段 returnDate 也能借（别名）', async () => {
  // 用 zb（干净），给一个未来 dueDate
  const due = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const res = await api('POST', '/api/lend', {
    body: { bookId: 1, bookname: '大雪中的山庄', lendDate: '2025-01-01', returnDate: due, username: 'zb' },
  });
  assert.equal(res.status, 201);
  assert.ok(res.body.record);
  assert.equal(res.body.record.dueDate, due);
  assert.equal(res.body.record.returnDate, due); // 返回体里两个字段都给（Lead 裁决 ②）
});

test('旧 GET /api/user/current_user · /api/admin/current_user → { username }', async () => {
  const u = await api('GET', '/api/user/current_user', { token: zbToken });
  assert.equal(u.status, 200);
  assert.equal(u.body.username, 'zb');

  const a = await api('GET', '/api/admin/current_user', { token: adminToken });
  assert.equal(a.status, 200);
  assert.equal(a.body.username, 'admin1');

  // /api/admin/** 非 admin → 403
  const readerOnAdmin = await api('GET', '/api/admin/current_user', { token: zbToken });
  assert.equal(readerOnAdmin.status, 403);

  // /api/user/current_user 用 admin token → 403（对称）
  const adminOnUser = await api('GET', '/api/user/current_user', { token: adminToken });
  assert.equal(adminOnUser.status, 403);
});

test('旧 DELETE /api/lend_list/:id 传 bookId 也能删（老前端传 row.bookId）', async () => {
  const listBefore = (await api('GET', '/api/lend_list')).body;
  const target = listBefore.find((r) => r.bookId === 1 && r.username === 'zb');
  assert.ok(target, '应有一条 zb 的 book1 在借记录');

  const del = await api('DELETE', `/api/lend_list/${target.bookId}`);
  assert.equal(del.status, 200);

  const listAfter = (await api('GET', '/api/lend_list')).body;
  assert.ok(!listAfter.some((r) => r.id === target.id));
});

test('store 迁移单元测试：旧记录 → id 自增 / status borrowed / dueDate=原returnDate', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-migrate-'));
  const old = [
    { bookId: 1, bookname: 'A', lendDate: '2024-01-01', returnDate: '2024-01-15', username: 'u1' },
    { bookId: 2, bookname: 'B', lendDate: '2024-02-01', returnDate: '2024-02-15', username: 'u2' },
  ];
  fs.writeFileSync(path.join(dir, 'lend_list.json'), JSON.stringify(old));
  fs.writeFileSync(path.join(dir, 'books.json'), JSON.stringify([{ bookId: 1, name: 'A' }]));
  fs.writeFileSync(path.join(dir, 'users.json'), '[]');
  fs.writeFileSync(path.join(dir, 'admins.json'), '[]');

  const Store = require('../store');
  // 直接调纯函数迁移（不依赖 store 单例的 DATA_DIR）
  const { migrateLends } = require('../store')._internals;
  const { records, changed } = migrateLends(old);
  assert.equal(changed, true);
  assert.deepEqual(records.map((r) => r.id), [1, 2]);
  assert.equal(records[0].status, 'borrowed');
  assert.equal(records[0].dueDate, '2024-01-15');
  assert.equal(records[0].returnedAt, null);
  assert.equal(records[0].renewCount, 0);
  assert.ok(!('returnDate' in records[0]));

  // 幂等：再迁一次 changed=false
  const again = migrateLends(records);
  assert.equal(again.changed, false);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.ok(Store);
});
