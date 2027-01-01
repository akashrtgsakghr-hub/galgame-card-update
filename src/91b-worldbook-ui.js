/* ══════════════════════════════════════════════════════════════════════
   世界书工坊 · 界面（v5.21.0）

   三页：列表 → 详情（条目表） → 条目编辑器。
   为什么不用 showModalDialog：它把宽度锁在 460px、正文区不可滚动，
   世界书条目动辄几千字，塞在那种弹窗里没法写。这里单独开一个大一点的容器，
   内部自己滚，移动端整屏。

   交互全部走一个委托的 click 处理器（data-act），不逐个绑事件 ——
   每次翻页都重建 DOM，逐个绑会漏、会重复绑。
   ══════════════════════════════════════════════════════════════════════ */

let _wbUi = null;

function wbUiEsc(v) { return escapeFeatureHtml(v == null ? '' : v); }

function wbUiStyle() {
  return '<style id="moon-wb-style">' +
    '.mpwb-mask{--wb-bg:#f3ece0;--wb-low:#ece3d3;--wb-mid:#e5dac6;--wb-ink:#2b2118;--wb-ink2:#5c4b3b;--wb-ink3:#85725e;--wb-pri:#4b382a;--wb-onpri:#f6efe4;--wb-brass:#7f5a30;--wb-line:#bfa98e;--wb-soft:#d6c6ad;--wb-warn:#943d2e;--wb-mask:rgba(28,22,16,.76);position:fixed;inset:0;z-index:2147483652;background:var(--wb-mask);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;-webkit-overflow-scrolling:touch;}' +
    ':root[data-mp-parchment="night"] .mpwb-mask,.mpwb-mask[data-mp-theme="night"]{--wb-bg:#1e1813;--wb-low:#261e18;--wb-mid:#2f261e;--wb-ink:#ede3d2;--wb-ink2:#c5b59e;--wb-ink3:#968571;--wb-pri:#cfa666;--wb-onpri:#1e160e;--wb-brass:#d4ad6c;--wb-line:#5e4d3b;--wb-soft:#43372b;--wb-warn:#d26d54;--wb-mask:rgba(14,10,7,.84);}' +
    '.mpwb-wrap{width:100%;max-width:820px;height:86dvh;max-height:86vh;display:flex;flex-direction:column;background:var(--wb-bg);color:var(--wb-ink);border:1px solid var(--wb-line);border-radius:6px;box-shadow:inset 0 0 0 6px var(--wb-bg),inset 0 0 0 7px var(--wb-soft),0 24px 60px rgba(18,13,9,.52);font-family:"PingFang SC","Microsoft YaHei",-apple-system,sans-serif;overflow:hidden;box-sizing:border-box;}' +
    '.mpwb-head{display:flex;align-items:center;gap:10px;padding:14px 20px;border-bottom:1px solid var(--wb-soft);flex:0 0 auto;background:var(--wb-low);}' +
    '.mpwb-head b{font:600 15px/1.3 "Songti SC","STSong","Noto Serif SC",Georgia,serif;color:var(--wb-ink);letter-spacing:.05em;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.mpwb-head small{font:11px/1.2 "PingFang SC","Microsoft YaHei",sans-serif;color:var(--wb-ink3);font-weight:400;margin-left:8px;}' +
    '.mpwb-x{width:32px;height:32px;flex:0 0 auto;border-radius:4px;border:1px solid var(--wb-line);background:var(--wb-bg);color:var(--wb-ink2);font:500 13px/1 "PingFang SC",sans-serif;cursor:pointer;transition:background-color 140ms ease,border-color 140ms ease,color 140ms ease;}' +
    '.mpwb-x:hover{background:var(--wb-pri);color:var(--wb-onpri);border-color:var(--wb-pri);}' +
    '.mpwb-body{flex:1 1 auto;overflow-y:auto;overflow-x:hidden;padding:16px 20px 22px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}' +
    '.mpwb-sec{font:600 12px/1.3 "Songti SC","STSong","Noto Serif SC",Georgia,serif;color:var(--wb-brass);letter-spacing:.08em;margin:16px 0 9px;display:flex;align-items:center;gap:8px;}' +
    '.mpwb-sec:first-child{margin-top:2px;}' +
    '.mpwb-sec i{flex:1;height:1px;background:var(--wb-soft);display:block;}' +
    '.mpwb-row{display:flex;align-items:center;gap:10px;padding:11px 14px;background:var(--wb-low);border:1px solid var(--wb-soft);border-left:2px solid var(--wb-line);border-radius:4px;margin-bottom:9px;transition:border-color 140ms ease,background-color 140ms ease;}' +
    '.mpwb-row:hover{border-color:var(--wb-brass);background:var(--wb-mid);}' +
    '.mpwb-row.on{border-color:var(--wb-brass);border-left-color:var(--wb-brass);background:var(--wb-mid);}' +
    '.mpwb-row .nm{flex:1;min-width:0;}' +
    '.mpwb-row .nm b{display:block;font:600 13.5px/1.35 "PingFang SC","Microsoft YaHei",sans-serif;color:var(--wb-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.mpwb-row .nm>span{display:block;font-size:11.5px;color:var(--wb-ink2);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.6;}' +
    '.mpwb-bt{flex:0 0 auto;min-height:32px;padding:6px 12px;border-radius:4px;border:1px solid var(--wb-line);background:var(--wb-bg);color:var(--wb-ink);font:600 11.5px/1.2 "PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer;white-space:nowrap;transition:border-color 140ms ease,background-color 140ms ease;}' +
    '.mpwb-bt:hover{border-color:var(--wb-brass);background:var(--wb-mid);}' +
    '.mpwb-bt.pri{border-color:var(--wb-pri);background:var(--wb-pri);color:var(--wb-onpri);}' +
    '.mpwb-bt.pri:hover{opacity:.9;}' +
    '.mpwb-bt.warn{border-color:var(--wb-warn);background:transparent;color:var(--wb-warn);}' +
    '.mpwb-bt.on{border-color:var(--wb-pri);background:var(--wb-pri);color:var(--wb-onpri);}' +
    '.mpwb-bt:disabled{opacity:.42;cursor:not-allowed;}' +
    '.mpwb-in,.mpwb-ta{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:4px;border:1px solid var(--wb-line);background:var(--wb-bg);color:var(--wb-ink);font-size:12.5px;font-family:inherit;line-height:1.6;}' +
    '.mpwb-in:focus,.mpwb-ta:focus{outline:none;border-color:var(--wb-brass);box-shadow:0 0 0 2px var(--wb-soft);}' +
    '.mpwb-ta{resize:vertical;min-height:120px;}' +
    '.mpwb-field{margin-bottom:12px;}' +
    '.mpwb-field label{display:block;font:600 11.5px/1.3 "PingFang SC","Microsoft YaHei",sans-serif;color:var(--wb-ink2);margin-bottom:5px;}' +
    '.mpwb-hint{font-size:11.5px;line-height:1.7;color:var(--wb-ink2);background:var(--wb-low);border:1px solid var(--wb-soft);border-left:2px solid var(--wb-brass);border-radius:4px;padding:10px 12px;margin-bottom:11px;}' +
    '.mpwb-hint b{color:var(--wb-ink);}' +
    '.mpwb-tools{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0;}.mpwb-acts{display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:8px;padding-top:8px;border-top:1px solid var(--wb-soft);}' +
    '.mpwb-empty{padding:18px;text-align:center;font-size:12px;color:var(--wb-ink3);border:1px dashed var(--wb-line);border-radius:4px;}' +
    '.mpwb-tag{display:inline-block;font:600 10px/1.3 "PingFang SC",sans-serif;padding:2px 7px;margin-right:5px;border-radius:3px;border:1px solid var(--wb-soft);background:var(--wb-bg);color:var(--wb-ink2);white-space:nowrap;flex:0 0 auto;}' +
    '.mpwb-tag.moon{border-color:var(--wb-brass);color:var(--wb-brass);}' +
    '.mpwb-tag.st{border-color:var(--wb-line);color:var(--wb-ink2);}' +
    '.mpwb-tag.off{border-color:var(--wb-warn);color:var(--wb-warn);}' +
    '.mpwb-tag.warn{border-color:var(--wb-brass);color:var(--wb-brass);}' +
    '.mpwb-kv{font-size:10.5px;color:var(--wb-ink3);line-height:1.7;margin-top:6px;word-break:break-all;}' +
    '@media (max-width:640px){.mpwb-mask{padding:0;}.mpwb-wrap{max-width:none;height:100dvh;max-height:100dvh;border-radius:0;border:0;box-shadow:none;}.mpwb-body{padding:11px 12px 22px;}.mpwb-in,.mpwb-ta{font-size:16px;}.mpwb-ta{min-height:38dvh;}}' +
    '</style>';
}

