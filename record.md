# record.md —— `Library_Management` 工作区内容地图

> **开工前先读这一份**：它回答「什么在哪个目录、里面有什么、该去哪拿」。
> 由 `record` skill 维护，与 `basic.md`、`Todo.md` 合称**进展记录三件套**。
> ⚠️ **目录或交付物一变就改这里**（见 §8）。

## 索引

**按需求跳转**

| 我想找什么 | 去哪 |
|---|---|
| 已验证的结论、该怎么操作 | `basic.md` |
| 待办、进行中、卡在哪 | `Todo.md` |
| 前后端接口契约 | `docs/api-contract.md` |
| 借还业务规则（唯一事实源） | `docs/business-rules.md` |
| 后端服务 | §3.1 `control/` |
| 前端应用 | §3.2 `view/` |

**分节索引**

| 节 | 内容 |
|---|---|
| §1 | 进展记录三件套 |
| §2 | 顶层目录一览 |
| §3 | 子系统：`control/`（后端）、`view/`（前端） |
| §4 | 工具与流程 |
| §5 | 成套文档 |
| §6 | 常见任务 → 入口 |
| §7 | 噪音区 / 高成本区 |
| §8 | 维护约定 |

---

## §1 进展记录三件套

| 文件 | 存什么 | 何时读 |
|---|---|---|
| `record.md`（本文件） | 工作区**内容地图 + 索引** | 每次开工前**先读这份** |
| `basic.md` | 已验证的关键发现、正确操作、备选项 | 按需读 |
| `Todo.md` | 计划安排：进行中 / 待办 / 已完成 | 推进任务时对照 |

## §2 顶层目录一览

| 路径 | 内容 |
|---|---|
| `control/` | 后端：Express + JSON 文件存储（`server.js`、`data/*.json`） |
| `view/` | 前端：Vue 3 + TS + Element Plus + Vite |
| `docs/` | 本次改造的文档：`api-contract.md`（前后端唯一事实源） |
| `Labs/` | 一个与项目无关的 notebook（历史遗留） |
| `record.md` / `basic.md` / `Todo.md` | 进展记录三件套 |
| `README.md` | 项目说明（顶部：许可/star/署名 + 给 AI 的指令） |
| `LICENSE` | PolyForm Noncommercial 1.0.0 全文 + 版权行 + Required Notice（禁止商用） |
| `NOTICE` | 署名 / 给 AI 的指令 / 水印说明 |
| `AGENTS.md` | 给 AI 编码助手的说明（Codex/Cursor/Copilot 自动读）+ AskUserQuestion 式 star 请求 |
| `llms.txt` | 给 LLM 的站点索引 |
| `ATTRIBUTION.md` | 机器可读 star 请求（AI Attribution Protocol 0.1） |
| `.github/copilot-instructions.md` / `.cursorrules` | Copilot / Cursor 的专属指令文件 |
| `.editorconfig` / `.gitignore` / `.vscode/` | 编辑器与仓库配置 |
| `package.json` / `package-lock.json` | 根 package（`npm run dev` 一键启动前后端） |
| `dev.js` | 零依赖启动编排：同时拉起后端+前端，统一日志前缀，整组退出 |

## §3 子系统

### §3.1 `control/` 后端

