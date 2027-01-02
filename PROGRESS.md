# dsh-fm-notebook 进度与交接文档

> 更新时间：2027-01-02 21:20（Asia/Shanghai）
> 当前状态：最新发布 v1.2.1；本地未发版改动：轻量 Markdown 渲染、粘贴保留格式、文字颜色/背景高亮/字体/行距。

## 目标

在 DSH 里做一个**侧边栏就能打开的「随手记 + 待办」插件**，工作中有灵感 / 下一步计划时随手记（手动或让 agent 协助），之后可追溯。用户要求界面漂亮、自由发挥；独立实现，不依赖现有 todo 插件。

- 插件名：`dsh-fm-notebook`
- 工作目录：`<项目目录>`（本机路径）
- 用户环境：DSH 0.4.0-rc.2，Desktop（Electron），profile = `desktop`

## 已确认的范围（V1）

- **笔记模式**：左侧边栏入口 + 主面板（列表 / 编辑器 / 标签 / 搜索 / 时间戳 / 置顶）。
- **待办模式**：同一面板分「笔记 / 待办」页签；待办带状态、到期时间、优先级（用户原话：最好还能有 to do list 的模式）。
- **悬浮胶囊**：`shell.overlay` 常驻贴边、可拖动、可收起（参考 dsh-todo-reminder 的 TodoDock）。
- **agent 辅助**：`note_*` 工具（记录 / 查询 / 更新等）+ `systemPrompt` 公告，让 agent 能帮记、帮查。
- **明确不做**：`todo_run` / 后台起会话 / 把待办交给 agent 执行（用户已确认不需要）；新插件里 agent 只做记录辅助。
- **数据**：默认 `$DSH_HOME/fm-notebook/`（原子写 + `.bak` + `schemaVersion` + 导出 Markdown）。用户已确认默认位置 OK。
- 不 fork 现有插件，从零写小插件；架构照 `dsh-todo-reminder` 的 host/client 模式。

## 关键决策与理由

- 选「从零写」而非 fork `dsh-global-todo`（太重、无悬浮 dock）或 fork `dsh-todo-reminder`（todo 中心、上游活跃、合并成本累）。
- 不写 exec / 后台执行：用户确认新插件里 agent 只做记录辅助。
- to-do 模式由新插件独立实现，不再依赖 `dsh-todo-reminder`（其 0.5.3 在 0.4.0-rc.2 上装不上：缺 `timer` 服务）。
- 旧的 `dsh-todo-reminder` 已不在 profile：安装激活失败 → 市场自动回滚（manifest 残留被撤销），21:32 还有一次移除操作把它和 `@vfvrpq/dsh-sticky-notes` 一起从依赖里删了；当前 `node_modules`、`package.json`、`bundles`、插件列表均无，`$DSH_HOME/todo-reminder` 数据目录也不存在。

## 环境与路径

- `DSH_PROFILE_DIR=$DSH_HOME/profiles/<profile>`
- node：DSH 运行时自带的 node
- pnpm：DSH 运行时自带的 pnpm
- dsh-doc 技能：`<DSH 安装目录>/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset/skills/dsh-doc`（app.asar 内，用 read 工具读；重点看 `references/plugin-development.md`、`host-plugin.md`、`ui-plugin.md`、`practices.md`、`configuration.md`、`verification.md`、`templates/decoration/*`）
- 参考源码：
  - `<本地参考源码目录>/todo-reminder-repo/dsh-todo-reminder-main`
  - `<本地参考源码目录>/dsh-global-todo/package`
- 运行时上下文里的 `http://127.0.0.1:51440` 只是 Desktop 内嵌渲染地址，不是独立 web 服务。

## 参考实现要点（已验证）

- **dsh-todo-reminder**：host `inject = ['webServer','timer','tools','systemPrompt']`，`apply(ctx, config)` 创建 service + exec，`ctx.webServer.register(buildTodoRoutes(...))`、`ctx.tools.register(makeTodoTools(...))`、`ctx.interval(() => service.tick(Date.now()), tickMs)`、`ctx.systemPrompt.section({ name:'plugin:todo-reminder', order:201, text: ... })`；client `inject = ['slots','layout']`，注册 `sidebar.panellist`（id `todo-reminder`）、`main`（key `todo-reminder`）、`shell.overlay`（id `todo-reminder-layer`）渲染 ReminderLayer（toast + 确认框 + TodoDock）。TodoDock 是右侧贴边药丸，收起显示下一条待办，位置/收起状态存 localStorage，可拖动。API 走 `/api/todo/*` fetch。
- **dsh-global-todo**：`lib/index.js` 约 856 行；store（锁文件 + replica/hub 同步 + 原子写）/service/routes/11 个 `global_todo_*` 工具/dispatch/settings/completion/sync/report；`SCHEMA_VERSION=2`；client 只注册 `sidebar.panellist`（+计数）和 `main`，无 overlay/dock。可参考 store 的原子写与工具设计，不引入其复杂度。
- **dsh-todo-reminder 数据模型参考**：`src/types.ts:75` TodoItem { id, title, note, done, createdAt, completedAt?, dueAt?, reminderStyle, confirmOnComplete, reminded, snoozedUntil?, exec? }，无 notes/tags。

## 下一步（按顺序）

