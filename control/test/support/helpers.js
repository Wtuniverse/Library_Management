'use strict';

/**
 * test/helpers.js — node:test 共用夹具。
 *
 * 关键：每个测试文件用**临时 DATA_DIR**，绝不动 control/data 真数据。
 * 做法：在 require('../../app') 之前先设置 process.env.DATA_DIR = <os.tmpdir 下唯一目录>。
 * （store.js 在 require 时读 process.env.DATA_DIR 决定路径。）
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

let server = null;
let baseUrl = null;

/** 建一个临时数据目录 + 最小的数据集，返回 dir。 */
function makeTempDataDir(seed) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-mgmt-test-'));
  const defaults = {
    users: [],
    admins: [],
    books: [],
    lends: [],
  };
  const data = { ...defaults, ...(seed || {}) };
  fs.writeFileSync(path.join(dir, 'users.json'), JSON.stringify(data.users, null, 2));
  fs.writeFileSync(path.join(dir, 'admins.json'), JSON.stringify(data.admins, null, 2));
  fs.writeFileSync(path.join(dir, 'books.json'), JSON.stringify(data.books, null, 2));
  fs.writeFileSync(path.join(dir, 'lend_list.json'), JSON.stringify(data.lends, null, 2));
  return dir;
}

/** 起一个随机端口的临时 server（app 来自 require('../../app')）。 */
async function startServer() {
  const app = require('../../app');
  return new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve(baseUrl);
    });
  });
}

function stopServer() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    server.close(() => {
      server = null;
      resolve();
    });
  });
}

async function api(method, urlPath, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + urlPath, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  const text = await res.text();
  try {
    json = text ? JSON.parse(text) : null;
  } catch (e) {
    json = { raw: text };
  }
  return { status: res.status, body: json };
}

module.exports = { makeTempDataDir, startServer, stopServer, api };