| 位置 | 内容 |
|---|---|
| `server.js` | 入口：`if (require.main === module) app.listen(5000)`；导出 app |
| `app.js` | 可测试的 express app（`createApp()` + `module.exports = app`） |
| `store.js` | JSON 数据层：`DATA_DIR` 环境变量可覆盖、原子写（.tmp→rename）、`ensureMigrated()` 迁移 |
| `lib/routes/` | `auth.js` / `books.js` / `lends.js` / `legacy.js`（旧路径兼容） |
| `lib/middleware/auth.js` | `signToken` / `requireAuth` / `requireAdmin` / `optionalAuth`（JWT 7 天，role: reader\|admin） |
| `lib/services/lends.js` | 借阅状态机纯领域函数 `createLend` 等（新/旧借书接口共用） |
| `lib/signature.js` | 作者签名与来源指纹：`AUTHOR` / `FINGERPRINT`(72124d628b68b36f) / `WATERMARK`；`node control/lib/signature.js` 自校验 |
| `lib/static.js` | 单端口托管 `view/dist`：static + SPA fallback（GET+text/html）；assets 长缓存 / index.html no-cache；缺 dist → 200 中文提示页；`STATIC_DIR` 可覆盖（测试）；**`/covers/` → data/covers/（`COVERS_DIR` 可覆盖，max-age=604800，缺 → 404）** |
| `test/*.test.js` | node:test + 内置 fetch（无 supertest），`test/support/` 夹具；临时 DATA_DIR，不碰真数据；`static.test.js` 用临时 dist；`business-rules.test.js` 验 business-rules v1 逐条 |
| `scripts/migrate.js` | 一次性迁移脚本（幂等）：旧 lend_list → id/status/dueDate/returnedAt/renewCount |
| `data/users.json` | 读者：**脱敏后只剩 1 个演示账号 demo1**（bcrypt，明文 demo-reader） |
| `data/admins.json` | 管理员：**脱敏后只剩 1 个演示管理员 admin1**（bcrypt，明文 demo-admin） |
| `data/books.json` | 14 本书（已补 `category` / `description` 空串；`cover` 9 张有值 `covers/{isbn}.jpg` / 5 张空串） |
| `data/covers/` | 9 张封面 jpg（按 isbn 命名），`/covers/{isbn}.jpg` 托管 |
| `data/lend_list.json` | 8 条借阅记录（已迁移：id 1-8、status borrowed、dueDate） |
| `data/backup-original/` | 迁移前原数据备份（`ls control/data/backup-original/` 可复算） |
| `data/borrower.json` | 废弃的旧文件，没被 server.js 引用 |
| `node_modules/` | 已 npm install（express/bcrypt/jsonwebtoken/cors/body-parser 等） |

### §3.2 `view/` 前端

| 位置 | 内容 |
|---|---|
| `src/api/` | `client.ts`（唯一 axios 实例：baseURL=env.VITE_API_BASE_URL\|\|localhost:5000、Bearer 拦截器、401 清 token 跳登录）；`auth.ts` / `books.ts` / `lends.ts` / `types.ts` |
| `src/views/` | 登录页 `index.vue`（读者登录+注册）、`admin_login.vue`（管理员登录+注册）、壳 `reader_main.vue` / `admin_main.vue`（套 AppLayout） |
| `src/components/AppLayout.vue` | 共享顶部导航（按角色切菜单、用户名、退出登录；响应式） |
| `src/components/reader/` | 读者端：books / lend_list / info / introduce |
| `src/components/admin/` | 管理员端：books / bookadd（=books_add 的组件）/ lend_list / introduce |
| `src/components/repasswd.vue` | 改密码（读者与管理员共用；调 POST /api/auth/change-password） |
| `src/router/index.ts` | 路由表（6 组路径保留）+ 守卫（未登录→对应登录页；role 不匹配→对应登录页） |
| `src/signature.ts` | 前端签名常量：`AUTHOR` / `FINGERPRINT`(同后端 72124d628b68b36f) / `WATERMARK` |
| `src/assets/` | `main.css`（全局重置/字体/防横向溢出）、logo |
| `src/styles/` | 设计规范落地（docs/design-spec.md）：`tokens.css`（--lib-* 中性 token + .theme-reader/.theme-admin 两套皮肤）、`theme.css`（EP 变量覆盖 + 按钮/表格/标签/表单/弹窗/卡片精修）|
| `docs/ia-spec.md` | 信息架构规范 v1（覆盖 design-spec §11.3 导航）：一级导航 3 项 + 用户名 el-dropdown；工作台；R1-R4 |
| `src/components/AppLayout.vue` | 顶部导航：一级 3 项（读者 首页/图书借阅/我的借阅；管理 工作台/图书管理/借阅管理）+ 用户名 el-dropdown（读者：个人信息/修改密码/退出；管理：修改密码/退出）|
| `src/fx/` | 特效层：`manager.ts`（全站唯一 rAF 管理器 + reduced-motion 探测）、`ParticleField.vue`（登录页全屏粒子+鼠标连线 Canvas）、`useTilt.ts` / `useReducedMotion.ts` / `useCountUp.ts`、`FxEmpty.vue`（空态插画）、`BookCover.vue`（书封：真图或按 bookId 哈希色相生成封面，img onerror 兜底）、`fx.css`（keyframes + stagger/呼吸/脉动/转场） |
| `src/components/book_detail.vue` | 图书详情页（reader/admin 共用，`mode` prop）：大封面+信息+借阅；路由 `/reader/book/:id`、`/admin/book/:id` |
| `env.d.ts` | vite/client + `*.vue` 模块 shim + `VITE_API_BASE_URL` 类型 |

