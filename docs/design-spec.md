# 图书管理系统 · 全站 UI 设计规范（design-spec v1）

> 面向实现者：所有数值/变量名可直接照抄。本规范**不推翻**现有蓝调（读者）/金调（管理员）体系，而是在其上深化为「共享中性 token + 双主题皮肤」。
> 特效层（fx.css：粒子/tilt/毛玻璃/呼吸脉动/stagger）**全部保留**，规范只定义排版与组件精度，fx 类名照旧使用。
> ⚠️ 全站唯一 `backdrop-filter` 在 AppLayout 的 `.topbar`，本规范不新增任何 backdrop-filter。

---

## 0. 实现方式总览（先读）

新增两个文件（frontend-expert 落地时创建）：

| 文件 | 内容 | 引入方式 |
|---|---|---|
| `view/src/styles/tokens.css` | 全部 `--lib-*` 设计 token + 双主题皮肤 | `main.ts` 中 `import './styles/tokens.css'`，在 `main.css` **之前** |
| `view/src/styles/theme.css` | Element Plus `--el-*` 变量覆盖 + 全局组件精修（按钮/表格/标签/表单/弹窗/卡片） | `main.ts` 中在 tokens.css 之后引入 |

主题切换：`<html class="theme-reader">`（默认）或 `theme-admin`，由路由判断挂类（AppLayout 已有 `is-admin` 思路，等价迁移到 html 类或 body 类均可，推荐 `document.documentElement`）。

命名约定：`--lib-*` = 本项目自有 token；`--el-*` = Element Plus 变量（在 `.theme-reader` / `.theme-admin` 作用域内赋值）。

---

## 1. 设计 token 表（tokens.css 可整体照抄）

### 1.1 共享中性 token（不分主题，定义在 `:root`）

```css
:root {
  /* ---- 中性色阶 ---- */
  --lib-bg-page: #f5f7fa;          /* 页面背景 */
  --lib-bg-card: #ffffff;          /* 卡片/面板 */
  --lib-bg-hover: #f0f4fa;         /* 行 hover / 次级底色 */
  --lib-border-1: #e4eaf2;         /* 主分隔线/卡片描边 */
  --lib-border-2: #d4dcea;         /* 输入框描边 */
  --lib-text-1: #2c3e50;           /* 标题主文字 */
  --lib-text-2: #606266;           /* 正文 */
  --lib-text-3: #8a94a6;           /* 辅助/hint/placeholder */

  /* ---- 字阶 ---- */
  --lib-font-display: 28px;  /* 登录页标题 */
  --lib-font-h1: 24px;       /* 页标题（替代现在 20px） */
  --lib-font-h2: 18px;       /* 区块标题 */
  --lib-font-h3: 16px;       /* 卡片标题 */
  --lib-font-body: 15px;     /* 正文（沿用 main.css） */
  --lib-font-sub: 13px;      /* hint/辅助 */
  --lib-font-caption: 12px;  /* 表格辅助/脚注 */
  --lib-w-regular: 400; --lib-w-medium: 500; --lib-w-bold: 600; --lib-w-heavy: 700;

  /* ---- 间距（4px 基数） ---- */
  --lib-sp-1: 4px;  --lib-sp-2: 8px;  --lib-sp-3: 12px; --lib-sp-4: 16px;
  --lib-sp-5: 24px; --lib-sp-6: 32px; --lib-sp-7: 48px;

  /* ---- 圆角 ---- */
  --lib-r-sm: 6px;    /* 输入框/小按钮 */
  --lib-r-md: 10px;   /* 卡片 */
  --lib-r-lg: 14px;   /* 弹窗/登录卡 */
  --lib-r-pill: 999px;

  /* ---- 阴影三级 + focus ring ---- */
  --lib-shadow-1: 0 1px 4px rgba(31, 61, 122, 0.08), 0 0 0 1px var(--lib-border-1);      /* card */
  --lib-shadow-2: 0 10px 28px rgba(31, 61, 122, 0.14);                                   /* floating/hover-lift */
  --lib-shadow-3: 0 24px 64px rgba(16, 32, 66, 0.24);                                    /* dialog */
  --lib-ring: 0 0 0 3px rgba(79, 143, 226, 0.28);                                        /* focus（金主题覆盖） */

  /* ---- 动效（与 fx.css 现有时长对齐） ---- */
  --lib-dur-fast: 150ms;                                   /* 按钮/链接 hover */
  --lib-dur-normal: 250ms;                                 /* 卡片/输入 focus */
  --lib-dur-slow: 420ms;                                   /* = fx-fade-up 0.42s */
  --lib-ease: cubic-bezier(0.22, 1, 0.36, 1);              /* = fx.css 主缓动，统一使用 */
  --lib-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);    /* = fx-num-pop 弹性 */
  --lib-stagger-step: 36ms;                                /* = fx-stagger 步长 */
}
```