function wbUiToast(msg, kind) {
  try { toast(msg, kind || 'info'); } catch (e) {}
}
/* 剪贴板：只在国内常见的安全上下文里能用，失败就返回 false 让调用方换个说法 */
function wbUiCopyText(text) {
  try {
    const nav = mainWin.navigator || (typeof navigator !== 'undefined' ? navigator : null);
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      nav.clipboard.writeText(String(text));
      return true;
    }
  } catch (e) {}
  return false;
}

/* ── 打开 ───────────────────────────────────────────────────── */
function openWorldbookManager(initialPage) {
  let mask = mainDoc.getElementById('moon-wb-mask');
  if (mask) { try { mask.remove(); } catch (e) {} }
  /* 样式挂进 head 而不是塞进 mask 内部，防止酒馆主题规则覆盖或重复挂载；
     同时在 mask 上直接写 inline 定位与视口宽高，彻底免疫酒馆 body > div 主题覆盖导致塌缩。 */
  try {
    let st = mainDoc.getElementById('moon-wb-style');
    if (!st) {
      const tmp = mainDoc.createElement('div');
      tmp.innerHTML = wbUiStyle();
      const sNode = tmp.querySelector('style');
      if (sNode && mainDoc.head) mainDoc.head.appendChild(sNode);
    }
  } catch (e) {}
  mask = mainDoc.createElement('div');
  mask.id = 'moon-wb-mask';
  mask.className = 'mpwb-mask';
  const isNarrow = (mainWin && mainWin.innerWidth ? mainWin.innerWidth : 1280) <= 640;
  mask.style.cssText = 'position:fixed !important;top:0 !important;left:0 !important;right:0 !important;bottom:0 !important;width:100vw !important;height:100vh !important;height:100dvh !important;max-width:none !important;max-height:none !important;margin:0 !important;z-index:2147483652 !important;display:flex !important;align-items:center !important;justify-content:center !important;padding:' + (isNarrow ? '0' : '16px') + ' !important;box-sizing:border-box !important;background:radial-gradient(circle at 50% 28%,rgba(30,22,36,.84) 0%,rgba(10,7,13,.94) 100%) !important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);';
  mask.innerHTML =
    '<div class="mpwb-wrap" id="moon-wb-wrap" style="width:100%;max-width:' + (isNarrow ? '100vw' : '780px') + ';height:' + (isNarrow ? '100dvh' : '86dvh') + ';max-height:' + (isNarrow ? '100dvh' : 'calc(100dvh - 28px)') + ';display:flex;flex-direction:column;">' +
    '<div class="mpwb-head"><b id="moon-wb-title">世界书工坊</b><button type="button" class="mpwb-x" data-act="close" aria-label="关闭世界书工坊" title="关闭">✕</button></div>' +
    '<div class="mpwb-body" id="moon-wb-body"></div>' +
    '</div>';
  mountMoonOverlay(mask);
  _wbUi = {
    page: initialPage || 'list',
    bookId: '',
    entryIdx: -1,
    delArmed: '',
    importText: '',
    importName: '',
    search: '',
    entrySearch: ''
  };
  /* Esc 优先关闭世界书工坊本身，绝不把底下月相主面板误关掉 */
  if (mainWin.__moonWbEscHandler) {
    try { mainDoc.removeEventListener('keydown', mainWin.__moonWbEscHandler, true); } catch (e) {}
  }
  mainWin.__moonWbEscHandler = function(ev) {
    if (!ev || ev.key !== 'Escape') return;
    if (!mainDoc.getElementById('moon-wb-mask')) return;
    /* 若工坊上方又弹出了二次确认 modal，先让 modal 处理 */
    if (mainDoc.getElementById('moon-modal-mask') || mainDoc.getElementById('moon-loading-mask')) return;
    ev.preventDefault();
    ev.stopPropagation();
    closeWorldbookManager();
  };
  mainDoc.addEventListener('keydown', mainWin.__moonWbEscHandler, true);
  mask.addEventListener('click', function(e) {
    if (e.target === mask) { closeWorldbookManager(); return; }
    const el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || !mask.contains(el)) return;
    wbUiAct(el.getAttribute('data-act'), el);
  });
  /* 搜索框只过滤 DOM，不重建 —— 重建会把焦点和光标位置弄丢 */
  mask.addEventListener('input', function(e) {
    const t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-filter') === 'books') {
      _wbUi.search = String(t.value || '');
      wbUiFilterBooks();
    } else if (t.getAttribute('data-filter') === 'entries') {
      _wbUi.entrySearch = String(t.value || '');
      wbUiFilterEntries();
    }
  });
  wbUiRender();
}

