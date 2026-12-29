  function extractJson(text) {
    if (!text) return null;
    const s = String(text).trim();
    try { return JSON.parse(s); } catch (e) {}
    const m1 = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (m1) { try { return JSON.parse(m1[1].trim()); } catch (e) {} }
    const m2 = s.match(/\{[\s\S]*\}/);
    if (m2) { try { return JSON.parse(m2[0]); } catch (e) {} }
    return null;
  }

  /* 只读当前卡明示绑定的主书和附加书。群聊中以本次发言卡为准，
     没有发言卡时不猜。不能用当前激活条目或全局书单补齐绑定。 */
  function moonBookApi(ctx, key) {
    for (const host of [window, mainWin, ctx]) {
      try {
        if (typeof host[key] === 'function') return host[key].bind(host);
        if (typeof host.TavernHelper?.[key] === 'function') return host.TavernHelper[key].bind(host.TavernHelper);
      } catch (e) {}
    }
    return null;
  }

  function moonCardBindingSnapshot() {
    const ctx = getSTCtx();
    const id = ctx?.characterId;
    const ch = id != null && id !== '' && ctx.characters?.[id];
    if (!ch || typeof ch !== 'object') return null;
    const avatar = String(ch.avatar || '');
    const file = avatar.replace(/\.[^/.]+$/, '');
    const clean = function(n) { return typeof n === 'string' ? n.trim() : ''; };
    const cardWorld = ch.data?.extensions?.world ?? ch.extensions?.world;
    let primary = clean(cardWorld);
    let failed = false, pending = null, binding = null;
    // 新旧酒馆助手的公开接口都是同步的。兼容把返回值包成 Promise 的宿主。
    for (const method of ['getCharWorldbookNames', 'getCharLorebooks']) {
      const read = moonBookApi(ctx, method);
      if (!read) continue;
      try {
        const got = method === 'getCharWorldbookNames' ? read('current') : read({ name: 'current', type: 'all' });
        if (typeof got?.then === 'function') {
          pending = Promise.resolve(got).catch(function() { return null; });
          break;
        }
        if (got && ('primary' in got || 'additional' in got)) { binding = got; break; }
        failed = true;
      } catch (e) { failed = true; }
    }
    if (cardWorld == null && !binding && !pending) {
      const legacy = moonBookApi(ctx, 'getCurrentCharPrimaryLorebook');
      if (legacy) {
        try { primary = clean(legacy()); } catch (e) { failed = true; }
      }
    }
    // ST 的 charLore 使用不含扩展名的头像文件名，不能按可能重名的显示名称匹配。
    let extra = null;
    if (file && !Array.isArray(binding?.additional)) {
      for (const wi of [ctx.world_info, ctx.worldInfo, ctx.powerUserSettings?.world_info, mainWin.world_info, window.world_info]) {
        if (!Array.isArray(wi?.charLore)) continue;
        const record = wi.charLore.find(function(row) { return row && row.name === file; });
        extra = Array.isArray(record?.extraBooks) ? record.extraBooks : [];
        break;
      }
    }
    function namesOf(value) {
      const first = clean(value?.primary);
      if (cardWorld != null && first && primary !== first) return null; // 两份上下文尚未对齐
      const others = Array.isArray(value?.additional) ? value.additional : extra || [];
      return Array.from(new Set([primary || first, ...others.map(clean)].filter(Boolean)));
    }
    const names = namesOf(binding);
    const key = JSON.stringify([String(id), avatar, ch.name || '', names]);
    return { ctx, key, names, namesOf, pending, unavailable: failed && !binding && !pending && !extra };
  }

  function moonBoundCardKey() {
    return moonCardBindingSnapshot()?.key || '';
  }

  async function moonReadBoundBooks(scope, includeDisabled = false) {
    const stale = { names: [], entries: [], unavailable: true };
    if (!isMoonChatCurrent(scope)) return stale;
    const source = moonCardBindingSnapshot();
    if (!source || !source.names) return stale;
    const current = function() { return isMoonChatCurrent(scope) && source.key === moonBoundCardKey(); };
    const result = { names: source.names, entries: [], unavailable: source.unavailable };
    if (source.pending) {
      const binding = await source.pending;
      if (!current()) return stale;
      if (!binding) result.unavailable = true;
      else result.names = source.namesOf(binding);
      if (!result.names) return stale;
    }
    if (!result.names.length) return result;
    const ctx = source.ctx;
    const readers = [
      typeof ctx.loadWorldInfo === 'function' ? ctx.loadWorldInfo.bind(ctx) : moonBookApi(ctx, 'loadWorldInfo'),
      moonBookApi(ctx, 'getWorldbook'), moonBookApi(ctx, 'getLorebookEntries')
    ].filter(Boolean);
    for (const bookName of result.names) {
      let rows = null;
      for (const read of readers) {
        if (!current()) return stale;
        try {
          const data = await read(bookName);
          if (Array.isArray(data)) rows = data;
          else if (data?.entries && typeof data.entries === 'object') rows = data.entries;
        } catch (e) {}
        if (!current()) return stale;
        if (rows) break;
      }
      if (!rows) { result.unavailable = true; continue; }
      for (const [index, row] of Object.entries(rows)) {
        if (!row || typeof row !== 'object' || row.extra?.tavern_helper) continue;
        const enabled = row.disable !== true && row.disabled !== true && row.enabled !== false;
        if (!enabled && !includeDisabled) continue;
        const title = String(row.comment || row.name || row.title || '').trim();
        if (title === '酒馆助手绑定数据（勿删）') continue;
        const content = String(row.content ?? row.value ?? '');
        const raw = row.strategy?.keys ?? row.key ?? row.keys ?? [];
        const keys = (Array.isArray(raw) ? raw : String(raw).split(/[,，、;；\n]/)).map(function(k) {
          return String(k).trim();
        }).filter(Boolean);
        result.entries.push({
          bookName, title, content, uid: row.uid ?? row.id ?? index, enabled, keys,
          constant: row.constant === true || row.strategy?.type === 'constant' || row.type === 'constant'
        });
      }
    }
    return current() ? result : stale;
  }
  // 日期条目只从当前卡的绑定书加载。保留玩家自己的本地时间表，不把扫描结果写进卡的共享仓库。
  function moonTimelineDate(raw) {
    const text = String(raw || '').trim();
    const iso = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:(?:T|\s+)(\d{1,2}):(\d{2}))?$/);
    if (iso) return iso[1] + '年' + iso[2] + '月' + iso[3] + '日 ' + (iso[4] || '00') + ':' + (iso[5] || '00');
    return /^\d{4}年\s*\d{1,2}月\s*\d{1,2}日$/.test(text) ? text + ' 00:00' : text;
  }
  function moonTimelineTitleMatch(entry, tag, keywords) {
    const title = String(entry.title || '').trim();
    if (/^\[(?:Mode-|Initvar\])/i.test(title)) return false;
    if ((tag && title.startsWith(tag)) || /^\[(?:World)?Timeline\]/i.test(title)) return true;
    return keywords.some(function(k) {
      return !!k && (title.includes(k) || (entry.keys || []).some(function(w) { return String(w).includes(k); }));
    });
  }
  function _parseWorldbookTimelineEvents(entries) {
    const events = [];
    if (!Array.isArray(entries)) return events;
    const tag = getTimelineTag(), keywords=getTimelineKeywords();
    const cache = moonTimelineCache;
    const fingerprint = JSON.stringify([tag,keywords]);
    if (cache?.entries===entries && cache.fingerprint===fingerprint && cache.parsed) return cache.parsed;
    for (const e of entries) {
      if (!e || e.enabled === false || e.bookEnabled === false || !moonTimelineTitleMatch(e,tag,keywords)) continue;
      const title = String(e.title || '').trim();
      const push = function(time, desc, major, raw, explicitName) {
        const date = moonTimelineDate(time);
        if (!parseGameTime(date)) return;
        const text = String(desc || '').replace(/\s+/g, ' ').trim();
        const header = text.match(/^【([^】]+)】/);
        const short = String(explicitName || header?.[1] || text || title.replace(/^\[(?:World)?Timeline\]\s*/i, ''))
          .replace(/（重大）|\(重大\)|\[重大\]/g, '').trim().slice(0, 80);
        if (!short) return;
        events.push({name:short, time:date, isMajor:!!major || /（重大）|\(重大\)|\[重大\]/.test(text) || /重大/.test(title),
          detail:text === short ? '' : text.slice(0,600), raw, bookName:e.bookName, uid:e.uid});
      };
      const content = String(e.content || '').trim();
      if (/^\s*[\[{]/.test(content)) {
        const data = extractJson(content);
        const arr = Array.isArray(data) ? data : (Array.isArray(data?.events) ? data.events : data?.time || data?.时间 ? [data] : null);
        if (arr) {
          for (const item of arr) if (item && typeof item === 'object') {
            push(item.time || item.时间, item.content || item.desc || item.内容, item.isMajor === true || /重大|关键/.test(item.type || item.类型 || ''), content, item.name || item.title || item.名称);
          }
          continue;
        }
      }
      for (const raw of content.split(/\r?\n(?=\s*(?:时间|日期)\s*[:：])/)) {
        const block = raw.trim();
        if (!block) continue;
        const first = block.split(/\r?\n/,1)[0].trim();
        const time = block.match(/^(?:时间|日期)\s*[:：]\s*([^\n]+)/m)?.[1]?.trim() || first.match(TL_TIME_RE)?.[0] || first;
        const desc = block.match(/(?:内容|事件)\s*[:：]\s*([\s\S]+)/)?.[1] || block.slice(first.length).trim();
        push(time, desc, false, raw);
      }
    }
    events.sort(function(a,b) { return parseGameTime(a.time) - parseGameTime(b.time); });
    if(cache?.entries===entries){cache.parsed=events;cache.fingerprint=fingerprint;}
    return events;
  }

  /* ── 时间线内置仓库：不建世界书也能用 ─────────────────────
     数据存在本机 localStorage，按角色卡分档（换对话、开新档都跟着卡走）。
     结构：[{ id, name, time, isMajor, done, source }] */
  const TIMELINE_STORE_KEY = 'moon_phase_timeline_events_v1';

  function timelineScopeKey() {
    try {
      const ctx = getSTCtx();
      const ch = (ctx && ctx.characters && ctx.characters[ctx.characterId]) || {};
      if (moonId(ctx?.groupId)) return 'g:' + ctx.groupId;
      const id = ch.avatar || ch.name || (ctx && ctx.name2) || '';
      return 'c:' + String(id || 'default');
    } catch (e) { return 'c:default'; }
  }

  function _tlReadAll() {
    try {
      const raw = getStorage().getItem(TIMELINE_STORE_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) { return {}; }
  }

  function normalizeTimelineItem(x) {
    const o = (x && typeof x === 'object') ? x : {};
    return {
      id: String(o.id || ('tl_' + Math.random().toString(36).slice(2, 8))),
      name: String(o.name || o.title || '未命名事件').slice(0, 80),
      time: String(o.time || '').trim(),
      isMajor: o.isMajor === true || /重大|关键/.test(String(o.type || '')),
      done: o.done === true,
      source: String(o.source || 'local'), detail: String(o.detail || '').slice(0,600)
    };
  }

  function loadTimelineStore() {
    const all = _tlReadAll();
    const list = all[timelineScopeKey()];
    if (!Array.isArray(list)) return [];
    return list.filter(Boolean).map(normalizeTimelineItem).sort(function(a, b) {
      const da = parseGameTime(a.time), db = parseGameTime(b.time);
      if (da && db) return da.getTime() - db.getTime();
      if (da) return -1; if (db) return 1; return 0;
    });
  }

  function saveTimelineStore(list) {
    try {
      const all = _tlReadAll();
      all[timelineScopeKey()] = (Array.isArray(list) ? list : []).map(normalizeTimelineItem);
      getStorage().setItem(TIMELINE_STORE_KEY, JSON.stringify(all));
      return true;
    } catch (e) { return false; }
  }

  function addTimelineEvents(items) {
    const list = loadTimelineStore();
    const seen = {};
    list.forEach(function(e) { seen[e.name + '@' + e.time] = 1; });
    let added = 0;
    (items || []).forEach(function(raw) {
      const it = normalizeTimelineItem(raw);
      const key = it.name + '@' + it.time;
      if (seen[key]) return;
      seen[key] = 1;
      list.push(it);
      added++;
    });
    saveTimelineStore(list);
    return added;
  }

  function updateTimelineEvent(id, patch) {
    const list = loadTimelineStore();
    let hit = false;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      list[i] = normalizeTimelineItem(Object.assign({}, list[i], patch || {}));
      hit = true; break;
    }
    if (hit) saveTimelineStore(list);
    return hit;
  }

  function removeTimelineEvent(id) {
    const list = loadTimelineStore().filter(function(e) { return e.id !== id; });
    saveTimelineStore(list);
  }

  function clearTimelineStore() { saveTimelineStore([]); }

  // 把「时间：xxx / 内容：yyy」文本或 JSON 数组解析成标准事件
  function parseTimelineText(text) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const asJson = extractJson(raw);
    if (Array.isArray(asJson)) {
      return asJson.map(function(it) {
        if (!it || typeof it !== 'object') return null;
        return normalizeTimelineItem({
          name: it.name || it.title || it.comment || it.内容 || '',
          time: moonTimelineDate(it.time || it.时间 || ''), detail: it.desc || it.content || '',
          type: it.type || it.类型 || '',
          isMajor: it.isMajor === true || /重大|关键/.test(String(it.type || it.类型 || it.content || ''))
        });
      }).filter(function(x) { return x && x.name; });
    }
    const blocks = raw.split(/\n{2,}/).map(function(t) { return t.trim(); }).filter(Boolean);
    const list = [];
    blocks.forEach(function(blk) {
      const mt = blk.match(/时间\s*[:：]\s*([^\n]+)/);
      let timeStr = mt ? mt[1].trim() : '';
      if (!timeStr) { const mm = blk.match(TL_TIME_RE); if (mm) timeStr = mm[0]; }
      if (!timeStr) return;
      const mc = blk.match(/内容\s*[:：]\s*([\s\S]+)/);
      let desc = mc ? mc[1].trim() : blk.replace(/时间\s*[:：][^\n]+/, '').trim();
      desc = desc.replace(/\n+/g, ' ').trim();
      const isMajor = /（重大）|\(重大\)|\[重大\]|重大/.test(desc);
      desc = desc.replace(/（重大）|\(重大\)|\[重大\]/g, '').trim();
      const mName = desc.match(/【([^】]+)】/);
      const name = (mName ? mName[1] : desc).slice(0, 60) || '未命名事件';
      list.push(normalizeTimelineItem({ name, time:moonTimelineDate(timeStr), isMajor, detail:mName ? desc : '' }));
    });
    return list;
  }

  // 统一出口：内置仓库优先，世界书作为可选补充
  function getTimelineEvents(entries) {
    const merged = [];
    const seen = {};
    loadTimelineStore().forEach(function(it) {
      if (it.source === 'bootstrap') return;
      const key = moonTlIdentity(it);
      if (seen[key]) return;
      seen[key] = 1;
      merged.push({...it,source:'local',raw:it.name});
    });
    _parseWorldbookTimelineEvents(entries).forEach(function(e) {
      const key = moonTlIdentity(e);
      if (seen[key]) return;
      seen[key] = 1;
      merged.push({...e,done:false,source:'book'});
    });
    merged.sort(function(a, b) {
      const da = parseGameTime(a.time), db = parseGameTime(b.time);
      if (da && db) return da.getTime() - db.getTime();
      if (da) return -1; if (db) return 1; return 0;
    });
    return merged;
  }

  /* 开关的唯一判据：事件导演读时间线之前都走这里，免得两处各判一次判出分歧。 */
  function timelineActiveEvents(entries) {
    try { if (getSettings().timelineEnabled === false) return []; } catch (e) {}
    return getTimelineEvents(entries);
  }

  // 收集对话历史上下文（给 AI 用）