### 1.2 主题皮肤（定义在 `.theme-reader` / `.theme-admin`，挂在 `html` 上）

```css
/* ---------- 读者端：蓝调 ---------- */
.theme-reader {
  --lib-primary: #2f5fb0;
  --lib-primary-strong: #4b8fe0;          /* 渐变亮端 / hover 提亮 */
  --lib-primary-weak: #eaf2fc;            /* primary 底色标签/选中底 */
  --lib-primary-grad: linear-gradient(120deg, #2f5fb0, #4b8fe0);  /* 主按钮渐变 */
  --lib-accent-glow: rgba(86, 156, 255, 0.65);   /* hover 光晕（登录页已在用） */
  --lib-topbar-bg: rgba(31, 61, 122, 0.62);
  --lib-topbar-bg-scrolled: rgba(20, 42, 88, 0.86);
  --lib-ring: 0 0 0 3px rgba(79, 143, 226, 0.28);

  /* ---- 语义色（两端共用基色，仅引用） ---- */
  --lib-success: #67c23a;  --lib-success-bg: #f0f9eb;
  --lib-warning: #e6a23c;  --lib-warning-bg: #fdf6ec;
  --lib-danger:  #f56c6c;  --lib-danger-bg:  #fef0f0;
  --lib-info:    #909399;  --lib-info-bg:    #f4f4f5;

  /* Element Plus 变量覆盖（--el-color-primary-light-3/-7/... EP 会自动派生 hover/active，
     dark 变量必须显式给） */
  --el-color-primary: #2f5fb0;
  --el-color-primary-dark-2: #27508f;
  --el-color-primary-light-3: #4b8fe0;
  --el-color-primary-light-5: #7db3ee;
  --el-color-primary-light-7: #b4d3f6;
  --el-color-primary-light-8: #d3e6fa;
  --el-color-primary-light-9: #eaf2fc;
  --el-color-success: var(--lib-success);
  --el-color-warning: var(--lib-warning);
  --el-color-danger: var(--lib-danger);
  --el-color-error: var(--lib-danger);
  --el-color-info: var(--lib-info);
  --el-border-radius-base: 6px;
  --el-font-family: inherit;
}

/* ---------- 管理端：金调 ---------- */
.theme-admin {
  --lib-primary: #b8860b;
  --lib-primary-strong: #e0b24a;
  --lib-primary-weak: #fdf5e3;
  --lib-primary-grad: linear-gradient(120deg, #b8860b, #e0b24a);
  --lib-accent-glow: rgba(255, 190, 90, 0.65);
  --lib-topbar-bg: rgba(52, 62, 78, 0.62);
  --lib-topbar-bg-scrolled: rgba(38, 46, 60, 0.88);
  --lib-ring: 0 0 0 3px rgba(224, 178, 74, 0.30);

  --lib-success: #67c23a;  --lib-success-bg: #f0f9eb;
  --lib-warning: #e6a23c;  --lib-warning-bg: #fdf6ec;
  --lib-danger:  #f56c6c;  --lib-danger-bg:  #fef0f0;
  --lib-info:    #909399;  --lib-info-bg:    #f4f4f5;

  --el-color-primary: #b8860b;
  --el-color-primary-dark-2: #96700e;
  --el-color-primary-light-3: #e0b24a;
  --el-color-primary-light-5: #eccd80;
  --el-color-primary-light-7: #f6e6bd;
  --el-color-primary-light-8: #fbf1d8;
  --el-color-primary-light-9: #fdf5e3;
  /* 语义色/圆角同上（复制引用行即可） */
}
```

> 落地位置标注：以上全部落在 `tokens.css`；`theme.css` 内不再定义新颜色，只引用 `var(--lib-*)`。

---

## 2. 全局基础（theme.css）

