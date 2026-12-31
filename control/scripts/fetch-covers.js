#!/usr/bin/env node
// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2
/**
 * fetch-covers.js — 从豆瓣抓取 14 本书的真实封面，失败的书生成极简 SVG 兜底封面。
 * 零第三方依赖，幂等可重跑（已存在且 >3KB 的本地文件直接跳过）。
 * 用法: node control/scripts/fetch-covers.js
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const COVERS = path.join(DATA, 'covers');
const BOOKS_JSON = path.join(DATA, 'books.json');
const MIN_SIZE = 3 * 1024; // 3KB

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const HEADERS = { 'User-Agent': UA, 'Referer': 'https://book.douban.com', 'Accept': 'image/webp,image/*,*/*;q=0.8' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const randSleep = () => sleep(1500 + Math.floor(Math.random() * 1500));

const { execFileSync } = require('child_process');

// 豆瓣反爬会按 TLS 指纹拦截 Node 的 https 请求（curl 可过），故统一走系统 curl
function curlBuf(url, headers) {
  const args = ['-sSL', '--max-time', '20', url, '-A', UA];
  for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`);
  return execFileSync('curl', args, { maxBuffer: 32 * 1024 * 1024 });
}

function get(url, headers) {
  const buf = curlBuf(url, headers);
  return Promise.resolve(buf);
}

const PAGE_HEADERS = {
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9',
};
const getText = (url) => get(url, PAGE_HEADERS).then((b) => b.toString('utf8'));

// 纯手动 JSON 转义（避免碰字符集问题）
function esc(s) { return s.replace(/[\u007f-\uffff]/g, (c) => c); }

async function searchSubjectId(name, author, isbn) {
  // 路线 0（最准）：用 ISBN 在 book.douban.com 搜索，结果页内嵌 JSON 含 subject url
  if (isbn) {
    try {
      const html = await getText(`https://book.douban.com/subject_search?search_text=${encodeURIComponent(isbn)}`);
      const m = html.match(/book\.douban\.com\/subject\/(\d+)\//);
      if (m) return m[1];
    } catch (e) { /* next */ }
  }
  // 路线 1: suggest 接口（当前已 404，保留兼容）
  try {
    const body = await getText(`https://www.douban.com/j/subject_suggest?q=${encodeURIComponent(name)}`);
    const list = JSON.parse(body);
    for (const item of list) {
      if (item.type === 'b' && item.id) return item.id;
    }
    if (list[0] && list[0].id) return list[0].id;
  } catch (e) { /* fallback */ }
  // 路线 2: 搜索页
  const q = encodeURIComponent(`${name} ${author}`);
  const html = await getText(`https://www.douban.com/search?q=${q}`);
  const m = html.match(/subject\/(\d+)/) || html.match(/sid:\s*(\d+)/);
  if (m) return m[1];
  return null;
}

async function fetchCoverUrl(subjectId) {
  const html = await getText(`https://book.douban.com/subject/${subjectId}/`);
  const m = html.match(/img\d\.doubanio\.com\/view\/subject\/l\/public\/s\d+\.(?:jpg|png)/);
  return m ? `https://${m[0]}` : null;
}

function isJpeg(buf) {
  return buf.length > MIN_SIZE && buf[0] === 0xff && buf[1] === 0xd8;
}

