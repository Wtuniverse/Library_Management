# IA（信息架构）重构规范 · ia-spec v1

> **本文覆盖 `docs/design-spec.md` §11.3 的导航部分**；其余节（token / 按钮 / 数字 / 表格 / 弹窗）全部继续生效。
> 路由 path **不改名**：`/reader/{introduce,book,lendlist,info,repassword}`、`/admin/{introduce,book,bookadd,lendlist,repassword}` 保留，仅重组入口。
> 颜色/按钮/阴影等一律引用 design-spec 的 `--lib-*` token，本文不新增颜色 token。

---

## 1. 导航信息架构重组

### 1.1 原则

- 一级导航 = 高频**目的地**；页面**动作**（新增图书）与低频**账户项**（个人信息/修改密码/退出）不进一级导航。
- 账户项收进右侧用户下拉（el-dropdown），并保留「工作台快捷入口卡」的二级入口（§3），保证两次点击内可达。

### 1.2 读者端导航结构

```
┌────────────────────────────────────────────────────────────────────────┐
│ 📚 图书管理系统 [读者端]   首页   图书借阅   我的借阅        张三 ▾        │
└────────────────────────────────────────────────────────────────────────┘
                                                            ┌──────────┐
                                                            │ 👤 个人信息 │
                                                            │ 🔑 修改密码 │
                                                            ├──────────┤  ← el-dropdown-item divided
                                                            │ 🚪 退出登录 │  ← 危险红文字
                                                            └──────────┘
```

| 菜单项 | 类型 | 目标路由 | 图标建议 | 说明 |
|---|---|---|---|---|
| 首页 | 一级导航 | `/reader/introduce` | 🏠（或 EP `HomeFilled`） | 工作台 |
| 图书借阅 | 一级导航 | `/reader/book` | 📖（`Reading`） | 核心功能 |
| 我的借阅 | 一级导航 | `/reader/lendlist` | 📋（`Notebook`） | 核心功能 |
| 个人信息 | 下拉项 | `/reader/info` | 👤（`User`） | 低频账户项 |
| 修改密码 | 下拉项 | `/reader/repassword` | 🔑（`Lock`） | 低频账户项 |
| 退出登录 | 下拉项(divided) | 清 session → `/` | 🚪（`SwitchButton`） | 危险红，无确认弹窗 |

### 1.3 管理端导航结构

| 菜单项 | 类型 | 目标路由 | 图标建议 | 说明 |
|---|---|---|---|---|
| 工作台 | 一级导航 | `/admin/introduce` | 🏠（`HomeFilled`） | 文案从「系统介绍」改为「工作台」，与读者端「首页」对仗 |
| 图书管理 | 一级导航 | `/admin/book` | 📚（`Collection`） | 核心功能；新增图书入口在页内（§4.2） |
| 借阅管理 | 一级导航 | `/admin/lendlist` | 🔄（`Refresh`/`Tickets`） | 核心功能 |
| 个人信息 | 下拉项 | `/admin/info`* | 👤 | 见下方注 |
| 修改密码 | 下拉项 | `/admin/repassword` | 🔑 | 保留 |
| 退出登录 | 下拉项(divided) | 清 session → `/admin_login` | 🚪 | 危险红 |

> *注：路由表无 `/admin/info`。管理员下拉里「个人信息」项**不渲染**（管理端登录态即管理员账号，无读者式资料页需求），管理端下拉只放：修改密码 / 退出登录。此为文案决策，frontend-expert 按 `isAdmin` 分支渲染。

### 1.4 下拉组件规格（复用 design-spec token）

```css
.el-dropdown-menu { border-radius: var(--lib-r-md); box-shadow: var(--lib-shadow-2); padding: var(--lib-sp-1) 0; }
.el-dropdown-menu__item { height: 36px; line-height: 36px; font-size: 14px; color: var(--lib-text-2); padding: 0 var(--lib-sp-4); }
.el-dropdown-menu__item:hover { background: var(--lib-primary-weak); color: var(--lib-primary); }
.el-dropdown-menu__item--danger, .el-dropdown-menu__item.lib-danger { color: var(--lib-danger); }
.el-dropdown-menu__item.lib-danger:hover { background: var(--lib-danger-bg); color: var(--lib-danger); }
```