```css
html.theme-reader body, html.theme-admin body {
  background:
    radial-gradient(1200px 500px at 85% -5%, color-mix(in srgb, var(--lib-primary-strong) 10%, transparent), transparent 70%),
    var(--lib-bg-page);
  color: var(--lib-text-2);
  font-size: var(--lib-font-body);
  line-height: 1.6;
}
```

标题层级（全站统一，替代各页散写的 20px/16px）：

| 级别 | 用途 | CSS |
|---|---|---|
| h1 | 登录页标题 | `font-size: var(--lib-font-display); font-weight: var(--lib-w-heavy); color: var(--lib-text-1); letter-spacing: 0.5px;` |
| h2 = 页标题 | 各业务页 `.page-title` | `var(--lib-font-h1)` / `--lib-w-bold` / `--lib-text-1` / `margin: 0 0 var(--lib-sp-1)` |
| h3 = 区块/卡片标题 | `.card-title` `.rules-title` | `var(--lib-font-h3)` / `--lib-w-bold` / `--lib-text-1` |
| h4 | 弹窗标题 | `var(--lib-font-h2)` / `--lib-w-bold` |
| 辅助文字 `.page-hint` | 每页说明 | `var(--lib-font-sub)` / `--lib-text-3` / `margin: 0` |

链接：`a { color: var(--lib-primary); } a:hover { color: var(--lib-primary-strong); }`

滚动条美化（webkit + firefox）：

```css
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--lib-primary) 35%, transparent); border-radius: 8px; }
::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--lib-primary) 55%, transparent); }
::-webkit-scrollbar-track { background: transparent; }
* { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--lib-primary) 35%, transparent) transparent; }
```

---

## 3. ⚠️ 按钮语义映射表（本轮重点修正之一）

**现有错误**：「新增图书」用 success 绿（语义错——新增是主行动，不是成功态）；「无库存」用 disabled primary 蓝（读者会误以为可点，危险/不可用语义错）；「搜索」用 primary 与页面主行动抢层级。

| 操作 | 现状 | 应改为 | 理由 |
|---|---|---|---|
| 登录/注册、确认借阅、保存并新增、归还确认 | primary | **primary（渐变主按钮）** | 每屏唯一主行动 |
| 搜索 | primary large | **secondary（默认尺寸）** | 搜索是工具栏次操作，回车即可触发；按钮降级 |
| 新增图书（admin 工具栏） | ❌ success 绿 | **primary** | 页面主行动，绿色留给「成功状态」 |
| 编辑（表格行） | primary small | **secondary small** | 行内多按钮，全部实心=视觉噪音 |
| 删除（表格行） | danger small | **danger（保留）+ 点击后 ElMessageBox 确认** | 危险语义正确 |
| 借阅（库存>0） | primary small | **primary small**（保留） | 行内主行动 |
| 无库存（库存=0） | ❌ disabled primary | **ghost disabled（灰描边 + `--lib-text-3` 文字）** | 表达「不可用」，不是「禁用的可借」 |
| 续借/归还（我的借阅行内） | primary small | primary small（保留，行内唯一实心） | — |
| 取消/返回/重置/刷新 | default | **ghost** | — |
| 退出登录（导航） | danger plain small | **ghost danger 文字色**（`color: var(--lib-danger); background: transparent; border-color: transparent;`） | 导航区不放重描边按钮 |

### 3.1 按钮体系规格（theme.css，覆盖 `--el-*` + 少量类）

尺寸三档：

| 档 | 高度 | 字号 | padding | 圆角 |
|---|---|---|---|---|
| large（登录/表单主按钮） | 44px | 16px | 0 22px | var(--lib-r-sm) |
| default | 36px | 14px | 0 18px | var(--lib-r-sm) |
| small（表格行内） | 28px | 13px | 0 12px | var(--lib-r-sm) |

