'use strict';

/**
 * test/lends.test.js — 借阅状态机：借书 4 分支 / 归还回库存 / 续借上限 / 超期判定 / 迁移 / 权限。
 *
 * 夹具说明：fixtures.js 里 kzy 有一条 2024 年旧借阅（迁移后 status=borrowed，dueDate 已过 → 逾期）。
 *   → kzy 是「逾期用户」，正好用来验「有逾期未还 → 拒借 400」。
 *   → zb 是干净的借阅人，所有「借书成功/续借/归还」用例都用 zb。
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

require('./support/fixtures');
const { startServer, stopServer, api } = require('./support/helpers');

let baseUrl;
let kzyToken; // 逾期用户
let zbToken; // 干净读者
let adminToken;

function daysFromToday(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

before(async () => {
  baseUrl = await startServer();
  kzyToken = (await api('POST', '/api/auth/login', { body: { username: 'kzy', password: 'pass123' } })).body.token;
  zbToken = (await api('POST', '/api/auth/login', { body: { username: 'zb', password: 'pass456' } })).body.token;
  adminToken = (await api('POST', '/api/auth/admin/login', { body: { username: 'admin1', password: 'adminpass' } })).body.token;
});
after(async () => {
  await stopServer();
});

test('迁移：旧 lend 记录补了 id / status / dueDate / returnedAt / renewCount（不猜 returned）', async () => {
  const my = await api('GET', '/api/lends/my', { token: kzyToken });
  assert.equal(my.status, 200);
  assert.equal(my.body.length, 1);
  const rec = my.body[0];
  assert.equal(rec.bookId, 3);
  assert.equal(rec.status, 'borrowed');
  assert.equal(rec.dueDate, '2024-12-11');
  assert.equal(rec.returnedAt, null);
  assert.equal(rec.renewCount, 0);
  assert.ok(Number.isInteger(rec.id));
});

test('超期判定：旧记录 dueDate 已过 → status=overdue 可筛出 + overdueDays>0', async () => {
  const overdue = await api('GET', '/api/lends/my?status=overdue', { token: kzyToken });
  assert.equal(overdue.status, 200);
  assert.equal(overdue.body.length, 1);
  assert.ok(overdue.body[0].dueDate < new Date().toISOString().slice(0, 10));
  assert.ok(overdue.body[0].overdueDays > 0);
});

test('有逾期未还 → 拒借 400（kzy 借 book 1 / number=2 也不许）', async () => {
  const res = await api('POST', '/api/lends', { token: kzyToken, body: { bookId: 1 } });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /逾期/);
});

test('借书成功：201 返回 record，book.number -1，status=borrowed', async () => {
  const before = (await api('GET', '/api/books/1', { token: zbToken })).body.number; // 2
  const res = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 1 } });
  assert.equal(res.status, 201);
  assert.ok(res.body.record.id);
  assert.equal(res.body.record.status, 'borrowed');
  assert.equal(res.body.record.bookname, '大雪中的山庄');
  assert.equal(res.body.record.renewCount, 0);
  assert.equal(res.body.record.returnedAt, null);
  assert.equal(res.body.record.username, 'zb');
  const after = await api('GET', '/api/books/1', { token: zbToken });
  assert.equal(after.body.number, before - 1);
});

test('借书失败分支：图书不存在 404', async () => {
  const res = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 99999 } });
  assert.equal(res.status, 404);
});

test('借书失败分支：无库存 400（book 3 number=0）', async () => {
  const res = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 3 } });
  assert.equal(res.status, 400);
});

test('借书失败分支：重复在借 409（同用户同书）', async () => {
  const res = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 1 } });
  assert.equal(res.status, 409);
});

test('dueDate 不得早于今天 → 400；默认 = 今天 + 14 天', async () => {
  const past = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 2, dueDate: '2020-01-01' } });
  assert.equal(past.status, 400);

  const ok = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 2 } });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.record.dueDate, daysFromToday(14));
});

test('续借：dueDate +14 天、renewCount+1；上限 2 次后 400', async () => {
  const my = await api('GET', '/api/lends/my?status=borrowed', { token: zbToken });
  const rec = my.body.find((r) => r.bookId === 2);
  assert.ok(rec);

  const d0 = rec.dueDate;
  const r1 = await api('POST', `/api/lends/${rec.id}/renew`, { token: zbToken });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.renewCount, 1);
  assert.equal(r1.body.dueDate, daysFromToday(28));

  const r2 = await api('POST', `/api/lends/${rec.id}/renew`, { token: zbToken });
  assert.equal(r2.status, 200);
  assert.equal(r2.body.renewCount, 2);
  assert.equal(r2.body.dueDate, daysFromToday(42));

  const r3 = await api('POST', `/api/lends/${rec.id}/renew`, { token: zbToken });
  assert.equal(r3.status, 400);

  // 已续借 2 次的 dueDate 与 d0 差 28 天
  assert.notEqual(d0, r1.body.dueDate);
});

test('归还（新规）：reader 不能直接 /return（403）；申请→admin确认 才 returned，book.number +1', async () => {
  const my = await api('GET', '/api/lends/my?status=borrowed', { token: zbToken });
  const rec = my.body.find((r) => r.bookId === 1);
  assert.ok(rec);
  const bookBefore = (await api('GET', '/api/books/1', { token: zbToken })).body.number;

  // reader 直接 /return → 403（须走 request-return → admin 确认）
  const direct = await api('POST', `/api/lends/${rec.id}/return`, { token: zbToken });
  assert.equal(direct.status, 403);

  // 读者申请归还 → returning
  const req = await api('POST', `/api/lends/${rec.id}/request-return`, { token: zbToken });
  assert.equal(req.status, 200);
  assert.equal(req.body.status, 'returning');
  // 申请后库存还没动（只有 admin 确认才 +1）
  assert.equal((await api('GET', '/api/books/1', { token: zbToken })).body.number, bookBefore);

  // admin 确认 → returned + returnedAt + 回库存
  const ret = await api('POST', `/api/lends/${rec.id}/return`, { token: adminToken });
  assert.equal(ret.status, 200);
  assert.equal(ret.body.status, 'returned');
  assert.equal(ret.body.returnedAt, new Date().toISOString().slice(0, 10));
  assert.equal((await api('GET', '/api/books/1', { token: zbToken })).body.number, bookBefore + 1);

  // 已归还再还 → 400
  const twice = await api('POST', `/api/lends/${rec.id}/return`, { token: adminToken });
  assert.equal(twice.status, 400);
});

test('权限：非本人不能归还/续借 → 403（用 kzy 的 token 去还 zb 的记录）', async () => {
  const my = await api('GET', '/api/lends/my?status=borrowed', { token: zbToken });
  const rec = my.body.find((r) => r.bookId === 2);
  assert.ok(rec);

  const ret = await api('POST', `/api/lends/${rec.id}/return`, { token: kzyToken });
  assert.equal(ret.status, 403);

  const ren = await api('POST', `/api/lends/${rec.id}/renew`, { token: kzyToken });
  assert.equal(ren.status, 403);
});

test('admin 可归还任意人的记录；GET /api/lends 全量仅 admin（reader 403）', async () => {
  const my = await api('GET', '/api/lends/my?status=borrowed', { token: zbToken });
  const rec = my.body.find((r) => r.bookId === 2);
  assert.ok(rec);

  const all = await api('GET', '/api/lends', { token: adminToken });
  assert.equal(all.status, 200);
  assert.ok(Array.isArray(all.body));
  assert.ok(all.body.length >= 2);

  const asReader = await api('GET', '/api/lends', { token: zbToken });
  assert.equal(asReader.status, 403);

  const ret = await api('POST', `/api/lends/${rec.id}/return`, { token: adminToken });
  assert.equal(ret.status, 200);
  assert.equal(ret.body.status, 'returned');
});

test('DELETE /api/lends/:id → admin only；在借中删除会 book.number +1', async () => {
  const book1 = (await api('GET', '/api/books/1', { token: zbToken })).body.number;
  assert.ok(book1 > 0);

  const created = await api('POST', '/api/lends', { token: zbToken, body: { bookId: 1 } });
  assert.equal(created.status, 201);
  const recId = created.body.record.id;
  const beforeNum = (await api('GET', '/api/books/1', { token: zbToken })).body.number;

  const asReader = await api('DELETE', `/api/lends/${recId}`, { token: zbToken });
  assert.equal(asReader.status, 403);

  const del = await api('DELETE', `/api/lends/${recId}`, { token: adminToken });
  assert.equal(del.status, 200);

  const afterNum = (await api('GET', '/api/books/1', { token: zbToken })).body.number;
  assert.equal(afterNum, beforeNum + 1);
});

test('GET /api/lends（admin）支持 q / status / page 分页', async () => {
  const paged = await api('GET', '/api/lends?page=1&pageSize=2', { token: adminToken });
  assert.equal(paged.status, 200);
  assert.ok(Array.isArray(paged.body.items));
  assert.equal(paged.body.items.length <= 2, true);
  assert.equal(typeof paged.body.total, 'number');
  assert.equal(paged.body.page, 1);

  const borrowed = await api('GET', '/api/lends?status=borrowed', { token: adminToken });
  assert.equal(borrowed.status, 200);
  assert.ok(borrowed.body.every((r) => r.status === 'borrowed'));

  const q = await api('GET', '/api/lends?q=' + encodeURIComponent('大雪'), { token: adminToken });
  assert.equal(q.status, 200);
  assert.ok(q.body.every((r) => r.bookname.includes('大雪')));
});
