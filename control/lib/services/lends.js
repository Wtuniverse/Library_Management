'use strict';

/**
 * services/lends.js — 借阅状态机的纯领域函数（不走 express）。
 * POST /api/lends 与旧 POST /api/lend 共用这一份规则，避免两套规则漂移。
 *
 * createLend(username, { bookId, dueDate?, returnDate? })
 *   → { ok: true, record } | { ok: false, status, error }
 */

const store = require('../../store');

const LOAN_DAYS = 14;
const RENEW_DAYS = 14;
const RENEW_LIMIT = 2;

function today() {
  return new Date().toISOString().slice(0, 10);
}
function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function isOverdue(rec, t = today()) {
  return rec.status === 'borrowed' && rec.dueDate < t;
}
function overdueDays(rec, t = today()) {
  if (!isOverdue(rec, t)) return 0;
  return Math.round((new Date(`${t}T00:00:00Z`) - new Date(`${rec.dueDate}T00:00:00Z`)) / 86400000);
}

/** 创建一笔借阅（规则集中于此：书存在 / 有库存 / 无重复在借 / 无逾期未还 / dueDate 合法）。 */
function createLend(username, body) {
  const bookId = parseInt(body.bookId, 10);
  if (!Number.isInteger(bookId) || bookId <= 0) {
    return { ok: false, status: 400, error: 'bookId 无效' };
  }

  const books = store.getBooks();
  const bookIdx = books.findIndex((b) => b.bookId === bookId);
  if (bookIdx === -1) return { ok: false, status: 404, error: '图书不存在' };
  if (Number(books[bookIdx].number) <= 0) {
    return { ok: false, status: 400, error: '该书无库存可借' };
  }

  const lends = store.getLends();
  const dup = lends.some((r) => r.bookId === bookId && r.username === username && r.status === 'borrowed');
  if (dup) return { ok: false, status: 409, error: '你已借阅该书且尚未归还' };

  if (lends.some((r) => r.username === username && isOverdue(r))) {
    return { ok: false, status: 400, error: '你有逾期未还的图书，请先归还' };
  }

  const rawDue = body.dueDate !== undefined ? body.dueDate : body.returnDate; // 旧字段名 returnDate 别名
  let dueDate;
  const t = today();
  if (rawDue !== undefined && rawDue !== null && rawDue !== '') {
    dueDate = String(rawDue).slice(0, 10);
    if (Number.isNaN(new Date(`${dueDate}T00:00:00Z`).getTime())) {
      return { ok: false, status: 400, error: 'dueDate 格式无效（应为 YYYY-MM-DD）' };
    }
    if (dueDate < t) return { ok: false, status: 400, error: '应还日期不得早于今天' };
  } else {
    dueDate = addDays(t, LOAN_DAYS);
  }

  const record = {
    id: store.nextId(lends, 'id'),
    bookId,
    bookname: books[bookIdx].name,
    username,
    lendDate: t,
    dueDate,
    status: 'borrowed',
    returnedAt: null,
    renewCount: 0,
  };

  lends.push(record);
  books[bookIdx].number = Number(books[bookIdx].number) - 1;
  store.saveBooks(books);
  store.saveLends(lends);

  return { ok: true, record };
}

module.exports = {
  LOAN_DAYS,
  RENEW_DAYS,
  RENEW_LIMIT,
  today,
  addDays,
  isOverdue,
  overdueDays,
  createLend,
};
