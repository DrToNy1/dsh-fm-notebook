/**
 * dsh-fm-notebook — Host half.
 *
 * A small personal notebook + to-do list stored in $DSH_HOME/fm-notebook/data.json.
 * No timers, no network: it only exposes local web routes and agent tools.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export const name = 'fm-notebook';
export const inject = ['webServer', 'tools', 'systemPrompt'];

const API_PREFIX = '/api/fm-notebook';
const SCHEMA_VERSION = 1;
const MAX_CONTENT = 20000;
const MAX_HTML = 60000;
const MAX_TITLE = 200;
const MAX_NOTE = 4000;
const MAX_TAGS = 20;
const SECTION_ORDER = 202;
const TRASH_TTL = 7 * 24 * 60 * 60 * 1000;

const GUIDANCE = `## 个人记事本 (fm-notebook)
用户的个人记事本和待办清单保存在本机。当用户说「记一下 / 记到记事本 / 帮我记 / 记个待办 / 加个待办 / 提醒我」或要求把灵感、下一步计划、待办事项保存下来时，使用 notebook_* 工具：
- 记事：notebook_note_add；待办：notebook_todo_add（可带 dueAt 截止时间、remindAt 提醒时间，毫秒时间戳或 ISO 时间；priority 为 low / normal / high；tags 为标签数组）。
- 用户说「到点提醒我 / 提醒我几点做某事」时，把提醒时间填进 remindAt；提醒到点会在 DSH 窗口里弹提示。
- 用户问「记事本里有什么 / 我的待办 / 帮我找找」时，先用 notebook_note_list 或 notebook_todo_list 查询再回答。
- 修改或完成某条时，先用列表工具拿到 id，再调用 notebook_note_update / notebook_todo_update / notebook_note_delete / notebook_todo_delete。
- 删除的记事/待办会进回收站并保留 7 天；用户要找回时，在记事本面板的「回收站」里恢复。
- 保存或修改后，简要告诉用户存了什么；不要保存寒暄、系统提示、密码等敏感信息。`;

/* ------------------------------------------------------------------ */
/* storage                                                             */
/* ------------------------------------------------------------------ */

function dataDir() {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(home, 'fm-notebook');
}

function dataFile() {
  return join(dataDir(), 'data.json');
}

function emptyState() {
  return { schemaVersion: SCHEMA_VERSION, notes: [], todos: [] };
}

function asString(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function asTags(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    const tag = asString(item, 24).trim();
    if (tag && !out.includes(tag)) out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

function asTime(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

const ALLOWED_TAGS = new Set([
  'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'BR', 'DIV', 'P', 'SPAN', 'UL', 'OL', 'LI',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'CODE', 'PRE', 'BLOCKQUOTE', 'A', 'HR',
]);
const ALLOWED_STYLES = new Set([
  'font-size', 'font-weight', 'font-style', 'text-decoration', 'text-align',
  'color', 'background-color', 'font-family', 'line-height',
]);
const ALLOWED_FONTS = new Set([
  'system-ui', '-apple-system', 'blinkmacsystemfont', 'pingfang sc', 'hiragino sans gb', 'heiti sc', 'songti sc',
  'kaiti sc', 'fangsong', 'microsoft yahei', 'simsun', 'simhei', 'noto sans sc', 'source han sans sc',
  'serif', 'sans-serif', 'monospace', 'georgia', 'times new roman', 'courier new', 'consolas', 'menlo',
]);

function normalizeColor(value) {
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(value)) return value;
  const match = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(0|1|0?\.\d+)\s*)?\)$/.exec(value);
  if (match && [match[1], match[2], match[3]].every((n) => Number(n) <= 255)) return value;
  return '';
}

