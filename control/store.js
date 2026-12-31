'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * store.js — 集中式 JSON 文件数据层。
 *
 * - 所有读写都走这里；DATA_DIR 环境变量可把数据目录指到临时目录（测试用）。
 * - 写入是原子的：先写 `<file>.tmp` 再 rename，避免半截文件。
 * - 首次加载时做一次迁移：lend_list 旧记录补 id / status / dueDate / returnedAt / renewCount。
 * - 旧字段名 returnDate（应还日期）读入时映射为 dueDate。
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');

const FILES = {
  users: 'users.json',
  admins: 'admins.json',
  books: 'books.json',
  lends: 'lend_list.json',
};

function filePath(name) {
  return path.join(DATA_DIR, FILES[name]);
}

/** 读取 JSON 数组；文件不存在则返回 []。损坏则抛出（不静默吞掉数据）。 */
function readRaw(name) {
  const p = filePath(name);
  if (!fs.existsSync(p)) return [];
  const text = fs.readFileSync(p, 'utf8').trim();
  if (!text) return [];
  const data = JSON.parse(text);
  return Array.isArray(data) ? data : [];
}

/** 原子写：writeFile(tmp) → rename(tmp, target)。 */
function writeRaw(name, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const target = filePath(name);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, target);
}

// ---------------------------------------------------------------------------
// 迁移：lend_list 旧记录 → LendRecord
// ---------------------------------------------------------------------------

const TODAY = () => new Date().toISOString().slice(0, 10);

/**
 * 把一条旧记录规范化为 LendRecord。
 * 旧数据没有 id/status/returnedAt/renewCount，只有 returnDate（= 应还日期）。
 * 旧数据无任何归还证据 → status 一律 'borrowed'（Lead 裁定）。
 * status 三态（business-rules v1）：'borrowed' | 'returning' | 'returned'，
 * 未知/缺省 → 按旧数据口径回退 'borrowed'。
 */
const VALID_STATUS = new Set(['borrowed', 'returning', 'returned']);

function normalizeLendRecord(rec, id) {
  const dueDate = rec.dueDate != null ? rec.dueDate : rec.returnDate; // 旧字段名兼容
  const status = VALID_STATUS.has(rec.status) ? rec.status : 'borrowed';
  return {
    id: rec.id != null ? rec.id : id,
    bookId: rec.bookId,
    bookname: rec.bookname || '',
    username: rec.username,
    lendDate: rec.lendDate || '',
    dueDate: dueDate || rec.lendDate || TODAY(),
    status,
    returnedAt: status === 'returned' ? (rec.returnedAt || null) : null,
    renewCount: Number.isInteger(rec.renewCount) ? rec.renewCount : 0,
  };
}

/** 对借阅记录做幂等迁移：补全缺失的 id（自增）与字段；已有 id 的保持。 */
function migrateLends(records) {
  let maxId = records.reduce((m, r) => (Number.isInteger(r.id) && r.id > m ? r.id : m), 0);
  let changed = false;
  const out = records.map((r) => {
    if (r.id == null) {
      maxId += 1;
      changed = true;
      return normalizeLendRecord(r, maxId);
    }
    // 已有 id → 只补缺失字段 / 旧字段名
    if (r.dueDate === undefined || r.status === undefined || r.renewCount === undefined || 'returnDate' in r) {
      changed = true;
      const n = normalizeLendRecord(r, r.id);
      if (n.dueDate === undefined) n.dueDate = r.returnDate || r.lendDate;
      return n;
    }
    return r;
  });
  return { records: out, changed };
}

/** 补 books 的新增可选字段（category / description / cover），容忍旧数据缺失。 */
function normalizeBook(book) {
  return {
    ...book,
    category: book.category == null ? '' : book.category,
    description: book.description == null ? '' : book.description,
    cover: book.cover == null ? '' : book.cover, // 空串 = 前端生成封面兜底；相对路径如 covers/{isbn}.jpg
  };
}

let migrated = false;

/** 幂等迁移：只在首次调用时真正检查和写盘。测试可 setDataDir 后重置。 */
function ensureMigrated(force = false) {
  if (migrated && !force) return;
  migrated = true;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  // 确保四张表存在
  for (const name of Object.keys(FILES)) {
    if (!fs.existsSync(filePath(name))) writeRaw(name, []);
  }
  const lends = readRaw('lends');
  const { records, changed } = migrateLends(lends);
  if (changed) writeRaw('lends', records);

  const books = readRaw('books');
  const nbooks = books.map(normalizeBook);
  if (JSON.stringify(nbooks) !== JSON.stringify(books)) writeRaw('books', nbooks);
}

function resetMigrationFlag() {
  migrated = false;
}

// ---------------------------------------------------------------------------
// 数据访问 API
// ---------------------------------------------------------------------------

const store = {
  DATA_DIR,
  filePath,
  ensureMigrated,
  resetMigrationFlag,
  today: TODAY,

  getUsers() { return readRaw('users'); },
  saveUsers(u) { writeRaw('users', u); },
  getAdmins() { return readRaw('admins'); },
  saveAdmins(a) { writeRaw('admins', a); },
  getBooks() { return readRaw('books').map(normalizeBook); },
  saveBooks(b) { writeRaw('books', b); },
  /** 读取借阅记录，统一给每条带 dueDate 等规范字段（不改盘）。 */
  getLends() { return readRaw('lends').map((r) => normalizeLendRecord(r, r.id)); },
  saveLends(l) { writeRaw('lends', l); },

  /** 下一个可用的自增 id（用于 lends / books）。 */
  nextId(list, key) {
    return list.reduce((m, x) => (Number.isInteger(x[key]) && x[key] > m ? x[key] : m), 0) + 1;
  },
};

/** 纯函数（供单元测试直接调）：迁移 / 规范化。 */
store._internals = { migrateLends, normalizeLendRecord, normalizeBook };

module.exports = store;
