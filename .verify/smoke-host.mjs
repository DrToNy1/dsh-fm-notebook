// Local smoke test for dsh-fm-notebook host half (not shipped with the plugin).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';

const tempHome = mkdtempSync(join(tmpdir(), 'fm-notebook-test-'));
process.env.DSH_HOME = tempHome;

const mod = await import('../index.js');
const routes = [];
const tools = [];
const sections = [];
const ctx = {
  effect(fn) {
    const d = fn();
    return () => {
      if (typeof d === 'function') d();
    };
  },
  webServer: {
    register(route) {
      routes.push(route);
      return () => {};
    },
  },
  tools: {
    register(tool) {
      tools.push(tool);
      return () => {};
    },
  },
  systemPrompt: {
    section(section) {
      sections.push(section);
      return () => {};
    },
  },
};
mod.apply(ctx);

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exitCode = 1;
  } else {
    console.log('ok  :', msg);
  }
}

assert(routes.length === 1, 'one web route registered');
assert(tools.length === 8, `8 tools registered (got ${tools.length})`);
assert(sections.length === 1, 'one systemPrompt section registered');

const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
const note1 = await byName.notebook_note_add.execute({ content: '灵感：做个侧边栏记事本', title: '想法', tags: ['产品'] });
assert(note1.includes('已保存记事'), 'note_add returns confirmation');
const list1 = await byName.notebook_note_list.execute({});
assert(list1.includes('灵感：做个侧边栏记事本'), 'note_list shows the note');
const todos = await byName.notebook_todo_add.execute({ title: '写需求', note: '给用户看', priority: 'high' });
assert(todos.includes('已添加待办'), 'todo_add returns confirmation');
const list2 = await byName.notebook_todo_list.execute({});
assert(list2.includes('写需求') && list2.includes('[ ]'), 'todo_list shows open todo');
const idMatch = /\[([0-9a-f-]{36})\]/.exec(list2);
assert(!!idMatch, 'todo id present in list output');
const upd = await byName.notebook_todo_update.execute({ id: idMatch[1], done: true });
assert(upd.includes('已更新待办'), 'todo_update works');
const list3 = await byName.notebook_todo_list.execute({ status: 'open' });
assert(!list3.includes('写需求'), 'open filter hides done todo');

// HTTP route: GET /api/fm-notebook/state
function call(method, url, body) {
  return new Promise((resolve, reject) => {
    const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
    req.method = method;
    req.url = url;
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) {
        this.headers[k.toLowerCase()] = v;
      },
      end(chunk) {
        resolve({ status: this.statusCode, headers: this.headers, body: chunk ? String(chunk) : '' });
      },
    };
    Promise.resolve(routes[0].handler(req, res)).catch(reject);
  });
}

const stateRes = await call('GET', '/api/fm-notebook/state');
const state = JSON.parse(stateRes.body);
assert(stateRes.status === 200 && state.notes.length === 1 && state.todos.length === 1, 'GET state returns stored data');
const createRes = await call('POST', '/api/fm-notebook/notes', { content: '来自页面的记事' });
const created = JSON.parse(createRes.body);
assert(createRes.status === 200 && created.note.content === '来自页面的记事', 'POST notes creates a note');
const patchRes = await call('PATCH', `/api/fm-notebook/notes/${created.note.id}`, { title: '改标题' });
assert(patchRes.status === 200 && JSON.parse(patchRes.body).note.title === '改标题', 'PATCH note updates');
const delRes = await call('DELETE', `/api/fm-notebook/notes/${created.note.id}`);
assert(delRes.status === 200, 'DELETE note works');
const missingRes = await call('DELETE', '/api/fm-notebook/notes/nope');
assert(missingRes.status === 404, 'DELETE missing returns 404');