1. 读 dsh-doc 的 `plugin-development.md`、`host-plugin.md`、`ui-plugin.md`、`practices.md`、`configuration.md`、`verification.md`，确认 0.4.0-rc.2 的 bundle manifest、客户端 slot、工具注册、配置 API。
2. 在 `dsh-fm-notebook` 建工程：`package.json`（含 dsh bundle 声明）、`cordis.patch.yml`、host 入口（store / routes / tools / systemPrompt）、client 入口（`sidebar.panellist` 面板 + `shell.overlay` 悬浮胶囊）、locale / docs / preview 资源。
3. 数据层：`$DSH_HOME/fm-notebook/notes.json`（或 notes/todos 分开），原子写、`.bak`、`schemaVersion`、导入导出 Markdown。
4. 构建（纯 ESM JS 可免 TS 构建链）→ 安装到 `desktop` profile（`dsh plugin --profile desktop add <本地路径>` 或市场安装本地目录）→ 重启/热加载。
5. 在 DSH Desktop GUI 验证：侧边栏入口、面板、笔记增删改查/搜索/标签、待办状态/到期/优先级、悬浮胶囊、agent 工具调用。
6. **每完成一步更新本文件的「当前状态」和「下一步」。**

## 续作方式

- 同会话：直接说「继续做 dsh-fm-notebook」。
- 新会话开场：「读 `<项目目录>/PROGRESS.md`，继续做 dsh-fm-notebook」。
- 每阶段完成后在此文件追加一条带日期的进度记录，保留旧决策，不覆盖。

## 进度记录

- **2026-12-30 21:52**：第一版代码完成并安装。
  - 文件：`package.json`、`cordis.patch.yml`、`index.js`（host：数据存储 + `/api/fm-notebook/*` 路由 + 8 个 `notebook_*` 工具 + systemPrompt 公告）、`client.js`（侧边栏「记事本」入口 + 主面板 + 右下角悬浮快速记录按钮）、`locale/zh.json`、`locale/en.json`、`icon.svg`、`README.md`、`.verify/smoke-host.mjs`。
  - 自检：`node --check` 通过；host smoke test 通过（1 route / 8 tools / 1 prompt section，CRUD + HTTP 全过）。
  - 安装：`plugin_manager install_bundle` 本地目录 → `application: applied`；系统提示已出现 `## 个人记事本 (fm-notebook)`。
  - 未完成：在 DSH 窗口实际查看 UI 渲染；用户刷新后确认侧边栏底部「记事本」与右下角悬浮按钮。
  - 注意：`http://127.0.0.1:51440/api/fm-notebook/state` 直接 curl 返回 401（需页面内登录凭证），属正常。

- **2026-12-30 21:57**：用户在 DSH 窗口确认——悬浮窗能打开、侧边栏有「记事本」入口、记事本页面能打开。下一步验证：记事/待办的增删改查、保存后刷新仍在、agent 工具写入。

- **2026-12-30 21:59**：功能验证通过。用户在记事本里新建了记事 `test11`、待办 `test`（已完成），我通过 `notebook_note_add` 工具写入记事 `test`（source=agent）。硬盘文件 `$DSH_HOME/fm-notebook/data.json` 确认三条都在，数据持久化 OK。桌面版窗口不支持 Ctrl+R 刷新（非插件问题），关掉重开即可。

- **2026-12-30 22:05**：第二版完成（用户 6 条反馈：快速记录框溢出、完成态变灰+删除线、提醒功能、标签筛选、记事导出、整体美化）。
  - `client.js` 重写（1516 行）：`.fn-dock` 内加 `box-sizing:border-box`、textarea `resize:none` 修复溢出；完成态整行变灰+标题删除线；待办编辑器新增「提醒时间」（datetime-local）与「标签」输入；QuickDock 每 15 秒轮询，到点弹 toast（30 秒消失）+ 可选系统通知，并把 `reminded` 写回；记事页/待办页新增标签筛选 chips；工具栏新增「导出 Markdown」（Blob 下载当前可见列表）；整体圆角/渐变/阴影美化。
  - `index.js`：待办数据结构新增 `remindAt` / `reminded` / `tags`（旧数据自动兼容）；`notebook_todo_add` / `notebook_todo_update` 参数增加 `remindAt`、`tags`；列表渲染与 `GUIDANCE` 同步更新。
  - 验证：`node --check` 两个文件均通过；`plugin_manager set_bundle enabled:true` → `application: applied`，systemPrompt 已更新；工具调用 `notebook_todo_add` 带 `remindAt`+`tags` 成功落盘（`remindAt:1798639800000`、`reminded:false`、`tags:["验证"]`），随后已删除测试数据。
  - 未完成：client 新界面需用户完全退出并重开 DSH 后确认；未更新 README 的字段说明（可选）。

- **2026-12-30 22:09**：用户在 DSH 窗口确认第二版正常——胶囊没问题、待办勾完变灰有删除线、有提醒时间、有标签筛选、有导出按钮。第二版验收通过。

- **2026-12-31 08:32**：用户用手机完成 npm 账号注册，用户名 `fm.tony`。
  - 发布材料已就绪：`package.json` 去掉 `private`、版本升到 `0.2.0`、补 `license: MIT` / `author: DrToNy1` / `repository` / `homepage` / `bugs` / `keywords`；新增 `LICENSE`（MIT）；重写 `README.md`（V2 功能、npm/GitHub/本地安装、兼容性、数据备份、8 个工具表、目录与开发说明）。
  - `npm pack --dry-run` 通过：9 个文件、23.8 kB（LICENSE、README.md、client.js、cordis.patch.yml、icon.svg、index.js、locale/en.json、locale/zh.json、package.json）。
  - 通过命令行 `npm login --auth-type=legacy` 登录 npm 账号（可能需要邮箱验证码）。
  - 待办：登录成功后 `npm whoami` 验证 → `npm publish` → 建 GitHub 仓库并推送 → 用户提供截图后加 `screenshots.json` → 提 awesome-dsh-plugin PR。