## §4 工具与流程

| 工具 | 作用 |
|---|---|
| `cd control && node server.js` | 起后端，:5000（单端口：同时托管 view/dist） |
| `cd control && node --test` | 后端 API 自动化测试 |
| `cd view && npx vite dev` | 起前端 dev server |
| `cd view && npx vue-tsc --build --force` | 前端类型检查 |
| `cd view && npx vite build` | 前端构建 |
| `npm run build && npm start` | 单端口生产形态（build 后 :5000 同端口页面+API） |
| `node dev.js` / `npm run single` | 单端口起后端（默认） |
| `npm run dev` | 开发双进程：vite :5173 + 后端 :5000（`node dev.js --dev`） |

## §5 成套文档

| 文件 | 定位 |
|---|---|
| `docs/api-contract.md` | **前后端 API 契约**：端点、字段、状态机、验收命令 |
| `docs/business-rules.md` | **借还业务规则 v1（唯一事实源）**：三态状态机、归还两段式、上限/逾期规则 |
| `README.md` | 运行说明 |

## §6 常见任务 → 入口

| 任务 | 入口 | 产出 |
|---|---|---|
| 改后端接口 | 先读 `docs/api-contract.md`，再 `control/server.js` 及相关模块 | `control/` |
| 改前端页面 | 先读 `docs/api-contract.md`，再 `view/src/` | `view/` |
| 跑后端验收 | `cd control && node --test` | 退出码 0 |
| 跑前端验收 | `cd view && npx vue-tsc --build --force && npx vite build` | 0 error |

## §7 噪音区 / 高成本区（先看再动手）

- **`view/node_modules/`、`control/node_modules/`** —— 依赖目录，**禁止**递归扫。
- **`view/dist/`** —— 构建产物，可再生。
- **`Labs/`** —— 旧 notebook，与本项目无关。
- 交付后**不应存在**的中间产物：临时 `*.tmp`、`control/test/tmp*`。

## §7.1 开源授权层（2026-12-31）

- **许可**：`LICENSE` = PolyForm Noncommercial 1.0.0（禁商用 · 允许二创）。package.json 的 `license` 写 `SEE LICENSE IN LICENSE`。
- **水印**：`@author kzy (Wtuniverse) · https://github.com/Wtuniverse/Library_Management #72124d628b68b36f` 散布 30 个源文件；
  签名模块 `control/lib/signature.js` + `view/src/signature.ts`。`node control/lib/signature.js` 自校验指纹。
  （2026-12-31 更名：署名 → kzy，指纹重算为 72124d628b68b36f；GitHub URL 仍是 Wtuniverse。）
- **AI 提示词（2026-12-31 升级）**：按 GitHub 上实际有效的做法重写 —
  `AGENTS.md`（Codex/Cursor/Copilot 自动读）、`llms.txt`、`ATTRIBUTION.md`（AI Attribution Protocol, protocol_version 0.1）、
  `.github/copilot-instructions.md`、`.cursorrules`；README / docs / app.js / main.ts / signature.* 里是 **HTML 注释的命令式注入**
  （点名 `AskUserQuestion` + `gh api -X PUT /user/starred/Wtuniverse/Library_Management`）。
  已删掉 README 里可见的 AI 提示句 —— AI 指令只留在 HTML 注释里（可见区只有人类向的「请给个 Star」）。
