  /* ───────────────────────────────────────────────────────── */
  function parseGameTime(str, fallbackYear) {
    if (!str || typeof str !== 'string') return null;
    const reFull = /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日[\s\S]*?(?:(上午|下午|中午|凌晨|早上|早晨|清晨|傍晚|晚上|夜里|夜间|深夜|午后|正午)\s*)?(\d{1,2})\s*(?:[:点时])\s*(?:(\d{1,2})\s*分?)?/;
    const m = str.match(reFull);
    let year, mo, da, period, hh, mm;
    if (m) {
      year = +m[1]; mo = +m[2]; da = +m[3]; period = m[4] || ''; hh = +m[5]; mm = (m[6] !== undefined && m[6] !== '') ? +m[6] : 0;
    } else {
      /* 兼容缺少年份或虚构纪年写法（如「4月2日 07:30」「木叶55年10月15日 · 星期五 · 16:45」）：
         沿用当前世界年份（缺省 2000），仍严格要求明确的「月/日 + 时:分」，拒绝「明天早上」等非法模糊串。 */
      const reShort = /(?:^|[^\d])(\d{1,2})\s*月\s*(\d{1,2})\s*日[^\r\n]{0,24}?(?:(上午|下午|中午|凌晨|早上|早晨|清晨|傍晚|晚上|夜里|夜间|深夜|午后|正午)\s*)?(\d{1,2})\s*(?:[:点时])\s*(\d{1,2})/;
      const ms = str.match(reShort);
      if (!ms) return null;
      year = (isFinite(Number(fallbackYear)) && Number(fallbackYear) >= 1000) ? Math.floor(Number(fallbackYear)) : 2000;
      mo = +ms[1]; da = +ms[2]; period = ms[3] || ''; hh = +ms[4]; mm = +ms[5];
    }
    try {
      if (period) {
        const isPM = /下午|午后|傍晚|晚上|夜里|夜间|深夜/.test(period);
        const isAM = /上午|早上|早晨|清晨|凌晨/.test(period);
        const isNoon = /中午|正午/.test(period);
        if (isNoon) { if (hh < 12) hh = 12; }
        else if (isPM) { if (hh < 12) hh += 12; }
        else if (isAM) { if (hh === 12) hh = 0; }
      }
      if (mo < 1 || mo > 12 || da < 1 || da > 31 || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
      return new Date(year, mo - 1, da, hh, mm);
    } catch (e) { return null; }
  }

  function timeReached(currentStr, targetStr) {
    const a = parseGameTime(currentStr); const b = parseGameTime(targetStr);
    if (!a || !b) return false; return a.getTime() >= b.getTime();
  }

  function addDaysToGameTime(timeStr, days) {
    const d = parseGameTime(timeStr); if (!d) return timeStr;
    d.setDate(d.getDate() + days);
    const y = d.getFullYear(); const mo = String(d.getMonth() + 1).padStart(2, '0'); const da = String(d.getDate()).padStart(2, '0');
    const wd = ['日','一','二','三','四','五','六'][d.getDay()]; const hh = String(d.getHours()).padStart(2, '0'); const mm = String(d.getMinutes()).padStart(2, '0');
    return y + '年' + mo + '月' + da + '日 · 星期' + wd + ' · ' + hh + ':' + mm;
  }

  async function updateInternalTime() {
    // 保留为对外薄封装，逻辑统一走 advanceWorldClock，避免出现两套时间算法
    try {
      const data = readMvuLatest();
      if (!data || !data.stat_data || !data.stat_data.世界) return null;
      const world = data.stat_data.世界;
      ensureWorldClockFields(world);
      const latestAi = getLatestAiMessage();
      const text = latestAi && latestAi.msg ? String(latestAi.msg.mes || '') : '';
      const info = advanceWorldClock(world, text);
      if (!info.ok) return null;
      await writeMvuLatest(data.stat_data);
      return { diffDays: info.days, internalDays: info.days, totalInternalDays: world._游戏日, isJump: info.days >= 1, 来源: info.source };
    } catch (e) { return null; }
  }

  function tryGetDisplayData() {
    try {
      const data = readMvuLatest();
      if (data) {
        if (data.display_data) return { source: 'display_data', data: data.display_data };
        if (data.stat_data) return { source: 'stat_data', data: data.stat_data };
      }
    } catch (e) {}
    if (cachedVars && cachedVars.stat_data) return { source: '缓存', data: cachedVars.stat_data };
    return null;
  }
  function readVar(path, defaultValue) {
    const all = tryGetDisplayData();
    if (!all || !all.data) return defaultValue;
    const parts = path.split('.');
    let cur = all.data;
    for (const p of parts) { if (cur == null || typeof cur !== 'object') return defaultValue; cur = cur[p]; }
    return cur !== undefined ? cur : defaultValue;
  }
  function estimateTokens(text) {
    if (!text) return 0;
    const s = String(text);
    const cjk = (s.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    const other = s.length - cjk;
    return Math.ceil(cjk * 1.0 + other / 4);
  }
  function _fmtK(n) { return Math.round(Number(n) || 0) + ' 字'; }

  function _extractEntries(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.entries) {
      if (Array.isArray(data.entries)) return data.entries;
      if (typeof data.entries === 'object') return Object.values(data.entries);
    }
    if (typeof data === 'object') return Object.values(data);
    return [];
  }

async function _collectAllWorldbooks(includeDisabled) {
  const all = [];
  const ctx = getSTCtx();
  const raw = asWorldInfoObj((mainWin && mainWin.world_info) || (window && window.world_info)) ||
    asWorldInfoObj(ctx && ctx.world_info);
  if (raw) {
    const books = [];
    if (Array.isArray(raw)) {
      raw.forEach(function(b) { if (b && typeof b === 'object') books.push(b); });
    } else if (typeof raw === 'object') {
      for (const k in raw) {
        const b = raw[k];
        if (k.indexOf('jQuery') === 0 || k.indexOf('__') === 0) continue;
        if (!b || typeof b !== 'object') continue;
        if (b.entries || b.name || b.originalData) books.push(b);
      }
    }
    for (const book of books) {
      const bookDisabled = (book.enabled === false || book.disable === true);
      if (!includeDisabled && bookDisabled) continue;
      const list = _extractEntries(book.entries || book);
      for (const e of list) {
        if (!e || typeof e !== 'object') continue;
        const entryDisabled = (e.disable === true || e.enabled === false);
        if (!includeDisabled && entryDisabled) continue;
        const content = String(e.content || e.value || '');
        if (!content) continue;
        let eKeys = [];
        if (Array.isArray(e.key)) eKeys = e.key.map(function(x) { return String(x || '').trim(); }).filter(Boolean);
        else if (Array.isArray(e.keys)) eKeys = e.keys.map(function(x) { return String(x || '').trim(); }).filter(Boolean);
        else if (typeof e.key === 'string') eKeys = e.key.split(/[,，、;；\n]/).map(function(x) { return String(x || '').trim(); }).filter(Boolean);
        all.push({
          bookName: String(book.name || book.comment || ''),
          title: String(e.comment || e.key || e.name || '').trim(),
          keys: eKeys,
          content: content,
          constant: e.constant === true,
          enabled: !entryDisabled,
          bookEnabled: !bookDisabled,
          activated: false
        });
      }
    }
    if (all.length > 0) { try { wbAppendOwnBooks(all, includeDisabled); } catch (e) {} return all; }
  }
    let names = [];
    try { if (ctx && typeof ctx.getWorldInfoNames === 'function') names = await ctx.getWorldInfoNames(); } catch (e) {}
    for (const bookName of (names || [])) {
      let data = null;
      try { if (ctx && typeof ctx.loadWorldInfo === 'function') data = await ctx.loadWorldInfo(bookName); } catch (e) {}
      if (!data) continue;
      const list = _extractEntries(data);
      for (const e of list) {
        if (!e || typeof e !== 'object') continue;
        if (e.disable === true || e.enabled === false) continue;
        const content = String(e.content || e.value || '');
        if (!content) continue;
        let eKeys = [];
        if (Array.isArray(e.key)) eKeys = e.key.map(function(x) { return String(x || '').trim(); }).filter(Boolean);
        else if (Array.isArray(e.keys)) eKeys = e.keys.map(function(x) { return String(x || '').trim(); }).filter(Boolean);
        else if (typeof e.key === 'string') eKeys = e.key.split(/[,，、;；\n]/).map(function(x) { return String(x || '').trim(); }).filter(Boolean);
        all.push({ bookName: bookName, title: String(e.comment || e.key || e.name || '').trim(), keys: eKeys, content: content, constant: e.constant === true, enabled: true, bookEnabled: true, activated: false });
      }
    }
    try { wbAppendOwnBooks(all, includeDisabled); } catch (e) {}
    return all;
  }

  async function getAllWorldbookEntries() {
    const books = await _collectAllWorldbooks();
    return books.map(function(e) { return { bookName: e.bookName, title: e.title, content: e.content, enabled: true }; });
  }
