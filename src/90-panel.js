  function renderEventStatusCard() {
    const stat = readMvuLatest()?.stat_data;
    if (!stat || !getChatStateKey()) return '<div class="mp-lcd-empty">打开聊天后查看剧情指引</div>';
    const world = stat.世界 || {};
    const gameDay = Math.floor(Number(world._游戏日 ?? world._内部流逝天数) || 0);
    const turnNo = Math.floor(Number(world._回合) || 0);
    const view = moonDirectorView(stat);
    const source = { outline:'玩家大纲', timeline: '时间线', random: '随机事件', opening: '开局', legacy: '旧档延续' }[view.source] || '';
    let html = '<div class="mp-lcd-event-meta">手帐第 <b>' + gameDay + '</b> 天 · 第 <b>' + turnNo + '</b> 页（回合）';
    if (world.时间) html += ' · ' + lcdEscape(world.时间);
    html += '</div><div class="mp-lcd-event-entry">';
    if (!moonDirectorEnabled()) {
      const saved = world._eventState;
      return html + '<b>事件导演已关闭</b><div>剧情指引与时间线触发已暂停。建档和好感结算照常。</div>' +
        (saved?.当前事件 ? '<div>已保留「' + lcdEscape(saved.当前事件) + '」 · 剩 ' + lcdEscape(saved.剩余回合) + ' 回合</div>' : '') + '</div>';
    }
    if (view.paused) html += '<b>暂停推进 · ' + lcdEscape(view.paused) + '</b>';
    if (view.name) {
      html += '<b>' + lcdEscape(view.name) + '</b>';
      const progress = [source, view.source === 'outline' ? '事件 '+view.state.大纲序号+' / '+view.state.大纲总数 : view.type, view.phase].filter(Boolean);
      if(view.state.绑定书) progress.push('来自 '+view.state.绑定书);
      if (view.remaining > 0) progress.push('剩 ' + view.remaining + ' 回合（含本轮）');
      if (progress.length) html += '<div>' + lcdEscape(progress.join(' · ')) + '</div>';
    } else if (!view.paused) {
      if (view.cooldown > 0) html += '<b>事件冷却 · 还剩 ' + lcdEscape(view.cooldown) + ' 回合</b>';
      else if (view.wait > 0) html += '<b>自由互动 · ' + lcdEscape(view.wait) + ' 回合后抽取事件</b>';
      else html += '<b>自由互动</b>';
    }
    if (view.direction && !view.paused) html += '<div>' + lcdEscape(view.direction) + '</div>';
    html += '</div>';
    if (view.state.挂起大纲 && view.source==='timeline') html+='<div class="mp-lcd-event-meta">主线结束后继续玩家大纲</div>';
    if (view.nextName) {
      html += '<div class="mp-lcd-event-meta">下一节点 · ' + lcdEscape(view.nextName)
        + (view.nextTime ? '<br>' + lcdEscape(view.nextTime) : '') + '</div>';
    }
    return html;
  }

  function lcdEscape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function renderPixelMoonIcon(mode) {
    const key = LUNAR_META[mode] ? mode : 'easy';
    const patterns = {
      easy: ['..SSS..', '.SLLLS.', 'SLLLLLS', 'SLLLLLS', 'SLLLLLS', '.SLLLS.', '..SSS..'],
      normal: ['..SSS..', '.SLLLS.', 'SLLLSSS', 'SLLLSSS', 'SLLLSSS', '.SLLLS.', '..SSS..'],
      hard: ['..SSS..', '.SLLSS.', 'SLLSSS.', 'SLLSSS.', 'SLLSSS.', '.SLLSS.', '..SSS..'],
      hell: ['..LLL..', '.LSSSL.', 'LSSSSSL', 'LSSSSSL', 'LSSSSSL', '.LSSSL.', '..LLL..'],
      challenge: ['..LSS..', '.LSSSS.', 'LSSSSSS', 'LSSSSSS', 'LSSSSSS', '.LSSSS.', '..LSS..']
    }[key];
    const title = LUNAR_META[key].title;
    const cells = patterns.join('').split('').map(function(cell) {
      return '<i class="' + (cell === 'L' ? 'lit' : cell === 'S' ? 'shadow' : '') + '"></i>';
    }).join('');
    return '<span class="mp-moon-pixel" role="img" aria-label="' + lcdEscape(title) + '像素月相" title="' + lcdEscape(title) + '">' + cells + '</span>';
  }

  /* 情绪的中文名：像素脸已经把心情画出来了，旁边就不再贴一遍 emoji。
     AI 给的若是普通文字（「平静」），原样显示；若是 emoji，翻成这五个词。 */
  const MOOD_KIND_LABEL = { neutral: '平静', happy: '愉快', sad: '低落', angry: '恼火', shy: '害羞' };
  function moodKindOf(emotion) {
    const e = String(emotion || '');
    if (/[\u{1F600}-\u{1F64F}\u{1F970}-\u{1F97A}\u2764\u{1F495}\u{1F496}\u{1F498}\u{1F618}]/u.test(e)) {
      if (/[\u{1F60A}\u{1F604}\u{1F601}\u{1F642}\u{1F970}\u{1F60D}\u2764\u{1F495}\u{1F496}\u{1F498}\u{1F618}]/u.test(e)) return 'happy';
      if (/[\u{1F622}\u{1F62D}\u{1F61E}\u2639\u{1F97A}]/u.test(e)) return 'sad';
      if (/[\u{1F620}\u{1F621}\u{1F92C}\u{1F4A2}]/u.test(e)) return 'angry';
      if (/[\u{1F633}\u263A\u{1F636}]/u.test(e)) return 'shy';
    }
    return '';
  }
  function moodLabel(emotion) {
    const raw = String(emotion || '').trim();
    if (!raw) return MOOD_KIND_LABEL.neutral;
    const kind = moodKindOf(raw);
    if (kind) return MOOD_KIND_LABEL[kind];
    // 纯文字（平静 / 有点紧张 / 强撑）就照原样显示
    return lcdEscape(raw.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').trim() || MOOD_KIND_LABEL.neutral);
  }

  /* 显示屏翻页键：用两根线稿尖角，不再依赖字体里的三角字符
     （不同像素字体对 ◀ ▶ 的字宽处理不一致，容易把键撑歪）。 */
  function lcdArrow(dir) {
    const d = dir === 'prev' ? 'M14.5 6 8.5 12l6 6' : 'M9.5 6l6 6-6 6';
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  function renderLcdMood(emotion) {
    const e = String(emotion || '😐');
    let kind = 'neutral';
    if (/[😊😄😁🙂🥰😍❤️💕💖😘]/.test(e)) kind = 'happy';
    else if (/[😢😭😞☹️🥺]/.test(e)) kind = 'sad';
    else if (/[😠😡🤬💢]/.test(e)) kind = 'angry';
    else if (/[😳☺️😶‍🌫️]/.test(e)) kind = 'shy';
    const pixels = {
      neutral: ['.....', '.###.', '#...#', '#.#.#', '.....', '.#.#.', '..#..'],
      happy: ['.....', '.###.', '#...#', '#...#', '#.#.#', '#...#', '.###.'],
      sad: ['.....', '.###.', '#...#', '#...#', '#.#.#', '.#.#.', '..#..'],
      angry: ['#...#', '.###.', '#...#', '.#.#.', '#...#', '.###.', '.....'],
      shy: ['.....', '.###.', '#...#', '#.#.#', '#...#', '.###.', '..#..']
    }[kind];
    return '<span class="mp-lcd-pixel-face" role="img" aria-label="心情 ' + lcdEscape(e) + '" title="心情：' + lcdEscape(e) + '">' + pixels.join('').replace(/./g, function(px) { return '<i class="' + (px === '#' ? 'on' : '') + '"></i>'; }) + '</span>';
  }

  function renderJournalMoodStamp(emotion) {
    const raw = String(emotion || '').trim();
    let kind = moodKindOf(raw) || '';
    if (!kind) {
      if (/[😊😄😁🙂🥰😍❤️💕💖😘]|愉|喜|笑|暖|甜|欢|乐|开心/.test(raw)) kind = 'happy';
      else if (/[😳☺️😶‍🌫️]|羞|红|怯|悸|心动/.test(raw)) kind = 'shy';
      else if (/[😢😭😞☹️🥺]|悲|伤|低|落|泣|冷|孤|愁|忧|难过/.test(raw)) kind = 'sad';
      else if (/[😠😡🤬💢]|怒|恼|气|烦|凶|怨/.test(raw)) kind = 'angry';
      else kind = 'neutral';
    }
    const svgMap = {
      happy: '<circle cx="12" cy="12" r="3.2"/><path d="M12 4.5v2.2M12 17.3v2.2M4.5 12h2.2M17.3 12h2.2M6.8 6.8l1.6 1.6M15.6 15.6l1.6 1.6M17.2 6.8l-1.6 1.6M8.4 15.6l-1.6 1.6"/>',
      shy: '<path d="M12 17.8c-3.4-2.5-5.6-4.7-5.6-7.2A3.1 3.1 0 0 1 12 8.7a3.1 3.1 0 0 1 5.6 1.9c0 2.5-2.2 4.7-5.6 7.2z"/><path d="M12 5.4v1.4M8.2 6.2l.8 1M15.8 6.2l-.8 1"/>',
      sad: '<path d="M15.6 14.2A5.8 5.8 0 0 1 9.8 6.4a5.8 5.8 0 1 0 5.8 7.8z"/><path d="M15.8 16.5c0 .9-.7 1.6-1.4 1.6s-1.4-.7-1.4-1.6c0-.9 1.4-2.4 1.4-2.4s1.4 1.5 1.4 2.4z"/>',
      angry: '<path d="M13 4.5L7.5 12h4.2L10.8 19.5 16.8 11.4h-4.1z"/><path d="M6.2 7.2l1.8 1.2M17.8 15.6l-1.8-1.2"/>',
      neutral: '<path d="M17.5 6.5c-3.8.5-7.4 3.4-9.2 7.8l-1.8 3.2 3.2-1.8c4.4-1.8 7.3-5.4 7.8-9.2z"/><path d="M8.8 15.2l3.8-3.8M6.5 17.5l2.2-2.2"/>'
    };
    const label = moodLabel(emotion);
    return '<span class="mp-jrnl-mood-seal is-' + kind + '" role="img" aria-label="心情 ' + label + '" title="心情：' + label + '">' +
      '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (svgMap[kind] || svgMap.neutral) + '</svg></span>';
  }

  function renderLcdCharacterDetails(ch, selectedName) {
    if (!ch) return '<div class="mp-lcd-empty mp-jrnl-empty"><div class="mp-jrnl-empty-title">✎ 这本观察日记还没有记下人物</div>' +
      '<div class="mp-jrnl-empty-sub">' +
      (getSettings().autoBootstrap === false ? '自动建档已关闭，点右侧「记下新角色 → 一键建档案」即可翻开第一页。' : '回到聊天发出第一句话，角色就会自动写进这本手帐里。') +
      '</div></div><div class="mp-jrnl-foot">' + renderSettleTraceHtml(null, '') + '</div>';
    const imp = String(ch.重要度 || '主要');
    const impLabel = imp === '主要' ? '主要人物' : (imp === '次要' ? '次要人物' : imp);
    const voice = String(ch.心声 || '').trim();
    const stateQuota = ch._quota || {};
    const waitingArchive = (typeof moonWaitingForArchive === 'function') && moonWaitingForArchive(ch);
    const waitingHtml = waitingArchive
      ? '<div class="mp-jrnl-wait"><b>⏳ 等待补全初始手记</b><br>上一轮只记下了名字，还没拿到初始好感与心里话；下一轮正常聊天会自动补齐，也可点右侧「记下新角色 → 一键建档案」立刻写好。</div>'
      : '';
    const voiceSyncStatus = String(stateQuota._心声同步状态 || '尚未同步');
    const voiceSyncLabel = voiceSyncStatus === '本轮重复' ? '沿用上轮（未变化）' : voiceSyncStatus;
    const playerAddress = String(ch.对玩家称呼 || '').trim();
    const outfitText = String(ch.服饰 || '').trim();
    const chatPlayerNickname = getChatPlayerIdentity().nickname;
    const marginaliaItems = [];
    if (chatPlayerNickname) marginaliaItems.push('<div class="mp-lcd-identity-chip mp-lcd-player-name"><span>故事里的我</span><b>' + lcdEscape(chatPlayerNickname) + '</b></div>');
    if (playerAddress) marginaliaItems.push('<div class="mp-lcd-identity-chip mp-lcd-character-name"><span>Ta 私下唤我</span><b>' + lcdEscape(playerAddress) + '</b></div>');
    if (outfitText) marginaliaItems.push('<div class="mp-lcd-identity-chip mp-jrnl-outfit"><span>今日衣着</span><b>' + lcdEscape(outfitText) + '</b></div>');
    const marginaliaHtml = marginaliaItems.length ? ('<div class="mp-jrnl-marginalia">' + marginaliaItems.join('') + '</div>') : '';

    const affNum = Number(ch.好感度) || 0;
    const stageName = getRStageFromE(affNum).name;
    const fillPct = Math.max(0, Math.min(100, affNum < 0 ? Math.abs(affNum) : affNum));
    const displayName = lcdDisplayName(selectedName || ch.名字 || '未命名角色');
    const away = isCharAway(ch);

    return '<div class="mp-lcd-character-data mp-jrnl-page">' + waitingHtml +
      '<div class="mp-jrnl-hero">' +
        renderJournalMoodStamp(ch.情绪) +
        '<div class="mp-jrnl-hero-meta">' +
          '<div class="mp-jrnl-name-row">' +
            '<span class="mp-jrnl-name">' + lcdEscape(displayName) + '</span>' +
            '<span class="mp-jrnl-stage-badge">✦ ' + lcdEscape(stageName) + '</span>' +
          '</div>' +
          '<div class="mp-jrnl-tags">' +
            '<span class="mp-jrnl-tag' + (away ? ' is-away' : ' is-here') + '">' + (away ? '○ 暂未在场' : '● 此刻在场') + '</span>' +
            '<span class="mp-jrnl-tag">' + lcdEscape(impLabel) + '</span>' +
            '<span class="mp-jrnl-tag">心情 · ' + moodLabel(ch.情绪) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="mp-jrnl-meter">' +
        '<div class="mp-jrnl-meter-head"><span>心意刻度</span><b>好感 ' + lcdEscape(ch.好感度 ?? 0) + ' / 100 · ' + lcdEscape(stageName) + '</b></div>' +
        '<div class="mp-jrnl-meter-track" role="progressbar" aria-label="好感度刻度" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="' + lcdEscape(affNum) + '">' +
          '<span class="mp-jrnl-meter-fill' + (affNum < 0 ? ' is-neg' : '') + '" style="width:' + fillPct.toFixed(1) + '%"></span>' +
          '<i style="left:17%"></i><i style="left:34%"></i><i style="left:51%"></i><i style="left:68%"></i><i style="left:85%"></i>' +
        '</div>' +
      '</div>' +
      '<div class="mp-lcd-stats">' +
        '<span>好感 <b>' + lcdEscape(ch.好感度 ?? 0) + '</b></span>' +
        '<span>欲望 <b>' + lcdEscape(ch.肉体值 ?? 0) + '</b></span>' +
        '<span>关系 <b>' + lcdEscape(stageName) + '</b></span>' +
        '<span>醋意 <b>' + lcdEscape(ch.嫉妒值 ?? 0) + '</b></span>' +
      '</div>' +
      marginaliaHtml +
      '<div class="mp-lcd-voice mp-jrnl-note">' +
        '<div class="mp-jrnl-note-head"><small>✎ 偷偷记下的心里话</small><span>' + lcdEscape(voiceSyncLabel) + '</span></div>' +
        '<div class="mp-jrnl-note-body">' +
          (voice ? ('<span class="mp-jrnl-quote" aria-hidden="true">“</span>' + lcdEscape(voice)) : '<span class="mp-jrnl-note-empty">这一页还没听见 Ta 的心里话，下一轮对话后会自动记入。</span>') +
        '</div>' +
      '</div>' +
      '<div class="mp-jrnl-foot">' + renderSettleTraceHtml(ch, selectedName) + '</div>' +
    '</div>';
  }

  /* =========================================================
   * 回忆档案、成就与周目结算
   * ========================================================= */
  let _galleryImageDbPromise = null;
  let _galleryPreviewObjectUrl = '';

  function escapeFeatureHtml(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function readChatFeatureValue(key, fallback) {
    const ctx = getSTCtx();
    const info = getCurrentChatInfo(ctx);
    if (!info.key) return fallback;
    const meta = ctx && ctx.chatMetadata;
    const suffix = '__' + key;
    const scoped = info.key + suffix;
    try {
      if (meta && Object.prototype.hasOwnProperty.call(meta, scoped)) return JSON.parse(JSON.stringify(meta[scoped]));
    } catch (e) {}
    const saved = readMoonLocal(scoped);
    if (saved != null && (info.key !== info.legacyKey || canUseMoonLegacy(info, suffix))) return saved;
    // 旧版把进度直接写在聊天头里。复制自其他对话的元数据，不能用来恢复本局进度。
    if (meta && Object.prototype.hasOwnProperty.call(meta, key)) {
      const foreign = Object.keys(meta).some(function(k) {
        return k.startsWith(LOCAL_STATE_KEY) && k !== info.key && k !== info.legacyKey &&
          ((meta[k] && meta[k].stat_data) || k.endsWith(suffix));
      });
      if (!foreign) {
        if (info.key !== info.legacyKey) canUseMoonLegacy(info, suffix);
        try { return JSON.parse(JSON.stringify(meta[key])); } catch (e) {}
      }
    }
    if (info.key === info.legacyKey) return fallback;
    const old = readMoonLocal(info.legacyKey + suffix);
    return old != null && canUseMoonLegacy(info, suffix) ? old : fallback;
  }
  function writeChatFeatureValue(key, value) {
    const ctx = getSTCtx();
    const info = getCurrentChatInfo(ctx);
    if (!info.key) return false;
    let raw;
    try { raw = JSON.stringify(value); } catch (e) { return false; }
    if (raw === undefined) return false;
    let saved = false;
    try {
      if (ctx && ctx.chatMetadata) {
        ctx.chatMetadata[info.key + '__' + key] = JSON.parse(raw);
        saved = true;
        if (typeof ctx.saveMetadata === 'function') {
          /* 走合并队列：一回合里多次 feature 写入只落盘一次 */
          const result = queueMetadataSave(ctx);
          if (result && typeof result.catch === 'function') result.catch(function() {});
        }
      }
    } catch (e) {}
    try { getStorage().setItem(info.key + '__' + key, raw); saved = true; } catch (e) {}
    return saved;
  }
  function getGalleryList() {
    const value = readChatFeatureValue(GALLERY_STORAGE_KEY, []);
    return Array.isArray(value) ? value.filter(function(item) { return item && typeof item === 'object' && item.id; }) : [];
  }
  function saveGalleryList(list) {
    const current = getGalleryList();
    const next = Array.isArray(list) ? list.slice(0, 100) : [];
    const keep = new Set(next.map(function(item) { return item && item.id; }));
    current.forEach(function(item) { if (!keep.has(item.id) && item.imageKey) deleteGalleryImage(item); });
    return writeChatFeatureValue(GALLERY_STORAGE_KEY, next);
  }
  function getEndingArchive() {
    const value = readChatFeatureValue(ENDING_STORAGE_KEY, null);
    if (!value || typeof value !== 'object') return { records: [], prompted: {} };
    return { records: Array.isArray(value.records) ? value.records : [], prompted: value.prompted && typeof value.prompted === 'object' ? value.prompted : {} };
  }
  function saveEndingArchive(value) {
    value.records = (Array.isArray(value.records) ? value.records : []).slice(0, 80);
    return writeChatFeatureValue(ENDING_STORAGE_KEY, value);
  }
  function newFeatureId(prefix) { return prefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000000); }
  function getGalleryImageKey(id) { return getChatStateKey() + '::' + String(id || ''); }
  function openGalleryImageDb() {
    if (_galleryImageDbPromise) return _galleryImageDbPromise;
    const idb = mainWin.indexedDB;
    if (!idb) return Promise.resolve(null);
    _galleryImageDbPromise = new Promise(function(resolve) {
      let request;
      try { request = idb.open(GALLERY_DB_NAME, 1); } catch (e) { resolve(null); return; }
      request.onupgradeneeded = function() {
        const db = request.result;
        if (!db.objectStoreNames.contains('images')) db.createObjectStore('images', { keyPath: 'key' });
      };
      request.onsuccess = function() { resolve(request.result); };
      request.onerror = function() { _galleryImageDbPromise = null; resolve(null); };
      request.onblocked = function() { _galleryImageDbPromise = null; resolve(null); };
    });
    return _galleryImageDbPromise;
  }
  function galleryImageTransaction(mode, action) {
    return openGalleryImageDb().then(function(db) {
      if (!db) throw new Error('浏览器不支持本地图片归档');
      return new Promise(function(resolve, reject) {
        let tx;
        try { tx = db.transaction('images', mode); } catch (e) { reject(e); return; }
        const store = tx.objectStore('images');
        let result;
        try { result = action(store); } catch (e) { reject(e); return; }
        tx.oncomplete = function() { resolve(result && result.result); };
        tx.onerror = function() { reject(tx.error || new Error('图片归档失败')); };
        tx.onabort = function() { reject(tx.error || new Error('图片归档中断')); };
        if (result && result.onerror) result.onerror = function() { reject(result.error || new Error('图片数据读取失败')); };
      });
    });
  }
  async function persistGalleryImage(id, imageUrl) {
    const scope = captureMoonChat();
    const url = String(imageUrl || '');
    if (!/^https?:\/\//i.test(url) && !/^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(url) && !/^blob:/i.test(url)) throw new Error('图片地址格式无效');
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('图片下载失败');
      const blob = await response.blob();
      if (!isMoonChatCurrent(scope)) throw new Error('聊天已切换');
      if (!blob || !blob.size || blob.size > 15 * 1024 * 1024) throw new Error('图片为空或超过 15 MB');
      const key = getGalleryImageKey(id);
      await galleryImageTransaction('readwrite', function(store) { return store.put({ key: key, blob: blob, savedAt: Date.now() }); });
      return { imageKey: key, imageUrl: '' };
    } catch (e) {
      if (/^https?:\/\//i.test(url)) return { imageKey: '', imageUrl: url };
      throw new Error('本机图片归档失败：' + (e && e.message || e));
    }
  }
  async function loadGalleryImage(item) {
    if (!item) return '';
    if (item.imageKey) {
      try {
        const record = await galleryImageTransaction('readonly', function(store) { return store.get(item.imageKey); });
        if (record && record.blob) return (mainWin.URL || URL).createObjectURL(record.blob);
      } catch (e) {}
    }
    return /^https?:\/\//i.test(String(item.imageUrl || '')) ? item.imageUrl : '';
  }
  async function deleteGalleryImage(item) {
    if (!item || !item.imageKey) return;
    try { await galleryImageTransaction('readwrite', function(store) { return store.delete(item.imageKey); }); } catch (e) {}
  }
  async function cleanExpiredGalleryImages() {
    const scope = captureMoonChat();
    const days = Math.max(0, Number(getSettings().galleryRetentionDays) || 0);
    if (!days) return;
    const now = Date.now(), list = getGalleryList();
    let changed = false;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.createdAt && now - Number(item.createdAt) > days * 86400000 && (item.imageKey || item.imageUrl)) {
        await deleteGalleryImage(item);
        if (!isMoonChatCurrent(scope)) return;
        item.imageKey = ''; item.imageUrl = ''; item.isExpired = true; changed = true;
      }
    }
    if (changed) saveGalleryList(list);
  }
  const IMAGE_PROVIDER_META = {
    pollinations: { name: 'Pollinations（免 Key）', defaultUrl: 'https://image.pollinations.ai', defaultModel: 'flux', needsKey: false },
    novelai: { name: 'NovelAI', defaultUrl: 'https://image.novelai.net/ai/generate-image', defaultModel: 'nai-diffusion-3', needsKey: true },
    sdwebui: { name: 'Stable Diffusion WebUI', defaultUrl: 'http://127.0.0.1:7860', defaultModel: '', needsKey: false },
    openai: { name: 'OpenAI 兼容图像接口', defaultUrl: 'https://api.openai.com/v1/images/generations', defaultModel: 'dall-e-3', needsKey: true },
    midjourney: { name: 'Midjourney Proxy', defaultUrl: '', defaultModel: 'mj-v6', needsKey: false }
  };

  function getImageGenConfig() {
    const defaultNeg = 'lowres, bad anatomy, bad hands, text, worst quality, low quality, jpeg artifacts, watermark, blurry, vertical orientation, portrait orientation';
    const defaultChannels = {
      pollinations: { apiUrl: 'https://image.pollinations.ai', apiKey: '', model: 'flux' },
      novelai: { apiUrl: 'https://image.novelai.net/ai/generate-image', apiKey: '', model: 'nai-diffusion-3' },
      sdwebui: { apiUrl: 'http://127.0.0.1:7860', apiKey: '', model: '' },
      openai: { apiUrl: 'https://api.openai.com/v1/images/generations', apiKey: '', model: 'dall-e-3' },
      midjourney: { apiUrl: '', apiKey: '', model: 'mj-v6' }
    };
    let raw = {};
    try {
      const ls = getStorage();
      raw = JSON.parse((ls && ls.getItem(IMAGE_CONFIG_KEY)) || '{}') || {};
    } catch (e) { raw = {}; }
    const channels = {};
    Object.keys(defaultChannels).forEach(function(k) {
      channels[k] = Object.assign({}, defaultChannels[k], (raw.channels && raw.channels[k]) || {});
    });
    // 兼容迁移旧版单渠道字段
    const legacyProv = raw.imageProvider || 'pollinations';
    if (channels[legacyProv]) {
      if (raw.imageApiUrl && ! (raw.channels && raw.channels[legacyProv] && raw.channels[legacyProv].apiUrl)) channels[legacyProv].apiUrl = raw.imageApiUrl;
      if (raw.imageApiKey && ! (raw.channels && raw.channels[legacyProv] && raw.channels[legacyProv].apiKey)) channels[legacyProv].apiKey = raw.imageApiKey;
      if (raw.imageModel && ! (raw.channels && raw.channels[legacyProv] && raw.channels[legacyProv].model)) channels[legacyProv].model = raw.imageModel;
    }
    const primaryProvider = (raw.primaryProvider && IMAGE_PROVIDER_META[raw.primaryProvider]) ? raw.primaryProvider : (IMAGE_PROVIDER_META[legacyProv] ? legacyProv : 'pollinations');
    const secondaryProvider = (raw.secondaryProvider && (raw.secondaryProvider === 'none' || IMAGE_PROVIDER_META[raw.secondaryProvider])) ? raw.secondaryProvider : 'none';
    const maxRetries = Math.max(1, Math.min(5, parseInt(raw.maxRetries, 10) || 5));
    const activeCh = channels[primaryProvider] || defaultChannels.pollinations;
    return {
      primaryProvider: primaryProvider,
      secondaryProvider: secondaryProvider,
      maxRetries: maxRetries,
      channels: channels,
      imageProvider: primaryProvider,
      imageApiUrl: activeCh.apiUrl || '',
      imageApiKey: activeCh.apiKey || '',
      imageModel: activeCh.model || '',
      imageNegativePrompt: typeof raw.imageNegativePrompt === 'string' ? raw.imageNegativePrompt : defaultNeg
    };
  }

  function saveImageGenConfig(config) {
    const allowed = ['pollinations', 'novelai', 'sdwebui', 'openai', 'midjourney'];
    if (!config || typeof config !== 'object') return false;
    const current = getImageGenConfig();
    const channels = Object.assign({}, current.channels);
    if (config.channels && typeof config.channels === 'object') {
      allowed.forEach(function(k) {
        if (config.channels[k] && typeof config.channels[k] === 'object') {
          channels[k] = {
            apiUrl: String(config.channels[k].apiUrl != null ? config.channels[k].apiUrl : (channels[k] && channels[k].apiUrl) || '').trim(),
            apiKey: String(config.channels[k].apiKey != null ? config.channels[k].apiKey : (channels[k] && channels[k].apiKey) || '').trim(),
            model: String(config.channels[k].model != null ? config.channels[k].model : (channels[k] && channels[k].model) || '').trim()
          };
        }
      });
    }
    const primary = allowed.indexOf(config.primaryProvider) >= 0 ? config.primaryProvider : (allowed.indexOf(config.imageProvider) >= 0 ? config.imageProvider : current.primaryProvider);
    if (config.imageApiUrl !== undefined || config.imageApiKey !== undefined || config.imageModel !== undefined) {
      const targetProv = allowed.indexOf(config.editingProvider) >= 0 ? config.editingProvider : primary;
      channels[targetProv] = {
        apiUrl: String(config.imageApiUrl !== undefined ? config.imageApiUrl : channels[targetProv].apiUrl).trim(),
        apiKey: String(config.imageApiKey !== undefined ? config.imageApiKey : channels[targetProv].apiKey).trim(),
        model: String(config.imageModel !== undefined ? config.imageModel : channels[targetProv].model).trim()
      };
    }
    const secondary = (config.secondaryProvider === 'none' || allowed.indexOf(config.secondaryProvider) >= 0) ? config.secondaryProvider : current.secondaryProvider;
    const maxRetries = Math.max(1, Math.min(5, parseInt(config.maxRetries, 10) || current.maxRetries || 5));
    const activeCh = channels[primary] || { apiUrl: '', apiKey: '', model: '' };
    const payload = {
      primaryProvider: primary,
      secondaryProvider: secondary,
      maxRetries: maxRetries,
      channels: channels,
      imageProvider: primary,
      imageApiUrl: activeCh.apiUrl,
      imageApiKey: activeCh.apiKey,
      imageModel: activeCh.model,
      imageNegativePrompt: config.imageNegativePrompt !== undefined ? String(config.imageNegativePrompt).trim() : current.imageNegativePrompt
    };
    try {
      const ls = getStorage();
      if (ls) ls.setItem(IMAGE_CONFIG_KEY, JSON.stringify(payload));
      return true;
    } catch (e) { return false; }
  }

  /* ── 画风与画师串预设库（支持多套画师串、正面提示词、负面提示词） ── */
  function getCgStylePresets() {
    try {
      const ls = getStorage();
      const raw = ls && ls.getItem(CG_STYLE_PRESETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.presets)) return parsed;
      }
    } catch (e) {}
    return {
      version: 1,
      presets: [
        {
          id: 'preset_default_gal',
          name: ' 日系Galgame清透CG（默认示例）',
          artistPrompt: 'anime style, key visual, visual novel CG, makoto shinkai, kyoto animation, ask (askzy), ciloranko',
          positivePrompt: 'masterpiece, best quality, ultra-detailed, horizontal composition, 16:9 aspect ratio, cinematic lighting, soft dramatic shadows, expressive eyes, detailed background',
          negativePrompt: 'lowres, bad anatomy, bad hands, extra digits, fewer digits, text, watermark, signature, worst quality, low quality, blurry, vertical orientation',
          enabled: false,
          updatedAt: Date.now()
        }
      ]
    };
  }

  function saveCgStylePresets(lib) {
    try {
      const ls = getStorage();
      if (ls && lib && Array.isArray(lib.presets)) {
        ls.setItem(CG_STYLE_PRESETS_KEY, JSON.stringify(lib));
        return true;
      }
    } catch (e) {}
    return false;
  }

  function getEnabledCgStylePreset() {
    const lib = getCgStylePresets();
    const found = (lib.presets || []).filter(function(p) { return p && p.enabled === true; });
    return found.length ? found[0] : null;
  }

  /* ── 画风与画师串预设管理弹窗 ── */
  function openCgStylePresetsDialog(onBack) {
    const lib = getCgStylePresets();
    const presets = lib.presets || [];
    const rows = presets.map(function(p) {
      const isEn = p.enabled === true;
      return '<div style="padding:10px;margin-bottom:8px;background:var(--k-sur-0, #100a13);border:1px solid ' + (isEn ? 'var(--k-accent)' : 'var(--k-frame, #59304d)') + ';border-radius:4px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">' +
          '<b style="color:var(--k-accent-2, #ffb8eb);font-size:12px;">' + escapeFeatureHtml(p.name || '未命名预设') + '</b>' +
          '<button type="button" class="moon-cg-preset-toggle" data-id="' + escapeFeatureHtml(p.id) + '" style="padding:3px 9px;font-size:10.5px;cursor:pointer;background:' + (isEn ? 'var(--k-sur-2, #37102f);border:1px solid #6ee7b7;color:#6ee7b7' : 'var(--k-sur-1, #1c1020);border:1px solid var(--k-fg-3, #a94d8b);color:var(--k-fg-2, #e9c3dc)') + ';">' + (isEn ? '已启用' : '启用此预设') + '</button>' +
        '</div>' +
        '<div style="font-size:10px;color:#a5f3fc;line-height:1.5;word-break:break-all;"><b>画师串：</b>' + escapeFeatureHtml(String(p.artistPrompt || '(无)').slice(0, 110)) + '</div>' +
        '<div style="font-size:10px;color:#cbd5e1;line-height:1.5;word-break:break-all;"><b>正面词：</b>' + escapeFeatureHtml(String(p.positivePrompt || '(无)').slice(0, 110)) + '</div>' +
        '<div style="font-size:10px;color:#94a3b8;line-height:1.5;word-break:break-all;"><b>负面词：</b>' + escapeFeatureHtml(String(p.negativePrompt || '(无)').slice(0, 90)) + '</div>' +
        '<div style="display:flex;gap:6px;margin-top:7px;">' +
          '<button type="button" class="moon-cg-preset-edit" data-id="' + escapeFeatureHtml(p.id) + '" style="flex:1;padding:5px;font-size:10.5px;">编辑</button>' +
          '<button type="button" class="moon-cg-preset-del" data-id="' + escapeFeatureHtml(p.id) + '" style="flex:0.6;padding:5px;font-size:10.5px;">删除</button>' +
        '</div>' +
      '</div>';
    }).join('');

    const html = '<div style="font-size:11px;color:var(--k-accent-2, #f9a8d4);line-height:1.7;margin-bottom:8px;">' +
      '可保存多套<b>画师串、正面提示词、负面提示词</b>。启用后，显影 CG 时会自动将画师串与正面/负面提示词拼接到画面描述中。</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
        '<button type="button" id="moon-cg-preset-new" style="flex:1;padding:8px;font-weight:600;cursor:pointer;">＋ 新建画风/画师串预设</button>' +
      '</div>' +
      '<div style="max-height:46vh;overflow-y:auto;">' + (rows || '<div style="padding:16px;text-align:center;color:#94a3b8;">暂无预设，点击上方按钮新建一套吧！</div>') + '</div>';

    showModalDialog('画风与画师串预设库', html, function() {
      if (typeof onBack === 'function') setTimeout(onBack, 150);
    }, {
      confirmText: '完成返回',
      onOpen: function(mask) {
        mask.querySelector('#moon-cg-preset-new').addEventListener('click', function() {
          try { mask.remove(); } catch (e) {}
          openCgStylePresetEditDialog(null, function() { openCgStylePresetsDialog(onBack); });
        });
        mask.querySelectorAll('.moon-cg-preset-toggle').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id');
            const curLib = getCgStylePresets();
            let nowEnabled = false;
            (curLib.presets || []).forEach(function(item) {
              if (item.id === id) {
                item.enabled = !item.enabled;
                nowEnabled = item.enabled;
              } else {
                item.enabled = false;
              }
            });
            saveCgStylePresets(curLib);
            try { mask.remove(); } catch (e) {}
            toast(nowEnabled ? '已启用画风预设' : '已停用画风预设', nowEnabled ? 'success' : 'info');
            openCgStylePresetsDialog(onBack);
          });
        });
        mask.querySelectorAll('.moon-cg-preset-edit').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id');
            try { mask.remove(); } catch (e) {}
            openCgStylePresetEditDialog(id, function() { openCgStylePresetsDialog(onBack); });
          });
        });
        mask.querySelectorAll('.moon-cg-preset-del').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id');
            const curLib = getCgStylePresets();
            curLib.presets = (curLib.presets || []).filter(function(x) { return x.id !== id; });
            saveCgStylePresets(curLib);
            toast('预设已删除', 'info');
            try { mask.remove(); } catch (e) {}
            openCgStylePresetsDialog(onBack);
          });
        });
      }
    });
  }

  function openCgStylePresetEditDialog(presetId, onDone) {
    const lib = getCgStylePresets();
    const existing = presetId ? (lib.presets || []).find(function(x) { return x.id === presetId; }) : null;
    const item = existing || {
      id: newFeatureId('cgpreset'),
      name: '',
      artistPrompt: '',
      positivePrompt: 'masterpiece, best quality, ultra-detailed, horizontal composition, 16:9 aspect ratio, cinematic lighting',
      negativePrompt: 'lowres, bad anatomy, bad hands, text, watermark, worst quality, low quality, blurry, vertical orientation',
      enabled: true
    };
    const html = '<div style="display:flex;flex-direction:column;gap:8px;font-size:11.5px;">' +
      '<label>预设名称<input id="moon-cgp-name" type="text" value="' + escapeFeatureHtml(item.name) + '" placeholder="例如：清透水彩Gal风 / 赛璐璐厚涂" style="width:100%;box-sizing:border-box;padding:7px;margin-top:3px;background:#09060d;border:1px solid var(--k-fg-3, #a94d8b);color:var(--k-accent-2, #fce7f3);"></label>' +
      '<label>画师串 (Artist / Style Tags)<textarea id="moon-cgp-artist" placeholder="例如：artist:ask_(askzy), ciloranko, anime visual novel style..." style="width:100%;box-sizing:border-box;min-height:54px;padding:7px;margin-top:3px;background:#09060d;border:1px solid var(--k-fg-3, #a94d8b);color:#a5f3fc;font-family:monospace;">' + escapeFeatureHtml(item.artistPrompt) + '</textarea></label>' +
      '<label>正面提示词 (Positive Quality & Composition)<textarea id="moon-cgp-pos" placeholder="masterpiece, best quality, horizontal composition, 16:9..." style="width:100%;box-sizing:border-box;min-height:54px;padding:7px;margin-top:3px;background:#09060d;border:1px solid var(--k-fg-3, #a94d8b);color:var(--k-accent-2, #fce7f3);font-family:monospace;">' + escapeFeatureHtml(item.positivePrompt) + '</textarea></label>' +
      '<label>负面提示词 (Negative Prompt / UC)<textarea id="moon-cgp-neg" placeholder="lowres, bad anatomy, bad hands, text, watermark..." style="width:100%;box-sizing:border-box;min-height:54px;padding:7px;margin-top:3px;background:#09060d;border:1px solid var(--k-fg-3, #a94d8b);color:#fca5a5;font-family:monospace;">' + escapeFeatureHtml(item.negativePrompt) + '</textarea></label>' +
      '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:var(--k-accent-2, #ffb8eb);"><input type="checkbox" id="moon-cgp-enable"' + (item.enabled !== false ? ' checked' : '') + '> 保存后立即启用此预设</label>' +
    '</div>';

    showModalDialogCancelable(existing ? ' 编辑画风预设' : '＋ 新建画风预设', html,
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask'); if (!mask) return;
        const name = mask.querySelector('#moon-cgp-name').value.trim() || '自定义画风预设';
        const artist = mask.querySelector('#moon-cgp-artist').value.trim();
        const pos = mask.querySelector('#moon-cgp-pos').value.trim();
        const neg = mask.querySelector('#moon-cgp-neg').value.trim();
        const enableNow = mask.querySelector('#moon-cgp-enable').checked;
        const curLib = getCgStylePresets();
        if (!Array.isArray(curLib.presets)) curLib.presets = [];
        if (enableNow) {
          curLib.presets.forEach(function(p) { p.enabled = false; });
        }
        const updated = {
          id: item.id,
          name: name,
          artistPrompt: artist,
          positivePrompt: pos,
          negativePrompt: neg,
          enabled: enableNow,
          updatedAt: Date.now()
        };
        const idx = curLib.presets.findIndex(function(x) { return x.id === item.id; });
        if (idx >= 0) curLib.presets[idx] = updated;
        else curLib.presets.unshift(updated);
        saveCgStylePresets(curLib);
        toast('画风预设已保存', 'success');
        if (typeof onDone === 'function') setTimeout(onDone, 150);
      },
      function() { if (typeof onDone === 'function') setTimeout(onDone, 150); },
      { confirmText: '保存预设', cancelText: '取消' }
    );
  }

  /* ── 组装完整横构图提示词（合并画师串预设 + 正面词 + 当前画面描述） ── */
  function composeFullCgPrompts(scenePrompt, itemNegativePrompt) {
    const preset = getEnabledCgStylePreset();
    const config = getImageGenConfig();
    const parts = [];
    if (preset && preset.artistPrompt) parts.push(String(preset.artistPrompt).trim());
    if (preset && preset.positivePrompt) parts.push(String(preset.positivePrompt).trim());
    if (!/horizontal composition|16:9|widescreen/i.test(parts.join(' ') + ' ' + String(scenePrompt || ''))) {
      parts.push('horizontal composition, 16:9 aspect ratio, widescreen, cinematic anime visual novel CG');
    }
    if (scenePrompt) parts.push(String(scenePrompt).trim());
    const finalPositive = parts.filter(Boolean).join(', ').replace(/,\s*,+/g, ', ').slice(0, 2800);

    const negParts = [];
    if (preset && preset.negativePrompt) negParts.push(String(preset.negativePrompt).trim());
    if (itemNegativePrompt) negParts.push(String(itemNegativePrompt).trim());
    if (!negParts.length && config.imageNegativePrompt) negParts.push(String(config.imageNegativePrompt).trim());
    const finalNegative = negParts.filter(Boolean).join(', ').slice(0, 1000);
    return { positive: finalPositive, negative: finalNegative };
  }

  function blobToDataUrl(blob) {
    return new Promise(function(resolve, reject) {
      const reader = new FileReader();
      reader.onload = function() { resolve(String(reader.result || '')); };
      reader.onerror = function() { reject(new Error('图片读取失败')); };
      reader.readAsDataURL(blob);
    });
  }

  async function requestSingleImageProvider(provider, channelCfg, input, negative) {
    const meta = IMAGE_PROVIDER_META[provider] || IMAGE_PROVIDER_META.pollinations;
    const apiUrl = String((channelCfg && channelCfg.apiUrl) || meta.defaultUrl || '').trim();
    const apiKey = String((channelCfg && channelCfg.apiKey) || '').trim();
    const model = String((channelCfg && channelCfg.model) || meta.defaultModel || '').trim();

    if (provider === 'novelai') {
      if (!apiKey) throw new Error('请先填写 NovelAI API Key');
      const response = await fetch(apiUrl || 'https://image.novelai.net/ai/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
        body: JSON.stringify({
          input: input,
          model: model || 'nai-diffusion-3',
          action: 'generate',
          parameters: { width: 1216, height: 832, scale: 5, sampler: 'k_euler', steps: 28, n_samples: 1, negative_prompt: negative }
        })
      });
      if (!response.ok) throw new Error('NovelAI HTTP ' + response.status);
      return await blobToDataUrl(await response.blob());
    }
    if (provider === 'sdwebui') {
      let url = (apiUrl || 'http://127.0.0.1:7860').replace(/\/+$/, '');
      if (!url.endsWith('/sdapi/v1/txt2img')) url += '/sdapi/v1/txt2img';
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = 'Bearer ' + apiKey;
      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ prompt: input, negative_prompt: negative, width: 1024, height: 576, steps: 25, cfg_scale: 7 })
      });
      if (!response.ok) throw new Error('SD WebUI HTTP ' + response.status);
      const json = await response.json();
      if (json.images && json.images[0]) return 'data:image/png;base64,' + json.images[0];
      throw new Error('SD WebUI 未返回有效图片');
    }
    if (provider === 'openai') {
      if (!apiKey) throw new Error('请先填写图像 API Key');
      let url = (apiUrl || 'https://api.openai.com').replace(/\/+$/, '');
      if (!/\/images\/generations$/i.test(url)) url += url.endsWith('/v1') ? '/images/generations' : '/v1/images/generations';
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
        body: JSON.stringify({ model: model || 'dall-e-3', prompt: input, size: '1792x1024', response_format: 'b64_json' })
      });
      if (!response.ok) throw new Error('图像 API HTTP ' + response.status);
      const json = await response.json(), row = json.data && json.data[0];
      if (row && row.b64_json) return 'data:image/png;base64,' + row.b64_json;
      if (row && /^https?:\/\//i.test(row.url || '')) return row.url;
      throw new Error('图像 API 未返回可用图片');
    }
    if (provider === 'midjourney') {
      const base = apiUrl.replace(/\/+$/, '');
      if (!base) throw new Error('请先填写 Midjourney Proxy 地址');
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['mj-api-secret'] = apiKey;
      const response = await fetch(base + '/mj/submit/imagine', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ prompt: input + ' --ar 16:9' })
      });
      if (!response.ok) throw new Error('Midjourney Proxy HTTP ' + response.status);
      const task = await response.json(), taskId = task.result;
      if (!taskId) throw new Error('Midjourney 任务提交失败');
      for (let i = 0; i < 40; i++) {
        await new Promise(function(resolve) { setTimeout(resolve, 3000); });
        const check = await fetch(base + '/mj/task/' + encodeURIComponent(taskId) + '/fetch', { headers: headers });
        if (!check.ok) continue;
        const result = await check.json();
        if (result.status === 'SUCCESS' && /^https?:\/\//i.test(result.imageUrl || '')) return result.imageUrl;
        if (result.status === 'FAILED') throw new Error('Midjourney 生成失败：' + String(result.failReason || '未知原因').slice(0, 120));
      }
      throw new Error('Midjourney 生成超时');
    }
    const encoded = encodeURIComponent(input.slice(0, 450));
    return 'https://image.pollinations.ai/prompt/' + encoded + '?width=1280&height=720&nologo=true&seed=' + Math.floor(Math.random() * 100000);
  }

  async function callImageGenerationApi(prompt, customNegativePrompt) {
    // 图片模式闸门：只有「月相内置」才允许发请求；第三方接管 / 手动 / 纯文字一律拒绝
    galAssertImageGenerationAllowed();
    const config = getImageGenConfig();
    const composed = composeFullCgPrompts(prompt, customNegativePrompt);
    const input = composed.positive;
    const negative = composed.negative;
    if (!input) throw new Error('缺少图片提示词');

    const maxRetries = Math.max(1, Math.min(5, Number(config.maxRetries) || 5));
    const providersToTry = [config.primaryProvider || 'pollinations'];
    if (config.secondaryProvider && config.secondaryProvider !== 'none' && config.secondaryProvider !== providersToTry[0]) {
      providersToTry.push(config.secondaryProvider);
    }

    let lastError = null;
    for (let pIdx = 0; pIdx < providersToTry.length; pIdx++) {
      const prov = providersToTry[pIdx];
      const provLabel = (IMAGE_PROVIDER_META[prov] && IMAGE_PROVIDER_META[prov].name) || prov;
      const channelCfg = (config.channels && config.channels[prov]) || {};
      const roleTag = pIdx === 0 ? '默认渠道' : '次用备用渠道';

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          updateLoadingDialogText('正在通过' + roleTag + '【' + provLabel + '】显影 CG（第 ' + attempt + '/' + maxRetries + ' 次尝试）…');
        } catch (e) {}
        try {
          const resultUrl = await requestSingleImageProvider(prov, channelCfg, input, negative);
          if (resultUrl) return resultUrl;
        } catch (err) {
          lastError = err;
          try { console.warn('[Doki CG] ' + roleTag + ' ' + prov + ' 第 ' + attempt + '/' + maxRetries + ' 次失败：', err); } catch (e2) {}
          if (attempt < maxRetries) {
            await new Promise(function(r) { setTimeout(r, 900); });
          }
        }
      }
      if (pIdx === 0 && providersToTry.length > 1) {
        try { toast('默认渠道连续 ' + maxRetries + ' 次失败，正在自动切换至次用渠道…', 'warning'); } catch (e) {}
      }
    }
    throw lastError || new Error('生图请求在重试 ' + maxRetries + ' 次后仍未成功');
  }

  function getAchievementTriggerLedger() {
    const list = readChatFeatureValue(ACHIEVEMENT_TRIGGER_KEY, []);
    return Array.isArray(list) ? list : [];
  }
  function markAchievementTrigger(key) {
    const list = getAchievementTriggerLedger();
    if (list.indexOf(key) >= 0) return false;
    list.push(key);
    writeChatFeatureValue(ACHIEVEMENT_TRIGGER_KEY, list.slice(-160));
    return true;
  }
  function stableFeatureHash(value) {
    const text = String(value || ''); let hash = 2166136261;
    for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(36);
  }

  function collectCurrentSceneContextForCg() {
    const latestAi = getLatestAiMessage();
    const latestScene = latestAi && latestAi.msg ? storyTextForPrompt(latestAi.msg.mes).replace(/[\[\(【〔]\s*Sylveina\|[\s\S]*$/i, '').trim() : '';
    const hist = collectChatHistoryContext(2800);
    return {
      latestScene: latestScene.slice(-1800),
      recentChat: String(hist.chat || '').slice(-2400)
    };
  }

  function triggerAchievementUnlock(charName, eventType, triggerReason, triggerKey) {
    const scope = captureMoonChat();
    return (async function() {
      if (getGalleryList().some(function(item) { return item.triggerKey === triggerKey; })) return;
      const sceneCtx = collectCurrentSceneContextForCg();
      const systemPrompt = '你是日系视觉小说的成就策划。请结合当前剧情画面上下文，只输出 JSON 对象，字段为 title、desc、prompt、uc。title 不超过 24 字，desc 为 15 至 40 字，prompt 是根据当前画面生成的英文横构图动漫场景描述（默认横构图：包含 horizontal composition, 16:9 aspect ratio, widescreen, cinematic anime visual novel CG），uc 是负面提示词。不要输出 HTML。';
      const userPrompt = (charName === '全局剧情' ? '根据整个场景和实际参与者记录一次共同成就。' : '角色：' + String(charName).slice(0, 100)) + '\n事件：' + String(eventType).slice(0, 40) + '\n契机：' + String(triggerReason).slice(0, 160) + (sceneCtx.latestScene ? ('\n\n【当前最新画面正文】\n' + sceneCtx.latestScene) : '') + (sceneCtx.recentChat ? ('\n\n【近期对话上下文】\n' + sceneCtx.recentChat) : '') + '\n\n请按剧情中已经确立的关系写一枚值得收藏的剧情成就与默认横构图 CG 提示词。';
      let result = null;
      try { result = extractJson(await callOpeningModel(hasValidCustomAIConfig() ? 'custom' : 'main', systemPrompt, userPrompt)); } catch (e) {}
      if (!isMoonChatCurrent(scope)) return;
      const list = getGalleryList();
      if (list.some(function(item) { return item.triggerKey === triggerKey; })) return;
      result = result && typeof result === 'object' && !Array.isArray(result) ? result : {};
      let rawPrompt = String(result.prompt || ('horizontal composition, 16:9 aspect ratio, widescreen, romantic anime visual novel CG, ' + charName + ', tender emotional scene, cinematic horizontal composition')).trim();
      if (!/horizontal composition|16:9/i.test(rawPrompt)) {
        rawPrompt = 'horizontal composition, 16:9 aspect ratio, widescreen, ' + rawPrompt;
      }
      const item = {
        id: newFeatureId('ach'), triggerKey: triggerKey, char: String(charName),
        title: String(result.title || (charName === '全局剧情' ? triggerReason : '与' + charName + '的命定回响')).slice(0, 80),
        desc: String(result.desc || '在这个重要的瞬间，彼此的羁绊留下了新的印记。').slice(0, 300),
        prompt: rawPrompt.slice(0, 2500),
        uc: String(result.uc || 'worst quality, low quality, blurry, watermark').slice(0, 500),
        imageKey: '', imageUrl: '', createdAt: Date.now(), isEnding: false
      };
      list.unshift(item);
      saveGalleryList(list);
      const html = '<div style="text-align:center;padding:8px 0"><b>成就解锁</b><div style="font-size:15px;color:var(--k-accent-2, #f9a8d4);margin:8px 0">《' + escapeFeatureHtml(item.title) + '》</div><div>' + escapeFeatureHtml(item.desc) + '</div><div style="margin-top:10px;color:#94a3b8">已加入本聊天的回忆画廊（默认不自动生图，点击下方「查看当前回忆」即可发送生图请求显影 CG）。</div></div>';
      showModalDialogCancelable('成就记录', html,
        function() {
          setTimeout(function() { developCGItem(item); }, 150);
        },
        null,
        { confirmText: '查看当前回忆（显影 CG）', cancelText: '先收入回忆' }
      );
    })();
  }

  async function developCGItem(item) {
    const scope = captureMoonChat();
    if (!item || !item.prompt) { toast('这条回忆没有图片提示词', 'warning'); return; }
    const gate = galImageGenerationAllowed();
    if (!gate.allowed) { toast(gate.reason, 'warning'); return; }
    const taskToken = galImageTaskToken();
    showLoadingDialog('正在显影这段回忆 CG…');
    try {
      const generated = await callImageGenerationApi(item.prompt, item.uc);
      if (!isMoonChatCurrent(scope)) return;
      // 生成期间玩家可能已经把模式切成第三方 / 关闭：这时结果必须丢弃，不能继续归档
      if (!galImageTaskStillValid(taskToken)) { closeLoadingDialog(); return; }
      const stored = await persistGalleryImage(item.id, generated);
      if (!isMoonChatCurrent(scope)) return;
      const list = getGalleryList();
      const index = list.findIndex(function(row) { return row.id === item.id; });
      if (index < 0) throw new Error('回忆记录已不存在');
      list[index].imageKey = stored.imageKey; list[index].imageUrl = stored.imageUrl; list[index].isExpired = false;
      if (!saveGalleryList(list)) throw new Error('图片已生成，但无法保存回忆索引');
      closeLoadingDialog();
      const previewUrl = /^https?:\/\//i.test(stored.imageUrl) ? stored.imageUrl : generated;
      showModalDialog('回忆 CG 已显影', '<div id="moon-cg-preview" style="margin:8px 0"></div><div>已归档到当前聊天的回忆画廊。</div>', null, { confirmText: '知道了', onOpen: function(mask) { const image = mainDoc.createElement('img'); image.src = previewUrl; image.alt = item.title; image.style.cssText = 'width:100%;display:block;border:1px solid var(--k-frame, #693253)'; mask.querySelector('#moon-cg-preview').appendChild(image); } });
    } catch (err) {
      if (!isMoonChatCurrent(scope)) return;
      closeLoadingDialog();
      toast('CG 显影失败：' + String(err && err.message || err).slice(0, 180), 'warning');
    }
  }

  function downloadFileViaBrowser(url, filename) {
    try {
      const anchor = mainDoc.createElement('a');
      const rawName = String(filename || 'Moon Pocket');
      const hasExt = /\.[a-z0-9]{2,5}$/i.test(rawName);
      anchor.href = url;
      anchor.download = rawName + (hasExt ? '' : (/^data:image\/jpeg/i.test(String(url)) ? '.jpg' : '.png'));
      mainDoc.body.appendChild(anchor); anchor.click(); setTimeout(function() { try { anchor.remove(); } catch (e) {} }, 250);
    } catch (e) { toast('下载失败：' + String(e && e.message || e), 'warning'); }
  }
  function closeFeatureModal(mask) {
    const button = mask && mask.querySelector('#moon-modal-confirm');
    if (button) button.click();
  }
  async function openMemoryGalleryDialog() {
    const scope = captureMoonChat();
    await cleanExpiredGalleryImages();
    if (!isMoonChatCurrent(scope)) return;
    const list = getGalleryList();
    const enabledPreset = getEnabledCgStylePreset();
    const imgCfg = getImageGenConfig();
    const primaryMeta = IMAGE_PROVIDER_META[imgCfg.primaryProvider] || IMAGE_PROVIDER_META.pollinations;
    const secondaryMeta = imgCfg.secondaryProvider && imgCfg.secondaryProvider !== 'none' ? IMAGE_PROVIDER_META[imgCfg.secondaryProvider] : null;

    const topBarHtml = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;padding:7px;background:var(--k-sur-0, #100a13);border:1px solid var(--k-frame, #693253);">' +
      '<button type="button" id="moon-gal-presets-btn" style="flex:1;padding:6px;font-size:11px;cursor:pointer;">画风预设' + (enabledPreset ? ' (已启用)' : '') + '</button>' +
      '<button type="button" id="moon-gal-imgcfg-btn" style="flex:1;padding:6px;font-size:11px;cursor:pointer;">渠道设定</button>' +
    '</div>' +
    '<div style="font-size:10px;color:var(--k-fg-2, #e9c3dc);margin-bottom:8px;line-height:1.5;">' +
      '当前主渠道：<b style="color:#7dd3fc;">' + escapeFeatureHtml(primaryMeta.name) + '</b>' +
      (secondaryMeta ? ' · 次用渠道：<b style="color:#fde047;">' + escapeFeatureHtml(secondaryMeta.name) + '</b>' : ' · 次用渠道：无（失败自动重试 ' + imgCfg.maxRetries + ' 次）') +
      (enabledPreset ? ' · 画风：<b style="color:var(--k-accent-2, #f9a8d4);">' + escapeFeatureHtml(enabledPreset.name) + '</b>' : '') +
    '</div>';

    const rows = list.length ? list.map(function(item) {
      return '<article style="padding:9px;margin:7px 0;background:var(--k-sur-0, #100a13);border:1px solid var(--k-frame, #693253)">' +
        '<b>《' + escapeFeatureHtml(item.title || '未命名回忆') + '》</b><div style="font-size:10px;color:#9ca3af">' + escapeFeatureHtml(item.char || '') + (item.isEnding ? ' · 周目结局' : ' · 成就') + ' · ' + new Date(Number(item.createdAt) || Date.now()).toLocaleString() + '</div>' +
        '<div style="margin:5px 0">' + escapeFeatureHtml(item.desc || '') + '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap"><button type="button" data-gallery-view="' + escapeFeatureHtml(item.id) + '">查看</button><button type="button" data-gallery-generate="' + escapeFeatureHtml(item.id) + '"' + (!item.prompt ? ' disabled' : '') + '>显影 CG</button><button type="button" data-gallery-download="' + escapeFeatureHtml(item.id) + '"' + (!(item.imageKey || item.imageUrl) ? ' disabled' : '') + '>下载</button><button type="button" data-gallery-delete="' + escapeFeatureHtml(item.id) + '">移除</button></div></article>';
    }).join('') : '<div style="text-align:center;padding:20px 4px;color:#cbd5e1;">这里还没有成就或周目结局。经历重大事件或彩蛋后，成就会自动入档。<br>可点击上方<b>「画风预设」或「渠道设定」</b>提前配置画师串与生图渠道。</div>';

    const html = topBarHtml + '<div style="max-height:36vh;overflow:auto">' + rows + '</div><div id="moon-gallery-preview" style="margin-top:10px"></div>';
    showModalDialog('回忆画廊 · ' + list.length + ' 项', html, null, { confirmText: '关闭', onOpen: function(mask) {
      const presetBtn = mask.querySelector('#moon-gal-presets-btn');
      if (presetBtn) presetBtn.addEventListener('click', function() { closeFeatureModal(mask); setTimeout(function() { openCgStylePresetsDialog(openMemoryGalleryDialog); }, 160); });
      const imgCfgBtn = mask.querySelector('#moon-gal-imgcfg-btn');
      if (imgCfgBtn) imgCfgBtn.addEventListener('click', function() { closeFeatureModal(mask); setTimeout(function() { openImageGenerationSettingsDialog(null, openMemoryGalleryDialog); }, 160); });

      mask.querySelectorAll('[data-gallery-view]').forEach(function(button) {
        button.addEventListener('click', async function() {
          const item = getGalleryList().find(function(row) { return row.id === button.getAttribute('data-gallery-view'); });
          const preview = mask.querySelector('#moon-gallery-preview'); if (!item || !preview) return;
          if (_galleryPreviewObjectUrl) { try { (mainWin.URL || URL).revokeObjectURL(_galleryPreviewObjectUrl); } catch (e) {} _galleryPreviewObjectUrl = ''; }
          preview.textContent = '正在读取回忆…';
          const imageUrl = await loadGalleryImage(item);
          preview.replaceChildren();
          const title = mainDoc.createElement('b'); title.textContent = '《' + String(item.title || '未命名回忆') + '》'; preview.appendChild(title);
          const desc = mainDoc.createElement('div'); desc.textContent = String(item.desc || ''); preview.appendChild(desc);
          if (imageUrl) {
            if (imageUrl.indexOf('blob:') === 0) _galleryPreviewObjectUrl = imageUrl;
            const image = mainDoc.createElement('img'); image.src = imageUrl; image.alt = String(item.title || '回忆 CG'); image.style.cssText = 'width:100%;display:block;margin-top:7px;border:1px solid var(--k-frame, #693253)'; preview.appendChild(image);
          } else {
            const note = mainDoc.createElement('div'); note.style.color = '#9ca3af'; note.textContent = item.isExpired ? '图片已按保留设置清理，可重新显影。' : '尚未生成 CG。'; preview.appendChild(note);
          }
        });
      });
      mask.querySelectorAll('[data-gallery-generate]').forEach(function(button) { button.addEventListener('click', function() {
        const item = getGalleryList().find(function(row) { return row.id === button.getAttribute('data-gallery-generate'); });
        closeFeatureModal(mask); afterMoonChat(scope, function() { developCGItem(item); }, 180);
      }); });
      mask.querySelectorAll('[data-gallery-download]').forEach(function(button) { button.addEventListener('click', async function() {
        const item = getGalleryList().find(function(row) { return row.id === button.getAttribute('data-gallery-download'); });
        const imageUrl = await loadGalleryImage(item); if (imageUrl) downloadFileViaBrowser(imageUrl, 'MoonPocket_' + String(item.title || 'CG').replace(/[\\/:*?"<>|]/g, '_')); else toast('没有可下载的图片', 'info');
      }); });
      mask.querySelectorAll('[data-gallery-delete]').forEach(function(button) { button.addEventListener('click', function() {
        const item = getGalleryList().find(function(row) { return row.id === button.getAttribute('data-gallery-delete'); });
        closeFeatureModal(mask);
        afterMoonChat(scope, function() { showModalDialogCancelable('移除回忆', '<div>确定移除《' + escapeFeatureHtml(item && item.title || '未命名回忆') + '》及其本地图片吗？</div>', async function() {
          if (!item) return;
          await deleteGalleryImage(item);
          if (!isMoonChatCurrent(scope)) return;
          saveGalleryList(getGalleryList().filter(function(row) { return row.id !== item.id; }));
          openMemoryGalleryDialog();
        }, null, { confirmText: '移除', cancelText: '保留' }); }, 180);
      }); });
    } });
  }

  function openImageGenerationSettingsDialog(panel, onBack) {
    const config = getImageGenConfig(), settings = getSettings();
    const providers = [
      ['pollinations', 'Pollinations（免 Key）'],
      ['novelai', 'NovelAI'],
      ['sdwebui', 'Stable Diffusion WebUI'],
      ['openai', 'OpenAI 兼容图像接口'],
      ['midjourney', 'Midjourney Proxy']
    ];
    let currentEditProv = config.primaryProvider || 'pollinations';
    const workingChannels = JSON.parse(JSON.stringify(config.channels || {}));

    const primaryOptions = providers.map(function(row) {
      return '<option value="' + row[0] + '"' + (config.primaryProvider === row[0] ? ' selected' : '') + '>' + row[1] + '</option>';
    }).join('');
    const secondaryOptions = '<option value="none"' + (config.secondaryProvider === 'none' ? ' selected' : '') + '>无次用渠道（仅主渠道自动重试最多 5 次）</option>' +
      providers.map(function(row) {
        return '<option value="' + row[0] + '"' + (config.secondaryProvider === row[0] ? ' selected' : '') + '>' + row[1] + '</option>';
      }).join('');
    const editOptions = providers.map(function(row) {
      return '<option value="' + row[0] + '"' + (currentEditProv === row[0] ? ' selected' : '') + '>配置渠道参数：' + row[1] + '</option>';
    }).join('');

    const initCh = workingChannels[currentEditProv] || { apiUrl: '', apiKey: '', model: '' };
    const html = '<div style="line-height:1.7;margin-bottom:8px;color:var(--k-accent-2, #f9a8d4);font-size:11px;">' +
      '每个生图渠道均可<b>独立配置并单独保存</b>。当默认主渠道生成失败时，系统会自动重新发起请求（最多重试 <b>5 次</b>）；若配置了次用渠道，主渠道失败后会自动切换至次用渠道继续生成。</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
        '<button type="button" id="moon-imgcfg-open-presets" style="flex:1;padding:7px;font-size:11px;cursor:pointer;">管理画师串与正/负面提示词预设库</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
        '<label style="font-size:11px;">默认主渠道<select id="moon-image-primary-provider" style="width:100%;padding:7px;margin-top:3px;background:var(--k-sur-0, #100a13);color:#6ee7b7;border:1px solid var(--k-fg-3, #a94d8b);">' + primaryOptions + '</select></label>' +
        '<label style="font-size:11px;">次用备用渠道<select id="moon-image-secondary-provider" style="width:100%;padding:7px;margin-top:3px;background:var(--k-sur-0, #100a13);color:#fde047;border:1px solid var(--k-fg-3, #a94d8b);">' + secondaryOptions + '</select></label>' +
      '</div>' +
      '<div style="padding:10px;background:var(--k-sur-0, #140b18);border:1px solid var(--k-accent);border-radius:4px;margin-bottom:8px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">' +
          '<select id="moon-image-provider" style="flex:1;padding:7px;background:#09060d;color:var(--k-accent-2, #ffb8eb);border:1px solid var(--k-accent);font-weight:600;">' + editOptions + '</select>' +
          '<button type="button" id="moon-image-save-channel" style="padding:7px 10px;font-size:11px;cursor:pointer;">单独保存此渠道</button>' +
        '</div>' +
        '<label style="display:block;margin-top:6px;font-size:11px;">接口地址 (API URL)<input id="moon-image-url" value="' + escapeFeatureHtml(initCh.apiUrl) + '" placeholder="留空则使用该渠道官方默认地址" style="width:100%;box-sizing:border-box;padding:7px;margin-top:2px;background:#09060d;color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);"></label>' +
        '<label style="display:block;margin-top:6px;font-size:11px;">API Key（独立保存在掌机中）<input id="moon-image-key" type="password" value="' + escapeFeatureHtml(initCh.apiKey) + '" autocomplete="new-password" style="width:100%;box-sizing:border-box;padding:7px;margin-top:2px;background:#09060d;color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);"></label>' +
        '<label style="display:block;margin-top:6px;font-size:11px;">模型名称 (Model)<input id="moon-image-model" value="' + escapeFeatureHtml(initCh.model) + '" placeholder="例如：nai-diffusion-3 / dall-e-3 / flux" style="width:100%;box-sizing:border-box;padding:7px;margin-top:2px;background:#09060d;color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);"></label>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;">' +
        '<label style="font-size:11px;">失败自动重试次数（最多 5 次）<input id="moon-image-retries" type="number" min="1" max="5" value="' + Math.max(1, Math.min(5, Number(config.maxRetries) || 5)) + '" style="width:100%;box-sizing:border-box;padding:7px;margin-top:2px;background:var(--k-sur-0, #100a13);color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);"></label>' +
        '<label style="font-size:11px;">CG 保留天数（0=永久）<input id="moon-image-retention" type="number" min="0" max="3650" value="' + Math.max(0, Number(settings.galleryRetentionDays) || 0) + '" style="width:100%;box-sizing:border-box;padding:7px;margin-top:2px;background:var(--k-sur-0, #100a13);color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);"></label>' +
      '</div>' +
      '<label style="display:block;margin-top:8px;font-size:11px;">默认负面提示词（未启用画风预设时兜底使用）<textarea id="moon-image-negative" style="width:100%;box-sizing:border-box;min-height:44px;padding:7px;margin-top:2px;background:var(--k-sur-0, #100a13);color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);">' + escapeFeatureHtml(config.imageNegativePrompt) + '</textarea></label>' +
      '<label style="display:block;margin-top:8px;font-size:11px;">后日谈目标字数（1500–8000）<input id="moon-epilogue-words" type="number" min="1500" max="8000" step="500" value="' + Math.max(1500, Math.min(8000, Number(settings.epilogueTargetWords) || 8000)) + '" style="width:100%;box-sizing:border-box;padding:7px;margin-top:2px;background:var(--k-sur-0, #100a13);color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-frame, #643052);"></label>';

    showModalDialogCancelable('回忆与生图设定', html, function() {
      const mask = mainDoc.getElementById('moon-modal-mask'); if (!mask) return;
      const editSel = mask.querySelector('#moon-image-provider').value;
      workingChannels[editSel] = {
        apiUrl: mask.querySelector('#moon-image-url').value.trim(),
        apiKey: mask.querySelector('#moon-image-key').value.trim(),
        model: mask.querySelector('#moon-image-model').value.trim()
      };
      const primary = mask.querySelector('#moon-image-primary-provider').value;
      const secondary = mask.querySelector('#moon-image-secondary-provider').value;
      const retries = Math.max(1, Math.min(5, parseInt(mask.querySelector('#moon-image-retries').value, 10) || 5));
      const saved = saveImageGenConfig({
        primaryProvider: primary,
        secondaryProvider: secondary,
        maxRetries: retries,
        channels: workingChannels,
        imageProvider: primary,
        editingProvider: editSel,
        imageApiUrl: workingChannels[editSel].apiUrl,
        imageApiKey: workingChannels[editSel].apiKey,
        imageModel: workingChannels[editSel].model,
        imageNegativePrompt: mask.querySelector('#moon-image-negative').value.trim()
      });
      const nextSettings = getSettings();
      nextSettings.galleryRetentionDays = Math.max(0, Math.min(3650, parseInt(mask.querySelector('#moon-image-retention').value, 10) || 0));
      nextSettings.epilogueTargetWords = Math.max(1500, Math.min(8000, parseInt(mask.querySelector('#moon-epilogue-words').value, 10) || 8000));
      saveSettings(nextSettings);
      toast(saved ? '生图渠道与回忆设定已保存' : '图片配置未能保存，请检查本机存储空间', saved ? 'success' : 'warning');
      if (typeof onBack === 'function') setTimeout(onBack, 160);
    }, function() {
      if (typeof onBack === 'function') setTimeout(onBack, 160);
    }, {
      confirmText: '保存全部设定',
      cancelText: '取消',
      onOpen: function(mask) {
        const editSelect = mask.querySelector('#moon-image-provider');
        const urlInput = mask.querySelector('#moon-image-url');
        const keyInput = mask.querySelector('#moon-image-key');
        const modelInput = mask.querySelector('#moon-image-model');

        function flushInputsToWorking() {
          workingChannels[currentEditProv] = {
            apiUrl: urlInput.value.trim(),
            apiKey: keyInput.value.trim(),
            model: modelInput.value.trim()
          };
        }
        editSelect.addEventListener('change', function() {
          flushInputsToWorking();
          currentEditProv = editSelect.value;
          const ch = workingChannels[currentEditProv] || { apiUrl: '', apiKey: '', model: '' };
          urlInput.value = ch.apiUrl || '';
          keyInput.value = ch.apiKey || '';
          modelInput.value = ch.model || '';
        });
        mask.querySelector('#moon-image-save-channel').addEventListener('click', function() {
          flushInputsToWorking();
          const ok = saveImageGenConfig({
            primaryProvider: mask.querySelector('#moon-image-primary-provider').value,
            secondaryProvider: mask.querySelector('#moon-image-secondary-provider').value,
            maxRetries: Math.max(1, Math.min(5, parseInt(mask.querySelector('#moon-image-retries').value, 10) || 5)),
            channels: workingChannels,
            editingProvider: currentEditProv,
            imageApiUrl: workingChannels[currentEditProv].apiUrl,
            imageApiKey: workingChannels[currentEditProv].apiKey,
            imageModel: workingChannels[currentEditProv].model,
            imageNegativePrompt: mask.querySelector('#moon-image-negative').value.trim()
          });
          const label = (IMAGE_PROVIDER_META[currentEditProv] && IMAGE_PROVIDER_META[currentEditProv].name) || currentEditProv;
          toast(ok ? ('已单独保存【' + label + '】渠道配置') : '保存失败', ok ? 'success' : 'warning');
        });
        mask.querySelector('#moon-imgcfg-open-presets').addEventListener('click', function() {
          flushInputsToWorking();
          try { mask.remove(); } catch (e) {}
          openCgStylePresetsDialog(function() { openImageGenerationSettingsDialog(panel, onBack); });
        });
      }
    });
  }
  function isEndingTriggerCondition(charName, ch, recentText, floorIdx) {
    const E = Number(ch && ch.好感度) || 0, R = Number(ch && ch.阶段值) || 0, I = Number(ch && ch.嫉妒值) || 0;
    const quota = ch && ch._quota || {}, special = String(quota.对用户特殊状态 || '');
    // 只看本轮 AI 正文。ch.心声 是持久字段，一旦写入过「他死了」之类内容就会每轮命中，
    // 这是开局反复弹结局的主因之一。
    const textPool = String(recentText || '');
    const floor = Number(floorIdx);
    // 开局保护：前 3 楼往往还在读开场白 / 角色背景，其中的「死亡」多半是设定或比喻。
    // 手动周目结算不传 floorIdx，不受此限制。
    if (isFinite(floor) && floor >= 0 && floor < 3) return { triggered: false };
    // 否定 / 假设 / 回忆 / 比喻语境：避免「差点死了」「我以为他死了」「传说他牺牲了」误触发。
    const HEDGE_RE = /(差点|险些|几乎|以为|仿佛|像是|好像|如同|犹如|如果|要是|倘若|假如|曾经|传说|回忆|梦里|玩笑|比喻|并没有|没有|未曾|疑似|可能|也许|或许|听说|据说|别|不要|不愿)/;
    function confirmed(re) {
      const m = re.exec(textPool);
      if (!m) return false;
      const from = Math.max(0, m.index - 18), to = Math.min(textPool.length, m.index + m[0].length + 12);
      return !HEDGE_RE.test(textPool.slice(from, to));
    }
    const escapedName = String(charName || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // 主语只认角色名本身：旧正则把「他 / Ta」也算进去，正文里任何一句「他牺牲了」都会误判。
    let charDeathHit = false;
    if (escapedName) {
      charDeathHit = confirmed(new RegExp('(?:' + escapedName + ')(已|彻底|已经)?(死了|停止了呼吸|自尽|牺牲|殒命|断气|永远离开)', 'i'));
    }
    if (confirmed(/(你|user|玩家)(已|彻底|已经)?(死了|停止了呼吸|失去心跳|永远闭上|咽下了最后一口气|倒在血泊中|牺牲了|殒命|离世)/i) || /(?:user已死|玩家死亡)/i.test(special)) return { triggered: true, type: 'UserDeathEnd', reason: '玩家在此刻迎来了生命的终点' };
    if (charDeathHit || (ch && ch.在场 === false && /死亡|消逝/.test(special))) return { triggered: true, type: 'CharDeathEnd', reason: '角色【' + charName + '】于此刻迎来终局' };
    /* 圆满有两条路，任一条走到头都算：
         ① 好感满 100；② 关系走到第 5 阶段。
       以前这里是「且」——E 满但 R 卡在 4 的人会一直等下去，永远等不到提示。 */
    if (E >= 100 || R >= 5) return { triggered: true, type: 'HE', reason: E >= 100 ? '好感达到圆满（100）' : '关系推进到第 5 阶段' };
    if (E <= -80 && R <= -4) return { triggered: true, type: 'BE', reason: '关系跌入无法挽回的仇视深渊' };
    if (special.indexOf('囚禁') >= 0 || (I >= 90 && !getSafetyLock())) return { triggered: true, type: 'CageEnd', reason: '关系进入囚禁终局条件' };
    return { triggered: false };
  }
  function markEndingPrompted(charName, endingType) {
    const archive = getEndingArchive(), key = String(charName) + '::' + String(endingType);
    if (archive.prompted[key]) return false;
    archive.prompted[key] = { at: Date.now() };
    saveEndingArchive(archive);
    return true;
  }
  function buildChatboxEndingPrompt(charName, ch, endingType) {
    const feelings = describeFeelingsForPrompt(ch || {});
    const worldTime = String(readVar('世界.时间', '终幕时刻'));
    const routeMeta = ENDING_ROUTE_META[endingType] || ENDING_ROUTE_META.TE;
    const directorRule = [
      '═══════════════════════════════════',
      '🎬【最高优先级 · 日系 Galgame 周目终局报幕指令】',
      '玩家已触发本周目终局结算。沿用双方已有关系，不输出数值。请结合当前剧情脉络，为角色《' + charName + '》撰写一段充满日系视觉小说余韵的终幕演出正文。用这个人自己的口吻写独白，心里所想不必全说出口。严禁代替玩家说话或行动。',
      '在正文结束后，你必须在回复的最末尾另起一行，严格输出以下单行或多行 `[GalgameEnding|...]` 报幕标签（本系统脚本内置正则会将其自动替换渲染为日系经典 Galgame 结局报幕 Staff Roll 画面）：',
      '[GalgameEnding|结局名=四至十二字诗意结局名|类型=' + (endingType || 'TE') + '|角色=' + charName + '|时间=' + worldTime + '|转折=一句话概括本周目最核心的命运分歧点（40字内）|复盘=本周目两人羁绊与结局的抒情复盘总结（120字内）|独白=按角色平日口吻写此刻的第一人称内心独白（80字内）|CG=horizontal composition, 16:9 aspect ratio, widescreen, cinematic anime visual novel ending CG, ' + charName + ', 根据当前终幕画面生成的英文横构图场景描述]',
      '═══════════════════════════════════'
    ].join('\n');

    const chatboxText = [
      '【🌌 周目终局结算 · 进入日系 Galgame 结局报幕演出】',
      '▸ 角色：《' + charName + '》｜结局路线：' + routeMeta.badge,
      '▸ ' + feelings + '｜世界时间：' + worldTime,
      '请根据我们至今为止的故事脉络，演绎本周目的终幕场景，并在回复末尾输出 [GalgameEnding|结局名=...|类型=' + (endingType || 'TE') + '|角色=' + charName + '|时间=' + worldTime + '|转折=...|复盘=...|独白=...|CG=horizontal composition, 16:9 aspect ratio, widescreen, ...] 结局报幕标签。'
    ].join('\n');

    return { directorRule: directorRule, chatboxText: chatboxText };
  }

  function injectAndSendEndingPromptToChatbox(charName, ch, endingType) {
    // 玩家真的发起了周目结算，才允许把这轮报幕归档进图鉴
    try { armEndingFlow(); } catch (e) {}
    const built = buildChatboxEndingPrompt(charName, ch, endingType || 'TE');
    callSetPrompt(PROMPT_KEY + '_ending_director', built.directorRule, 0, 0, false);

    // 关闭掌机主面板，方便玩家直接在酒馆聊天窗口观看报幕生成
    try { closePanel(); } catch (e) {}

    const textarea = mainDoc.querySelector('#send_textarea, textarea#send_textarea, #prompt_textarea');
    const sendBtn = mainDoc.querySelector('#send_but, .fa-paper-plane#send_but, [ id="send_but" ]');

    if (textarea) {
      textarea.value = built.chatboxText;
      try { textarea.focus(); } catch (e) {}
      try {
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        if (mainWin.$ && typeof mainWin.$ === 'function') {
          mainWin.$(textarea).trigger('input').trigger('change');
        }
      } catch (e) {}

      afterMoonChat(captureMoonChat(), function() {
        if (textarea.value !== built.chatboxText) return;
        let sent = false;
        if (sendBtn && typeof sendBtn.click === 'function') {
          try {
            sendBtn.click();
            sent = true;
          } catch (e) {}
        }
        if (!sent && mainWin.$ && sendBtn) {
          try { mainWin.$(sendBtn).trigger('click'); sent = true; } catch (e) {}
        }
        if (!sent && typeof mainWin.Generate === 'function') {
          try { mainWin.Generate('normal'); sent = true; } catch (e) {}
        }
        toast(sent ? ' 已将周目结算提示词注入聊天框并自动发送！AI 回复后将通过内置正则渲染日系 Galgame 结局报幕' : ' 已将周目结算提示词填入聊天框，请点击发送按钮触发结局报幕', 'success');
      }, 160);
      return true;
    }

    // 若当前环境未找到酒馆聊天输入框，则回退为直接弹窗结算
    toast('未检测到酒馆聊天输入框，已切换为后台直接生成结局报幕', 'info');
    runEndingSettlement(charName, ch, endingType || 'TE');
    return false;
  }

  function buildChatboxEpiloguePrompt(record) {
    const charName = (record && record.charName) || 'Ta';
    const endingTitle = (record && record.title) || (charName + '之篇 · 终末之约');
    const endingType = (record && record.endingType) || 'TE';
    const routeMeta = ENDING_ROUTE_META[endingType] || ENDING_ROUTE_META.TE;
    const keyMoment = (record && record.keyMoment) || '命运分歧点上的最终抉择';
    const summary = (record && record.summary) || '漫长的相遇与抉择，在此刻成为这一周目的最终注脚。';
    const monologue = (record && record.monologue) || '未记录';
    const worldTime = (record && record.totalTime) || String(readVar('世界.时间', '未记录'));

    const directorRule = [
      '【📖 日系 Galgame 终局后日谈番外指令（本回合最高优先级）】',
      '上一回合玩家与角色「' + charName + '」已完成本周目终局结算（结局：《' + endingTitle + '》，路线：' + routeMeta.badge + '）。现在玩家点击了「查看后日谈」，请你立即在当前聊天对话内创作一篇 **5000字～8000字** 的完整结局后番外（After Story）：',
      '1. **叙事视角（核心要求）**：必须严格以角色「' + charName + '」的视角（第一人称“我”或极度贴合Ta内心的专属主视角）进行创作，细腻展现Ta在结局落幕之后的所见、所感、回忆与内心独白。',
      '2. **剧情内容与篇幅（5000～8000字完整番外）**：承接《' + endingTitle + '》的结局。按这个人的性格、口吻和经历写往后的日常与选择，保留故事已确定的关系和边界。分序幕、第一幕、第二幕、终幕四个自然篇章，细节丰满，总篇幅 **5000字～8000字**。',
      '3. **内置正则美化包裹格式（必须严格遵守）**：请将整篇后日谈番外完整包裹在 `<GalgameEpilogue title="自拟诗意后日谈标题" char="' + charName + '" ending="' + endingTitle + '">...此处写5000到8000字完整后日谈正文（可正常分段与使用小标题）...</GalgameEpilogue>` 标签内输出，以便脚本内置正则引擎将其渲染为日系 Galgame After Story 番外阅读卡。本回合无需输出 `[MoonPhase]` 状态块。'
    ].join('\n');

    const chatboxText = [
      '【📖 开启终局后日谈番外 · 《' + charName + '》视角长篇创作（5000～8000字）】',
      '▸ 承接周目结局：《' + endingTitle + '》（' + routeMeta.badge + '）｜终局时间：' + worldTime,
      '▸ 结局回顾：' + storyTextForPrompt(summary).slice(0, 240) + '｜核心转折：' + keyMoment + '｜终幕独白：「' + monologue + '」',
      '▸ 请以《' + charName + '》的第一人称视角（或贴合角色内心的视角），顺着上一轮的终局结算，在当前对话内完整创作一篇 **5000字～8000字** 的结局后完整番外（讲述这个结局后面发生的故事、生活细节与内心回响），并使用 `<GalgameEpilogue title="后日谈标题" char="' + charName + '" ending="' + endingTitle + '">...完整番外正文...</GalgameEpilogue>` 标签包裹输出。'
    ].join('\n');

    return {
      directorRule: directorRule,
      chatboxText: chatboxText
    };
  }

  function injectAndSendEpiloguePromptToChatbox(record) {
    if (!record) {
      toast('未找到周目结局记录，无法发起后日谈', 'warning');
      return false;
    }
    const prompts = buildChatboxEpiloguePrompt(record);
    callSetPrompt(PROMPT_KEY + '_epilogue_director', prompts.directorRule, 1, 0, false);

    // 关闭任何打开的弹窗或面板，回到公屏对话观看 AI 输出后日谈
    const modalMask = mainDoc.getElementById('moon-modal-mask');
    if (modalMask) modalMask.remove();
    try { closePanel(); } catch (e) {}

    const textarea = mainDoc.querySelector('#send_textarea') || mainDoc.querySelector('textarea[name="send_textarea"]');
    const sendBtn = mainDoc.querySelector('#send_but') || mainDoc.querySelector('[ data-testid="send-button" ]');

    if (textarea) {
      textarea.value = prompts.chatboxText;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.dispatchEvent(new Event('change', { bubbles: true }));
      try { textarea.focus(); } catch (e) {}

      afterMoonChat(captureMoonChat(), function() {
        if (textarea.value !== prompts.chatboxText) return;
        let sent = false;
        if (sendBtn && typeof sendBtn.click === 'function') {
          sendBtn.click();
          sent = true;
        }
        if (!sent && mainWin.$ && sendBtn) {
          try { mainWin.$(sendBtn).trigger('click'); sent = true; } catch (e) {}
        }
        if (!sent && typeof mainWin.Generate === 'function') {
          try { mainWin.Generate('normal'); sent = true; } catch (e) {}
        }
        toast(sent ? ' 已将《' + record.charName + '》视角后日谈（5000~8000字）提示词填入聊天框并自动发送！' : ' 已将后日谈提示词填入聊天框，请点击发送按钮开始创作', 'success');
      }, 160);
      return true;
    }

    toast('未检测到酒馆聊天输入框，已切换为弹窗生成后日谈', 'info');
    startEpilogueGenerationEngine(record.charName, record);
    return false;
  }

  function promptEndingDialog(charName, ch, endingInfo, isManual) {
    const eType = (endingInfo && endingInfo.type) || 'TE';
    const eReason = (endingInfo && endingInfo.reason) || '玩家主动选择结算周目';
    const routeMeta = ENDING_ROUTE_META[eType] || ENDING_ROUTE_META.TE;
    const html = '<div style="text-align:center;padding:8px 0">' +
      '' +
      '<b style="color:var(--k-accent-2, #f9a8d4);font-size:14px;">世界线收束 · 日系 Galgame 终局报幕</b>' +
      '<div style="margin-top:8px;line-height:1.7;color:var(--k-accent-2, #fce7f3);">' +
        (isManual ? '即将为角色《<b>' + escapeFeatureHtml(charName) + '</b>》发起本周目的终局结算。' : '《<b>' + escapeFeatureHtml(charName) + '</b>》达成了终局条件：<b style="color:' + routeMeta.accent + ';">' + escapeFeatureHtml(routeMeta.badge) + '</b>（' + escapeFeatureHtml(eReason) + '）。') +
      '</div>' +
      '<div style="margin-top:10px;padding:9px 11px;background:var(--k-sur-0, #100a13);border:1px solid var(--k-accent);text-align:left;font-size:11px;line-height:1.7;color:var(--k-accent-2, #f9a8d4);">' +
        '<b>后台结算（推荐）：</b>不用发消息，也不用你在聊天框里按发送。<br>' +
        '1. 点下面<b>「后台写终幕」</b>：脚本自己调模型，先出结算卡（结局名 / 复盘 / 独白 / CG 提示词），再写一段 <b>600～1000 字</b>的终幕正文。<br>' +
        '2. 结果直接弹成报幕卡，同时进「脚本档案」——换聊天、换角色卡、换玩家设定，打开还能翻到这一场是怎么结束的。<br>' +
        '3. 报幕卡里可以<b>显影结局 CG、导出结算卡、后台写后日谈</b>。<br>' +
        '<span style="opacity:.8;">想让 AI 把终幕演在公屏上，用下面的「写进聊天」。</span>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;">' +
        '<button type="button" id="moon-ending-chat-btn" style="flex:1;padding:7px;font-size:11px;cursor:pointer;">写进聊天（公屏演出）</button>' +
      '</div>' +
    '</div>';

    showModalDialogCancelable('终局报幕确认', html,
      function() {
        runEndingSettlement(charName, ch, eType);
      },
      null,
      {
        confirmText: '后台写终幕',
        cancelText: '继续游玩',
        onOpen: function(mask) {
          const chatBtn = mask.querySelector('#moon-ending-chat-btn');
          if (chatBtn) {
            chatBtn.addEventListener('click', function() {
              closeFeatureModal(mask);
              afterMoonChat(captureMoonChat(), function() { injectAndSendEndingPromptToChatbox(charName, ch, eType); }, 160);
            });
          }
        }
      }
    );
  }

  function manualTriggerEnding(panel) {
    const data = readMvuLatest(), chars = data && data.stat_data && data.stat_data.角色 || {};
    const names = Object.keys(chars).filter(function(name) { return !isCharSkeleton(chars[name]); });
    if (!names.length) { toast('当前聊天没有可结算的角色档案', 'warning'); return; }
    const routeOptions = [
      ['TE', '✦ TRUE END · 命定真结局（默认推荐）'],
      ['HE', '✦ HAPPY END · 圆满终局'],
      ['BE', '✦ BAD END · 悲恋终局'],
      ['CageEnd', '✦ CAGE END · 槛中终局'],
      ['CustomEnd', '✦ FINALE END · 自由终幕']
    ].map(function(r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('');

    if (names.length === 1) {
      const onlyName = names[0];
      const ch = chars[onlyName];
      const autoCheck = isEndingTriggerCondition(onlyName, ch, '');
      const defaultRoute = autoCheck.triggered ? autoCheck.type : 'TE';
      promptEndingDialog(onlyName, ch, { type: defaultRoute, reason: autoCheck.triggered ? autoCheck.reason : '玩家主动选择结算周目' }, true);
      return;
    }
    const options = names.map(function(name) { return '<option value="' + escapeFeatureHtml(name) + '">' + escapeFeatureHtml(name) + '</option>'; }).join('');
    showModalDialogCancelable('选择周目结算角色与路线',
      '<label style="display:block;margin-bottom:8px;">结算角色档案<select id="moon-ending-char-select" style="width:100%;padding:8px;margin-top:4px;background:var(--k-sur-0, #100a13);color:var(--k-accent-2, #fce7f3);border:1px solid var(--k-fg-3, #a94d8b);">' + options + '</select></label>' +
      '<label style="display:block;">结局报幕路线<select id="moon-ending-route-select" style="width:100%;padding:8px;margin-top:4px;background:var(--k-sur-0, #100a13);color:var(--k-accent-2, #f9a8d4);border:1px solid var(--k-fg-3, #a94d8b);">' + routeOptions + '</select></label>',
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const selected = mask && mask.querySelector('#moon-ending-char-select') && mask.querySelector('#moon-ending-char-select').value;
        const route = (mask && mask.querySelector('#moon-ending-route-select') && mask.querySelector('#moon-ending-route-select').value) || 'TE';
        if (selected && chars[selected]) promptEndingDialog(selected, chars[selected], { type: route, reason: '玩家主动选择结算周目' }, true);
      }, null, { confirmText: '下一步', cancelText: '取消' }
    );
  }
  async function runEndingSettlement(charName, ch, endingType) {
    const scope = captureMoonChat();
    showLoadingDialog('正在整理本周目历程…');
    const history = collectChatHistoryContext(6000);
    const chatTail = String(history && history.chat || '').slice(-6000);
    const systemPrompt = '你是日系视觉小说的剧本监督。请根据提供的当前角色和聊天脉络，写一张简洁、尊重玩家设定的周目结算卡。只输出 JSON：title（结局名，最多40字）、summary（复盘，最多160字）、monologue（角色第一人称独白，最多100字）、cgPrompt（根据当前画面生成的横构图图片提示词，默认横构图：包含 horizontal composition, 16:9 aspect ratio, widescreen, cinematic anime visual novel CG，最多800字）、keyMoment（核心转折，最多120字）。不要替玩家补写行动或台词。';
    const userPrompt = '角色：' + String(charName).slice(0, 100) + '\n结局类型：' + String(endingType).slice(0, 40) + '\n' + describeFeelingsForPrompt(ch) + '。沿用故事中的关系，感情深浅不决定关系性质。独白用这个人一贯的口吻，贴合此刻经历。\n游戏时间：' + String(readVar('世界.时间', '未记录')) + '\n\n聊天脉络：\n' + chatTail;
    /* 后台静默调用：优先玩家自己填的 API，其次酒馆静默接口。
       玩家点「结算」就是要把这个对话收尾，不该再往聊天框里塞一段提示词、
       让他自己去按发送、然后盯着主模型演一遍。 */
    const quiet = (typeof callQuietModel === 'function');
    let result = null;
    try {
      const raw = quiet
        ? await callQuietModel(systemPrompt, userPrompt)
        : await callOpeningModel(hasValidCustomAIConfig() ? 'custom' : 'main', systemPrompt, userPrompt);
      result = extractJson(raw);
    } catch (e) {}
    if (!isMoonChatCurrent(scope)) return;
    result = result && typeof result === 'object' && !Array.isArray(result) ? result : {};
    const title = String(result.title || charName + '之篇 · 终末之约').slice(0, 80);
    const summary = String(result.summary || '漫长的相遇与抉择，在此刻成为这一周目的最终注脚。').slice(0, 500);
    const monologue = String(result.monologue || '倘若时光倒流，我仍会记得与你相遇的这一刻。').slice(0, 300);
    let prompt = String(result.cgPrompt || ('horizontal composition, 16:9 aspect ratio, widescreen, anime visual novel ending, ' + charName + ', emotional cinematic horizontal scene')).slice(0, 2500);
    if (!/horizontal composition|16:9/i.test(prompt)) prompt = 'horizontal composition, 16:9 aspect ratio, widescreen, ' + prompt;
    const keyMoment = String(result.keyMoment || '命运交叉点上的最终抉择').slice(0, 300);

    /* 终幕正文：单独一次调用写纯文本，不和 JSON 挤在一起。
       JSON 里塞一千字正文，模型会为了转义把句子写短、把换行吃掉。 */
    updateLoadingDialogText('正在写终幕…');
    let finale = '';
    try {
      const finSys = '你是日系视觉小说的演出作者。写这个周目结束的那一刻：从最后一幕收束到落幕，600～1000 字。'
        + '第二人称或第三人称，克制、有画面、留白，允许不解释。'
        + '不要标题、不要小标题、不要总结陈词、不要替玩家说话或做决定、不要新增设定。';
      const finUser = '角色：' + String(charName).slice(0, 100)
        + '\n结局：' + title + '（' + String(endingType || 'TE') + '）'
        + '\n核心转折：' + keyMoment
        + '\n终幕复盘：' + summary
        + '\n角色独白：' + monologue
        + '\n游戏时间：' + String(readVar('世界.时间', '未记录'))
        + '\n\n最近发生的事（按时间顺序，最后一段是此刻）：\n' + chatTail.slice(-3000);
      finale = quiet
        ? await callQuietModel(finSys, finUser)
        : await callOpeningModel(hasValidCustomAIConfig() ? 'custom' : 'main', finSys, finUser);
      if (typeof finale !== 'string') finale = String((finale && (finale.content || finale.text)) || '');
      finale = String(finale || '').trim().slice(0, 6000);
    } catch (e) { finale = ''; }
    if (!isMoonChatCurrent(scope)) return;

    const id = newFeatureId('ending');
    const record = { id: id, title: title, endingType: String(endingType || 'TE'), charName: charName, totalTime: String(readVar('世界.时间', '未记录')), E: Number(ch.好感度) || 0, P: Number(ch.肉体值) || 0, R: Number(ch.阶段值) || 0, I: Number(ch.嫉妒值) || 0, summary: summary, monologue: monologue, keyMoment: keyMoment, cgPrompt: prompt, finale: finale, createdAt: Date.now() };
    const archive = getEndingArchive(); archive.records.unshift(record); saveEndingArchive(archive);
    const item = { id: id, char: charName, title: title, desc: summary, prompt: prompt, uc: getImageGenConfig().imageNegativePrompt, imageKey: '', imageUrl: '', createdAt: record.createdAt, isEnding: true, endingType: record.endingType };
    const gallery = getGalleryList(); gallery.unshift(item); saveGalleryList(gallery);

    /* 同时进「脚本档案」：换聊天 / 换卡 / 换玩家设定还能翻到这一场是怎么结束的。
       周目结算本身是 chat 变量，跟着对话走；这里存的是给玩家回看的那一份。 */
    try {
      if (typeof archiveAdd === 'function') {
        archiveAdd({
          kind: 'ending', title: '《' + title + '》' + String(endingType || 'TE') + ' · 终幕',
          charName: charName, result: String(endingType || 'TE'),
          text: (finale ? finale + '\n\n' : '') + '── 终幕复盘 ──\n' + summary + '\n\n── 角色独白 ──\n「' + monologue + '」',
          meta: { keyMoment: keyMoment, endingId: id, totalTime: record.totalTime, E: record.E, P: record.P, R: record.R, I: record.I }
        });
      }
    } catch (e) {}

    closeLoadingDialog();
    if (!result.title && !finale) {
      try { toast('后台没拿到模型输出（报幕用了默认文案）。到设置里配一个独立 API，下次就能写出来。', 'warning'); } catch (e) {}
    }
    openGalgameEndingClearDialog(record, item);
  }
  function openGalgameEndingClearDialog(record, galleryItem) {
    bindGalgameEndingCardDelegation();
    const html = renderGalgameEndingCurtainHtml(record);
    showModalDialog('日系 Galgame 结局报幕 · 周目结算', html, null, { confirmText: '收下结局报幕卡' });
  }
  async function generateSteamShareCard(record) {
    try {
      const canvas = mainDoc.createElement('canvas'); canvas.width = 1200; canvas.height = 675;
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('无法创建画布');
      const gradient = ctx.createLinearGradient(0, 0, 1200, 675); gradient.addColorStop(0, '#211020'); gradient.addColorStop(1, '#09070d'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1200, 675);
      ctx.strokeStyle = '#c94b9f'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, 1164, 639);
      ctx.fillStyle = '#f9a8d4'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('MOON POCKET · 周目结算', 60, 80);
      ctx.fillStyle = '#f4f1ea'; ctx.font = 'bold 42px sans-serif'; ctx.fillText(String(record.title || '终局').slice(0, 24), 60, 155);
      ctx.fillStyle = '#e9c3dc'; ctx.font = '22px sans-serif'; ctx.fillText(String(record.endingType || 'TE') + ' · ' + String(record.charName || '角色').slice(0, 30), 60, 205);
      ctx.fillStyle = '#e5d8e2'; ctx.font = '20px sans-serif';
      const lines = String(record.summary || '').match(/.{1,38}/g) || [];
      lines.slice(0, 4).forEach(function(line, index) { ctx.fillText(line, 60, 270 + index * 34); });
      ctx.fillStyle = '#f9a8d4'; ctx.font = '18px sans-serif'; ctx.fillText('E ' + record.E + '  P ' + record.P + '  R ' + record.R + '  I ' + record.I, 60, 440);
      ctx.fillStyle = '#c4b5c1'; ctx.font = 'italic 22px sans-serif'; ctx.fillText('“' + String(record.monologue || '').slice(0, 38) + '”', 60, 505);
      ctx.fillStyle = '#957f91'; ctx.font = '16px monospace'; ctx.fillText('GALGAME CARD SYSTEM · MEMORY ARCHIVE', 60, 610);
      downloadFileViaBrowser(canvas.toDataURL('image/png'), '周目结算卡_' + String(record.title || '结算').replace(/[\\/:*?"<>|]/g, '_'));
    } catch (e) { toast('结算卡导出失败：' + String(e && e.message || e), 'warning'); }
  }
  async function startEpilogueGenerationEngine(charName, record) {
    const scope = captureMoonChat();
    record = record || {};
    const settings = getSettings(), targetWords = Math.max(1500, Math.min(8000, Number(settings.epilogueTargetWords) || 8000));
    const chapters = [
      { title: '第一幕 · 终幕之后', focus: '承接终幕，从角色会留意的一件小事写起，呈现最初数月的生活。' },
      { title: '第二幕 · 岁月流转', focus: '几年间的经历如何影响角色在意的事与自己的选择。' },
      { title: '第三幕 · 终局回响', focus: '多年后，按角色如今的处境和一贯的表达方式，为这段故事收尾。' }
    ];
    let novel = '# 《' + (record.title || '终局') + ' · 后日谈》\n\n> 结局：' + (record.endingType || '') + ' · 角色：' + charName + '\n\n';
    showLoadingDialog('正在后台写后日谈（目标约 ' + targetWords + ' 字）…');
    let failed = 0;
    try {
      for (let i = 0; i < chapters.length; i++) {
        const chapter = chapters[i]; updateLoadingDialogText('正在撰写 ' + chapter.title + '（' + (i + 1) + '/' + chapters.length + '）…');
        const systemPrompt = '你是日系视觉小说作者。写一段约 ' + Math.ceil(targetWords / 3) + ' 字的后日谈正文。沿用结局已确定的关系和事实，从角色自己的口吻、经历和处境出发写感受与选择。只写角色与世界，不代替玩家发言或行动。';
        const userPrompt = '角色：' + String(charName).slice(0, 100) + '\n结局：' + String(record.title || '').slice(0, 80) + '\n路线：' + String(record.endingType || '').slice(0, 40) + '\n结局回顾：' + storyTextForPrompt(record.summary || '').slice(0, 240) + '\n核心转折：' + String(record.keyMoment || '').slice(0, 200) + '\n角色心声：' + String(record.monologue || '').slice(0, 200) + '\n本章：' + chapter.title + '\n重点：' + chapter.focus;
        let body = '';
        /* 后台口径：优先玩家自己填的 API，其次酒馆静默接口，全都没有就返回空 —— 不弹配置窗 */
        try {
          body = (typeof callQuietModel === 'function')
            ? await callQuietModel(systemPrompt, userPrompt)
            : await callOpeningModel('main', systemPrompt, userPrompt);
        } catch (e) { body = ''; }
        if (!isMoonChatCurrent(scope)) return;
        if (typeof body !== 'string') body = body && body.content ? body.content : String(body || '');
        if (!body.trim()) {
          /* 单独一章失败不该把整篇扔掉：跳过它，剩下的照写 */
          failed += 1;
          novel += '\n\n## ' + chapter.title + '\n\n（这一章没生成出来）\n';
          continue;
        }
        novel += '\n\n## ' + chapter.title + '\n\n' + body.trim();
      }
      closeLoadingDialog();
      if (failed === chapters.length) {
        toast('后日谈没写出来：后台调用没有返回内容。先试着配一个独立 API（设置里），或检查酒馆的静默生成接口。', 'warning');
        return;
      }
      /* 存进档案柜：开关开着就跨对话，关着就只留本对话（archiveAdd 自己分流） */
      let saved = null;
      try {
        saved = archiveAdd({
          kind: 'epilogue',
          title: '《' + (record.title || '终局') + '》后日谈',
          charName: charName,
          result: 'epilogue',
          text: novel,
          meta: { endingType: record.endingType || '', endingId: record.id || '' }
        });
      } catch (e) {}
      if (saved) toast(saved.scope === 'chat' ? '后日谈写完了，存在本对话的档案里' : '后日谈写完了，已经存进脚本档案（换对话也能看到）', 'success');
      openEpilogueReaderDialog(record.title, novel, record, !!saved);
    } catch (e) {
      closeLoadingDialog();
      toast('后日谈生成中断：' + String(e && e.message || e).slice(0, 180), 'warning');
    }
  }

  function openEpilogueReaderDialog(title, text, record, archived) {
    const safeTitle = escapeFeatureHtml(title);
    const canChat = !!(record && record.charName);
    const html = '<div id="moon-epilogue-text" style="max-height:52vh;overflow:auto;padding:12px;background:var(--k-sur-0, #100a13);border:1px solid var(--k-frame, #693253);font-size:12px;line-height:1.9;white-space:pre-wrap">' + escapeFeatureHtml(text) + '</div>' +
      (archived
        ? '<div style="margin-top:8px;font-size:10.5px;color:#86efac;">已存进档案柜，可在「🗄 脚本档案」里回看（' + (archiveToScript() ? '跨对话可见' : '仅本对话') + '）。</div>'
        : '') +
      '<div style="margin-top:9px;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">' +
      (canChat ? '<button id="moon-epilogue-to-chat" style="padding:6px 12px;border:1px solid #a78bfa;background:#1e1b3a;color:#e9d5ff;font:600 11px monospace;cursor:pointer;">写进当前对话</button>' : '') +
      '<button id="moon-export-epilogue" style="padding:6px 12px;border:1px solid #7dd3fc;background:#10263c;color:#e0f2fe;font:600 11px monospace;cursor:pointer;">导出 TXT</button></div>';
    showModalDialog('后日谈 · 《' + safeTitle + '》', html, null, { confirmText: '阅读完毕', onOpen: function(mask) {
      const exp = mask.querySelector('#moon-export-epilogue');
      if (exp) exp.addEventListener('click', function() {
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = (mainWin.URL || URL).createObjectURL(blob);
        downloadFileViaBrowser(url, '后日谈_' + String(title || '结局').replace(/[\\/:*?"<>|]/g, '_') + '.txt');
        setTimeout(function() { try { (mainWin.URL || URL).revokeObjectURL(url); } catch (e) {} }, 5000);
      });
      const toChat = mask.querySelector('#moon-epilogue-to-chat');
      if (toChat) toChat.addEventListener('click', function() {
        try { injectAndSendEpiloguePromptToChatbox(record); } catch (e) {}
      });
    } });
  }

  /* 占位名（「角色名称」「角色1」）在面板上显示成卡名。
     有些老存档的键就是占位符 —— 档案键不动（怕和 AI 写入对不上），只改展示。 */
  function lcdDisplayName(name) {
    const n = String(name == null ? '' : name).trim();
    if (!n) return n;
    if (typeof skinIsPlaceholderName === 'function' && skinIsPlaceholderName(n)) {
      let card = '';
      try { card = String(getCurrentCardName() || '').trim(); } catch (e) { card = ''; }
      if (card && card !== '(未知卡牌)' && !skinIsPlaceholderName(card)) return card;
      return '未命名角色';
    }
    return n;
  }

  /* ── 法式复古简约塔罗星罗仪盘（平面几何，支持拖拽/滚轮/拨杆旋转切换 5 档月相难度） ── */
  const TAROT_ASTRO_PHASES = [
    { id: 'easy', name: '简单·满月', short: '满月', title: '简单 · 满月', mul: '倍率 ×1.5 · 轻松甜宠', desc: '好感涨得快、气氛柔和，适合轻松体验剧情与快速拉近关系。', angle: 0, ali: 34 },
    { id: 'normal', name: '普通·上弦月', short: '上弦', title: '普通 · 上弦月', mul: '倍率 ×1.0 · 标准节奏', desc: '不快不慢的自然相处节奏，大多数角色卡开局都稳妥顺手。', angle: 72, ali: -36 },
    { id: 'hard', name: '困难·峨眉月', short: '峨眉', title: '困难 · 峨眉月', mul: '倍率 ×0.6 · 慢热拉扯', desc: '好感稳步拉扯推进，不轻易一见钟情，适合正常节奏长线攻略。', angle: 144, ali: 40 },
    { id: 'hell', name: '地狱·新月', short: '新月', title: '地狱 · 新月', mul: '倍率 ×0.35 · 步步为营', desc: '防备心重、每一分信任都得靠真实剧情一点点攒出来。', angle: 216, ali: -32 },
    { id: 'challenge', name: '挑战·蚀月', short: '蚀月', title: '挑战 · 蚀月', mul: '单次 +0.01~0.05 · 超长线', desc: '极慢养成的挑战档，几百轮之后才真正走近对方内心。', angle: 288, ali: 26 }
  ];

  function tarotMiniMoonSvg(idx, cx, cy, r) {
    if (idx === 0) return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="mp-c-moon-lit mp-c-stroke" stroke-width="1"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.58).toFixed(1) + '" class="mp-c-stroke-soft" stroke-dasharray="1.5 1.5" stroke-width=".6"/>';
    if (idx === 1) return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="mp-c-moon-disk mp-c-stroke" stroke-width="1"/><path d="M ' + cx + ' ' + (cy - r).toFixed(1) + ' A ' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy + r).toFixed(1) + ' Z" class="mp-c-moon-lit"/>';
    if (idx === 2) return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="mp-c-moon-disk mp-c-stroke" stroke-width="1"/><path d="M ' + (cx + r * 0.2).toFixed(1) + ' ' + (cy - r * 0.94).toFixed(1) + ' A ' + r + ' ' + r + ' 0 1 0 ' + (cx + r * 0.2).toFixed(1) + ' ' + (cy + r * 0.94).toFixed(1) + ' A ' + (r * 0.7).toFixed(1) + ' ' + (r * 0.86).toFixed(1) + ' 0 1 1 ' + (cx + r * 0.2).toFixed(1) + ' ' + (cy - r * 0.94).toFixed(1) + ' Z" class="mp-c-moon-lit"/>';
    if (idx === 3) return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="mp-c-moon-disk mp-c-stroke" stroke-width="1.15"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.68).toFixed(1) + '" class="mp-c-stroke-soft" stroke-dasharray="1.5 2" stroke-width=".65"/>';
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="mp-c-moon-disk mp-c-eclipse" stroke-width="1.55"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.58).toFixed(1) + '" class="mp-c-stroke" stroke-width=".7"/>';
  }

  function tarotCenterMoonSvg(idx) {
    const CX = 230, CY = 245;
    function pt(deg, r) {
      const rad = (deg - 90) * Math.PI / 180;
      return [CX + Math.cos(rad) * r, CY + Math.sin(rad) * r];
    }
    if (idx === 0) {
      return '<g clip-path="url(#mp-tarot-moon-clip)">' +
        '<circle cx="230" cy="245" r="39" class="mp-c-moon-lit"/>' +
        '<circle cx="230" cy="245" r="30" class="mp-c-stroke-soft" stroke-width=".7" stroke-dasharray="2 2.5"/>' +
        '<polygon points="230,224 234.2,240.8 251,245 234.2,249.2 230,266 225.8,249.2 209,245 225.8,240.8" class="mp-c-stroke" stroke-width=".9"/>' +
        '<circle cx="230" cy="245" r="5.5" class="mp-c-surface mp-c-stroke" stroke-width=".85"/></g>';
    }
    if (idx === 1) {
      return '<g clip-path="url(#mp-tarot-moon-clip)">' +
        '<circle cx="230" cy="245" r="39" class="mp-c-moon-disk"/>' +
        '<path d="M230 206 A39 39 0 0 1 230 284 Z" class="mp-c-moon-lit"/>' +
        '<line x1="230" y1="206" x2="230" y2="284" class="mp-c-stroke" stroke-width=".95"/>' +
        '<path d="M213 237 L215 243 L221 245 L215 247 L213 253 L211 247 L205 245 L211 243 Z" class="mp-c-brass-fill"/>' +
        '<circle cx="219" cy="260" r="1.4" class="mp-c-brass-fill" opacity=".75"/></g>';
    }
    if (idx === 2) {
      return '<g clip-path="url(#mp-tarot-moon-clip)">' +
        '<circle cx="230" cy="245" r="39" class="mp-c-moon-disk"/>' +
        '<path d="M240.5 208 A39 39 0 1 0 240.5 282 A29.5 36 0 1 1 240.5 208 Z" class="mp-c-moon-lit"/>' +
        '<path d="M245.5 235.5 L247.6 242.8 L254.5 245 L247.6 247.2 L245.5 254.5 L243.4 247.2 L236.5 245 L243.4 242.8 Z" class="mp-c-brass-fill"/>' +
        '<circle cx="238" cy="262" r="1.3" class="mp-c-brass-fill" opacity=".7"/></g>';
    }
    if (idx === 3) {
      return '<g clip-path="url(#mp-tarot-moon-clip)">' +
        '<circle cx="230" cy="245" r="39" class="mp-c-moon-disk"/>' +
        '<circle cx="230" cy="245" r="33" class="mp-c-stroke" stroke-width=".95" stroke-dasharray="4 2.5"/>' +
        '<polygon points="230,223 252,245 230,267 208,245" class="mp-c-stroke-soft" stroke-width=".7" opacity=".75"/>' +
        '<path d="M230 235.5 L232.1 242.9 L239.5 245 L232.1 247.1 L230 254.5 L227.9 247.1 L220.5 245 L227.9 242.9 Z" class="mp-c-brass-fill"/></g>';
    }
    let rays = '';
    for (let i = 0; i < 20; i++) {
      const p1 = pt(i * 18, 27), p2 = pt(i * 18, i % 2 === 0 ? 37 : 33);
      rays += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" class="mp-c-eclipse" stroke-width="' + (i % 2 === 0 ? '1.05' : '.65') + '"/>';
    }
    return '<g clip-path="url(#mp-tarot-moon-clip)">' +
      '<circle cx="230" cy="245" r="39" class="mp-c-moon-disk"/>' + rays +
      '<circle cx="230" cy="245" r="26" class="mp-c-eclipse" stroke-width="2"/>' +
      '<circle cx="230" cy="245" r="22" class="mp-c-moon-disk mp-c-stroke" stroke-width=".8"/>' +
      '<path d="M230 236 L232 243 L239 245 L232 247 L230 254 L228 247 L221 245 L228 243 Z" class="mp-c-brass-fill"/></g>';
  }

  function renderTarotAstrolabeHtml(mode) {
    const CX = 230, CY = 245;
    function pt(deg, r) {
      const rad = (deg - 90) * Math.PI / 180;
      return [CX + Math.cos(rad) * r, CY + Math.sin(rad) * r];
    }
    let activeIdx = TAROT_ASTRO_PHASES.findIndex(function(p) { return p.id === mode; });
    if (activeIdx < 0) activeIdx = 2;
    const ph = TAROT_ASTRO_PHASES[activeIdx];
    const initAngle = -ph.angle;
    const initCounter = -initAngle * 0.55;
    const initAli = ph.ali;

    let octHtml = '';
    [0, 45].forEach(function(rot) {
      const pts = [0, 90, 180, 270].map(function(a) {
        const p = pt(a + rot, 95);
        return p[0].toFixed(1) + ',' + p[1].toFixed(1);
      }).join(' ');
      octHtml += '<polygon points="' + pts + '"/>';
    });

    let sparkHtml = '';
    [25, 115, 205, 295].forEach(function(deg, i) {
      const p = pt(deg, i % 2 === 0 ? 73 : 66);
      const x = p[0], y = p[1], s = i % 2 === 0 ? 5.5 : 4;
      sparkHtml += '<path d="M' + x.toFixed(1) + ' ' + (y - s).toFixed(1) + ' L' + (x + s * 0.24).toFixed(1) + ' ' + (y - s * 0.24).toFixed(1) + ' L' + (x + s).toFixed(1) + ' ' + y.toFixed(1) + ' L' + (x + s * 0.24).toFixed(1) + ' ' + (y + s * 0.24).toFixed(1) + ' L' + x.toFixed(1) + ' ' + (y + s).toFixed(1) + ' L' + (x - s * 0.24).toFixed(1) + ' ' + (y + s * 0.24).toFixed(1) + ' L' + (x - s).toFixed(1) + ' ' + y.toFixed(1) + ' L' + (x - s * 0.24).toFixed(1) + ' ' + (y - s * 0.24).toFixed(1) + ' Z" class="mp-c-brass-fill" opacity=".78"/>';
    });

    let burstHtml = '';
    for (let i = 0; i < 24; i++) {
      const major = i % 3 === 0;
      const p1 = pt(i * 15, 44.5), p2 = pt(i * 15, major ? 54 : 49.5);
      burstHtml += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" class="' + (major ? 'mp-c-stroke' : 'mp-c-stroke-soft') + '" stroke-width="' + (major ? '0.95' : '0.6') + '"/>';
    }

    const stationsHtml = TAROT_ASTRO_PHASES.map(function(item, idx) {
      const p = pt(item.angle, 92);
      return '<g class="mp-astro-node" data-astro-idx="' + idx + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') rotate(' + item.angle + ')">' +
        '<circle cx="0" cy="0" r="16" class="mp-c-surface mp-c-stroke mp-astro-node-ring" stroke-width="1.1"/>' +
        '<circle cx="0" cy="0" r="19.5" class="mp-c-stroke mp-astro-active-ring" stroke-width="1.15" stroke-dasharray="3 2" opacity="' + (idx === activeIdx ? '1' : '0') + '"/>' +
        tarotMiniMoonSvg(idx, 0, -2.5, 6.6) +
        '<text x="0" y="11" text-anchor="middle" font-size="7.4" class="mp-c-ink">' + item.short + '</text></g>';
    }).join('');

    const dayHref = (typeof MOON_TAROT_RING_DAY !== 'undefined') ? MOON_TAROT_RING_DAY : '';
    const nightHref = (typeof MOON_TAROT_RING_NIGHT !== 'undefined') ? MOON_TAROT_RING_NIGHT : '';
    const knobLeft = (4 + (activeIdx / 4) * 92).toFixed(1) + '%';

    return '<div class="mp-astro-wrap" data-astro-active="' + activeIdx + '">' +
      '<div class="mp-astro-shell" id="moon-astro-shell" title="按住法式塔罗星罗盘拖拽旋转，或滚动滚轮切换月相难度">' +
        (dayHref ? '<img class="mp-astro-art mp-art-day" src="' + dayHref + '" alt="" decoding="async" draggable="false">' : '') +
        (nightHref ? '<img class="mp-astro-art mp-art-night" src="' + nightHref + '" alt="" decoding="async" draggable="false">' : '') +
        '<svg id="moon-astro-wheel" class="mp-astro-svg mp-astro-layer mp-astro-rot" viewBox="0 0 460 460" style="transform:rotate3d(0,0,1,' + initAngle.toFixed(2) + 'deg)" aria-label="可拖拽旋转法式复古塔罗星罗仪盘">' +
          '<circle cx="230" cy="245" r="103" class="mp-c-stroke-faint" stroke-width="0.8" stroke-dasharray="2.5 3"/>' +
          '<g class="mp-c-stroke-soft" stroke-width="0.75" opacity=".68">' + octHtml + '</g>' +
          stationsHtml +
        '</svg>' +
        '<svg id="moon-astro-counter" class="mp-astro-svg mp-astro-layer mp-astro-rot mp-astro-pe-none" viewBox="0 0 460 460" style="transform:rotate3d(0,0,1,' + initCounter.toFixed(2) + 'deg)" aria-hidden="true">' +
          '<circle cx="230" cy="236" r="68" class="mp-c-stroke-soft" stroke-width="0.85" stroke-dasharray="5 3 1.2 3" opacity=".78"/>' +
          sparkHtml +
        '</svg>' +
        '<svg id="moon-astro-alidade" class="mp-astro-svg mp-astro-layer mp-astro-rot mp-astro-pe-none" viewBox="0 0 460 460" style="transform:rotate3d(0,0,1,' + initAli.toFixed(2) + 'deg)" aria-hidden="true">' +
          '<path d="M230 62 L232.6 80 L231.5 204 L228.5 204 L227.4 80 Z" class="mp-c-dial-bg mp-c-stroke" stroke-width="0.95"/>' +
          '<path d="M230 428 L227.4 410 L228.5 286 L231.5 286 L232.6 410 Z" class="mp-c-dial-bg mp-c-stroke" stroke-width="0.95"/>' +
          '<polygon points="230,78 232.5,85 230,92 227.5,85" class="mp-c-brass-fill"/>' +
          '<circle cx="230" cy="405" r="2.8" class="mp-c-surface mp-c-stroke" stroke-width="0.9"/>' +
        '</svg>' +
        '<svg class="mp-astro-svg mp-astro-layer mp-astro-pe-none" viewBox="0 0 460 460" aria-hidden="true">' +
          '<defs><clipPath id="mp-tarot-moon-clip"><circle cx="230" cy="245" r="39"/></clipPath></defs>' +
          '<g id="moon-astro-center">' +
            burstHtml +
            '<circle cx="230" cy="245" r="43.5" class="mp-c-surface mp-c-stroke" stroke-width="1.35"/>' +
            '<circle cx="230" cy="245" r="40.5" class="mp-c-stroke-soft" stroke-width="0.7" stroke-dasharray="2 2"/>' +
            '<g id="moon-astro-moon-art">' + tarotCenterMoonSvg(activeIdx) + '</g>' +
          '</g>' +
          '<g><polygon points="230,141 225,129 230,132.5 235,129" class="mp-c-brass-fill"/><circle cx="230" cy="131" r="1.4" class="mp-c-surface"/></g>' +
        '</svg>' +
      '</div>' +
      '<div class="mp-astro-hint">↻ <b>按住塔罗星罗盘拖拽旋转</b> · 或拖动下方黄铜拨杆切月相难度</div>' +
      '<div class="mp-rotary-rail">' +
        '<div class="mp-rotary-track" id="moon-rotary-track" role="slider" aria-label="黄铜月相难度拨杆" aria-valuemin="0" aria-valuemax="4" aria-valuenow="' + activeIdx + '">' +
          '<div class="mp-rotary-line"></div>' +
          '<div class="mp-rotary-stops">' +
            TAROT_ASTRO_PHASES.map(function(item, idx) {
              return '<button type="button" class="mp-rotary-stop' + (idx === activeIdx ? ' on' : '') + '" data-astro-pick="' + idx + '" title="' + item.title + '"></button>';
            }).join('') +
          '</div>' +
          '<div class="mp-rotary-knob" id="moon-rotary-knob" style="left:' + knobLeft + '"></div>' +
        '</div>' +
        '<div class="mp-astro-pills">' +
          TAROT_ASTRO_PHASES.map(function(item, idx) {
            return '<button type="button" class="mp-astro-pill' + (idx === activeIdx ? ' on' : '') + '" data-astro-pick="' + idx + '">' + item.name + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="mp-astro-readout">' +
        '<div class="mp-astro-badge-row"><span class="mp-astro-title" id="moon-astro-title">' + ph.title + '</span><span class="mp-astro-mul" id="moon-astro-mul">' + ph.mul + '</span></div>' +
        '<div class="mp-astro-desc" id="moon-astro-desc">' + ph.desc + '</div>' +
      '</div>' +
    '</div>';
  }

  function bindTarotAstrolabe(panel, onCommitMode) {
    const shell = panel && panel.querySelector('#moon-astro-shell');
    if (!shell) return null;
    const wheelEl = panel.querySelector('#moon-astro-wheel');
    const counterEl = panel.querySelector('#moon-astro-counter');
    const alidadeEl = panel.querySelector('#moon-astro-alidade');
    const moonArtEl = panel.querySelector('#moon-astro-moon-art');
    const knobEl = panel.querySelector('#moon-rotary-knob');
    const trackEl = panel.querySelector('#moon-rotary-track');
    const titleEl = panel.querySelector('#moon-astro-title');
    const mulEl = panel.querySelector('#moon-astro-mul');
    const descEl = panel.querySelector('#moon-astro-desc');
    const sealEl = panel.querySelector('#moon-head-seal');
    const footRightEl = panel.querySelector('#moon-foot-phase');
    const wrapEl = panel.querySelector('.mp-astro-wrap');
    let activeIdx = Math.max(0, Math.min(4, parseInt((wrapEl && wrapEl.getAttribute('data-astro-active')) || '2', 10) || 0));
    let wheelAngle = -TAROT_ASTRO_PHASES[activeIdx].angle;
    let alidadeAngle = TAROT_ASTRO_PHASES[activeIdx].ali;
    let animRaf = 0;
    let dragRaf = 0;
    let trackRaf = 0;

    function applyAngles(deg, aliDeg) {
      wheelAngle = deg;
      if (typeof aliDeg === 'number') alidadeAngle = aliDeg;
      if (wheelEl) wheelEl.style.transform = 'rotate3d(0,0,1,' + deg.toFixed(2) + 'deg)';
      if (counterEl) counterEl.style.transform = 'rotate3d(0,0,1,' + (-deg * 0.55).toFixed(2) + 'deg)';
      if (alidadeEl) alidadeEl.style.transform = 'rotate3d(0,0,1,' + alidadeAngle.toFixed(2) + 'deg)';
    }
    function nearestIdx(deg) {
      const norm = (((-deg) % 360) + 360) % 360;
      return Math.round(norm / 72) % 5;
    }
    function updateVisual(idx, moveKnob) {
      activeIdx = idx;
      const ph = TAROT_ASTRO_PHASES[idx];
      if (wrapEl) wrapEl.setAttribute('data-astro-active', String(idx));
      if (titleEl) titleEl.textContent = ph.title;
      if (mulEl) mulEl.textContent = ph.mul;
      if (descEl) descEl.textContent = ph.desc;
      if (footRightEl) footRightEl.textContent = '当前档位：' + ph.title;
      if (trackEl) trackEl.setAttribute('aria-valuenow', String(idx));
      if (moonArtEl) moonArtEl.innerHTML = tarotCenterMoonSvg(idx);
      if (sealEl) sealEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24">' + tarotMiniMoonSvg(idx, 12, 12, 8.2) + '</svg>';
      panel.querySelectorAll('.mp-astro-node').forEach(function(g, i) {
        const ring = g.querySelector('.mp-astro-active-ring');
        if (ring) ring.setAttribute('opacity', i === idx ? '1' : '0');
      });
      panel.querySelectorAll('.mp-rotary-stop').forEach(function(d, i) { d.classList.toggle('on', i === idx); });
      panel.querySelectorAll('.mp-astro-pill').forEach(function(p, i) { p.classList.toggle('on', i === idx); });
      if (moveKnob !== false && knobEl) knobEl.style.left = (4 + (idx / 4) * 92).toFixed(1) + '%';
    }
    function animateTo(targetDeg, targetAli) {
      if (animRaf && typeof mainWin.cancelAnimationFrame === 'function') mainWin.cancelAnimationFrame(animRaf);
      const startDeg = wheelAngle, startAli = alidadeAngle;
      const diff = ((targetDeg - startDeg + 540) % 360) - 180;
      const aliDiff = ((targetAli - startAli + 540) % 360) - 180;
      if (typeof mainWin.requestAnimationFrame !== 'function') {
        applyAngles(startDeg + diff, startAli + aliDiff);
        return;
      }
      const t0 = Date.now();
      const dur = 340;
      function step() {
        const t = Math.min(1, (Date.now() - t0) / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        applyAngles(startDeg + diff * ease, startAli + aliDiff * ease);
        if (t < 1) animRaf = mainWin.requestAnimationFrame(step);
        else { animRaf = 0; applyAngles(startDeg + diff, startAli + aliDiff); }
      }
      animRaf = mainWin.requestAnimationFrame(step);
    }
    function commitIdx(idx) {
      const ph = TAROT_ASTRO_PHASES[idx];
      updateVisual(idx, true);
      animateTo(-ph.angle, ph.ali);
      if (typeof onCommitMode === 'function') onCommitMode(ph.id, ph.title);
    }

    panel.querySelectorAll('[data-astro-idx], [data-astro-pick]').forEach(function(btn) {
      btn.addEventListener('click', function(ev) {
        ev.stopPropagation();
        const idx = Number(btn.getAttribute('data-astro-idx') || btn.getAttribute('data-astro-pick'));
        if (!isNaN(idx) && TAROT_ASTRO_PHASES[idx]) commitIdx(idx);
      });
    });

    let dragging = false, startPtr = 0, startW = 0, startA = 0;
    let pivotX = 0, pivotY = 0, pendingX = 0, pendingY = 0;
    function ptrDegFromCache(cx, cy) {
      return Math.atan2(cy - pivotY, cx - pivotX) * 180 / Math.PI;
    }
    function flushShellDrag() {
      dragRaf = 0;
      if (!dragging) return;
      let delta = ptrDegFromCache(pendingX, pendingY) - startPtr;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      const next = startW + delta;
      applyAngles(next, startA + delta * 0.35);
      const li = nearestIdx(next);
      if (li !== activeIdx) updateVisual(li, true);
    }
    shell.addEventListener('pointerdown', function(ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.mp-astro-node')) return;
      if (animRaf && typeof mainWin.cancelAnimationFrame === 'function') { mainWin.cancelAnimationFrame(animRaf); animRaf = 0; }
      if (dragRaf && typeof mainWin.cancelAnimationFrame === 'function') { mainWin.cancelAnimationFrame(dragRaf); dragRaf = 0; }
      const r = shell.getBoundingClientRect();
      pivotX = r.left + r.width * 0.5;
      pivotY = r.top + r.height * 0.532609;
      dragging = true;
      shell.classList.add('dragging');
      try { shell.setPointerCapture(ev.pointerId); } catch (e) {}
      pendingX = ev.clientX; pendingY = ev.clientY;
      startPtr = ptrDegFromCache(ev.clientX, ev.clientY); startW = wheelAngle; startA = alidadeAngle;
    });
    shell.addEventListener('pointermove', function(ev) {
      if (!dragging) return;
      pendingX = ev.clientX; pendingY = ev.clientY;
      if (typeof mainWin.requestAnimationFrame === 'function') {
        if (!dragRaf) dragRaf = mainWin.requestAnimationFrame(flushShellDrag);
      } else {
        flushShellDrag();
      }
    });
    function endShell(ev) {
      if (!dragging) return;
      if (dragRaf && typeof mainWin.cancelAnimationFrame === 'function') {
        mainWin.cancelAnimationFrame(dragRaf);
        flushShellDrag();
      }
      dragging = false;
      shell.classList.remove('dragging');
      try { shell.releasePointerCapture(ev.pointerId); } catch (e) {}
      commitIdx(nearestIdx(wheelAngle));
    }
    shell.addEventListener('pointerup', endShell);
    shell.addEventListener('pointercancel', endShell);
    shell.addEventListener('wheel', function(ev) {
      ev.preventDefault();
      commitIdx((activeIdx + (ev.deltaY > 0 ? 1 : -1) + 5) % 5);
    }, { passive: false });

    if (trackEl) {
      let tDrag = false, tLeft = 0, tSpan = 1, pendingTrackX = 0;
      function flushTrackDrag() {
        trackRaf = 0;
        const ratio = Math.max(0, Math.min(1, (pendingTrackX - tLeft) / tSpan));
        if (knobEl) knobEl.style.left = (4 + ratio * 92).toFixed(1) + '%';
        applyAngles(-ratio * 288, 34 - ratio * 180);
        const li = Math.round(ratio * 4);
        if (li !== activeIdx) updateVisual(li, false);
      }
      trackEl.addEventListener('pointerdown', function(ev) {
        if (ev.target && ev.target.classList && ev.target.classList.contains('mp-rotary-stop')) return;
        if (animRaf && typeof mainWin.cancelAnimationFrame === 'function') { mainWin.cancelAnimationFrame(animRaf); animRaf = 0; }
        if (trackRaf && typeof mainWin.cancelAnimationFrame === 'function') { mainWin.cancelAnimationFrame(trackRaf); trackRaf = 0; }
        const r = trackEl.getBoundingClientRect();
        tLeft = r.left + 10;
        tSpan = Math.max(1, r.width - 20);
        tDrag = true;
        if (knobEl) knobEl.classList.add('dragging');
        try { trackEl.setPointerCapture(ev.pointerId); } catch (e) {}
        pendingTrackX = ev.clientX;
        flushTrackDrag();
      });
      trackEl.addEventListener('pointermove', function(ev) {
        if (!tDrag) return;
        pendingTrackX = ev.clientX;
        if (typeof mainWin.requestAnimationFrame === 'function') {
          if (!trackRaf) trackRaf = mainWin.requestAnimationFrame(flushTrackDrag);
        } else {
          flushTrackDrag();
        }
      });
      function endTrack(ev) {
        if (!tDrag) return;
        if (trackRaf && typeof mainWin.cancelAnimationFrame === 'function') {
          mainWin.cancelAnimationFrame(trackRaf);
          flushTrackDrag();
        }
        tDrag = false;
        if (knobEl) knobEl.classList.remove('dragging');
        try { trackEl.releasePointerCapture(ev.pointerId); } catch (e) {}
        commitIdx(activeIdx);
      }
      trackEl.addEventListener('pointerup', endTrack);
      trackEl.addEventListener('pointercancel', endTrack);
    }

    return function() {
      if (typeof mainWin.cancelAnimationFrame === 'function') {
        if (animRaf) { try { mainWin.cancelAnimationFrame(animRaf); } catch (e) {} animRaf = 0; }
        if (dragRaf) { try { mainWin.cancelAnimationFrame(dragRaf); } catch (e) {} dragRaf = 0; }
        if (trackRaf) { try { mainWin.cancelAnimationFrame(trackRaf); } catch (e) {} trackRaf = 0; }
      }
    };
  }

  function renderLcdScreen(panel, mode, antisl, extraSetting, cardMode, pacing, fanficOn, menuHomeHtml, extras) {
    extras = extras || {};
    const data = readMvuLatest();
    const stat = data && data.stat_data || {};
    const world = stat.世界 || {};
    const chars = stat.角色 || {};
    const oldTitle = cardMode === 'multi' ? getAutoBootstrapCardName() : '';
    const rawNames = Object.keys(chars).filter(function(name) {
      return !isCharSkeleton(chars[name]) && !(name===oldTitle && moonWaitingForArchive(chars[name]));
    });
    const names = rawNames.slice().sort(function(a, b) {
      const pa = !isCharAway(chars[a]) ? 0 : 1;
      const pb = !isCharAway(chars[b]) ? 0 : 1;
      return pa - pb;
    });
    const presentNames = names.filter(function(n) { return !isCharAway(chars[n]); });
    const selected = names.indexOf(panel.dataset.lcdCharacter || '') >= 0 ? panel.dataset.lcdCharacter : (names[0] || '');
    panel.dataset.lcdCharacter = selected;
    const ch = selected ? chars[selected] : null;
    const options = names.map(function(name) { return '<option value="' + lcdEscape(name) + '"' + (name === selected ? ' selected' : '') + '>' + lcdEscape(lcdDisplayName(name)) + '</option>'; }).join('');
    const defaultPage = names.length > 0 ? 1 : 0;
    const rawPage = (panel.dataset.lcdPage === undefined || panel.dataset.lcdPage === '') ? defaultPage : parseInt(panel.dataset.lcdPage, 10);
    const activePage = Math.max(0, Math.min(3, isNaN(rawPage) ? defaultPage : rawPage));
    panel.dataset.lcdPage = String(activePage);
    const pageNames = ['星象扉页', '角色观察日记', '故事进展手记', '书页字数记录'];
    const shortLabels = ['星盘', '角色日记', '故事进展', '字数'];
    const hasRoster = names.length > 0;
    const rosterLine = hasRoster
      ? ('在场 ' + presentNames.length + ' 人' + (presentNames.length ? '：' + presentNames.slice(0, 4).map(lcdDisplayName).join('、') + (presentNames.length > 4 ? ' 等' : '') : '（已记下 ' + names.length + ' 人）'))
      : '日记空白 · 发出第一句话后会自动写下登场人物';

    return '<div class="mp-lcd-screen">' +
      '<div class="mp-jrnl-spine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="mp-lcd-quick-tabs" role="tablist" aria-label="手帐书签页切换">' +
      shortLabels.map(function(lb, idx) {
        return '<button type="button" class="mp-lcd-quick-tab' + (activePage === idx ? ' active' : '') + '" data-lcd-tab="' + idx + '">' + lb + '</button>';
      }).join('') +
      '</div>' +
      '<div class="mp-lcd-viewport" id="moon-lcd-viewport">' +
      '<div class="mp-lcd-pages" data-lcd-pages>' +
      '<section class="mp-lcd-page' + (activePage === 0 ? ' active' : '') + '" data-lcd-page="0" data-page-label="' + pageNames[0] + '">' +
        renderTarotAstrolabeHtml(mode) +
        '<div class="mp-astro-world-strip">' +
          '<span class="mp-lcd-world-time">手帐时间：' + lcdEscape(world.时间 || '还没开始') + '</span>' +
          '<span class="mp-astro-roster-note">' + lcdEscape(rosterLine) + '</span>' +
        '</div>' +
      '</section>' +
      '<section class="mp-lcd-page' + (activePage === 1 ? ' active' : '') + '" data-lcd-page="1" data-page-label="角色观察日记">' +
        '<div class="mp-lcd-character-head"><span class="mp-jrnl-head-title">✎ 角色观察日记</span>' +
        (names.length ? '<select class="mp-lcd-character-select" aria-label="切换要翻看的角色日记">' + options + '</select>' : '') + '</div>' +
        '<div class="mp-lcd-character-view">' + renderLcdCharacterDetails(ch, selected) + '</div>' +
      '</section>' +
      '<section class="mp-lcd-page' + (activePage === 2 ? ' active' : '') + '" data-lcd-page="2" data-page-label="故事进展手记">' +
        '<div class="mp-lcd-token-head"><span>✎ 故事进展手记</span><button type="button" id="moon-lcd-director" class="mp-lcd-small-btn" aria-pressed="' + moonDirectorEnabled() + '">' + (moonDirectorEnabled() ? '关闭导演' : '开启导演') + '</button></div>' +
        '<div id="moon-event-status" class="mp-lcd-event-list">' + renderEventStatusCard() + '</div>' +
      '</section>' +
      '<section class="mp-lcd-page' + (activePage === 3 ? ' active' : '') + '" data-lcd-page="3" data-page-label="书页字数记录">' +
        '<div class="mp-lcd-token-head"><span>✎ 这本手帐记了多少字</span><button type="button" class="mp-lcd-small-btn" id="moon-token-refresh">↻ 刷新</button></div>' +
        '<div id="moon-token-box">点右边「刷新」开始算</div>' +
      '</section>' +
      '</div></div>' +
      '<nav class="mp-lcd-page-nav" aria-label="手帐翻页">' +
      '<button type="button" data-lcd-page-step="-1" aria-label="上一页">' + lcdArrow('prev') + '</button>' +
      '<div class="mp-lcd-page-indicator"><b data-lcd-page-label>' + pageNames[activePage] + '</b><span data-lcd-page-count>第 ' + (activePage + 1) + ' / 4 页</span></div>' +
      '<button type="button" data-lcd-page-step="1" aria-label="下一页">' + lcdArrow('next') + '</button></nav>' +
    '</div>' +
    (extras.guideHtml || '');
  }

  function setLcdPage(panel, page) {
    const pages = Array.prototype.slice.call(panel.querySelectorAll('.mp-lcd-page'));
    if (!pages.length) return;
    const next = (Number(page) % pages.length + pages.length) % pages.length;
    panel.dataset.lcdPage = String(next);
    pages.forEach(function(el, i) {
      const active = i === next;
      el.classList.toggle('active', active);
      el.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    panel.querySelectorAll('[data-lcd-tab]').forEach(function(btn) {
      btn.classList.toggle('active', Number(btn.getAttribute('data-lcd-tab')) === next);
    });
    const label = panel.querySelector('[data-lcd-page-label]');
    const count = panel.querySelector('[data-lcd-page-count]');
    if (label) label.textContent = pages[next].getAttribute('data-page-label') || '';
    if (count) count.textContent = '第 ' + (next + 1) + ' / ' + pages.length + ' 页';
  }

  function bindLcdPageControls(panel) {
    const pages = panel.querySelectorAll('.mp-lcd-page');
    if (!pages.length) return;
    panel.querySelectorAll('[data-lcd-tab]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        setLcdPage(panel, Number(btn.getAttribute('data-lcd-tab')) || 0);
      });
    });
    panel.querySelectorAll('[data-lcd-page-step]').forEach(function(button) {
      button.addEventListener('click', function() {
        setLcdPage(panel, (Number(panel.dataset.lcdPage) || 0) + Number(button.getAttribute('data-lcd-page-step')));
      });
    });
    const surface = panel.querySelector('[data-lcd-pages]');
    if (surface) {
      let startX = 0, startY = 0;
      surface.addEventListener('touchstart', function(event) {
        const touch = event.changedTouches && event.changedTouches[0];
        if (touch) { startX = touch.clientX; startY = touch.clientY; }
      }, { passive: true });
      surface.addEventListener('touchend', function(event) {
        const touch = event.changedTouches && event.changedTouches[0];
        if (!touch || (event.target && event.target.closest && event.target.closest('button,select'))) return;
        const dx = touch.clientX - startX, dy = touch.clientY - startY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          setLcdPage(panel, (Number(panel.dataset.lcdPage) || 0) + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });
    }
    setLcdPage(panel, Number(panel.dataset.lcdPage) || 0);
  }