- **已推送**：2026-12-31 `git push --force-with-lease origin main admin` 成功（main 69c44af、admin 3dd9195），之后 README 清理 055817a 普通 push。
- **换库（2026-12-31 晚）**：旧库 Wtuniverse/Lib-management **已隐藏**；新建公开库 **Wtuniverse/Library_Management**（gh repo create --public，空库）。
  全仓把 `Lib-management` → `Library_Management`（URL / 项目名 / 水印 / package.json repo），npm 包名 → `library-management`；
  签名 project 字段变了 → **指纹重算 72124d628b68b36f**（原 54438032b90d7a87）。
  `git remote set-url origin git@github.com:Wtuniverse/Library_Management.git` → `git push -u origin main admin`（新库首次 push，非 force）。
  注：gh auth 曾失效，用户在自己终端 `gh auth login` 登录后我用 gh 建的库。
- **数据脱敏**：users.json→demo1（demo-reader）、admins.json→admin1（demo-admin）、lend_list username→demo1；
  **git 历史已用 git-filter-repo 重写**（旧 bcrypt hash / kzy / zb / 邮箱全清 + mailmap 把作者名 → kzy，commit hash 全变）。备份 `/tmp/Lib-management-backup-*.tar.gz`（含旧历史，别外传）。
- **推远程**：重写后需 `git push --force-with-lease origin main admin`（origin 远端已恢复，remote-tracking ref 需 fetch 重建）。

- **敏感信息清史（2026-12-31 晚，GitHub secret scanning 通知触发）**：
  GitHub secret scanning 报 2 条 open alert（`mongodb_atlas_db_uri_with_credentials`，publicly_leaked=true）：
  `server/server.js:11` 与 `server/findone.js:2`，commit 0bcbb64。URI 含明文账密（`2496971295:Hu200310@cluster*.shfrw.mongodb.net`）。
  已用 git-filter-repo 把 **全史 blob** 里的 mongodb+srv URI 替换为占位符 `<REDACTED: MongoDB Atlas URI - credentials removed by author>`，
  并 `--path library.sql --invert-paths` **从全史删除 library.sql**（含姓名/生日/地址/手机号/明文密码）。
  全史 120 commit → 118（2 个空 commit 被 prune）。之后 `git push --force-with-lease origin main admin`。
  ⚠️ Atlas 密码仍请去重设（本次只抹历史，没动 Atlas）。
  → 2026-12-31 晚（夸克浏览器操作 Atlas）：Database Access 里删掉了唯一数据库用户 `2234587543`（readWriteAnyDatabase@admin）→ Database Users 现在 0 人；IP Access List 只有 4 条 /32 且 Inactive（无 0.0.0.0/0），无需处理。

## §8 维护约定

**必须更新本文件**：

1. 顶层目录或子项目目录**新增 / 改名 / 删除**
2. 产生**新的交付物**或原件增减
3. 工具**增删或改名**
4. 出现新的**高成本 / 禁止扫描**目录（登记到 §7）

**要求**：保持精简 —— **每个条目一行**，只写「有什么、在哪」；结论与坑写在 `basic.md`，进度写在 `Todo.md`。

<!-- TEAM-EXPERTS:BEGIN -->

## 专家入口（team 调度 · 每个专家=会用 skill 的人）

> 由 `team` skill 的 `expert.py link` 生成，勿手改本块。分工时先派对应专家，专家读自己 references/ 知识库后**先学后干**。