- **2026-12-30 22:17**：用户询问发布事宜，决定**明天再做**。已告知的发布路线（待办）：① 准备 npm 包（去掉 `package.json` 的 `"private": true`、补 `repository`、加 LICENSE、补 README、`npm pack --dry-run` 自检、`npm publish`）；② 建 GitHub 仓库并加 `dsh-plugin` topic；③ 加 `screenshots.json`（1–8 张截图）；④ 向 `awesome-dsh-plugin/awesome-dsh-plugin` 提 PR 新增 `data/plugins/<owner>__<repo>.yml`（合并后同步到 awesome-dsh-plugin.com、dsh-market 和官方「发现」索引）；⑤ 注意 npm 新版本约 24 小时发布等待期。参考：https://dshmarket.com/zh/guides/publish-a-plugin/ 、https://awesome-dsh-plugin.com/zh/guides/how-to-publish-dsh-plugin/ 。下一步：用户明天说「继续发布 dsh-fm-notebook」时，从第 ① 步开始做材料准备。

- **2026-12-31 08:53**：npm 发布成功。`dsh-fm-notebook@0.2.0` 已上线，`dist-tags.latest = 0.2.0`，tarball `https://registry.npmjs.org/dsh-fm-notebook/-/dsh-fm-notebook-0.2.0.tgz`（9 文件，解包 96.9 kB，MIT）。
  - 过程：用户提供 npm 发布令牌（granular token，Publish and stage 权限）→ 登录后 `npm publish`。首次查询时 registry 只有临时占位版本 `0.0.0-stage`（npm 新包发布处理中），约 1 分钟后 0.2.0 出现并成为 latest。
  - 提醒用户：发布完成后可在 npm 网站撤销该令牌。
  - 待办：建 GitHub 仓库 `DrToNy1/dsh-fm-notebook` 并推送、加 `dsh-plugin` topic、补 `screenshots.json`、向 awesome-dsh-plugin 提 PR 收录。

- **2026-12-31 09:00**：GitHub 仓库已建并推送，Release 已发布。
  - 仓库：https://github.com/DrToNy1/dsh-fm-notebook （公开），`main` 提交 `35e9aee478e5faa69a3dc96cd58df8faf86ce2d9`（"Initial release v0.2.0: DSH sidebar notebook and todo list"）。
  - Release：`v0.2.0` https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v0.2.0 ，附 tarball 资产 `dsh-fm-notebook-0.2.0.tgz`（23.8 kB）https://github.com/DrToNy1/dsh-fm-notebook/releases/download/v0.2.0/dsh-fm-notebook-0.2.0.tgz 。
  - 推送方式：用本机保存的 GitHub 令牌（环境变量 `GITHUB_TOKEN`，或本机 DSH 配置里的 GitHub 连接凭据）做 git 认证推送。
  - 遗留：`dsh-plugin` topic 设置返回 404（令牌无 topics 权限），需在 GitHub 网页手动加（Add topics：`dsh-plugin`、`deepseek-harness`）；`screenshots.json` 待用户发截图后补；仓库需满 1 天（2027-01-01 09:00 之后）才能向 awesome-dsh-plugin 提 PR。

- **2026-12-31 09:04**：发布流程文档化，并修正 topics。
  - 新增 `RELEASING.md`（发布新版本步骤）和 `scripts/release.mjs`（一键发布：语法检查 → 冒烟测试 → 查 npm 版本冲突 → 改版本号 → git commit/tag/push → npm publish → GitHub Release + 上传 `.tgz`；支持 `--dry-run` / `--skip-npm` / `--skip-github`）。
  - `node scripts/release.mjs patch --dry-run` 通过（0.2.0 → 0.2.1 演练，语法+冒烟测试全过）。
  - GitHub 令牌核查：是 classic PAT，scopes = `repo, workflow`；**不是权限不够**，之前 topics 失败是因为用了 `PATCH`，正确方法是 `PUT /repos/{owner}/{repo}/topics`，已成功写入 `deepseek-harness, dsh, dsh-plugin, notes, todo`。

- **2026-12-31 09:12**：用户发来 3 张界面截图，已加入仓库。
  - 截图源：本机 DSH 附件目录（按 sha256 定位），已复制为 `screenshots/01-sidebar-panel.png`（侧边栏面板，313x234）、`screenshots/02-quick-capture.png`（快速记录悬浮窗，415x304）、`screenshots/03-empty-state.png`（空状态页，723x480），均验证为 PNG。
  - 新增 `screenshots.json`（数组形式，3 条相对路径）；README「截图」一节改为嵌入这三张图。
  - 收录要求已核对：`screenshots.json` 放在 `package.json` 旁，1–8 张相对路径，不能以 `/` 开头或含 `..`；无需向 awesome-dsh-plugin 仓库提截图 PR。
  - 收录 PR 用的 YAML 已备好（等 2027-01-01 08:58 北京时间后，仓库满 1 天再提交）：
    ```yaml
    url: https://github.com/DrToNy1/dsh-fm-notebook
    name: DrToNy1/dsh-fm-notebook
    category: ui
    description:
      en: Adds a personal notebook and to-do list panel to the DeepSeek Harness sidebar, with a floating quick-capture button and tools that let the assistant record and search notes and todos.
      zh: 在 DeepSeek Harness 侧边栏中加入个人记事本与待办清单面板，带悬浮快速记录按钮，并让助手可以通过工具记录和查找记事与待办。
    ```
    目标文件：`data/plugins/DrToNy1__dsh-fm-notebook.yml`（awesome-dsh-plugin/awesome-dsh-plugin）。提交时只加这一个文件，不改 README。

