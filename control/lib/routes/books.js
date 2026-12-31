'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * routes/books.js — 图书 CRUD（全部需登录，reader 可读）。
 *
 * 契约要点：
 * - GET /api/books 无 page 参数 → items 为全量数组、total=length（旧前端兼容）
 * - GET /api/books 有 page/pageSize → 分页
 * - GET /api/books/check-isbn?isbn= → { exists }（另有旧别名 /api/check-isbn）
 * - POST /api/books：name/author/publish/isbn/price/number 必填，price>=0，number>=0 整数；ISBN 重复 409
 * - DELETE /api/books/:id：该书本有在借记录 → 409
 */
const express = require('express');
const store = require('../../store');
const svc = require('../services/lends');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function validateBookInput(body, { partial = false } = {}) {
  const errors = [];
  const required = ['name', 'author', 'publish', 'isbn', 'price', 'number'];
  for (const f of required) {
    if (!partial && (body[f] === undefined || body[f] === null || body[f] === '')) {
      errors.push(`${f} 必填`);
    }
  }
  if (body.price !== undefined) {
    const p = Number(body.price);
    if (Number.isNaN(p) || p < 0) errors.push('price 必须 >= 0');
  }
  if (body.number !== undefined) {
    const n = Number(body.number);
    if (!Number.isInteger(n) || n < 0) errors.push('number 必须为 >= 0 的整数');
  }
  return errors;
}

function toNumberFields(b) {
  return { ...b, price: Number(b.price), number: Number(b.number), bookId: Number(b.bookId) };
}

// GET /api/books?q=&AvailableOnly=true&page=&pageSize=
router.get('/', requireAuth, (req, res) => {
  const { q, AvailableOnly, page, pageSize } = req.query;
  let books = store.getBooks();

  if (q) {
    const kw = String(q).toLowerCase();
    books = books.filter(
      (b) =>
        String(b.name || '').toLowerCase().includes(kw) ||
        String(b.author || '').toLowerCase().includes(kw) ||
        String(b.isbn || '').toLowerCase().includes(kw)
    );
  }
  if (AvailableOnly === 'true' || AvailableOnly === '1') {
    books = books.filter((b) => Number(b.number) > 0);
  }

  const total = books.length;

  // 无 page 参数 → 全量数组（旧前端兼容）
  if (page === undefined || page === '') {
    return res.json({ items: books, total, page: 1, pageSize: total });
  }

  const p = Math.max(1, parseInt(page, 10) || 1);
  const ps = Math.max(1, parseInt(pageSize, 10) || 10);
  const start = (p - 1) * ps;
  return res.json({ items: books.slice(start, start + ps), total, page: p, pageSize: ps });
});

// GET /api/books/check-isbn?isbn=
router.get('/check-isbn', requireAuth, (req, res) => {
  const isbn = String(req.query.isbn || '');
  const exists = store.getBooks().some((b) => String(b.isbn) === isbn);
  res.json({ exists });
});

// GET /api/books/:id
router.get('/:id', requireAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const book = store.getBooks().find((b) => b.bookId === id);
  if (!book) return res.status(404).json({ error: '图书不存在' });
  return res.json(book);
});

// POST /api/books
router.post('/', requireAuth, (req, res) => {
  const body = req.body || {};
  const errs = validateBookInput(body);
  if (errs.length) return res.status(400).json({ error: errs.join('; ') });

  const books = store.getBooks();
  if (books.some((b) => String(b.isbn) === String(body.isbn))) {
    return res.status(409).json({ error: 'ISBN 已存在' });
  }

  const newBook = {
    bookId: store.nextId(books, 'bookId'),
    name: body.name,
    author: body.author,
    publish: body.publish,
    isbn: body.isbn,
    price: Number(body.price),
    number: Number(body.number),
    category: body.category == null ? '' : body.category,
    description: body.description == null ? '' : body.description,
    cover: body.cover == null ? '' : body.cover, // 封面相对路径（covers/{isbn}.jpg）或 ''（前端生成封面兜底）
  };
  books.push(newBook);
  store.saveBooks(books);
  return res.status(201).json(newBook);
});

// PUT /api/books/:id
router.put('/:id', requireAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const books = store.getBooks();
  const idx = books.findIndex((b) => b.bookId === id);
  if (idx === -1) return res.status(404).json({ error: '图书不存在' });

  const body = req.body || {};
  const errs = validateBookInput(body, { partial: true });
  if (errs.length) return res.status(400).json({ error: errs.join('; ') });

  // ISBN 若改成别人已用的 → 409
  if (body.isbn !== undefined && String(body.isbn) !== String(books[idx].isbn)) {
    if (books.some((b, i) => i !== idx && String(b.isbn) === String(body.isbn))) {
      return res.status(409).json({ error: 'ISBN 已存在' });
    }
  }

  const merged = { ...books[idx] };
  const allowed = ['name', 'author', 'publish', 'isbn', 'price', 'number', 'category', 'description', 'cover'];
  for (const k of allowed) {
    if (body[k] !== undefined) merged[k] = body[k];
  }
  merged.bookId = id;
  merged.price = Number(merged.price);
  merged.number = Number(merged.number);

  books[idx] = merged;
  store.saveBooks(books);
  return res.json(merged);
});

// DELETE /api/books/:id
router.delete('/:id', requireAuth, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const books = store.getBooks();
  const idx = books.findIndex((b) => b.bookId === id);
  if (idx === -1) return res.status(404).json({ error: '图书不存在' });

  const hasActiveLend = store
    .getLends()
    .some((r) => r.bookId === id && svc.isUnreturned(r));
  if (hasActiveLend) {
    return res.status(409).json({ error: '该图书有在借记录，不能删除' });
  }

  books.splice(idx, 1);
  store.saveBooks(books);
  return res.json({ message: `图书 ${id} 已删除` });
});

module.exports = router;
