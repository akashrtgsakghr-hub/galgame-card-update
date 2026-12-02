/* ══════════════════════════════════════════════════════════════════════
   世界书工坊 · 数据层（v5.21.0）

   两类世界书必须分开管：
   · 外部（酒馆自己的）：月相只读、只改「启用状态」，正文一个字都不碰。
   · 自有（导入/新建到月相的）：存在脚本自己的 localStorage 里，整套 CRUD + 注入。

   为什么自有书要自己注入：酒馆只认识它自己目录里的世界书文件。
   我们存在 localStorage 里的书，酒馆的 World Info 引擎看不见，
   不自己拼一段 prompt 进去，玩家编辑半天等于白编。

   兼容原则（任务书第三节）：
   条目对象原样保存，编辑器只改它展示的那几个字段；
   不认识的字段、顶层元数据一律留着，导出时按原结构还原。
   ══════════════════════════════════════════════════════════════════════ */

const WB_LIB_KEY = 'moon_phase_worldbook_library_v1';
const WB_PROMPT_KEY = 'moon_phase_worldbook';
/* 自有书的注入预算。定死的理由是它和核心规则抢的是同一块上下文，
   一个世界书条目动辄两三千字，不设上限会把剧情规则挤没。 */
const WB_PROMPT_BUDGET = 6000;
const WB_ENTRY_TITLE_FALLBACK = '(未命名条目)';

function wbStore() {
  try { return getStorage(); } catch (e) { return null; }
}
function wbClone(v) {
  try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; }
}
function wbGenId(prefix) {
  return String(prefix || 'wb') + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e6).toString(36);
}
function wbNow() { return Date.now(); }

function wbEmptyLib() {
  return { v: 1, books: [], external: { master: false, selected: {}, snapshot: {}, applied: {} } };
}

/* 读库：任何一层坏掉都退回空库，不让一个坏 JSON 把整个面板打死。 */
function wbReadLib() {
  const store = wbStore();
  let raw = null;
  try { raw = store ? store.getItem(WB_LIB_KEY) : null; } catch (e) { raw = null; }
  if (!raw) return wbEmptyLib();
  let data = null;
  try { data = JSON.parse(raw); } catch (e) { data = null; }
  if (!data || typeof data !== 'object') return wbEmptyLib();
  const lib = wbEmptyLib();
  if (Array.isArray(data.books)) {
    lib.books = data.books.filter(function(b) { return b && typeof b === 'object'; }).map(function(b) {
      return {
        id: String(b.id || wbGenId('wb')),
        name: String(b.name || '(未命名世界书)').slice(0, 120),
        enabled: b.enabled !== false,
        entries: Array.isArray(b.entries) ? b.entries.filter(function(e) { return e && typeof e === 'object'; }) : [],
        meta: (b.meta && typeof b.meta === 'object') ? b.meta : {},
        createdAt: Number(b.createdAt) || wbNow(),
        updatedAt: Number(b.updatedAt) || wbNow()
      };
    });
  }
  const ext = (data.external && typeof data.external === 'object') ? data.external : {};
  lib.external.master = ext.master === true;
  ['selected', 'snapshot', 'applied'].forEach(function(k) {
    const src = ext[k];
    if (src && typeof src === 'object') {
      const dst = {};
      Object.keys(src).forEach(function(n) { if (typeof n === 'string') dst[n] = src[n]; });
      lib.external[k] = dst;
    }
  });
  return lib;
}

function wbSaveLib(lib) {
  const store = wbStore();
  if (!store) return false;
  try { store.setItem(WB_LIB_KEY, JSON.stringify(lib)); return true; } catch (e) { return false; }
}