// Rich text field: contentHtml is stored and sanitized.
const richRes = await call('POST', '/api/fm-notebook/notes', {
  content: '粗体 big',
  contentHtml: '<b>粗体</b> <span style="font-size: 19px; color: red;">big</span><script>alert(1)</script>',
});
const rich = JSON.parse(richRes.body).note;
assert(richRes.status === 200 && rich.contentHtml.includes('<b>粗体</b>'), 'contentHtml keeps allowed bold');
assert(rich.contentHtml.includes('font-size:19px'), 'contentHtml keeps allowed font-size');
assert(!rich.contentHtml.includes('color:red') && !rich.contentHtml.includes('script'), 'contentHtml strips unsafe markup');
const plainUpdate = await call('PATCH', `/api/fm-notebook/notes/${rich.id}`, { content: '纯文本' });
assert(JSON.parse(plainUpdate.body).note.contentHtml === '', 'plain content update clears stale contentHtml');

// Table content: table tags allowed, colspan/rowspan preserved, unsafe markup stripped.
const tableRes = await call('POST', '/api/fm-notebook/notes', {
  content: '表格 A B',
  contentHtml:
    '<table><thead><tr><th>列1</th><th>列2</th></tr></thead><tbody><tr><td colspan="2">A</td></tr><tr><td><script>alert(1)</script>B</td><td onclick="x()">C</td></tr></tbody></table>',
});
const tableNote = JSON.parse(tableRes.body).note;
assert(
  tableRes.status === 200 && tableNote.contentHtml.includes('<table>') && tableNote.contentHtml.includes('<td colspan="2">'),
  'contentHtml keeps table markup and colspan',
);
assert(!tableNote.contentHtml.includes('script') && !tableNote.contentHtml.includes('onclick'), 'table cell unsafe markup stripped');

// Markdown-generated rich text: headings, code, quotes, hr, links, text-align preserved.
const mdRes = await call('POST', '/api/fm-notebook/notes', {
  content: '# 标题\n\n> 引用\n\n```js\nx\n```',
  contentHtml:
    '<h1>标题</h1><blockquote><p>引用</p></blockquote><pre><code>x</code></pre><hr><p><a href="https://example.com" target="_blank">链接</a> <code>c</code></p><table><tr><td style="text-align:center">中</td></tr></table>',
});
const mdNote = JSON.parse(mdRes.body).note;
assert(
  mdRes.status === 200 &&
    mdNote.contentHtml.includes('<h1>标题</h1>') &&
    mdNote.contentHtml.includes('<blockquote>') &&
    mdNote.contentHtml.includes('<pre><code>x</code></pre>') &&
    mdNote.contentHtml.includes('<hr>') &&
    mdNote.contentHtml.includes('href="https://example.com"') &&
    mdNote.contentHtml.includes('text-align:center'),
  'contentHtml keeps markdown-level markup',
);

// Style controls: text color, background highlight, whitelisted font-family, line-height.
const styleRes = await call('POST', '/api/fm-notebook/notes', {
  content: '样式',
  contentHtml:
    '<p><span style="color:#d1242f">红</span> <span style="background-color: rgba(255, 208, 0, 0.38)">亮</span> <span style="font-family: &quot;PingFang SC&quot;, sans-serif; line-height: 1.75">字</span> <span style="font-family: Arial; color: expression(1); line-height: 9">坏</span></p>',
});
const styleNote = JSON.parse(styleRes.body).note;
assert(
  styleRes.status === 200 &&
    styleNote.contentHtml.includes('color:#d1242f') &&
    styleNote.contentHtml.includes('background-color:rgba(255, 208, 0, 0.38)') &&
    styleNote.contentHtml.includes("font-family:'pingfang sc',sans-serif") &&
    styleNote.contentHtml.includes('line-height:1.75'),
  'contentHtml keeps allowed color, highlight, font-family, line-height',
);
assert(
  !styleNote.contentHtml.includes('Arial') &&
    !styleNote.contentHtml.includes('expression') &&
    !styleNote.contentHtml.includes('line-height:9'),
  'contentHtml strips unsafe style values',
);
const badLinkRes = await call('POST', '/api/fm-notebook/notes', {
  content: '链接',
  contentHtml: '<a href="javascript:alert(1)">x</a><a href="https://ok.example" onclick="evil()">y</a>',
});
const badLink = JSON.parse(badLinkRes.body).note;
assert(
  !badLink.contentHtml.includes('javascript:') &&
    !badLink.contentHtml.includes('onclick') &&
    badLink.contentHtml.includes('href="https://ok.example"'),
  'unsafe link href stripped',
);