function closeWorldbookManager() {
  if (mainWin.__moonWbEscHandler) {
    try { mainDoc.removeEventListener('keydown', mainWin.__moonWbEscHandler, true); } catch (e) {}
    mainWin.__moonWbEscHandler = null;
  }
  const mask = mainDoc.getElementById('moon-wb-mask');
  if (mask) { try { mask.remove(); } catch (e) {} }
  _wbUi = null;
  try { injectMoonWorldbookPrompt(); } catch (e) {}
}

/* ── 渲染 ───────────────────────────────────────────────────── */
function wbUiRender() {
  const body = mainDoc.getElementById('moon-wb-body');
  if (!body || !_wbUi) return;
  const title = mainDoc.getElementById('moon-wb-title');
  if (_wbUi.page === 'entry') {
    const book = wbGetBook(_wbUi.bookId);
    const e = book && book.entries ? book.entries[_wbUi.entryIdx] : null;
    if (title) title.innerHTML = '编辑条目<small>' + wbUiEsc(book ? book.name : '') + '</small>';
    body.innerHTML = e ? wbUiEntryHtml(book, e, _wbUi.entryIdx) : wbUiEmptyHtml('这个条目已经不在了。');
  } else if (_wbUi.page === 'detail') {
    const book = wbGetBook(_wbUi.bookId);
    if (title) title.innerHTML = '世界书详情';
    body.innerHTML = book ? wbUiDetailHtml(book) : wbUiEmptyHtml('这本世界书已经不在了。');
  } else if (_wbUi.page === 'import') {
    if (title) title.innerHTML = '导入世界书<small>JSON</small>';
    body.innerHTML = wbUiImportHtml();
  } else {
    if (title) title.innerHTML = '世界书工坊<small>' + wbUiEsc(wbSummaryLine()) + '</small>';
    body.innerHTML = wbUiListHtml();
    wbUiFilterBooks();
  }
  body.scrollTop = 0;
  if (_wbUi.page === 'import') { try { wbUiBindFileInput(); } catch (e) {} }
}

function wbUiEmptyHtml(msg) {
  return '<div class="mpwb-empty">' + wbUiEsc(msg) + '</div>' +
    '<div class="mpwb-tools"><button class="mpwb-bt" data-act="back-list">◀ 回列表</button></div>';
}

function wbUiToggleBtn(on, labelOn, labelOff) {
  return '<button class="mpwb-bt ' + (on ? 'on' : '') + '">' + (on ? labelOn : labelOff) + '</button>';
}