function normalizeFontFamily(value) {
  const families = value.split(',').map((item) => item.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  if (!families.length || families.length > 6) return '';
  if (!families.every((item) => ALLOWED_FONTS.has(item))) return '';
  return families.map((item) => (/^[a-z0-9-]+$/.test(item) ? item : `'${item.replace(/'/g, '')}'`)).join(',');
}

function sanitizeStyle(style) {
  const out = [];
  const text = String(style || '')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
  for (const part of text.split(';')) {
    const index = part.indexOf(':');
    if (index < 0) continue;
    const prop = part.slice(0, index).trim().toLowerCase();
    const value = part.slice(index + 1).trim().toLowerCase();
    if (!ALLOWED_STYLES.has(prop)) continue;
    if (prop === 'font-size') {
      if (!/^\d{1,2}(\.\d+)?px$/.test(value)) continue;
      const px = Number.parseFloat(value);
      if (px < 10 || px > 40) continue;
      out.push(`${prop}:${value}`);
    } else if (prop === 'font-weight') {
      if (!/^(normal|bold|[1-9]00)$/.test(value)) continue;
      out.push(`${prop}:${value}`);
    } else if (prop === 'font-style') {
      if (!/^(normal|italic)$/.test(value)) continue;
      out.push(`${prop}:${value}`);
    } else if (prop === 'text-align') {
      if (!/^(left|center|right)$/.test(value)) continue;
      out.push(`${prop}:${value}`);
    } else if (prop === 'color' || prop === 'background-color') {
      const color = normalizeColor(value);
      if (!color) continue;
      out.push(`${prop}:${color}`);
    } else if (prop === 'font-family') {
      const family = normalizeFontFamily(value);
      if (!family) continue;
      out.push(`${prop}:${family}`);
    } else if (prop === 'line-height') {
      if (/^\d(\.\d{1,2})?$/.test(value)) {
        const n = Number(value);
        if (n >= 1 && n <= 3) out.push(`${prop}:${value}`);
      } else if (/^\d{2,3}px$/.test(value)) {
        const px = Number.parseFloat(value);
        if (px >= 12 && px <= 80) out.push(`${prop}:${value}`);
      }
    } else {
      if (!/^(underline|line-through|none)$/.test(value)) continue;
      out.push(`${prop}:${value}`);
    }
  }
  return out.join(';');
}

function sanitizeHtml(input) {
  if (typeof input !== 'string' || !input) return '';
  let html = input.slice(0, MAX_HTML);
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<\s*(script|style|iframe|object|embed|link|meta|svg|math|template|noscript)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  html = html.replace(/<\s*\/?\s*(script|style|iframe|object|embed|link|meta|svg|math|template|noscript)[^>]*>/gi, '');
  html = html.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g, (match, tag, attrs) => {
    const name = tag.toUpperCase();
    if (!ALLOWED_TAGS.has(name)) return '';
    if (match.startsWith('</')) return `</${name.toLowerCase()}>`;
    if (name === 'BR') return '<br>';
    if (name === 'HR') return '<hr>';
    const styleMatch = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs || '');
    const style = styleMatch ? sanitizeStyle(styleMatch[1] ?? styleMatch[2]) : '';
    let extra = '';
    if (name === 'TH' || name === 'TD') {
      for (const attr of ['colspan', 'rowspan']) {
        const attrMatch = new RegExp(`\\b${attr}\\s*=\\s*(?:"(\\d{1,3})"|'(\\d{1,3})')`, 'i').exec(attrs || '');
        if (!attrMatch) continue;
        const count = Number(attrMatch[1] ?? attrMatch[2]);
        if (count >= 1 && count <= 50) extra += ` ${attr}="${count}"`;
      }
    }
    if (name === 'A') {
      const hrefMatch = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs || '');
      const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2]).trim() : '';
      if (!/^(https?:\/\/|mailto:)/i.test(href)) return '<a>';
      extra += ` href="${href}" target="_blank" rel="noopener noreferrer"`;
    }
    return style ? `<${name.toLowerCase()}${extra} style="${style}">` : `<${name.toLowerCase()}${extra}>`;
  });
  return html.trim();
}

function normalizeNote(raw) {
  const now = Date.now();
  const createdAt = Number.isFinite(raw?.createdAt) ? raw.createdAt : now;
  return {
    id: typeof raw?.id === 'string' && raw.id ? raw.id : randomUUID(),
    title: asString(raw?.title, MAX_TITLE),
    content: asString(raw?.content, MAX_CONTENT),
    contentHtml: sanitizeHtml(raw?.contentHtml),
    tags: asTags(raw?.tags),
    pinned: !!raw?.pinned,
    createdAt,
    updatedAt: Number.isFinite(raw?.updatedAt) ? raw.updatedAt : createdAt,
    source: raw?.source === 'agent' ? 'agent' : 'user',
    deletedAt: Number.isFinite(raw?.deletedAt) ? raw.deletedAt : null,
  };
}