```css
/* primary：渐变主按钮（读者蓝/管理金自动随主题） */
.el-button--primary {
  background: var(--lib-primary-grad);
  border: none;
  font-weight: var(--lib-w-bold);
  transition: transform var(--lib-dur-fast) var(--lib-ease),
              box-shadow var(--lib-dur-fast) ease, filter var(--lib-dur-fast) ease;
}
.el-button--primary:hover  { filter: brightness(1.1); box-shadow: 0 4px 14px var(--lib-accent-glow); transform: translateY(-1px); }
.el-button--primary:active { transform: translateY(0) scale(0.98); filter: brightness(0.96); box-shadow: none; }
.el-button--primary.is-disabled {
  /* ⚠️ 用于「无库存」：disabled 也要语义化——灰化而非半透明蓝 */
  background: var(--lib-bg-hover); color: var(--lib-text-3);
  box-shadow: inset 0 0 0 1px var(--lib-border-2); transform: none;
}
/* loading 态：EP 自带旋转 icon，额外降低饱和防闪烁 */
.el-button--primary.is-loading { filter: saturate(0.7); pointer-events: none; }

/* secondary：白底描边 */
.el-button--default.el-button {
  --el-button-bg-color: var(--lib-bg-card);
  --el-button-border-color: var(--lib-border-2);
  --el-button-text-color: var(--lib-text-2);
  --el-button-hover-bg-color: var(--lib-primary-weak);
  --el-button-hover-border-color: var(--lib-primary-strong);
  --el-button-hover-text-color: var(--lib-primary);
  font-weight: var(--lib-w-medium);
  transition: all var(--lib-dur-fast) var(--lib-ease);
}
.el-button--default.el-button:hover { transform: translateY(-1px); box-shadow: var(--lib-shadow-1); }

/* danger：实心红，hover 加深 */
.el-button--danger {
  background: var(--lib-danger); border: none; font-weight: var(--lib-w-bold);
}
.el-button--danger:hover { background: color-mix(in srgb, var(--lib-danger) 82%, #000); transform: translateY(-1px); }

/* ghost：透明底 + 主题描边（取消/重置/退出登录） */
.lib-btn-ghost {
  background: transparent; border: 1px solid var(--lib-border-2); color: var(--lib-text-2);
}
.lib-btn-ghost:hover { border-color: var(--lib-primary-strong); color: var(--lib-primary); background: var(--lib-primary-weak); }

/* 波纹：沿用 fx.css 的 .fx-ripple（主按钮 pointerdown 注入，登录页已实现，推广到表格行内 primary 按钮） */
```

---

## 4. ⚠️ 数字排版专节（本轮重点修正之二）

**适用范围**：表格所有数字列——编号、价格(¥)、在馆可借、已借天数、逾期天数。

规则四条：

1. **右对齐**：数字列 `<el-table-column align="right" header-align="right">`（表头与内容都右对齐）。
2. **等宽数字**：所有数字单元格套 `font-variant-numeric: tabular-nums; font-feature-settings: 'tnum';`（theme.css 中 `.el-table .num-cell` 类）。
3. **列宽固定**：数字列一律 `width`（不用 `min-width`），避免滚动动画期间列宽抖动：编号 70 / 价格 100 / 库存 100 / 天数 110。
4. **与 FxNumber 兼容**：FxNumber 的 `fx-num-pop` 是 scale+opacity 弹入。要求：`.num-cell { display: inline-block; min-width: 4ch; text-align: right; transform-origin: right center; }` —— transform-origin 定在**右缘**，弹跳时左缘不动，右对齐不抖；`min-width: 4ch` 保证 3 位→1 位数字变化时列宽稳定。

```css
/* theme.css */
.el-table .num-cell, .el-table td.num-col .cell {
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum';
  text-align: right;
  font-weight: var(--lib-w-medium);
}
.num-cell { display: inline-block; min-width: 4ch; text-align: right; transform-origin: right center; }
.num-ok   { color: var(--lib-success); font-weight: var(--lib-w-bold); }
.num-none { color: var(--lib-danger);  font-weight: var(--lib-w-bold); }
.overdue-days { color: var(--lib-danger); font-size: var(--lib-font-caption); font-weight: var(--lib-w-bold); }
```

表头数字列右对齐后，表头文字同样右对齐（EP 的 `align="right"` 已覆盖表头）。

---

## 5. 文字体系速查

| 类名 | CSS |
|---|---|
| `.page-title`（h2） | `var(--lib-font-h1); --lib-w-bold; --lib-text-1;` |
| `.page-hint` | `var(--lib-font-sub); --lib-text-3;` |
| `.card-title`（h3） | `var(--lib-font-h3); --lib-w-bold; --lib-text-1;` |
| 正文 / `.card-text` | `var(--lib-font-body); --lib-text-2; line-height: 1.6;` |
| 辅助 / `.date-hint` / `.muted` | `var(--lib-font-caption); --lib-text-3;` |
| 表格文字 | 14px / `--lib-text-2`（theme.css 设 `--el-table-text-color: var(--lib-text-2)`） |
| 数字 | 见 §4 |
| 状态文字（成功/危险） | 600 字重 + 对应语义色，不加背景 |

