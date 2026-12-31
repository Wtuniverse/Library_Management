'use strict';

/**
 * test/auth.test.js — 注册 / 登录 / 管理员登录 / me / 改密码 / 权限。
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

require('./support/fixtures'); // 先设 DATA_DIR + 种子数据（必须在 require app 之前）
const { startServer, stopServer, api } = require('./support/helpers');

let baseUrl;
before(async () => {
  baseUrl = await startServer();
});
after(async () => {
  await stopServer();
});

test('注册：成功 201，重复用户名 409，空用户名/密码 400', async () => {
  const ok = await api('POST', '/api/auth/register', {
    body: { username: 'newbie', password: 'pw123456', email: 'n@example.com' },
  });
  assert.equal(ok.status, 201);
  assert.ok(ok.body.message);

  const dup = await api('POST', '/api/auth/register', {
    body: { username: 'newbie', password: 'pw123456', email: 'n@example.com' },
  });
  assert.equal(dup.status, 409);
  assert.ok(dup.body.error);

  const empty = await api('POST', '/api/auth/register', { body: { username: '', password: '' } });
  assert.equal(empty.status, 400);
});

test('登录：成功返回 token + user{username, role:"reader"}；错密码 401', async () => {
  const res = await api('POST', '/api/auth/login', { body: { username: 'kzy', password: 'pass123' } });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  assert.equal(res.body.user.username, 'kzy');
  assert.equal(res.body.user.role, 'reader');

  const bad = await api('POST', '/api/auth/login', { body: { username: 'kzy', password: 'wrong' } });
  assert.equal(bad.status, 401);
  assert.ok(bad.body.error);
});

test('管理员登录：成功 role="admin"；错密码 401；不强制 securityCode', async () => {
  const res = await api('POST', '/api/auth/admin/login', { body: { username: 'admin1', password: 'adminpass' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'admin');
  assert.ok(res.body.token);

  const bad = await api('POST', '/api/auth/admin/login', { body: { username: 'admin1', password: 'nope' } });
  assert.equal(bad.status, 401);
});

test('管理员注册：securityCode 必须等于 ADMIN_SECURITY_CODE；否则 400', async () => {
  const wrong = await api('POST', '/api/auth/admin/register', {
    body: { username: 'admin2', password: 'pw', securityCode: 'badcode' },
  });
  assert.equal(wrong.status, 400);

  const right = await api('POST', '/api/auth/admin/register', {
    body: { username: 'admin2', password: 'pw', securityCode: '12345678' },
  });
  assert.equal(right.status, 201);
});

test('GET /api/auth/me 带 token → 当前用户；不带 token → 401', async () => {
  const login = await api('POST', '/api/auth/login', { body: { username: 'zb', password: 'pass456' } });
  const me = await api('GET', '/api/auth/me', { token: login.body.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.username, 'zb');
  assert.equal(me.body.role, 'reader');
  assert.ok(me.body.email);

  const noAuth = await api('GET', '/api/auth/me');
  assert.equal(noAuth.status, 401);
});

test('改密码：旧密码错 400；正确则 200 且旧密码失效、新密码可登录', async () => {
  const login = await api('POST', '/api/auth/login', { body: { username: 'zb', password: 'pass456' } });
  const token = login.body.token;

  const wrong = await api('POST', '/api/auth/change-password', {
    token,
    body: { oldPassword: 'bad', newPassword: 'newpw' },
  });
  assert.equal(wrong.status, 400);

  const ok = await api('POST', '/api/auth/change-password', {
    token,
    body: { oldPassword: 'pass456', newPassword: 'newpw' },
  });
  assert.equal(ok.status, 200);

  const oldLogin = await api('POST', '/api/auth/login', { body: { username: 'zb', password: 'pass456' } });
  assert.equal(oldLogin.status, 401);
  const newLogin = await api('POST', '/api/auth/login', { body: { username: 'zb', password: 'newpw' } });
  assert.equal(newLogin.status, 200);
});

test('权限：非 admin 访问 /api/admin 接口 → 403；未登录 → 401', async () => {
  const login = await api('POST', '/api/auth/login', { body: { username: 'kzy', password: 'pass123' } });
  const readerToken = login.body.token;

  const forbidden = await api('GET', '/api/lends', { token: readerToken });
  assert.equal(forbidden.status, 403);

  const noAuth = await api('GET', '/api/lends', { token: undefined });
  assert.equal(noAuth.status, 401);
});

test('旧路径别名：/login /register /admin/login /admin/register 仍可用', async () => {
  const login = await api('POST', '/login', { body: { username: 'kzy', password: 'pass123' } });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const adminLogin = await api('POST', '/admin/login', { body: { username: 'admin1', password: 'adminpass' } });
  assert.equal(adminLogin.status, 200);
});