/* ── 条目：读写都走这一层，避免十处各写一份字段名 ───────────────── */
function wbEntryTitle(e) {
  if (!e || typeof e !== 'object') return WB_ENTRY_TITLE_FALLBACK;
  const t = String(e.comment || e.name || e.title || '').trim();
  if (t) return t;
  const k = wbEntryKeys(e);
  return k.length ? String(k[0]) : WB_ENTRY_TITLE_FALLBACK;
}
function wbKeyList(v) {
  if (Array.isArray(v)) return v.map(function(s) { return String(s == null ? '' : s).trim(); }).filter(Boolean);
  if (typeof v === 'string') {
    /* ST 存的是数组，但玩家手写的 JSON 常见「a,b,c」或「a，b」 */
    return v.split(/[,，\n]/).map(function(s) { return s.trim(); }).filter(Boolean);
  }
  return [];
}
function wbEntryKeys(e) { return e ? wbKeyList(e.key !== undefined ? e.key : e.keys) : []; }
function wbEntryKeysSecondary(e) { return e ? wbKeyList(e.keysecondary !== undefined ? e.keysecondary : e.secondary_keys) : []; }
function wbEntryContent(e) { return e ? String(e.content !== undefined ? e.content : (e.value !== undefined ? e.value : '')) : ''; }
function wbEntryEnabled(e) {
  if (!e) return false;
  return !(e.disable === true || e.enabled === false);
}
/* 只改「这一条到底表示启用还是禁用」的那个字段：
   ST 用 disable，自造的用 enabled，别为了统一把两个都写进去 —— 那等于替玩家改了数据。 */
function wbSetEntryEnabled(e, on) {
  if (!e) return;
  if (Object.prototype.hasOwnProperty.call(e, 'enabled') && !Object.prototype.hasOwnProperty.call(e, 'disable')) e.enabled = !!on;
  else e.disable = !on;
}
function wbEntryOrder(e) {
  const n = Number(e && e.order);
  return isFinite(n) ? n : 0;
}
function wbNextUid(entries) {
  let max = -1;
  (entries || []).forEach(function(e) {
    const n = Number(e && e.uid);
    if (isFinite(n) && n > max) max = n;
  });
  return max + 1;
}
function wbNextOrder(entries) {
  let max = 0;
  (entries || []).forEach(function(e) { const o = wbEntryOrder(e); if (o > max) max = o; });
  return max + 10;
}
/* 新条目按酒馆条目的常见字段给一份，玩家之后导回酒馆也能直接用。 */
function wbNewEntry(entries, patch) {
  const base = {
    uid: wbNextUid(entries),
    key: [],
    keysecondary: [],
    comment: '新条目',
    content: '',
    constant: false,
    selective: true,
    order: wbNextOrder(entries),
    position: 1,
    disable: false,
    probability: 100,
    useProbability: true,
    depth: 4
  };
  return Object.assign(base, patch || {});
}

/* uid 一律跟数组下标对齐。
   理由：导出的 JSON 是 { "0": …, "1": … }，JS 的对象键遇到整数会按数值升序重排，
   如果我们保留原 uid 又调过顺序，导出再导入就会整体错位。
   统一按下标重排，展示顺序 / 导出键序 / 再导入的数组顺序三者永远一致。
   uid 在世界书里不被其它条目引用（分组用的是 group 名字），重排是安全的。 */
function wbRenumber(book) {
  if (!book || !Array.isArray(book.entries)) return;
  book.entries.forEach(function(e, i) { if (e && typeof e === 'object') e.uid = i; });
}