---

## 6. 表格规格（theme.css）

```css
.el-table {
  --el-table-header-bg-color: var(--lib-bg-hover);
  --el-table-header-text-color: var(--lib-text-1);
  --el-table-row-hover-bg-color: var(--lib-bg-hover);
  --el-table-border-color: var(--lib-border-1);
  --el-table-text-color: var(--lib-text-2);
}
.el-table th.el-table__cell { font-size: 13px; font-weight: var(--lib-w-bold); letter-spacing: 0.4px; height: 48px; }
.el-table td.el-table__cell { padding: 12px 0; }          /* 行高≈48px */
.el-table .el-table__row { transition: background 0.2s ease; }
```

- **斑马纹保留**（现有 `stripe`），叠加现有 `.fx-shimmer-row` hover 滑光——两者不冲突：stripe 用背景色、shimmer 用 ::after 覆盖层。
- **操作列**：`width: 150`（单按钮 120，双按钮 150），`fixed="right"`，按钮间 `gap` 由 `margin-left: 8px` 间距统一；空态操作列给 `—`。
- **空态**：统一用现有 `FxEmpty`，外层 padding `var(--lib-sp-7) 0`，文案 14px `--lib-text-3`。
- 表格容器 `.table-card`：`border-radius: var(--lib-r-md); box-shadow: var(--lib-shadow-1); padding: 0;`（el-card 去 body 内边距：`:deep(.el-card__body){ padding: 0 }`，表格自带 padding）。

## 7. 状态标签四态（theme.css）

对应 fx.css 既有动画类（`.fx-breath`/`.fx-pulse` 照用）：

```css
.lib-tag {
  display: inline-flex; align-items: center; gap: 4px;
  height: 24px; padding: 0 10px; border-radius: var(--lib-r-pill);
  font-size: var(--lib-font-caption); font-weight: var(--lib-w-bold);
  border: 1px solid transparent;
}
.lib-tag--borrowed { color: var(--lib-success); background: var(--lib-success-bg); border-color: color-mix(in srgb, var(--lib-success) 30%, transparent); }  /* + .fx-breath */
.lib-tag--returned { color: var(--lib-info);    background: var(--lib-info-bg); }
.lib-tag--overdue  { color: var(--lib-danger);  background: var(--lib-danger-bg);  border-color: color-mix(in srgb, var(--lib-danger) 35%, transparent); }   /* + .fx-pulse */
.lib-tag--nostock  { color: var(--lib-text-3);  background: var(--lib-bg-hover); }   /* 无库存：中性灰，非危险红 */
```

库存数字旁不再放彩色裸数字 + 语义判断（改为：数字用 §4 规格，`0` 时单元格追加 `.lib-tag--nostock`「无库存」标签）。

## 8. 表单规格

```css
.el-form-item__label { font-weight: var(--lib-w-medium); color: var(--lib-text-1); font-size: 14px; }
.el-input__wrapper {
  border-radius: var(--lib-r-sm);
  transition: box-shadow var(--lib-dur-normal) var(--lib-ease), background var(--lib-dur-normal);
}
.el-input__wrapper.is-focus { box-shadow: 0 0 0 1px var(--lib-primary-strong) inset, var(--lib-ring); }
.el-form-item.is-error .el-input__wrapper { box-shadow: 0 0 0 1px var(--lib-danger) inset, 0 0 0 3px rgba(245,108,108,0.15); }
.el-form-item__error { font-size: var(--lib-font-caption); padding-top: 2px; }
.el-input__inner::placeholder { color: var(--lib-text-3); }
```

- label-position：登录页保持 `top`；新增图书/借阅弹窗保持 `label-width: 100px`。
- 校验错误态要求**输入框描边同步变红**（上面的 is-error 规则），不只依赖下方红字。

## 9. 弹窗规格

```css
.el-dialog {
  border-radius: var(--lib-r-lg);
  box-shadow: var(--lib-shadow-3);
  padding: var(--lib-sp-5) var(--lib-sp-5) var(--lib-sp-4);
}
.el-dialog__title { font-size: var(--lib-font-h2); font-weight: var(--lib-w-bold); color: var(--lib-text-1); }
.el-dialog__footer { display: flex; justify-content: flex-end; gap: var(--lib-sp-2); }
/* 弹窗按钮顺序：取消=ghost 在左，主行动=primary 在右（现状正确，钉死） */
.el-overlay { backdrop-filter: none; }   /* ⚠️ 不加毛玻璃，防止与 topbar 叠加 */
```