- 触发器：用户名 + `caret-bottom`（沿用 topbar 白字样式，hover `background: rgba(255,255,255,0.14)` 圆角 6px）。
- 分隔线位置：个人信息/修改密码 与 退出登录 之间（`divided`）。
- 交互：`trigger="hover"`，退出登录**不弹确认**（可逆操作——重新登录即可），点击即清 session 跳登录页。

---

## 2. 全局规则（进逐页审查表的前置条款）

### R1 错误提示统一位置 ⚠️（lead 补充）

| 页面类型 | 位置 | 规格 |
|---|---|---|
| 列表页（books / lendlist×2） | **el-card 上方、紧跟 toolbar**，`margin-bottom: var(--lib-sp-3)` | `el-alert type="error" show-icon :closable="false"`，内嵌「重新加载」text 按钮（现状保留） |
| 表单页（新增图书 / 改密码 / 登录×2） | **提交按钮上方**，`margin-bottom: var(--lib-sp-3)` | 同上 |

现状问题：books / lendlist 把 alert 放在 `el-card` 内部底部（`.load-error` 在 table-card 内）——加载失败时用户视线在表头附近，错误却出现在页面最底部，易漏看。改法：alert 移出 el-card，置于 toolbar 之后、card 之前。

### R2 页面动作不进导航 / 低频账户项进下拉

见 §1.2/1.3，全站唯一执行标准。

### R3 子页面必须有返回路径

见 §4，所有非一级导航可达的页面（bookadd、repassword、info）页头带返回。

### R4 跨端/注册入口视觉降级

登录页 footer 的跨端链接保留位置（toggle 左、跨端链接右），但样式用 design-spec `.lib-btn-ghost` 文字链化，字号 `--lib-font-sub`，颜色 `--lib-text-3`，hover 才提亮 `--lib-primary`——跨端是低频动作，不与登录主按钮抢视觉。

---

## 3. 主页改造：introduce → 个人工作台

### 3.1 信息层级（锚点 = 欢迎区 + 我的在借摘要）

```
┌ page-body ────────────────────────────────────────────────┐
│ ① 欢迎区（视觉锚点）                                        │
│    「下午好，张三 👋」 h2 24px                              │
│    「今天有 1 本书即将到期」 hint                            │
│ ② 我的在借摘要卡（数据卡，fx-hover-lift）                    │
│    在借 N 本 · 最近应还 2026-01-08 · 逾期警示条(如有)         │
│    [去续借/归还 →]  primary 链接按钮 → /reader/lendlist      │
│ ③ 快捷入口卡 ×4（fx-stagger 网格）                           │
│    图书借阅 | 我的借阅 | 个人信息 | 修改密码                   │
│ ④ 使用说明 rules-card（现有内容降级到最底部）                  │
└──────────────────────────────────────────────────────────┘
```

### 3.2 我的在借摘要 —— 数据来源（写给 frontend-expert）

接口：`GET /api/lends/my`（现有 lendlist 页已在用），响应记录字段：

- `status`：`borrowed` / `returned` / `overdue`
- `bookname`、`dueDate`（应还日期）、`overdueDays`（逾期天数）

展示逻辑：

1. `onMounted` 拉取全量记录，过滤 `status === 'borrowed' || status === 'overdue'` 计为「在借 N 本」（逾期也属未还）。
2. 最近应还：取在借记录中 `dueDate` 最小的一条，格式 `M月d日`；`overdueDays > 0` 或 `status === 'overdue'` 时该行标红（`--lib-danger`）。
3. 有逾期时欢迎区 hint 变警示：「⚠️ 有 N 本图书已逾期 X 天，请尽快归还」。
4. 接口失败/未登录：摘要卡显示空态「登录后查看在借情况」+ 跳转链接（FxEmpty + `fx-empty-bob`，复用现有组件）。
5. 卡片布局：三列描述式 `在借 N 本 | 最近应还 M月d日 | 状态标签（lib-tag 四态，design-spec §7）`。

