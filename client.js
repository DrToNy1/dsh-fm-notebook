/**
 * dsh-fm-notebook — Web UI half.
 *
 * A personal notebook + to-do list page in the DSH sidebar, plus a draggable
 * quick-capture button and reminder toasts over the shell.
 * Data lives on the Host behind /api/fm-notebook.
 */
window.__ModuleLoader__.load({
  id: 'dsh-fm-notebook',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef } = React;

    const API = '/api/fm-notebook';
    const PANEL_ID = 'fm-notebook';
    const PANEL_ORDER = 35;
    const DOCK_POS_KEY = 'fm-notebook:dockPos';
    const AUTOSAVE_MS = 800;

    /* ------------------------------------------------------------ */
    /* i18n                                                          */
    /* ------------------------------------------------------------ */

    const LOCALE_NS = 'fm-notebook';
    const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MESSAGES = {
      zh: {
        loadFailed: '读取失败',
        requestFailed: '请求失败 ({status})',
        opFailed: '操作失败：{message}',
        saveFailed: '保存失败：{message}',
        deleteFailed: '删除失败：{message}',
        addFailed: '添加失败：{message}',
        untitledNote: '无标题记事',
        untitledTodo: '未命名待办',
        justNow: '刚刚',
        minutesAgo: '{n} 分钟前',
        hoursAgo: '{n} 小时前',
        yesterday: '昨天',
        today: '今天',
        tomorrow: '明天',
        todayAt: '今天 {hm}',
        tomorrowAt: '明天 {hm}',
        yesterdayAt: '昨天 {hm}',
        groupOverdue: '逾期',
        groupToday: '今天',
        groupFuture: '未来',
        groupNone: '无日期',
        groupDone: '已完成',
        markDone: '标记为完成',
        markUndone: '标记为未完成',
        reminded: '已提醒',
        remindAt: '到点提醒',
        priorityHighShort: '高优先',
        priorityLowShort: '低优先',
        emptyTitle: '把灵感先记下来',
        emptySub: '工作里冒出来的想法、下一步计划、待办，都可以先扔进来。也可以直接对我说「记到记事本」，我帮你保存。',
        emptyTip: '小提示：右下角有一个悬浮的快速记录按钮，任何时候都能随手记。',
        emptyNewNote: '写一条记事',
        emptyNewTodo: '加一个待办',
        selectTextForSize: '先选中要调整字号的文字',
        titlePlaceholder: '标题（可留空）',
        pin: '置顶',
        unpin: '取消置顶',
        delete: '删除',
        confirmDelete: '确认删除',
        sizeSmall: '小号字',
        sizeNormal: '标准字号',
        sizeLarge: '大号字',
        fontSize: '字号',
        sizeReset: '默认字号',
        sizeValue: '{size}px',
        textColor: '文字颜色',
        highlight: '背景高亮',
        fontFamily: '字体',
        lineHeight: '行距',
        styleDefault: '默认',
        selectTextForStyle: '先选中要设置格式的文字',
        fontDefault: '系统默认',
        fontSans: '苹方 / 雅黑',
        fontSerif: '宋体',
        fontKai: '楷体',
        fontMono: '等宽',
        lineBtn: '行距',
        bold: '加粗',
        italic: '斜体',
        underline: '下划线',
        bulletList: '项目符号列表',
        orderedList: '编号列表',
        listBulletLabel: '• 列表',
        listOrderedLabel: '1. 列表',
        notePlaceholder: '想到什么就写下来…',
        tagsPlaceholderExample: '标签，用逗号分隔（例如：灵感，下一步）',
        tagsPlaceholder: '标签，用逗号分隔',
        updatedAt: '更新于 {time}',
        updatedPrefix: '更新：{time}',
        newNoteLabel: '新记事',
        autosaveHint: '自动保存 · Ctrl+S 立即保存',
        saving: '保存中…',
        editing: '编辑中…',
        saved: '已保存',
        toTodo: '转为待办',
        movedToTrash: '已移到回收站（7 天内可恢复）',
        emptyNoteConvert: '记事是空的，没法转待办',
        todoTitlePlaceholder: '待办标题',
        todoNotePlaceholder: '补充说明（可选）',
        convertNotePlaceholder: '备注（可选）',
        dueDate: '截止日期',
        remindTime: '提醒时间',
        clear: '清除',
        remindHint: '到点后会在窗口右下角弹出提醒（DSH 开着时才会响）。',
        priority: '优先级',
        priorityLow: '低',
        priorityNormal: '普通',
        priorityHigh: '高',
        needTodoTitle: '先写待办标题',
        addedToTodo: '已加入待办',
        addedToTodoCheck: '已加入待办 ✓',
        cancel: '取消',
        adding: '添加中…',
        addTodo: '加入待办',
        copyContent: '复制内容',
        copyTitle: '复制标题',
        export: '导出',
        loadTrashFailed: '读取回收站失败',
        loadTrashFailedMsg: '读取回收站失败：{message}',
        restored: '已恢复',
        restoreFailed: '恢复失败：{message}',
        trashEmptied: '回收站已清空',
        emptyTrashFailed: '清空失败：{message}',
        trashMeta: '{kind} · 删除于 {time}',
        restore: '恢复',
        trashTitle: '回收站（保留 7 天）',
        close: '关闭',
        loading: '正在读取…',
        trashEmpty: '回收站是空的',
        trashHint: '超过 7 天的条目会自动清除',
        confirmEmptyTrash: '确认清空',
        emptyTrash: '清空回收站',
        copied: '已复制',
        copyFailed: '复制失败',
        tagsPrefix: '标签：{tags}',
        dueSuffix: '（截止 {time}）',
        remindSuffix: '（提醒 {time}）',
        mdExportHeader: '# 记事本 · 导出\n\n导出时间：{stamp}\n\n{body}',
        mdKindExport: '# 记事本 · {name}导出\n\n导出时间：{stamp}\n\n{body}',
        emptyBody: '（空）',
        mdFileName: '记事本-{name}-{date}.md',
        mdKindFileName: '记事本-{name}-{date}.md',
        exportedMarkdown: '已导出 Markdown',
        exportFailed: '导出失败',
        exportFailedMsg: '导出失败：{message}',
        exportedAllJson: '已导出全部数据（JSON）',
        backupFileName: '记事本-全部备份-{date}.json',
        invalidFileFormat: '文件格式不正确',
        importReadFailed: '导入文件无法读取',
        importReadFailedMsg: '导入文件无法读取：{message}',
        importedSummary: '已导入：记事 {notes} 条、待办 {todos} 条',
        importFailed: '导入失败：{message}',
        savedLocally: '已保存在本机',
        panelLabel: '记事本',
        panelTitle: '记事本',
        subtitle: '灵感 · 下一步计划 · 待办',
        collapse: '收起（回到对话）',
        tabNotes: '记事',
        tabTodos: '待办',
        kindNote: '记事',
        kindTodo: '待办',
        searchNotesPlaceholder: '搜索记事…（Ctrl+K）',
        searchTodosPlaceholder: '搜索待办…（Ctrl+K）',
        all: '全部',
        newNoteBtn: '新建记事',
        newTodoBtn: '新建待办',
        exportListTitle: '导出当前列表为 Markdown',
        trash: '回收站',
        backup: '备份',
        backupTitle: '导出全部数据为 JSON 备份',
        import: '导入',
        importTitle: '从 JSON 备份导入（覆盖现有数据）',
        showDone: '显示已完成待办',
        emptyNoMatch: '没有匹配的条目',
        emptyNoTag: '没有带 #{tag} 标签的条目',
        emptyNotes: '还没有记事，点上面的按钮写第一条',
        emptyTodosOpen: '没有未完成待办（可勾选「显示已完成待办」查看）',
        emptyTodos: '还没有待办，点上面的按钮加一条',
        importBackupTitle: '导入备份',
        importConfirm: '备份里有记事 {notes} 条、待办 {todos} 条。导入会覆盖现有全部数据（包括回收站），确定吗？',
        importing: '导入中…',
        overwriteImport: '覆盖导入',
        notifyTitle: '记事本提醒',
        snoozedUntil: '已稍后提醒：{time}',
        snoozeFailed: '稍后提醒失败：{message}',
        remindAtTime: '提醒时间 {time}',
        snooze10m: '10 分钟',
        snooze1h: '1 小时',
        snoozeTomorrow: '明天',
        gotIt: '知道了',
        writeSomething: '写点内容再保存',
        savedToNotes: '已存入记事 ✓',
        quickCapture: '快速记录',
        quickPlaceholder: '想到什么就先记下来…\n支持 #标签、!高 / !低；存为待办时第一行会当作标题',
        saveAsNote: '存为记事',
        saveAsTodo: '存为待办',
        noOpenTodos: '暂无未完成待办',
        openTodo: '打开这条待办',
        openNotebook: '打开记事本 →',
        quickCaptureTitle: '快速记录（可拖动）',
        noSelectionText: '没有选中可保存的文字',
        savedToNotebook: '已存入记事本',
        noMessageText: '这条消息没有可保存的文字',
        saveSelectionTitle: '把选中的文字存到记事本',
        saveToNotebook: '存到记事本',
        saveSelectionTodoTitle: '把选中的文字存为待办',
        tableLabel: '表格',
        tableTitle: '插入表格',
        tableRows: '行数',
        tableCols: '列数',
        tableInsert: '插入',
        tableEmptyCell: '空',
      },
      en: {
        loadFailed: 'Failed to load',
        requestFailed: 'Request failed ({status})',
        opFailed: 'Operation failed: {message}',
        saveFailed: 'Save failed: {message}',
        deleteFailed: 'Delete failed: {message}',
        addFailed: 'Add failed: {message}',
        untitledNote: 'Untitled note',
        untitledTodo: 'Untitled todo',
        justNow: 'just now',
        minutesAgo: '{n} min ago',
        hoursAgo: '{n} h ago',
        yesterday: 'Yesterday',
        today: 'Today',
        tomorrow: 'Tomorrow',
        todayAt: 'Today {hm}',
        tomorrowAt: 'Tomorrow {hm}',
        yesterdayAt: 'Yesterday {hm}',
        groupOverdue: 'Overdue',
        groupToday: 'Today',
        groupFuture: 'Upcoming',
        groupNone: 'No date',
        groupDone: 'Done',
        markDone: 'Mark as done',
        markUndone: 'Mark as not done',
        reminded: 'Reminded',
        remindAt: 'Reminder',
        priorityHighShort: 'High',
        priorityLowShort: 'Low',
        emptyTitle: 'Capture an idea first',
        emptySub: 'Ideas, next steps and to-dos can all land here. Or just ask me to save it to the notebook for you.',
        emptyTip: 'Tip: the floating quick-capture button in the bottom-right corner works anywhere.',
        emptyNewNote: 'Write a note',
        emptyNewTodo: 'Add a todo',
        selectTextForSize: 'Select the text you want to resize first',
        titlePlaceholder: 'Title (optional)',
        pin: 'Pin',
        unpin: 'Unpin',
        delete: 'Delete',
        confirmDelete: 'Confirm delete',
        sizeSmall: 'Smaller text',
        sizeNormal: 'Normal text',
        sizeLarge: 'Larger text',
        fontSize: 'Font size',
        sizeReset: 'Default size',
        sizeValue: '{size}px',
        textColor: 'Text color',
        highlight: 'Highlight',
        fontFamily: 'Font',
        lineHeight: 'Line spacing',
        styleDefault: 'Default',
        selectTextForStyle: 'Select the text you want to format first',
        fontDefault: 'System default',
        fontSans: 'Sans (PingFang / YaHei)',
        fontSerif: 'Serif (Songti)',
        fontKai: 'Kaiti',
        fontMono: 'Monospace',
        lineBtn: 'Spacing',
        bold: 'Bold',
        italic: 'Italic',
        underline: 'Underline',
        bulletList: 'Bulleted list',
        orderedList: 'Numbered list',
        listBulletLabel: '• List',
        listOrderedLabel: '1. List',
        notePlaceholder: 'Write down whatever comes to mind…',
        tagsPlaceholderExample: 'Tags, comma-separated (e.g. idea, next)',
        tagsPlaceholder: 'Tags, comma-separated',
        updatedAt: 'Updated {time}',
        updatedPrefix: 'Updated: {time}',
        newNoteLabel: 'New note',
        autosaveHint: 'Autosave · Ctrl+S to save now',
        saving: 'Saving…',
        editing: 'Editing…',
        saved: 'Saved',
        toTodo: 'Convert to todo',
        movedToTrash: 'Moved to trash (restorable for 7 days)',
        emptyNoteConvert: 'This note is empty',
        todoTitlePlaceholder: 'Todo title',
        todoNotePlaceholder: 'Details (optional)',
        convertNotePlaceholder: 'Note (optional)',
        dueDate: 'Due date',
        remindTime: 'Remind at',
        clear: 'Clear',
        remindHint: 'A reminder pops up at the bottom-right when DSH is open.',
        priority: 'Priority',
        priorityLow: 'Low',
        priorityNormal: 'Normal',
        priorityHigh: 'High',
        needTodoTitle: 'Write a todo title first',
        addedToTodo: 'Added to todos',
        addedToTodoCheck: 'Added to todos ✓',
        cancel: 'Cancel',
        adding: 'Adding…',
        addTodo: 'Add todo',
        copyContent: 'Copy content',
        copyTitle: 'Copy title',
        export: 'Export',
        loadTrashFailed: 'Failed to load trash',
        loadTrashFailedMsg: 'Failed to load trash: {message}',
        restored: 'Restored',
        restoreFailed: 'Restore failed: {message}',
        trashEmptied: 'Trash emptied',
        emptyTrashFailed: 'Empty failed: {message}',
        trashMeta: '{kind} · deleted {time}',
        restore: 'Restore',
        trashTitle: 'Trash (kept 7 days)',
        close: 'Close',
        loading: 'Loading…',
        trashEmpty: 'Trash is empty',
        trashHint: 'Items older than 7 days are removed automatically',
        confirmEmptyTrash: 'Confirm empty',
        emptyTrash: 'Empty trash',
        copied: 'Copied',
        copyFailed: 'Copy failed',
        tagsPrefix: 'Tags: {tags}',
        dueSuffix: ' (due {time})',
        remindSuffix: ' (remind {time})',
        mdExportHeader: '# Notebook · Export\n\nExported: {stamp}\n\n{body}',
        mdKindExport: '# Notebook · {name} export\n\nExported: {stamp}\n\n{body}',
        emptyBody: '(empty)',
        mdFileName: 'notebook-{name}-{date}.md',
        mdKindFileName: 'notebook-{name}-{date}.md',
        exportedMarkdown: 'Exported Markdown',
        exportFailed: 'Export failed',
        exportFailedMsg: 'Export failed: {message}',
        exportedAllJson: 'Exported all data (JSON)',
        backupFileName: 'notebook-backup-{date}.json',
        invalidFileFormat: 'Invalid file format',
        importReadFailed: 'Cannot read the import file',
        importReadFailedMsg: 'Cannot read the import file: {message}',
        importedSummary: 'Imported: {notes} notes, {todos} todos',
        importFailed: 'Import failed: {message}',
        savedLocally: 'Saved on this machine',
        panelLabel: 'Notebook',
        panelTitle: 'Notebook',
        subtitle: 'Ideas · Next steps · Todos',
        collapse: 'Collapse (back to chat)',
        tabNotes: 'Notes',
        tabTodos: 'Todos',
        kindNote: 'Note',
        kindTodo: 'Todo',
        searchNotesPlaceholder: 'Search notes… (Ctrl+K)',
        searchTodosPlaceholder: 'Search todos… (Ctrl+K)',
        all: 'All',
        newNoteBtn: 'New note',
        newTodoBtn: 'New todo',
        exportListTitle: 'Export current list as Markdown',
        trash: 'Trash',
        backup: 'Backup',
        backupTitle: 'Export all data as JSON backup',
        import: 'Import',
        importTitle: 'Import from JSON backup (overwrites current data)',
        showDone: 'Show completed todos',
        emptyNoMatch: 'No matching items',
        emptyNoTag: 'No items tagged #{tag}',
        emptyNotes: 'No notes yet - use the button above to write the first one',
        emptyTodosOpen: 'No open todos (check "Show completed todos" to see completed ones)',
        emptyTodos: 'No todos yet - use the button above to add one',
        importBackupTitle: 'Import backup',
        importConfirm: 'This backup has {notes} notes and {todos} todos. Importing will overwrite all current data (including trash). Continue?',
        importing: 'Importing…',
        overwriteImport: 'Overwrite & import',
        notifyTitle: 'Notebook reminder',
        snoozedUntil: 'Snoozed until {time}',
        snoozeFailed: 'Snooze failed: {message}',
        remindAtTime: 'Reminder {time}',
        snooze10m: '10 min',
        snooze1h: '1 hour',
        snoozeTomorrow: 'Tomorrow',
        gotIt: 'Got it',
        writeSomething: 'Write something first',
        savedToNotes: 'Saved to notes ✓',
        quickCapture: 'Quick capture',
        quickPlaceholder: 'Jot down whatever comes to mind…\nSupports #tags, !high / !low; the first line becomes the title when saved as a todo',
        saveAsNote: 'Save as note',
        saveAsTodo: 'Save as todo',
        noOpenTodos: 'No open todos',
        openTodo: 'Open this todo',
        openNotebook: 'Open notebook →',
        quickCaptureTitle: 'Quick capture (draggable)',
        noSelectionText: 'No text selected',
        savedToNotebook: 'Saved to notebook',
        noMessageText: 'This message has no text to save',
        saveSelectionTitle: 'Save selected text to the notebook',
        saveToNotebook: 'Save to notebook',
        saveSelectionTodoTitle: 'Save selected text as a to-do',
        tableLabel: 'Table',
        tableTitle: 'Insert table',
        tableRows: 'Rows',
        tableCols: 'Columns',
        tableInsert: 'Insert',
        tableEmptyCell: 'Empty',
      },
    };
    let activeLocale = 'zh';
    const localeListeners = new Set();
    let translate = (key, params) => {
      const dict = MESSAGES[activeLocale] || MESSAGES.zh;
      let text = dict[key] ?? MESSAGES.zh[key] ?? key;
      if (params) text = text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
      return text;
    };
    function tr(key, params) {
      return translate(key, params);
    }
    function useLocaleReload() {
      const [, setVersion] = useState(0);
      useEffect(() => {
        const listener = () => setVersion((v) => v + 1);
        localeListeners.add(listener);
        return () => {
          localeListeners.delete(listener);
        };
      }, []);
    }
    function syncLocale(snapshot) {
      let active = '';
      if (typeof snapshot === 'string') active = snapshot;
      else if (snapshot && typeof snapshot.active === 'string') active = snapshot.active;
      if (active) activeLocale = String(active).toLowerCase().startsWith('zh') ? 'zh' : 'en';
      for (const listener of [...localeListeners]) {
        try {
          listener();
        } catch {
          /* ignore */
        }
      }
    }

    /* ------------------------------------------------------------ */
    /* store                                                         */
    /* ------------------------------------------------------------ */

    const store = {
      state: { notes: [], todos: [] },
      loaded: false,
      error: '',
      notice: '',
      loading: null,
      listeners: new Set(),
      pendingSaves: new Set(),
      pendingSelect: null,
      _noticeTimer: null,

      emit() {
        for (const listener of this.listeners) {
          try {
            listener();
          } catch {
            /* ignore */
          }
        }
      },

      subscribe(listener) {
        this.listeners.add(listener);
        return () => {
          this.listeners.delete(listener);
        };
      },

      notify(text) {
        this.notice = String(text || '');
        this.emit();
        clearTimeout(this._noticeTimer);
        this._noticeTimer = setTimeout(() => {
          this.notice = '';
          this.emit();
        }, 2600);
      },

      async load() {
        if (this.loading) return this.loading;
        this.loading = (async () => {
          try {
            const response = await fetch(`${API}/state`, { cache: 'no-store' });
            const data = await response.json();
            if (!response.ok) throw new Error(data?.error || tr('loadFailed'));
            this.state = { notes: Array.isArray(data.notes) ? data.notes : [], todos: Array.isArray(data.todos) ? data.todos : [] };
            this.loaded = true;
            this.error = '';
          } catch (error) {
            this.error = String(error?.message || error || tr('loadFailed'));
          } finally {
            this.loading = null;
            this.emit();
          }
        })();
        return this.loading;
      },

      async mutate(method, path, body) {
        const response = await fetch(API + path, {
          method,
          headers: body === undefined ? undefined : { 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        if (!response.ok) throw new Error(data?.error || tr('requestFailed', { status: response.status }));
        await this.load();
        return data;
      },

      async flushPending() {
        for (const flush of Array.from(this.pendingSaves)) {
          try {
            await flush();
          } catch {
            /* ignore */
          }
        }
      },

      requestSelect(kind, id) {
        this.pendingSelect = { kind, id };
        this.emit();
      },
    };

    function useStore() {
      const [, setTick] = useState(0);
      useEffect(() => {
        const unsubscribe = store.subscribe(() => setTick((n) => n + 1));
        if (!store.loaded && !store.loading) store.load();
        return unsubscribe;
      }, []);
      return store.state;
    }

    /* ------------------------------------------------------------ */
    /* helpers                                                       */
    /* ------------------------------------------------------------ */

    function pad2(n) {
      return n < 10 ? `0${n}` : String(n);
    }

    function firstLine(text) {
      const line = String(text || '').split('\n').find((item) => item.trim().length > 0) || '';
      return line.trim();
    }

    function noteTitle(note) {
      const title = (note.title || '').trim();
      if (title) return title;
      const line = firstLine(note.content);
      return line ? (line.length > 40 ? `${line.slice(0, 40)}…` : line) : tr('untitledNote');
    }

    function todoTitle(todo) {
      return (todo.title || '').trim() || tr('untitledTodo');
    }

    function parseTags(text) {
      return String(text || '')
        .split(/[,，;；\s]+/)
        .map((item) => item.trim().replace(/^#/, ''))
        .filter(Boolean);
    }

    function escapeHtml(text) {
      return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function textToHtml(text) {
      return escapeHtml(text).replace(/\n/g, '<br>');
    }

    function mdInline(raw) {
      const tokens = [];
      const stash = (html) => {
        tokens.push(html);
        return `\u0000${tokens.length - 1}\u0000`;
      };
      let s = String(raw == null ? '' : raw);
      s = s.replace(/`([^`\n]+)`/g, (m, code) => stash(`<code>${escapeHtml(code)}</code>`));
      s = s.replace(/!\[([^\]\n]*)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/gi, (m) => stash(escapeHtml(m)));
      s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/gi, (m, label, url) =>
        stash(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`),
      );
      s = escapeHtml(s);
      s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
      s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
      s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
      s = s.replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>');
      s = s.replace(/\u0000(\d+)\u0000/g, (m, idx) => tokens[Number(idx)] || '');
      return s;
    }

    function mdSplitTableRow(line) {
      let s = String(line || '').trim();
      if (s.startsWith('|')) s = s.slice(1);
      if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
      const cells = [];
      let cur = '';
      let inCode = false;
      for (let k = 0; k < s.length; k++) {
        const ch = s[k];
        if (ch === '\\' && s[k + 1] === '|') {
          cur += '|';
          k++;
          continue;
        }
        if (ch === '`') inCode = !inCode;
        if (ch === '|' && !inCode) {
          cells.push(cur);
          cur = '';
          continue;
        }
        cur += ch;
      }
      cells.push(cur);
      return cells.map((c) => c.trim());
    }

    function mdIsTableStart(lines, i) {
      if (i + 1 >= lines.length) return false;
      const head = lines[i];
      const sep = lines[i + 1];
      if (!head.includes('|')) return false;
      return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(sep);
    }

    function mdIsListLine(line) {
      return /^(\s*)([-*+]|\d+[.)])\s+/.test(line);
    }

    function mdIsBlockStart(lines, idx) {
      const l = lines[idx];
      return (
        /^\s{0,3}(#{1,6}\s|>|```|~~~)/.test(l) ||
        /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l) ||
        mdIsListLine(l) ||
        mdIsTableStart(lines, idx)
      );
    }

    function mdRenderList(items, startIdx, indent) {
      const ordered = items[startIdx].ordered;
      let html = ordered ? '<ol>' : '<ul>';
      let idx = startIdx;
      while (idx < items.length && items[idx].indent >= indent) {
        if (items[idx].indent > indent) break;
        const item = items[idx];
        let body = mdInline(item.text);
        idx++;
        if (idx < items.length && items[idx].indent > indent) {
          const child = mdRenderList(items, idx, items[idx].indent);
          body += child.html;
          idx = child.idx;
        }
        html += `<li>${body}</li>`;
      }
      html += ordered ? '</ol>' : '</ul>';
      return { html, idx };
    }

    function markdownToHtml(source) {
      const text = String(source == null ? '' : source).replace(/\r\n?/g, '\n');
      if (!text.trim()) return '';
      const lines = text.split('\n');
      const out = [];
      const isBlank = (l) => /^\s*$/.test(l);
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];
        if (isBlank(line)) {
          i++;
          continue;
        }
        const fence = /^\s{0,3}(```+|~~~+)\s*[\w+-]*\s*$/.exec(line);
        if (fence) {
          const marker = fence[1][0];
          const fenceLen = fence[1].length;
          const code = [];
          i++;
          while (i < lines.length) {
            const close = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(lines[i]);
            if (close && close[1][0] === marker && close[1].length >= fenceLen) {
              i++;
              break;
            }
            code.push(lines[i]);
            i++;
          }
          out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
          continue;
        }
        const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
        if (heading) {
          const level = heading[1].length;
          out.push(`<h${level}>${mdInline(heading[2])}</h${level}>`);
          i++;
          continue;
        }
        if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
          out.push('<hr>');
          i++;
          continue;
        }
        if (/^\s{0,3}>\s?/.test(line)) {
          const quote = [];
          while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i])) {
            quote.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
            i++;
          }
          out.push(`<blockquote>${markdownToHtml(quote.join('\n'))}</blockquote>`);
          continue;
        }
        if (mdIsTableStart(lines, i)) {
          const header = mdSplitTableRow(lines[i]);
          const aligns = mdSplitTableRow(lines[i + 1]).map((c) => {
            if (/^:?-+:?$/.test(c) && c.startsWith(':') && c.endsWith(':')) return 'center';
            if (c.endsWith(':')) return 'right';
            if (c.startsWith(':')) return 'left';
            return '';
          });
          const rows = [];
          let j = i + 2;
          while (j < lines.length && !isBlank(lines[j]) && lines[j].includes('|')) {
            rows.push(mdSplitTableRow(lines[j]));
            j++;
          }
          const cell = (value, k, tagName) => {
            const align = aligns[k] || '';
            const style = align ? ` style="text-align:${align}"` : '';
            return `<${tagName}${style}>${mdInline(value)}</${tagName}>`;
          };
          let table = `<table><thead><tr>${header.map((c, k) => cell(c, k, 'th')).join('')}</tr></thead>`;
          if (rows.length) {
            table += `<tbody>${rows
              .map((r) => `<tr>${Array.from({ length: header.length }, (_, k) => cell(r[k] == null ? '' : r[k], k, 'td')).join('')}</tr>`)
              .join('')}</tbody>`;
          }
          table += '</table>';
          out.push(table);
          i = j;
          continue;
        }
        if (mdIsListLine(line)) {
          const items = [];
          let j = i;
          while (j < lines.length) {
            const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[j]);
            if (!m) break;
            items.push({ indent: m[1].replace(/\t/g, '    ').length, ordered: /\d/.test(m[2]), text: m[3] });
            j++;
          }
          const rendered = mdRenderList(items, 0, items[0].indent);
          out.push(rendered.html);
          i = j;
          continue;
        }
        const para = [];
        while (i < lines.length && !isBlank(lines[i]) && (para.length === 0 || !mdIsBlockStart(lines, i))) {
          para.push(lines[i]);
          i++;
        }
        out.push(`<p>${para.map((l) => mdInline(l)).join('<br>')}</p>`);
      }
      return out.join('\n');
    }

    function looksLikeMarkdown(text) {
      const s = String(text == null ? '' : text);
      if (!s.trim()) return false;
      if (/(?:^|\n)\s{0,3}(?:#{1,6}\s|>\s?|[-*+]\s|\d+[.)]\s|```|~~~)/.test(s)) return true;
      if (/(?:^|\n)\s{0,3}([-*_])(?:\s*\1){2,}\s*(?:\n|$)/.test(s)) return true;
      if (/\*\*[^\n]+\*\*|__[^\n]+__|~~[^\n]+~~|`[^`\n]+`/.test(s)) return true;
      if (/\[[^\]\n]+\]\((https?:\/\/|mailto:)[^)\s]+\)/i.test(s)) return true;
      if (/(^|\n)[^\n]*\|[^\n]*\n\s*\|?\s*:?-{2,}:?\s*\|/.test(s)) return true;
      return false;
    }

    function contentToHtml(content) {
      const text = String(content == null ? '' : content);
      return looksLikeMarkdown(text) ? markdownToHtml(text) : textToHtml(text);
    }

    function markdownToPlain(text) {
      return String(text == null ? '' : text)
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`([^`\n]+)`/g, '$1')
        .replace(/!\[([^\]\n]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]\n]+)\]\([^)]*\)/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s{0,3}>\s?/gm, '')
        .replace(/^\s{0,3}([-*+]|\d+[.)])\s+/gm, '')
        .replace(/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/gm, ' ')
        .replace(/\|/g, ' ')
        .replace(/(\*\*|__|~~)/g, '')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1$2')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const PASTE_ALLOWED_TAGS = new Set([
      'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'BR', 'DIV', 'P', 'SPAN', 'UL', 'OL', 'LI',
      'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'CODE', 'PRE',
      'BLOCKQUOTE', 'A', 'HR',
    ]);
    const PASTE_DROP_TAGS = new Set([
      'SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'TEMPLATE', 'LINK', 'META',
      'TITLE', 'HEAD', 'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'VIDEO', 'AUDIO', 'CANVAS',
    ]);

    function sanitizePastedHtml(html) {
      if (!html) return '';
      let doc = null;
      try {
        doc = new DOMParser().parseFromString(String(html), 'text/html');
      } catch {
        return '';
      }
      if (!doc || !doc.body) return '';
      const escapeAttr = (value) =>
        String(value == null ? '' : value)
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

      function safeColor(value) {
        const v = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
        if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(v)) return v;
        const match = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(0|1|0?\.\d+)\s*)?\)$/.exec(v);
        if (match && [match[1], match[2], match[3]].every((n) => Number(n) <= 255)) return v;
        return '';
      }

      function pasteStyle(styleText) {
        const parts = [];
        const sizeMatch = /font-size\s*:\s*([\d.]+)\s*(px|pt)/i.exec(styleText);
        if (sizeMatch) {
          const raw = Number.parseFloat(sizeMatch[1]);
          const px = Math.round(sizeMatch[2].toLowerCase() === 'pt' ? (raw * 4) / 3 : raw);
          if (Number.isFinite(px) && px >= 10 && px <= 40) parts.push(`font-size:${px}px`);
        }
        if (/font-weight\s*:\s*(bold|bolder|[6-9]00)\b/i.test(styleText)) parts.push('font-weight:bold');
        if (/font-style\s*:\s*(italic|oblique)\b/i.test(styleText)) parts.push('font-style:italic');
        const decoration = /text-decoration(?:-line)?\s*:\s*([^;]+)/i.exec(styleText);
        if (decoration) {
          const value = decoration[1].toLowerCase();
          if (value.includes('line-through')) parts.push('text-decoration:line-through');
          else if (value.includes('underline')) parts.push('text-decoration:underline');
        }
        const align = /text-align\s*:\s*(left|center|right)\b/i.exec(styleText);
        if (align) parts.push(`text-align:${align[1].toLowerCase()}`);
        const colorMatch = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(styleText);
        if (colorMatch) {
          const color = safeColor(colorMatch[1]);
          if (color) parts.push(`color:${color}`);
        }
        const bgMatch = /(?:^|;)\s*background-color\s*:\s*([^;]+)/i.exec(styleText);
        if (bgMatch) {
          const bg = safeColor(bgMatch[1]);
          if (bg) parts.push(`background-color:${bg}`);
        }
        return parts.join(';');
      }

      function cleanNode(node) {
        if (!node) return '';
        if (node.nodeType === 3) return escapeHtml(node.nodeValue || '');
        if (node.nodeType !== 1) return '';
        const tag = String(node.tagName || '').toUpperCase();
        if (PASTE_DROP_TAGS.has(tag)) return '';
        if (tag === 'BR') return '<br>';
        if (tag === 'HR') return '<hr>';
        if (tag === 'IMG') {
          const alt = node.getAttribute('alt') || '';
          return alt ? escapeHtml(alt) : '';
        }
        if (tag === 'PRE') return `<pre><code>${escapeHtml(node.textContent || '')}</code></pre>`;
        const children = Array.from(node.childNodes).map(cleanNode).join('');
        if (!PASTE_ALLOWED_TAGS.has(tag)) return children;
        if (tag === 'TABLE') return `<table>${children}</table>`;
        if (tag === 'THEAD' || tag === 'TBODY' || tag === 'TR') return `<${tag.toLowerCase()}>${children}</${tag.toLowerCase()}>`;
        if (tag === 'TH' || tag === 'TD') {
          let extra = '';
          for (const attr of ['colspan', 'rowspan']) {
            const count = Number.parseInt(node.getAttribute(attr) || '', 10);
            if (Number.isFinite(count) && count >= 1 && count <= 50) extra += ` ${attr}="${count}"`;
          }
          const style = pasteStyle(node.getAttribute('style') || '');
          const styleAttr = style ? ` style="${style}"` : '';
          return `<${tag.toLowerCase()}${extra}${styleAttr}>${children}</${tag.toLowerCase()}>`;
        }
        if (tag === 'A') {
          const href = (node.getAttribute('href') || '').trim();
          if (!/^(https?:\/\/|mailto:)/i.test(href)) return children;
          return `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${children}</a>`;
        }
        const style = pasteStyle(node.getAttribute('style') || '');
        if (tag === 'SPAN' && !style) return children;
        const styleAttr = style ? ` style="${style}"` : '';
        return `<${tag.toLowerCase()}${styleAttr}>${children}</${tag.toLowerCase()}>`;
      }

      return Array.from(doc.body.childNodes).map(cleanNode).join('').trim();
    }

    function htmlToMarkdown(html) {
      if (!html) return '';
      const root = document.createElement('div');
      root.innerHTML = html;
      function walk(node) {
        if (node.nodeType === 3) return node.nodeValue || '';
        if (node.nodeType !== 1) return '';
        const tag = node.tagName;
        const inner = () => Array.from(node.childNodes).map(walk).join('');
        if (tag === 'BR') return '\n';
        if (tag === 'B' || tag === 'STRONG') return `**${inner()}**`;
        if (tag === 'I' || tag === 'EM') return `*${inner()}*`;
        if (tag === 'U') return `<u>${inner()}</u>`;
        if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') return `~~${inner()}~~`;
        if (tag === 'UL' || tag === 'OL') {
          const items = Array.from(node.children).filter((child) => child.tagName === 'LI');
          return `${items.map((li, index) => `${tag === 'OL' ? `${index + 1}.` : '-'} ${walk(li).trim()}`).join('\n')}\n`;
        }
        if (tag === 'LI') return inner();
        if (tag === 'TABLE') {
          const rows = Array.from(node.querySelectorAll('tr'));
          if (rows.length === 0) return inner();
          const matrix = rows.map((tr) =>
            Array.from(tr.children)
              .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
              .map((cell) => walk(cell).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()),
          );
          const width = Math.max(...matrix.map((row) => row.length));
          const lines = matrix.map((cells) => {
            const padded = Array.from({ length: width }, (_, index) => cells[index] || '');
            return `| ${padded.join(' | ')} |`;
          });
          const sep = `| ${Array.from({ length: width }, () => '---').join(' | ')} |`;
          lines.splice(1, 0, sep);
          return `${lines.join('\n')}\n`;
        }
        if (/^H[1-6]$/.test(tag)) return `\n${'#'.repeat(Number(tag[1]))} ${inner()}\n`;
        if (tag === 'PRE') return '\n```\n' + (node.textContent || '') + '\n```\n';
        if (tag === 'CODE') return '`' + inner() + '`';
        if (tag === 'BLOCKQUOTE') return `${inner().split('\n').map((line) => `> ${line}`).join('\n')}\n`;
        if (tag === 'A') return `[${inner()}](${node.getAttribute('href') || ''})`;
        if (tag === 'HR') return '\n---\n';
        if (tag === 'DIV' || tag === 'P') return `${inner()}\n`;
        if (tag === 'SPAN') {
          const style = node.getAttribute('style') || '';
          let text = inner();
          if (/font-weight\s*:\s*(bold|[6-9]00)/i.test(style)) text = `**${text}**`;
          if (/font-style\s*:\s*italic/i.test(style)) text = `*${text}*`;
          if (/text-decoration\s*:[^;]*underline/i.test(style)) text = `<u>${text}</u>`;
          if (/text-decoration\s*:[^;]*line-through/i.test(style)) text = `~~${text}~~`;
          return text;
        }
        return inner();
      }
      return walk(root).replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '').replace(/\n+$/, '');
    }

    function downloadMarkdown(filename, text) {
      try {
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return true;
      } catch {
        return false;
      }
    }

    function startOfDay(ts) {
      const d = new Date(ts);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    }

    function fmtMonthDay(d) {
      if (activeLocale === 'zh') return `${d.getMonth() + 1}月${d.getDate()}日`;
      return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}`;
    }

    function fmtFullDate(d) {
      if (activeLocale === 'zh') return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
      return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    }

    function fmtTime(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      return `${fmtMonthDay(d)} ${hm}`;
    }

    function fmtRel(ts) {
      if (!ts) return '';
      const diff = Date.now() - ts;
      if (diff < 60000) return tr('justNow');
      if (diff < 3600000) return tr('minutesAgo', { n: Math.floor(diff / 60000) });
      if (diff < 86400000) return tr('hoursAgo', { n: Math.floor(diff / 3600000) });
      const d = new Date(ts);
      const now = new Date();
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      if (day === today - 86400000) return tr('yesterday');
      if (d.getFullYear() === now.getFullYear()) return fmtMonthDay(d);
      return fmtFullDate(d);
    }

    function fmtDue(ts) {
      if (!ts) return '';
      const today = startOfDay(Date.now());
      const day = startOfDay(ts);
      const diff = Math.round((day - today) / 86400000);
      if (diff === 0) return tr('today');
      if (diff === 1) return tr('tomorrow');
      if (diff === -1) return tr('yesterday');
      return fmtMonthDay(new Date(ts));
    }

    function fmtRemind(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      const today = startOfDay(Date.now());
      const day = startOfDay(ts);
      const diff = Math.round((day - today) / 86400000);
      const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      if (diff === 0) return tr('todayAt', { hm });
      if (diff === 1) return tr('tomorrowAt', { hm });
      if (diff === -1) return tr('yesterdayAt', { hm });
      return `${fmtMonthDay(d)} ${hm}`;
    }

    function dueClass(ts) {
      if (!ts) return '';
      const today = startOfDay(Date.now());
      const day = startOfDay(ts);
      if (day < today) return 'overdue';
      if (day === today) return 'today';
      return '';
    }

    function toDateInput(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }

    function fromDateInput(value) {
      if (!value) return null;
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) return null;
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
    }

    function toDateTimeInput(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function fromDateTimeInput(value) {
      if (!value) return null;
      const t = Date.parse(value);
      return Number.isFinite(t) ? t : null;
    }

    function sortNotes(notes) {
      return notes.slice().sort((a, b) => {
        if (!!b.pinned !== !!a.pinned) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        return b.updatedAt - a.updatedAt;
      });
    }

    function sortTodos(todos) {
      return todos.slice().sort((a, b) => {
        if (!!a.done !== !!b.done) return (a.done ? 1 : 0) - (b.done ? 1 : 0);
        if (!!a.dueAt !== !!b.dueAt) return (a.dueAt ? 0 : 1) - (b.dueAt ? 0 : 1);
        if (a.dueAt && b.dueAt) return a.dueAt - b.dueAt;
        const rank = { high: 0, normal: 1, low: 2 };
        const r = (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
        if (r !== 0) return r;
        return b.createdAt - a.createdAt;
      });
    }

    function matchesNote(note, q) {
      return `${noteTitle(note)}\n${note.content || ''}\n${(note.tags || []).join(' ')}`.toLowerCase().includes(q);
    }

    function matchesTodo(todo, q) {
      return `${todoTitle(todo)}\n${todo.note || ''}\n${(todo.tags || []).join(' ')}`.toLowerCase().includes(q);
    }

    function parseQuick(text) {
      const tags = [];
      let priority = null;
      let out = String(text || '');
      out = out.replace(/(^|\s)#([^\s#]+)/g, (match, space, tag) => {
        const clean = tag.trim();
        if (clean && !tags.includes(clean)) tags.push(clean);
        return space;
      });
      out = out.replace(/(^|\s)!(高|低|high|low)(?=\s|$)/gi, (match, space, word) => {
        const key = word.toLowerCase();
        priority = key === '高' || key === 'high' ? 'high' : 'low';
        return space;
      });
      return { text: out.replace(/[ \t]{2,}/g, ' ').trim(), tags: tags.slice(0, 20), priority };
    }

    function snippetFor(text, query, len) {
      const raw = String(text || '');
      const s = (looksLikeMarkdown(raw) ? markdownToPlain(raw) : raw).replace(/\s+/g, ' ').trim();
      if (!query) return s.slice(0, len);
      const idx = s.toLowerCase().indexOf(String(query).toLowerCase());
      if (idx < 0) return s.slice(0, len);
      const start = Math.max(0, idx - 30);
      const slice = s.slice(start, start + len);
      return `${start > 0 ? '…' : ''}${slice}`;
    }

    function highlightText(text, query) {
      const s = String(text || '');
      const q = String(query || '').trim().toLowerCase();
      if (!q) return s;
      const lower = s.toLowerCase();
      const out = [];
      let i = 0;
      let key = 0;
      while (i < s.length) {
        const idx = lower.indexOf(q, i);
        if (idx < 0) break;
        if (idx > i) out.push(s.slice(i, idx));
        out.push(h('mark', { key: `hl-${key++}`, className: 'fn-hl' }, s.slice(idx, idx + q.length)));
        i = idx + q.length;
      }
      if (i < s.length) out.push(s.slice(i));
      return out;
    }

    function groupTodos(todos) {
      const today = startOfDay(Date.now());
      const groups = { overdue: [], today: [], future: [], none: [], done: [] };
      for (const todo of todos) {
        if (todo.done) {
          groups.done.push(todo);
          continue;
        }
        if (!todo.dueAt) {
          groups.none.push(todo);
          continue;
        }
        const day = startOfDay(todo.dueAt);
        if (day < today) groups.overdue.push(todo);
        else if (day === today) groups.today.push(todo);
        else groups.future.push(todo);
      }
      const order = [
        ['overdue', tr('groupOverdue')],
        ['today', tr('groupToday')],
        ['future', tr('groupFuture')],
        ['none', tr('groupNone')],
        ['done', tr('groupDone')],
      ];
      return order.filter(([key]) => groups[key].length).map(([key, label]) => ({ key, label, items: groups[key] }));
    }

    function downloadText(filename, text, mime) {
      try {
        const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return true;
      } catch {
        return false;
      }
    }

    async function toggleTodo(todo) {
      try {
        await store.mutate('PATCH', `/todos/${encodeURIComponent(todo.id)}`, { done: !todo.done });
      } catch (error) {
        store.notify(tr('opFailed', { message: error.message }));
      }
    }

    /* ------------------------------------------------------------ */
    /* icons                                                         */
    /* ------------------------------------------------------------ */

    function SvgIcon({ size = 16, children }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        children,
      );
    }

    function NotebookIcon({ size = 16 }) {
      return h(
        SvgIcon,
        { size },
        h('path', { d: 'M6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z' }),
        h('path', { d: 'M8 7.5h8M8 11.5h8M8 15.5h5' }),
      );
    }

    function PanelIcon({ size = 18, active = false }) {
      return h(
        SvgIcon,
        { size },
        h('path', { d: 'M6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z', fill: active ? 'currentColor' : 'none', fillOpacity: active ? 0.12 : 0 }),
        h('path', { d: 'M4 7.5h2.5M4 12h2.5M4 16.5h2.5M9 7.5h7M9 12h7M9 16.5h4' }),
      );
    }

    function PlusIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M12 5v14M5 12h14' }));
    }

    function SearchIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('circle', { cx: 11, cy: 11, r: 6 }), h('path', { d: 'M20 20l-3.6-3.6' }));
    }

    function CloseIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M6 6l12 12M18 6L6 18' }));
    }

    function PinIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6z' }));
    }

    function TrashIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' }));
    }

    function CheckIcon({ size = 12 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M5 12l5 5L20 7' }));
    }

    function CalendarIcon({ size = 12 }) {
      return h(SvgIcon, { size }, h('rect', { x: 3, y: 5, width: 18, height: 16, rx: 2 }), h('path', { d: 'M8 3v4M16 3v4M3 10h18' }));
    }

    function BellIcon({ size = 12 }) {
      return h(
        SvgIcon,
        { size },
        h('path', { d: 'M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9' }),
        h('path', { d: 'M10 21a2 2 0 0 0 4 0' }),
      );
    }

    function DownloadIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M12 3v12' }), h('path', { d: 'M7 10l5 5 5-5' }), h('path', { d: 'M5 21h14' }));
    }

    function CopyIcon({ size = 14 }) {
      return h(SvgIcon, { size }, h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }), h('path', { d: 'M5 15V5a2 2 0 0 1 2-2h10' }));
    }

    function PencilIcon({ size = 18 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z' }), h('path', { d: 'M14 6l4 4' }));
    }

    /* ------------------------------------------------------------ */
    /* styles                                                        */
    /* ------------------------------------------------------------ */

    const CSS = `
