# dsh-fm-notebook

DSH 侧边栏里的个人记事本 + 待办清单（独立插件，数据只存本机）。

A personal notebook and to-do list inside DeepSeek Harness (DSH): open the 记事本 entry at the bottom of the left sidebar to write notes and to-dos by hand, or ask the assistant to record them for you. All data stays on this machine.

## 反馈 / Feedback

- 修改意见或建议：发邮件到 **fy.meng@hotmail.com**，或到 GitHub Issues 提 issue：<https://github.com/DrToNy1/dsh-fm-notebook/issues>；也欢迎在 Discussions 讨论：<https://github.com/DrToNy1/dsh-fm-notebook/discussions>
- Feedback / suggestions: email **fy.meng@hotmail.com**, or open an issue at <https://github.com/DrToNy1/dsh-fm-notebook/issues>. Discussions: <https://github.com/DrToNy1/dsh-fm-notebook/discussions>.

## 功能

- **左侧边栏底部「记事本」入口** → 打开独立页面，分「记事」「待办」两个页签
  - **记事**：富文本（加粗/斜体/下划线/字号/文字颜色/背景高亮/字体/行距/列表）、标题、正文、标签、置顶、搜索、导出 Markdown；右键菜单（置顶/复制/导出/删除）；可一键「转为待办」，也可选中文字右键「转为待办」；**轻量 Markdown 渲染**：没有富文本 HTML 的记事（例如助手写入的 Markdown）在打开时自动渲染标题、粗体/斜体/删除线、行内代码、代码块、引用、列表（含嵌套）、表格（含对齐）、分隔线和链接，已有富文本记事不受影响；**粘贴保留格式**：从 Word/网页/其他文档粘贴时读取剪贴板 HTML 并按白名单清洗后插入，标题、粗体/斜体/下划线/删除线、列表、表格（含合并单元格）、引用、链接、代码、字号（10–40px）、对齐、文字颜色和背景色会保留，字体/图片等会被清洗掉
  - **待办**：标题、说明、截止日期、优先级（低/普通/高）、标签、提醒时间、稍后提醒（10 分钟/1 小时/明天）；勾选完成变灰 + 删除线；按「逾期/今天/未来/无日期/已完成」分组；可显示已完成
  - **无感保存**：修改后自动保存，`Ctrl+S` 立即保存
  - **搜索**：`Ctrl+K` 聚焦搜索框，标题/内容/标签都能搜，命中高亮；标签筛选
  - **快速记录**：输入 `#标签` 自动变标签，`!高`/`!低` 设优先级
  - **回收站**：删除的记事/待办 7 天内可恢复，也可手动清空
  - **备份/导入**：导出全部 JSON、导入 JSON（覆盖现有数据）
  - **到点提醒**：设置提醒时间后，到点在页面内弹提示（可稍后提醒）
- **右下角悬浮快速记录按钮**：可拖动、可收起，点开直接写（记事/待办两个页签），一键存为记事或待办；有未完成待办数量角标
- **聊天里存到记事本**：聊天里选中文字 → 悬浮胶囊「存到记事本」；助手消息底部图标一键存整条回复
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

## English

A personal notebook and to-do list inside DeepSeek Harness (DSH). Open the **记事本** entry at the bottom of the left sidebar, or use the floating quick-capture button in the bottom-right corner. All data stays on this machine.

### Features

- **Sidebar panel**: Notes and Todos tabs
  - Notes: rich text (bold / italic / underline / font size / text color / background highlight / font family / line height / lists), title, tags, pin, search, export to Markdown, right-click menu, convert a note (or a selected sentence) to a todo; **lightweight Markdown rendering**: notes without rich-text HTML (e.g. Markdown written by the assistant) render headings, bold/italic/strikethrough, inline code, code blocks, quotes, lists (nested), tables (with alignment), horizontal rules and links on open; existing rich-text notes are unaffected; **format-preserving paste**: pasting from Word/web/other documents reads the clipboard HTML, sanitizes it against the whitelist and inserts it, keeping headings, bold/italic/underline/strikethrough, lists, tables (with merged cells), quotes, links, code, font size (10–40px), alignment, text color and background color; fonts/images are dropped
  - Todos: title, note, due date, priority (low / normal / high), tags, reminder time, snooze (10 min / 1 hour / tomorrow); grouped by Overdue / Today / Future / No date / Done; show-done toggle
  - Autosave (800 ms debounce) with `Ctrl+S` to save immediately
  - `Ctrl+K` focuses search; search covers title, content, tags with highlights
  - Quick capture: `#tag` becomes a tag, `!high` / `!low` sets priority
  - Trash: deleted notes and todos can be restored within 7 days, or emptied manually
  - Backup: export all data as JSON; import JSON (overwrites current data)
- **Floating quick-capture button**: draggable, collapsible; Notes / Todos tabs; uncompleted-count badge
- **Save from chat**: select text in a chat message and click "存到记事本" in the floating pill, or click the notebook icon under an assistant reply to save the whole reply
- **Assistant tools**: ask the assistant to "记到记事本 / 记个待办 / find my notes about X" — it uses 8 `notebook_*` tools
- **Data**: `$DSH_HOME/fm-notebook/data.json` (default `%USERPROFILE%\.dsh\fm-notebook\data.json`), plain JSON, local only

### Install

```bash
dsh plugin --profile web add dsh-fm-notebook
```

or search `dsh-fm-notebook` in the DSH plugin marketplace / "Discover". GitHub release tarballs: <https://github.com/DrToNy1/dsh-fm-notebook/releases/latest>.

### Feedback

Email **fy.meng@hotmail.com**, or open an issue at <https://github.com/DrToNy1/dsh-fm-notebook/issues>. Discussions: <https://github.com/DrToNy1/dsh-fm-notebook/discussions>.

## 许可证

MIT