- **2026-12-31 09:21**：第三版改进完成（用户 3 条需求：条目右键菜单含导出、记事本富文本、悬浮球非全屏看不到）。
  - 右键菜单：`client.js` 新增 `ContextMenu` 组件与 NotebookPage 菜单状态；记事=置顶/取消置顶、复制内容、导出、删除；待办=标记完成/未完成、复制标题、导出、删除；删除为菜单内二次确认（点一次变「确认删除」）；点击空白/Esc/滚动/resize 自动关闭。
  - 富文本：NoteEditor 改为 contentEditable 编辑器 + 工具栏（A-/A/A+、B、I、U、项目符号、编号列表）；存储保留纯文本 `content`，新增 `contentHtml`；`index.js` 新增 `sanitizeHtml` / `sanitizeStyle` 白名单（`MAX_HTML=60000`）；纯文本 PATCH 自动清空旧 `contentHtml`；导出 Markdown 走 `htmlToMarkdown`；粘贴按纯文本写入。
  - Bug1：QuickDock 新增 window resize 监听，重新 `clampPos` 并写回 localStorage，解决全屏坐标在非全屏落到窗口外的问题。
  - 校验：`node --check` 两文件通过；`.verify/smoke-host.mjs` 追加 contentHtml 断言（保留 b/font-size、剥离 script/color、纯文本更新清空 contentHtml）全部通过（SMOKE TEST PASSED）；`plugin_manager set_bundle enabled:true` → applied。
  - 未完成：需用户完全退出并重开 DSH 后验证界面（client.js 改动需重开，无 dev:web watcher）。

- **2026-12-31 09:24**：用户在 DSH 窗口确认第三版三项验证全部通过（右键菜单与导出、记事富文本工具栏、非全屏悬浮球）。第三版验收通过。

- **2026-12-31 09:29**：v0.2.1 发布成功。
  - 提交：`c02fba3` "v0.2.1"（含 client.js/index.js/smoke/PROGRESS.md/package.json），tag `v0.2.1`；随后 `6aec8af` "fix: release script pnpm path fallback"。
  - 过程：`scripts/release.mjs patch` 完成语法检查、冒烟测试、改版本号、commit/tag/push；npm publish 因本机无 npm 命令失败 → 修复脚本 pnpm 回退路径（DSH 运行时自带的 pnpm）→ `pnpm publish --no-git-checks` 成功。
  - npm：`dsh-fm-notebook@0.2.1` 上线，`dist-tags.latest = 0.2.1`（registry 生效约 2.5 分钟）。
  - GitHub Release：https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v0.2.1 ，附 `dsh-fm-notebook-0.2.1.tgz`（28,435 bytes）。

- **2026-12-31 09:41**：第四版改进完成（用户 3 条需求：悬浮球待办面板、无感自动保存、选中文字右键转待办；用户确认「按推荐来 + 保留快捷键、去掉保存按钮」）。
  - 悬浮球：QuickDock 卡片改为「快速记录 / 待办(N)」页签；待办页签列出未完成待办（可勾选完成、点标题打开对应待办、显示截止/提醒/优先级）；悬浮球加未完成数量角标；卡片高度随页签 300/330。
  - 自动保存：NoteEditor / TodoEditor 重写为 800ms 防抖自动保存（新建条目在内容非空后自动创建）；保存请求串行；切换条目/页签/关闭面板/删除前先 flush；组件卸载前 flush 兜底；Ctrl+S 保留为立即保存；保存按钮删除，底部显示「保存中…/已保存」；自动保存不弹 toast。
  - 选中转待办：记事编辑区选中文字后右键弹「转为待办」，打开表单（标题预填选中文本、可改；截止日期、提醒时间、优先级、标签），提交 POST /todos；整条「转为待办」按钮与右键共用同一表单。
  - 修改文件：仅 `client.js`（+524 / -113）；`index.js` 未改。
  - 校验：`node --check` index.js / client.js 通过；`.verify/smoke-host.mjs` 19 项全部通过（SMOKE TEST PASSED）。
  - 未完成：需用户完全退出并重开 DSH 后验证界面；第四版未发版（等用户确认后再决定是否发布 0.3.0）。

- **2026-12-31 09:44**：用户在 DSH 窗口确认第四版三项全部实现（悬浮球页签/角标、自动保存、选中文字右键转待办）。第四版验收通过，随后发布 v0.3.0。
  - 提交：`ce7397a` "v0.3.0"（client.js + package.json），tag `v0.3.0`，main 已推送。
  - npm：`dsh-fm-notebook@0.3.0` 上线；GitHub Release：https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v0.3.0 ，附 `dsh-fm-notebook-0.3.0.tgz`。
  - 脚本一次跑通（语法检查 + 19 项冒烟测试 + pnpm publish + Release + 上传安装包），无失败步骤。