function wbFindBook(lib, id) {
  const list = (lib || wbReadLib()).books;
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function wbGetBook(id) { return wbFindBook(wbReadLib(), id); }
function wbTouch(book) { if (book) book.updatedAt = wbNow(); }

/* ── 自有书 CRUD ─────────────────────────────────────────────── */
function wbCreateBook(name, entries, opts) {
  const lib = wbReadLib();
  const book = {
    id: wbGenId('wb'),
    name: String(name || '新建世界书').trim().slice(0, 120) || '新建世界书',
    enabled: true,
    entries: Array.isArray(entries) ? entries : [wbNewEntry([], { comment: '条目 1' })],
    meta: (opts && opts.meta) || {},
    createdAt: wbNow(),
    updatedAt: wbNow()
  };
  wbRenumber(book);
  lib.books.push(book);
  wbSaveLib(lib);
  return book;
}
function wbDeleteBook(id) {
  const lib = wbReadLib();
  const before = lib.books.length;
  lib.books = lib.books.filter(function(b) { return b.id !== id; });
  if (lib.books.length === before) return false;
  wbSaveLib(lib);
  return true;
}
function wbRenameBook(id, name) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, id);
  if (!book) return false;
  const n = String(name || '').trim().slice(0, 120);
  if (!n) return false;
  book.name = n; wbTouch(book); wbSaveLib(lib); return true;
}
function wbToggleBook(id, on) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, id);
  if (!book) return false;
  book.enabled = (on === undefined) ? (book.enabled === false) : !!on;
  wbTouch(book); wbSaveLib(lib); return book.enabled;
}
function wbCopyBook(id) {
  const lib = wbReadLib();
  const src = wbFindBook(lib, id);
  if (!src) return null;
  const copy = wbClone(src) || {};
  copy.id = wbGenId('wb');
  copy.name = (src.name + ' 副本').slice(0, 120);
  copy.entries = (copy.entries || []).map(function(e) { return wbClone(e); });
  /* 副本里的 uid 重排，否则导回酒馆两份书会撞 uid */
  let uid = 0;
  copy.entries.forEach(function(e) { if (e && typeof e === 'object') e.uid = uid++; });
  copy.createdAt = wbNow(); copy.updatedAt = wbNow();
  lib.books.push(copy);
  wbSaveLib(lib);
  return copy;
}

/* ── 条目 CRUD ───────────────────────────────────────────────── */
function wbAddEntry(bookId, patch) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, bookId);
  if (!book) return -1;
  book.entries = Array.isArray(book.entries) ? book.entries : [];
  book.entries.push(wbNewEntry(book.entries, patch));
  wbRenumber(book);
  wbTouch(book); wbSaveLib(lib);
  return book.entries.length - 1;
}
/* 只覆盖玩家真的动过的字段；其它键原样留着（这是兼容性最关键的一条）。 */
function wbUpdateEntry(bookId, idx, patch) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, bookId);
  if (!book || !Array.isArray(book.entries) || !book.entries[idx]) return false;
  const e = book.entries[idx];
  Object.keys(patch || {}).forEach(function(k) { e[k] = patch[k]; });
  wbTouch(book); wbSaveLib(lib);
  return true;
}
/* 改条目里的某个开关（启用 / 常驻）。
   为什么单独一个函数：wbGetBook 读出来的是一份新解析的副本，
   在外面改它、再 wbUpdateEntry(id, idx, {}) 只会把旧值写回去 —— 开关点了没反应。 */
function wbPatchEntry(bookId, idx, patchFn) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, bookId);
  if (!book || !Array.isArray(book.entries) || !book.entries[idx]) return false;
  try { patchFn(book.entries[idx]); } catch (e) { return false; }
  wbTouch(book); wbSaveLib(lib);
  return true;
}
function wbDeleteEntry(bookId, idx) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, bookId);
  if (!book || !Array.isArray(book.entries) || !book.entries[idx]) return false;
  book.entries.splice(idx, 1);
  wbRenumber(book);
  wbTouch(book); wbSaveLib(lib);
  return true;
}
function wbCopyEntry(bookId, idx) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, bookId);
  if (!book || !Array.isArray(book.entries) || !book.entries[idx]) return -1;
  const copy = wbClone(book.entries[idx]) || {};
  copy.uid = wbNextUid(book.entries);
  copy.order = wbEntryOrder(book.entries[idx]) - 1;   // 排在原件后面
  if (copy.comment) copy.comment = String(copy.comment) + ' 副本';
  book.entries.splice(idx + 1, 0, copy);
  wbRenumber(book);
  wbTouch(book); wbSaveLib(lib);
  return idx + 1;
}
/* 上移/下移：数组顺序是展示顺序，order 是注入优先级，两个一起换才不打架。
   只在这两条都有数字 order 时对调，否则不动别的条目。 */