/* ── 第一页：列表 ───────────────────────────────────────────── */
function wbUiListHtml() {
  const lib = wbReadLib();
  const ext = wbExternalState();
  const books = lib.books;
  const master = lib.external.master === true;

  let html = '';
  html += '<div class="mpwb-hint">' +
    '<b>两类世界书，两种管法：</b><br>' +
    '· <b>酒馆里的</b> —— 月相只开/关它的启用，正文一个字都不动；关掉接管会还回原来的开关状态。<br>' +
    '· <b>月相自有的</b> —— 存在脚本里，能在这里直接写、改、删、导出；启用后由月相自己注入给 AI。' +
    '</div>';

  html += '<div class="mpwb-row ' + (master ? 'on' : '') + '">' +
    '<div class="nm"><b>接管酒馆世界书的启用状态</b><span>' +
    (master ? '开着：下面勾选的书会被月相打开；关掉这个开关就全部还原。' : '关着：只是记下你想用哪些书，不动酒馆的开关。') +
    '</span></div>' +
    '<button class="mpwb-bt ' + (master ? 'on' : '') + '" data-act="toggle-master">' + (master ? '接管中' : '未接管') + '</button>' +
    '</div>';

  /* 外部书 */
  html += '<div class="mpwb-sec">酒馆外部世界书 <i></i>' + (ext.names.length ? ext.names.length + ' 本' : '') + '</div>';
  html += '<input class="mpwb-in" data-filter="books" placeholder="搜索书名…" value="' + wbUiEsc(_wbUi.search) + '" style="margin-bottom:8px;">';
  if (!ext.names.length) {
    html += '<div class="mpwb-empty">没读到酒馆的世界书列表。<br>确认酒馆里已经有世界书，再点右上角关闭重开一次。</div>';
  } else {
    ext.names.forEach(function(name) {
      const picked = lib.external.selected[name] === true;
      const liveOn = ext.enabled[name] === true;
      const drift = wbExternalDrift(name);
      const tags = '<span class="mpwb-tag st">酒馆</span>' +
        (liveOn ? '<span class="mpwb-tag">已启用</span>' : '<span class="mpwb-tag off">未启用</span>') +
        (drift ? '<span class="mpwb-tag warn">被改过</span>' : '');
      html += '<div class="mpwb-row ' + (picked ? 'on' : '') + '" data-book-row="' + wbUiEsc(name) + '" data-search="' + wbUiEsc(name.toLowerCase()) + '">' +
        '<div class="nm"><b>' + wbUiEsc(name) + '</b><span>' + tags + '</span></div>' +
        '<button class="mpwb-bt ' + (picked ? 'on' : '') + '" data-act="ext-pick" data-name="' + wbUiEsc(name) + '" data-on="' + (picked ? '1' : '0') + '">' + (picked ? '已选' : '选它') + '</button>' +
        '</div>';
    });
    html += '<div class="mpwb-tools"><button class="mpwb-bt" data-act="reload-ext">重新读一遍酒馆的书单</button></div>';
  }

  /* 自有书 */
  html += '<div class="mpwb-sec">月相自有世界书 <i></i>' + (books.length ? books.length + ' 本' : '') + '</div>';
  if (!books.length) {
    html += '<div class="mpwb-empty">还没有自有世界书。<br>点下面「导入 JSON」把现成的搬进来，或者「新建一本」从空白写。</div>';
  } else {
    books.forEach(function(b) {
      const on = b.enabled !== false;
      const n = (b.entries || []).length;
      const onN = (b.entries || []).filter(wbEntryEnabled).length;
      html += '<div class="mpwb-row ' + (on ? 'on' : '') + '" data-book-row="' + wbUiEsc(b.name) + '" data-search="' + wbUiEsc((b.name + ' ' + (b.entries || []).map(wbEntryTitle).join(' ')).toLowerCase()) + '">' +
        '<div class="nm"><b>' + wbUiEsc(b.name) + '</b><span><span class="mpwb-tag moon">月相</span> ' + n + ' 条（启用 ' + onN + '）· ' + (on ? '注入中' : '已停用') + '</span></div>' +
        '<button class="mpwb-bt ' + (on ? 'on' : '') + '" data-act="toggle-book" data-id="' + wbUiEsc(b.id) + '">' + (on ? '开' : '关') + '</button>' +
        '<button class="mpwb-bt pri" data-act="open-book" data-id="' + wbUiEsc(b.id) + '">打开</button>' +
        '</div>';
    });
  }
  html += '<div class="mpwb-tools">' +
    '<button class="mpwb-bt pri" data-act="go-import">导入 JSON</button>' +
    '<button class="mpwb-bt" data-act="new-book">新建一本</button>' +
    '</div>';
  return html;
}

function wbUiFilterBooks() {
  const body = mainDoc.getElementById('moon-wb-body');
  if (!body) return;
  const q = String(_wbUi && _wbUi.search || '').trim().toLowerCase();
  body.querySelectorAll('[data-book-row]').forEach(function(row) {
    const hay = String(row.getAttribute('data-search') || '');
    row.style.display = (!q || hay.indexOf(q) >= 0) ? '' : 'none';
  });
}
function wbUiFilterEntries() {
  const body = mainDoc.getElementById('moon-wb-body');
  if (!body) return;
  const q = String(_wbUi && _wbUi.entrySearch || '').trim().toLowerCase();
  body.querySelectorAll('[data-entry-row]').forEach(function(row) {
    const hay = String(row.getAttribute('data-search') || '');
    row.style.display = (!q || hay.indexOf(q) >= 0) ? '' : 'none';
  });
}

