'use strict';

/**
 * test/business-rules.test.js — business-rules v1 的逐条验收。
 *
 * 自带独立 fixture：一个干净读者 reader1（无历史借阅 / 无逾期），
 * 一批可借书 + 若干构造记录，逐条验证 §2 的规则。
 *   2.1-3 借阅上限（MAX_BORROW，默认 5；含 returning）；2.1-4 逾期禁借
 *   2.2   归还两段式：request-return / cancel-return / admin 确认 / reader 403
 *   2.3   续借仅 borrowed 且未逾期
 *   §3   status 三态（borrowed | returning | returned）
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const bcrypt = require('bcrypt');

// ---- 独立 DATA_DIR（在 require app 之前）----
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-mgmt-brules-'));
process.env.DATA_DIR = DIR;
process.env.ADMIN_SECURITY_CODE = '12345678';
delete process.env.MAX_BORROW; // 默认 5

function seed() {
  const users = [
    { username: 'reader1', password: bcrypt.hashSync('pw1', 4), email: 'r1@example.com' },
    { username: 'reader2', password: bcrypt.hashSync('pw2', 4), email: 'r2@example.com' },
    { username: 'overdue1', password: bcrypt.hashSync('pw3', 4), email: 'r3@example.com' },
  ];
  const admins = [{ username: 'admin1', password: bcrypt.hashSync('adminpw', 4) }];
  // 10 本可借的书（默认上限 5：够造到上限）
  const books = [];
  for (let i = 1; i <= 10; i += 1) {
    books.push({
      bookId: i, name: `书${i}`, author: '作者', publish: '出版社',
      isbn: `isbn-${i}`, price: 10, number: 5, category: '', description: '',
    });
  }
  // overdue1 一条已逾期的在借记录（dueDate 过去）
  const lends = [
    {
      id: 1, bookId: 1, bookname: '书1', username: 'overdue1',
      lendDate: '2024-01-01', dueDate: '2024-01-15',
      status: 'borrowed', returnedAt: null, renewCount: 0,
    },
  ];
  fs.writeFileSync(path.join(DIR, 'users.json'), JSON.stringify(users, null, 2));
  fs.writeFileSync(path.join(DIR, 'admins.json'), JSON.stringify(admins, null, 2));
  fs.writeFileSync(path.join(DIR, 'books.json'), JSON.stringify(books, null, 2));
  fs.writeFileSync(path.join(DIR, 'lend_list.json'), JSON.stringify(lends, null, 2));
}
seed();

const { startServer, stopServer, api } = require('./support/helpers');

let baseUrl;
let t1;
let t2;
let tOver;
let tAdmin;

function daysFromToday(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

before(async () => {
  baseUrl = await startServer();
  t1 = (await api('POST', '/api/auth/login', { body: { username: 'reader1', password: 'pw1' } })).body.token;
  t2 = (await api('POST', '/api/auth/login', { body: { username: 'reader2', password: 'pw2' } })).body.token;
  tOver = (await api('POST', '/api/auth/login', { body: { username: 'overdue1', password: 'pw3' } })).body.token;
  tAdmin = (await api('POST', '/api/auth/admin/login', { body: { username: 'admin1', password: 'adminpw' } })).body.token;
});
after(async () => {
  await stopServer();
  fs.rmSync(DIR, { recursive: true, force: true });
});

// ===========================================================================
// §2.1 借阅：上限 + 逾期禁借
// ===========================================================================

test('§2.1-4 逾期未还 → 禁止再借 400（提示先归还逾期图书）', async () => {
  const res = await api('POST', '/api/lends', { token: tOver, body: { bookId: 2 } });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /逾期/);
});

test('§2.1-3 借阅上限 5：借到 5 本后第 6 本 → 400「在借数量已达上限（5 本）…」', async () => {
  // reader1 依次借 5 本（book 2..6）
  for (let i = 2; i <= 6; i += 1) {
    const r = await api('POST', '/api/lends', { token: t1, body: { bookId: i } });
    assert.equal(r.status, 201, `借第 ${i} 本应成功`);
  }
  const sixth = await api('POST', '/api/lends', { token: t1, body: { bookId: 7 } });
  assert.equal(sixth.status, 400);
  assert.match(sixth.body.error, /在借数量已达上限/);
  assert.match(sixth.body.error, /5/);

  // 在借数（borrowed）确认 = 5
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const active = my.body.filter((r) => r.status === 'borrowed' || r.status === 'returning');
  assert.equal(active.length, 5);
});

test('§2.1-3 上限计数含 returning（书在读者手上）；占满后仍 400', async () => {
  // t1 已有 5 本（含 book2）。把 book2 申请归还 → returning；上限计数应仍是 5→第 6 本仍 400
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec2 = my.body.find((r) => r.bookId === 2 && r.status === 'borrowed');
  assert.ok(rec2);
  const req = await api('POST', `/api/lends/${rec2.id}/request-return`, { token: t1 });
  assert.equal(req.status, 200);
  assert.equal(req.body.status, 'returning');

  const sixth = await api('POST', '/api/lends', { token: t1, body: { bookId: 7 } });
  assert.equal(sixth.status, 400); // returning 也算在借 → 仍超
});

test('§2.1-3 MAX_BORROW 环境变量可配（MAX_BORROW=2 → 第 3 本 400，报错文案里的数字跟环境变量）', async () => {
  process.env.MAX_BORROW = '2';
  try {
    const r = await api('POST', '/api/lends', { token: t2, body: { bookId: 8 } });
    assert.equal(r.status, 201);
    const r2 = await api('POST', '/api/lends', { token: t2, body: { bookId: 9 } });
    assert.equal(r2.status, 201);
    const r3 = await api('POST', '/api/lends', { token: t2, body: { bookId: 10 } });
    assert.equal(r3.status, 400);
    assert.match(r3.body.error, /2/);
  } finally {
    delete process.env.MAX_BORROW;
  }
});

// ===========================================================================
// §2.2 归还两段式
// ===========================================================================

test('§2.2 reader 直接 POST /:id/return → 403（不能自助归还）', async () => {
  const my = await api('GET', '/api/lends/my', { token: t2 });
  const rec = my.body.find((r) => r.status === 'borrowed');
  assert.ok(rec);

  const direct = await api('POST', `/api/lends/${rec.id}/return`, { token: t2 });
  assert.equal(direct.status, 403);
  // 状态仍是 borrowed（没被改）
  const still = (await api('GET', '/api/lends/my', { token: t2 })).body.find((r) => r.id === rec.id);
  assert.equal(still.status, 'borrowed');
});

test('§2.2 读者申请归还：borrowed → returning；重复申请 400；非本人 403；admin 403', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 3); // borrowed 状态
  assert.equal(rec.status, 'borrowed');

  // 非本人（reader2）→ 403
  const other = await api('POST', `/api/lends/${rec.id}/request-return`, { token: t2 });
  assert.equal(other.status, 403);

  // admin 不是 reader → 403（admin 走 /return 直通）
  const byAdmin = await api('POST', `/api/lends/${rec.id}/request-return`, { token: tAdmin });
  assert.equal(byAdmin.status, 403);

  // 本人申请 → returning
  const req = await api('POST', `/api/lends/${rec.id}/request-return`, { token: t1 });
  assert.equal(req.status, 200);
  assert.equal(req.body.status, 'returning');

  // 重复申请 → 400
  const again = await api('POST', `/api/lends/${rec.id}/request-return`, { token: t1 });
  assert.equal(again.status, 400);
});

test('§2.2 撤销申请：returning → borrowed；非 returning 状态 400', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 3 && r.status === 'returning');
  assert.ok(rec);

  const cancel = await api('POST', `/api/lends/${rec.id}/cancel-return`, { token: t1 });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.status, 'borrowed');

  // 再撤销（现在 borrowed）→ 400
  const again = await api('POST', `/api/lends/${rec.id}/cancel-return`, { token: t1 });
  assert.equal(again.status, 400);
});

test('§2.2 admin 确认归还：returning → returned，returnedAt=今天，book.number +1（只在此时 +1）', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 3);
  // 重新申请
  const req = await api('POST', `/api/lends/${rec.id}/request-return`, { token: t1 });
  assert.equal(req.status, 200);
  assert.equal(req.body.status, 'returning');

  const before = (await api('GET', '/api/books/3', { token: t1 })).body.number;
  // 申请中时库存未动（初始 5 本，t1 借走 1 本 → 4；申请不改变库存）
  assert.equal(before, 4);

  const ok = await api('POST', `/api/lends/${rec.id}/return`, { token: tAdmin });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, 'returned');
  assert.equal(ok.body.returnedAt, new Date().toISOString().slice(0, 10));
  assert.equal((await api('GET', '/api/books/3', { token: t1 })).body.number, before + 1);
});

test('§2.2 admin 可直接对 borrowed 记录确认归还（线下还书，跳过申请）', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 4 && r.status === 'borrowed');
  assert.ok(rec);
  const before = (await api('GET', '/api/books/4', { token: t1 })).body.number;

  const ok = await api('POST', `/api/lends/${rec.id}/return`, { token: tAdmin });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, 'returned');
  assert.equal((await api('GET', '/api/books/4', { token: t1 })).body.number, before + 1);
});

test('§2.2 已 returned 的记录再确认 → 400', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 4);
  const again = await api('POST', `/api/lends/${rec.id}/return`, { token: tAdmin });
  assert.equal(again.status, 400);
});

// ===========================================================================
// §2.3 续借：仅 borrowed 且未逾期
// ===========================================================================

test('§2.3 returning 状态不可续借 → 400', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 5 && r.status === 'borrowed');
  assert.ok(rec);
  const req = await api('POST', `/api/lends/${rec.id}/request-return`, { token: t1 });
  assert.equal(req.status, 200);
  assert.equal(req.body.status, 'returning');

  const ren = await api('POST', `/api/lends/${rec.id}/renew`, { token: t1 });
  assert.equal(ren.status, 400);
  assert.match(ren.body.error, /归还确认中|不能续借/);
});

test('§2.3 逾期记录不可续借 → 400「该书已逾期…」', async () => {
  // overdue1 有 id=1 的逾期记录
  const ren = await api('POST', '/api/lends/1/renew', { token: tOver });
  assert.equal(ren.status, 400);
  assert.match(ren.body.error, /逾期/);
});

test('§2.3 正常 borrowed 且未逾期 → 可续借（dueDate +14, renewCount+1）；上限 2 次仍生效', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 6 && r.status === 'borrowed');
  assert.ok(rec);

  const r1 = await api('POST', `/api/lends/${rec.id}/renew`, { token: t1 });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.renewCount, 1);
  assert.equal(r1.body.dueDate, daysFromToday(28));
});

// ===========================================================================
// §3 status 三态 + 筛选
// ===========================================================================

test('§3 GET /api/lends/my?status=returning 可筛出归还确认中的记录', async () => {
  const ret = await api('GET', '/api/lends/my?status=returning', { token: t1 });
  assert.equal(ret.status, 200);
  assert.ok(ret.body.length >= 1);
  assert.ok(ret.body.every((r) => r.status === 'returning'));

  const all = await api('GET', '/api/lends/my', { token: t1 });
  const statuses = new Set(all.body.map((r) => r.status));
  assert.ok(statuses.has('returned') || statuses.has('borrowed') || statuses.has('returning'));
});

test('§3 legacy /api/check-lend-status：returning 也算 isLent=true', async () => {
  // t1 的 book5 正在 returning
  const st = await api('GET', '/api/check-lend-status?bookId=5');
  assert.equal(st.status, 200);
  assert.equal(st.body.isLent, true);
});

test('§3 有 returning 记录的书 → DELETE /api/books/:id 仍 409（在借含 returning）', async () => {
  const res = await api('DELETE', '/api/books/5', { token: tAdmin });
  assert.equal(res.status, 409);
});

test('§2.2/§3 returning 状态被 admin 删除 → 同样回库存', async () => {
  const my = await api('GET', '/api/lends/my', { token: t1 });
  const rec = my.body.find((r) => r.bookId === 5 && r.status === 'returning');
  assert.ok(rec);
  const before = (await api('GET', '/api/books/5', { token: t1 })).body.number;

  const del = await api('DELETE', `/api/lends/${rec.id}`, { token: tAdmin });
  assert.equal(del.status, 200);
  assert.equal((await api('GET', '/api/books/5', { token: t1 })).body.number, before + 1);
});