function wbMoveEntry(bookId, idx, delta) {
  const lib = wbReadLib();
  const book = wbFindBook(lib, bookId);
  if (!book || !Array.isArray(book.entries)) return false;
  const to = idx + (delta > 0 ? 1 : -1);
  if (to < 0 || to >= book.entries.length) return false;
  const a = book.entries[idx], b = book.entries[to];
  const ao = Number(a && a.order), bo = Number(b && b.order);
  book.entries[idx] = b; book.entries[to] = a;
  if (isFinite(ao) && isFinite(bo)) { a.order = bo; b.order = ao; }
  wbRenumber(book);
  wbTouch(book); wbSaveLib(lib);
  return true;
}

/* ── 导入 / 导出 ─────────────────────────────────────────────── */
/* 认三种常见形状：
   { name, entries: { "0": {...} } }（酒馆导出）
   { entries: [ ... ] }
   [ {...}, {...} ]（只给了数组） */
function wbParseWorldbookJson(text, fallbackName) {
  const out = { ok: false, error: '', warnings: [], book: null };
  const raw = String(text == null ? '' : text).trim();
  if (!raw) { out.error = '内容是空的。'; return out; }
  let data = null;
  try { data = JSON.parse(raw); } catch (e) {
    out.error = '不是合法的 JSON：' + String((e && e.message) || e).slice(0, 120);
    return out;
  }
  let list = [];
  let meta = {};
  let name = String(fallbackName || '').trim();
  if (Array.isArray(data)) {
    list = data;
  } else if (data && typeof data === 'object') {
    if (Array.isArray(data.entries)) list = data.entries;
    else if (data.entries && typeof data.entries === 'object') list = Object.keys(data.entries).map(function(k) { return data.entries[k]; });
    else {
      /* 没有 entries 包裹的裸表：{ "0": {...}, "1": {...} } */
      const vals = Object.keys(data).map(function(k) { return data[k]; });
      const looksLikeEntries = vals.length > 0 && vals.every(function(v) {
        return v && typeof v === 'object' && !Array.isArray(v) && (v.content !== undefined || v.key !== undefined || v.comment !== undefined);
      });
      if (looksLikeEntries) list = vals;
    }
    if (!name && typeof data.name === 'string') name = data.name;
    if (!name && typeof data.comment === 'string') name = data.comment;
    /* 顶层除 entries/name 之外的字段全部留着，导出时还原 */
    Object.keys(data).forEach(function(k) {
      if (k === 'entries' || k === 'name') return;
      meta[k] = wbClone(data[k]);
    });
  } else {
    out.error = '顶层必须是一个对象或数组，读到的是 ' + (data === null ? 'null' : typeof data) + '。';
    return out;
  }
  if (!list.length) {
    out.error = '没找到任何条目（需要 entries 字段，或一个条目数组）。';
    return out;
  }
  const entries = [];
  let bad = 0;
  list.forEach(function(e) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) { bad++; return; }
    const copy = wbClone(e) || {};
    const content = wbEntryContent(copy);
    const keys = wbEntryKeys(copy);
    /* 既没正文也没关键词的条目没有任何作用，留着只会在列表里当噪音 */
    if (!String(content).trim() && !keys.length) { bad++; return; }
    entries.push(copy);
  });
  if (!entries.length) {
    out.error = '有 ' + list.length + ' 条内容，但没有一条同时具备正文或关键词，可能不是世界书文件。';
    return out;
  }
  if (bad) out.warnings.push('跳过了 ' + bad + ' 条空条目（既无正文也无关键词）。');
  out.ok = true;
  out.book = {
    name: String(name || '导入的世界书').slice(0, 120),
    entries: entries,
    meta: meta
  };
  return out;
}

/* 导出成酒馆能直接吃回去的形状：{ ...元数据, entries: { "<uid>": {...} } } */
function wbExportWorldbook(book) {
  if (!book) return '{}';
  const entries = {};
  (book.entries || []).forEach(function(e, i) {
    if (!e || typeof e !== 'object') return;
    const copy = wbClone(e) || {};
    /* 键 = 下标（见 wbRenumber 的说明）；uid 也跟着写成下标，两边永远一致 */
    copy.uid = i;
    entries[String(i)] = copy;
  });
  const payload = Object.assign({}, wbClone(book.meta) || {});
  payload.entries = entries;
  return JSON.stringify(payload, null, 2);
}

