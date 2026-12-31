'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * routes/lends.js — 借阅状态机 HTTP 层（规则在 services/lends.js）。
 *
 * 状态机（business-rules v1）：
 *   borrowed → (读者本人 request-return) → returning → (admin 确认 /return) → returned
 *   returning → (读者本人 cancel-return) → borrowed
 *   borrowed → (admin 直接 /return，线下还书) → returned
 * reader 不能直接 /return（403）；renew 只在 borrowed 且未逾期时可用。
 * 逾期：未归还（borrowed ∪ returning）且 dueDate < today（不得用 returnDate 判在借）。
 */

const express = require('express');
const store = require('../../store');
const svc = require('../services/lends');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const { isOverdue, overdueDays, addDays, RENEW_LIMIT, RENEW_DAYS } = svc;

/** 返回给前端的记录形态：都带 bookname / dueDate / status 等；可选 overdueDays。 */
function decorate(rec) {
  return { ...rec, overdueDays: overdueDays(rec) };
}

/** 按 status query 过滤：borrowed | returning | returned | overdue（overdue=未归还且已过期） */
function filterByStatus(list, status) {
  if (!status) return list;
  if (status === 'overdue') return list.filter((r) => isOverdue(r));
  return list.filter((r) => r.status === status);
}

// ---------------------------------------------------------------------------
// GET /api/lends/my  — 当前登录用户（token.username）的全部借阅记录，倒序
// ---------------------------------------------------------------------------
router.get('/my', requireAuth, (req, res) => {
  const username = req.user.username;
  let list = store.getLends().filter((r) => r.username === username);
  list = filterByStatus(list, req.query.status);
  list = list.slice().sort((a, b) => b.id - a.id);
  res.json(list.map(decorate));
});

// ---------------------------------------------------------------------------
// GET /api/lends — admin 全量（q / status / page / pageSize；默认全量）
// ---------------------------------------------------------------------------
router.get('/', requireAdmin, (req, res) => {
  const { q, status, page, pageSize } = req.query;
  let list = store.getLends();

  if (q) {
    const kw = String(q).toLowerCase();
    list = list.filter(
      (r) =>
        String(r.bookname || '').toLowerCase().includes(kw) ||
        String(r.username || '').toLowerCase().includes(kw)
    );
  }
  list = filterByStatus(list, status);
  list = list.slice().sort((a, b) => b.id - a.id);

  const total = list.length;
  if (page === undefined || page === '') {
    return res.json(list.map(decorate));
  }
  const p = Math.max(1, parseInt(page, 10) || 1);
  const ps = Math.max(1, parseInt(pageSize, 10) || 10);
  const start = (p - 1) * ps;
  return res.json({ items: list.slice(start, start + ps).map(decorate), total, page: p, pageSize: ps });
});

// ---------------------------------------------------------------------------
// POST /api/lends — 借书（规则见 services/lends.js createLend）
// ---------------------------------------------------------------------------
router.post('/', requireAuth, (req, res) => {
  const out = svc.createLend(req.user.username, req.body || {});
  if (!out.ok) return res.status(out.status).json({ error: out.error });
  return res.status(201).json({ record: decorate(out.record) });
});

// ---------------------------------------------------------------------------
// POST /api/lends/:id/request-return — 读者本人：borrowed → returning（申请归还）
// 只有记录 owner（且是 reader）能申请；admin 走 /return 直接确认。
// ---------------------------------------------------------------------------
router.post('/:id/request-return', requireAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const lends = store.getLends();
  const idx = lends.findIndex((r) => r.id === id);
  if (idx === -1) return res.status(404).json({ error: '借阅记录不存在' });

  const rec = lends[idx];
  // 「reader 本人」：只认记录 owner；admin / 他人 → 403
  if (req.user.role !== 'reader' || rec.username !== req.user.username) {
    return res.status(403).json({ error: '只能为自己的借阅申请归还' });
  }
  if (rec.status === 'returning') {
    return res.status(400).json({ error: '已提交归还申请，等待馆员确认' });
  }
  if (rec.status !== 'borrowed') {
    return res.status(400).json({ error: '该记录已归还，不能申请归还' });
  }

  rec.status = 'returning';
  lends[idx] = rec;
  store.saveLends(lends);
  return res.json(decorate(rec));
});