弹窗入场沿用 EP 默认 + fx.css 路由转场同款缓动：`transition: transform 0.28s var(--lib-ease), opacity 0.28s ease;`

## 10. 卡片规格（与 tilt/光泽融合）

```css
.el-card { border-radius: var(--lib-r-md); border: none; box-shadow: var(--lib-shadow-1); transition: box-shadow var(--lib-dur-normal) ease; }
.el-card.is-hover-shadow:hover, .el-card[shadow="hover"]:hover { box-shadow: var(--lib-shadow-2); }
```

- 静态表格卡：不加 `fx-hover-lift`（整页跳动干扰表格阅读）。
- introduce 卡片、个人信息卡：保留 `fx-hover-lift` + tilt（登录卡）。
- 卡片内光泽：仅登录卡 `card-glare`（现状保留），业务卡片不加 glare——避免多毛玻璃/多层光效互相打架。
- introduce 卡 icon 容器化：`.card-icon { width:56px; height:56px; display:grid; place-items:center; font-size:28px; margin: 0 auto var(--lib-sp-2); border-radius: 16px; background: var(--lib-primary-weak); }`（替代现在裸 32px emoji）。

---

## 11. 每页布局重排方案

### 通用骨架（全部业务页统一）

```
┌ page-body (max-width 1280, padding 32px 24px) ──────────────────┐
│ page-head: h2 页标题 / hint        margin-bottom: var(--lib-sp-4)│
│ toolbar:   搜索+筛选+主行动        margin-bottom: var(--lib-sp-4)│
│ content:   table-card / form-card │
│ (无 footer 区，页面随内容结束)      │
└──────────────────────────────────────────────────────────────────┘
```

- 留白节奏：块间距统一 `--lib-sp-4 (16px)`，卡片内 padding `--lib-sp-4 ~ --lib-sp-5`；**删除现在 8/12/14px 随手写间距**。
- 视觉锚点：表格页锚点=表格首列（书名），表单页锚点=页标题+主按钮。
- 栅格：表格页全宽（max 1280）；表单/详情页 max-width `720px` 居中（新增图书、改密码、个人信息统一 720——现在 680/720 两个值，统一为 720）；introduce 卡片网格 `el-row gutter=16`，≥1024 三列 / 768–1024 两列 / <768 一列（现有 xs/sm/md 已满足，保留）。
- page-head 增加右侧动作区（admin 图书管理把「新增图书」放这里，工具栏只留搜索）：
  `display:flex; justify-content: space-between; align-items: flex-end; gap: var(--lib-sp-4);`

### 11.1 读者登录页（index.vue）

- 层级：粒子背景(氛围) < glow < tilt 卡片(锚点=标题+登录按钮)。结构保留。
- 改法：①标题字号提到 `--lib-font-display` 28px；②表单项间距 16px→`--lib-sp-4` 统一；③footer 两个链接拉开（toggle 左、admin-link 右，字号 `--lib-font-sub`）；④卡片 max-width 400 保留，padding 改 `40px 32px 28px`（现在 32/28 偏挤）。
- 响应式：≥1024 卡片 400px 居中；768–1024 同；<768 padding 24/20，glow 缩至 380px（现状已有）。

### 11.2 管理登录页（admin_login.vue）

同 11.1，仅皮肤换金调（粒子 hue-rotate 保留）。副标题「图书管理系统 · 管理端」字号 `--lib-font-sub`。

### 11.3 AppLayout 导航

- 锚点：active 导航项（毛玻璃底 + 下划线渐入，现状正确）。
- 改法：①nav-links 与 brand 间加 `gap: var(--lib-sp-5)`；②nav-link padding 6/10 → `8px 12px`，字号 14；③username 后加分隔线 `1px rgba(255,255,255,0.25)` 再接退出按钮（ghost danger 化）；④brand-tag 用 `--lib-r-pill`。
- 响应式：≥1024 全展开；768–1024 nav 可横滚（现状 overflow-x auto 保留）；<768 隐藏 brand-name/username（现状已有），topbar 高 56。

### 11.4 图书借阅（readers_books.vue）

