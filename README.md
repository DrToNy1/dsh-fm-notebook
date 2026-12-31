# dsh-fm-notebook

DSH 侧边栏里的个人记事本 + 待办清单（独立插件，数据只存本机）。

A personal notebook and to-do list inside DeepSeek Harness (DSH): open the 记事本 entry at the bottom of the left sidebar to write notes and to-dos by hand, or ask the assistant to record them for you. All data stays on this machine.

## 功能

- **左侧边栏底部「记事本」入口** → 打开独立页面，分「记事」「待办」两个页签
  - **记事**：写灵感、下一步计划、信息片段；支持标题、正文、标签、置顶、搜索、导出 Markdown；可一键「转为待办」
  - **待办**：标题、说明、截止日期、优先级（低/普通/高）、标签、提醒时间；勾选完成变灰 + 删除线；可导出 Markdown
  - **标签筛选**：记事和待办都能按标签筛选
  - **到点提醒**：设置提醒时间后，到点在页面内弹提示（可选系统通知）
- **右下角悬浮快速记录按钮**：可拖动、可收起，点开直接写，一键存为记事或待办
- **对话中让助手代记**：对助手说「记到记事本 / 记个待办 / 帮我找找记事本里关于 X 的内容」，助手通过 8 个 `notebook_*` 工具读写
- **数据文件**：`$DSH_HOME/fm-notebook/data.json`（默认 `%USERPROFILE%\.dsh\fm-notebook\data.json`），纯文本 JSON，可直接备份/拷走；不联网

## 安装

### 从 npm（推荐）

```bash
dsh plugin --profile web add dsh-fm-notebook
```

或在 DSH 的插件市场/「发现」里搜索 `dsh-fm-notebook` 安装。

### 从 GitHub

```bash
dsh plugin --profile web add github:DrToNy1/dsh-fm-notebook
```

（如遇到 `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`，说明 pnpm 不允许运行该依赖的构建脚本；改用 npm 安装或 GitHub Release 的 `.tgz` 包。）

- GitHub 仓库：<https://github.com/DrToNy1/dsh-fm-notebook>
- 发布包（Release）：<https://github.com/DrToNy1/dsh-fm-notebook/releases/latest>
- npm 包：<https://www.npmjs.com/package/dsh-fm-notebook>

### 本地开发目录

在 DSH 插件管理里用 `install_bundle` 指向本目录，或：

```bash
dsh plugin --profile desktop add "D:\dsh-workspace\Other projects\dsh-fm-notebook"
```

## 兼容性

- DSH `>=0.4.0-rc.2 <0.5.0-0`（见 `package.json` 的 `dsh.engines.dsh`）
- 桌面版 / 网页版均可（客户端 `platform: web`）
- 已在本机 DSH 0.4.0-rc.2 桌面版验证：侧边栏入口、主面板、悬浮胶囊、增删改查、标签筛选、提醒、导出、助手工具写入

## 数据与备份

- 路径：`$DSH_HOME/fm-notebook/data.json`（默认 `%USERPROFILE%\.dsh\fm-notebook\data.json`）
- 结构：`{ schemaVersion: 1, notes: [...], todos: [...] }`
  - 记事：`id, title, content, tags, pinned, createdAt, updatedAt, source`
  - 待办：`id, title, note, done, priority, dueAt, remindAt, reminded, tags, createdAt, completedAt, source`
- 每次写入前自动留 `.bak` 备份；卸载插件不会删除数据文件

## 助手工具

| 工具 | 说明 |
|---|---|
| `notebook_note_add` | 新增记事（标题、正文、标签） |
| `notebook_note_list` | 列出/搜索记事 |
| `notebook_note_update` | 修改记事（标题、正文、标签、置顶） |
| `notebook_note_delete` | 删除记事 |
| `notebook_todo_add` | 新增待办（标题、说明、截止时间、优先级、提醒时间、标签） |
| `notebook_todo_list` | 列出/搜索待办 |
| `notebook_todo_update` | 修改待办（含完成状态） |
| `notebook_todo_delete` | 删除待办 |

## 目录

- `index.js` — Host 端：本机数据读写、`/api/fm-notebook` 本地接口、8 个 `notebook_*` 工具、系统提示公告
- `client.js` — Web UI：侧边栏入口、记事本页面、悬浮快速记录按钮
- `cordis.patch.yml` — 插件挂载声明
- `locale/` — 插件列表里的标题与说明（中/英）
- `icon.svg` — 插件图标
- `.verify/smoke-host.mjs` — Host 端冒烟测试
- `scripts/release.mjs` — 一键发布脚本
- `RELEASING.md` — 发布新版本的步骤说明

## 开发

纯 ESM JavaScript，无构建步骤。改 `client.js` 后在插件管理里重新启用/重载即可在已打开页面生效；改 `index.js` 需重新加载 profile。

```bash
node --check index.js
node --check client.js
node .verify/smoke-host.mjs
```

发布新版本见 [RELEASING.md](RELEASING.md)，或直接运行 `node scripts/release.mjs patch`。

## 截图

![侧边栏记事本](screenshots/01-sidebar-panel.png)

![快速记录](screenshots/02-quick-capture.png)

![空状态页](screenshots/03-empty-state.png)

以上截图同时登记在 `screenshots.json` 里（1–8 张），插件市场会按这个顺序展示。

## 许可证

MIT