- **2026-12-31 09:57**：第五版改进完成（用户确认 7 项功能：回收站、全量备份导入导出、稍后提醒、搜索增强、快速记录 #标签/!优先级、待办分组、聊天里存到记事本；导入=覆盖，回收站保留 7 天+手动清空；思维导图不做）。
  - `index.js`：删除改为软删除（`deletedAt`，7 天后自动清除）；新增 `GET /trash`、`POST /trash/restore`、`POST /trash/empty`、`GET /export`、`POST /import`（覆盖现有数据）；`/state` 只返回未删除条目；待办新增 `snoozedUntil`（updateTodo 支持，设置未来 snooze 时重置 reminded）；请求体上限提升到 8MB；agent 列表工具过滤已删除条目，删除工具提示「已移到回收站，7 天内可恢复」；GUIDANCE 同步。
  - `client.js`：侧边栏新增「回收站 / 备份 / 导入」按钮 + 回收站弹窗（列出已删除记事/待办、恢复、清空回收站二次确认）；导入先本地解析并弹「覆盖导入」确认；提醒 toast 新增「10 分钟 / 1 小时 / 明天」稍后提醒；搜索 Ctrl+K 聚焦、列表标题/摘要命中高亮、摘要自动定位命中位置、搜索包含已完成待办；待办页签新增「显示已完成待办」勾选并按 逾期/今天/未来/无日期/已完成 分组；快速记录解析 `#标签` 与 `!高/!低`（存待办时生效优先级）；新增 `conversation.chat.selection-actions` 入口「存到记事本」，选中聊天文字后一键保存为记事。
  - 校验：`node --check` 两文件通过；`.verify/smoke-host.mjs` 29 项全部通过（含软删除/回收站/恢复/清空/7 天过期/snooze/导出/覆盖导入）。
  - 未完成：待用户在 DSH 界面验证第五版（client.js 重新加载即可，无需重启）；未发版。

- **2026-12-31 10:02**：按用户要求追加「助手消息底部图标」入口：`conversation.chat.assistant-actions` 注册 `fm-notebook-save-msg`（order 30，插在 `context-jump` 之后、`dsh-connect-workbuddy-turn-credits` 之前），点击把该助手消息的正文 text 块存成记事（成功图标短暂变勾）；原「选中文字 → 悬浮胶囊 → 存到记事本」入口保留。`node --check` 通过，slot 检查确认该 occupant active。

- **2026-12-31 10:04**：用户确认「这个作为第一个比较完善的版本。发1.0.0吧。发布」→ 运行 `node scripts/release.mjs 1.0.0` 一次成功：commit 36ac7db（v1.0.0，4 文件 752 insertions/50 deletions）、tag v1.0.0 已推送、npm 已发布 dsh-fm-notebook@1.0.0、GitHub Release https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.0.0 并上传 dsh-fm-notebook-1.0.0.tgz。冒烟测试 29 项全部通过。

- **2026-12-31 10:16**：按用户要求补反馈入口与中英双语描述（用户原话：「中英双语。建议补上的全做。」）。
  - README.md：新增 `## 反馈 / Feedback`（邮箱 fy.meng@hotmail.com、GitHub Issues、Discussions，双语）；功能列表更新到 v1.0.0；文末新增 `## English`（Features / Install / Feedback）。
  - package.json：description 改双语；scripts/release.mjs：新增 `releaseBody()`，POST /releases 带上中英双语说明（以后每次发布自动带）。
  - GitHub：用 API PATCH 现有 v1.0.0 Release body（859 字符，中英双语）；PATCH 仓库开启 `has_discussions=true` 并改双语 description。
  - 提交：`6429528` "docs: bilingual README, feedback contact, bilingual release notes"，main 已推送（README.md/package.json/scripts/release.mjs，+70/-7）。
  - 注意：npm 页面上的 README 需下次发布才会更新；GitHub 页面立即生效。

- **2026-12-31 10:25**：按用户要求（「英文界面，自动跟随 DSH 界面语言，不加设置开关」）完成 i18n（第六版，未发版）：
  - `client.js`：新增 `LOCALE_NS = 'fm-notebook'`、`MESSAGES`（zh/en 各 170 键）、`activeLocale` / `translate` / `tr` / `useLocaleReload` / `syncLocale`；日期、相对时间、截止与提醒文案随语言切换（英文月份、Today/Tomorrow/Yesterday 等）；界面文案、tooltip、toast、确认弹窗、右键菜单、聊天两个入口全部改用 `tr()`；`apply()` 中 `ctx.locale.register(LOCALE_NS, MESSAGES)` 并 `ctx.locale.subscribe(syncLocale)`，`inject` 增加 `'locale'`（注册/订阅失败只 console.error，不阻塞）。
  - 校验：`node --check client.js` 通过；临时脚本 `.verify/i18n-keys.mjs` 确认 zh/en 各 170 键、代码使用 170 键、无缺失/无多余（脚本已删）；剩余 CJK 仅英文提示里的「记到记事本」、zh 日期格式、`!高/!低` 关键词（有意保留）。
  - 遗留：`index.js` 的服务端报错仍是中文（界面优先显示服务端 error）；侧边栏 label 走 `() => tr('panelLabel')`，若切换语言后侧边栏没刷新，重新打开即可。
  - 未完成：待用户在 DSH 界面验证（切换 DSH 语言中/英看界面是否跟随）；未发版。

- **2026-12-31 10:28**：用户报 bug「删除后提示已进回收站，但回收站是空的」。
  - 排查：`$DSH_HOME/fm-notebook/data.json` 里已删条目直接消失（无 `deletedAt`）；DSH 进程 09:23 启动，而 V5 的 `index.js`（软删除 + `/trash` 路由）09:54 才写入 → 运行中的 host 仍是旧版后台：客户端（热更新）是新的，会提示「已移到回收站」，但旧后台是硬删除且没有 `/trash` 接口。
  - 结论：不是代码 bug，是 host 侧未重载。需完全退出并重开 DSH（或重载插件）让新 `index.js` 生效；之前那条已被旧代码硬删除，无法找回。
  - 注意：以后改了 `index.js` 必须让用户重开 DSH 才算生效；`client.js` 改动可直接热生效。

- **2026-12-31 10:33**：用户重开 DSH 后确认「这次的删除确实到回收站了」，该 bug 关闭。英文界面（第六版）仍待用户验证，未发版。