- 排列：page-head → toolbar(搜索 secondary + 提示文字) → table-card → 借阅弹窗。
- 改法：①搜索按钮降级 secondary；②价格/库存列右对齐 tabular-nums（§4）；③库存=0 行：按钮改 ghost disabled + 单元格加「无库存」灰标签；④弹窗内书籍信息改成 `el-descriptions :column="1" size="small"`（替代裸 p 标签）。
- 响应式：<768 隐藏「出版社」「ISBN」列（`el-table-column` 加 `class-name` + media 隐藏，或直接保留横滚——推荐横滚，操作列 fixed）。

### 11.5 我的借阅（readers_lend_list.vue）

- 排列：page-head → toolbar(状态筛选 radio-button 组，居左) → table-card。
- 改法：①radio-button 选中态自动随 `--el-color-primary`（token 化后无需改）；②逾期行文字色 `--lib-danger` 保留；③天数列右对齐；④状态列统一用 §7 四态标签（替换现在散写的 tag 用法）。
- 响应式：<768 书名列 min-width 收窄 + 表格横滚。

### 11.6 个人信息（readers_info.vue）

- 排列：page-head → info-card(max-width 720 居中) → actions。
- 改法：①descriptions 用 `border` + label 列宽 100px；②「修改密码」= primary、「刷新」= ghost；③卡片加 `fx-hover-lift`（保留）；④角色 el-tag 换 `.lib-tag--borrowed` 同款绿色。
- 响应式：<768 descriptions column=1（现状即 1）。

### 11.7 改密码（reader/admin 共用 repassword）

- 与 11.6 同骨架：max-width 720 居中 form-card；表单 label-width 100px；主按钮「确认修改」primary + loading，次按钮「返回」ghost。
- 强度提示文字 `--lib-font-caption --lib-text-3`。

### 11.8 introduce（reader/admin 两版）

- 排列：page-head → 卡片网格(fx-stagger) → rules-card。
- 改法：①icon 容器化（§10）；②卡片 grid 间距 gutter 16 → 20（`--lib-sp-5`）；③intro-grid 与 rules-card 间距 8px→`--lib-sp-5`；④rules-list `line-height: 2` 保留、字号 14；⑤管理端 rules-title 前加 `4px × 16px var(--lib-primary-grad)` 竖条装饰。

### 11.9 管理员图书管理（admins_books.vue）

- 排列：page-head(+右侧「新增图书」primary) → toolbar(搜索 secondary) → table-card。
- 改法：①**新增图书从 success 绿改 primary**，且移到 page-head 右侧（工具栏只留搜索）；②编辑改 secondary small、删除 danger small + MessageBox 确认；③编号/价格/库存右对齐 tabular-nums；④表格页锚点=书名列（左对齐 15px `--lib-text-1` 字重 500）。
- 响应式：<768 横滚 + 操作列 fixed。

### 11.10 新增图书（admins_books_add.vue）

- 排列：page-head → form-card(720 居中) → 表单按钮区。
- 改法：①「保存并新增」primary + loading、「重置」ghost、「返回图书管理」ghost（三个按钮中只留一个实心）；②`el-input-number` 全宽（现状 style width 100% 保留）；③ISBN 列 placeholder 补格式提示「13 位 ISBN」。
- 响应式：<768 label-width 改 `top` 布局（`el-form` 加响应式 class，CSS 切 label-position 不可行时用 `<768 label-position="top"` 的 Vue 断点逻辑，或简单保留左 label 缩窄到 84px）。

### 11.11 管理员借阅管理（admins_lend_list.vue）

- 排列：page-head → toolbar(搜索 + 状态筛选同排，搜索左筛选右) → table-card。
- 改法：①工具栏 `align-items: center`（现状已有）；②归还=primary small、删除=danger small；③逾期天数右对齐红字；④状态列 §7 标签。
- 响应式：<768 搜索与筛选分两行（toolbar flex-wrap 现状保留）。

---

## 12. 动效规范（衔接 fx.css，不新增 keyframes）

| 场景 | 用什么 | 参数（对齐 fx.css 现状） |
|---|---|---|
| 页面区块入场 | `.fx-stagger` + `--i` | 0.42s `--lib-ease`，步长 36ms |
| 表格行入场 | `.fx-stagger-row` + `--i` | 0.4s，步长 30ms |
| 卡片 hover | `.fx-hover-lift` | 0.28s `--lib-ease`，translateY(-6px) |
| 按钮 hover | 本规范 §3.1（transition） | `--lib-dur-fast` 150ms |
| 状态标签 | `.fx-breath` 2.2s / `.fx-pulse` 1.2s | 照用 |
| 数字出现 | `.fx-num-pop` | 0.35s `--lib-ease-spring`，transform-origin right |
| 路由转场 | `.fx-page-*` | 0.28s/0.16s |
| 表格行滑光 | `.fx-shimmer-row` | 0.85s |

