#!/usr/bin/env node
'use strict';

/**
 * dev.js — 一条命令同时启动后端 + 前端（零依赖）。
 *
 *   node dev.js          # 后端 :5000（可用 PORT 覆盖）+ 前端 :5173
 *   PORT=5123 node dev.js
 *
 * 行为：
 * - 后端进程退出（端口被占等）→ 整组退出，避免前端孤跑
 * - Ctrl+C / SIGINT → 同时终止两个子进程
 */

const { spawn } = require('child_process');
const path = require('path');

const ROOT = __dirname;
const PORT = process.env.PORT || '5000';
const C = { reset: '\x1b[0m', dim: '\x1b[2m', blue: '\x1b[36m', gold: '\x1b[33m', red: '\x1b[31m' };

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

log('dev', C.dim, `同时启动后端(:${PORT}) 与前端(vite)… Ctrl+C 一起退出\n`);

start('server', C.blue, path.join(ROOT, 'control'), process.execPath, ['server.js'], { PORT });
start('view', C.gold, path.join(ROOT, 'view'), 'npx', ['vite', '--port', '5173'], {
  VITE_API_BASE_URL: `http://localhost:${PORT}`,
});