/* ── 第二页：详情 ───────────────────────────────────────────── */
function wbUiDetailHtml(book) {
  const lib = wbReadLib();
  const on = book.enabled !== false;
  const entries = Array.isArray(book.entries) ? book.entries : [];
  let html = '';
  html += '<div class="mpwb-tools" style="margin-top:0;">' +
    '<button class="mpwb-bt" data-act="back-list">◀ 回列表</button>' +
    '<button class="mpwb-bt ' + (on ? 'on' : '') + '" data-act="toggle-book" data-id="' + wbUiEsc(book.id) + '">' + (on ? '注入中' : '已停用') + '</button>' +
    '<button class="mpwb-bt" data-act="export-book" data-id="' + wbUiEsc(book.id) + '">导出 JSON</button>' +
    '<button class="mpwb-bt" data-act="copy-book" data-id="' + wbUiEsc(book.id) + '">复制这本</button>' +
    '<button class="mpwb-bt warn" data-act="delete-book" data-id="' + wbUiEsc(book.id) + '">' + (_wbUi.delArmed === 'book:' + book.id ? '真的删除？再点一次' : '删除这本') + '</button>' +
    '</div>';

  html += '<div class="mpwb-row" style="align-items:flex-start;">' +
    '<div class="nm"><label style="font-size:10.5px;color:#94a3b8;">世界书名称</label>' +
    '<input class="mpwb-in" id="moon-wb-book-name" value="' + wbUiEsc(book.name) + '" style="margin-top:4px;"></div>' +
    '<button class="mpwb-bt" data-act="rename-book" data-id="' + wbUiEsc(book.id) + '" style="margin-top:16px;">改名</button>' +
    '</div>';

  html += '<div class="mpwb-hint">共 ' + entries.length + ' 条 · 启用 ' + entries.filter(wbEntryEnabled).length + ' 条。<br>' +
    '注入规则：<b>勾了「常驻」的每轮都发</b>；其余要等关键词在最近 4 条消息里出现才发；整本上限 ' + WB_PROMPT_BUDGET + ' 字，超了按顺序截断。' +
    (Object.keys(book.meta || {}).length ? '<br>保留了 ' + Object.keys(book.meta).length + ' 个顶层字段（导出时原样写回）。' : '') +
    '</div>';

  html += '<input class="mpwb-in" data-filter="entries" placeholder="搜索条目（标题 / 关键词 / 正文）…" value="' + wbUiEsc(_wbUi.entrySearch) + '" style="margin-bottom:8px;">';
  html += '<div class="mpwb-tools"><button class="mpwb-bt pri" data-act="new-entry" data-id="' + wbUiEsc(book.id) + '">＋ 新增条目</button></div>';

  if (!entries.length) {
    html += '<div class="mpwb-empty">这本还是空的，点「新增条目」写第一条。</div>';
  }
  entries.forEach(function(e, i) {
    const enabled = wbEntryEnabled(e);
    const keys = wbEntryKeys(e).join('、');
    const sec = wbEntryKeysSecondary(e).join('、');
    const body = wbEntryContent(e).replace(/\s+/g, ' ').slice(0, 60);
    const hay = (wbEntryTitle(e) + ' ' + keys + ' ' + sec + ' ' + wbEntryContent(e)).toLowerCase();
    html += '<div class="mpwb-row" data-entry-row="' + i + '" data-search="' + wbUiEsc(hay) + '" style="flex-wrap:wrap;align-items:flex-start;">' +
      '<div class="nm" style="flex:1 1 100%;">' +
      '<b>' + (i + 1) + '. ' + wbUiEsc(wbEntryTitle(e)) + '</b>' +
      '<span>' + (enabled ? '' : '<span class="mpwb-tag off">已禁用</span> ') +
      (e.constant === true ? '<span class="mpwb-tag moon">常驻</span> ' : '') +
      'order ' + wbEntryOrder(e) + (keys ? ' · 关键词 ' + wbUiEsc(keys.slice(0, 40)) : ' · 无关键词') + '</span>' +
      '<div class="mpwb-kv">' + wbUiEsc(body || '(空正文)') + '</div>' +
      '</div>' +
      '</div>' +
      '<div class="mpwb-acts">' +
      '<button class="mpwb-bt pri" data-act="edit-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + i + '">编辑</button>' +
      '<button class="mpwb-bt" data-act="toggle-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + i + '">' + (enabled ? '禁用' : '启用') + '</button>' +
      '<button class="mpwb-bt" data-act="copy-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + i + '">复制</button>' +
      '<button class="mpwb-bt" data-act="move-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + i + '" data-dir="-1"' + (i === 0 ? ' disabled' : '') + '>↑ 上移</button>' +
      '<button class="mpwb-bt" data-act="move-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + i + '" data-dir="1"' + (i === entries.length - 1 ? ' disabled' : '') + '>↓ 下移</button>' +
      '<button class="mpwb-bt warn" data-act="delete-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + i + '">' + (_wbUi.delArmed === 'entry:' + i ? '真的删除？' : '删除') + '</button>' +
      '</div></div>';
  });
  html += '<div style="height:6px;"></div>';
  return html;
}

/* ── 第三页：条目编辑器 ─────────────────────────────────────── */
const WB_KNOWN_ENTRY_FIELDS = ['uid', 'key', 'keys', 'keysecondary', 'secondary_keys', 'comment', 'name', 'title',
  'content', 'value', 'constant', 'selective', 'order', 'position', 'disable', 'enabled', 'probability',
  'useProbability', 'depth', 'group', 'groupOverride', 'groupWeight', 'scanDepth', 'caseSensitive',
  'matchWholeWords', 'useGroupScoring', 'automationId', 'role', 'vectorized', 'sticky', 'cooldown', 'delay', 'extensions', 'matchPersonaDescription', 'matchCharacterDescription', 'matchCharacterPersonality', 'matchCharacterDepthPrompt', 'matchScenario', 'matchCreatorNotes'];

