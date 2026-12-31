'use strict';

/**
 * test/fixtures.js — 在 require app 之前设置 DATA_DIR 并放种子数据。
 * 被每个 *.test.js 第一个 require。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-mgmt-test-'));
process.env.DATA_DIR = dir;
process.env.ADMIN_SECURITY_CODE = process.env.ADMIN_SECURITY_CODE || '12345678';

const bcrypt = require('bcrypt');

// 同步哈希（bcrypt.hashSync）—— 用完即弃的测试数据
function seed() {
  const users = [
    { username: 'kzy', password: bcrypt.hashSync('pass123', 4), email: 'kzy@example.com' },
    { username: 'zb', password: bcrypt.hashSync('pass456', 4), email: 'zb@example.com' },
  ];
  const admins = [
    { username: 'admin1', password: bcrypt.hashSync('adminpass', 4), email: 'admin1@example.com' },
    { username: 'kzyadm', password: bcrypt.hashSync('adminpass2', 4), securityCode: '12345678' },
  ];
  const books = [
    { bookId: 1, name: '大雪中的山庄', author: '东野圭吾', publish: '北京十月文艺出版社', isbn: '9787530216835', price: 35, number: 2, category: '', description: '' },
    { bookId: 2, name: '三生三世 十里桃花', author: '唐七公子', publish: '沈阳出版社', isbn: '9787544138000', price: 26.8, number: 1, category: '', description: '' },
    { bookId: 3, name: '何以笙箫默', author: '顾漫', publish: '朝华出版社', isbn: '9787505414709', price: 15, number: 0, category: '', description: '' },
  ];
  // 一条旧格式（returnDate）记录，用来验迁移与兼容
  const lends = [
    { bookId: 3, bookname: '何以笙箫默', lendDate: '2024-12-01', returnDate: '2024-12-11', username: 'kzy' },
  ];
  fs.writeFileSync(path.join(dir, 'users.json'), JSON.stringify(users, null, 2));
  fs.writeFileSync(path.join(dir, 'admins.json'), JSON.stringify(admins, null, 2));
  fs.writeFileSync(path.join(dir, 'books.json'), JSON.stringify(books, null, 2));
  fs.writeFileSync(path.join(dir, 'lend_list.json'), JSON.stringify(lends, null, 2));
}

seed();

module.exports = { dir };
