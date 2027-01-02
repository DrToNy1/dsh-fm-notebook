#!/usr/bin/env node
// dsh-fm-notebook 一键发布脚本（无第三方依赖）
// 用法：
//   node scripts/release.mjs patch            # 0.2.0 → 0.2.1
//   node scripts/release.mjs minor            # 0.2.0 → 0.3.0
//   node scripts/release.mjs major            # 0.2.0 → 1.0.0
//   node scripts/release.mjs 0.3.0            # 指定版本号
//   node scripts/release.mjs patch --dry-run  # 只检查，不真发
//   --skip-npm / --skip-github 可跳过对应步骤

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const dryRun = argv.includes('--dry-run');
const skipNpm = argv.includes('--skip-npm');
const skipGithub = argv.includes('--skip-github');
const positional = argv.filter((a) => !a.startsWith('--'));
const spec = positional[0];

const pkgPath = join(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const name = pkg.name;
const repoSlug = String(pkg.repository?.url || pkg.repository || 'DrToNy1/dsh-fm-notebook')
  .replace(/^git\+/, '')
  .replace(/^https?:\/\/github\.com\//, '')
  .replace(/\.git$/, '')
  .replace(/\/$/, '');

function fail(msg) {
  console.error(`\n✗ ${msg}`);
  process.exit(1);
}
const log = (msg) => console.log(msg);

if (!spec) {
  fail('用法：node scripts/release.mjs <patch|minor|major|x.y.z> [--dry-run] [--skip-npm] [--skip-github]');
}

function nextVersion(current, input) {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-[\w.-]+)?$/.exec(current);
  if (!m) fail(`package.json 里的版本号看不懂：${current}`);
  const [maj, min, pat] = m.slice(1).map(Number);
  if (input === 'patch') return `${maj}.${min}.${pat + 1}`;
  if (input === 'minor') return `${maj}.${min + 1}.0`;
  if (input === 'major') return `${maj + 1}.0.0`;
  if (/^\d+\.\d+\.\d+$/.test(input)) return input;
  fail(`版本参数看不懂：${input}（用 patch / minor / major 或 x.y.z）`);
}

const version = nextVersion(pkg.version, spec);
const tag = `v${version}`;
log(`当前版本 ${pkg.version} → 目标版本 ${version}${dryRun ? '（演练，不真改）' : ''}`);

function releaseBody() {
  return [
    '## 中文',
    '',
    'DSH 侧边栏里的个人记事本 + 待办清单：记事（富文本）、待办（截止/提醒/优先级/标签）、悬浮快速记录、回收站、备份导入导出、搜索增强、待办分组、聊天里存到记事本；数据只存本机。',
    '',
    '安装：`dsh plugin --profile web add dsh-fm-notebook`（或在 DSH 插件市场搜索 `dsh-fm-notebook`；也可下载本 Release 的 `.tgz` 包）',
    '',
    '反馈：发邮件到 fy.meng@hotmail.com，或到 GitHub Issues / Discussions 提意见。',
    '',
    `进度 / 交接文档：[PROGRESS.md](https://github.com/${repoSlug}/blob/main/PROGRESS.md)（也作为本 Release 的附件）`,
    '',
    '## English',
    '',
    'Personal notebook and to-do list in the DSH sidebar: rich-text notes, todos with due dates / reminders / priorities / tags, floating quick capture, trash (7-day restore), backup export/import, enhanced search, todo grouping, and save-from-chat. Data stays on this machine.',
    '',
    'Install: `dsh plugin --profile web add dsh-fm-notebook` (or search `dsh-fm-notebook` in the DSH plugin marketplace; a `.tgz` is attached to this release).',
    '',
    'Feedback: email fy.meng@hotmail.com, or open an issue / discussion on GitHub: https://github.com/DrToNy1/dsh-fm-notebook/issues',
    '',
    `Progress / handover doc: [PROGRESS.md](https://github.com/${repoSlug}/blob/main/PROGRESS.md) (also attached to this release)`,
    '',
    `Version: ${version}`,
  ].join('\n');
}

// ---------- 1) 语法检查 ----------
for (const file of ['index.js', 'client.js']) {
  const r = spawnSync(process.execPath, ['--check', file], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) fail(`语法检查失败：${file}`);
}
log('✓ 语法检查通过');

// ---------- 2) 冒烟测试 ----------
if (existsSync(join(root, '.verify', 'smoke-host.mjs'))) {
  const r = spawnSync(process.execPath, ['.verify/smoke-host.mjs'], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) fail('冒烟测试失败，已停止发布');
  log('✓ 冒烟测试通过');
}

// ---------- 3) 版本是否已在 npm 上 ----------
if (!skipNpm) {
  try {
    const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
      headers: { 'user-agent': 'fm-notebook-release' },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.versions && data.versions[version]) fail(`npm 上已经有 ${name}@${version} 了，换个版本号`);
    }
  } catch (error) {
    log(`（跳过 npm 版本查询：${error.message}）`);
  }
}