function wbUiEntryHtml(book, e, idx) {
  const title = wbEntryTitle(e);
  const keys = wbEntryKeys(e).join(', ');
  const sec = wbEntryKeysSecondary(e).join(', ');
  const content = wbEntryContent(e);
  const enabled = wbEntryEnabled(e);
  const others = {};
  Object.keys(e).forEach(function(k) { if (WB_KNOWN_ENTRY_FIELDS.indexOf(k) < 0) others[k] = e[k]; });
  let html = '';
  html += '<div class="mpwb-tools" style="margin-top:0;">' +
    '<button class="mpwb-bt" data-act="back-detail" data-id="' + wbUiEsc(book.id) + '">◀ 回条目表</button>' +
    '<button class="mpwb-bt pri" data-act="save-entry" data-id="' + wbUiEsc(book.id) + '" data-idx="' + idx + '">保存</button>' +
    '<button class="mpwb-bt warn" data-act="delete-entry-here" data-id="' + wbUiEsc(book.id) + '" data-idx="' + idx + '">' + (_wbUi.delArmed === 'entry-here:' + idx ? '真的删除？' : '删除这条') + '</button>' +
    '</div>';

  html += '<div class="mpwb-field"><label>标题 / 条目名（comment）</label>' +
    '<input class="mpwb-in" id="moon-wb-f-title" value="' + wbUiEsc(title === WB_ENTRY_TITLE_FALLBACK ? '' : title) + '" placeholder="给这一条起个名字"></div>';

  html += '<div class="mpwb-field"><label>关键词（英文逗号分隔；条目里的 key）</label>' +
    '<input class="mpwb-in" id="moon-wb-f-keys" value="' + wbUiEsc(keys) + '" placeholder="例如：雨夜, 天台, 告白"></div>';

  html += '<div class="mpwb-field"><label>次要关键词（keysecondary，可留空）</label>' +
    '<input class="mpwb-in" id="moon-wb-f-sec" value="' + wbUiEsc(sec) + '"></div>';

  html += '<div class="mpwb-field"><label>正文</label>' +
    '<textarea class="mpwb-ta" id="moon-wb-f-content" style="min-height:38dvh;" placeholder="这里写设定正文，长一点没关系">' + wbUiEsc(content) + '</textarea></div>';

  html += '<div class="mpwb-row"><div class="nm"><b>启用这一条</b><span>关掉只是不进 prompt，内容还留着</span></div>' +
    '<button class="mpwb-bt ' + (enabled ? 'on' : '') + '" data-act="flip-entry-on" data-id="' + wbUiEsc(book.id) + '" data-idx="' + idx + '">' + (enabled ? '启用中' : '已禁用') + '</button></div>';

  html += '<div class="mpwb-row"><div class="nm"><b>常驻（constant）</b><span>勾上就每轮都发，不靠关键词触发</span></div>' +
    '<button class="mpwb-bt ' + (e.constant === true ? 'on' : '') + '" data-act="flip-entry-constant" data-id="' + wbUiEsc(book.id) + '" data-idx="' + idx + '">' + (e.constant === true ? '常驻' : '按关键词') + '</button></div>';

  html += '<div class="mpwb-field" style="margin-top:11px;"><label>顺序 order（越大越先注入）</label>' +
    '<input class="mpwb-in" id="moon-wb-f-order" type="number" step="1" value="' + wbEntryOrder(e) + '" style="max-width:140px;"></div>';

  if (Object.keys(others).length) {
    html += '<details class="mpwb-kv"><summary style="cursor:pointer;color:#94a3b8;">这一条还有 ' + Object.keys(others).length +
      ' 个字段编辑器不展示（保存时原样保留，导出也带着）</summary>' +
      '<pre style="white-space:pre-wrap;word-break:break-all;font-size:10px;line-height:1.6;color:#94a3b8;margin:8px 0 0;">' +
      wbUiEsc(JSON.stringify(others, null, 2).slice(0, 4000)) + '</pre></details>';
  }
  html += '<div class="mpwb-hint">保存只改上面这些字段，条目里其它键（深度、概率、分组、触发条件等）原样留着，不会丢。</div>';
  return html;
}

/* ── 第四页：导入 ───────────────────────────────────────────── */
function wbUiImportHtml() {
  return '<div class="mpwb-tools" style="margin-top:0;">' +
    '<button class="mpwb-bt" data-act="back-list">◀ 回列表</button>' +
    '<button class="mpwb-bt pri" data-act="do-import">确认导入</button>' +
    '</div>' +
    '<div class="mpwb-hint">支持酒馆导出的世界书 JSON（<b>entries</b> 是对象或数组都行），也支持裸数组。<br>' +
    '导入后归月相自己管，可以直接改；不认识的字段会原样保留，导出时一并写回。</div>' +
    '<div class="mpwb-field"><label>世界书名称（留空就用文件里的 / 文件名）</label>' +
    '<input class="mpwb-in" id="moon-wb-import-name" value="' + wbUiEsc(_wbUi.importName || '') + '" placeholder="例如：雨夜学园设定集"></div>' +
    '<div class="mpwb-field"><label>选择文件</label>' +
    '<input class="mpwb-in" id="moon-wb-import-file" type="file" accept=".json,application/json" style="padding:6px;"></div>' +
    '<div class="mpwb-field"><label>或者直接粘贴 JSON</label>' +
    '<textarea class="mpwb-ta" id="moon-wb-import-text" style="min-height:26dvh;" placeholder="{ &quot;entries&quot;: { ... } }">' + wbUiEsc(_wbUi.importText || '') + '</textarea></div>';
}

