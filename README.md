# 图书管理系统（Lib-management）

一个前后端分离的图书借阅管理系统：Vue 3 + TypeScript + Element Plus 前端，Express + JSON 文件存储后端。

## 功能

**读者端**（`/` 登录 / 注册）

- 图书借阅：按书名 / 作者 / ISBN 搜索，查看在馆可借数量；无库存时按钮禁用并显示「无库存」
- 借阅：弹窗选择应还日期（默认今天 +14 天，不能早于今天）
- 我的借阅：状态标签（在借 / 已归还 / 逾期 / 逾期天数）、**归还**、**续借**（最多 2 次，每次 +14 天）
- 个人信息、修改密码、退出登录

**管理员端**（`/admin_login` 登录 / 注册）

- 图书管理：搜索、编辑、删除（有在借记录会被拒绝）、新增图书（ISBN 唯一校验）
- 借阅管理：全部借阅记录、按状态筛选、归还、删除
- 修改密码

## 快速开始

需要 Node.js 18+。

### 一条命令同时启动前后端（推荐）

```bash
npm install        # 根目录只需装一次（axios）
npm run dev        # 后端 :5000 + 前端 :5173，Ctrl+C 一起退出
```

- 日志带 `[server]` / `[view]` 前缀区分来源
- 后端端口可用 `PORT` 覆盖：`PORT=5123 npm run dev`（前端会自动指向它）
- 任一子进程异常退出，整组退出，不留孤进程

### 分开启动（也可以）

```bash
# 1) 后端（默认 5000 端口）
cd control
npm install
node server.js

# 2) 前端（另开一个终端）
cd view
npm install
npm run dev
```

浏览器打开终端里提示的地址（默认 http://localhost:5173）。

### 端口 / 后端地址

- 后端监听 `PORT` 环境变量，默认 `5000`。
- 前端请求的后端地址由 `VITE_API_BASE_URL` 决定，默认 `http://localhost:5000`。
  - macOS 上 5000 常被「隔空播放接收器」占用，可改端口：
    ```bash
    cd control && PORT=5123 node server.js
    cd view && VITE_API_BASE_URL=http://localhost:5123 npm run dev
    ```

## 验证

```bash
cd control && node --test                    # 后端 API 测试（node:test），应全绿
cd view && npx vue-tsc --build --force        # 前端类型检查，0 error
cd view && npx vite build                     # 前端构建
```

接口约定见 [docs/api-contract.md](docs/api-contract.md)。

## 目录

```
control/            后端 Express
  server.js         入口（app.listen）
  app.js            可测试的 express app
  store.js          JSON 数据层（DATA_DIR 可覆盖、原子写、迁移）
  lib/routes/       auth / books / lends / legacy(旧路径兼容)
  lib/services/     借阅状态机
  data/             JSON 数据（backup-original/ 为迁移前原件）
  test/             node:test 自动化测试
view/               前端 Vue 3 + TS + Element Plus
  src/api/          统一 axios 客户端 + 接口封装
  src/components/   页面组件（reader/ admin/）+ AppLayout
  src/router/       路由 + 登录守卫
docs/api-contract.md  前后端 API 契约（唯一事实源）
```
