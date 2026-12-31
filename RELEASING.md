# 发布新版本（RELEASING）

写给维护者：不需要编程背景，照着做就行。

## 最省事的做法

对助手说一句：**「给 dsh-fm-notebook 发新版本，改动是 XXX」**，剩下的由助手执行。

或者自己在项目目录跑一条命令（需要 Node 22+）：

```bash
node scripts/release.mjs patch              # 0.2.0 → 0.2.1，修小毛病
node scripts/release.mjs minor              # 0.2.0 → 0.3.0，加了功能
node scripts/release.mjs major              # 0.2.0 → 1.0.0，大改版
node scripts/release.mjs 0.3.0              # 直接指定版本号
node scripts/release.mjs patch --dry-run    # 只做检查，不真发
node scripts/release.mjs patch --skip-npm   # 只发 GitHub，不发 npm
node scripts/release.mjs patch --skip-github # 只发 npm，不发 GitHub
```

脚本会自动做完这些：

1. 语法检查 `index.js`、`client.js`
2. 跑 `.verify/smoke-host.mjs` 冒烟测试
3. 检查这个版本号在 npm 上是否已存在（存在就停下）
4. 改 `package.json` 的 `version`
5. `git add` → `git commit -m "vX.Y.Z"` → `git tag vX.Y.Z` → 推送 main 和 tag
6. `npm publish`
7. 在 GitHub 建 Release，并把 `npm pack` 出来的 `.tgz` 安装包传上去

任何一步失败都会停下并说明原因。

## 版本号怎么选

- **patch**（0.2.0 → 0.2.1）：修 bug、小改动
- **minor**（0.2.0 → 0.3.0）：加新功能
- **major**（0.2.0 → 1.0.0）：大改版 / 不兼容改动

同一个版本号不能发两次（脚本会拦住）。

## 需要哪些登录和权限

- **npm**：本机 `~/.npmrc` 里存着 `fm.tony` 的令牌（发布用）。失效了就去 npm 网站重新生成一个带 Publish 权限的令牌。
- **GitHub**：脚本按顺序找 `GITHUB_TOKEN` 环境变量 → `GH_TOKEN` → 本机 `D:\dsh-home\storages\mcp_connector.json` 里 DSH GitHub 连接器的令牌。需要 `repo` 权限（classic token）或 Fine-grained 的 Contents / Administration 写权限。
- git 推送用的是同一个 GitHub 令牌，不用另外设置。

## 发布之后

- 别人装最新版：`dsh plugin --profile <你的 profile> add dsh-fm-notebook`（默认装最新）。
- npm 的**搜索**里出现新版本可能要等最多 24 小时，但按名字安装是立刻生效的，不算失败。
- 在 `PROGRESS.md` 里追加一条带日期的发布记录（脚本不会自动改它）。
- 仓库被插件市场收录后，市场一般会自动跟随 npm 最新版；如果还没收录，按 `awesome-dsh-plugin` 的指南提 PR。

## 手动发布（不用脚本时）

1. 改 `package.json` 的 `version`
2. `node --check index.js`、`node --check client.js`、`node .verify/smoke-host.mjs`
3. `git add -A` → `git commit -m "vX.Y.Z"` → `git tag vX.Y.Z` → `git push origin main --tags`
4. `npm publish`
5. GitHub 网页 → Releases → Draft a new release → 选 tag → Publish

## 常见问题

- `npm publish` 报 401 / 403：令牌失效或权限不够 → 重新生成带 Publish 权限的令牌，更新 `~/.npmrc`。
- `npm publish` 报 EOTP / 要 2FA：用带 bypass 2FA 的 granular token，或加 `--otp 验证码`。
- `git push` 报 Authentication failed：GitHub 令牌没有 `repo` 权限，或网络问题。
- 别人从 GitHub 直装时报 `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`：改用 npm 安装，或用 Release 里的 `.tgz`。
- 脚本说版本已存在：换个版本号。