/* ── 动作分发 ───────────────────────────────────────────────── */
function wbUiAct(act, el) {
  if (!_wbUi) return;
  const id = el.getAttribute('data-id') || '';
  const idx = parseInt(el.getAttribute('data-idx'), 10);
  const name = el.getAttribute('data-name') || '';
  switch (act) {
    case 'close': closeWorldbookManager(); return;

    case 'back-list':
      _wbUi.page = 'list'; _wbUi.bookId = ''; _wbUi.entryIdx = -1; _wbUi.delArmed = '';
      wbUiRender(); return;

    case 'open-book':
      _wbUi.page = 'detail'; _wbUi.bookId = id; _wbUi.entryIdx = -1; _wbUi.delArmed = ''; _wbUi.entrySearch = '';
      wbUiRender(); return;

    case 'back-detail':
      _wbUi.page = 'detail'; _wbUi.bookId = id; _wbUi.delArmed = '';
      wbUiRender(); return;

    case 'go-import':
      _wbUi.page = 'import'; _wbUi.importText = ''; _wbUi.importName = '';
      wbUiRender(); return;

    case 'reload-ext':
      wbUiRender(); wbUiToast('已重新读取酒馆书单', 'info'); return;

    case 'toggle-master': {
      const lib = wbReadLib();
      const next = !(lib.external.master === true);
      const r = wbSetMaster(next);
      if (next) {
        wbUiToast('接管已打开：' + (r.done || []).length + ' 本已启用' + ((r.failed || []).length ? '，' + r.failed.length + ' 本没找到' : ''), 'info');
      } else {
        const kept = (r.keptByPlayer || []).length;
        wbUiToast('已还原' + ((r.restored || []).length) + ' 本' + (kept ? '；' + kept + ' 本你自己改过，没动' : ''), 'info');
      }
      wbUiRender(); return;
    }

    case 'ext-pick': {
      const on = el.getAttribute('data-on') !== '1';
      const r = wbSelectExternal(name, on);
      if (on && r && r.ok === false) {
        wbUiToast(r.reason === 'no-ui' ? '读不到酒馆的世界书开关，去酒馆「世界书」面板手动勾一下' : '这本在酒馆里已经不存在了', 'warning');
      } else if (on && r && r.pending) {
        wbUiToast('已记下。打开「接管」后才会真正去开酒馆的开关', 'info');
      }
      wbUiRender(); return;
    }

    case 'toggle-book': {
      const on = wbToggleBook(id);
      wbUiToast(on ? '已启用，下一轮生成会带上它' : '已停用', 'info');
      wbUiRender(); return;
    }

    case 'rename-book': {
      const input = mainDoc.getElementById('moon-wb-book-name');
      const v = input ? String(input.value || '').trim() : '';
      if (!v) { wbUiToast('名字不能为空', 'warning'); return; }
      wbRenameBook(id, v);
      wbUiToast('改好了', 'info');
      wbUiRender(); return;
    }

    case 'copy-book': {
      const cp = wbCopyBook(id);
      wbUiToast(cp ? '已复制成《' + cp.name + '》' : '复制失败', cp ? 'info' : 'warning');
      wbUiRender(); return;
    }

    case 'delete-book': {
      const armed = 'book:' + id;
      if (_wbUi.delArmed !== armed) { _wbUi.delArmed = armed; wbUiRender(); return; }
      wbDeleteBook(id);
      _wbUi.delArmed = '';
      _wbUi.page = 'list'; _wbUi.bookId = '';
      wbUiToast('已删除', 'info');
      wbUiRender(); return;
    }

    case 'export-book': {
      const book = wbGetBook(id);
      if (!book) return;
      const json = wbExportWorldbook(book);
      const safeName = String(book.name || 'worldbook').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
      try {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = mainDoc.createElement('a');
        a.href = url; a.download = safeName + '.json';
        mainDoc.body.appendChild(a); a.click();
        setTimeout(function() { try { URL.revokeObjectURL(url); a.remove(); } catch (e) {} }, 1200);
        wbUiToast('已导出 ' + safeName + '.json（' + (book.entries || []).length + ' 条）', 'success');
      } catch (e) {
        /* 下载被拦（iOS 内嵌浏览器 / 权限）时退到剪贴板，让玩家自己粘出去 */
        if (wbUiCopyText(json)) wbUiToast('浏览器不让直接下载，已把 JSON 复制到剪贴板', 'info');
        else wbUiToast('导出失败：' + String(e.message || e), 'warning');
      }
      return;
    }

    case 'new-book': {
      const lib = wbReadLib();
      let n = lib.books.length + 1;
      let name = '新建世界书 ' + n;
      while (lib.books.some(function(b) { return b.name === name; })) { n++; name = '新建世界书 ' + n; }
      const book = wbCreateBook(name, [wbNewEntry([], { comment: '条目 1' })]);
      _wbUi.page = 'detail'; _wbUi.bookId = book.id;
      wbUiToast('建好了，改个名字再写内容', 'info');
      wbUiRender(); return;
    }

    case 'new-entry': {
      const i = wbAddEntry(id, { comment: '新条目' });
      if (i < 0) { wbUiToast('新增失败', 'warning'); return; }
      _wbUi.page = 'entry'; _wbUi.bookId = id; _wbUi.entryIdx = i;
      wbUiRender(); return;
    }

    case 'edit-entry':
      _wbUi.page = 'entry'; _wbUi.bookId = id; _wbUi.entryIdx = idx; _wbUi.delArmed = '';
      wbUiRender(); return;

    case 'toggle-entry':
      wbUiToggleEntry(id, idx); wbUiRender(); return;

    case 'flip-entry-on':
    case 'flip-entry-constant': {
      /* 编辑器里点开关：先把当前表单存下来，免得玩家改了一半的正文被开关吞掉 */
      wbUiSaveEntry(id, idx, { silent: true });
      if (act === 'flip-entry-on') {
        wbPatchEntry(id, idx, function(e) { wbSetEntryEnabled(e, !wbEntryEnabled(e)); });
      } else {
        wbPatchEntry(id, idx, function(e) { e.constant = !(e.constant === true); });
      }
      wbUiRender(); return;
    }

    case 'copy-entry': {
      const at = wbCopyEntry(id, idx);
      wbUiToast(at >= 0 ? '复制好了，排在第 ' + (at + 1) + ' 条' : '复制失败', at >= 0 ? 'info' : 'warning');
      wbUiRender(); return;
    }

    case 'move-entry': {
      const dir = parseInt(el.getAttribute('data-dir'), 10) || 1;
      wbMoveEntry(id, idx, dir);
      wbUiRender(); return;
    }

    case 'delete-entry': {
      const armed = 'entry:' + idx;
      if (_wbUi.delArmed !== armed) { _wbUi.delArmed = armed; wbUiRender(); return; }
      wbDeleteEntry(id, idx);
      _wbUi.delArmed = '';
      wbUiToast('已删除', 'info');
      wbUiRender(); return;
    }

    case 'delete-entry-here': {
      const armed = 'entry-here:' + idx;
      if (_wbUi.delArmed !== armed) { _wbUi.delArmed = armed; wbUiRender(); return; }
      wbDeleteEntry(id, idx);
      _wbUi.delArmed = '';
      _wbUi.page = 'detail'; _wbUi.entryIdx = -1;
      wbUiToast('已删除', 'info');
      wbUiRender(); return;
    }

    case 'save-entry':
      if (wbUiSaveEntry(id, idx)) {
        _wbUi.page = 'detail'; _wbUi.entryIdx = -1;
        wbUiRender();
      }
      return;

    case 'do-import':
      wbUiDoImport();
      return;
  }
}