.fn-page,.fn-page *,.fn-dock,.fn-dock *{box-sizing:border-box}
.fn-page{display:flex;flex:1 1 auto;height:100%;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;font-family:inherit}
.fn-side{width:300px;flex:0 0 300px;display:flex;flex-direction:column;min-height:0;background:color-mix(in srgb, var(--dsw-alias-bg-layer-1) 94%, transparent);border-right:1px solid var(--dsw-alias-border-l1)}
.fn-side-head{display:flex;align-items:center;justify-content:space-between;padding:16px 14px 10px;gap:8px}
.fn-brand{display:flex;align-items:center;gap:10px;min-width:0}
.fn-brand-icon{width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg, var(--dsw-alias-brand-primary), color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, #7c3aed));color:var(--dsw-alias-label-primary-foreground);flex:0 0 auto;box-shadow:0 4px 12px color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent)}
.fn-title{font-size:15px;font-weight:650;letter-spacing:.2px}
.fn-sub{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fn-icon-btn{width:28px;height:28px;border-radius:8px;border:none;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto;padding:0;transition:background .15s,color .15s}
.fn-icon-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.fn-tabs{display:flex;gap:4px;padding:2px 12px 10px}
.fn-tab{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;border:none;border-radius:10px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12.5px;cursor:pointer;font-weight:500;font-family:inherit;transition:background .15s,color .15s,box-shadow .15s}
.fn-tab:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.fn-tab.active{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-brand-primary);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.08), inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent)}
.fn-count{font-size:10.5px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);line-height:17px;min-width:17px;text-align:center}
.fn-tab.active .fn-count{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent);color:var(--dsw-alias-brand-primary)}
.fn-search{position:relative;margin:0 12px 8px}
.fn-search svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--dsw-alias-label-secondary);pointer-events:none}
.fn-search input{width:100%;height:32px;padding:0 10px 0 32px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12.5px;outline:none;font-family:inherit;transition:border-color .15s,box-shadow .15s}
.fn-search input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent)}
.fn-tags{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 10px}
.fn-chip{height:26px;padding:0 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font-size:11.5px;cursor:pointer;font-family:inherit;transition:background .15s,color .15s,border-color .15s}
.fn-chip:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.fn-chip.active{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent);border-color:transparent;color:var(--dsw-alias-brand-primary);font-weight:600}
.fn-toolbar{display:flex;gap:8px;padding:0 12px 8px}
.fn-btn{height:32px;padding:0 12px;border-radius:10px;border:1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 26%, var(--dsw-alias-border-l1));background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;font-family:inherit;box-shadow:none;filter:none;transition:background .15s,border-color .15s,box-shadow .15s,filter .15s}
.fn-btn:hover{background:var(--dsw-alias-bg-layer-2);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 40%, var(--dsw-alias-border-l1));box-shadow:none;filter:none}
.fn-btn.primary{background:var(--dsw-alias-bg-base);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 26%, var(--dsw-alias-border-l1));color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:none;filter:none}
.fn-btn.primary:hover{background:var(--dsw-alias-bg-layer-2);border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 40%, var(--dsw-alias-border-l1));box-shadow:none;filter:none}
.fn-btn.danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent)}
.fn-btn.danger:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)}
.fn-btn.ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.fn-btn.ghost:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.fn-btn:disabled{opacity:.5;cursor:default}
.fn-new{flex:1}
.fn-list{flex:1;min-height:0;overflow-y:auto;padding:2px 8px 12px}
.fn-list::-webkit-scrollbar{width:8px}
.fn-list::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:8px;border:2px solid transparent;background-clip:content-box}
.fn-item{display:block;width:100%;text-align:left;border:1px solid transparent;background:transparent;border-radius:12px;padding:10px 12px;margin-bottom:4px;cursor:pointer;color:inherit;position:relative;font-family:inherit;font-size:inherit;transition:background .15s,border-color .15s}
.fn-item:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}
.fn-item.active{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent)}
.fn-item.active::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:2.5px;border-radius:2px;background:var(--dsw-alias-brand-primary)}
.fn-item.done{opacity:.62}
.fn-item.done:hover{opacity:.82}
.fn-item-title{font-size:12.5px;font-weight:550;display:flex;align-items:center;gap:6px;line-height:1.35}
.fn-item-title span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fn-item-snippet{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap;word-break:break-word}
.fn-item-meta{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:10.5px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap}
.fn-tag{display:inline-block;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10px;line-height:16px}
.fn-dot{width:6px;height:6px;border-radius:50%;flex:0 0 auto;display:inline-block}
.fn-due{font-size:10.5px;display:inline-flex;align-items:center;gap:2px}
.fn-due.overdue{color:var(--dsw-alias-state-error-primary)}
.fn-due.today{color:var(--dsw-alias-state-warn-primary)}
.fn-remind-tag{font-size:10.5px;display:inline-flex;align-items:center;gap:2px;color:var(--dsw-alias-label-secondary)}
.fn-todo-check{width:16px;height:16px;border-radius:5px;border:1.5px solid var(--dsw-alias-border-l2);background:transparent;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;color:#fff;flex:0 0 auto;transition:border-color .15s,background .15s}
.fn-todo-check:hover{border-color:var(--dsw-alias-brand-primary)}
.fn-todo-check.done{background:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.fn-todo-check.large{width:20px;height:20px;border-radius:6px}
.fn-todo-title{font-size:12.5px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fn-todo-title.done{text-decoration:line-through;color:var(--dsw-alias-label-secondary)}
.fn-item.done .fn-todo-title{text-decoration:line-through;color:var(--dsw-alias-label-secondary)}
.fn-empty-list{padding:26px 14px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.8}
.fn-empty-list svg{margin:0 auto 8px;display:block;opacity:.5}
.fn-side-foot{padding:8px 14px 12px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-secondary);display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:36px}
.fn-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base)}
.fn-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px;text-align:center;color:var(--dsw-alias-label-secondary)}
.fn-empty-art{width:80px;height:80px;border-radius:24px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent), color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, transparent));color:var(--dsw-alias-brand-primary);box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent)}
.fn-empty-title{font-size:16px;font-weight:650;color:var(--dsw-alias-label-primary)}
.fn-empty-sub{font-size:12.5px;max-width:340px;line-height:1.7}
.fn-empty-actions{display:flex;gap:8px;margin-top:4px}
.fn-editor{flex:1;min-height:0;display:flex;flex-direction:column}
.fn-editor-head{display:flex;align-items:center;gap:8px;padding:16px 22px 8px;flex:0 0 auto}
.fn-grow{flex:1;min-width:0}
.fn-editor-title{width:100%;border:none;background:transparent;color:var(--dsw-alias-label-primary);font-size:19px;font-weight:650;outline:none;padding:0;line-height:1.4;font-family:inherit}
.fn-editor-title::placeholder{color:var(--dsw-alias-label-secondary);opacity:.7}
.fn-editor-title.done{text-decoration:line-through;color:var(--dsw-alias-label-secondary)}
.fn-editor-body{flex:1;min-height:0;overflow-y:auto;padding:0 22px 22px;display:flex;flex-direction:column;gap:10px}
.fn-editor-body textarea{flex:1;min-height:180px;width:100%;resize:none;border:none;background:transparent;color:var(--dsw-alias-label-primary);font-size:13.5px;line-height:1.9;outline:none;font-family:inherit;padding:0}
.fn-editor-body textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.6}
.fn-field-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.fn-input{height:32px;padding:0 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;outline:none;font-family:inherit;transition:border-color .15s,box-shadow .15s}
.fn-input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent)}
.fn-meta-line{display:flex;align-items:center;gap:10px;font-size:11px;color:var(--dsw-alias-label-secondary);padding:2px 0}
.fn-saved{color:var(--dsw-alias-state-success-primary)}
.fn-dirty{color:var(--dsw-alias-state-warn-primary)}
.fn-pill{height:28px;padding:0 12px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;font-family:inherit;transition:background .15s,color .15s,border-color .15s}
.fn-pill:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.fn-pill.active{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);border-color:transparent;color:var(--dsw-alias-brand-primary);font-weight:600}
.fn-hint{font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.6}
.fn-dock{position:fixed;inset:0;pointer-events:none;z-index:40}
.fn-dock-btn{position:fixed;width:44px;height:44px;border-radius:50%;border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent);background:linear-gradient(180deg, var(--dsw-alias-bg-layer-1), var(--dsw-alias-bg-base));color:var(--dsw-alias-brand-primary);box-shadow:0 8px 24px rgba(0,0,0,.24);display:flex;align-items:center;justify-content:center;cursor:grab;pointer-events:auto;user-select:none;touch-action:none;padding:0;transition:box-shadow .15s,transform .15s}
.fn-dock-btn:hover{box-shadow:0 10px 28px rgba(0,0,0,.3);transform:translateY(-1px)}
.fn-dock-btn:active{cursor:grabbing}
.fn-dock-card{position:fixed;width:340px;max-width:calc(100vw - 24px);background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);border-radius:16px;box-shadow:0 22px 60px rgba(0,0,0,.32);padding:14px;pointer-events:auto;display:flex;flex-direction:column;gap:10px;color:var(--dsw-alias-label-primary);overflow:hidden}
.fn-dock-head{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:650}
.fn-dock-head-title{display:flex;align-items:center;gap:8px}
.fn-dock-head-icon{width:24px;height:24px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);color:var(--dsw-alias-brand-primary)}
.fn-dock-card textarea{width:100%;min-height:96px;max-height:200px;resize:none;border-radius:12px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:10px 12px;font-size:12.5px;line-height:1.65;outline:none;font-family:inherit;transition:border-color .15s,box-shadow .15s}
.fn-dock-card textarea:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent)}
.fn-dock-actions{display:flex;gap:8px;align-items:center}
.fn-dock-actions .fn-btn{flex:1;height:34px}
.fn-dock-flash{font-size:11.5px;color:var(--dsw-alias-state-success-primary);min-height:18px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fn-toast-wrap{position:fixed;right:16px;bottom:16px;display:flex;flex-direction:column;gap:8px;pointer-events:none;z-index:70}
.fn-toast{pointer-events:auto;min-width:250px;max-width:340px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);border-left:3px solid var(--dsw-alias-brand-primary);border-radius:12px;box-shadow:0 14px 36px rgba(0,0,0,.3);padding:10px 12px;display:flex;gap:10px;align-items:flex-start;animation:fn-toast-in .18s ease-out}
.fn-toast-icon{color:var(--dsw-alias-brand-primary);flex:0 0 auto;margin-top:1px}
.fn-toast-body{flex:1;min-width:0}
.fn-toast-title{font-size:12.5px;font-weight:600;line-height:1.4;word-break:break-word}
.fn-toast-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:2px;word-break:break-word;line-height:1.5}
@keyframes fn-toast-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.fn-format-bar{display:flex;align-items:center;gap:4px;flex-wrap:wrap;padding:0 0 8px;position:sticky;top:0;background:var(--dsw-alias-bg-base);z-index:1}
.fn-format-btn{min-width:30px;height:28px;padding:0 8px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;gap:4px;transition:background .15s,color .15s,border-color .15s}
.fn-format-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1))}
.fn-size-wrap{position:relative;display:inline-flex;align-items:center}
.fn-size-panel{position:absolute;top:calc(100% + 6px);left:0;z-index:12;display:flex;flex-direction:column;gap:6px;width:236px;padding:8px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay);box-shadow:0 8px 24px rgba(0,0,0,.22)}
.fn-style-panel{width:auto;min-width:170px}
.fn-style-title{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:2px}
.fn-swatch-grid{display:grid;grid-template-columns:repeat(5,22px);gap:6px}
.fn-swatch{width:22px;height:22px;padding:0;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);cursor:pointer;font-size:0}
.fn-swatch:hover{transform:scale(1.08)}
.fn-style-list{display:flex;flex-direction:column;gap:4px;min-width:160px}
.fn-style-item{display:flex;align-items:center;gap:8px;height:28px;padding:0 8px;border:1px solid transparent;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font-size:12.5px;cursor:pointer;text-align:left;font-family:inherit}
.fn-style-item:hover{background:var(--dsw-alias-bg-layer-2)}
.fn-size-row{display:flex;align-items:center;gap:6px}
.fn-size-range{flex:1;min-width:80px;accent-color:var(--dsw-alias-brand-primary);cursor:pointer}
.fn-size-val{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:40px;text-align:center;font-variant-numeric:tabular-nums}
.fn-size-hint{font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.5}
.fn-format-sep{width:1px;height:16px;background:var(--dsw-alias-border-l1);margin:0 4px}
.fn-editor-content-wrap{position:relative;flex:1;min-height:180px;display:flex;flex-direction:column;overflow:hidden}
.fn-editor-content{flex:1;min-height:0;width:100%;border:none;background:transparent;color:var(--dsw-alias-label-primary);font-size:13.5px;line-height:1.9;outline:none;font-family:inherit;padding:0;white-space:normal;word-break:break-word;overflow-wrap:anywhere;overflow-y:auto}
.fn-editor-content ul,.fn-editor-content ol{margin:4px 0;padding-left:22px}
.fn-editor-content li{margin:2px 0}
.fn-editor-content table{border-collapse:collapse;width:100%;margin:6px 0}
.fn-editor-content th,.fn-editor-content td{border:1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 22%, var(--dsw-alias-border-l1));padding:4px 8px;min-width:36px;vertical-align:top;text-align:left}
.fn-editor-content th{background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);font-weight:600}
.fn-editor-content p{margin:0 0 6px}
.fn-editor-content p:last-child{margin-bottom:0}
.fn-editor-content h1,.fn-editor-content h2,.fn-editor-content h3,.fn-editor-content h4,.fn-editor-content h5,.fn-editor-content h6{margin:10px 0 4px;font-weight:650;line-height:1.45}
.fn-editor-content h1{font-size:18px}
.fn-editor-content h2{font-size:16.5px}
.fn-editor-content h3{font-size:15px}
.fn-editor-content h4{font-size:14.5px}
.fn-editor-content h5{font-size:14px}
.fn-editor-content h6{font-size:13.5px;color:var(--dsw-alias-label-secondary)}
.fn-editor-content code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);padding:1px 4px;border-radius:4px}
.fn-editor-content pre{margin:6px 0;padding:8px 10px;border-radius:8px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);overflow-x:auto;white-space:pre-wrap;word-break:break-word}
.fn-editor-content pre code{background:transparent;padding:0;font-size:12.5px;line-height:1.6}
.fn-editor-content blockquote{margin:6px 0;padding:2px 10px;border-left:3px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l1));color:var(--dsw-alias-label-secondary)}
.fn-editor-content a{color:var(--dsw-alias-brand-primary);text-decoration:underline;cursor:pointer}
.fn-editor-content hr{border:none;border-top:1px solid var(--dsw-alias-border-l1);margin:10px 0}
.fn-editor-placeholder{position:absolute;left:0;top:0;color:var(--dsw-alias-label-secondary);opacity:.6;font-size:13.5px;line-height:1.9;pointer-events:none}
.fn-ctx-menu{position:fixed;z-index:90;min-width:150px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.28);padding:4px;display:flex;flex-direction:column;gap:2px}
.fn-ctx-item{display:flex;align-items:center;gap:8px;width:100%;height:30px;padding:0 10px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font-size:12.5px;font-family:inherit;cursor:pointer;text-align:left}
.fn-ctx-item:hover{background:var(--dsw-alias-bg-layer-2)}
.fn-ctx-item.danger{color:var(--dsw-alias-state-error-primary)}
.fn-ctx-item.danger:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)}
.fn-dock-todos{display:flex;flex-direction:column;gap:2px;max-height:210px;overflow-y:auto;min-height:110px;padding-right:2px}
.fn-dock-todo{display:flex;align-items:flex-start;gap:8px;padding:6px 4px;border-radius:8px;transition:background .15s}
.fn-dock-todo:hover{background:var(--dsw-alias-bg-layer-2)}
.fn-dock-todo-body{flex:1;min-width:0;text-align:left;border:none;background:transparent;color:inherit;cursor:pointer;font-family:inherit;padding:0;display:block}
.fn-dock-todo-title{font-size:12.5px;font-weight:550;line-height:1.4;word-break:break-word}
.fn-dock-todo-meta{font-size:10.5px;color:var(--dsw-alias-label-secondary);display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;align-items:center}
.fn-dock-empty{padding:20px 8px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px}
.fn-dock-badge{position:absolute;top:-2px;right:-2px;min-width:16px;height:16px;border-radius:999px;background:var(--dsw-alias-state-error-primary);color:#fff;font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center;padding:0 4px;line-height:1;box-shadow:0 0 0 2px var(--dsw-alias-bg-base)}
.fn-modal-mask{position:fixed;inset:0;background:rgba(0,0,0,.34);z-index:120;display:flex;align-items:center;justify-content:center;padding:16px;pointer-events:auto}
.fn-modal{width:360px;max-width:100%;max-height:calc(100vh - 32px);overflow:auto;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);border-radius:16px;box-shadow:0 22px 60px rgba(0,0,0,.32);padding:16px;display:flex;flex-direction:column;gap:10px;color:var(--dsw-alias-label-primary);font-size:12.5px}
.fn-modal-head{display:flex;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:650}
.fn-modal .fn-input{width:100%}
.fn-modal .fn-field-row .fn-input{width:auto;flex:1;min-width:0}
.fn-modal textarea{width:100%;min-height:70px;resize:vertical;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);padding:8px 10px;font-size:12.5px;line-height:1.6;outline:none;font-family:inherit}
.fn-modal textarea:focus,.fn-modal .fn-input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent)}
.fn-hl{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent);color:inherit;border-radius:3px;padding:0 1px}
.fn-group-title{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);padding:10px 12px 4px;letter-spacing:.3px}
.fn-group-title:first-child{padding-top:2px}
.fn-toolbar-sub{padding-top:0}
.fn-toolbar-sub .fn-btn{height:26px;padding:0 8px;font-size:11.5px}
.fn-check-line{display:flex;align-items:center;gap:6px;padding:0 14px 8px;font-size:11.5px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none}
.fn-check-line input{margin:0}
.fn-trash-item{display:flex;align-items:center;gap:8px;padding:8px 4px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.fn-trash-item:last-child{border-bottom:none}
.fn-trash-body{flex:1;min-width:0}
.fn-trash-title{font-size:12.5px;font-weight:550;word-break:break-word}
.fn-trash-meta{font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:2px}
.fn-trash-empty{font-size:12px;color:var(--dsw-alias-label-secondary);padding:14px 4px;text-align:center}
.fn-toast-actions{display:flex;gap:4px;margin-top:6px;flex-wrap:wrap}
.fn-toast-actions .fn-btn{height:24px;padding:0 8px;font-size:11px}
.fn-sel-action{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 8px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;font-family:inherit;cursor:pointer}
.fn-sel-action:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.fn-msg-action{width:28px;height:28px;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-tertiary);background:transparent;border:none;display:inline-flex;align-items:center;justify-content:center;padding:6px;cursor:pointer}
.fn-msg-action svg{width:15px;height:15px}
.fn-msg-action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
`;

    function injectStyles() {
      try {
        document.querySelectorAll('style[data-dsh-plugin="fm-notebook"]').forEach((el) => el.remove());
      } catch {
        /* ignore */
      }
      const style = document.createElement('style');
      style.setAttribute('data-dsh-plugin', 'fm-notebook');
      style.textContent = CSS;
      document.head.appendChild(style);
      return () => {
        try {
          style.remove();
        } catch {
          /* ignore */
        }
      };
    }

    /* ------------------------------------------------------------ */
    /* sidebar list items                                            */
    /* ------------------------------------------------------------ */

    function NoteItem({ note, active, onSelect, onContextMenu, query }) {
      const title = noteTitle(note);
      const snippet = snippetFor(note.content || '', query || '', 160);
      const tags = note.tags || [];
      return h(
        'button',
        { className: `fn-item${active ? ' active' : ''}`, onClick: onSelect, onContextMenu, title },
        h('div', { className: 'fn-item-title' }, note.pinned ? h(PinIcon, { size: 12 }) : null, h('span', null, highlightText(title, query))),
        snippet ? h('div', { className: 'fn-item-snippet' }, highlightText(snippet, query)) : null,
        h(
          'div',
          { className: 'fn-item-meta' },
          h('span', null, fmtRel(note.updatedAt)),
          tags.slice(0, 3).map((tag) => h('span', { key: tag, className: 'fn-tag' }, `#${tag}`)),
        ),
      );
    }

    function TodoItem({ todo, active, onSelect, onContextMenu, query }) {
      const title = todoTitle(todo);
      const due = todo.dueAt ? fmtDue(todo.dueAt) : '';
      const tags = todo.tags || [];
      return h(
        'div',
        {
          className: `fn-item${active ? ' active' : ''}${todo.done ? ' done' : ''}`,
          onClick: onSelect,
          onContextMenu,
          role: 'button',
          tabIndex: 0,
          onKeyDown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect();
            }
          },
          title,
        },
        h(
          'div',
          { className: 'fn-item-title' },
          h(
            'button',
            {
              className: `fn-todo-check${todo.done ? ' done' : ''}`,
              title: todo.done ? tr('markUndone') : tr('markDone'),
              onClick: (event) => {
                event.stopPropagation();
                toggleTodo(todo);
              },
            },
            todo.done ? h(CheckIcon, { size: 11 }) : null,
          ),
          h('span', { className: `fn-todo-title${todo.done ? ' done' : ''}` }, highlightText(title, query)),
        ),
        h(
          'div',
          { className: 'fn-item-meta' },
          todo.dueAt ? h('span', { className: `fn-due ${dueClass(todo.dueAt)}` }, h(CalendarIcon, { size: 11 }), ' ', due) : null,
          todo.remindAt ? h('span', { className: 'fn-remind-tag', title: todo.reminded ? tr('reminded') : tr('remindAt') }, h(BellIcon, { size: 11 }), ' ', fmtRemind(todo.remindAt)) : null,
          todo.priority !== 'normal'
            ? h('span', {
                className: 'fn-dot',
                style: { background: todo.priority === 'high' ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-state-idle-primary)' },
              })
            : null,
          todo.priority !== 'normal' ? h('span', null, todo.priority === 'high' ? tr('priorityHighShort') : tr('priorityLowShort')) : null,
          h('span', null, fmtRel(todo.createdAt)),
          tags.slice(0, 3).map((tag) => h('span', { key: tag, className: 'fn-tag' }, `#${tag}`)),
        ),
      );
    }

    /* ------------------------------------------------------------ */
    /* editors                                                       */
    /* ------------------------------------------------------------ */

    function EmptyState({ onNewNote, onNewTodo }) {
      return h(
        'div',
        { className: 'fn-empty' },
        h('div', { className: 'fn-empty-art' }, h(NotebookIcon, { size: 34 })),
        h('div', { className: 'fn-empty-title' }, tr('emptyTitle')),
        h('div', { className: 'fn-empty-sub' }, tr('emptySub')),
        h(
          'div',
          { className: 'fn-empty-actions' },
          h('button', { className: 'fn-btn primary', onClick: onNewNote }, h(PlusIcon, { size: 14 }), tr('emptyNewNote')),
          h('button', { className: 'fn-btn', onClick: onNewTodo }, h(PlusIcon, { size: 14 }), tr('emptyNewTodo')),
        ),
        h('div', { className: 'fn-empty-sub', style: { fontSize: 11.5, marginTop: 6 } }, tr('emptyTip')),
      );
    }

    function TableDialog({ initial, onClose, onInsert }) {
      const [rows, setRows] = useState(String(initial && initial.rows ? initial.rows : 3));
      const [cols, setCols] = useState(String(initial && initial.cols ? initial.cols : 3));

      useEffect(() => {
        function onKey(event) {
          if (event.key === 'Escape') onClose();
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, []);

      function submit() {
        const r = Math.min(20, Math.max(1, Number(rows) || 0));
        const c = Math.min(20, Math.max(1, Number(cols) || 0));
        onInsert(r, c);
      }

      return h(
        'div',
        {
          className: 'fn-modal-mask',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose();
          },
        },
        h(
          'div',
          { className: 'fn-modal', role: 'dialog', 'aria-modal': true },
          h(
            'div',
            { className: 'fn-modal-head' },
            h('span', null, tr('tableTitle')),
            h('button', { className: 'fn-icon-btn', title: tr('close'), onClick: onClose }, h(CloseIcon, { size: 13 })),
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('tableRows')),
            h('input', {
              className: 'fn-input',
              type: 'number',
              min: 1,
              max: 20,
              value: rows,
              onChange: (event) => setRows(event.target.value),
            }),
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('tableCols')),
            h('input', {
              className: 'fn-input',
              type: 'number',
              min: 1,
              max: 20,
              value: cols,
              onChange: (event) => setCols(event.target.value),
            }),
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('button', { className: 'fn-btn', onClick: onClose }, tr('cancel')),
            h('button', { className: 'fn-btn primary', onClick: submit }, tr('tableInsert')),
          ),
        ),
      );
    }

    const TEXT_COLOR_SWATCHES = ['#d1242f', '#bc4c00', '#9a6700', '#1a7f37', '#0e8a8a', '#0969da', '#8250df', '#6e7781'];
    const HIGHLIGHT_SWATCHES = ['rgba(255,208,0,0.38)', 'rgba(255,122,89,0.35)', 'rgba(88,166,255,0.35)', 'rgba(63,185,80,0.35)', 'rgba(171,125,248,0.35)'];
    const FONT_PRESETS = [
      { key: 'fontDefault', value: '' },
      { key: 'fontSans', value: 'PingFang SC, Microsoft YaHei, sans-serif' },
      { key: 'fontSerif', value: 'Songti SC, SimSun, serif' },
      { key: 'fontKai', value: 'Kaiti SC, serif' },
      { key: 'fontMono', value: 'Menlo, Consolas, monospace' },
    ];
    const LINE_HEIGHT_PRESETS = ['1', '1.25', '1.5', '1.75', '2', '2.5'];

    function NoteEditor({ note, isNew, onSaved, onDeleted }) {
      const [title, setTitle] = useState(note ? note.title || '' : '');
      const [content, setContent] = useState(note ? note.content || '' : '');
      const [contentHtml, setContentHtml] = useState(note ? note.contentHtml || '' : '');
      const [tagsText, setTagsText] = useState(note ? (note.tags || []).join('，') : '');
      const [pinned, setPinned] = useState(note ? !!note.pinned : false);
      const [busy, setBusy] = useState(false);
      const [confirmDel, setConfirmDel] = useState(false);
      const [savedAt, setSavedAt] = useState(0);
      const [convert, setConvert] = useState(null);
      const [selMenu, setSelMenu] = useState(null);
      const [tableDlg, setTableDlg] = useState(null);
      const [sizeOpen, setSizeOpen] = useState(false);
      const [sizeValue, setSizeValue] = useState(15);
      const [sizeHasSel, setSizeHasSel] = useState(true);
      const savedRangeRef = useRef(null);
      const sizeWrapRef = useRef(null);
      const [stylePanel, setStylePanel] = useState(null);
      const styleBarRef = useRef(null);
      const editorRef = useRef(null);
      const initialHtmlRef = useRef(note && note.contentHtml ? note.contentHtml : contentToHtml(note ? note.content || '' : ''));
      const idRef = useRef(note ? note.id : null);
      const baseRef = useRef(
        note
          ? { title: note.title || '', content: note.content || '', contentHtml: note.contentHtml || '', tags: (note.tags || []).join('，'), pinned: !!note.pinned }
          : { title: '', content: '', contentHtml: '', tags: '', pinned: false },
      );
      const savingRef = useRef(false);
      const pendingRef = useRef(false);
      const deletedRef = useRef(false);
      const mountedRef = useRef(true);
      const saveRef = useRef(null);

      const base = baseRef.current;
      const dirty = title !== base.title || content !== base.content || contentHtml !== base.contentHtml || tagsText !== base.tags || pinned !== base.pinned;

      function syncFromEditor() {
        const el = editorRef.current;
        if (!el) return;
        setContentHtml(el.innerHTML);
        setContent((el.innerText || '').replace(/\u00a0/g, ' '));
      }

      function onEditorClick(event) {
        const anchor = event.target && event.target.closest ? event.target.closest('a') : null;
        if (!anchor) return;
        const href = anchor.getAttribute('href') || '';
        if (!/^(https?:\/\/|mailto:)/i.test(href)) return;
        event.preventDefault();
        try {
          window.open(href, '_blank', 'noopener,noreferrer');
        } catch {
          /* ignore */
        }
      }

      function exec(cmd) {
        const el = editorRef.current;
        if (!el) return;
        try {
          el.focus();
        } catch {
          /* ignore */
        }
        try {
          document.execCommand('styleWithCSS', false, false);
        } catch {
          /* ignore */
        }
        try {
          document.execCommand(cmd, false, null);
        } catch {
          /* ignore */
        }
        syncFromEditor();
      }

      function currentRange() {
        const el = editorRef.current;
        const selection = window.getSelection();
        if (!el || !selection || selection.rangeCount === 0) return null;
        const range = selection.getRangeAt(0);
        if (!el.contains(range.commonAncestorContainer)) return null;
        return range;
      }

      function findSizedSpan(node, root) {
        let n = node && node.nodeType === 3 ? node.parentNode : node;
        while (n && n !== root) {
          if (n.nodeType === 1 && n.tagName === 'SPAN' && n.style && n.style.fontSize) return n;
          n = n.parentNode;
        }
        return null;
      }

      function readSize() {
        const el = editorRef.current;
        if (!el) return;
        const range = currentRange();
        if (!range) return;
        if (range.collapsed) {
          setSizeHasSel(false);
          return;
        }
        savedRangeRef.current = range.cloneRange();
        const span = findSizedSpan(range.startContainer, el);
        const px = parseFloat(span ? span.style.fontSize : getComputedStyle(el).fontSize);
        if (px) setSizeValue(Math.min(40, Math.max(10, Math.round(px))));
        setSizeHasSel(true);
      }

      function toggleSizePanel() {
        if (sizeOpen) {
          setSizeOpen(false);
          return;
        }
        const range = currentRange();
        if (range && !range.collapsed) {
          savedRangeRef.current = range.cloneRange();
          readSize();
        } else {
          savedRangeRef.current = null;
          setSizeHasSel(false);
        }
        setSizeOpen(true);
      }

      function applySize(px) {
        const el = editorRef.current;
        if (!el) return;
        const selection = window.getSelection();
        let range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        if (
          (!range || range.collapsed || !el.contains(range.commonAncestorContainer)) &&
          savedRangeRef.current &&
          el.contains(savedRangeRef.current.commonAncestorContainer)
        ) {
          try {
            selection.removeAllRanges();
            selection.addRange(savedRangeRef.current);
            range = selection.getRangeAt(0);
          } catch {
            /* ignore */
          }
        }
        if (!range || range.collapsed || !el.contains(range.commonAncestorContainer)) {
          store.notify(tr('selectTextForSize'));
          return;
        }
        try {
          el.focus();
        } catch {
          /* ignore */
        }
        const live = window.getSelection();
        if (live) {
          try {
            live.removeAllRanges();
            live.addRange(range);
          } catch {
            /* ignore */
          }
        }
        const existing = findSizedSpan(range.commonAncestorContainer, el);
        if (existing && existing.contains(range.startContainer) && existing.contains(range.endContainer)) {
          existing.style.fontSize = px;
          syncFromEditor();
          return;
        }
        try {
          document.execCommand('fontSize', false, '7');
        } catch {
          /* ignore */
        }
        el.querySelectorAll('font[size="7"]').forEach((font) => {
          const span = document.createElement('span');
          span.style.fontSize = px;
          while (font.firstChild) span.appendChild(font.firstChild);
          font.replaceWith(span);
        });
        syncFromEditor();
      }

      function changeSize(value) {
        const next = Math.min(40, Math.max(10, Math.round(Number(value) || 15)));
        setSizeValue(next);
        if (sizeHasSel) applySize(`${next}px`);
      }

      function stepSize(delta) {
        changeSize(sizeValue + delta);
      }

      function styledRange(allowCollapsed) {
        const el = editorRef.current;
        if (!el) return null;
        const selection = window.getSelection();
        let range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        if (
          (!range || (range.collapsed && !allowCollapsed) || !el.contains(range.commonAncestorContainer)) &&
          savedRangeRef.current &&
          el.contains(savedRangeRef.current.commonAncestorContainer)
        ) {
          try {
            selection.removeAllRanges();
            selection.addRange(savedRangeRef.current);
            range = selection.getRangeAt(0);
          } catch {
            /* ignore */
          }
        }
        if (!range || !el.contains(range.commonAncestorContainer)) return null;
        if (!allowCollapsed && range.collapsed) return null;
        return range;
      }

      function toggleStylePanel(key) {
        if (stylePanel === key) {
          setStylePanel(null);
          return;
        }
        const range = currentRange();
        if (range && (key === 'line' || !range.collapsed)) savedRangeRef.current = range.cloneRange();
        setStylePanel(key);
      }

      function applySpanStyle(prop, value) {
        const el = editorRef.current;
        if (!el) return;
        const range = styledRange(false);
        if (!range) {
          store.notify(tr('selectTextForStyle'));
          return;
        }
        try {
          el.focus();
        } catch {
          /* ignore */
        }
        const live = window.getSelection();
        if (live) {
          try {
            live.removeAllRanges();
            live.addRange(range);
          } catch {
            /* ignore */
          }
        }
        if (value) {
          const command = prop === 'color' ? 'foreColor' : prop === 'background-color' ? 'hiliteColor' : 'fontName';
          try {
            document.execCommand('styleWithCSS', false, true);
          } catch {
            /* ignore */
          }
          try {
            if (!document.execCommand(command, false, value) && command === 'hiliteColor') {
              document.execCommand('backColor', false, value);
            }
          } catch {
            /* ignore */
          }
          try {
            document.execCommand('styleWithCSS', false, false);
          } catch {
            /* ignore */
          }
          el.querySelectorAll('font').forEach((font) => {
            const span = document.createElement('span');
            const color = font.getAttribute('color');
            const face = font.getAttribute('face');
            if (color) span.style.color = color;
            if (face) span.style.fontFamily = face;
            while (font.firstChild) span.appendChild(font.firstChild);
            font.replaceWith(span);
          });
        } else {
          const spans = Array.from(el.querySelectorAll('span')).filter((span) => span.style && span.style.getPropertyValue(prop));
          for (const span of spans) {
            let hit = false;
            try {
              hit = range.intersectsNode(span);
            } catch {
              hit = false;
            }
            if (!hit) continue;
            span.style.removeProperty(prop);
            if (!span.getAttribute('style')) {
              const parent = span.parentNode;
              if (parent) {
                while (span.firstChild) parent.insertBefore(span.firstChild, span);
                parent.removeChild(span);
              }
            }
          }
        }
        syncFromEditor();
      }

      function applyLineHeight(value) {
        const el = editorRef.current;
        if (!el) return;
        const range = styledRange(true);
        if (!range) {
          store.notify(tr('selectTextForStyle'));
          return;
        }
        const blockTags = new Set(['P', 'DIV', 'LI', 'TD', 'TH', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE']);
        const blockOf = (node) => {
          let n = node && node.nodeType === 3 ? node.parentNode : node;
          while (n && n !== el) {
            if (n.nodeType === 1 && blockTags.has(n.tagName)) return n;
            n = n.parentNode;
          }
          return null;
        };
        const targets = new Set();
        const startBlock = blockOf(range.startContainer);
        const endBlock = blockOf(range.endContainer);
        if (startBlock) targets.add(startBlock);
        if (endBlock) targets.add(endBlock);
        if (startBlock && endBlock && startBlock !== endBlock) {
          el.querySelectorAll('p,div,li,td,th,h1,h2,h3,h4,h5,h6,blockquote').forEach((block) => {
            try {
              if (range.intersectsNode(block)) targets.add(block);
            } catch {
              /* ignore */
            }
          });
        }
        if (!targets.size) {
          const wrap = document.createElement('div');
          while (el.firstChild) wrap.appendChild(el.firstChild);
          el.appendChild(wrap);
          targets.add(wrap);
        }
        for (const block of targets) {
          if (value) block.style.lineHeight = value;
          else block.style.removeProperty('line-height');
          if (!block.getAttribute('style')) block.removeAttribute('style');
        }
        syncFromEditor();
      }

      function onEditorPaste(event) {
        event.preventDefault();
        const clipboard = event.clipboardData || window.clipboardData;
        const html = clipboard ? clipboard.getData('text/html') || '' : '';
        const text = clipboard ? clipboard.getData('text/plain') || '' : '';
        if (html.trim()) {
          const clean = sanitizePastedHtml(html);
          if (clean) {
            try {
              document.execCommand('insertHTML', false, clean);
              syncFromEditor();
              return;
            } catch {
              /* fall through to plain text */
            }
          }
        }
        if (!text) return;
        try {
          document.execCommand('insertText', false, text);
        } catch {
          /* ignore */
        }
        syncFromEditor();
      }

      function insertTable(rows, cols) {
        const el = editorRef.current;
        if (!el) return;
        const r = Math.min(20, Math.max(1, Number(rows) || 3));
        const c = Math.min(20, Math.max(1, Number(cols) || 3));
        const table = document.createElement('table');
        const head = document.createElement('thead');
        const headRow = document.createElement('tr');
        for (let i = 0; i < c; i += 1) headRow.appendChild(document.createElement('th'));
        head.appendChild(headRow);
        table.appendChild(head);
        const body = document.createElement('tbody');
        for (let j = 1; j < r; j += 1) {
          const tr = document.createElement('tr');
          for (let i = 0; i < c; i += 1) tr.appendChild(document.createElement('td'));
          body.appendChild(tr);
        }
        table.appendChild(body);
        try {
          el.focus();
        } catch {
          /* ignore */
        }
        const selection = window.getSelection();
        let range = null;
        if (selection && selection.rangeCount > 0) {
          const candidate = selection.getRangeAt(0);
          if (el.contains(candidate.commonAncestorContainer)) range = candidate;
        }
        if (!range) {
          range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
        }
        range.deleteContents();
        range.insertNode(table);
        const spacer = document.createElement('p');
        spacer.appendChild(document.createElement('br'));
        if (table.parentNode) table.parentNode.insertBefore(spacer, table.nextSibling);
        const firstCell = table.querySelector('th,td');
        if (firstCell && selection) {
          const next = document.createRange();
          next.selectNodeContents(firstCell);
          next.collapse(true);
          selection.removeAllRanges();
          selection.addRange(next);
        }
        syncFromEditor();
      }

      function onEditorKeyDown(event) {
        if (event.key !== 'Tab') return;
        const el = editorRef.current;
        if (!el) return;
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        let cell = selection.getRangeAt(0).startContainer;
        if (cell.nodeType === 3) cell = cell.parentNode;
        while (cell && cell !== el && cell.tagName !== 'TD' && cell.tagName !== 'TH') cell = cell.parentNode;
        if (!cell || cell === el) return;
        const table = cell.closest('table');
        if (!table) return;
        event.preventDefault();
        const cells = Array.from(table.querySelectorAll('td,th'));
        const index = cells.indexOf(cell);
        let next = cells[index + (event.shiftKey ? -1 : 1)];
        if (!next) {
          if (event.shiftKey) return;
          const body = table.tBodies[0] || table;
          const lastRow = body.rows[body.rows.length - 1];
          const tr = document.createElement('tr');
          const count = lastRow ? lastRow.cells.length : 1;
          for (let i = 0; i < count; i += 1) tr.appendChild(document.createElement('td'));
          body.appendChild(tr);
          next = tr.cells[0];
        }
        const range = document.createRange();
        range.selectNodeContents(next);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        syncFromEditor();
      }

      function formatBtn(label, title, onClick, style) {
        return h(
          'button',
          {
            type: 'button',
            className: 'fn-format-btn',
            title,
            style,
            onMouseDown: (event) => event.preventDefault(),
            onClick,
          },
          label,
        );
      }

      const activeStyle = { background: 'var(--dsw-alias-bg-layer-2)', color: 'var(--dsw-alias-label-primary)' };

      function swatchBtn(color, prop) {
        return h('button', {
          type: 'button',
          className: 'fn-swatch',
          title: color,
          style: { background: color },
          onMouseDown: (event) => event.preventDefault(),
          onClick: () => applySpanStyle(prop, color),
        });
      }

      async function persist() {
        if (deletedRef.current) return;
        if (savingRef.current) {
          pendingRef.current = true;
          return;
        }
        const b = baseRef.current;
        if (title === b.title && content === b.content && contentHtml === b.contentHtml && tagsText === b.tags && pinned === b.pinned) return;
        if (idRef.current == null && !content.trim()) return;
        const snapshot = { title, content, contentHtml, tags: tagsText, pinned };
        savingRef.current = true;
        if (mountedRef.current) setBusy(true);
        try {
          const payload = { title, content, contentHtml, tags: parseTags(tagsText), pinned };
          if (idRef.current == null) {
            const result = await store.mutate('POST', '/notes', payload);
            if (result && result.note) {
              idRef.current = result.note.id;
              baseRef.current = snapshot;
              if (mountedRef.current) onSaved(result.note);
            }
          } else {
            await store.mutate('PATCH', `/notes/${encodeURIComponent(idRef.current)}`, payload);
            baseRef.current = snapshot;
            if (mountedRef.current) setSavedAt(Date.now());
          }
        } catch (error) {
          if (mountedRef.current) store.notify(tr('saveFailed', { message: error.message }));
        } finally {
          savingRef.current = false;
          if (mountedRef.current) setBusy(false);
          if (pendingRef.current) {
            pendingRef.current = false;
            saveRef.current?.();
          }
        }
      }
      saveRef.current = persist;

      useEffect(() => {
        if (!dirty) return undefined;
        if (idRef.current == null && !content.trim()) return undefined;
        const timer = setTimeout(() => {
          saveRef.current?.();
        }, AUTOSAVE_MS);
        return () => clearTimeout(timer);
      }, [title, content, contentHtml, tagsText, pinned]);

      useEffect(() => {
        mountedRef.current = true;
        const flush = async () => {
          await saveRef.current?.();
        };
        store.pendingSaves.add(flush);
        return () => {
          mountedRef.current = false;
          store.pendingSaves.delete(flush);
          saveRef.current?.();
        };
      }, []);

      useEffect(() => {
        if (!selMenu) return undefined;
        function onDown(event) {
          if (event.target && event.target.closest && event.target.closest('.fn-ctx-menu')) return;
          setSelMenu(null);
        }
        function onKey(event) {
          if (event.key === 'Escape') setSelMenu(null);
        }
        function onScroll() {
          setSelMenu(null);
        }
        window.addEventListener('mousedown', onDown);
        window.addEventListener('keydown', onKey);
        window.addEventListener('scroll', onScroll, true);
        window.addEventListener('resize', onScroll);
        return () => {
          window.removeEventListener('mousedown', onDown);
          window.removeEventListener('keydown', onKey);
          window.removeEventListener('scroll', onScroll, true);
          window.removeEventListener('resize', onScroll);
        };
      }, [selMenu]);

      useEffect(() => {
        if (!sizeOpen) return undefined;
        function onSelectionChange() {
          readSize();
        }
        function onDown(event) {
          if (sizeWrapRef.current && !sizeWrapRef.current.contains(event.target)) setSizeOpen(false);
        }
        document.addEventListener('selectionchange', onSelectionChange);
        window.addEventListener('mousedown', onDown);
        return () => {
          document.removeEventListener('selectionchange', onSelectionChange);
          window.removeEventListener('mousedown', onDown);
        };
      }, [sizeOpen]);

      useEffect(() => {
        if (!stylePanel) return undefined;
        function onDown(event) {
          const bar = styleBarRef.current;
          if (bar && event.target && bar.contains(event.target)) return;
          setStylePanel(null);
        }
        function onKey(event) {
          if (event.key === 'Escape') setStylePanel(null);
        }
        window.addEventListener('mousedown', onDown);
        window.addEventListener('keydown', onKey);
        return () => {
          window.removeEventListener('mousedown', onDown);
          window.removeEventListener('keydown', onKey);
        };
      }, [stylePanel]);

      function onEditorContextMenu(event) {
        const el = editorRef.current;
        const selection = window.getSelection();
        const text = selection ? selection.toString().replace(/\u00a0/g, ' ').trim() : '';
        if (!el || !text) return;
        if (selection.rangeCount > 0 && !el.contains(selection.getRangeAt(0).commonAncestorContainer)) return;
        event.preventDefault();
        setSelMenu({ x: event.clientX, y: event.clientY, text });
      }

      async function remove() {
        if (idRef.current == null) {
          deletedRef.current = true;
          onDeleted();
          return;
        }
        if (!confirmDel) {
          setConfirmDel(true);
          setTimeout(() => setConfirmDel(false), 3000);
          return;
        }
        deletedRef.current = true;
        try {
          await store.mutate('DELETE', `/notes/${encodeURIComponent(idRef.current)}`);
          onDeleted();
          store.notify(tr('movedToTrash'));
        } catch (error) {
          deletedRef.current = false;
          store.notify(tr('deleteFailed', { message: error.message }));
        }
      }

      function openConvertWhole() {
        const text = content.trim();
        if (!text) {
          store.notify(tr('emptyNoteConvert'));
          return;
        }
        const first = (title.trim() || firstLine(text)).slice(0, 120);
        const rest = text.split('\n').slice(1).join('\n').trim();
        setConvert({ title: first, note: rest });
      }

      function onKeyDown(event) {
        if ((event.ctrlKey || event.metaKey) && (event.key === 's' || event.key === 'S')) {
          event.preventDefault();
          saveRef.current?.();
        }
        if (event.key === 'Escape') {
          setSizeOpen(false);
          setStylePanel(null);
        }
      }

      return h(
        'div',
        { className: 'fn-editor', onKeyDown },
        h(
          'div',
          { className: 'fn-editor-head' },
          h('input', {
            className: 'fn-editor-title fn-grow',
            value: title,
            placeholder: tr('titlePlaceholder'),
            onChange: (event) => setTitle(event.target.value),
            spellCheck: false,
          }),
          h(
            'button',
            {
              className: 'fn-icon-btn',
              title: pinned ? tr('unpin') : tr('pin'),
              onClick: () => setPinned((value) => !value),
              style: pinned ? { color: 'var(--dsw-alias-brand-primary)' } : undefined,
            },
            h(PinIcon, { size: 15 }),
          ),
          h(
            'button',
            {
              className: 'fn-icon-btn',
              title: tr('delete'),
              onClick: remove,
              style: { color: confirmDel ? 'var(--dsw-alias-state-error-primary)' : undefined },
            },
            h(TrashIcon, { size: 15 }),
          ),
        ),
        h(
          'div',
          { className: 'fn-editor-body' },
          h(
            'div',
            { className: 'fn-format-bar', ref: styleBarRef },
            h(
              'div',
              { className: 'fn-size-wrap', ref: sizeWrapRef },
              formatBtn(
                tr('fontSize'),
                tr('fontSize'),
                toggleSizePanel,
                sizeOpen ? { background: 'var(--dsw-alias-bg-layer-2)', color: 'var(--dsw-alias-label-primary)' } : undefined,
              ),
              sizeOpen
                ? h(
                    'div',
                    { className: 'fn-size-panel' },
                    h(
                      'div',
                      { className: 'fn-size-row' },
                      formatBtn('A-', tr('sizeSmall'), () => stepSize(-1)),
                      h('input', {
                        type: 'range',
                        className: 'fn-size-range',
                        min: 10,
                        max: 40,
                        step: 1,
                        value: sizeValue,
                        onChange: (event) => changeSize(event.target.value),
                      }),
                      h('span', { className: 'fn-size-val' }, tr('sizeValue', { size: sizeValue })),
                      formatBtn('A+', tr('sizeLarge'), () => stepSize(1)),
                      formatBtn(tr('sizeReset'), tr('sizeReset'), () => changeSize(15)),
                    ),
                    sizeHasSel ? null : h('div', { className: 'fn-size-hint' }, tr('selectTextForSize')),
                  )
                : null,
            ),
            h('span', { className: 'fn-format-sep' }),
            formatBtn('B', tr('bold'), () => exec('bold'), { fontWeight: 700 }),
            formatBtn('I', tr('italic'), () => exec('italic'), { fontStyle: 'italic' }),
            formatBtn('U', tr('underline'), () => exec('underline'), { textDecoration: 'underline' }),
            h('span', { className: 'fn-format-sep' }),
            formatBtn(tr('listBulletLabel'), tr('bulletList'), () => exec('insertUnorderedList')),
            formatBtn(tr('listOrderedLabel'), tr('orderedList'), () => exec('insertOrderedList')),
            h('span', { className: 'fn-format-sep' }),
            formatBtn(tr('tableLabel'), tr('tableTitle'), () => setTableDlg({ rows: 3, cols: 3 })),
            h('span', { className: 'fn-format-sep' }),
            h(
              'div',
              { className: 'fn-size-wrap' },
              formatBtn('A', tr('textColor'), () => toggleStylePanel('color'), stylePanel === 'color' ? activeStyle : undefined),
              stylePanel === 'color'
                ? h(
                    'div',
                    { className: 'fn-size-panel fn-style-panel' },
                    h('div', { className: 'fn-style-title' }, tr('textColor')),
                    h('div', { className: 'fn-swatch-grid' }, TEXT_COLOR_SWATCHES.map((color) => swatchBtn(color, 'color'))),
                    formatBtn(tr('styleDefault'), tr('styleDefault'), () => applySpanStyle('color', '')),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'fn-size-wrap' },
              formatBtn('▮', tr('highlight'), () => toggleStylePanel('highlight'), stylePanel === 'highlight' ? activeStyle : undefined),
              stylePanel === 'highlight'
                ? h(
                    'div',
                    { className: 'fn-size-panel fn-style-panel' },
                    h('div', { className: 'fn-style-title' }, tr('highlight')),
                    h('div', { className: 'fn-swatch-grid' }, HIGHLIGHT_SWATCHES.map((color) => swatchBtn(color, 'background-color'))),
                    formatBtn(tr('styleDefault'), tr('styleDefault'), () => applySpanStyle('background-color', '')),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'fn-size-wrap' },
              formatBtn(tr('fontFamily'), tr('fontFamily'), () => toggleStylePanel('font'), stylePanel === 'font' ? activeStyle : undefined),
              stylePanel === 'font'
                ? h(
                    'div',
                    { className: 'fn-size-panel fn-style-panel' },
                    h('div', { className: 'fn-style-title' }, tr('fontFamily')),
                    h(
                      'div',
                      { className: 'fn-style-list' },
                      FONT_PRESETS.map((preset) =>
                        h(
                          'button',
                          {
                            type: 'button',
                            key: preset.key,
                            className: 'fn-style-item',
                            style: preset.value ? { fontFamily: preset.value } : undefined,
                            onMouseDown: (event) => event.preventDefault(),
                            onClick: () => applySpanStyle('font-family', preset.value),
                          },
                          tr(preset.key),
                        ),
                      ),
                    ),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'fn-size-wrap' },
              formatBtn(tr('lineBtn'), tr('lineHeight'), () => toggleStylePanel('line'), stylePanel === 'line' ? activeStyle : undefined),
              stylePanel === 'line'
                ? h(
                    'div',
                    { className: 'fn-size-panel fn-style-panel' },
                    h('div', { className: 'fn-style-title' }, tr('lineHeight')),
                    h(
                      'div',
                      { className: 'fn-style-list' },
                      LINE_HEIGHT_PRESETS.map((value) =>
                        h(
                          'button',
                          {
                            type: 'button',
                            key: value,
                            className: 'fn-style-item',
                            onMouseDown: (event) => event.preventDefault(),
                            onClick: () => applyLineHeight(value),
                          },
                          value,
                        ),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'fn-style-item',
                          onMouseDown: (event) => event.preventDefault(),
                          onClick: () => applyLineHeight(''),
                        },
                        tr('styleDefault'),
                      ),
                    ),
                  )
                : null,
            ),
          ),
          h(
            'div',
            { className: 'fn-editor-content-wrap' },
            content.trim() === '' ? h('div', { className: 'fn-editor-placeholder' }, tr('notePlaceholder')) : null,
            h('div', {
              ref: editorRef,
              className: 'fn-editor-content',
              contentEditable: true,
              suppressContentEditableWarning: true,
              spellCheck: false,
              dangerouslySetInnerHTML: { __html: initialHtmlRef.current },
              onInput: syncFromEditor,
              onClick: onEditorClick,
              onPaste: onEditorPaste,
              onKeyDown: onEditorKeyDown,
              onContextMenu: onEditorContextMenu,
            }),
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('input', {
              className: 'fn-input fn-grow',
              value: tagsText,
              placeholder: tr('tagsPlaceholderExample'),
              onChange: (event) => setTagsText(event.target.value),
              spellCheck: false,
            }),
          ),
          h(
            'div',
            { className: 'fn-meta-line' },
            h('span', null, note ? tr('updatedAt', { time: fmtTime(note.updatedAt) }) : tr('newNoteLabel')),
            h('span', null, '·'),
            h('span', null, tr('autosaveHint')),
            h('span', { style: { flex: 1 } }),
            busy
              ? h('span', { className: 'fn-dirty' }, tr('saving'))
              : dirty
                ? h('span', { className: 'fn-dirty' }, tr('editing'))
                : savedAt
                  ? h('span', { className: 'fn-saved' }, tr('saved'))
                  : null,
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('button', { className: 'fn-btn', onClick: openConvertWhole, disabled: !content.trim() }, tr('toTodo')),
            confirmDel ? h('button', { className: 'fn-btn danger', onClick: remove }, tr('confirmDelete')) : null,
          ),
        ),
        selMenu
          ? h(
              'div',
              {
                className: 'fn-ctx-menu',
                style: {
                  left: `${Math.max(8, Math.min(selMenu.x, window.innerWidth - 170))}px`,
                  top: `${Math.max(8, Math.min(selMenu.y, window.innerHeight - 44))}px`,
                },
                role: 'menu',
              },
              h(
                'button',
                {
                  type: 'button',
                  className: 'fn-ctx-item',
                  onClick: () => {
                    const lines = selMenu.text.split('\n').map((item) => item.trim()).filter(Boolean);
                    const t = (lines[0] || selMenu.text).slice(0, 120);
                    const rest = lines.slice(1).join('\n').trim();
                    setSelMenu(null);
                    setConvert({ title: t, note: rest });
                  },
                },
                h(PlusIcon, { size: 13 }),
                tr('toTodo'),
              ),
            )
          : null,
        convert ? h(ConvertTodoDialog, { initial: convert, onClose: () => setConvert(null) }) : null,
        tableDlg
          ? h(TableDialog, {
              initial: tableDlg,
              onClose: () => setTableDlg(null),
              onInsert: (rows, cols) => {
                setTableDlg(null);
                insertTable(rows, cols);
              },
            })
          : null,
      );
    }

    function TodoEditor({ todo, isNew, onSaved, onDeleted }) {
      const [title, setTitle] = useState(todo ? todo.title || '' : '');
      const [note, setNote] = useState(todo ? todo.note || '' : '');
      const [due, setDue] = useState(todo ? toDateInput(todo.dueAt) : '');
      const [remind, setRemind] = useState(todo ? toDateTimeInput(todo.remindAt) : '');
      const [tagsText, setTagsText] = useState(todo ? (todo.tags || []).join('，') : '');
      const [priority, setPriority] = useState(todo ? todo.priority || 'normal' : 'normal');
      const [done, setDone] = useState(todo ? !!todo.done : false);
      const [busy, setBusy] = useState(false);
      const [confirmDel, setConfirmDel] = useState(false);
      const [savedAt, setSavedAt] = useState(0);
      const idRef = useRef(todo ? todo.id : null);
      const baseRef = useRef(
        todo
          ? {
              title: todo.title || '',
              note: todo.note || '',
              due: toDateInput(todo.dueAt),
              remind: toDateTimeInput(todo.remindAt),
              tags: (todo.tags || []).join('，'),
              priority: todo.priority || 'normal',
            }
          : { title: '', note: '', due: '', remind: '', tags: '', priority: 'normal' },
      );
      const savingRef = useRef(false);
      const pendingRef = useRef(false);
      const deletedRef = useRef(false);
      const mountedRef = useRef(true);
      const saveRef = useRef(null);

      const base = baseRef.current;
      const dirty =
        title !== base.title ||
        note !== base.note ||
        due !== base.due ||
        remind !== base.remind ||
        tagsText !== base.tags ||
        priority !== base.priority;

      async function persist() {
        if (deletedRef.current) return;
        if (savingRef.current) {
          pendingRef.current = true;
          return;
        }
        const b = baseRef.current;
        if (title === b.title && note === b.note && due === b.due && remind === b.remind && tagsText === b.tags && priority === b.priority) return;
        if (idRef.current == null && !title.trim()) return;
        const snapshot = { title, note, due, remind, tags: tagsText, priority };
        savingRef.current = true;
        if (mountedRef.current) setBusy(true);
        try {
          const payload = {
            title: title.trim(),
            note,
            dueAt: fromDateInput(due),
            remindAt: fromDateTimeInput(remind),
            tags: parseTags(tagsText),
            priority,
          };
          if (idRef.current == null) {
            const result = await store.mutate('POST', '/todos', payload);
            if (result && result.todo) {
              idRef.current = result.todo.id;
              baseRef.current = snapshot;
              if (mountedRef.current) onSaved(result.todo);
              if (done) {
                try {
                  await store.mutate('PATCH', `/todos/${encodeURIComponent(idRef.current)}`, { done: true });
                } catch {
                  /* ignore */
                }
              }
            }
          } else {
            await store.mutate('PATCH', `/todos/${encodeURIComponent(idRef.current)}`, payload);
            baseRef.current = snapshot;
            if (mountedRef.current) setSavedAt(Date.now());
          }
        } catch (error) {
          if (mountedRef.current) store.notify(tr('saveFailed', { message: error.message }));
        } finally {
          savingRef.current = false;
          if (mountedRef.current) setBusy(false);
          if (pendingRef.current) {
            pendingRef.current = false;
            saveRef.current?.();
          }
        }
      }
      saveRef.current = persist;

      useEffect(() => {
        if (!dirty) return undefined;
        if (idRef.current == null && !title.trim()) return undefined;
        const timer = setTimeout(() => {
          saveRef.current?.();
        }, AUTOSAVE_MS);
        return () => clearTimeout(timer);
      }, [title, note, due, remind, tagsText, priority]);

      useEffect(() => {
        mountedRef.current = true;
        const flush = async () => {
          await saveRef.current?.();
        };
        store.pendingSaves.add(flush);
        return () => {
          mountedRef.current = false;
          store.pendingSaves.delete(flush);
          saveRef.current?.();
        };
      }, []);

      async function toggleDone() {
        const next = !done;
        setDone(next);
        if (idRef.current == null) return;
        try {
          await store.mutate('PATCH', `/todos/${encodeURIComponent(idRef.current)}`, { done: next });
        } catch (error) {
          setDone(!next);
          store.notify(tr('opFailed', { message: error.message }));
        }
      }

      async function remove() {
        if (idRef.current == null) {
          deletedRef.current = true;
          onDeleted();
          return;
        }
        if (!confirmDel) {
          setConfirmDel(true);
          setTimeout(() => setConfirmDel(false), 3000);
          return;
        }
        deletedRef.current = true;
        try {
          await store.mutate('DELETE', `/todos/${encodeURIComponent(idRef.current)}`);
          onDeleted();
          store.notify(tr('movedToTrash'));
        } catch (error) {
          deletedRef.current = false;
          store.notify(tr('deleteFailed', { message: error.message }));
        }
      }

      function onKeyDown(event) {
        if ((event.ctrlKey || event.metaKey) && (event.key === 's' || event.key === 'S')) {
          event.preventDefault();
          saveRef.current?.();
        }
      }

      return h(
        'div',
        { className: 'fn-editor', onKeyDown },
        h(
          'div',
          { className: 'fn-editor-head' },
          h(
            'button',
            { className: `fn-todo-check large${done ? ' done' : ''}`, title: done ? tr('markUndone') : tr('markDone'), onClick: toggleDone },
            done ? h(CheckIcon, { size: 13 }) : null,
          ),
          h('input', {
            className: `fn-editor-title fn-grow${done ? ' done' : ''}`,
            value: title,
            placeholder: tr('todoTitlePlaceholder'),
            onChange: (event) => setTitle(event.target.value),
            spellCheck: false,
          }),
          h(
            'button',
            {
              className: 'fn-icon-btn',
              title: tr('delete'),
              onClick: remove,
              style: { color: confirmDel ? 'var(--dsw-alias-state-error-primary)' : undefined },
            },
            h(TrashIcon, { size: 15 }),
          ),
        ),
        h(
          'div',
          { className: 'fn-editor-body' },
          h('textarea', {
            value: note,
            placeholder: tr('todoNotePlaceholder'),
            onChange: (event) => setNote(event.target.value),
            spellCheck: false,
          }),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('dueDate')),
            h('input', { className: 'fn-input', type: 'date', value: due, onChange: (event) => setDue(event.target.value) }),
            due ? h('button', { className: 'fn-btn ghost', onClick: () => setDue('') }, tr('clear')) : null,
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('remindTime')),
            h('input', { className: 'fn-input', type: 'datetime-local', value: remind, onChange: (event) => setRemind(event.target.value) }),
            remind ? h('button', { className: 'fn-btn ghost', onClick: () => setRemind('') }, tr('clear')) : null,
          ),
          h('div', { className: 'fn-hint' }, tr('remindHint')),
          h(
            'div',
            { className: 'fn-field-row' },
            h('input', {
              className: 'fn-input fn-grow',
              value: tagsText,
              placeholder: tr('tagsPlaceholder'),
              onChange: (event) => setTagsText(event.target.value),
              spellCheck: false,
            }),
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('priority')),
            ['low', 'normal', 'high'].map((value) =>
              h(
                'button',
                { key: value, className: `fn-pill${priority === value ? ' active' : ''}`, onClick: () => setPriority(value) },
                value === 'low' ? tr('priorityLow') : value === 'normal' ? tr('priorityNormal') : tr('priorityHigh'),
              ),
            ),
            h('span', { style: { flex: 1 } }),
            busy
              ? h('span', { className: 'fn-dirty', style: { fontSize: 11 } }, tr('saving'))
              : dirty
                ? h('span', { className: 'fn-dirty', style: { fontSize: 11 } }, tr('editing'))
                : savedAt
                  ? h('span', { className: 'fn-saved', style: { fontSize: 11 } }, tr('saved'))
                  : null,
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            confirmDel ? h('button', { className: 'fn-btn danger', onClick: remove }, tr('confirmDelete')) : null,
          ),
        ),
      );
    }

    function ConvertTodoDialog({ initial, onClose }) {
      const [title, setTitle] = useState(initial && initial.title ? initial.title : '');
      const [note, setNote] = useState(initial && initial.note ? initial.note : '');
      const [due, setDue] = useState('');
      const [remind, setRemind] = useState('');
      const [tagsText, setTagsText] = useState('');
      const [priority, setPriority] = useState('normal');
      const [busy, setBusy] = useState(false);

      useEffect(() => {
        function onKey(event) {
          if (event.key === 'Escape') onClose();
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, []);

      async function submit() {
        if (busy) return;
        const t = title.trim();
        if (!t) {
          store.notify(tr('needTodoTitle'));
          return;
        }
        setBusy(true);
        try {
          await store.mutate('POST', '/todos', {
            title: t,
            note,
            dueAt: fromDateInput(due),
            remindAt: fromDateTimeInput(remind),
            priority,
            tags: parseTags(tagsText),
          });
          store.notify(tr('addedToTodo'));
          onClose();
        } catch (error) {
          store.notify(tr('addFailed', { message: error.message }));
        } finally {
          setBusy(false);
        }
      }

      return h(
        'div',
        {
          className: 'fn-modal-mask',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose();
          },
        },
        h(
          'div',
          { className: 'fn-modal', role: 'dialog', 'aria-modal': true },
          h(
            'div',
            { className: 'fn-modal-head' },
            h('span', null, tr('toTodo')),
            h('button', { className: 'fn-icon-btn', title: tr('close'), onClick: onClose }, h(CloseIcon, { size: 13 })),
          ),
          h('input', {
            className: 'fn-input',
            value: title,
            placeholder: tr('todoTitlePlaceholder'),
            onChange: (event) => setTitle(event.target.value),
            spellCheck: false,
          }),
          h('textarea', {
            value: note,
            placeholder: tr('convertNotePlaceholder'),
            onChange: (event) => setNote(event.target.value),
            spellCheck: false,
          }),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('dueDate')),
            h('input', { className: 'fn-input', type: 'date', value: due, onChange: (event) => setDue(event.target.value) }),
            due ? h('button', { className: 'fn-btn ghost', onClick: () => setDue('') }, tr('clear')) : null,
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('remindTime')),
            h('input', { className: 'fn-input', type: 'datetime-local', value: remind, onChange: (event) => setRemind(event.target.value) }),
            remind ? h('button', { className: 'fn-btn ghost', onClick: () => setRemind('') }, tr('clear')) : null,
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('input', {
              className: 'fn-input fn-grow',
              value: tagsText,
              placeholder: tr('tagsPlaceholder'),
              onChange: (event) => setTagsText(event.target.value),
              spellCheck: false,
            }),
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, tr('priority')),
            ['low', 'normal', 'high'].map((value) =>
              h(
                'button',
                { key: value, className: `fn-pill${priority === value ? ' active' : ''}`, onClick: () => setPriority(value) },
                value === 'low' ? tr('priorityLow') : value === 'normal' ? tr('priorityNormal') : tr('priorityHigh'),
              ),
            ),
          ),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { style: { flex: 1 } }),
            h('button', { className: 'fn-btn', onClick: onClose }, tr('cancel')),
            h('button', { className: 'fn-btn primary', onClick: submit, disabled: busy || !title.trim() }, busy ? tr('adding') : tr('addTodo')),
          ),
        ),
      );
    }

    /* ------------------------------------------------------------ */
    /* context menu                                                  */
    /* ------------------------------------------------------------ */

    function ContextMenu({ menu, item, onTogglePin, onToggleDone, onCopy, onExport, onDelete }) {
      if (!menu || !item) return null;
      const entries = [];
      if (menu.kind === 'note') {
        entries.push({ key: 'pin', label: item.pinned ? tr('unpin') : tr('pin'), icon: PinIcon, onClick: onTogglePin });
        entries.push({ key: 'copy', label: tr('copyContent'), icon: CopyIcon, onClick: onCopy });
        entries.push({ key: 'export', label: tr('export'), icon: DownloadIcon, onClick: onExport });
        entries.push({ key: 'delete', label: menu.confirm ? tr('confirmDelete') : tr('delete'), icon: TrashIcon, danger: true, onClick: onDelete });
      } else {
        entries.push({ key: 'done', label: item.done ? tr('markUndone') : tr('markDone'), icon: CheckIcon, onClick: onToggleDone });
        entries.push({ key: 'copy', label: tr('copyTitle'), icon: CopyIcon, onClick: onCopy });
        entries.push({ key: 'export', label: tr('export'), icon: DownloadIcon, onClick: onExport });
        entries.push({ key: 'delete', label: menu.confirm ? tr('confirmDelete') : tr('delete'), icon: TrashIcon, danger: true, onClick: onDelete });
      }
      const width = 170;
      const height = entries.length * 34 + 10;
      const left = Math.max(8, Math.min(menu.x, window.innerWidth - width - 8));
      const top = Math.max(8, Math.min(menu.y, window.innerHeight - height - 8));
      return h(
        'div',
        { className: 'fn-ctx-menu', style: { left: `${left}px`, top: `${top}px` }, role: 'menu' },
        entries.map((entry) =>
          h(
            'button',
            {
              key: entry.key,
              type: 'button',
              className: `fn-ctx-item${entry.danger ? ' danger' : ''}`,
              onClick: entry.onClick,
            },
            h(entry.icon, { size: 13 }),
            entry.label,
          ),
        ),
      );
    }

    /* ------------------------------------------------------------ */
    /* main page                                                     */
    /* ------------------------------------------------------------ */

    function TrashDialog({ onClose }) {
      const [data, setData] = useState(null);
      const [busy, setBusy] = useState(false);
      const [confirmEmpty, setConfirmEmpty] = useState(false);

      async function refresh() {
        try {
          const response = await fetch(`${API}/trash`, { cache: 'no-store' });
          const body = await response.json();
          if (!response.ok) throw new Error(body?.error || tr('loadTrashFailed'));
          setData({ notes: Array.isArray(body.notes) ? body.notes : [], todos: Array.isArray(body.todos) ? body.todos : [] });
        } catch (error) {
        store.notify(tr('loadTrashFailedMsg', { message: error.message }));
          setData({ notes: [], todos: [] });
        }
      }

      useEffect(() => {
        refresh();
        function onKey(event) {
          if (event.key === 'Escape') onClose();
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, []);

      async function restore(kind, id) {
        if (busy) return;
        setBusy(true);
        try {
          await store.mutate('POST', '/trash/restore', { kind, id });
          store.notify(tr('restored'));
          await refresh();
        } catch (error) {
        store.notify(tr('restoreFailed', { message: error.message }));
        } finally {
          setBusy(false);
        }
      }

      async function empty() {
        if (busy) return;
        if (!confirmEmpty) {
          setConfirmEmpty(true);
          setTimeout(() => setConfirmEmpty(false), 3000);
          return;
        }
        setBusy(true);
        try {
          await store.mutate('POST', '/trash/empty', {});
        store.notify(tr('trashEmptied'));
          await refresh();
        } catch (error) {
        store.notify(tr('emptyTrashFailed', { message: error.message }));
        } finally {
          setBusy(false);
          setConfirmEmpty(false);
        }
      }

      const notes = data ? data.notes : [];
      const todos = data ? data.todos : [];
      const total = notes.length + todos.length;

      function row(kind, item) {
        const title = kind === 'note' ? noteTitle(item) : todoTitle(item);
        return h(
          'div',
          { key: `${kind}-${item.id}`, className: 'fn-trash-item' },
          h(
            'div',
            { className: 'fn-trash-body' },
            h('div', { className: 'fn-trash-title' }, title),
            h('div', { className: 'fn-trash-meta' }, tr('trashMeta', { kind: kind === 'note' ? tr('kindNote') : tr('kindTodo'), time: fmtTime(item.deletedAt) })),
          ),
          h(
            'button',
            { className: 'fn-btn ghost', style: { height: 26, padding: '0 8px', fontSize: 11.5 }, disabled: busy, onClick: () => restore(kind, item.id) },
            tr('restore'),
          ),
        );
      }

      return h(
        'div',
        {
          className: 'fn-modal-mask',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose();
          },
        },
        h(
          'div',
          { className: 'fn-modal', role: 'dialog', 'aria-modal': true },
          h(
            'div',
            { className: 'fn-modal-head' },
            h('span', null, tr('trashTitle')),
            h('button', { className: 'fn-icon-btn', title: tr('close'), onClick: onClose }, h(CloseIcon, { size: 13 })),
          ),
          data === null
            ? h('div', { className: 'fn-trash-empty' }, tr('loading'))
            : total === 0
              ? h('div', { className: 'fn-trash-empty' }, tr('trashEmpty'))
              : h('div', null, notes.map((item) => row('note', item)), todos.map((item) => row('todo', item))),
          h(
            'div',
            { className: 'fn-field-row' },
            h('span', { className: 'fn-hint', style: { flex: 1 } }, tr('trashHint')),
            h('button', { className: 'fn-btn', onClick: onClose }, tr('close')),
            h('button', { className: 'fn-btn danger', onClick: empty, disabled: busy || total === 0 }, confirmEmpty ? tr('confirmEmptyTrash') : tr('emptyTrash')),
          ),
        ),
      );
    }

    function NotebookPage({ onClose }) {
      const snap = useStore();
      useLocaleReload();
      const [tab, setTab] = useState('notes');
      const [query, setQuery] = useState('');
      const [tagFilter, setTagFilter] = useState(null);
      const [sel, setSel] = useState(null);
      const [menu, setMenu] = useState(null);
      const [editorKey, setEditorKey] = useState(0);
      const [showDone, setShowDone] = useState(false);
      const [trashOpen, setTrashOpen] = useState(false);
      const [pendingImport, setPendingImport] = useState(null);
      const [importing, setImporting] = useState(false);
      const searchRef = useRef(null);
      const fileRef = useRef(null);

      const notes = useMemo(() => sortNotes(snap.notes), [snap.notes]);
      const todos = useMemo(() => sortTodos(snap.todos), [snap.todos]);
      const q = query.trim().toLowerCase();

      const tagSource = tab === 'notes' ? snap.notes : snap.todos;
      const allTags = useMemo(() => {
        const set = new Set();
        for (const item of tagSource) {
          for (const tag of item.tags || []) set.add(tag);
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh'));
      }, [tagSource]);

      const visibleNotes = useMemo(() => {
        let list = notes;
        if (q) list = list.filter((item) => matchesNote(item, q));
        if (tagFilter) list = list.filter((item) => (item.tags || []).includes(tagFilter));
        return list;
      }, [notes, q, tagFilter]);

      const visibleTodos = useMemo(() => {
        let list = todos;
        if (q) list = list.filter((item) => matchesTodo(item, q));
        else if (!showDone) list = list.filter((item) => !item.done);
        if (tagFilter) list = list.filter((item) => (item.tags || []).includes(tagFilter));
        return list;
      }, [todos, q, tagFilter, showDone]);

      const openCount = snap.todos.filter((item) => !item.done).length;

      const current =
        sel && sel.id
          ? sel.kind === 'note'
            ? snap.notes.find((item) => item.id === sel.id)
            : snap.todos.find((item) => item.id === sel.id)
          : null;

      const list = tab === 'notes' ? visibleNotes : visibleTodos;
      const todoGroups = tab === 'todos' ? groupTodos(visibleTodos) : [];

      const menuItem = menu
        ? menu.kind === 'note'
          ? snap.notes.find((item) => item.id === menu.id) || null
          : snap.todos.find((item) => item.id === menu.id) || null
        : null;
      const menuOpen = !!(menu && menuItem);

      useEffect(() => {
        if (!menuOpen) return undefined;
        function closeOnDown(event) {
          if (event.target && event.target.closest && event.target.closest('.fn-ctx-menu')) return;
          setMenu(null);
        }
        function closeOnKey(event) {
          if (event.key === 'Escape') setMenu(null);
        }
        function closeOnResize() {
          setMenu(null);
        }
        window.addEventListener('mousedown', closeOnDown);
        window.addEventListener('keydown', closeOnKey);
        window.addEventListener('resize', closeOnResize);
        window.addEventListener('scroll', closeOnResize, true);
        return () => {
          window.removeEventListener('mousedown', closeOnDown);
          window.removeEventListener('keydown', closeOnKey);
          window.removeEventListener('resize', closeOnResize);
          window.removeEventListener('scroll', closeOnResize, true);
        };
      }, [menuOpen]);

      useEffect(() => {
        const pending = store.pendingSelect;
        if (!pending) return;
        store.pendingSelect = null;
        store.flushPending();
        setTab(pending.kind === 'note' ? 'notes' : 'todos');
        setTagFilter(null);
        setEditorKey((k) => k + 1);
        setSel({ kind: pending.kind, id: pending.id });
      }, [snap]);

      useEffect(() => {
        function onKey(event) {
          if ((event.ctrlKey || event.metaKey) && (event.key === 'k' || event.key === 'K')) {
            event.preventDefault();
            const el = searchRef.current;
            if (el) {
              el.focus();
              el.select();
            }
          }
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, []);

      function openMenu(kind, id, x, y) {
        setMenu({ kind, id, x, y, confirm: false });
      }

      async function togglePinItem(note) {
        try {
          await store.mutate('PATCH', `/notes/${encodeURIComponent(note.id)}`, { pinned: !note.pinned });
          setMenu(null);
        } catch (error) {
          store.notify(tr('opFailed', { message: error.message }));
        }
      }

      async function toggleDoneItem(todo) {
        try {
          await store.mutate('PATCH', `/todos/${encodeURIComponent(todo.id)}`, { done: !todo.done });
          setMenu(null);
        } catch (error) {
          store.notify(tr('opFailed', { message: error.message }));
        }
      }

      async function copyMenuItem(kind, item) {
        const text = kind === 'note' ? item.content || '' : todoTitle(item);
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            throw new Error('no clipboard');
          }
          store.notify(tr('copied'));
        } catch {
          try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            store.notify(tr('copied'));
          } catch {
            store.notify(tr('copyFailed'));
          }
        }
        setMenu(null);
      }

      function exportMenuItem(kind, item) {
        const stamp = fmtTime(Date.now());
        let body = '';
        let name = '';
        if (kind === 'note') {
          name = noteTitle(item);
          const meta = [];
          if ((item.tags || []).length) meta.push(tr('tagsPrefix', { tags: item.tags.map((t) => `#${t}`).join(' ') }));
          meta.push(tr('updatedPrefix', { time: fmtTime(item.updatedAt) }));
          const text = item.contentHtml ? htmlToMarkdown(item.contentHtml) : item.content || '';
          body = `## ${noteTitle(item)}\n\n> ${meta.join(' · ')}\n\n${text}\n`;
        } else {
          name = todoTitle(item);
          const bits = [`- [${item.done ? 'x' : ' '}] ${todoTitle(item)}`];
          if (item.dueAt) bits.push(tr('dueSuffix', { time: fmtTime(item.dueAt) }));
          if (item.remindAt) bits.push(tr('remindSuffix', { time: fmtTime(item.remindAt) }));
          if ((item.tags || []).length) bits.push(item.tags.map((x) => `#${x}`).join(' '));
          let line = bits.join(' ');
          if (item.note) line += `\n  ${String(item.note).replace(/\n/g, '\n  ')}`;
          body = `${line}\n`;
        }
        const text = tr('mdExportHeader', { stamp, body });
        const safeName = String(name).replace(/[\\/:*?"<>|]/g, '_').slice(0, 40) || tr('export');
        downloadMarkdown(tr('mdFileName', { name: safeName, date: new Date().toISOString().slice(0, 10) }), text);
        store.notify(tr('exportedMarkdown'));
        setMenu(null);
      }

      async function deleteMenuItem(kind, item) {
        try {
          await store.flushPending();
          await store.mutate('DELETE', kind === 'note' ? `/notes/${encodeURIComponent(item.id)}` : `/todos/${encodeURIComponent(item.id)}`);
          if (sel && sel.kind === kind && sel.id === item.id) setSel(null);
          setMenu(null);
          store.notify(tr('movedToTrash'));
        } catch (error) {
          store.notify(tr('deleteFailed', { message: error.message }));
        }
      }

      async function switchTab(next) {
        await store.flushPending();
        setTab(next);
        setTagFilter(null);
        if (sel && sel.kind !== next) {
          setEditorKey((k) => k + 1);
          setSel(null);
        }
      }

      async function startNew() {
        await store.flushPending();
        setEditorKey((k) => k + 1);
        setSel({ kind: tab === 'notes' ? 'note' : 'todo', id: null });
      }

      async function selectItem(kind, id) {
        await store.flushPending();
        setEditorKey((k) => k + 1);
        setSel({ kind, id });
      }

      function exportMarkdown() {
        const stamp = fmtTime(Date.now());
        let body = '';
        let name = '';
        if (tab === 'notes') {
          name = tr('kindNote');
          body = visibleNotes
            .map((n) => {
              const meta = [];
              if ((n.tags || []).length) meta.push(tr('tagsPrefix', { tags: n.tags.map((t) => `#${t}`).join(' ') }));
              meta.push(tr('updatedPrefix', { time: fmtTime(n.updatedAt) }));
              const bodyText = n.contentHtml ? htmlToMarkdown(n.contentHtml) : n.content || '';
              return `## ${noteTitle(n)}\n\n> ${meta.join(' · ')}\n\n${bodyText}\n`;
            })
            .join('\n---\n\n');
        } else {
          name = tr('kindTodo');
          body = visibleTodos
            .map((t) => {
              const bits = [`- [${t.done ? 'x' : ' '}] ${todoTitle(t)}`];
              if (t.dueAt) bits.push(tr('dueSuffix', { time: fmtTime(t.dueAt) }));
              if (t.remindAt) bits.push(tr('remindSuffix', { time: fmtTime(t.remindAt) }));
              if ((t.tags || []).length) bits.push(t.tags.map((x) => `#${x}`).join(' '));
              let line = bits.join(' ');
              if (t.note) line += `\n  ${String(t.note).replace(/\n/g, '\n  ')}`;
              return line;
            })
            .join('\n');
        }
        const text = tr('mdKindExport', { name, stamp, body: body || tr('emptyBody') });
        const ok = downloadMarkdown(tr('mdKindFileName', { name, date: new Date().toISOString().slice(0, 10) }), text);
        store.notify(ok ? tr('exportedMarkdown') : tr('exportFailed'));
      }

      async function exportAllJson() {
        try {
          const response = await fetch(`${API}/export`, { cache: 'no-store' });
          const data = await response.json();
          if (!response.ok) throw new Error(data?.error || tr('exportFailed'));
          const ok = downloadText(
            tr('backupFileName', { date: new Date().toISOString().slice(0, 10) }),
            JSON.stringify(data, null, 2),
            'application/json;charset=utf-8',
          );
          store.notify(ok ? tr('exportedAllJson') : tr('exportFailed'));
        } catch (error) {
          store.notify(tr('exportFailedMsg', { message: error.message }));
        }
      }

      function onPickImport(event) {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(String(reader.result || ''));
            if (!data || typeof data !== 'object' || (!Array.isArray(data.notes) && !Array.isArray(data.todos))) throw new Error(tr('invalidFileFormat'));
            setPendingImport(data);
          } catch (error) {
            store.notify(tr('importReadFailedMsg', { message: error.message }));
          }
        };
        reader.onerror = () => store.notify(tr('importReadFailed'));
        reader.readAsText(file);
      }

      async function confirmImport() {
        if (!pendingImport || importing) return;
        setImporting(true);
        try {
          await store.flushPending();
          const result = await store.mutate('POST', '/import', pendingImport);
          setPendingImport(null);
          setSel(null);
          store.notify(tr('importedSummary', { notes: result?.notes ?? 0, todos: result?.todos ?? 0 }));
        } catch (error) {
          store.notify(tr('importFailed', { message: error.message }));
        } finally {
          setImporting(false);
        }
      }

      const footerText = store.notice || (store.loaded ? tr('savedLocally') : store.error ? tr('loadFailed') : tr('loading'));

      return h(
        'div',
        { className: 'fn-page' },
        h(
          'aside',
          { className: 'fn-side' },
          h(
            'div',
            { className: 'fn-side-head' },
            h(
              'div',
              { className: 'fn-brand' },
              h('div', { className: 'fn-brand-icon' }, h(NotebookIcon, { size: 16 })),
              h(
                'div',
                { style: { minWidth: 0 } },
                h('div', { className: 'fn-title' }, tr('panelTitle')),
                h('div', { className: 'fn-sub' }, tr('subtitle')),
              ),
            ),
            onClose
              ? h('button', { className: 'fn-icon-btn', title: tr('collapse'), onClick: onClose }, h(CloseIcon, { size: 15 }))
              : null,
          ),
          h(
            'div',
            { className: 'fn-tabs', role: 'tablist' },
            h(
              'button',
              { className: `fn-tab${tab === 'notes' ? ' active' : ''}`, role: 'tab', onClick: () => switchTab('notes') },
              tr('tabNotes'),
              h('span', { className: 'fn-count' }, String(snap.notes.length)),
            ),
            h(
              'button',
              { className: `fn-tab${tab === 'todos' ? ' active' : ''}`, role: 'tab', onClick: () => switchTab('todos') },
              tr('tabTodos'),
              h('span', { className: 'fn-count' }, String(openCount)),
            ),
          ),
          h(
            'div',
            { className: 'fn-search' },
            h(SearchIcon, { size: 14 }),
            h('input', {
              type: 'search',
              value: query,
              placeholder: tab === 'notes' ? tr('searchNotesPlaceholder') : tr('searchTodosPlaceholder'),
              onChange: (event) => setQuery(event.target.value),
              spellCheck: false,
              ref: searchRef,
            }),
          ),
          allTags.length
            ? h(
                'div',
                { className: 'fn-tags' },
                h(
                  'button',
                  { className: `fn-chip${!tagFilter ? ' active' : ''}`, onClick: () => setTagFilter(null) },
                  tr('all'),
                ),
                allTags.map((tag) =>
                  h(
                    'button',
                    {
                      key: tag,
                      className: `fn-chip${tagFilter === tag ? ' active' : ''}`,
                      onClick: () => setTagFilter(tagFilter === tag ? null : tag),
                    },
                    `#${tag}`,
                  ),
                ),
              )
            : null,
          h(
            'div',
            { className: 'fn-toolbar' },
            h('button', { className: 'fn-btn primary fn-new', onClick: startNew }, h(PlusIcon, { size: 14 }), tab === 'notes' ? tr('newNoteBtn') : tr('newTodoBtn')),
            h(
              'button',
              { className: 'fn-btn', title: tr('exportListTitle'), onClick: exportMarkdown, disabled: list.length === 0 },
              h(DownloadIcon, { size: 14 }),
              tr('export'),
            ),
          ),
          h(
            'div',
            { className: 'fn-toolbar fn-toolbar-sub' },
            h('button', { className: 'fn-btn ghost', title: tr('trashTitle'), onClick: () => setTrashOpen(true) }, h(TrashIcon, { size: 13 }), tr('trash')),
            h('button', { className: 'fn-btn ghost', title: tr('backupTitle'), onClick: exportAllJson }, h(DownloadIcon, { size: 13 }), tr('backup')),
            h(
              'button',
              { className: 'fn-btn ghost', title: tr('importTitle'), onClick: () => fileRef.current && fileRef.current.click() },
              tr('import'),
            ),
            h('input', { type: 'file', accept: '.json,application/json', ref: fileRef, style: { display: 'none' }, onChange: onPickImport }),
          ),
          tab === 'todos'
            ? h(
                'label',
                { className: 'fn-check-line' },
                h('input', { type: 'checkbox', checked: showDone, onChange: (event) => setShowDone(event.target.checked) }),
                tr('showDone'),
              )
            : null,
          h(
            'div',
            { className: 'fn-list' },
            list.length === 0
              ? h(
                  'div',
                  { className: 'fn-empty-list' },
                  h(NotebookIcon, { size: 26 }),
                  q
                    ? tr('emptyNoMatch')
                    : tagFilter
                      ? tr('emptyNoTag', { tag: tagFilter })
                      : tab === 'notes'
                        ? tr('emptyNotes')
                        : todos.some((item) => item.done) && !showDone
                          ? tr('emptyTodosOpen')
                          : tr('emptyTodos'),
                )
              : tab === 'notes'
                ? list.map((item) =>
                    h(NoteItem, {
                      key: item.id,
                      note: item,
                      query: q,
                      active: !!(sel && sel.kind === 'note' && sel.id === item.id),
                      onSelect: () => selectItem('note', item.id),
                      onContextMenu: (event) => {
                        event.preventDefault();
                        openMenu('note', item.id, event.clientX, event.clientY);
                      },
                    }),
                  )
                : todoGroups.flatMap((group) => [
                    h('div', { key: `group-${group.key}`, className: 'fn-group-title' }, `${group.label} (${group.items.length})`),
                    ...group.items.map((item) =>
                      h(TodoItem, {
                        key: item.id,
                        todo: item,
                        query: q,
                        active: !!(sel && sel.kind === 'todo' && sel.id === item.id),
                        onSelect: () => selectItem('todo', item.id),
                        onContextMenu: (event) => {
                          event.preventDefault();
                          openMenu('todo', item.id, event.clientX, event.clientY);
                        },
                      }),
                    ),
                  ]),
          ),
          h('div', { className: 'fn-side-foot' }, h('span', null, footerText)),
        ),
        h(
          'main',
          { className: 'fn-main' },
          sel == null
            ? h(EmptyState, {
                onNewNote: async () => {
                  await store.flushPending();
                  setTab('notes');
                  setEditorKey((k) => k + 1);
                  setSel({ kind: 'note', id: null });
                },
                onNewTodo: async () => {
                  await store.flushPending();
                  setTab('todos');
                  setEditorKey((k) => k + 1);
                  setSel({ kind: 'todo', id: null });
                },
              })
            : sel.kind === 'note'
              ? h(NoteEditor, {
                  key: editorKey,
                  note: current || null,
                  isNew: !sel.id,
                  onSaved: (note) => setSel({ kind: 'note', id: note.id }),
                  onDeleted: () => setSel(null),
                })
              : h(TodoEditor, {
                  key: editorKey,
                  todo: current || null,
                  isNew: !sel.id,
                  onSaved: (todo) => setSel({ kind: 'todo', id: todo.id }),
                  onDeleted: () => setSel(null),
                }),
        ),
        menu && menuItem
          ? h(ContextMenu, {
              menu,
              item: menuItem,
              onTogglePin: () => togglePinItem(menuItem),
              onToggleDone: () => toggleDoneItem(menuItem),
              onCopy: () => copyMenuItem(menu.kind, menuItem),
              onExport: () => exportMenuItem(menu.kind, menuItem),
              onDelete: () => {
                if (!menu.confirm) setMenu({ ...menu, confirm: true });
                else deleteMenuItem(menu.kind, menuItem);
              },
            })
          : null,
        trashOpen ? h(TrashDialog, { onClose: () => setTrashOpen(false) }) : null,
        pendingImport
          ? h(
              'div',
              {
                className: 'fn-modal-mask',
                onMouseDown: (event) => {
                  if (event.target === event.currentTarget) setPendingImport(null);
                },
              },
              h(
                'div',
                { className: 'fn-modal', role: 'dialog', 'aria-modal': true },
                h(
                  'div',
                  { className: 'fn-modal-head' },
                  h('span', null, tr('importBackupTitle')),
                  h('button', { className: 'fn-icon-btn', title: tr('close'), onClick: () => setPendingImport(null) }, h(CloseIcon, { size: 13 })),
                ),
                h(
                  'div',
                  { className: 'fn-hint' },
                  tr('importConfirm', { notes: Array.isArray(pendingImport.notes) ? pendingImport.notes.length : 0, todos: Array.isArray(pendingImport.todos) ? pendingImport.todos.length : 0 }),
                ),
                h(
                  'div',
                  { className: 'fn-field-row' },
                  h('span', { style: { flex: 1 } }),
                  h('button', { className: 'fn-btn', onClick: () => setPendingImport(null) }, tr('cancel')),
                  h('button', { className: 'fn-btn primary', onClick: confirmImport, disabled: importing }, importing ? tr('importing') : tr('overwriteImport')),
                ),
              ),
            )
          : null,
      );
    }

    /* ------------------------------------------------------------ */
    /* quick-capture dock + reminders                                */
    /* ------------------------------------------------------------ */

    function clampPos(x, y) {
      const size = 44;
      const margin = 8;
      return {
        x: Math.min(Math.max(margin, x), Math.max(margin, window.innerWidth - size - margin)),
        y: Math.min(Math.max(margin, y), Math.max(margin, window.innerHeight - size - margin)),
      };
    }

    function QuickDock({ onOpenPanel, onOpenTodo }) {
      useLocaleReload();
      const [open, setOpen] = useState(false);
      const [dockTab, setDockTab] = useState('capture');
      const [text, setText] = useState('');
      const [busy, setBusy] = useState(false);
      const [flash, setFlash] = useState('');
      const [toasts, setToasts] = useState([]);
      const [chatConvert, setChatConvert] = useState(convertDialog.value);
      useEffect(() => subscribeConvertDialog(setChatConvert), []);
      const snap = useStore();
      const openTodos = sortTodos((snap.todos || []).filter((item) => !item.done));
      const [pos, setPos] = useState(() => {
        try {
          const raw = localStorage.getItem(DOCK_POS_KEY);
          const saved = raw ? JSON.parse(raw) : null;
          if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') return clampPos(saved.x, saved.y);
        } catch {
          /* ignore */
        }
        return { x: Math.max(12, window.innerWidth - 64), y: Math.max(12, window.innerHeight - 64) };
      });
      const posRef = useRef(pos);
      const dragRef = useRef(null);
      const taRef = useRef(null);

      useEffect(() => {
        function onResize() {
          const next = clampPos(posRef.current.x, posRef.current.y);
          posRef.current = next;
          setPos(next);
          try {
            localStorage.setItem(DOCK_POS_KEY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
        }
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
      }, []);

      useEffect(() => {
        if (open && taRef.current) {
          try {
            taRef.current.focus();
          } catch {
            /* ignore */
          }
        }
      }, [open]);

      useEffect(() => {
        if (!open) return undefined;
        function onKey(event) {
          if (event.key === 'Escape') setOpen(false);
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [open]);

      // Reminder polling: fires once per todo whose remindAt has arrived.
      useEffect(() => {
        let stopped = false;
        async function check() {
          if (stopped) return;
          try {
            await store.load();
            const now = Date.now();
            const due = (store.state.todos || []).filter(
              (t) => !t.done && t.remindAt && t.remindAt <= now && !t.reminded && !(t.snoozedUntil && t.snoozedUntil > now),
            );
            for (const t of due) {
              setToasts((prev) => (prev.some((x) => x.id === t.id) ? prev : [...prev, { id: t.id, title: todoTitle(t), note: t.note || '', at: t.remindAt }]));
              try {
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                  new Notification(tr('notifyTitle'), { body: `${todoTitle(t)}${t.note ? ' — ' + t.note : ''}` });
                }
              } catch {
                /* ignore */
              }
              try {
                await store.mutate('PATCH', `/todos/${encodeURIComponent(t.id)}`, { reminded: true });
              } catch {
                /* ignore */
              }
              setTimeout(() => {
                setToasts((prev) => prev.filter((x) => x.id !== t.id));
              }, 30000);
            }
          } catch {
            /* ignore */
          }
        }
        check();
        const timer = setInterval(check, 15000);
        return () => {
          stopped = true;
          clearInterval(timer);
        };
      }, []);

      function onPointerDown(event) {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        dragRef.current = { sx: event.clientX, sy: event.clientY, ox: posRef.current.x, oy: posRef.current.y, moved: false };
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
      }

      function onPointerMove(event) {
        const drag = dragRef.current;
        if (!drag) return;
        const dx = event.clientX - drag.sx;
        const dy = event.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
        if (drag.moved) {
          const next = clampPos(drag.ox + dx, drag.oy + dy);
          posRef.current = next;
          setPos(next);
        }
      }

      function onPointerUp(event) {
        const drag = dragRef.current;
        dragRef.current = null;
        if (!drag) return;
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
        if (drag.moved) {
          try {
            localStorage.setItem(DOCK_POS_KEY, JSON.stringify(posRef.current));
          } catch {
            /* ignore */
          }
        } else {
          setOpen((value) => !value);
        }
      }

      async function snooze(todoId, target) {
        const now = Date.now();
        let until;
        if (target === '10m') until = now + 10 * 60 * 1000;
        else if (target === '1h') until = now + 60 * 60 * 1000;
        else {
          const d = new Date(now);
          d.setDate(d.getDate() + 1);
          d.setHours(9, 0, 0, 0);
          until = d.getTime();
        }
        try {
          await store.mutate('PATCH', `/todos/${encodeURIComponent(todoId)}`, { snoozedUntil: until, reminded: false });
          setToasts((prev) => prev.filter((x) => x.id !== todoId));
          store.notify(tr('snoozedUntil', { time: fmtRemind(until) }));
        } catch (error) {
          store.notify(tr('snoozeFailed', { message: error.message }));
        }
      }

      async function save(kind) {
        const raw = text.trim();
        if (!raw || busy) return;
        const parsed = parseQuick(raw);
        const content = parsed.text.trim();
        if (!content) {
          setFlash(tr('writeSomething'));
          return;
        }
        setBusy(true);
        try {
          if (kind === 'note') {
            await store.mutate('POST', '/notes', { title: '', content, tags: parsed.tags });
            setFlash(tr('savedToNotes'));
          } else {
            const lines = content.split('\n');
            const title = lines[0].trim().slice(0, 120) || content.slice(0, 120);
            const rest = lines.slice(1).join('\n').trim();
            await store.mutate('POST', '/todos', { title, note: rest, dueAt: null, priority: parsed.priority || 'normal', tags: parsed.tags });
            setFlash(tr('addedToTodoCheck'));
          }
          setText('');
          setTimeout(() => setFlash(''), 1800);
        } catch (error) {
          setFlash(tr('saveFailed', { message: error.message }));
        } finally {
          setBusy(false);
        }
      }

      const cardW = 340;
      const cardH = dockTab === 'capture' ? 300 : 330;
      const cardLeft = Math.min(Math.max(8, pos.x > window.innerWidth / 2 ? pos.x - cardW - 10 : pos.x + 50), Math.max(8, window.innerWidth - cardW - 8));
      const cardTop = Math.min(Math.max(8, pos.y > window.innerHeight / 2 ? pos.y - cardH + 30 : pos.y + 50), Math.max(8, window.innerHeight - cardH - 8));

      return h(
        'div',
        { className: 'fn-dock' },
        open
          ? h(
              'div',
              { className: 'fn-dock-card', style: { left: `${cardLeft}px`, top: `${cardTop}px` } },
              h(
                'div',
                { className: 'fn-dock-head' },
                h(
                  'div',
                  { className: 'fn-dock-head-title' },
                  h('div', { className: 'fn-dock-head-icon' }, h(PencilIcon, { size: 14 })),
                  h('span', null, tr('panelTitle')),
                ),
                h('button', { className: 'fn-icon-btn', title: tr('close'), onClick: () => setOpen(false) }, h(CloseIcon, { size: 13 })),
              ),
              h(
                'div',
                { className: 'fn-tabs', style: { padding: 0 }, role: 'tablist' },
                h(
                  'button',
                  { className: `fn-tab${dockTab === 'capture' ? ' active' : ''}`, role: 'tab', onClick: () => setDockTab('capture') },
                  tr('quickCapture'),
                ),
                h(
                  'button',
                  { className: `fn-tab${dockTab === 'todos' ? ' active' : ''}`, role: 'tab', onClick: () => setDockTab('todos') },
                  tr('tabTodos'),
                  h('span', { className: 'fn-count' }, String(openTodos.length)),
                ),
              ),
              dockTab === 'capture'
                ? [
                    h('textarea', {
                      key: 'ta',
                      ref: taRef,
                      value: text,
                      placeholder: tr('quickPlaceholder'),
                      onChange: (event) => setText(event.target.value),
                      onKeyDown: (event) => {
                        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                          event.preventDefault();
                          save('note');
                        }
                      },
                    }),
                    h(
                      'div',
                      { key: 'actions', className: 'fn-dock-actions' },
                      h('button', { className: 'fn-btn primary', onClick: () => save('note'), disabled: busy || !text.trim() }, tr('saveAsNote')),
                      h('button', { className: 'fn-btn', onClick: () => save('todo'), disabled: busy || !text.trim() }, tr('saveAsTodo')),
                    ),
                  ]
                : h(
                    'div',
                    { className: 'fn-dock-todos' },
                    openTodos.length === 0
                      ? h('div', { className: 'fn-dock-empty' }, tr('noOpenTodos'))
                      : openTodos.map((todo) =>
                          h(
                            'div',
                            { key: todo.id, className: 'fn-dock-todo' },
                            h(
                              'button',
                              {
                                className: 'fn-todo-check',
                                title: tr('markDone'),
                                onClick: (event) => {
                                  event.stopPropagation();
                                  toggleTodo(todo);
                                },
                              },
                              null,
                            ),
                            h(
                              'button',
                              {
                                className: 'fn-dock-todo-body',
                                title: tr('openTodo'),
                                onClick: () => {
                                  if (onOpenTodo) onOpenTodo(todo.id);
                                },
                              },
                              h('div', { className: 'fn-dock-todo-title' }, todoTitle(todo)),
                              h(
                                'div',
                                { className: 'fn-dock-todo-meta' },
                                todo.dueAt ? h('span', { className: `fn-due ${dueClass(todo.dueAt)}` }, h(CalendarIcon, { size: 11 }), ' ', fmtDue(todo.dueAt)) : null,
                                todo.remindAt ? h('span', { className: 'fn-remind-tag' }, h(BellIcon, { size: 11 }), ' ', fmtRemind(todo.remindAt)) : null,
                                todo.priority !== 'normal'
                                  ? h('span', {
                                      className: 'fn-dot',
                                      style: { background: todo.priority === 'high' ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-state-idle-primary)' },
                                    })
                                  : null,
                                todo.priority !== 'normal' ? h('span', null, todo.priority === 'high' ? tr('priorityHighShort') : tr('priorityLowShort')) : null,
                              ),
                            ),
                          ),
                        ),
                  ),
              h(
                'div',
                { className: 'fn-dock-flash' },
                flash || null,
                onOpenPanel
                  ? h('button', { className: 'fn-btn ghost', style: { height: 24, padding: '0 8px' }, onClick: onOpenPanel }, tr('openNotebook'))
                  : null,
              ),
            )
          : null,
        h(
          'button',
          {
            className: 'fn-dock-btn',
            style: { left: `${pos.x}px`, top: `${pos.y}px` },
            title: tr('quickCaptureTitle'),
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel: () => {
              dragRef.current = null;
            },
            onClick: (event) => event.preventDefault(),
          },
          h(PencilIcon, { size: 18 }),
          openTodos.length > 0
            ? h('span', { className: 'fn-dock-badge' }, openTodos.length > 99 ? '99+' : String(openTodos.length))
            : null,
        ),
        h(
          'div',
          { className: 'fn-toast-wrap' },
          toasts.map((t) =>
            h(
              'div',
              { key: t.id, className: 'fn-toast' },
              h('div', { className: 'fn-toast-icon' }, h(BellIcon, { size: 16 })),
              h(
                'div',
                { className: 'fn-toast-body' },
                h('div', { className: 'fn-toast-title' }, t.title),
                t.note ? h('div', { className: 'fn-toast-sub' }, t.note) : null,
                h('div', { className: 'fn-toast-sub' }, tr('remindAtTime', { time: fmtRemind(t.at) })),
                h(
                  'div',
                  { className: 'fn-toast-actions' },
                  h('button', { className: 'fn-btn ghost', onClick: () => snooze(t.id, '10m') }, tr('snooze10m')),
                  h('button', { className: 'fn-btn ghost', onClick: () => snooze(t.id, '1h') }, tr('snooze1h')),
                  h('button', { className: 'fn-btn ghost', onClick: () => snooze(t.id, 'tomorrow') }, tr('snoozeTomorrow')),
                ),
              ),
              h(
                'button',
                {
                  className: 'fn-icon-btn',
                  title: tr('gotIt'),
                  onClick: () => setToasts((prev) => prev.filter((x) => x.id !== t.id)),
                },
                h(CloseIcon, { size: 13 }),
              ),
            ),
          ),
        ),
        chatConvert
          ? h(ConvertTodoDialog, {
              initial: chatConvert,
              onClose: () => {
                convertDialog.value = null;
                setChatConvert(null);
              },
            })
          : null,
      );
    }

    /* ------------------------------------------------------------ */
    /* plugin entry                                                  */
    /* ------------------------------------------------------------ */

    const convertDialog = { listeners: new Set(), value: null };
    function openConvertDialog(initial) {
      convertDialog.value = initial;
      convertDialog.listeners.forEach((fn) => {
        try {
          fn(initial);
        } catch {
          /* ignore */
        }
      });
    }
    function subscribeConvertDialog(fn) {
      convertDialog.listeners.add(fn);
      return () => {
        convertDialog.listeners.delete(fn);
      };
    }

    function ChatSelectionAction({ readText, clearSelection, dismiss }) {
      useLocaleReload();
      const [busy, setBusy] = useState(false);

      async function save() {
        if (busy) return;
        const text = readText ? readText() : '';
        const content = String(text || '').trim();
        if (!content) {
          store.notify(tr('noSelectionText'));
          return;
        }
        setBusy(true);
        try {
          await store.mutate('POST', '/notes', { title: '', content, tags: [] });
          store.notify(tr('savedToNotebook'));
          try {
            if (clearSelection) clearSelection();
          } catch {
            /* ignore */
          }
          try {
            if (dismiss) dismiss();
          } catch {
            /* ignore */
          }
        } catch (error) {
          store.notify(tr('saveFailed', { message: error.message }));
        } finally {
          setBusy(false);
        }
      }

      return h(
        'button',
        { type: 'button', className: 'fn-sel-action', title: tr('saveSelectionTitle'), onClick: save, disabled: busy },
        h(NotebookIcon, { size: 13 }),
        tr('saveToNotebook'),
      );
    }

    function ChatSelectionTodoAction({ readText, clearSelection, dismiss }) {
      useLocaleReload();

      function convert() {
        const text = readText ? readText() : '';
        const content = String(text || '').trim();
        if (!content) {
          store.notify(tr('noSelectionText'));
          return;
        }
        const lines = content.split('\n').map((item) => item.trim()).filter(Boolean);
        const title = (lines[0] || content).slice(0, 120);
        const note = lines.slice(1).join('\n').trim();
        openConvertDialog({ title, note });
        try {
          if (clearSelection) clearSelection();
        } catch {
          /* ignore */
        }
        try {
          if (dismiss) dismiss();
        } catch {
          /* ignore */
        }
      }

      return h(
        'button',
        { type: 'button', className: 'fn-sel-action', title: tr('saveSelectionTodoTitle'), onClick: convert },
        h(CheckIcon, { size: 13 }),
        tr('saveAsTodo'),
      );
    }

    function assistantBlocksText(blocks) {
      if (!Array.isArray(blocks)) return '';
      return blocks
        .filter((block) => block && block.kind === 'text' && typeof block.text === 'string')
        .map((block) => block.text)
        .join('');
    }

    function messageTextFromChat(snapshot, messageId) {
      if (!snapshot || !snapshot.nodes || typeof snapshot.nodes.values !== 'function') return '';
      for (const node of snapshot.nodes.values()) {
        if (!node || !node.data) continue;
        if (node.kind === 'turn-tail') {
          const closing = node.data.closing;
          if (closing && closing.finalNode && closing.finalNode.messageId === messageId) {
            return assistantBlocksText(closing.blocks);
          }
        } else if (node.kind === 'assistant-step') {
          if (node.data.finalNode && node.data.finalNode.messageId === messageId) {
            return assistantBlocksText(node.data.blocks);
          }
        }
      }
      return '';
    }

    function SaveMessageAction({ messageId, useChat }) {
      useLocaleReload();
      const [busy, setBusy] = useState(false);
      const [saved, setSaved] = useState(false);
      const text = useChat((snapshot) => messageTextFromChat(snapshot, messageId));

      async function save() {
        if (busy) return;
        const content = String(text || '').trim();
        if (!content) {
          store.notify(tr('noMessageText'));
          return;
        }
        setBusy(true);
        try {
          await store.mutate('POST', '/notes', { title: '', content, tags: [] });
          setSaved(true);
          store.notify(tr('savedToNotebook'));
          window.setTimeout(() => setSaved(false), 1600);
        } catch (error) {
          store.notify(tr('saveFailed', { message: error.message }));
        } finally {
          setBusy(false);
        }
      }

      return h(
        'button',
        {
          type: 'button',
          className: 'fn-msg-action',
          title: tr('saveToNotebook'),
          'aria-label': tr('saveToNotebook'),
          'data-action-ongoing': busy ? '' : undefined,
          onClick: save,
        },
        saved ? h(CheckIcon, { size: 15 }) : h(NotebookIcon, { size: 15 }),
      );
    }

    function apply(ctx) {
      const disposers = [];
      const add = (dispose) => {
        if (typeof dispose === 'function') disposers.push(dispose);
      };

      add(injectStyles());

      try {
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          add(ctx.locale.register(LOCALE_NS, MESSAGES));
        }
      } catch (error) {
        console.error('[dsh-fm-notebook] locale registration failed:', error);
      }
      try {
        if (ctx.locale && typeof ctx.locale.subscribe === 'function') {
          const refresh = () => {
            try {
              syncLocale(typeof ctx.locale.getSnapshot === 'function' ? ctx.locale.getSnapshot() : undefined);
            } catch {
              /* ignore */
            }
          };
          try {
            refresh();
          } catch {
            /* ignore */
          }
          add(ctx.locale.subscribe(refresh));
        }
      } catch (error) {
        console.error('[dsh-fm-notebook] locale subscription failed:', error);
      }

      const selectPanel = (id) => {
        try {
          if (ctx.layout && typeof ctx.layout.selectPanel === 'function') ctx.layout.selectPanel(id);
        } catch {
          /* ignore */
        }
      };

      const closePanel = async () => {
        await store.flushPending();
        selectPanel(null);
      };

      function Page() {
        return h(NotebookPage, { onClose: closePanel });
      }

      function DockWrap() {
        return h(QuickDock, {
          onOpenPanel: () => selectPanel(PANEL_ID),
          onOpenTodo: (id) => {
            store.requestSelect('todo', id);
            selectPanel(PANEL_ID);
          },
        });
      }

      try {
        add(
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: PANEL_ORDER, label: () => tr('panelLabel'), locale: LOCALE_NS }, PanelIcon),
          ),
        );
      } catch (error) {
        console.error('[dsh-fm-notebook] panellist registration failed:', error);
      }
      try {
        add(ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: LOCALE_NS }, Page)));
      } catch (error) {
        console.error('[dsh-fm-notebook] main registration failed:', error);
      }
      try {
        add(
          ctx.slots.inject('shell.overlay', () =>
            ctx.slots.register({ name: 'shell.overlay', id: 'fm-notebook-quick', order: 62, locale: LOCALE_NS }, DockWrap),
          ),
        );
      } catch (error) {
        console.error('[dsh-fm-notebook] overlay registration failed:', error);
      }
      try {
        add(
          ctx.slots.inject('conversation.chat.selection-actions', () =>
            ctx.slots.register(
              { name: 'conversation.chat.selection-actions', id: 'fm-notebook-save', order: 10, label: () => tr('saveToNotebook'), locale: LOCALE_NS },
              ChatSelectionAction,
            ),
          ),
        );
      } catch (error) {
        console.error('[dsh-fm-notebook] selection action registration failed:', error);
      }
      try {
        add(
          ctx.slots.inject('conversation.chat.selection-actions', () =>
            ctx.slots.register(
              { name: 'conversation.chat.selection-actions', id: 'fm-notebook-save-todo', order: 11, label: () => tr('saveAsTodo'), locale: LOCALE_NS },
              ChatSelectionTodoAction,
            ),
          ),
        );
      } catch (error) {
        console.error('[dsh-fm-notebook] selection todo action registration failed:', error);
      }
      try {
        add(
          ctx.slots.inject('conversation.chat.assistant-actions', () =>
            ctx.slots.register(
              { name: 'conversation.chat.assistant-actions', id: 'fm-notebook-save-msg', order: 30, label: () => tr('saveToNotebook'), locale: LOCALE_NS },
              SaveMessageAction,
            ),
          ),
        );
      } catch (error) {
        console.error('[dsh-fm-notebook] message action registration failed:', error);
      }

      const cleanup = () => {
        for (const dispose of disposers.splice(0)) {
          try {
            dispose();
          } catch {
            /* ignore */
          }
        }
      };

      try {
        if (typeof ctx.on === 'function') ctx.on('dispose', cleanup);
      } catch {
        /* ignore */
      }

      return cleanup;
    }

    return {
      inject: ['slots', 'layout', 'locale'],
      apply,
    };
  },
});