规则：hover 类反馈统一 `150ms`；区块级统一 `250–420ms`；缓动一律 `--lib-ease`；所有新动画必须进 `prefers-reduced-motion` 块（fx.css 已有模式，theme.css 新增 transition 也要加）。

---

## 13. Element Plus 落地方式清单

优先级：**只覆盖变量**（theme.css 的 `.theme-*` 作用域内）> 少量 `:deep()` > 不碰内部类名。

已列变量：`--el-color-primary(+dark-2/light-3/5/7/8/9)`、`--el-color-success/warning/danger/error/info`、`--el-border-radius-base`、`--el-font-family`、`--el-table-header-bg-color/-text-color`、`--el-table-row-hover-bg-color`、`--el-table-border-color`、`--el-table-text-color`、按钮的 `--el-button-bg-color/border-color/text-color/hover-*` 四组。

`:deep()` 白名单（精确到类名）：
`.el-input__wrapper(.is-focus)`、`.el-form-item.is-error .el-input__wrapper`、`.el-dialog(__title/__footer)`、`.el-card__body`、`.el-table th/td.el-table__cell`、`.el-overlay`。

---

## 14. 实现者验收清单（逐页可勾选）

**全局**
- [ ] tokens.css + theme.css 建好，main.ts 引入顺序正确
- [ ] `html` 挂 `theme-reader`/`theme-admin`，切路由两套主色自动切换
- [ ] 全站仅 topbar 一处 backdrop-filter；弹窗 overlay 无毛玻璃
- [ ] 所有 hover 反馈 ≤150ms；reduced-motion 下新动画关闭
- [ ] 滚动条已美化且主题色随切换

**按钮/语义**
- [ ] 「新增图书」为 primary 蓝渐变，不再是绿
- [ ] 「无库存」为灰 ghost disabled，不再是半透明蓝
- [ ] 「搜索」为 secondary，无 large 尺寸
- [ ] 行内「编辑」secondary /「删除」danger + 确认弹窗
- [ ] 「退出登录」为导航区 ghost danger，无实心底
- [ ] 每屏实心 primary 按钮 ≤1

**数字**
- [ ] 编号/价格/库存/天数列全部右对齐 + tabular-nums
- [ ] 数字列 width 固定，FxNumber 弹入时右缘不抖（transform-origin right）
- [ ] 库存=0 有「无库存」灰标签

**文字**
- [ ] 页标题统一 24px/700；hint 13px；卡片标题 16px/700；正文 15px/1.6
- [ ] 管理员页 rules-title 前有渐变竖条装饰

**表格**
- [ ] 表头 bg `--lib-bg-hover`、行高 ≥48px、stripe + shimmer 并存
- [ ] 操作列 fixed right、宽度 120/150
- [ ] 空态用 FxEmpty + 48px 上下留白

**标签**
- [ ] 四态标签样式与 §7 一致；在借带 fx-breath、逾期带 fx-pulse；无库存为中性灰

**表单/弹窗**
- [ ] input focus 有 1px 主色描边 + 3px ring；错误态描边同步变红
- [ ] 弹窗圆角 14px、footer 右对齐「取消(ghost) 主行动(primary)」顺序
- [ ] 新增图书页主按钮唯一实心，重置/返回为 ghost

**逐页布局**
- [ ] 全站块间距统一 16px（无 8/12/14px 散值）；表单/详情页 max-width 720 居中
- [ ] admin 图书管理「新增图书」位于 page-head 右侧
- [ ] introduce 卡 icon 有 56px 圆角容器、网格 gutter 20、与 rules-card 间距 24px
- [ ] 借阅弹窗内书籍信息用 el-descriptions
- [ ] <768：表格页横滚 + 操作列 fixed；工具栏可换行；登录卡 padding 24/20

**回归（特效层不受损）**
- [ ] 粒子背景、tilt、打字机、波纹、毛玻璃导航收缩、行 stagger、FxEmpty/FxNumber 均正常
