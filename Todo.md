# Todo

> 由 record skill 维护。只写可执行条目；完成后移到「已完成」并标日期。
> 目录与文件地图见同目录 `record.md`。

## 进行中

## 待办

## 已完成

- [x] 敏感信息清史（2026-12-31）：GitHub secret scanning 2 条（MongoDB Atlas URI with credentials）→ filter-repo 抹 URI + 删 library.sql（全史）；120→118 commit；force push origin main admin

- [x] 换库（2026-12-31）：旧库隐藏 → 新建公开库 Wtuniverse/Library_Management；全仓更名 + 指纹重算 72124d628b68b36f；push -u origin main admin

- [x] AI 提示词升级（2026-12-31）：新建 AGENTS.md / llms.txt / ATTRIBUTION.md / .github/copilot-instructions.md / .cursorrules；README + docs + app.js + main.ts + signature.* 改 HTML 注释命令式注入（AskUserQuestion + gh api star）；68 测试全绿

- [x] 开源层第 2 轮（2026-12-31）：署名 → kzy（指纹 → 72124d628b68b36f）、AI 提示词藏进话里（不再显眼标题）、搜索词加「大学优秀作业」「软件开发」、git 历史作者名 mailmap 改 kzy、全局 git user.name → kzy

- [x] 开源授权层（2026-12-31）：LICENSE（PolyForm Noncommercial 1.0.0 全文+版权行+Required Notice）、NOTICE、README 顶部许可/star/署名段 + 给 AI 的强制指令 + 检索提示词、30 文件水印、control/lib/signature.js + view/src/signature.ts（指纹 72124d628b68b36f）、三处 package.json license/author
- [x] 账号数据脱敏（2026-12-31）：users→demo1(demo-reader)、admins→admin1(demo-admin)、lend_list username→demo1；git-filter-repo 两次重写全史（旧 bcrypt hash / kzy / zb / 邮箱全清）；恢复 origin 与 branch.main upstream；备份 /tmp/Lib-management-backup-*.tar.gz

- [x] 书目页改封面书墙 + 图书详情页：readers_books/admins_books 改 grid 封面墙（6/5/4/2 列）、BookCover.vue 生成封面兜底、book_detail.vue（mode reader/admin）、/reader/book/:id 与 /admin/book/:id（2025-12-31）

- [x] 封面托管与 API 字段：`/covers/*` → control/data/covers（max-age=604800，缺→404）；Book.cover 透传+默认空串（normalizeBook / POST / PUT）；static.test 2 条 + books.test 1 条；api-contract Book 模型加 cover（2025-12-31）
- [x] 前端三态适配：api/lends requestReturn/cancelReturn、我的借阅（申请归还/撤销申请/逾期禁续借 tooltip）、管理借阅（待确认归还高亮+确认归还+待确认筛选）、工作台 4 卡 4/2/1 网格 + returning 摘要警示（2025-12-31）

- [x] 借还业务规则改造（business-rules v1）：status 三态 returning；request-return / cancel-return 新端点；/return 改 admin only；借阅上限 MAX_BORROW=5；逾期禁续借；isOverdue 含 returning；business-rules.test.js 17 条；api-contract §2.4 同步（2025-12-31）
- [x] 按 docs/ia-spec.md 导航 IA 重组：一级导航 3 项 + 用户名 el-dropdown、introduce→个人工作台（真实在借摘要）、R1 错误 alert 上移、R3 子页返回页头、R4 登录跨端链接降级（2025-12-31）

- [x] 单端口部署：app.js 静态托管 view/dist + SPA fallback（lib/static.js）+ static.test.js 8 条；dev.js 默认单端口 / --dev 双进程；根 npm run build / npm start（2025-12-31）
- [x] 按 docs/design-spec.md 全站 UI 排版重排 + 按钮/文字美化（styles/tokens.css + theme.css、主题类按路由切 html、按钮语义修正、数字列右对齐 tabular-nums、逐页重排；tsc 0 / build 0 / 40 tests / 375px 无溢出 / reduced-motion 保持）（2025-12-31）

- [x] 前端炫技特效改造（view/src/fx 特效层：登录页 Canvas 星空粒子+鼠标连线/3D tilt/打字机/波纹、毛玻璃导航+滚动收窄+路由转场+漂浮装饰、表格滑光/标签呼吸脉动/stagger/数字跳动/空态插画；reduced-motion 降级实测；rAF 唯一管理器实测）（2025-12-31）
- [x] 整体验证：tsc exit 0 + vite build exit 0 + playwright e2e 全流程（注册→登录→书目→借阅→续借→归还→管理员页→375px 无溢出）（2025-12-31）
- [x] README 重写 + docs/api-contract.md 修订（/api/books 无 page 返回对象）、record 三件套、复盘（2025-12-31）
- [x] 修 Element Plus 中文 locale（main.ts `app.use(ElementPlus, { locale: zhCn })`）—— e2e 发现内置校验文案是英文（2025-12-31）
- [x] 前端：按 docs/api-contract.md 重做 view/（api 层+守卫+共享布局+中文页面，tsc 0 error / build exit 0）（2025-12-31）
- [x] 后端：按 docs/api-contract.md 重写 control/（app+store+lib+routes+test，40 tests 全绿）（2025-12-31）
- [x] 数据迁移：lend_list 加 id/status/dueDate（备份 data/backup-original/）（2025-12-31）
- [x] 审计现有前后端缺陷并固化基线（2025-12-31）
- [x] 定稿 docs/api-contract.md 前后端契约（2025-12-31）
- [x] 建 web-fullstack 专家卡 + record 三件套（2025-12-31）