if (dryRun) {
  log('演练结束：检查都通过。真正发布会改版本号、提交、打 tag、推送、npm publish、建 GitHub Release。');
  process.exit(0);
}

// ---------- 令牌（git 推送 / GitHub Release 用） ----------
function githubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  const home = process.env.DSH_HOME || join(process.env.USERPROFILE || process.env.HOME || '', '.dsh');
  try {
    const raw = readFileSync(join(home, 'fm-notebook', 'github.token'), 'utf8').trim();
    if (raw) return raw;
  } catch {
    /* 没有本地 token 文件就继续找别的来源 */
  }
  try {
    const cfg = JSON.parse(readFileSync(join(home, 'storages', 'mcp_connector.json'), 'utf8'));
    return cfg?.tables?.connections?.['github-github']?.auth?.bearerToken || '';
  } catch {
    return '';
  }
}
const token = githubToken();

// origin 是 SSH 地址时走 SSH 密钥推送；是 HTTPS 地址时才用令牌拼认证头。
function isSshRemote() {
  try {
    const r = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' });
    const url = (r.stdout || '').trim();
    return /^(git@|ssh:\/\/|git:\/\/)/.test(url);
  } catch {
    return false;
  }
}
const useSsh = isSshRemote();

// ---------- 4) 改 package.json 版本号 ----------
writeFileSync(pkgPath, `${JSON.stringify({ ...pkg, version }, null, 2)}\n`, 'utf8');
log(`✓ package.json 版本号改为 ${version}`);

// ---------- 4b) 在 PROGRESS.md 追加发布记录（随提交 / npm 包 / Release 附件一起走） ----------
const progressPath = join(root, 'PROGRESS.md');
if (existsSync(progressPath)) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const note = `- **${stamp}**：发布 ${tag}（npm \`${name}@${version}\`，GitHub Release）。`;
  const progress = readFileSync(progressPath, 'utf8');
  if (!progress.includes(note)) {
    writeFileSync(progressPath, `${progress.replace(/\s*$/, '')}\n\n${note}\n`, 'utf8');
    log('✓ PROGRESS.md 已追加发布记录');
  }
}

// ---------- 5) git 提交 / 打 tag / 推送 ----------
function git(args, useAuth = false) {
  const full = useAuth && token && !useSsh
    ? ['-c', `http.extraheader=AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`, '-c', 'credential.helper=', ...args]
    : args;
  const r = spawnSync('git', full, { cwd: root, stdio: 'inherit', env: process.env });
  return r.status === 0;
}
if (!git(['add', '-A'])) fail('git add 失败');
if (!git(['commit', '-m', tag])) fail('git commit 失败（是不是没有改动可提交？）');
if (!git(['tag', tag])) fail(`git tag ${tag} 失败`);
if (!git(['push', 'origin', 'main'], true)) fail('git push 失败，请检查网络或 GitHub 令牌权限（需要 repo 权限）');
if (!git(['push', 'origin', tag], true)) fail(`推送 tag ${tag} 失败`);
log(`✓ 已提交并推送 ${tag}`);