- **2026-12-31 10:36**：用户反馈「DSH 切到英文后其他插件变英文，记事本仍中文」。
  - 排查：DSH 的 `ctx.locale.subscribe(fn)` 回调**不带参数**（`LocaleRuntime.publish` 里 `fn()` 无参）；原实现 `ctx.locale.subscribe(syncLocale)` 用参数读 snapshot，切换时 `syncLocale(undefined)` 不更新 activeLocale → 界面一直停在中文。
  - 修复：订阅回调改为每次重新 `ctx.locale.getSnapshot()` 再 `syncLocale`；给 5 个 slot 注册（`sidebar.panellist` / `main` / `shell.overlay` / `conversation.chat.selection-actions` / `conversation.chat.assistant-actions`）加 `locale: LOCALE_NS`，让框架在语言切换时重渲染。`node --check client.js` 通过。
  - 需用户刷新/重开 DSH 验证；未发版。

- **2026-12-31 10:37**：用户指出英文界面空态提示里仍夹着中文「记到记事本」→ `emptySub` 英文改为 `Ideas, next steps and to-dos can all land here. Or just ask me to save it to the notebook for you.`；`node --check` 通过。其余中文仅剩 zh 日期格式分支与 `!高/!低` 关键词解析（有意保留）。

- **2026-12-31 10:38**：用户确认英文界面没问题，要求发布新版本 → 运行 `node scripts/release.mjs 1.1.0`：冒烟测试 29 项通过，commit `4b51191` "v1.1.0"（client.js +649/-221、package.json），tag v1.1.0 已推送，npm 已发布 `dsh-fm-notebook@1.1.0`，GitHub Release https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.1.0 附 `dsh-fm-notebook-1.1.0.tgz`。刚发布时 registry `latest` 仍显示 1.0.0（传播延迟，稍后复查）。
  - 发现遗留：`locale/en.json` 的 description 里仍写着「open the 记事本 entry」；`locale/zh.json` 正常。待用户决定是否修掉发 1.1.1。

- **2026-12-31 10:39**：按用户要求修掉 `locale/en.json` 里的中文（改为 `open the Notebook entry at the bottom of the left sidebar`），运行 `node scripts/release.mjs 1.1.1`：commit `79afeae` "v1.1.1"、tag v1.1.1 已推送、npm 已发布 `dsh-fm-notebook@1.1.1`、GitHub Release https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.1.1 附 `dsh-fm-notebook-1.1.1.tgz`。刚发布时 npm `latest` 仍显示 1.0.0（传播延迟）。

- **2026-12-31 13:45**：用户报深色模式 bug（截图：主按钮「写一条记事」白底白字看不见、顶部图标白底白图标）。
  - 根因：DSH 主题里 `--dsw-alias-brand-primary` 在浅色是 `bluish-1000`（近黑），深色是 `bluish-50`（近白）；`.fn-btn.primary` 和 `.fn-brand-icon` 写死了 `color:#fff`，深色下白字叠白底。
  - 修复：`client.js` 两处 `color:#fff` 改为 `color:var(--dsw-alias-label-primary-foreground)`（浅色=白、深色=近黑，与品牌色互补）。
  - 校验：`node --check client.js` / `index.js` 通过；`.verify/smoke-host.mjs` 29 项通过（SMOKE TEST PASSED）。
  - 未发版，待用户在深色模式验证。

- **2026-12-31 13:56**：用户确认发布 → 运行 `node scripts/release.mjs 1.1.2`：语法检查通过，冒烟测试 29 项通过（SMOKE TEST PASSED），commit `4d93620` "v1.1.2"（client.js、package.json），tag v1.1.2 已推送，npm 已发布 `dsh-fm-notebook@1.1.2`，GitHub Release https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.1.2 附 `dsh-fm-notebook-1.1.2.tgz`。刚发布时 registry `latest` 仍为 1.1.1（传播延迟，稍后复查）。

- **2026-12-31 13:57**：用户反馈深色模式下主按钮（「写一条记事」/「新建记事」）白底黑字太突兀，要求「像旁边的按钮一样」→ `.fn-btn.primary` 改为与普通 `.fn-btn` 一致的中性样式：背景 `var(--dsw-alias-bg-base)`、边框 `color-mix(label-primary 26%, border-l1)`、文字 `label-primary`、`font-weight:600`；hover 用 `bg-layer-2` + 稍亮边框。`node --check client.js` 通过。未发版。

- **2026-12-31 13:59**：用户说主按钮旁那圈白色边框挺好看，要求统一旁边的按钮 → `.fn-btn` 基础边框也改为 `color-mix(label-primary 26%, border-l1)`、hover 边框 `40%`；ghost 按钮（回收站/备份/导入）保持无边框文字样式。`node --check client.js` 通过。未发版。

- **2026-12-31 14:05**：用户指出主按钮仍和旁边不一样、像有光晕；浅色模式也显得突出。截图放大测量：两按钮边框色其实一致（约 rgb(185,185,187)），差异来自主按钮上残留的 `box-shadow`（旧版 `.fn-btn.primary` 的 `0 2px 8px color-mix(brand 28%)`，热更新后旧 `<style>` 未移除，新规则又没重置 box-shadow）。
  - 修复：`.fn-btn` / `.fn-btn.primary` 及其 hover 显式加 `box-shadow:none;filter:none`；`injectStyles()` 注入前先移除所有 `style[data-dsh-plugin="fm-notebook"]` 旧样式标签。`node --check client.js` 通过。未发版。