// Trash: soft delete, list, restore, empty.
const trashRes = await call('GET', '/api/fm-notebook/trash');
const trash = JSON.parse(trashRes.body);
assert(trashRes.status === 200 && trash.notes.some((n) => n.id === created.note.id), 'soft-deleted note appears in trash');
const afterDelState = JSON.parse((await call('GET', '/api/fm-notebook/state')).body);
assert(!afterDelState.notes.some((n) => n.id === created.note.id), 'soft-deleted note hidden from state');
const restoreRes = await call('POST', '/api/fm-notebook/trash/restore', { kind: 'note', id: created.note.id });
assert(restoreRes.status === 200, 'restore note from trash');
const afterRestore = JSON.parse((await call('GET', '/api/fm-notebook/state')).body);
assert(afterRestore.notes.some((n) => n.id === created.note.id), 'restored note back in state');
await call('DELETE', `/api/fm-notebook/notes/${created.note.id}`);
const emptyRes = await call('POST', '/api/fm-notebook/trash/empty', {});
assert(emptyRes.status === 200 && JSON.parse(emptyRes.body).removed >= 1, 'empty trash removes deleted items');

// Snooze.
const todoRes = await call('POST', '/api/fm-notebook/todos', { title: '稍后提醒我', remindAt: Date.now() - 1000 });
const todo = JSON.parse(todoRes.body).todo;
const until = Date.now() + 600000;
const snoozeRes = await call('PATCH', `/api/fm-notebook/todos/${todo.id}`, { snoozedUntil: until, reminded: false });
const snoozed = JSON.parse(snoozeRes.body).todo;
assert(snoozeRes.status === 200 && snoozed.snoozedUntil === until, 'todo snoozedUntil is stored');

// Export / import (overwrite).
const exportRes = await call('GET', '/api/fm-notebook/export');
const exported = JSON.parse(exportRes.body);
assert(exportRes.status === 200 && Array.isArray(exported.notes) && Array.isArray(exported.todos), 'export returns notes and todos');
const importRes = await call('POST', '/api/fm-notebook/import', {
  notes: [{ id: 'imported-note', title: '导入的记事', content: '来自备份' }],
  todos: [{ id: 'imported-todo', title: '导入的待办' }],
});
assert(importRes.status === 200, 'import accepts backup');
const afterImport = JSON.parse((await call('GET', '/api/fm-notebook/state')).body);
assert(
  afterImport.notes.length === 1 &&
    afterImport.notes[0].id === 'imported-note' &&
    afterImport.todos.length === 1 &&
    afterImport.todos[0].id === 'imported-todo',
  'import overwrites existing data',
);

// Trash older than 7 days is purged on load.
const dataPath = join(tempHome, 'fm-notebook', 'data.json');
const rawState = JSON.parse(readFileSync(dataPath, 'utf8'));
rawState.notes.push({
  id: 'old-deleted',
  title: '旧回收站',
  content: '过期',
  deletedAt: Date.now() - 8 * 24 * 60 * 60 * 1000,
  createdAt: Date.now(),
  updatedAt: Date.now(),
});
writeFileSync(dataPath, JSON.stringify(rawState));
const trashAfterExpiry = JSON.parse((await call('GET', '/api/fm-notebook/trash')).body);
assert(!trashAfterExpiry.notes.some((n) => n.id === 'old-deleted'), 'trash older than 7 days is purged');

rmSync(tempHome, { recursive: true, force: true });
console.log(process.exitCode ? 'SMOKE TEST FAILED' : 'SMOKE TEST PASSED');