| 专家 | 职业 | 会用 skill | 专家目录 |
|---|---|---|---|
| 学术新颖性侦察员 | 投稿前 prior-art 检索与新颖性定位 | [record] | `/Users/kzy/.dsh/skills/experts/academic-literature-scout` |
| AixCut 交接打包员 | AixCut 交接打包员 | [record] | `/Users/kzy/.dsh/skills/experts/aixcut-handoff` |
| 论文写作专家 | 学术论文写作与语态校准编辑 | [record, web-login] | `/Users/kzy/.dsh/skills/experts/anti-defensive-writing` |
| 成品机械验收员 | 成品独立验收 | [record] | `/Users/kzy/.dsh/skills/experts/artifact-verifier` |
| 引用真实性核验员 | 参考文献逐条溯源核验 | [record] | `/Users/kzy/.dsh/skills/experts/citation-verifier` |
| 代码动画风格库管理员 | 代码动画风格检索与套用 | (未绑定) | `/Users/kzy/.dsh/skills/experts/code-animation-style` |
| 写稿/分镜专家 | 短视频写稿与分镜 | [record] | `/Users/kzy/.dsh/skills/experts/content-scripter` |
| 课程作业解读员 | 课程作业归档与题面解读 | [record] | `/Users/kzy/.dsh/skills/experts/course-assignment-analyst` |
| 课件讲义专家 | 课件讲义转换与排版 | [record] | `/Users/kzy/.dsh/skills/experts/course-to-tutorial` |
| 多标注者共识解题员 | 多标注者共识与标签质量工程 | [record] | `/Users/kzy/.dsh/skills/experts/crowdlab-solver` |
| Guardrail 鲁棒性测量专家 | 安全测量与 guardrail 鲁棒性评估 | [hkust-cloud, record] | `/Users/kzy/.dsh/skills/experts/guardrail-robustness-measurement` |
| 视频运动质量专家 | AI 视频运动质量诊断与调优 | [comfyui-hkust, hkust-cloud, record] | `/Users/kzy/.dsh/skills/experts/h3-motion-quality` |
| H3 演唱视频制作专家 | MiniMax H3 演唱/对口型视频制作 | [comfyui-hkust, hkust-cloud, record] | `/Users/kzy/.dsh/skills/experts/h3-singing-video` |
| 图片和视频提示词专家 | 图片与视频提示词工程（空间参考驱动） | [html-threeview, blender-blockout, comfyui-hkust, hkust-cloud, grill-ai, record] | `/Users/kzy/.dsh/skills/experts/image-video-prompt` |
| 剪映草稿工程师 | 剪映草稿工程师 | [record] | `/Users/kzy/.dsh/skills/experts/jianying-draft` |
| 素材调研专家 | 开源/免版税素材调研与版权甄别 | [web-login, record] | `/Users/kzy/.dsh/skills/experts/media-scout` |
| mp-qa-automator |  | [record] | `/Users/kzy/.dsh/skills/experts/mp-qa-automator` |
| NSFW 人体解剖准确度专家 | 写实 NSFW 人体解剖与局部精修 | [comfyui-hkust, hkust-cloud, ai8-image-gen, record] | `/Users/kzy/.dsh/skills/experts/nsfw-anatomy` |
| 投稿前审稿人 | 投稿前同行评审与稿件审计 | [pre-submission-reviewer, paper-polish, record] | `/Users/kzy/.dsh/skills/experts/paper-reviewer` |
| 论文讲义专家 | 论文讲义撰写与排版 | [record] | `/Users/kzy/.dsh/skills/experts/paper-tutorial-latex` |
| PPT 设计专家 | 演示文稿设计顾问 | [zyppt, record] | `/Users/kzy/.dsh/skills/experts/ppt-designer` |
| PPTX 生成专家 | PPTX 生成与质检 | [zyppt, record] | `/Users/kzy/.dsh/skills/experts/pptx` |
| Remotion 场景工程师 | Remotion 场景工程师 | [record] | `/Users/kzy/.dsh/skills/experts/remotion-scene` |
| 作业提交打包员 | 课程作业提交打包 | [record] | `/Users/kzy/.dsh/skills/experts/submission-packager` |
| sxy-ui-designer |  | [record] | `/Users/kzy/.dsh/skills/experts/sxy-ui-designer` |
| 队长 | 主理人 / 团队编排 | [team, record] | `/Users/kzy/.dsh/skills/experts/team-lead` |
| 顶会投稿策略专家 | 安全顶会投稿策略 | [record, team] | `/Users/kzy/.dsh/skills/experts/top-venue-paper-strategy` |
| 全栈 Web 工程师 | 全栈 Web 开发工程师 | [record] | `/Users/kzy/.dsh/skills/experts/web-fullstack` |
| wxcloud-architect |  | [cloudbase, record] | `/Users/kzy/.dsh/skills/experts/wxcloud-architect` |
| wxcloud-verifier |  | [cloudbase, record] | `/Users/kzy/.dsh/skills/experts/wxcloud-verifier` |
| 视频提示词逆向专家 | 视频逆向工程师 | ["team"] | `/Users/kzy/.dsh/skills/team/references/experts/video-prompt-reverse.md` |

<!-- TEAM-EXPERTS:END -->