/* ── 酒馆外部世界书：只碰启用状态 ───────────────────────────── */
/* 读启用清单：优先看酒馆自己那个下拉框（真实状态就在那儿），
   拿不到再退回 settings 里的 globalSelect。 */
function wbExternalState() {
  const out = { names: [], enabled: {}, canWrite: false, method: 'none' };
  const ctx = getSTCtx() || {};
  const doc = mainDoc;
  const sel = doc ? doc.getElementById('world_info') : null;
  if (sel && sel.options) {
    for (let i = 0; i < sel.options.length; i++) {
      const opt = sel.options[i];
      const n = String(opt.textContent || opt.text || '').trim();
      if (!n) continue;
      out.names.push(n);
      out.enabled[n] = opt.selected === true;
    }
    if (out.names.length) { out.canWrite = true; out.method = 'st-ui'; }
  }
  if (!out.names.length) {
    let names = [];
    try { if (ctx && typeof ctx.getWorldInfoNames === 'function') names = ctx.getWorldInfoNames() || []; } catch (e) {}
    if (!names.length) { try { if (typeof getWorldbookNames === 'function') names = getWorldbookNames() || []; } catch (e) {} }
    names.forEach(function(n) { if (n) out.names.push(String(n)); });
    let select = [];
    try {
      const pu = ctx && ctx.powerUserSettings;
      if (pu && pu.world_info && Array.isArray(pu.world_info.globalSelect)) select = pu.world_info.globalSelect;
    } catch (e) {}
    out.names.forEach(function(n) { out.enabled[n] = select.indexOf(n) >= 0; });
    out.canWrite = false;
    out.method = out.names.length ? 'settings' : 'none';
  }
  out.names.sort(function(a, b) { return a.localeCompare(b, 'zh-CN'); });
  return out;
}

/* 改一本书的启用状态。
   走酒馆自己的 #world_info 下拉：它是 ST 的「当前启用清单」真源，
   change 一触发 ST 自己会重算 selected_world_info 并存盘 —— 我们不去改它的内部数组。 */
function wbSetExternalEnabled(name, on) {
  const doc = mainDoc;
  const sel = doc ? doc.getElementById('world_info') : null;
  if (!sel || !sel.options) return { ok: false, reason: 'no-ui' };
  let opt = null;
  for (let i = 0; i < sel.options.length; i++) {
    if (String(sel.options[i].textContent || sel.options[i].text || '').trim() === name) { opt = sel.options[i]; break; }
  }
  if (!opt) return { ok: false, reason: 'missing' };
  if (opt.selected === !!on) return { ok: true, noop: true };
  opt.selected = !!on;
  let fired = false;
  try {
    const $ = mainWin.jQuery || mainWin.$ || (typeof window !== 'undefined' ? window.jQuery : null);
    if ($ && typeof $ === 'function') { $(sel).trigger('change'); fired = true; }
  } catch (e) {}
  if (!fired) { try { sel.dispatchEvent(new mainWin.Event('change', { bubbles: true })); fired = true; } catch (e) {} }
  return { ok: fired, reason: fired ? '' : 'no-event' };
}

/* 选中一本外部书：记下「接管前的样子」，再把它打开。
   已经在开着的书照样记快照 —— 恢复时按快照还回去，本来开着的还是开着。 */
function wbSelectExternal(name, on) {
  const lib = wbReadLib();
  const ext = lib.external;
  const st = wbExternalState();
  if (on) {
    ext.selected[name] = true;
    if (ext.master) {
      if (!Object.prototype.hasOwnProperty.call(ext.snapshot, name)) ext.snapshot[name] = st.enabled[name] === true;
      const r = wbSetExternalEnabled(name, true);
      if (r.ok) ext.applied[name] = true;
      wbSaveLib(lib);
      return r;
    }
    wbSaveLib(lib);
    return { ok: true, pending: true };
  }
  delete ext.selected[name];
  /* 取消勾选：把这本书还回接管前的状态（只在它还是我们设的那个值时） */
  if (Object.prototype.hasOwnProperty.call(ext.applied, name)) {
    const want = ext.snapshot[name] === true;
    if ((st.enabled[name] === true) === ext.applied[name]) wbSetExternalEnabled(name, want);
    delete ext.applied[name];
    delete ext.snapshot[name];
  }
  wbSaveLib(lib);
  return { ok: true };
}