- **2026-12-31 14:07**：用户要求发布 1.1.3 → 运行 `node scripts/release.mjs 1.1.3`：语法检查通过，冒烟测试 29 项通过（SMOKE TEST PASSED），commit `cfd6d5b` "v1.1.3"（client.js、package.json），tag v1.1.3 已推送，npm 已发布 `dsh-fm-notebook@1.1.3`，GitHub Release https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.1.3 附 `dsh-fm-notebook-1.1.3.tgz`。

- **2026-12-31 16:07**：用户要求：聊天选区加「存为待办」（助手消息底部图标不加）、记事本加「插入可编辑表格」。
  - index.js：`ALLOWED_TAGS` 增加 `TABLE/THEAD/TBODY/TR/TH/TD`；`sanitizeHtml` 对 `TH/TD` 保留 `colspan/rowspan`（1–50，数值校验）。
  - client.js：i18n 增加 `saveSelectionTodoTitle/tableLabel/tableTitle/tableRows/tableCols/tableInsert/tableEmptyCell`（zh/en）；`htmlToMarkdown` 支持 `TABLE` 转 Markdown 管道表格；新增 `TableDialog`（选行/列，默认 3×3，1–20）；`NoteEditor` 工具栏加「表格」按钮，`insertTable` 在光标处插入 `thead+tbody` 表格并把光标放进第一格，`onEditorKeyDown` 支持 Tab/Shift+Tab 跳格、末格 Tab 自动加一行；新增模块级 `convertDialog` 总线 + `ChatSelectionTodoAction`（读选区→打开 `ConvertTodoDialog`），`QuickDock` 挂载该弹窗，apply 注册 `conversation.chat.selection-actions` 第二个动作 `fm-notebook-save-todo`（order 11）。
  - `.verify/smoke-host.mjs` 加 2 项表格清洗用例；`node --check index.js/client.js` 通过；冒烟测试 31 项通过（SMOKE TEST PASSED）。未发版，待用户验证。

- **2026-12-31 16:09**：用户要求发布 → 运行 `node scripts/release.mjs 1.2.0`：语法检查通过，冒烟测试 31 项通过（SMOKE TEST PASSED），commit `160e5d3` "v1.2.0"（.verify/smoke-host.mjs、client.js、index.js、package.json），tag v1.2.0 已推送，npm 已发布 `dsh-fm-notebook@1.2.0`，GitHub Release https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.2.0 附 `dsh-fm-notebook-1.2.0.tgz`。

- **2026-12-31 22:36**：用户报 bug：记事编辑区内容写满后继续换行，文字穿过底部标签/状态栏/「转为待办」区域。原因：`.fn-editor-content` 未设滚动，内容溢出容器；`.fn-editor-content-wrap` 无 overflow 裁剪。修复：`.fn-editor-content` 改为 `flex:1;min-height:0;…;overflow-y:auto`，`.fn-editor-content-wrap` 加 `overflow:hidden`，内容超长时在编辑区内部滚动。`node --check client.js` 通过。未发版。

- **2026-12-31 22:40**：用户确认 bug 已修复，并希望字号调节更顺滑（选方案 A：滑块面板 + 微调 + 数值显示）。改动：工具栏 A-/A/A+ 三个按钮合并为「字号」按钮，点开小面板含 10–40px 滑块（1px 一档，实时预览选中文字）、A-/A+ 每次 ±1px、当前数值显示、「默认字号」重置；`savedRangeRef` 保存选区（滑块/按钮点击不丢选区），选中文字已有内联字号时直接改该 span 的 fontSize（不重复嵌套），`selectionchange` 时回读当前字号；i18n 新增 `fontSize/sizeReset/sizeValue`（zh/en）；CSS 新增 `.fn-size-wrap/.fn-size-panel/.fn-size-row/.fn-size-range/.fn-size-val/.fn-size-hint`。`node --check client.js` 通过，冒烟测试 31 项通过（SMOKE TEST PASSED）。准备发布 1.2.1。

- **2026-12-31 22:42**：用户要求改完一起发 → `node scripts/release.mjs 1.2.1`：语法检查 + 冒烟测试 31 项通过，本地 commit `50c9d14`「v1.2.1」与 tag `v1.2.1` 创建；push 时 GitHub 首次超时失败，稍后重试成功（main + tag 已推送）。补跑 npm publish（pnpm，`dsh-fm-notebook@1.2.1` 发布成功）和 GitHub Release（https://github.com/DrToNy1/dsh-fm-notebook/releases/tag/v1.2.1 ，附 `dsh-fm-notebook-1.2.1.tgz`）。

- **2027-01-01 21:50**：按用户要求把本文件纳入发布内容（换电脑维护时能拿到）。本文件已脱敏：本机路径改为 `<项目目录>` / `$DSH_HOME` / `<DSH 安装目录>` 等通用写法，移除 npm 令牌与 GitHub 令牌的存放位置描述（无令牌值）；从 `.gitignore` 移出并提交进仓库；`package.json` 的 `files` 加入 `PROGRESS.md`；`scripts/release.mjs` 每次发布自动在文末追加一条发布记录、创建 Release 时把 `PROGRESS.md` 作为附件上传并在正文加「进度 / 交接文档」链接。已给已发布的 v1.2.1 Release 补上附件和链接。

