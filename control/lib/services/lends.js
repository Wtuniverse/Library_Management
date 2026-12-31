'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * services/lends.js — 借阅状态机的纯领域函数（不走 express）。
 * POST /api/lends 与旧 POST /api/lend 共用这一份规则，避免两套规则漂移。
 *
 * 状态机（business-rules v1）：
 *   borrowed --(读者申请 request-return)--> returning --(admin 确认 return)--> returned
 *   returning --(读者撤销 cancel-return)--> borrowed
 *   borrowed --(admin 确认 return，线下直接还书)--> returned
 *
 * 逾期：未归还（borrowed ∪ returning）且 dueDate < today。
 */

const store = require('../../store');

const LOAN_DAYS = 14;
const RENEW_DAYS = 14;
const RENEW_LIMIT = 2;
const DEFAULT_MAX_BORROW = 5;

function today() {
  return new Date().toISOString().slice(0, 10);
}
function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 未归还（在读者手上）：borrowed 或 returning。 */
function isUnreturned(rec) {
  return rec.status === 'borrowed' || rec.status === 'returning';
}

/** 逾期：未归还 && dueDate < today（business-rules：returning 也算未归还）。 */
function isOverdue(rec, t = today()) {
  return isUnreturned(rec) && rec.dueDate < t;
}
function overdueDays(rec, t = today()) {
  if (!isOverdue(rec, t)) return 0;
  return Math.round((new Date(`${t}T00:00:00Z`) - new Date(`${rec.dueDate}T00:00:00Z`)) / 86400000);
}

/** 借阅上限：MAX_BORROW 环境变量，默认 5（每次调用读，便于测试/运维改）。 */
function maxBorrow() {
  const n = parseInt(process.env.MAX_BORROW, 10);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_MAX_BORROW;
}

/** 某读者当前在借总数（borrowed + returning；书在读者手上就算）。 */
function activeBorrowCount(lends, username) {
  return lends.filter((r) => r.username === username && isUnreturned(r)).length;
}

/** 创建一笔借阅（规则集中于此：书存在 / 有库存 / 无重复在借 / 无逾期未还 / 上限 / dueDate 合法）。 */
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
  // 重复在借：同用户同书，且在借（borrowed ∪ returning）→ 409
  const dup = lends.some((r) => r.bookId === bookId && r.username === username && isUnreturned(r));
  if (dup) return { ok: false, status: 409, error: '你已借阅该书且尚未归还' };

  if (lends.some((r) => r.username === username && isOverdue(r))) {
    return { ok: false, status: 400, error: '你有逾期未还的图书，请先归还' };
  }

  // 借阅上限（在借总数 borrowed + returning，含本次）
  const limit = maxBorrow();
  if (activeBorrowCount(lends, username) + 1 > limit) {
    return { ok: false, status: 400, error: `在借数量已达上限（${limit} 本），请先归还部分图书` };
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
  DEFAULT_MAX_BORROW,
  today,
  addDays,
  isUnreturned,
  isOverdue,
  overdueDays,
  maxBorrow,
  activeBorrowCount,
  createLend,
};
