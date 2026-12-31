'use strict';

/**
 * server.js — 入口：只负责监听端口。
 * 可测试的 express app 在 ./app.js。
 */
const app = require('./app');

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