function wbApplyExternalAll() {
  const lib = wbReadLib();
  const ext = lib.external;
  const st = wbExternalState();
  const done = [];
  const failed = [];
  Object.keys(ext.selected).forEach(function(name) {
    if (!ext.selected[name]) return;
    const exist = st.names.indexOf(name) >= 0;
    if (!exist) { failed.push(name); return; }
    if (!Object.prototype.hasOwnProperty.call(ext.snapshot, name)) ext.snapshot[name] = st.enabled[name] === true;
    const r = wbSetExternalEnabled(name, true);
    if (r.ok) { ext.applied[name] = true; done.push(name); } else failed.push(name);
  });
  wbSaveLib(lib);
  return { done: done, failed: failed };
}

/* 恢复：只还我们确实改过、而且现在还是我们设的那个值的书。
   玩家在月相运行期间自己去酒馆里改过的（现在不等于我们设的值），一律不动。 */
function wbRestoreExternalAll() {
  const lib = wbReadLib();
  const ext = lib.external;
  const st = wbExternalState();
  const restored = [];
  const keptByPlayer = [];
  Object.keys(ext.applied).forEach(function(name) {
    const mine = ext.applied[name];
    const want = ext.snapshot[name] === true;
    if (st.enabled[name] === mine) {
      if (mine !== want) { const r = wbSetExternalEnabled(name, want); if (r.ok) restored.push(name); }
      else restored.push(name);   // 本来就和快照一致，不用动
    } else {
      keptByPlayer.push(name);
    }
    delete ext.applied[name];
    delete ext.snapshot[name];
  });
  wbSaveLib(lib);
  return { restored: restored, keptByPlayer: keptByPlayer };
}

function wbSetMaster(on) {
  const lib = wbReadLib();
  const was = lib.external.master === true;
  if (on && !was) {
    lib.external.master = true;
    wbSaveLib(lib);
    return wbApplyExternalAll();
  }
  if (!on && was) {
    lib.external.master = false;
    wbSaveLib(lib);
    return wbRestoreExternalAll();
  }
  lib.external.master = !!on;
  wbSaveLib(lib);
  return { done: [], failed: [], restored: [], keptByPlayer: [] };
}

/* 外部书的启用状态有没有被玩家/酒馆改掉 —— 列表里拿这个标黄提醒 */
function wbExternalDrift(name) {
  const lib = wbReadLib();
  const ext = lib.external;
  if (!Object.prototype.hasOwnProperty.call(ext.applied, name)) return '';
  const st = wbExternalState();
  if (st.enabled[name] === ext.applied[name]) return '';
  return 'drift';
}

/* ── 自有书 → prompt ────────────────────────────────────────── */
function wbRecentChatText(limit) {
  try {
    const ctx = getSTCtx();
    const chat = ctx && ctx.chat;
    if (!Array.isArray(chat) || !chat.length) return '';
    return chat.slice(-Math.max(1, limit || 4)).map(function(m) { return String((m && m.mes) || ''); }).join('\n').toLowerCase();
  } catch (e) { return ''; }
}
function wbEntryMatched(e, haystack) {
  const keys = wbEntryKeys(e);
  if (!keys.length) return false;
  const text = String(haystack || '');
  if (!text) return false;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i].toLowerCase();
    if (k && text.indexOf(k) >= 0) return true;
  }
  return false;
}

/* 拼注入文本。返回统计，方便面板/自检说清「为什么这条没进」。
   匹配规则比酒馆窄：常驻照发，其余按关键词在最近 4 条消息里出现才发，
   不跑正则、不跑 secondary 逻辑、不吃 probability —— 写在面板的说明里。 */