// ---------------------------------------------------------------------------
// POST /api/lends/:id/cancel-return — 读者本人：returning → borrowed（撤销申请）
// ---------------------------------------------------------------------------
router.post('/:id/cancel-return', requireAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const lends = store.getLends();
  const idx = lends.findIndex((r) => r.id === id);
  if (idx === -1) return res.status(404).json({ error: '借阅记录不存在' });

  const rec = lends[idx];
  if (req.user.role !== 'reader' || rec.username !== req.user.username) {
    return res.status(403).json({ error: '只能撤销自己的归还申请' });
  }
  if (rec.status !== 'returning') {
    return res.status(400).json({ error: '该记录没有待确认的归还申请' });
  }

  rec.status = 'borrowed';
  lends[idx] = rec;
  store.saveLends(lends);
  return res.json(decorate(rec));
});

// ---------------------------------------------------------------------------
// POST /api/lends/:id/return — **admin only**：确认归还
// （business-rules §2.2）管理员对 borrowed（线下直接还书）或 returning（确认申请）
// 均可确认 → status=returned、returnedAt=今天、book.number += 1。
// reader 调这个端点 → 403（读者只能 request-return）。
// ---------------------------------------------------------------------------
router.post('/:id/return', requireAuth, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: '归还须由馆员确认，请先提交归还申请' });
  }
  const id = parseInt(req.params.id, 10);
  const lends = store.getLends();
  const idx = lends.findIndex((r) => r.id === id);
  if (idx === -1) return res.status(404).json({ error: '借阅记录不存在' });

  const rec = lends[idx];
  if (rec.status === 'returned') {
    return res.status(400).json({ error: '该记录已归还' });
  }
  if (rec.status !== 'borrowed' && rec.status !== 'returning') {
    return res.status(400).json({ error: '该记录状态不可确认归还' });
  }

  rec.status = 'returned';
  rec.returnedAt = svc.today();
  lends[idx] = rec;
  store.saveLends(lends);

  const books = store.getBooks();
  const bIdx = books.findIndex((b) => b.bookId === rec.bookId); // 用记录里的 bookId，不是 id
  if (bIdx !== -1) {
    books[bIdx].number = Number(books[bIdx].number) + 1;
    store.saveBooks(books);
  }
  return res.json(decorate(rec));
});

// ---------------------------------------------------------------------------
// POST /api/lends/:id/renew — 本人；仅 borrowed 且未逾期；
//   dueDate += 14 天（从原 dueDate 起算）；上限 2 次；returning / returned → 400
// ---------------------------------------------------------------------------
router.post('/:id/renew', requireAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const lends = store.getLends();
  const idx = lends.findIndex((r) => r.id === id);
  if (idx === -1) return res.status(404).json({ error: '借阅记录不存在' });

  const rec = lends[idx];
  if (req.user.role !== 'admin' && rec.username !== req.user.username) {
    return res.status(403).json({ error: '只能续借自己的借阅记录' });
  }
  if (rec.status === 'returning') {
    return res.status(400).json({ error: '归还确认中，不能续借' });
  }
  if (rec.status !== 'borrowed') {
    return res.status(400).json({ error: '已归还的记录不能续借' });
  }
  if (isOverdue(rec)) {
    return res.status(400).json({ error: '该书已逾期，请到馆办理归还' });
  }
  if (rec.renewCount >= RENEW_LIMIT) {
    return res.status(400).json({ error: `续借次数已达上限（${RENEW_LIMIT} 次）` });
  }

  rec.dueDate = addDays(rec.dueDate, RENEW_DAYS);
  rec.renewCount += 1;
  lends[idx] = rec;
  store.saveLends(lends);
  return res.json(decorate(rec));
});

// ---------------------------------------------------------------------------
// DELETE /api/lends/:id — admin；若还在借中，book.number += 1
// ---------------------------------------------------------------------------
router.delete('/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const lends = store.getLends();
  const idx = lends.findIndex((r) => r.id === id);
  if (idx === -1) return res.status(404).json({ error: '借阅记录不存在' });

  const rec = lends[idx];
  lends.splice(idx, 1);
  store.saveLends(lends);

  // 「还在借中」= 未归还（borrowed ∪ returning）→ 删除会回库存
  if (svc.isUnreturned(rec)) {
    const books = store.getBooks();
    const bIdx = books.findIndex((b) => b.bookId === rec.bookId);
    if (bIdx !== -1) {
      books[bIdx].number = Number(books[bIdx].number) + 1;
      store.saveBooks(books);
    }
  }
  return res.json({ message: `借阅记录 ${id} 已删除` });
});

module.exports = router;
module.exports.isOverdue = isOverdue;
module.exports.overdueDays = overdueDays;
module.exports.addDays = addDays;
module.exports.RENEW_LIMIT = RENEW_LIMIT;
