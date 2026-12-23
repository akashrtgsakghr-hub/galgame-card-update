  /* ───────────────────────────────────────────────────────── */
  function getBioLibrary() {
    try { const raw = mainWin.localStorage.getItem(BIO_LIBRARY_KEY); if (raw) { const parsed = JSON.parse(raw); if (parsed && parsed.bios && typeof parsed.bios === 'object') return parsed; } } catch (e) {}
    return { version: 1, bios: {} };
  }
  function saveBioLibrary(lib) { try { mainWin.localStorage.setItem(BIO_LIBRARY_KEY, JSON.stringify(lib)); return true; } catch (e) { return false; } }
  function genBioId() { return 'bio_' + Date.now() + '_' + Math.floor(Math.random() * 100000); }
  function getCurrentCardName() {
    try { const ctx = getSTCtx(); if (ctx && ctx.characters && ctx.characterId != null) { const ch = ctx.characters[ctx.characterId]; if (ch && ch.name) return String(ch.name).trim(); } } catch (e) {}
    return '(未知卡牌)';
  }
  function getCurrentActiveCharNames() {
    const data = readMvuLatest();
    if (!data || !data.stat_data || !data.stat_data.角色) return [];
    return Object.keys(data.stat_data.角色).filter(function(k) { return k !== '示例角色' && k !== 'You' && k !== '你' && !isCharSkeleton(data.stat_data.角色[k]); });
  }
  function collectCharInfoForBio(charName) {
    let info = '';
    try {
      const ctx = getSTCtx();
      if (ctx && ctx.characters && ctx.characterId != null) {
        const ch = ctx.characters[ctx.characterId];
        if (ch) info = ['卡牌名称：' + (ch.name || '(未命名)'), '简介：' + (ch.description || '(无)').slice(0, 1200), '性格：' + (ch.personality || '(无)').slice(0, 800), '场景：' + (ch.scenario || '(无)').slice(0, 500), '创作者注释：' + (ch.creator_notes || '(无)').slice(0, 500)].join('\n');
      }
    } catch (e) {}
    return info || '(无法读取角色卡信息)';
  }

  // 酒馆加载聊天时头像可能先就绪。没有对话身份时，绝不以头像、人设或全局键代替。
  let moonChatEpoch = 0;
  let moonAwaitingId = '';
  const moonStatOwners = new WeakMap();
  function moonId(value) {
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  }
  function getCurrentChatInfo(ctx) {
    ctx = ctx || getSTCtx();
    const empty = { chatId: '', avatar: '', key: '', legacyKey: '' };
    if (!ctx) return empty;
    const group = moonId(ctx.groupId);
    const ch = !group && ctx.characters && ctx.characters[ctx.characterId];
    let active = '';
    try { if (typeof ctx.getCurrentChatId === 'function') active = moonId(ctx.getCurrentChatId()); } catch (e) {}
    const id = moonId(ctx.chatId);
    if (active && id && active !== id) return empty; // 切换过程中的两份上下文尚未对齐
    const selected = group && Array.isArray(ctx.groups) && ctx.groups.find(function(g) { return g && moonId(g.id) === group; });
    const fallbackId = group ? selected && selected.chat_id : ch && ch.chat;
    // 老版宿主没有聊天接口才从卡上找文件名。接口明确返回空值时，卡上可能还是上一局。
    const chatId = active || id || (typeof ctx.getCurrentChatId !== 'function' && ctx.chatId === undefined ? moonId(fallbackId) : '');
    if (!chatId || (moonAwaitingId && chatId !== moonAwaitingId)) return empty;
    const avatar = group ? 'group:' + group : moonId(ch && ch.avatar);
    const integrity = moonId(ctx.chatMetadata && ctx.chatMetadata.integrity);
    const legacyKey = LOCAL_STATE_KEY + '_' + chatId + '|' + (group ? '' : avatar);
    // 新版酒馆为每份聊天文件分配独立标识。重用文件名也不能读到上次的进度。
    const key = integrity || group || chatId.includes('|') || avatar.includes('|')
      ? LOCAL_STATE_KEY + ':v2:' + JSON.stringify([chatId, avatar, integrity])
      : legacyKey;
    return { chatId: chatId, avatar: avatar, key: key, legacyKey: legacyKey, group: group };
  }
  function getChatStateKey() { return getCurrentChatInfo().key; }
  function captureMoonChat() { return { key: getChatStateKey(), epoch: moonChatEpoch }; }
  function isMoonChatCurrent(scope) {
    return !!(scope && scope.key && scope.epoch === moonChatEpoch && scope.key === getChatStateKey());
  }
  function afterMoonChat(scope, fn, ms) {
    return setTimeout(function() { if (isMoonChatCurrent(scope)) fn(); }, ms);
  }
  function readMoonLocal(key) {
    if (!key) return null;
    const store = getStorage();
    try {
      const raw = store && store.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    try {
      if (window.localStorage && window.localStorage !== store) return JSON.parse(window.localStorage.getItem(key));
    } catch (e) {}
    return null;
  }
  // 旧版在本机只记文件名和头像。给已有缓存记下首次确认的归属，防止同名重建后再次认领。
  function canUseMoonLegacy(info, suffix) {
    if (!info.key || info.group || info.chatId.includes('|') || info.avatar.includes('|')) return false;
    const marker = info.legacyKey + suffix + ':owner';
    try {
      const owner = getStorage().getItem(marker);
      if (owner) return owner === info.key;
      if (info.key !== info.legacyKey) getStorage().setItem(marker, info.key);
      return true;
    } catch (e) { return false; }
  }
  function readMoonSavedState(info, meta) {
    if (!info.key) return null;
    const keys = info.key === info.legacyKey ? [info.key] : [info.key, info.legacyKey];
    for (const key of keys) {
      // 独立副本，避免还没确认的结算直接修改聊天文件。
      if (meta && meta[key] && meta[key].stat_data && typeof meta[key].stat_data === 'object') {
        if (key === info.legacyKey && key !== info.key) canUseMoonLegacy(info, '');
        try { return { data: JSON.parse(JSON.stringify(meta[key])), source: 'chat' }; } catch (e) {}
      }
      const data = readMoonLocal(key);
      if (!data || !data.stat_data || typeof data.stat_data !== 'object') continue;
      if (key === info.legacyKey && !canUseMoonLegacy(info, '')) continue;
      return { data: data, source: 'local' };
    }
    return null;
  }
  function loadLocalState() {
    const ctx = getSTCtx();
    const info = getCurrentChatInfo(ctx);
    const saved = readMoonSavedState(info, ctx && ctx.chatMetadata);
    let data = saved && saved.data;
    if (!data) data = { stat_data: { 世界: { 时间: '2000年01月01日 · 星期六 · 00:00', _内部流逝天数: 0, _上次推进时间: '2000年01月01日 · 星期六 · 00:00' }, 角色: {} } };
    moonStatOwners.set(data.stat_data, { key: info.key, epoch: moonChatEpoch });
    return data;
  }

  // 只合并同一次打开、同一聊天的保存。调用酒馆保存前，先确认它仍指向原对话。
  let _metaSaveQueued = null;
  function queueMetadataSave(ctx) {
    if (_metaSaveQueued && isMoonChatCurrent(_metaSaveQueued.scope)) return _metaSaveQueued.task;
    const entry = { scope: captureMoonChat() };
    entry.task = Promise.resolve().then(function() {
      if (_metaSaveQueued === entry) _metaSaveQueued = null;
      if (isMoonChatCurrent(entry.scope) && ctx && typeof ctx.saveMetadata === 'function') return ctx.saveMetadata();
    });
    _metaSaveQueued = entry;
    return entry.task;
  }

  async function saveLocalState(newStatData, opts) {
    if (!newStatData || typeof newStatData !== 'object') return false;
    const scope = moonStatOwners.get(newStatData) || captureMoonChat();
    if (!isMoonChatCurrent(scope)) {
      lastWriteError = scope.key ? '聊天已切换，已停止写入旧档案' : '聊天尚未加载完成，请稍后重试';
      return false;
    }
    moonStatOwners.set(newStatData, scope);
    const showLoading = opts && opts.showLoading === true;
    if (showLoading) showLoadingDialog('当前阶段值发生重大变故，变动正在更新数据中，请勿退出当前页面导致更新失败！');
    try {
      const ctx = getSTCtx();
      const raw = JSON.stringify({ stat_data: newStatData });
      const store = getStorage();
      let written = false;
      try { if (store) { store.setItem(scope.key, raw); written = true; } } catch (e) {}
      try { if (window.localStorage && window.localStorage !== store) { window.localStorage.setItem(scope.key, raw); written = true; } } catch (e) {}
      if (ctx && ctx.chatMetadata) {
        ctx.chatMetadata[scope.key] = JSON.parse(raw);
        if (typeof ctx.saveMetadata === 'function') { await queueMetadataSave(ctx); written = true; }
      }
      if (!written) throw new Error('没有可用的聊天存储位置');
      if (showLoading) await new Promise(function(r) { setTimeout(r, 350); });
      if (!isMoonChatCurrent(scope)) return false;
      lastWriteError = '';
      return true;
    } catch (e) {
      if (!isMoonChatCurrent(scope)) return false;
      lastWriteError = String(e && e.message || e);
      toast('写入失败，请检查当前聊天和存储空间', 'warning');
      return false;
    } finally {
      if (showLoading && isMoonChatCurrent(scope)) closeLoadingDialog();
    }
  }

  function readMvuLatest() { return loadLocalState(); }
  async function writeMvuLatest(newStatData, opts) { return await saveLocalState(newStatData, opts); }

  const SYLVEINA_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b(（]\s*Sylveina\s*[|｜]([^\]\u3015\u3011\uff3d)）\r\n]+)[\]\u3015\u3011\uff3d)）]?/gi;

  /* 分维度标签：[肉体|角色名|L|+|2] / [嫉妒|角色名|M|-|3]

     为什么另开一族，而不是在 [Sylveina|…] 里塞第六个字段：
     老标签的正则被玩家卡里的「正则美化」和好几种旧版脚本共用，加字段 = 所有
     下游解析器都要跟着改，改慢了就是「标签出现在正文里」的线上事故。
     新开一族最坏情况是「AI 没写」——和现在一样不动，不会更坏。

     语义（和状态卡上的叫法对齐）：
       肉体 = 身体层面的推进（拥抱、亲吻、肌肤接触、同寝）
       嫉妒 = 醋意 / 占有欲（第三方介入、玩家与他人亲近、被冷落）
     两个都不是「感情深浅」，所以涨落规则和 E 完全不同（见 computeCharDelta）。 */
  const DIM_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b(（]\s*(肉体|嫉妒)\s*[|｜]([^\]\u3015\u3011\uff3d)）\r\n]+)[\]\u3015\u3011\uff3d)）]?/gi;
  const DIM_TAG_NAME_MAP = { '肉体': 'P', '嫉妒': 'I' };

