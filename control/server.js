'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * server.js — 入口：只负责监听端口。
 * 可测试的 express app 在 ./app.js。
 */
const app = require('./app');

// 默认 53111：macOS 的隔空播放接收器（ControlCenter）长期占用 5000，避开常见冲突
const PORT = process.env.PORT || 53111;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