function normalizeTodo(raw) {
  const now = Date.now();
  const createdAt = Number.isFinite(raw?.createdAt) ? raw.createdAt : now;
  const done = !!raw?.done;
  const priority = raw?.priority === 'high' || raw?.priority === 'low' ? raw.priority : 'normal';
  return {
    id: typeof raw?.id === 'string' && raw.id ? raw.id : randomUUID(),
    title: asString(raw?.title, MAX_TITLE),
    note: asString(raw?.note, MAX_NOTE),
    done,
    dueAt: asTime(raw?.dueAt),
    remindAt: asTime(raw?.remindAt),
    reminded: !!raw?.reminded,
    snoozedUntil: asTime(raw?.snoozedUntil),
    priority,
    tags: asTags(raw?.tags),
    createdAt,
    updatedAt: Number.isFinite(raw?.updatedAt) ? raw.updatedAt : createdAt,
    completedAt: done ? (Number.isFinite(raw?.completedAt) ? raw.completedAt : createdAt) : null,
    source: raw?.source === 'agent' ? 'agent' : 'user',
    deletedAt: Number.isFinite(raw?.deletedAt) ? raw.deletedAt : null,
  };
}

function purgeExpired(state) {
  const cutoff = Date.now() - TRASH_TTL;
  state.notes = state.notes.filter((item) => !item.deletedAt || item.deletedAt > cutoff);
  state.todos = state.todos.filter((item) => !item.deletedAt || item.deletedAt > cutoff);
  return state;
}

function activeNotes(state) {
  return state.notes.filter((item) => !item.deletedAt);
}

function activeTodos(state) {
  return state.todos.filter((item) => !item.deletedAt);
}

function normalizeState(raw) {
  const state = emptyState();
  if (raw && Array.isArray(raw.notes)) state.notes = raw.notes.map(normalizeNote);
  if (raw && Array.isArray(raw.todos)) state.todos = raw.todos.map(normalizeTodo);
  return purgeExpired(state);
}

function loadState() {
  const file = dataFile();
  try {
    if (!existsSync(file)) return emptyState();
    return normalizeState(JSON.parse(readFileSync(file, 'utf8')));
  } catch (error) {
    try {
      if (existsSync(file)) renameSync(file, `${file}.corrupt-${Date.now()}`);
    } catch {
      /* ignore */
    }
    console.error('[dsh-fm-notebook] data file unreadable, starting empty:', error?.message || error);
    return emptyState();
  }
}

function saveState(state) {
  mkdirSync(dataDir(), { recursive: true });
  const file = dataFile();
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  renameSync(tmp, file);
}

function mutate(fn) {
  const state = loadState();
  const result = fn(state);
  state.schemaVersion = SCHEMA_VERSION;
  saveState(state);
  return result;
}

/* ------------------------------------------------------------------ */
/* notes                                                               */
/* ------------------------------------------------------------------ */

function createNote(input, source = 'user') {
  const content = asString(input?.content, MAX_CONTENT).trim();
  if (!content) throw new Error('内容不能为空');
  const now = Date.now();
  const note = normalizeNote({
    id: randomUUID(),
    title: asString(input?.title, MAX_TITLE).trim(),
    content,
    contentHtml: sanitizeHtml(input?.contentHtml),
    tags: asTags(input?.tags),
    pinned: !!input?.pinned,
    createdAt: now,
    updatedAt: now,
    source,
  });
  mutate((state) => {
    state.notes.unshift(note);
  });
  return note;
}

function updateNote(id, patch) {
  let updated = null;
  mutate((state) => {
    const index = state.notes.findIndex((item) => item.id === id && !item.deletedAt);
    if (index < 0) throw new Error('找不到这条记事');
    const next = { ...state.notes[index] };
    if (patch?.title !== undefined) next.title = asString(patch.title, MAX_TITLE).trim();
    if (patch?.content !== undefined) {
      const content = asString(patch.content, MAX_CONTENT).trim();
      if (!content) throw new Error('内容不能为空');
      next.content = content;
      if (patch?.contentHtml === undefined) next.contentHtml = '';
    }
    if (patch?.contentHtml !== undefined) next.contentHtml = sanitizeHtml(patch.contentHtml);
    if (patch?.tags !== undefined) next.tags = asTags(patch.tags);
    if (patch?.pinned !== undefined) next.pinned = !!patch.pinned;
    next.updatedAt = Date.now();
    state.notes[index] = next;
    updated = next;
  });
  return updated;
}

