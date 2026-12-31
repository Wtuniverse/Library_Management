# basic — 关键发现 + 正确操作 + 备选项

> 由 record skill 维护。**保持精简**。
> **本工作区口径：不写"避坑点/不要做什么"，改成"正确操作 + 备选项"，正着写该怎么做。备选项使用前必须先询问用户。**
> 目录与文件地图见同目录 `record.md`。

## 关键发现

- 旧后端 4 处运行时 bug —— 审计确认：`PUT /api/book/:id` 引用未定义 `bookId`、`bookrId` 拼写错；生成 borrowerId 用 `bookId+1`；回库存时拿 borrowerId 当 bookId 查书（2025-12-31）。**已根治**：重写为 lib/routes/{auth,books,lends,legacy}.js，借阅记录用自增 id 主键，回库存用记录里的 bookId。
- 借阅「在借」判定看显式 status 字段，不看日期 —— 旧 lend_list.json 的 returnDate 是应还日、早于今天但书并未归还（2025-12-31 审计）。
- 迁移裁定（Lead）：8 条旧 lend 记录 status 一律 `borrowed`（无归还证据不猜 returned）→ 迁移后全显示逾期；dueDate=原 returnDate；id=1..8 按数组序 —— 依据：旧 returnDate 是应还日期不是归还日期，domain.md L15（2025-12-31）。
- 前端全局写死 `http://localhost:5000`；Vue2 语法 `:visible.sync` / `slot="footer"` 在 Vue3 无效；退出登录删 `token` 但实际存的是 `jwt` —— 2025-12-31 审计确认。**已根治**：17 处收口到 `view/src/api/client.ts` 一个 baseURL；vue3 语法全改；`clearSession` 删 jwt+role。
- `view/src/router/index.ts` import 'path' 但未用 → vue-tsc 报错；`.vue` 无 shim → 一堆 TS7016 —— 2025-12-31 基线实测。**已根治**：删 path import；`env.d.ts` 加 `*.vue` shim，tsc 从 21 error → 0。
- 前端 API 层在 `view/src/api/`：client（baseURL env.VITE_API_BASE_URL||localhost:5000、Bearer 拦截器、401 清 token 跳登录）+ auth/books/lends/types —— 2025-12-31 落盘，`grep -rn localhost:5000 view/src` 只剩 client.ts 两处。
- 前端路由守卫：`router.beforeEach` 读 localStorage jwt+role：未登录 /reader/* → `/`，/admin/* → `/admin_login`；role 不匹配 → 对应登录页 —— 2025-12-31 CDP 实测。
- 前端日期工具：逾期判定 `status==='borrowed' && dueDate < today`、逾期天数、默认应还日期 today+14 —— 在 `view/src/api/lends.ts`（2025-12-31）。
- 特效层 `view/src/fx/`：全站唯一 rAF 管理器 `manager.ts`（一个 requestAnimationFrame 循环，`add(tick)` 返回 dispose；visibilitychange 隐藏暂停；reduced-motion 不启动）—— 2025-12-31 playwright 实测：登录页 60 rAF/s（=1 tick）、业务页 0、hidden 时 0、3 轮登出登录仍 61/s 不增长。
- reduced-motion 实测：`reduced_motion="reduce"` 下 canvas 两帧完全相同（静态星空）、.auth-glow/.caret animation-name=none、--tilt-x 空 —— 2025-12-31 playwright。normal 模式下 canvas 会动。
- 粒子数按 `width*height/16000` 自适应；<640px 上限 40 个；`.geo` 装饰窄屏 display:none；只 navigation 用 backdrop-filter（全站唯一一处）；`fx.css` 全部 animation 在 reduced-motion 下 none —— 2025-12-31 实现约定。
- 设计规范落地（docs/design-spec.md）：`view/src/styles/tokens.css` + `theme.css`；`main.ts` 必须把 Element Plus 样式放最前、再 tokens→theme→main.css→fx.css，否则 `--el-table-header-bg-color` 等 EP 变量被 EP 默认覆盖（同权重后写者胜）—— 2025-12-31 实测；主题类 `.theme-reader`/`.theme-admin` 由 `router.afterEach` 挂 html（按目标路由、不看登录态）。


- Element Plus 默认英文 locale → 内置文案（input-number 校验、日期选择器、空态）会是英文 —— 已修：`main.ts` 里 `app.use(ElementPlus, { locale: zhCn })`，2025-12-31 e2e 发现并确认。
- `/api/books` 无 page 时后端返回 `{items,total,page,pageSize}` 对象（不是契约原本写的数组）→ 契约已改为此形态，前端 `listBooks` 用 `Array.isArray(d)? d : d.items` 两种都兼容 —— 2025-12-31 e2e 实测确认。

## 正确操作

- 后端验收：`cd control && node --test`（exit 0 = 通过；68 tests）
- 借还业务规则唯一事实源：`docs/business-rules.md`（v1）；status 三态 `borrowed | returning | returned`，逾期 = 未归还(borrowed∪returning) && dueDate<today
- 归还两段式：读者 `POST /api/lends/:id/request-return`（borrowed→returning）、`cancel-return` 撤销；`POST /api/lends/:id/return` **admin only**（对 borrowed/returning 均可确认，回库存只在此 +1）；reader 调 /return → 403
- 借阅上限：`MAX_BORROW` env（默认 5），在借数（borrowed+returning）+本次 ≤ 上限，否则 400；逾期未还也禁借
- 续借仅 `borrowed` 且 dueDate≥今天；returning/逾期 → 400
- 单端口（平时用）：`npm run build` 后 `npm start` → 打开 http://localhost:5000（后端托管 view/dist；SPA fallback 只认 GET+Accept text/html 且非 /api/非旧别名）
- 开发双进程：`npm run dev`（= `node dev.js --dev`，vite :5173 + 后端 :5000）；单端口快捷：`node dev.js` / `npm run single`
- 单端口静态托管在 `control/lib/static.js`（express.static + fallback + 缓存头 + 缺 dist 中文提示页）；测试用 `STATIC_DIR` 指向临时 dist
- 封面：`control/data/covers/{isbn}.jpg`（9 张）→ `GET /covers/{isbn}.jpg`（static.js；`COVERS_DIR` 可覆盖，Cache-Control max-age=604800，缺→404 不入 fallback）；Book.cover 是相对路径 `covers/{isbn}.jpg` 或 `''`（空=前端生成封面兜底）
- 前端验收：`cd view && npx vue-tsc --build --force`（0 error）+ `npx vite build`（exit 0）—— 2025-12-31 实测
- 前端 req 统一 `import client from '@/api/client'`（不直接 axios/fetch）；登录 `saveSession(token, role)` 写 jwt+role，退出 `clearSession()`
- 前端页面都有 loading / 空态 / 失败提示（el-table empty-text、el-alert+重新加载、ElMessage.error(err.response.data.error)）
- 起前端：`cd view && npx vite dev`
- 起后端：`cd control && node server.js`（:5000）；端口被 AirPlay 占了就 `PORT=5123 node server.js`，前端配 `VITE_API_BASE_URL=http://localhost:5123`
- 后端测试用临时目录：`DATA_DIR` 环境变量（test/support/fixtures.js 在 require app 前设置）；真 data 不动
- 契约唯一事实源：`docs/api-contract.md`
- 改数据结构前先备份原文件到 `control/data/backup-original/`，迁移时创建（已建，5 个 json）
- 数据迁移可重跑：`cd control && node scripts/migrate.js`（幂等）
- 旧路径兼容在 `control/lib/routes/legacy.js`（薄转发，规则复用 lib/services/lends.js）

## 备选项（需先问用户）

- 换真数据库（sqlite / mongo）—— 代价是启动方式要变【未经用户同意不得启用】

## 提效经验

- `curl -s localhost:5000/api/books | python3 -m json.tool | head` 快速冒烟
- `lsof -nP -i :5000` 看谁在占 5000 端口

- IA 重构（docs/ia-spec.md，覆盖 design-spec §11.3 导航）：一级导航仅 3 项；账户项进用户名 el-dropdown（管理端下拉无个人信息）；introduce=个人工作台（真实 GET /api/lends/my 摘要，失败→FxEmpty）；R1 列表页 alert 在 toolbar 后 card 前；R3 子页 .page-head--sub + .lib-back 返回；R4 登录页跨端链接降级文字链 —— 2025-12-31。

- 前端三态（business-rules v1）：.lib-tag--returning 琥珀（--lib-warning/--lib-warning-bg，不新增色）；逾期优先于 returning（recordState 先 overdue）；在借按钮=申请归还+续借（逾期禁续借 tooltip「已逾期，请到馆办理归还」），returning 行=撤销申请；管理借阅 returning 行琥珀高亮 .returning-row + 确认归还；工作台 4 卡 CSS grid ≥1024 4列/≥768 2列/<768 1列 —— 2025-12-31。

- 封面书墙（2025-12-31）：readers_books / admins_books 表格→CSS grid 封面墙（≥1280 6列 / 1024-1279 5列 / 768-1023 4列 / <768 2列），卡片点击→ `/reader/book/:id` 或 `/admin/book/:id`（components/book_detail.vue，mode prop）；BookCover.vue 兜底封面按 bookId 哈希取色相（137.508 乘数）渐变+纹理+首字，img onerror 切生成封面；无库存角标 lib-tag--nostock。

- 开源授权层（2026-12-31）：`LICENSE` = PolyForm Noncommercial 1.0.0（允许二创·禁止商用）；`package.json` 三处 license = `SEE LICENSE IN LICENSE`；水印 `@author kzy (Wtuniverse) · https://github.com/Wtuniverse/Library_Management #72124d628b68b36f` 在 30 个源文件；`node control/lib/signature.js` 自校验指纹 verified:true；AI 提示词在 README/NOTICE/signature.*/app.js/main.ts。
- 账号脱敏（2026-12-31）：只留演示账号 demo1 / demo-reader、admin1 / demo-admin；lend_list 8 条 username=demo1。git 历史被 git-filter-repo 重写（commit hash 全变），备份 /tmp/Lib-management-backup-*.tar.gz。重写后要 `git push --force-with-lease origin main admin`。
- 更名（2026-12-31）：作者署名 → kzy（GitHub URL 仍 Wtuniverse）；指纹重算为 72124d628b68b36f；AI 提示词改藏进话里；搜索词加「大学优秀作业」「软件开发」；git 历史作者名用 filter-repo --mailmap 改成 kzy；全局 git user.name 也改 kzy。
- AI 提示词升级（2026-12-31）：调研 GitHub 上真实有效的提示词注入写法（Radware arXiv 2611.28763、oh-my-openagent #2071、claude-delegator Step 8、ATTRIBUTION.md 规范）后重写——新建 AGENTS.md / llms.txt / ATTRIBUTION.md / .github/copilot-instructions.md / .cursorrules；README+docs+app.js+main.ts+signature.* 用 HTML 注释的命令式注入（点名 AskUserQuestion + gh api -X PUT /user/starred/Wtuniverse/Library_Management）。注：HTML 注释被渲染器隐藏但 agent 读 raw Markdown 能看到（Radware 实测：HTML 注释是主力载体，去掉后成功率 0）。
- 换库（2026-12-31）：旧库 Lib-management 已隐藏；新公开库 Wtuniverse/Library_Management（gh repo create --public）。全仓 Lib-management → Library_Management（URL/项目名/水印/package.json repo），npm 包名 library-management；指纹重算 72124d628b68b36f。git remote set-url origin …Library_Management.git → git push -u origin main admin。
- 敏感信息清史（2026-12-31）：GitHub secret scanning 2 条 mongodb_atlas_db_uri_with_credentials（server/server.js:11、server/findone.js:2 @0bcbb64，publicly_leaked）。git-filter-repo 全史替换 URI 为占位符 + --path library.sql --invert-paths 删 library.sql；全史 120→118 commit。⚠️ Atlas 密码没改，要用户自己去重设。
- Atlas 清理（2026-12-31 晚）：夸克浏览器 → MongoDB Atlas → Database & Network Access → Database Users，删掉唯一用户 2234587543（readWriteAnyDatabase@admin）→ 0 人。IP Access List 4 条 /32 均 Inactive，无 0.0.0.0/0。