### 3.3 快捷入口卡

4 张卡（读者端），管理端 3 张（图书管理/借阅管理/修改密码，管理端无 info 页）：图标 + 标题 + 一句描述，点击跳对应路由。样式沿用现有 `intro-card fx-hover-lift` + §10 的 icon 容器（56px `--lib-primary-weak` 圆角底）。个人信息/修改密码两张卡的入口由本节承担，与导航下拉互为冗余（可发现性优先）。

管理端工作台同样有「快捷入口 + 摘要卡」结构；管理端摘要卡改为**运营视角**：待归还数（status=borrowed/overdue 全量 `GET /api/lends`，若权限不足则该卡显示「查看借阅管理」入口链接）+ 今日应还提醒文案。

---

## 4. 面包屑 / 子页页头规范

不引入 vue-router breadcrumb 库；子页面用「返回链接 + 页标题」的轻量页头。

```html
<div class="page-head page-head--sub">
  <el-button class="lib-back" text @click="router.back()">
    ← 返回图书管理
  </el-button>
  <h2 class="page-title">新增图书</h2>
  <p class="page-hint">填写图书信息并提交，ISBN 重复会被拒绝</p>
</div>
```

```css
.page-head--sub { display: flex; flex-direction: column; gap: var(--lib-sp-1); }
.lib-back {
  align-self: flex-start; padding: 0; height: 28px;
  color: var(--lib-text-3); font-size: var(--lib-font-sub);
}
.lib-back:hover { color: var(--lib-primary); }
```

- 返回文案必须写明**去向页面名**（「← 返回图书管理」而非「← 返回」）。
- 适用页：`/admin/bookadd`（← 返回图书管理）、`/reader/info`（← 返回工作台）、`/reader/repassword`、`/admin/repassword`（← 返回工作台）。
- 返回实现用 `router.back()` 前先判断来源；无来源（直接输入 URL）时 fallback 到固定路由：bookadd→`/admin/book`，info/repassword→`*/introduce`。

---

## 5. 逐页 IA 审查表（现状 → 问题 → 改法）

| 页 | 现状 | 问题 | 改法 |
|---|---|---|---|
| 读者登录 `/` | 跨端链接「管理员登录→」在 footer 右侧 | 跨端入口与注册切换并排，权重过高 | 保留位置，ghost 文字链化（R4） |
| 管理登录 `/admin_login` | 同上「读者登录→」 | 同上 | 同上 |
| 导航（两端） | 5 个一级项含个人信息/修改密码/新增图书 | 低频账户项、页面动作占一级位置 | §1 重组：3 个高频项 + 用户下拉 |
| 工作台 introduce×2 | 纯功能说明页，无个人数据 | 不承担「主页」职责；rules 占主视觉 | §3 工作台改造：欢迎区+摘要+快捷入口，rules 降级到最底 |
| 图书借阅 `/reader/book` | 错误 alert 在表格卡内底部 | 违反 R1，易漏看 | alert 移至 card 上方紧跟 toolbar；「无库存」按钮列按 design-spec §3 |
| 我的借阅 `/reader/lendlist` | 筛选 radio 在 toolbar 左、与搜索无层级冲突 | 筛选是高频切换，应显性 | 保留位置，radio-button 选中态随主题主色；摘要数据与工作台联动 |
| 个人信息 `/reader/info` | 只能从导航进 | 入口撤除后不可达 | 快捷入口卡 + 下拉双入口；页头加「← 返回工作台」（§4）；descriptions 保持 max-width 720 |
| 改密码 `*/repassword` | 只能从导航进；无返回路径 | 同上 | 下拉 + 快捷入口卡双入口；页头「← 返回工作台」；表单页错误提示按 R1（提交按钮上方） |
| 管理图书 `/admin/book` | 「新增图书」是顶部一级导航项 | 页面动作混入导航（R2） | 撤出导航；主入口 = page-head 右侧 primary（design-spec §11.9）+ 工作台快捷卡 |
| 新增图书 `/admin/bookadd` | 导航直达；无返回路径 | 深层表单页缺返回 | 页头「← 返回图书管理」；成功后 `router.push('/admin/book')`（现状应确认，若无则补） |
| 管理借阅 `/admin/lendlist` | 搜索+筛选同排 | 层级尚可 | 仅按 R1 调整 alert 位置；其余不变 |