function deleteNote(id) {
  mutate((state) => {
    const item = state.notes.find((entry) => entry.id === id && !entry.deletedAt);
    if (!item) throw new Error('找不到这条记事');
    item.deletedAt = Date.now();
    item.updatedAt = item.deletedAt;
  });
}

/* ------------------------------------------------------------------ */
/* todos                                                               */
/* ------------------------------------------------------------------ */

function createTodo(input, source = 'user') {
  const title = asString(input?.title, MAX_TITLE).trim();
  if (!title) throw new Error('标题不能为空');
  const now = Date.now();
  const todo = normalizeTodo({
    id: randomUUID(),
    title,
    note: asString(input?.note, MAX_NOTE).trim(),
    done: false,
    dueAt: asTime(input?.dueAt),
    remindAt: asTime(input?.remindAt),
    reminded: false,
    priority: input?.priority,
    tags: asTags(input?.tags),
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    source,
  });
  mutate((state) => {
    state.todos.unshift(todo);
  });
  return todo;
}

function updateTodo(id, patch) {
  let updated = null;
  mutate((state) => {
    const index = state.todos.findIndex((item) => item.id === id && !item.deletedAt);
    if (index < 0) throw new Error('找不到这条待办');
    const next = { ...state.todos[index] };
    if (patch?.title !== undefined) {
      const title = asString(patch.title, MAX_TITLE).trim();
      if (!title) throw new Error('标题不能为空');
      next.title = title;
    }
    if (patch?.note !== undefined) next.note = asString(patch.note, MAX_NOTE).trim();
    if (patch?.dueAt !== undefined) next.dueAt = asTime(patch.dueAt);
    if (patch?.remindAt !== undefined) {
      const remindAt = asTime(patch.remindAt);
      if (remindAt !== next.remindAt) {
        next.reminded = false;
        next.snoozedUntil = null;
      }
      next.remindAt = remindAt;
    }
    if (patch?.reminded !== undefined) next.reminded = !!patch.reminded;
    if (patch?.snoozedUntil !== undefined) {
      const snoozedUntil = asTime(patch.snoozedUntil);
      next.snoozedUntil = snoozedUntil;
      if (snoozedUntil && snoozedUntil > Date.now()) next.reminded = false;
    }
    if (patch?.tags !== undefined) next.tags = asTags(patch.tags);
    if (patch?.priority !== undefined) {
      next.priority = patch.priority === 'high' || patch.priority === 'low' ? patch.priority : 'normal';
    }
    if (patch?.done !== undefined) {
      const done = !!patch.done;
      if (done !== next.done) {
        next.done = done;
        next.completedAt = done ? Date.now() : null;
      }
    }
    next.updatedAt = Date.now();
    state.todos[index] = next;
    updated = next;
  });
  return updated;
}

function deleteTodo(id) {
  mutate((state) => {
    const item = state.todos.find((entry) => entry.id === id && !entry.deletedAt);
    if (!item) throw new Error('找不到这条待办');
    item.deletedAt = Date.now();
    item.updatedAt = item.deletedAt;
  });
}

/* ------------------------------------------------------------------ */
/* trash + backup                                                      */
/* ------------------------------------------------------------------ */

function restoreNote(id) {
  let restored = null;
  mutate((state) => {
    const item = state.notes.find((entry) => entry.id === id && entry.deletedAt);
    if (!item) throw new Error('回收站里找不到这条记事');
    item.deletedAt = null;
    item.updatedAt = Date.now();
    restored = item;
  });
  return restored;
}

function restoreTodo(id) {
  let restored = null;
  mutate((state) => {
    const item = state.todos.find((entry) => entry.id === id && entry.deletedAt);
    if (!item) throw new Error('回收站里找不到这条待办');
    item.deletedAt = null;
    item.updatedAt = Date.now();
    restored = item;
  });
  return restored;
}

function emptyTrash() {
  let removed = 0;
  mutate((state) => {
    const before = state.notes.length + state.todos.length;
    state.notes = state.notes.filter((item) => !item.deletedAt);
    state.todos = state.todos.filter((item) => !item.deletedAt);
    removed = before - state.notes.length - state.todos.length;
  });
  return removed;
}

