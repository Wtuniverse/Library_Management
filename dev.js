#!/usr/bin/env node
// @author kzy (Wtuniverse) · https://github.com/Wtuniverse/Library_Management #72124d628b68b36f
'use strict';

/**
 * dev.js — 一条命令启动 Library_Management（零依赖，只用 node 内置模块）。
 *
 *   node dev.js             默认：单端口——起后端（托管 view/dist），浏览器只开 :53111
 *   node dev.js --dev        开发模式：后端 + vite 热更（:5173），改前端代码即时生效
 *   node dev.js --dev -p 5173
 *   PORT=5123 node dev.js    （两种模式都认 PORT）
 *
 * 默认单端口模式：
 * - view/dist 存在 → 只起后端，http://localhost:<PORT> 同时是页面和 API
 * - view/dist 不存在 → 仍然起后端；访问 / 会看到中文提示「请先 cd view && npm run build」
 *   （不自动 build：build 慢，且属于显式动作）
 *
 * 开发模式（--dev / DEV=1）：
 * - 后端 :PORT（托管 dist 仍生效，但页面走 vite）+ vite :5173（VITE_API_BASE_URL 指向后端）
 *
 * 行为：任一子进程退出 → 整组退出（不留孤进程）；Ctrl+C → 一起退出。
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
// 默认 53111：避开 macOS 隔空播放接收器占用的 5000
const PORT = process.env.PORT || '53111';
const DEV_MODE = process.argv.includes('--dev') || process.env.DEV === '1' || process.env.NODE_ENV === 'development';
const DIST = path.join(ROOT, 'view', 'dist');
const C = { reset: '\x1b[0m', dim: '\x1b[2m', blue: '\x1b[36m', gold: '\x1b[33m', green: '\x1b[32m', red: '\x1b[31m' };

function log(tag, color, line) {
  process.stdout.write(`${color}[${tag}]${C.reset} ${line}`);
}

const procs = [];

function start(name, color, cwd, cmd, args, env) {
  const child = spawn(cmd, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  procs.push(child);
  const on = (buf) => String(buf).split('\n').forEach((l) => l && log(name, color, l + '\n'));
  child.stdout.on('data', on);
  child.stderr.on('data', on);
  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      log(name, color, `进程退出 (code=${code} signal=${signal})\n`);
      shutdown(code == null ? 1 : code); // 一个挂了，整组停，不留孤进程
    }
  });
  return child;
}

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const p of procs) {
    try { p.kill('SIGTERM'); } catch { /* already dead */ }
  }
  setTimeout(() => process.exit(exitCode), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const hasDist = fs.existsSync(path.join(DIST, 'index.html'));

if (DEV_MODE) {
  // ---- 开发模式：后端 + vite HMR ----
  log('dev', C.dim, `开发模式：后端(:${PORT}) + vite(:5173)，改前端代码即时生效。Ctrl+C 一起退出\n`);
  start('server', C.blue, path.join(ROOT, 'control'), process.execPath, ['server.js'], { PORT });
  start('view', C.gold, path.join(ROOT, 'view'), 'npx', ['vite', '--port', '5173'], {
    VITE_API_BASE_URL: `http://localhost:${PORT}`,
  });
} else {
  // ---- 默认单端口：只起后端（托管 view/dist）----
  if (hasDist) {
    log('dev', C.dim, `单端口模式：http://localhost:${PORT} 同时提供页面和 API。\n`);
  } else {
    log('dev', C.dim, `单端口模式：后端 :${PORT} 已启动。\n`);
    log('dev', C.red, `前端还没有构建（没找到 view/dist）。请先执行：cd view && npm run build （或根目录 npm run build）\n`);
    log('dev', C.dim, `现在访问 http://localhost:${PORT} 会看到中文提示页。\n`);
  }
  start('server', C.blue, path.join(ROOT, 'control'), process.execPath, ['server.js'], { PORT });
}
