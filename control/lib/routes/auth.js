'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * routes/auth.js — 认证 / 当前用户 / 改密码。
 * 路径（新）：/api/auth/*
 * 旧路径别名（/register /login /admin/login /admin/register）在 legacy.js 里薄转发到这里的 handler。
 */
const express = require('express');
const bcrypt = require('bcrypt');
const store = require('../../store');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();
const ADMIN_SECURITY_CODE = () => process.env.ADMIN_SECURITY_CODE || '12345678';

// ---------- handlers（供新路径与旧路径别名复用） ----------

async function registerHandler(req, res) {
  const { username, password, email } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '用户名与密码不能为空' });
  }
  const users = store.getUsers();
  if (users.some((u) => u.username === username)) {
    return res.status(409).json({ error: '用户名已存在' });
  }
  const hashed = await bcrypt.hash(String(password), 10);
  users.push({ username, password: hashed, email: email || '', name: username, phone: '' });
  store.saveUsers(users);
  return res.status(201).json({ message: '注册成功' });
}

async function loginHandler(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '用户名与密码不能为空' });
  }
  const user = store.getUsers().find((u) => u.username === username);
  if (!user) return res.status(401).json({ error: '用户名或密码错误' });
  const ok = await bcrypt.compare(String(password), user.password);
  if (!ok) return res.status(401).json({ error: '用户名或密码错误' });
  const token = signToken({ username: user.username, role: 'reader' });
  return res.json({
    token,
    user: { username: user.username, role: 'reader', email: user.email || '', name: user.name || '' },
  });
}

async function adminRegisterHandler(req, res) {
  const { username, password, securityCode } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '用户名与密码不能为空' });
  }
  if (securityCode !== ADMIN_SECURITY_CODE()) {
    return res.status(400).json({ error: '安全码不正确' });
  }
  const admins = store.getAdmins();
  if (admins.some((a) => a.username === username)) {
    return res.status(409).json({ error: '管理员已存在' });
  }
  const hashed = await bcrypt.hash(String(password), 10);
  admins.push({ username, password: hashed, securityCode });
  store.saveAdmins(admins);
  return res.status(201).json({ message: '管理员注册成功' });
}

async function adminLoginHandler(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '用户名与密码不能为空' });
  }
  const admin = store.getAdmins().find((a) => a.username === username);
  if (!admin) return res.status(401).json({ error: '用户名或密码错误' });
  const ok = await bcrypt.compare(String(password), admin.password);
  if (!ok) return res.status(401).json({ error: '用户名或密码错误' });
  // 契约：管理员登录不强制 securityCode（旧 admins.json 里 admin1 无 securityCode）
  const token = signToken({ username: admin.username, role: 'admin' });
  return res.json({ token, user: { username: admin.username, role: 'admin' } });
}

// ---------- 新路径 ----------
router.post('/register', registerHandler);
router.post('/login', loginHandler);
router.post('/admin/login', adminLoginHandler);
router.post('/admin/register', adminRegisterHandler);

// ---------- 当前用户 ----------
router.get('/me', requireAuth, (req, res) => {
  const role = req.user.role;
  const list = role === 'admin' ? store.getAdmins() : store.getUsers();
  const found = list.find((u) => u.username === req.user.username);
  if (!found) return res.status(404).json({ error: '用户不存在' });
  const out = { username: req.user.username, role };
  if (role !== 'admin') {
    if (found.email !== undefined) out.email = found.email;
    if (found.name !== undefined) out.name = found.name;
  }
  return res.json(out);
});

// ---------- 改密码 ----------
router.post('/change-password', requireAuth, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: '旧密码与新密码不能为空' });
  }
  const isAdmin = req.user.role === 'admin';
  const list = isAdmin ? store.getAdmins() : store.getUsers();
  const idx = list.findIndex((u) => u.username === req.user.username);
  if (idx === -1) return res.status(404).json({ error: '用户不存在' });
  const ok = await bcrypt.compare(String(oldPassword), list[idx].password);
  if (!ok) return res.status(400).json({ error: '旧密码错误' });
  list[idx].password = await bcrypt.hash(String(newPassword), 10);
  if (isAdmin) store.saveAdmins(list);
  else store.saveUsers(list);
  return res.json({ message: '密码修改成功' });
});

module.exports = router;
module.exports.handlers = { registerHandler, loginHandler, adminLoginHandler, adminRegisterHandler };