function trashList() {
  const state = loadState();
  const byDeleted = (a, b) => (b.deletedAt || 0) - (a.deletedAt || 0);
  return {
    notes: state.notes.filter((item) => item.deletedAt).sort(byDeleted),
    todos: state.todos.filter((item) => item.deletedAt).sort(byDeleted),
  };
}

function exportAll() {
  const state = loadState();
  return { schemaVersion: SCHEMA_VERSION, exportedAt: Date.now(), notes: state.notes, todos: state.todos };
}

function importAll(input) {
  const raw = input && typeof input === 'object' ? input : null;
  if (!raw || (!Array.isArray(raw.notes) && !Array.isArray(raw.todos))) throw new Error('导入文件格式不正确');
  const next = normalizeState({
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    todos: Array.isArray(raw.todos) ? raw.todos : [],
  });
  mutate((state) => {
    state.notes = next.notes;
    state.todos = next.todos;
  });
  return { notes: activeNotes(next).length, todos: activeTodos(next).length };
}

/* ------------------------------------------------------------------ */
/* web routes                                                          */
/* ------------------------------------------------------------------ */

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8 * 1024 * 1024) throw new Error('请求内容过大');
    chunks.push(chunk);
  }
  if (size === 0) return {};
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('请求格式不正确');
  }
}

async function handle(req, res) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    if (!pathname.startsWith(API_PREFIX)) return json(res, 404, { error: '没有这个接口' });
    let rest = pathname.slice(API_PREFIX.length) || '/';
    if (rest.length > 1) rest = rest.replace(/\/+$/, '');
    const method = (req.method || 'GET').toUpperCase();

    if (rest === '/state' && method === 'GET') {
      const state = loadState();
      return json(res, 200, { schemaVersion: state.schemaVersion, notes: activeNotes(state), todos: activeTodos(state) });
    }
    if (rest === '/trash' && method === 'GET') return json(res, 200, trashList());
    if (rest === '/trash/restore' && method === 'POST') {
      const body = await readBody(req);
      const id = String(body?.id || '');
      if (body?.kind === 'todo') restoreTodo(id);
      else restoreNote(id);
      return json(res, 200, { ok: true });
    }
    if (rest === '/trash/empty' && method === 'POST') return json(res, 200, { ok: true, removed: emptyTrash() });
    if (rest === '/export' && method === 'GET') return json(res, 200, exportAll());
    if (rest === '/import' && method === 'POST') {
      const body = await readBody(req);
      return json(res, 200, { ok: true, ...importAll(body) });
    }

    if (rest === '/notes' && method === 'POST') {
      const body = await readBody(req);
      return json(res, 200, { note: createNote(body, 'user') });
    }
    let match = /^\/notes\/([^/]+)$/.exec(rest);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (method === 'PATCH' || method === 'PUT') {
        const body = await readBody(req);
        return json(res, 200, { note: updateNote(id, body) });
      }
      if (method === 'DELETE') {
        deleteNote(id);
        return json(res, 200, { ok: true });
      }
    }

    if (rest === '/todos' && method === 'POST') {
      const body = await readBody(req);
      return json(res, 200, { todo: createTodo(body, 'user') });
    }
    match = /^\/todos\/([^/]+)$/.exec(rest);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (method === 'PATCH' || method === 'PUT') {
        const body = await readBody(req);
        return json(res, 200, { todo: updateTodo(id, body) });
      }
      if (method === 'DELETE') {
        deleteTodo(id);
        return json(res, 200, { ok: true });
      }
    }

    return json(res, 404, { error: '没有这个接口' });
  } catch (error) {
    const message = String(error?.message || error || '请求失败');
    const status = /找不到/.test(message) ? 404 : 400;
    try {
      json(res, status, { error: message });
    } catch {
      /* ignore */
    }
  }
}

/* ------------------------------------------------------------------ */
/* agent tools                                                         */
/* ------------------------------------------------------------------ */

function textRender(_args, value) {
  return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }];
}

const STRING_OUT = { schema: { type: 'string' }, render: textRender };

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

function fmtTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function firstLine(text) {
  const line = String(text || '').split('\n').find((item) => item.trim().length > 0) || '';
  return line.trim();
}

