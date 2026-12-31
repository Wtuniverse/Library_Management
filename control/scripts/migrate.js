'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * scripts/migrate.js — 一次性数据迁移（可重跑，幂等）。
 *
 * 迁移前请先备份：control/data/backup-original/（已由 Lead 要求 cp -R 完成）。
 * 迁移内容：
 *   - lend_list 旧记录：补 id（按数组序自增 1..N）、status:'borrowed'（无归还证据，不猜 returned）、
 *     dueDate = 原 returnDate（应还日期）、returnedAt:null、renewCount:0，并去掉旧字段 returnDate。
 *   - books：补 category:'' / description:'' 默认值。
 *
 * 用法：cd control && node scripts/migrate.js
 */

const store = require('../store');

store.ensureMigrated(true);

const lends = store.getLends();
const books = store.getBooks();
console.log('migrated lends:', lends.length);
console.log('books:', books.length);
console.log('sample lend:', JSON.stringify(lends[0]));
