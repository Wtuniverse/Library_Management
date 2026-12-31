'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * routes/legacy.js — 旧路径兼容层（老前端仍会调）。
 * 薄转发：尽量复用新逻辑，绝不复制业务规则。
 *
 * 契约 §2.5：
 * - GET  /api/lend_list                     全量借阅记录（admin 用）→ 保持公开读（旧前端 fetch 不带 token）
 * - GET  /api/user_lend_list?username=      该用户借阅列表 → 公开读（Lead 裁定 ③）
 * - POST /api/lend                          等价 POST /api/lends（body.username 或 token）
 * - GET  /api/check-lend-status?bookId=     { isLent }
 * - GET  /api/check-borrower?bookId=        { exists }
 * - DELETE /api/lend_list/:id               等价 DELETE /api/lends/:id（旧前端传 row.bookId → 兼容）
 * - GET  /api/user/current_user              { username }
 * - GET  /api/admin/current_user             { username }
 * - GET  /api/check-isbn?isbn=               { exists }（旧路径，books.js 里是 /api/books/check-isbn）
 * - 旧认证路径：/register /login /admin/login /admin/register
 */

const express = require('express');
const store = require('../../store');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const auth = require('./auth');
const svc = require('../services/lends');

const router = express.Router();

// ---- 旧认证路径：薄转发到同一 handler ----
router.post('/register', auth.handlers.registerHandler);
router.post('/login', auth.handlers.loginHandler);
router.post('/admin/login', auth.handlers.adminLoginHandler);
router.post('/admin/register', auth.handlers.adminRegisterHandler);

// ---- 旧：全量借阅记录（公开读，旧前端 fetch 无 token）----
router.get('/api/lend_list', (req, res) => {
  const list = store.getLends().slice().sort((a, b) => b.id - a.id);
  res.json(list.map((r) => ({ ...r, returnDate: r.dueDate, overdueDays: svc.overdueDays(r) })));
});

// ---- 旧：该用户借阅列表（公开读）----
router.get('/api/user_lend_list', (req, res) => {
  const username = req.query.username;
  if (!username) return res.status(400).json({ error: 'username 必填' });
  const list = store
    .getLends()
    .filter((r) => r.username === username)
    .slice()
    .sort((a, b) => b.id - a.id);
  res.json(list.map((r) => ({ ...r, returnDate: r.dueDate, overdueDays: svc.overdueDays(r) })));
});

// ---- 旧：借书 ----
// 旧前端传 { bookId, bookname, lendDate, returnDate, username }（无 token）
// 规则复用 services/lends.js 的 createLend（同一份，不复制规则）。
router.post('/api/lend', optionalAuth, (req, res) => {
  const body = req.body || {};
  const username = (req.user && req.user.username) || body.username;
  if (!username) return res.status(400).json({ error: 'username 必填（或登录后带 token）' });

  const out = svc.createLend(username, body);
  if (!out.ok) return res.status(out.status).json({ error: out.error });

  const rec = out.record;
  // 旧前端看 message / lendRecord；新契约看 record → 都给。returnDate 是 dueDate 的镜像（Lead 裁决 ②）
  return res.status(201).json({
    message: 'Book lent successfully!',
    record: { ...rec, returnDate: rec.dueDate },
    lendRecord: { ...rec, returnDate: rec.dueDate },
  });
});

// ---- 旧：该 book 有无在借记录（在借 = borrowed ∪ returning，business-rules v1）----
router.get('/api/check-lend-status', (req, res) => {
  const bookId = parseInt(req.query.bookId, 10);
  if (!bookId) return res.status(400).json({ error: 'Book ID is required.' });
  const isLent = store.getLends().some((r) => r.bookId === bookId && svc.isUnreturned(r));
  res.json({ isLent });
});

// ---- 旧：是否借过（exists）----
router.get('/api/check-borrower', (req, res) => {
  const bookId = parseInt(req.query.bookId, 10);
  const exists = store.getLends().some((r) => r.bookId === bookId);
  res.json({ exists });
});

// ---- 旧：删除借阅记录 ----
// 旧前端 `DELETE /api/lend_list/${row.bookId}` 传的是 bookId 不是记录 id（旧 lend_list 没有 id 字段）。
// 兼容：**先按 bookId 找**（旧前端语义，取该书最近一条）；找不到再按借阅记录 id 找。
// （若先按 id 找，bookId 会与无关记录的 id 撞车 → 删错记录。）
router.delete('/api/lend_list/:id', (req, res) => {
  const raw = parseInt(req.params.id, 10);
  let lends = store.getLends();
  let idx = lends.findIndex((r) => r.bookId === raw);
  if (idx === -1) {
    // 找不到按 bookId；再退一次按 id
    idx = lends.findIndex((r) => r.id === raw);
  }
  if (idx === -1) return res.status(404).json({ error: '借阅记录不存在' });

  const rec = lends[idx];
  lends.splice(idx, 1);
  store.saveLends(lends);

  if (svc.isUnreturned(rec)) {
    const books = store.getBooks();
    const bIdx = books.findIndex((b) => b.bookId === rec.bookId);
    if (bIdx !== -1) {
      books[bIdx].number = Number(books[bIdx].number) + 1;
      store.saveBooks(books);
    }
  }
  res.json({ message: `Borrower with ID ${raw} deleted successfully.` });
});

// ---- 旧：current_user ----
router.get('/api/user/current_user', requireAuth, (req, res) => {
  if (req.user.role !== 'reader') return res.status(403).json({ error: 'Access denied' });
  res.json({ username: req.user.username });
});
router.get('/api/admin/current_user', requireAuth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  res.json({ username: req.user.username });
});

// ---- 旧：/api/check-isbn （新路径是 /api/books/check-isbn）----
router.get('/api/check-isbn', (req, res) => {
  const isbn = String(req.query.isbn || '');
  const exists = store.getBooks().some((b) => String(b.isbn) === isbn);
  res.json({ exists });
});

module.exports = router;
