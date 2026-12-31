// Local smoke test for dsh-fm-notebook host half (not shipped with the plugin).
import { mkdtempSync, rmSync } from 'node:fs';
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

rmSync(tempHome, { recursive: true, force: true });
console.log(process.exitCode ? 'SMOKE TEST FAILED' : 'SMOKE TEST PASSED');