function wbUiToggleEntry(bookId, idx) {
  wbPatchEntry(bookId, idx, function(e) { wbSetEntryEnabled(e, !wbEntryEnabled(e)); });
}

/* 把编辑器里的值写回条目。只写玩家看得到的字段，
   字段名沿用这一条原本的写法（key / keys、content / value、comment / name），
   不硬塞成 ST 那一套 —— 那等于替玩家改了他导入的数据。 */
function wbUiSaveEntry(bookId, idx, opts) {
  opts = opts || {};
  const book = wbGetBook(bookId);
  const e = book && book.entries ? book.entries[idx] : null;
  if (!e) { wbUiToast('这个条目已经不在了', 'warning'); return false; }
  const q = function(id) { const el = mainDoc.getElementById(id); return el ? String(el.value == null ? '' : el.value) : null; };
  const title = q('moon-wb-f-title');
  const keys = q('moon-wb-f-keys');
  const sec = q('moon-wb-f-sec');
  const content = q('moon-wb-f-content');
  const order = q('moon-wb-f-order');
  const patch = {};
  if (title !== null) {
    const k = Object.prototype.hasOwnProperty.call(e, 'comment') ? 'comment'
      : (Object.prototype.hasOwnProperty.call(e, 'name') ? 'name'
        : (Object.prototype.hasOwnProperty.call(e, 'title') ? 'title' : 'comment'));
    patch[k] = String(title).trim().slice(0, 120) || WB_ENTRY_TITLE_FALLBACK;
  }
  if (keys !== null) {
    const k = Object.prototype.hasOwnProperty.call(e, 'key') ? 'key'
      : (Object.prototype.hasOwnProperty.call(e, 'keys') ? 'keys' : 'key');
    patch[k] = String(keys).split(/[,，\n]/).map(function(s) { return s.trim(); }).filter(Boolean);
  }
  if (sec !== null) {
    const k = Object.prototype.hasOwnProperty.call(e, 'keysecondary') ? 'keysecondary'
      : (Object.prototype.hasOwnProperty.call(e, 'secondary_keys') ? 'secondary_keys' : 'keysecondary');
    patch[k] = String(sec).split(/[,，\n]/).map(function(s) { return s.trim(); }).filter(Boolean);
  }
  if (content !== null) {
    const k = Object.prototype.hasOwnProperty.call(e, 'content') ? 'content'
      : (Object.prototype.hasOwnProperty.call(e, 'value') ? 'value' : 'content');
    patch[k] = String(content);
  }
  if (order !== null && String(order).trim() !== '') {
    const n = Number(order);
    if (isFinite(n)) patch.order = n;
  }
  const ok = wbUpdateEntry(bookId, idx, patch);
  if (!ok) { wbUiToast('保存失败', 'warning'); return false; }
  if (!opts.silent) {
    wbUiToast('已保存', 'success');
    try { injectMoonWorldbookPrompt(); } catch (e) {}
  }
  return true;
}

function wbUiDoImport() {
  const nameEl = mainDoc.getElementById('moon-wb-import-name');
  const textEl = mainDoc.getElementById('moon-wb-import-text');
  const name = nameEl ? String(nameEl.value || '').trim() : '';
  const text = textEl ? String(textEl.value || '') : '';
  const parsed = wbParseWorldbookJson(text, name || '导入的世界书');
  if (!parsed.ok) {
    wbUiToast('导入失败：' + parsed.error, 'error');
    return;
  }
  const lib = wbReadLib();
  let finalName = parsed.book.name;
  if (lib.books.some(function(b) { return b.name === finalName; })) {
    let i = 2;
    while (lib.books.some(function(b) { return b.name === finalName + ' (' + i + ')'; })) i++;
    finalName = finalName + ' (' + i + ')';
  }
  const book = wbCreateBook(finalName, parsed.book.entries, { meta: parsed.book.meta });
  wbUiToast('导入成功：《' + book.name + '》' + book.entries.length + ' 条' + (parsed.warnings.length ? '（' + parsed.warnings.join('；') + '）' : ''), 'success');
  _wbUi.page = 'detail'; _wbUi.bookId = book.id; _wbUi.importText = ''; _wbUi.importName = '';
  wbUiRender();
}

/* 文件选择：读进 textarea，让玩家先看一眼再决定导不导 */
function wbUiBindFileInput() {
  const input = mainDoc.getElementById('moon-wb-import-file');
  if (!input || input._wbBound) return;
  input._wbBound = true;
  input.addEventListener('change', function() {
    const f = input.files && input.files[0];
    if (!f) return;
    try {
      const reader = new FileReader();
      reader.onload = function() {
        const text = String(reader.result || '');
        const textEl = mainDoc.getElementById('moon-wb-import-text');
        if (textEl) textEl.value = text;
        const nameEl = mainDoc.getElementById('moon-wb-import-name');
        if (nameEl && !String(nameEl.value || '').trim()) {
          nameEl.value = String(f.name || '').replace(/\.json$/i, '');
        }
        _wbUi.importText = text;
        wbUiToast('已读入 ' + (f.name || '文件') + '，确认无误后点「确认导入」', 'info');
      };
      reader.readAsText(f);
    } catch (e) { wbUiToast('读文件失败：' + String(e.message || e), 'warning'); }
  });
}