// 极简 SVG 兜底封面：渐变底 + 首字大字 + 竖排书名
function makeFallbackSvg(book) {
  const palettes = [
    ['#3a4a6b', '#5a7bb5'], ['#6b3a4a', '#b55a7b'], ['#3a6b5a', '#5ab587'],
    ['#6b5a3a', '#b5985a'], ['#4a3a6b', '#7b5ab5'], ['#6b3a3a', '#b55a5a'],
  ];
  const [c1, c2] = palettes[book.bookId % palettes.length];
  const title = book.name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const first = title.charAt(0);
  const chars = [...title].slice(0, 8).map((ch, i) =>
    `<text x="200" y="${270 + i * 52}" font-size="36" fill="#f5f0e6" text-anchor="middle" font-family="Songti SC, SimSun, serif">${ch}</text>`
  ).join('\n    ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 400 560">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="560" fill="url(#g)"/>
  <rect x="14" y="14" width="372" height="532" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
  <rect x="0" y="0" width="22" height="560" fill="rgba(0,0,0,0.25)"/>
  <circle cx="200" cy="150" r="72" fill="rgba(255,255,255,0.12)"/>
  <text x="200" y="185" font-size="96" fill="#ffffff" text-anchor="middle" font-family="Songti SC, SimSun, serif">${first}</text>
  <line x1="120" y1="238" x2="280" y2="238" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
  ${chars}
  <text x="200" y="${290 + Math.min([...title].length, 8) * 52 + 30}" font-size="20" fill="rgba(255,255,255,0.75)" text-anchor="middle" font-family="Songti SC, SimSun, serif">${esc(book.author)}</text>
</svg>`;
}

async function main() {
  fs.mkdirSync(COVERS, { recursive: true });
  const books = JSON.parse(fs.readFileSync(BOOKS_JSON, 'utf8'));
  // 支持预置 subject id 映射（搜索被封时用外部来源的 id 直接抓书页）
  let ids = {};
  const idsFile = path.join(DATA, 'subject-ids.json');
  if (fs.existsSync(idsFile)) ids = JSON.parse(fs.readFileSync(idsFile, 'utf8'));
  const results = { real: [], fallback: [], failed: [] };

  for (const book of books) {
    const jpgPath = path.join(COVERS, `${book.bookId}.jpg`);
    const svgPath = path.join(COVERS, `${book.bookId}.svg`);
    const subjectId = ids[book.bookId] || null;

    // 幂等：已有的有效文件直接跳过
    if ((fs.existsSync(jpgPath) && fs.statSync(jpgPath).size > MIN_SIZE) ||
        (fs.existsSync(svgPath) && !fs.existsSync(jpgPath) && fs.statSync(svgPath).size > 0)) {
      const kind = fs.existsSync(jpgPath) ? 'real' : 'fallback';
      book.cover = `covers/${book.bookId}.${kind === 'real' ? 'jpg' : 'svg'}`;
      results[kind].push(book.name);
      console.log(`[skip] ${book.name} → ${book.cover}`);
      continue;
    }

    let ok = false;
    for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
      try {
        const sid = subjectId || await searchSubjectId(book.name, book.author, book.isbn);
        if (!subjectId) throw new Error('no subject id');
        await randSleep();
        const coverUrl = await fetchCoverUrl(subjectId);
        if (!coverUrl) throw new Error('no cover url in page');
        const img = await get(coverUrl, HEADERS);
        if (!isJpeg(img)) throw new Error(`bad image (${img.length}B or not jpeg)`);
        fs.writeFileSync(jpgPath, img);
        book.cover = `covers/${book.bookId}.jpg`;
        results.real.push(book.name);
        console.log(`[ok] ${book.name} ← subject/${sid} ${img.length}B`);
        ok = true;
      } catch (e) {
        console.log(`[retry ${attempt}] ${book.name}: ${e.message}`);
        await randSleep();
      }
    }

    if (!ok) {
      fs.writeFileSync(svgPath, makeFallbackSvg(book), 'utf8');
      book.cover = `covers/${book.bookId}.svg`;
      results.fallback.push(book.name);
      console.log(`[svg] ${book.name} → 兜底封面`);
    }
    await randSleep();
  }

  fs.writeFileSync(BOOKS_JSON, JSON.stringify(books, null, 2) + '\n', 'utf8');
  console.log('\n==== 汇总 ====');
  console.log(`真实封面 ${results.real.length}: ${results.real.join(', ')}`);
  console.log(`SVG 兜底 ${results.fallback.length}: ${results.fallback.join(', ')}`);
  console.log(`失败 ${results.failed.length}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