- **2027-01-02 20:46**：轻量版 Markdown 渲染（用户确认方案后实施）：
  - `client.js`：新增 `mdInline`、`mdSplitTableRow`、`mdIsTableStart`、`mdIsListLine`、`mdIsBlockStart`、`mdRenderList`、`markdownToHtml`、`looksLikeMarkdown`、`contentToHtml`、`markdownToPlain`；`NoteEditor` 的 `initialHtmlRef` 改为 `contentToHtml(note.content)`（只有 `contentHtml` 为空且内容像 Markdown 时才渲染，否则回退 `textToHtml`）；`htmlToMarkdown` 增加 `H1–H6/CODE/PRE/BLOCKQUOTE/A/HR` 导出；编辑器加 `onEditorClick` 让链接在新窗口打开；`snippetFor` 用 `markdownToPlain` 去掉列表预览里的 Markdown 符号；新增标题/段落/代码/引用/链接/分隔线 CSS。
  - `index.js`：`ALLOWED_TAGS` 增加 `H1–H6/CODE/PRE/BLOCKQUOTE/A/HR`；`ALLOWED_STYLES` 增加 `text-align`（left/center/right）；`sanitizeHtml` 对 `A` 只保留 http/https/mailto 链接并加 `target="_blank" rel="noopener noreferrer"`，无效 href 降级为 `<a>`。
  - 测试：`node --check index.js/client.js` 通过；`.verify/smoke-host.mjs` 新增 2 项（Markdown 标签保留、非法链接 href 清洗），33 项通过（SMOKE TEST PASSED）；另用临时 node 测试校验渲染输出（标题/表格对齐/嵌套列表/代码块/引用/链接/XSS 转义/图片按原样显示）。
  - 已同步到 `$DSH_HOME/profiles/desktop/node_modules/dsh-fm-notebook/`；`index.js` 改动需完全退出重开 DSH 才生效，`client.js` 重载页面即生效。未发版。

- **2027-01-02 20:52**：粘贴保留格式（用户要求）。
  - `client.js`：新增 `PASTE_ALLOWED_TAGS`、`PASTE_DROP_TAGS`、`sanitizePastedHtml(html)`（DOMParser 解析 → 白名单标签 → 丢弃 script/style/iframe/svg/form 等 → 未知标签解包保留文字 → `img` 降级为 alt 文本 → `pre` 整体转义 → 表格保留 `colspan/rowspan` → 链接仅 http/https/mailto 并加 `target/rel` → 行内样式白名单 `font-size`(pt→px 换算并限制 10–40px)、`font-weight`(bold/600–900→bold)、`font-style`(italic/oblique→italic)、`text-decoration`(underline/line-through)、`text-align`(left/center/right)）；`onEditorPaste` 改为优先读剪贴板 `text/html` 清洗后 `insertHTML`，无 HTML 或失败时回退 `text/plain` + `insertText`。
  - 校验：`node --check client.js` 通过；用无头 Edge 跑 12 项粘贴清洗用例（Word 粗体/红色/12pt→16px、mso 垃圾、表格 colspan、合法/非法链接、img alt、斜体/下划线/删除线、列表、标题字号、纯文本、嵌套未知标签、字号超限）全部通过（PASTE TEST PASSED）。`index.js` 未改，无需重启；`client.js` 刷新页面即生效。
  - 已同步到 `$DSH_HOME/profiles/desktop/node_modules/dsh-fm-notebook/`。未发版。

- **2027-01-02 21:20**：文字颜色 / 背景高亮 / 字体 / 行距（用户要求，先不发布）。
  - `index.js`：`ALLOWED_STYLES` 增加 `color`、`background-color`、`font-family`、`line-height`；新增 `ALLOWED_FONTS`（系统字体白名单）与 `normalizeColor`（#hex 3/6/8 位或 rgb/rgba 0–255）、`normalizeFontFamily`（最多 6 个、必须在白名单、含空格用单引号包裹）；`sanitizeStyle` 解码 `&quot;`/`&#39;`/`&amp;` 后校验，`line-height` 仅允许 1–3 数字或 12–80px。
  - `client.js`：新增 `TEXT_COLOR_SWATCHES`、`HIGHLIGHT_SWATCHES`、`FONT_PRESETS`（系统默认/苹方雅黑/宋体/楷体/等宽）、`LINE_HEIGHT_PRESETS`（1/1.25/1.5/1.75/2/2.5）；`NoteEditor` 增加 `stylePanel`、`styleBarRef`；新增 `styledRange`、`toggleStylePanel`、`applySpanStyle`（`styleWithCSS` + `foreColor`/`hiliteColor`/`fontName`，`font` 标签转 `span`，重置时移除对应内联样式并在 style 为空时解包）、`applyLineHeight`（作用于选区所在块级元素，无块时整体包进 `div`）；`exec` 前重置 `styleWithCSS=false`；工具栏加 A（文字颜色）、▮（背景高亮）、字体、行距四个弹出面板；`onEditorPaste`/`pasteStyle` 保留合法 `color`/`background-color`；i18n 新增对应中英文键；CSS 新增 `.fn-style-panel/.fn-swatch-grid/.fn-swatch/.fn-style-list/.fn-style-item`。
  - 验证：`node --check index.js/client.js` 通过；`.verify/smoke-host.mjs` 新增颜色/高亮/字体/行距保留与非法值清洗 2 项，共 35 项通过（SMOKE TEST PASSED）；无头 Edge 验证 `execCommand` 输出为 `<span style="color: rgb(...)">`、`background-color: rgba(...)`、`font-family: &quot;PingFang SC&quot;...`（与 host 校验兼容），粘贴清洗 10 项用例通过。
  - 已同步到 `$DSH_HOME/profiles/desktop/node_modules/dsh-fm-notebook/`。`index.js` 改动需完全退出重开 DSH 才生效，`client.js` 刷新页面即生效。未发版。

- **2027-01-02 21:23**：发布 v1.3.0（npm `dsh-fm-notebook@1.3.0`，GitHub Release）。