function noteLabel(note) {
  const title = (note.title || '').trim();
  if (title) return title;
  const line = firstLine(note.content);
  return line ? (line.length > 40 ? `${line.slice(0, 40)}…` : line) : '无标题记事';
}

function renderNotes(notes) {
  if (!notes.length) return '记事本里还没有记事。';
  return notes
    .map((note) => {
      const tags = note.tags.length ? ` #${note.tags.join(' #')}` : '';
      const snippet = (note.content || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      return `- [${note.id}] ${noteLabel(note)}${tags}（${fmtTime(note.updatedAt)}）\n  ${snippet}`;
    })
    .join('\n');
}

function renderTodos(todos) {
  if (!todos.length) return '没有符合条件的待办。';
  return todos
    .map((todo) => {
      const box = todo.done ? '[x]' : '[ ]';
      const due = todo.dueAt ? ` 截止 ${fmtTime(todo.dueAt)}` : '';
      const remind = todo.remindAt ? ` 提醒 ${fmtTime(todo.remindAt)}${todo.reminded ? '（已提醒）' : ''}` : '';
      const priority = todo.priority === 'high' ? ' 优先级高' : todo.priority === 'low' ? ' 优先级低' : '';
      const tags = todo.tags && todo.tags.length ? ` #${todo.tags.join(' #')}` : '';
      const note = todo.note ? `\n  ${todo.note.replace(/\s+/g, ' ').trim().slice(0, 120)}` : '';
      return `- ${box} [${todo.id}] ${todo.title || '未命名待办'}${due}${remind}${priority}${tags}${note}`;
    })
    .join('\n');
}

function makeTools() {
  return [
    {
      name: 'notebook_note_add',
      description:
        'Save a note (idea, plan, information) into the user\'s personal notebook. Use when the user asks to remember/record something, or wants to capture an inspiration or next step from the conversation.',
      parameters: {
        type: 'object',
        properties: {
          content: { type: 'string', description: 'Note body (required).' },
          title: { type: 'string', description: 'Optional short title.' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags.' },
        },
        required: ['content'],
      },
      output: STRING_OUT,
      execute(args) {
        const note = createNote(args || {}, 'agent');
        return `已保存记事 ${note.id}：${noteLabel(note)}`;
      },
    },
    {
      name: 'notebook_note_list',
      description: 'List or search the user\'s personal notebook notes. Use before answering questions about what the user wrote down.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Optional keyword filter.' },
          tag: { type: 'string', description: 'Optional tag filter.' },
          limit: { type: 'number', description: 'Maximum number of notes to return (default 20).' },
        },
      },
      output: STRING_OUT,
      execute(args) {
        const input = args || {};
        const q = typeof input.query === 'string' ? input.query.trim().toLowerCase() : '';
        const tag = typeof input.tag === 'string' ? input.tag.trim() : '';
        const limit = Number.isFinite(input.limit) ? Math.min(Math.max(1, Math.floor(input.limit)), 100) : 20;
        let notes = activeNotes(loadState()).sort((a, b) => b.updatedAt - a.updatedAt);
        if (tag) notes = notes.filter((note) => note.tags.includes(tag));
        if (q) notes = notes.filter((note) => `${note.title}\n${note.content}\n${note.tags.join(' ')}`.toLowerCase().includes(q));
        return renderNotes(notes.slice(0, limit));
      },
    },
    {
      name: 'notebook_note_update',
      description: 'Update an existing notebook note (title, content, tags, pinned). Use notebook_note_list first to get the id.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Note id.' },
          title: { type: 'string' },
          content: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          pinned: { type: 'boolean' },
        },
        required: ['id'],
      },
      output: STRING_OUT,
      execute(args) {
        const input = args || {};
        const note = updateNote(String(input.id || ''), input);
        return `已更新记事 ${note.id}：${noteLabel(note)}`;
      },
    },
    {
      name: 'notebook_note_delete',
      description: 'Delete a notebook note by id. Only use when the user explicitly asks to delete it.',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Note id.' } },
        required: ['id'],
      },
      output: STRING_OUT,
      execute(args) {
        const id = String((args || {}).id || '');
        deleteNote(id);
        return `已删除记事 ${id}（已移到回收站，7 天内可恢复）`;
      },
    },
    {
      name: 'notebook_todo_add',
      description:
        'Add a to-do item to the user\'s personal to-do list. Use when the user asks to record a next step, a task or a reminder to do something.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'To-do title (required).' },
          note: { type: 'string', description: 'Optional details.' },
          dueAt: { type: 'string', description: 'Optional due time: ISO 8601 date/time or millisecond timestamp.' },
          remindAt: { type: 'string', description: 'Optional reminder time: ISO 8601 date/time or millisecond timestamp. The DSH window shows an in-app reminder when it arrives.' },
          priority: { type: 'string', enum: ['low', 'normal', 'high'], description: 'Optional priority.' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags.' },
        },
        required: ['title'],
      },
      output: STRING_OUT,
      execute(args) {
        const todo = createTodo(args || {}, 'agent');
        return `已添加待办 ${todo.id}：${todo.title}`;
      },
    },
    {
      name: 'notebook_todo_list',
      description: 'List or search the user\'s personal to-do items. Use before answering questions about what is pending.',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['open', 'done', 'all'], description: 'Filter by status (default open).' },
          query: { type: 'string', description: 'Optional keyword filter.' },
          limit: { type: 'number', description: 'Maximum number of items to return (default 30).' },
        },
      },
      output: STRING_OUT,
      execute(args) {
        const input = args || {};
        const status = input.status === 'done' || input.status === 'all' ? input.status : 'open';
        const q = typeof input.query === 'string' ? input.query.trim().toLowerCase() : '';
        const limit = Number.isFinite(input.limit) ? Math.min(Math.max(1, Math.floor(input.limit)), 100) : 30;
        let todos = activeTodos(loadState()).sort((a, b) => b.createdAt - a.createdAt);
        if (status === 'open') todos = todos.filter((todo) => !todo.done);
        if (status === 'done') todos = todos.filter((todo) => todo.done);
        if (q) todos = todos.filter((todo) => `${todo.title}\n${todo.note}`.toLowerCase().includes(q));
        return renderTodos(todos.slice(0, limit));
      },
    },
    {
      name: 'notebook_todo_update',
      description: 'Update or complete a to-do item (title, note, done, dueAt, remindAt, priority, tags). Use notebook_todo_list first to get the id.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'To-do id.' },
          title: { type: 'string' },
          note: { type: 'string' },
          done: { type: 'boolean' },
          dueAt: { type: 'string', description: 'ISO 8601 date/time, millisecond timestamp, or empty string to clear.' },
          remindAt: { type: 'string', description: 'ISO 8601 date/time, millisecond timestamp, or empty string to clear.' },
          priority: { type: 'string', enum: ['low', 'normal', 'high'] },
          tags: { type: 'array', items: { type: 'string' } },
        },
        required: ['id'],
      },
      output: STRING_OUT,
      execute(args) {
        const input = args || {};
        const todo = updateTodo(String(input.id || ''), input);
        return `已更新待办 ${todo.id}：${todo.title}`;
      },
    },
    {
      name: 'notebook_todo_delete',
      description: 'Delete a to-do item by id. Only use when the user explicitly asks to delete it.',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string', description: 'To-do id.' } },
        required: ['id'],
      },
      output: STRING_OUT,
      execute(args) {
        const id = String((args || {}).id || '');
        deleteTodo(id);
        return `已删除待办 ${id}（已移到回收站，7 天内可恢复）`;
      },
    },
  ];
}

/* ------------------------------------------------------------------ */
/* plugin entry                                                        */
/* ------------------------------------------------------------------ */

export function apply(ctx) {
  ctx.effect(() => {
    const dispose = ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      handler: handle,
    });
    return () => {
      try {
        dispose();
      } catch {
        /* ignore */
      }
    };
  }, 'fm-notebook: routes');

  ctx.effect(() => {
    const disposers = makeTools().map((tool) => ctx.tools.register(tool));
    return () => {
      for (const dispose of disposers) {
        try {
          dispose();
        } catch {
          /* ignore */
        }
      }
    };
  }, 'fm-notebook: tools');

  if (ctx.systemPrompt !== undefined) {
    ctx.effect(
      () => ctx.systemPrompt.section({ name: 'plugin:fm-notebook', order: SECTION_ORDER, text: GUIDANCE }),
      'fm-notebook: guidance',
    );
  }
}