function wbBuildPromptText() {
  const lib = wbReadLib();
  const res = { text: '', included: 0, skipped: 0, truncated: 0, books: 0 };
  const live = lib.books.filter(function(b) { return b && b.enabled !== false; });
  if (!live.length) return res;
  res.books = live.length;
  const hay = wbRecentChatText(4);
  const picked = [];
  live.forEach(function(b) {
    (b.entries || []).forEach(function(e) {
      if (!e || !wbEntryEnabled(e)) { res.skipped++; return; }
      const content = wbEntryContent(e);
      if (!String(content).trim()) { res.skipped++; return; }
      const constant = e.constant === true;
      if (!constant && !wbEntryMatched(e, hay)) { res.skipped++; return; }
      picked.push({ book: b.name, title: wbEntryTitle(e), content: String(content), constant: constant, order: wbEntryOrder(e) });
    });
  });
  if (!picked.length) return res;
  picked.sort(function(a, b) {
    if (a.constant !== b.constant) return a.constant ? -1 : 1;
    return b.order - a.order;
  });
  const multi = live.length > 1;
  const lines = ['════ 世界书 · 月相自有设定（脚本注入，不是酒馆的） ════'];
  let used = 0;
  for (let i = 0; i < picked.length; i++) {
    const p = picked[i];
    const head = (multi ? '《' + p.book + '》' : '') + p.title;
    const block = '【' + head + '】\n' + p.content;
    if (used + block.length > WB_PROMPT_BUDGET) { res.truncated = picked.length - i; break; }
    used += block.length;
    lines.push(block);
    res.included++;
  }
  if (res.included) res.text = lines.join('\n\n');
  return res;
}

function injectMoonWorldbookPrompt() {
  try {
    const built = wbBuildPromptText();
    if (!built.text) { callSetPrompt(WB_PROMPT_KEY, '', 0, 2, false); return false; }
    callSetPrompt(WB_PROMPT_KEY, built.text, 0, 2, false);
    return true;
  } catch (e) { return false; }
}

/* 给 _collectAllWorldbooks / 核心规则探测用：形状对齐酒馆条目 */
function wbCollectEntries(includeDisabled) {
  const out = [];
  const lib = wbReadLib();
  lib.books.forEach(function(b) {
    if (!b) return;
    const bookOn = b.enabled !== false;
    if (!includeDisabled && !bookOn) return;
    (b.entries || []).forEach(function(e) {
      if (!e || typeof e !== 'object') return;
      const on = wbEntryEnabled(e);
      if (!includeDisabled && !on) return;
      const content = wbEntryContent(e);
      if (!String(content).trim()) return;
      out.push({
        bookName: b.name,
        title: wbEntryTitle(e),
        content: String(content),
        constant: e.constant === true,
        enabled: on,
        bookEnabled: bookOn,
        source: 'moon'
      });
    });
  });
  return out;
}

/* 追加到 _collectAllWorldbooks 的结果里。
   为什么要并进去：核心规则探测（判断酒馆里有没有旧版月相世界书）、
   「从世界书搬时间线」、自检的字数统计，走的都是这一个入口。
   不并的话，玩家在月相里自己写的书对这三处等于不存在。 */
function wbAppendOwnBooks(target, includeDisabled) {
  if (!Array.isArray(target)) return target;
  try {
    wbCollectEntries(includeDisabled === true).forEach(function(e) { target.push(e); });
  } catch (e) {}
  return target;
}

/* 面板里显示的一句话摘要 */
function wbSummaryLine() {
  const lib = wbReadLib();
  const own = lib.books.length;
  const on = lib.books.filter(function(b) { return b.enabled !== false; }).length;
  const extOn = Object.keys(lib.external.selected).filter(function(k) { return lib.external.selected[k]; }).length;
  return '自有 ' + own + ' 本（启用 ' + on + '）· 接管酒馆 ' + extOn + ' 本' + (lib.external.master ? '（接管中）' : '');
}