// ---------- 6) npm publish ----------
const npmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
const pnpmCli = join(dirname(process.execPath), '..', '..', 'pnpm', 'bin', 'pnpm.mjs');
function npmRun(args) {
  if (existsSync(npmCli)) {
    return spawnSync(process.execPath, [npmCli, ...args], { cwd: root, stdio: 'inherit' });
  }
  if (existsSync(pnpmCli)) {
    const pnpmArgs = args[0] === 'publish' ? ['publish', '--no-git-checks', ...args.slice(1)] : args;
    return spawnSync(process.execPath, [pnpmCli, ...pnpmArgs], { cwd: root, stdio: 'inherit' });
  }
  return spawnSync('npm', args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
}

if (!skipNpm) {
  const r = npmRun(['publish']);
  if (!r || r.status !== 0) fail('npm publish 失败（可能没登录、令牌失效或需要 2FA）');
  log(`✓ 已发布到 npm：${name}@${version}`);
} else {
  log('- 跳过 npm publish（--skip-npm）');
}

// ---------- 7) GitHub Release + 安装包 ----------
if (!skipGithub) {
  if (!token) {
    log('- 没找到 GitHub 令牌，跳过创建 Release。可设环境变量 GITHUB_TOKEN 后重跑，或到 GitHub 网页手动建。');
  } else {
    const headers = {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'fm-notebook-release',
    };
    const rel = await fetch(`https://api.github.com/repos/${repoSlug}/releases`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ tag_name: tag, name: tag, body: releaseBody(), draft: false, prerelease: false }),
    });
    if (!rel.ok) {
      console.warn(`⚠ 创建 Release 失败（${rel.status}）：${(await rel.text()).slice(0, 200)}`);
    } else {
      const data = await rel.json();
      log(`✓ Release 已创建：${data.html_url}`);
      const tmp = join(tmpdir(), `fm-notebook-pack-${Date.now()}`);
      mkdirSync(tmp, { recursive: true });
      const pack = npmRun(['pack', '--pack-destination', tmp]);
      const tgzName = `${name}-${version}.tgz`;
      const tgzPath = join(tmp, tgzName);
      if (pack.status === 0 && existsSync(tgzPath)) {
        const uploadUrl = `${data.upload_url.replace(/\{.*\}$/, '')}?name=${encodeURIComponent(tgzName)}`;
        const up = await fetch(uploadUrl, {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/gzip' },
          body: readFileSync(tgzPath),
        });
        if (up.ok) log(`✓ 安装包已上传：${(await up.json()).browser_download_url}`);
        else console.warn(`⚠ 上传安装包失败（${up.status}）`);
      } else {
        console.warn('⚠ npm pack 失败，Release 已创建但没有附安装包');
      }
      const progressFile = join(root, 'PROGRESS.md');
      if (existsSync(progressFile)) {
        const progressUploadUrl = `${data.upload_url.replace(/\{.*\}$/, '')}?name=${encodeURIComponent('PROGRESS.md')}`;
        const progressUp = await fetch(progressUploadUrl, {
          method: 'POST',
          headers: { ...headers, 'content-type': 'text/markdown' },
          body: readFileSync(progressFile),
        });
        if (progressUp.ok) log(`✓ 进度文档已上传：${(await progressUp.json()).browser_download_url}`);
        else console.warn(`⚠ 上传进度文档失败（${progressUp.status}）`);
      }
      rmSync(tmp, { recursive: true, force: true });
    }
  }
} else {
  log('- 跳过 GitHub Release（--skip-github）');
}

log(`\n完成：${name}@${version}（tag ${tag}）。别忘了在 PROGRESS.md 追加一条发布记录。`);