---

## 6. 与 design-spec.md 的衔接声明

**直接复用（不重复定义）**：
- 全部 `--lib-*` token（design-spec §1）；主题类 `theme-reader` / `theme-admin`。
- 按钮四型规格与语义映射（§3）：page-head 右侧「新增图书」= primary 渐变；返回链接 = text 按钮 + `.lib-back`。
- 文字体系（§5）：页标题 24px/700、hint 13px。
- 状态标签四态（§7）：工作台摘要卡直接引用。
- 卡片（§10）：`fx-hover-lift` + icon 容器 56px。
- 动效（§12）：`fx-stagger`、`fx-hover-lift`、`fx-empty-bob` 照用。

**本文新增**：
- `el-dropdown` 菜单规格（§1.4，走 `--el-*` 变量 + 少量类覆盖，加入 design-spec §13 的 `:deep()` 白名单：`.el-dropdown-menu(__item)`）。
- `.page-head--sub` / `.lib-back` 子页页头（§4）。
- R1–R4 四条全局规则。

**覆盖关系**：本文覆盖 design-spec §11.3 的导航项清单；design-spec 其余内容不变。frontend-expert 实现导航时以本文 §1 为准。

---

## 7. 实现者验收清单

**导航**
- [ ] 读者端一级导航仅：首页/图书借阅/我的借阅；管理端仅：工作台/图书管理/借阅管理
- [ ] 用户名可 hover 展开下拉；读者端下拉 = 个人信息/修改密码/—分隔线—/退出登录（红）；管理端下拉 = 修改密码/退出登录
- [ ] 「新增图书」不再出现在任何导航，入口 = 图书管理 page-head 右侧 primary
- [ ] 路由 path 全部未改名，/reader/info、/reader/repassword、/admin/bookadd 可直达
- [ ] 下拉菜单样式符合 §1.4（圆角 10px、hover 主色淡底、退出项红色）
- [ ] 管理端「系统介绍」文案改为「工作台」

**全局规则**
- [ ] R1：列表页错误 alert 在 card 上方紧跟 toolbar；表单页在提交按钮上方；books/lendlist 已移出 el-card
- [ ] R3：bookadd/info/repassword 页头有「← 返回<去向页面名>」，router.back() 带 fallback
- [ ] R4：登录页跨端链接为灰文字链，hover 提亮

**工作台**
- [ ] 欢迎区有用户名与时段问候
- [ ] 在借摘要卡用真实 `GET /api/lends/my` 数据：在借 N 本（borrowed+overdue）、最近 dueDate、逾期红字警示；数据字段 bookname/dueDate/status/overdueDays
- [ ] 接口失败显示 FxEmpty 空态而非空白
- [ ] 快捷入口卡：读者 4 张含个人信息/修改密码；管理 3 张；点击跳转正确
- [ ] rules 说明卡移至页面最底部
- [ ] fx-stagger 入场正常、reduced-motion 下静态

**回归**
- [ ] design-spec §14 全部既有验收项不回退（按钮语义/数字排版/表格/弹窗）
- [ ] 主题切换（蓝/金）下导航与下拉颜色正确
