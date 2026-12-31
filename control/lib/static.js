'use strict';

// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2

/**
 * lib/static.js — 单端口部署：后端托管 view/dist 的前端静态产物 + 图书封面目录 /covers。
 *
 * 挂载顺序（在 app.js 里）：
 *   API 路由 → /api/* JSON 404 → staticMiddleware → SPA fallback → 404 JSON → error handler
 *
 * 规则：
 * - /covers/* → control/data/covers/（books.json 的 cover 字段 "covers/{isbn}.jpg" 相对路径直接可用）
 *   Cache-Control: public, max-age=604800；找不到 → 404（不落 SPA fallback）
 * - 静态文件命中（带 hash 的 assets/*）→ 长缓存 `public, max-age=31536000, immutable`
 * - index.html → `no-cache`（必须每次拿最新，否则引用旧的 hash 资源）
 * - 非 /api 的 GET + Accept 含 text/html + 不是已知 API 别名 → 发 index.html（SPA fallback）
 * - /api/* 与旧 API 别名路径（/register /login /admin/login /admin/register）→ 交给下游 JSON 404
 * - dist 不存在 → 200 中文提示页（「请先 cd view && npm run build」），不 500
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_DIST = path.join(__dirname, '..', '..', 'view', 'dist');
const DEFAULT_COVERS = path.join(__dirname, '..', 'data', 'covers');

const COVERS_CACHE_CONTROL = 'public, max-age=604800'; // 封面基本不变 → 7 天

/** 旧 API 别名（不在 /api 前缀下的那些）——不得被 SPA fallback 当成页面。 */
const LEGACY_API_PATHS = new Set(['/register', '/login', '/admin/login', '/admin/register']);

/** 该请求是不是 API 请求（决定「404 JSON 还是 SPA 页面」）。 */
function isApiPath(p) {
  if (p === '/api' || p.startsWith('/api/')) return true;
  return LEGACY_API_PATHS.has(p);
}

/** dist 目录：STATIC_DIR 环境变量可覆盖（测试用临时 dist）。 */
function resolveDistDir() {
  return process.env.STATIC_DIR ? path.resolve(process.env.STATIC_DIR) : DEFAULT_DIST;
}

/** 封面目录：COVERS_DIR 环境变量可覆盖（测试用临时 covers）。 */
function resolveCoversDir() {
  return process.env.COVERS_DIR ? path.resolve(process.env.COVERS_DIR) : DEFAULT_COVERS;
}

/** dist 不存在时的中文提示页（200，告诉用户怎么修，而不是 500）。 */
function missingDistPage(distDir) {
  return [
    '<!doctype html>',
    '<html lang="zh-CN"><head><meta charset="utf-8"><title>前端尚未构建</title>',
    '<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:10vh auto;padding:0 24px;line-height:1.8;color:#222}',
    'code{background:#f3f3f3;padding:2px 8px;border-radius:4px;font-size:1.05em}',
    'pre{background:#f6f8fa;padding:12px 16px;border-radius:8px;overflow:auto}</style></head><body>',
    '<h1>前端页面还没构建</h1>',
    '<p>后端已启动，但没有找到前端构建产物目录：</p>',
    `<pre>${distDir}</pre>`,
    '<p>请先在项目根目录执行：</p>',
    '<pre>cd view &amp;&amp; npm run build</pre>',
    '<p>或用根目录一键命令：</p>',
    '<pre>npm run build &amp;&amp; npm start</pre>',
    '<p>完成后刷新本页即可。</p>',
    '</body></html>',
  ].join('\n');
}

/** 带 hash 的 assets 长缓存；index.html 禁缓存；其它静态文件按 1 小时。 */
function setStaticHeaders(res, filePath) {
  const base = path.basename(filePath);
  if (base === 'index.html') {
    res.setHeader('Cache-Control', 'no-cache');
  } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
}

/**
 * 挂载 static + SPA fallback。
 * 用法：app.use(createStaticMiddleware())  —— 必须放在 API 路由之后、404 之前。
 */
function createStaticMiddleware() {
  const express = require('express');
  const router = express.Router();

  // 0) 图书封面：/covers/* → control/data/covers/（必须在 dist static 与 SPA fallback 之前）
  router.use(
    '/covers',
    express.static(resolveCoversDir(), {
      fallthrough: true,
      setHeaders(res) {
        res.setHeader('Cache-Control', COVERS_CACHE_CONTROL);
      },
    })
  );
  // 封面没命中 → 404（不能让 SPA fallback 把缺的 .jpg 变成 index.html）
  router.use('/covers', (req, res) => res.status(404).json({ error: '封面不存在' }));

  // 1) 静态文件（先查文件系统语义：命中就直接返回）
  router.use((req, res, next) => {
    const distDir = resolveDistDir();
    if (!fs.existsSync(distDir)) return next('no-dist'); // 交给下面的 missing-dist 处理

    // 对 /api/* 或旧 API 别名：完全不碰（让下游给 JSON 404）
    if (isApiPath(req.path)) return next();

    const staticMw = express.static(distDir, {
      index: 'index.html',
      setHeaders: setStaticHeaders,
      fallthrough: true,
    });
    staticMw(req, res, (err) => {
      if (err) return next(err);
      if (res.headersSent) return;
      return next();
    });
  });

  // 2) SPA fallback：只接 GET + Accept 含 text/html + 非 API 路径
  router.get('*', (req, res, next) => {
    if (isApiPath(req.path)) return next(); // /api/* → 下游 JSON 404
    const accept = String(req.headers.accept || '');
    if (!accept.includes('text/html')) return next();

    const distDir = resolveDistDir();
    const indexHtml = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtml)) return next('no-dist');
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(indexHtml);
  });

  // 3) dist 不存在 → 中文提示页（200，可读可操作，不 500）
  // eslint-disable-next-line no-unused-vars
  router.use((err, req, res, next) => {
    if (err !== 'no-dist') return next(err);
    if (isApiPath(req.path)) return next(); // API 仍走 JSON 404
    res.status(200).type('html').send(missingDistPage(resolveDistDir()));
  });

  return router;
}

module.exports = {
  createStaticMiddleware,
  isApiPath,
  resolveDistDir,
  resolveCoversDir,
  DEFAULT_DIST,
  DEFAULT_COVERS,
};
