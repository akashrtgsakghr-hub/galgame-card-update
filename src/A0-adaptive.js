  function shouldShowAdaptiveOpening() {
    if (getCardMode() === 'multi') return null;
    // ① 当前对话已有有效角色数据 → 不弹
    const data = readMvuLatest();
    if (data && data.stat_data && data.stat_data.角色) {
      const chars = data.stat_data.角色;
      for (const n in chars) {
        if (chars[n] && !isCharSkeleton(chars[n])) return null;
      }
    }
    // ② 有待迁移的打包数据 → 不弹（走迁移流程）
    try {
      const raw = (getStorage() || localStorage).getItem(PENDING_MIGRATION_KEY);
      if (raw) return null;
    } catch (e) {}
    const cardName = getCurrentCardName();
    if (!cardName || cardName === '(未知卡牌)') return null;
    return { charName: cardName, data: data };
  }

  async function runAdaptiveOpeningFlow() {
    if (isAdaptiveFlowRunning) return;
    /* 三段式接管空表开局时，等玩家真正发出第一句话再说；
       不能开场白一亮就弹「开局适配」或让别的旧自动流程抢跑。 */
    try { if (typeof autoWbBlockingInject === 'function' && autoWbBlockingInject()) return; } catch (e) {}
    const info = shouldShowAdaptiveOpening();
    if (!info) return;
    isAdaptiveFlowRunning = true;
    showAdaptiveStartDialog(info.charName);
  }

  /* ── 自动建档：没点「开局适配」也能正常加减 ─────────────────
     以前只有两条路进档：玩家点「AI 智能建档」，或者世界书里已经放着
     现成的变量。两条都没走，角色表就是空的 —— 掷骰、加好感、阶段门
     全部因为「找不到角色」被跳过，看起来像系统没生效。

     这里补第三条路：对面回过至少一句话之后，用 0 值把档案立起来。
     0 值 = 陌生人，不预设任何好感，正好适合「人设不需要给固定起始值」
     的卡；之后照常吃 Sylveina 标签加减。想更贴合开场，随时可以再去
     点「🚀 开局适配」用 AI 校准一次（会覆盖这套 0 值）。 */
  const AUTO_BOOTSTRAP_MIN_REPLIES = 1;

  /* 只数「玩家说过话之后，对面回的楼层」。
     新对话自带的开场白也是 AI 楼层，但它不算回复——否则一进聊天就建档，
     「开局适配」的 AI 校准弹窗就永远没机会出现了。 */
  function countAiReplies() {
    try {
      const ctx = getSTCtx();
      if (!ctx || !Array.isArray(ctx.chat)) return 0;
      let n = 0; let userSpoke = false;
      for (let i = 0; i < ctx.chat.length; i++) {
        const m = ctx.chat[i];
        if (!m || m.is_system) continue;
        if (m.is_user) { userSpoke = true; continue; }
        if (userSpoke) n++;
      }
      return n;
    } catch (e) { return 0; }
  }

  function getAutoBootstrapCardName() {
    const n = getCurrentCardName();
    if (!n || n === '(未知卡牌)') return '';
    return String(n).replace(/[。\.]+$/, '').trim();
  }

  /* ── 从一条回复里认人 ─────────────────────────────────────
     只认「明确点名」的：Sylveina 标签里的角色名、后台变量 `角色.X.` 的 X。
     这两个来源都是脚本自己要求 AI 输出的，不会误伤正文里的普通名词。 */
  const BOOTSTRAP_NAME_STOP = ['你', '我', '他', 'Ta', '它', '玩家', '用户', 'User', 'user', '旁白', '众人', '大家', '系统', '未知'];

  /* 老存档修复：早期 AI 把模板里的「角色名称」当真人名写进了后台变量，
     档案里就真有一个叫「角色名称」的角色 —— 状态栏上顶着四个大字，好感度也记在它头上。
     这里把这类键改回卡名（单人卡），整块搬过去，_quota / 心声 / 阶段一个字段都不丢。
     返回改了几个；调用方负责写盘。 */
  function repairPlaceholderCharKeys(statData) {
    if (!statData || !statData.角色 || typeof statData.角色 !== 'object') return 0;
    const chars = statData.角色;
    const keys = Object.keys(chars).filter(function(k) { return !isCharSkeleton(chars[k]); });
    const bad = keys.filter(function(k) { return isPlaceholderCharName(k); });
    if (!bad.length) return 0;
    const cardName = getAutoBootstrapCardName();
    const canUseCard = !!cardName && !isPlaceholderCharName(cardName);
    let renamed = 0;
    bad.forEach(function(oldKey, idx) {
      let target = '';
      if (bad.length === 1 && canUseCard && !chars[cardName]) target = cardName;
      else target = (canUseCard ? cardName : '角色') + '·' + (idx + 1);
      if (!target || chars[target]) target = '未命名角色' + (idx + 1);
      if (chars[target]) return;
      chars[target] = chars[oldKey];
      delete chars[oldKey];
      renamed++;
    });
    return renamed;
  }

  const BOOTSTRAP_NAME_PLACEHOLDERS = [
    '角色名称', '角色正名', '角色名', '示例角色', '示例', '名字', '姓名', '名称',
    '无名', '未命名', '未知角色', '未知', '{{char}}', '{{user}}', '本人', '某人'
  ];
  function isPlaceholderCharName(v) {
    const s = String(v == null ? '' : v).replace(/\s+/g, '').trim();
    if (!s) return true;
    if (BOOTSTRAP_NAME_PLACEHOLDERS.indexOf(s) >= 0) return true;
    if (/^角色[0-9一二三四五六七八九十A-Za-z]?$/.test(s)) return true;
    if (/^[（(]?未命名[）)]?$/.test(s)) return true;
    return false;
  }

  function collectNamedCharsFromMessage(text) {
    const names = [];
    const push = function(n) {
      let v = String(n == null ? '' : n).trim();
      v = v.replace(/^[「『\[【(（<]+/, '').replace(/[」』\]】)）>]+$/, '').trim();
      if (!v || v.length > 12) return;
      if (BOOTSTRAP_NAME_STOP.indexOf(v) >= 0) return;
      /* 「角色名称」「角色1」这类是模板占位，不是人 */
      if (isPlaceholderCharName(v)) return;
      if (names.indexOf(v) < 0) names.push(v);
    };
    const src = String(text || '');
    if (!src) return names;
    try {
      if (typeof parseMoonPhaseBlocks === 'function') {
        const mb = parseMoonPhaseBlocks(src);
        if (mb && mb.names && mb.names.length) {
          for (let i = 0; i < mb.names.length; i++) push(mb.names[i]);
        }
      }
    } catch (e) {}
    try {
      const tags = extractAllSylveinaTags(src);
      for (let i = 0; i < tags.length; i++) push(tags[i] && tags[i].charName);
    } catch (e) {}
    try {
      if (typeof extractAllJudgeTags === 'function') {
        const jTags = extractAllJudgeTags(src);
        for (let i = 0; i < jTags.length; i++) push(jTags[i] && jTags[i].charName);
      }
    } catch (e) {}
    try {
      if (typeof extractVoiceTags === 'function') {
        const vTags = extractVoiceTags(src);
        for (let i = 0; i < vTags.length; i++) push(vTags[i] && vTags[i].name);
      }
    } catch (e) {}
    try {
      if (typeof extractAllDimTags === 'function') {
        const dTags = extractAllDimTags(src);
        for (let i = 0; i < dTags.length; i++) push(dTags[i] && dTags[i].charName);
      }
    } catch (e) {}
    try {
      const re = /角色\s*[.．]\s*([^\r\n=＝:：.．]{1,30}?)\s*[.．]/g;
      let m;
      while ((m = re.exec(src)) !== null) push(m[1]);
    } catch (e) {}
    return names;
  }

  /* 兜底：从「名字：台词」这种对白格式里猜说话人。
     只在多人卡、且这一轮既没有标签也没有后台变量时才用，最多取前几个。 */
  function guessSpeakerNames(text) {
    const names = [];
    const src = String(text || '');
    if (!src) return names;
    const re = /(?:^|\n)[ \t>*\-•#\d.、]*([^\s：:，。！？；、\r\n]{2,6})[：:]/g;
    let m; let guard = 0;
    while ((m = re.exec(src)) !== null && guard++ < 40) {
      const n = String(m[1] || '').trim();
      if (!n || names.indexOf(n) >= 0) continue;
      if (BOOTSTRAP_NAME_STOP.indexOf(n) >= 0) continue;
      if (isPlaceholderCharName(n)) continue;
      if (/[的了是在说问道着过他Ta我你]/.test(n)) continue;
      if (/^(?:时间|地点|地点|选项|选择|备注|状态|好感|阶段|肉体|嫉妒|心声|情绪|当前)$/.test(n)) continue;
      names.push(n);
    }
    return names;
  }

  // 从开场白 / 第一条回复里捞一个世界时间，捞不到就留给后面推进
  function guessOpeningWorldTime(texts) {
    const list = texts || [];
    for (let i = 0; i < list.length; i++) {
      const t = String(list[i] || '');
      if (!t) continue;
      const m = t.match(/(\d{4}\s*年\s*\d{1,2}\s*月\s*\d{1,2}\s*日[^\r\n]{0,20}?\d{1,2}\s*[:点时]\s*\d{1,2}(?:\s*分)?)/);
      if (!m) continue;
      const d = parseGameTime(m[1] || m[0]);
      if (d && !isNaN(d.getTime())) return formatGameTime(d);
    }
    return '';
  }

  /* ── 开局建档：注入提示词，让主 API 在写正文时一并输出档案 ─────────
     用户口径（多次确认）：检测到没有档案，不要另开一次模型调用 ——
     往当前对话的 prompt 里注一段建档指令，正在写正文的那个 API 顺手把
     初始档案写进回复里，脚本收走它、建/填档，再从正文里删掉。
     状态按聊天存，换聊天不会串；pending 期间每一轮都注入，直到收到档案。 */
  const BOOTSTRAP_STATE_KEY = 'moon_bootstrap_state_v1';
  const BOOTSTRAP_MAX_ROUNDS = 3;          // 连着 3 轮没写档案就回落，不再一直占 prompt
  const BOOTSTRAP_FALLBACK_CAP = 8;        // 回落时初见骰封顶：最多「陌生人偏有好感」

  function readBootstrapState() {
    let s = null;
    try { s = readChatFeatureValue(BOOTSTRAP_STATE_KEY, null); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    return {
      pending: s.pending === true,
      names: Array.isArray(s.names) ? s.names.filter(function (n) { return !!n; }) : [],
      rounds: Number(s.rounds) || 0,
      at: Number(s.at) || 0
    };
  }
  function writeBootstrapState(next) {
    const s = Object.assign({ pending: false, names: [], rounds: 0, at: 0 }, next || {});
    try { writeChatFeatureValue(BOOTSTRAP_STATE_KEY, s); } catch (e) {}
    return s;
  }
  function isBootstrapPending() { return readBootstrapState().pending; }
  function clearBootstrapPending() { writeBootstrapState({ pending: false, names: [], rounds: 0, at: 0 }); }

  /* ── 世界书反向宽松认人（绿灯激活即入场，蓝灯常驻须提及） ────────────
     多人卡里每个人物条目往往靠关键词激活（绿灯）：既然酒馆本轮已经把该人物条目
     激活进上下文，反过来就说明这名角色本轮已经登场或被触发，无需再苛求正文里一字不差
     地出现条目全名（例如正文只写了「佐助」，激活的是「火影人物-宇智波佐助」）。
     蓝灯（constant=true）每轮常驻，则要求正文/最近对话确实提到其正名或关键词，避免不在场
     的全局背景人物被误拉进场。 */
  const WB_NON_CHAR_TITLE_RE = /(?:世界观|背景设定|地图|地点|场景|建筑|村庄|隐村|城市|学院|学校|组织|势力|宗门|国家|忍术|技能|招式|魔法|功法|血继|瞳术|道具|物品|装备|武器|货币|经济|规则|系统|机制|指令|格式|时间线|年表|大事记|大纲|剧情|主线|支线|说明|指南|总览|目录|词条|术语|百科|状态栏|提示词|风格|文风|禁忌|前言|后记|附注|总结|摘要)/i;
  const WB_EXPLICIT_CHAR_TITLE_RE = /(?:角色|人物|NPC|主角|配角|女主|男主|攻略|同伴|队友|导师|反派|登场)/i;
  const WB_CHAR_CONTENT_CUE_RE = /(?:(?:性别|年龄|身高|生日|外貌|长相|性格|身份|职业|口癖|语气|称呼|喜好|厌恶|人际|关系|履历|羁绊|所属|血型|声优)\s*[:：]|(?:少年|少女|男子|女子|青年|女孩|男孩|女人|男人|女性|男性)|[他她](?:的|是|有|会|在|常|喜欢|讨厌))/;
  const WB_GENERIC_SEGMENT_STOP = [
    '火影人物', '主要角色', '次要角色', '登场人物', '登场角色', '人物设定', '角色设定',
    '角色档案', '角色资料', '人物资料', '人物档案', '人物卡', '角色卡', '人物介绍', '角色介绍',
    '男主', '女主', '主角', '配角', '反派', '路人', 'NPC', 'npc', '同伴', '队友', '老师', '导师',
    '设定', '资料', '档案', '简介', '背景', '世界', '系统', '规则', '剧情', '开场', '状态', '备注',
    '攻略对象', '可攻略', '主要人物', '次要人物', '核心角色', '配角档案'
  ];

  function _isPlausibleLooseCharName(seg) {
    let v = String(seg || '').trim();
    if (!v) return '';
    v = v.replace(/^[【\[（(「『《<]+/, '').replace(/[】\]）)」』》>]+$/, '').trim();
    if (v.length < 2 || v.length > 16) return '';
    if (BOOTSTRAP_NAME_STOP.indexOf(v) >= 0) return '';
    if (isPlaceholderCharName(v)) return '';
    if (WB_GENERIC_SEGMENT_STOP.indexOf(v) >= 0) return '';
    if (typeof WB_NAME_STOP !== 'undefined' && WB_NAME_STOP.indexOf(v) >= 0) return '';
    if (/[0-9０-９。！？!?；;=＝]/.test(v)) return '';
    if (WB_NON_CHAR_TITLE_RE.test(v)) return '';
    if (/[的了是在和与及或之们个位名号岁年月日时分秒术村国城镇街馆殿宫楼阁山谷林海河湖岛院社会团队部组堂派教盟族榜表录册志图谱篇章卷]$/.test(v)) return '';
    if (!/^[\u4e00-\u9fa5\u3040-\u30ffA-Za-z·・\s\-']{2,16}$/.test(v)) return '';
    return v;
  }

  function _extractLooseCharNameFromEntry(entry) {
    if (!entry || typeof entry !== 'object') return '';
    const title = String(entry.title || entry.comment || entry.name || '').trim();
    const content = String(entry.content || entry.value || '');
    const keys = Array.isArray(entry.keys) ? entry.keys : (Array.isArray(entry.key) ? entry.key : []);

    /* 排除系统/月相内置条目 */
    if (/^\[(?:Mode-|Initvar|Timeline|WorldTimeline)/i.test(title)) return '';
    if (/^(?:MoonPhase|月相|Doki|Galgame)/i.test(title)) return '';

    const explicitChar = WB_EXPLICIT_CHAR_TITLE_RE.test(title);
    if (!explicitChar && WB_NON_CHAR_TITLE_RE.test(title)) return '';
    const hasCharCue = explicitChar || WB_CHAR_CONTENT_CUE_RE.test(content.slice(0, 900));
    if (!hasCharCue) return '';

    /* 拆标题各段 + 关键词，优先取标题里的正式全名（支持「火影人物-宇智波佐助」「【角色】旗木卡卡西」等） */
    const strippedTitle = title.replace(/^[【\[（(「『]\s*(?:角色|人物|NPC|主角|配角|女主|男主|攻略|主要|次要)\s*[】\]）)」』]\s*/i, '').trim();
    const rawSegs = strippedTitle.split(/[\-—–_:：|｜/\\【】\[\]（）()「」『』《》,，、~～]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    const titleCands = [];
    for (let i = 0; i < rawSegs.length; i++) {
      const ok = _isPlausibleLooseCharName(rawSegs[i]);
      if (ok && titleCands.indexOf(ok) < 0) titleCands.push(ok);
    }
    const keyCands = [];
    for (let i = 0; i < keys.length; i++) {
      const ok = _isPlausibleLooseCharName(keys[i]);
      if (ok && keyCands.indexOf(ok) < 0) keyCands.push(ok);
    }

    const scoreCand = function (cand, fromTitle) {
      let sc = fromTitle ? 10 : 4;
      if (content && content.indexOf(cand) >= 0) sc += 6;
      if (keys.some(function (k) { return k && (k === cand || cand.indexOf(k) >= 0 || k.indexOf(cand) >= 0); })) sc += 4;
      /* 优先选全名（如「宇智波佐助」优于简称「佐助」） */
      sc += Math.min(6, cand.length);
      return sc;
    };

    const pool = [];
    titleCands.forEach(function (c) { pool.push({ name: c, score: scoreCand(c, true) }); });
    if (!pool.length) {
      keyCands.forEach(function (c) {
        if (explicitChar || (content && content.indexOf(c) >= 0)) {
          pool.push({ name: c, score: scoreCand(c, false) });
        }
      });
    }
    if (!pool.length) return '';
    pool.sort(function (a, b) { return b.score - a.score; });
    const best = pool[0].name;
    try { if (typeof isMoonCharBlocked === 'function' && isMoonCharBlocked(best)) return ''; } catch (e) {}
    return best;
  }

  function extractCharNamesFromActivatedWorldbooks(recentText) {
    const out = [];
    const text = String(recentText || '');
    const activeSnaps = (mainWin && Array.isArray(mainWin.__moonActivatedWorldEntries)) ? mainWin.__moonActivatedWorldEntries : [];
    for (let i = 0; i < activeSnaps.length; i++) {
      const ae = activeSnaps[i];
      if (!ae || typeof ae !== 'object') continue;
      const candName = _extractLooseCharNameFromEntry(ae);
      if (!candName) continue;
      const keys = Array.isArray(ae.keys) ? ae.keys : (Array.isArray(ae.key) ? ae.key : []);
      const isConstant = ae.constant === true;
      if (isConstant) {
        /* 蓝灯常驻条目：必须在本轮/最近对话里真实提到正名或关键词，避免不在场人物被拉进档 */
        const hitText = !!text && (text.indexOf(candName) >= 0 || keys.some(function (k) { return k && k.length >= 2 && text.indexOf(k) >= 0; }));
        if (!hitText) continue;
      }
      /* 绿灯关键词条目：酒馆既然本轮激活了它，反向即说明该人物已经出场/触发，直接收进名单 */
      if (out.indexOf(candName) < 0) out.push(candName);
    }
    return out;
  }

  function _collectRecentChatTextForBootstrap(latestText, includeOpening) {
    const parts = [];
    if (latestText) parts.push(String(latestText));
    try {
      const ctx = getSTCtx();
      if (ctx && Array.isArray(ctx.chat)) {
        for (let i = ctx.chat.length - 1; i >= Math.max(0, ctx.chat.length - 4); i--) {
          const m = ctx.chat[i];
          if (m && !m.is_system && typeof m.mes === 'string' && m.mes) parts.push(m.mes);
        }
      }
      if (includeOpening && ctx && ctx.characters && ctx.characterId != null) {
        const ch = ctx.characters[ctx.characterId];
        if (ch && ch.first_mes) parts.push(String(ch.first_mes));
      }
    } catch (e) {}
    return parts.join('\n');
  }

  /* 需要建档的角色名单：单人卡用卡名，多人卡用最近正文里点到名的人 + 已激活世界书角色条目 */
  function resolveBootstrapNames(tableEmpty) {
    const out = [];
    const push = function (n) {
      const v = String(n == null ? '' : n).trim();
      if (!v || v.length > 20) return;
      if (isPlaceholderCharName(v)) return;
      try { if (typeof isMoonCharBlocked === 'function' && isMoonCharBlocked(v)) return; } catch (e) {}
      if (out.indexOf(v) >= 0) return;
      out.push(v);
    };
    const mode = getCardMode();
    const latestTagMsg = getLatestAiMessage();
    const latestText = latestTagMsg ? String(latestTagMsg.msg.mes || '') : '';
    const recentText = _collectRecentChatTextForBootstrap(latestText, tableEmpty);
    if (!tableEmpty) {
      collectNamedCharsFromMessage(latestText).forEach(push);
      extractCharNamesFromActivatedWorldbooks(recentText).forEach(push);
      return out;
    }
    if (mode !== 'multi') {
      const cardName = getAutoBootstrapCardName();
      if (cardName) push(cardName);
      return out;
    }
    collectNamedCharsFromMessage(latestText).forEach(push);
    extractCharNamesFromActivatedWorldbooks(recentText).forEach(push);
    if (!out.length) guessSpeakerNames(latestText).forEach(push);
    if (!out.length && typeof wbCharacterCandidates === 'function') {
      try { wbCharacterCandidates().forEach(function (c) { push(c && c.name); }); } catch (e) {}
    }
    return out;
  }

  /* 挂起新登场角色建档：与开局自动建档共用同一份挂起状态和提示词 */
  function armBootstrapNewcomers(newNames) {
    try {
      if (getSettings().autoBootstrap === false) return false;
      const clean = (Array.isArray(newNames) ? newNames : []).map(function (n) { return String(n || '').trim(); }).filter(function (n) {
        return !!n && !isPlaceholderCharName(n);
      });
      if (!clean.length) return false;
      const st = readBootstrapState();
      const merged = st.pending && Array.isArray(st.names) ? st.names.slice() : [];
      clean.forEach(function (n) { if (merged.indexOf(n) < 0) merged.push(n); });
      writeBootstrapState({ pending: true, names: merged, rounds: st.pending ? st.rounds : 0, at: st.at || Date.now(), mode: 'newcomer' });
      try { console.log('[月相] 已经挂起新登场角色建档，下轮复用开局建档提示词：' + merged.join('、')); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }

  /* 什么时候该挂起建档：开着自动建档、表里还没有真档案、且不在 pending。
     chat-open 时调用一次，生成前的注入里再兜一次 —— 这样玩家发出的第一句
     就带着建档指令，第一条回复里就有档案。 */
  function armBootstrapIfNeeded(reason) {
    try {
      if (getSettings().autoBootstrap === false) return false;
      const data = readMvuLatest();
      const statData = data && data.stat_data;
      if (!statData) return false;
      const st = readBootstrapState();
      if (st.pending) return true;
      const tableEmpty = isCharsTableEmpty(statData.角色);
      if (!tableEmpty) return false;
      /* 开局建档现在默认走 A0d 的三段式（分类 → 认人 → 建档）。
         只要新流程拥有这条空表聊天（包括还在等玩家第一句话），这里就不再挂起注入式，
         避免两套同时向主 API 要档案，或在玩家开口前先写一份预设档案。 */
      if (typeof autoWbBlockingInject === 'function' && autoWbBlockingInject()) return false;
      /* 已经建过档的聊天不再重复挂起：MIGRATED_FLAG 一旦为真，说明上一轮走过的流程 */
      if (statData[MIGRATED_FLAG] === true && Number((statData.世界 || {})._回合) > 0) return false;
      const names = resolveBootstrapNames(true);
      if (!names.length) return false;
      writeBootstrapState({ pending: true, names: names, rounds: 0, at: Date.now() });
      try { console.log('[月相] 已经挂起开局建档，等待主 AI 在回复里输出档案：' + names.join('、')); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }

  /* 每一轮生成前常驻注入（只要开启「自动建档」）：
     - 若本轮有待建档名单（开局或队列补齐）：要求本轮必须按六步核验完成建档；
     - 若暂无待建档名单（常规回合）：让正文 AI 每轮先做「第 0 步新人物检测」——
       没有新人物登场就直接跳过不写 建档=；有新人物登场则当轮立刻按同一套六步核验正式建档。 */
  function injectBootstrapPrompt() {
    const key = PROMPT_KEY + '_bootstrap';
    try {
      if (getSettings().autoBootstrap === false) { callSetPrompt(key, '', 0, 1, false); return false; }
      /* 新流程（A0d）在跑或即将跑：这一段旧建档指令先撤掉 */
      if (typeof autoWbBlockingInject === 'function' && autoWbBlockingInject()) { callSetPrompt(key, '', 0, 1, false); return false; }
      armBootstrapIfNeeded('inject');
      const st = readBootstrapState();
      const pendingNames = st.pending ? st.names.filter(Boolean) : [];
      const existingDone = [];
      try {
        const d = readMvuLatest();
        const cs = (d && d.stat_data && d.stat_data.角色) || {};
        Object.keys(cs).forEach(function (k) {
          const c = cs[k];
          if (c && !isCharSkeleton(c) && !(c._quota && c._quota._开局待判定 === true)) {
            existingDone.push(k);
          }
        });
      } catch (e) {}
      let blockedNames = [];
      try { if (typeof moonBlockedNames === 'function') blockedNames = moonBlockedNames(); } catch (e) {}
      const hasPending = pendingNames.length > 0;
      const sampleName = pendingNames[0] || '新角色名';
      const multi = getCardMode() === 'multi' || pendingNames.length > 1;

      const lines = [];
      lines.push('═══════════════════════════════════');
      if (hasPending) {
        if (existingDone.length > 0) {
          lines.push('【月相系统 · 新登场人物检测与正式建档核验（本轮有待建档角色，必须执行）】');
        } else {
          lines.push('【月相系统 · 开局正式建档核验（本轮必须执行）】');
        }
        lines.push('★ 本轮待建档角色：' + pendingNames.join('、') + (multi ? '（每人一段，已建档老角色不要再写 建档=）' : '') + '。');
        if (existingDone.length > 0) {
          lines.push('· 当前已建档角色（勿重复建档）：' + existingDone.join('、') + '。');
        }
        lines.push('· 若本轮剧情里同时还有其他新登场的有名字互动角色未在已建档名单中，一并按下方规则建档；没有则只建上述角色。');
      } else {
        lines.push('【月相系统 · 新登场人物检测与正式建档核验（每轮先检后定）】');
        lines.push('· 当前已建档角色（勿重复建档）：' + (existingDone.length ? existingDone.join('、') : '（暂无）') + '。');
        if (blockedNames.length) {
          lines.push('· 玩家已永久排除（绝对不建档）：' + blockedNames.join('、') + '。');
        }
        lines.push('【第 0 步 · 先判本轮有没有新人物登场】');
        lines.push('先检查你本轮要写的剧情里，有没有尚未在上方「已建档角色」名单中、且有正式名字并真实参与互动的新角色登场（无名路人/群演/仅口头提及未出场的不算）：');
        lines.push('· 若本轮没有新人物登场（全都是已建档老角色）→ 直接跳过下面全部建档步骤，不要输出任何 建档= 行！');
        lines.push('· 若本轮确实有新人物登场 → 当轮立刻在内部走完下面六步核验，再在末尾 [MoonPhase] 块里为该新角色输出 建档= 行。');
      }
      lines.push('');
      lines.push('【核心铁律 · 因果顺序不可倒置】');
      lines.push('先核查事实 → 剥离性格与单次情绪干扰 → 先定关系档位 → 通过终检闸门 → 最后落笔初始数字。');
      lines.push('严禁先拍高分再倒推理由；所有推理核验只在你内部完成，绝不把步骤、分析或分数写进剧情正文，也不为建档改剧情。');
      lines.push('');
      lines.push('【第一步 · 证据分层（只能依据已经发生的事实）】');
      lines.push('按优先级取证：玩家人设（persona） > 本轮已激活世界书 > 角色卡与开场白 > 当前已有对话。');
      lines.push('· 角色卡里的后期感情线、潜在理想型、尚未发生的剧情一律不计入当前起点，也不得提前流露。');
      lines.push('');
      lines.push('【第二步 · 共处史与熟悉度核查】');
      lines.push('逐个核问：在当前这一幕之前，该角色与玩家是否真实相识？共处多久？有哪些可引原文的共同经历？引不出原文依据的一律按「此前互不相识 / 初次见面」算，不得脑补旧交或默认挑最暧昧解释。');
      lines.push('');
      lines.push('【第三步 · 剥离干扰项（把性格与关系积累拆开算）】');
      lines.push('· 性格不等于好感：热情、温柔、开朗、纵容、礼貌、缺爱、嘴硬心软只决定说话方式与当下反应，不等于深厚羁绊。');
      lines.push('· 单次事件不等于长期信任：初见时的解围、帮忙、夸奖、外貌有吸引力只带来短暂感激或好奇，不能跳过相处积累直接跳成朋友/亲友/恋人。证据不足永远往低档收。');
      lines.push('');
      lines.push('【第四步 · 先定关系档，再给初始数值（档内保守浮动）】');
      lines.push('· 此前互不相识 / 初次见面（哪怕刚救场、帮忙、一见钟情、嘴硬心软）→ 好感度 0~5（极限不超 10，陌生人档；绝不可因单次解围给 30/50+）。');
      lines.push('· 泛泛之交（同学、同事、邻居、常客，无深交事件）→ 10~30，按熟悉度取低；超 30 须引原文。');
      lines.push('· 相处数月至三年，有明确共同经历与互信事实 → 25~45。');
      lines.push('· 相处三年以上（青梅竹马、长期搭档、旧日羁绊，须引原文）→ 50~70。');
      lines.push('· 长期亲密关系（血亲/从小一起长大/十年以上挚友/恋人夫妻，须引原文）→ 60 以上（65~85）。');
      lines.push('· 明确冲突、敌意、背叛、血债或决裂（须引原文）→ 负值（轻度反感 -25~-5，深仇决裂 -60~-30）。');
      lines.push('· 肉体值独立核算：只按原文已明确写出的身体亲密/色欲事实给，未发生或初见一律 0。');
      lines.push('');
      lines.push('【第五步 · 出数前终检（命中任一条，必须打回下调重判）】');
      lines.push('① 把「刚帮过一次忙 / 颜值高 / 角色本性热情或缺爱」拿掉后，两人实际相识多久？若只是刚认识，好感度必须拉回 0~5（不超 10）。');
      lines.push('② 依据里是否混入了「以后会爱上 / 第一个站出来所以直接算亲友」这类跳级推演？若是，重算。');
      lines.push('③ 是否先想好高分再凑深情理由？若是，推翻重判。');
      lines.push('④ 情绪与心声是否贴合刚定下的初始档位与人物本来口吻，没提前写出久处才有的熟稔或深情？');
      lines.push('');
      lines.push('【第六步 · 静默输出格式（仅需要建档的角色才写 建档=）】正文末尾统一放进 [MoonPhase]...[/MoonPhase]（不要用尖括号、不要放进代码块）：');
      lines.push('[MoonPhase]');
      lines.push('[角色|' + sampleName + ']');
      lines.push('建档=3|0|仅初见，无相处史');
      lines.push('在场=是');
      lines.push('情绪=😐');
      lines.push('心声=这人刚才那句话有点意思。');
      lines.push('[/MoonPhase]');
      lines.push('（也兼容单行格式：[建档|角色名|好感度|肉体值|情绪|心声|依据]）');
      lines.push('· 角色名用本名，禁用「角色名称」「角色1」等占位词；玩家 / {{user}} 不建档；情绪单 emoji，心声 15~30 字，依据 ≤40 字。');
      lines.push('· 脚本会自动收走并渲染到状态卡，玩家看不到，不要写进叙事正文，也不要复述数值。');
      callSetPrompt(key, lines.join('\n'), 0, 1, false);
      return true;
    } catch (e) {
      try { callSetPrompt(key, '', 0, 1, false); } catch (e2) {}
      return false;
    }
  }

  /* 收主 AI 写出来的 [建档|…]：建/填档 + 从正文删掉 + 解除挂起。
     数值在这一步落定，之后一律由判定标签推进，不再走初见骰。 */
  async function applyBootstrapTagsFromLatest() {
    try {
      if (typeof extractAllBootstrapTags !== 'function') return 0;
      const found = getLatestAiMessage();
      if (!found || !found.msg || typeof found.msg.mes !== 'string') return 0;
      const raw = String(found.msg.mes);
      const hasMoonBoot = (typeof parseMoonPhaseBlocks === 'function') && parseMoonPhaseBlocks(raw).bootstraps.length > 0;
      if (!hasMoonBoot && !/建档\s*[|｜\u4e28\u2223]/.test(raw)) return 0;
      const tags = extractAllBootstrapTags(raw);
      if (!tags.length) return 0;

      const data = readMvuLatest();
      const statData = data && data.stat_data;
      if (!statData) return 0;
      if (!statData.角色 || typeof statData.角色 !== 'object') statData.角色 = {};
      const now = String((statData.世界 && statData.世界.时间) || '2000年01月01日 · 星期六 · 00:00');
      const fresh = buildAutoBootstrapEntry(now);
      const hadCharsBefore = !isCharsTableEmpty(statData.角色);
      const made = [];
      for (let i = 0; i < tags.length; i++) {
        const t = tags[i];
        if (!t || !t.charName) continue;
        if (isPlaceholderCharName(t.charName)) continue;
        const n = ((typeof _findCharKey === 'function') ? (_findCharKey(statData.角色, t.charName) || t.charName) : t.charName);
        /* 玩家勾过「永久不再建档」的人，直接跳过 */
        try { if (typeof isMoonCharBlocked === 'function' && isMoonCharBlocked(n)) continue; } catch (e) {}
        let entry = statData.角色[n];
        /* 防覆盖保护：已经正式建好档案的角色（既非空骨架、也不处于「待主 AI 建档」状态），
           绝不允许后续某轮的误写 建档= 覆盖掉已有好感度与肉体值。 */
        if (entry && typeof entry === 'object' && !isCharSkeleton(entry) && !(entry._quota && entry._quota._开局待判定 === true)) {
          try { console.log('[月相] 跳过已建档角色的重复建档标签：' + n); } catch (e) {}
          continue;
        }
        if (!entry || typeof entry !== 'object') {
          entry = JSON.parse(JSON.stringify(fresh));
          if (hadCharsBefore) entry.重要度 = '次要';
          statData.角色[n] = entry;
        } else if (isCharSkeleton(entry)) {
          entry = fillSkeletonEntry(entry, fresh);
          statData.角色[n] = entry;
        }
        entry.在场 = true;
        entry.好感度 = clampAffection(t.E);
        entry.阶段值 = getRStageFromE(entry.好感度).r;
        entry.肉体值 = Math.max(0, Math.min(100, Number(t.P) || 0));
        if (t.emoji) entry.情绪 = String(t.emoji).slice(0, 8);
        if (t.voice) entry.心声 = String(t.voice).slice(0, 60);
        if (!entry._quota || typeof entry._quota !== 'object') entry._quota = {};
        entry._quota._firstMeetDone = true;
        entry._quota._初见待结算 = false;
        entry._quota._开局待判定 = false;
        entry._quota._autoBootstrapped = true;
        entry._quota._开局来源 = '主 AI 建档';
        entry._quota._开局依据 = String(t.basis || '').slice(0, 80);
        made.push(n);
      }
      if (!made.length) return 0;

      /* 从正文里删掉：这些行只给脚本看 */
      let cleaned = raw.replace(new RegExp(BOOTSTRAP_TAG_GLOBAL_RE.source, 'gi'), '');
      cleaned = cleaned.replace(/<p>\s*<\/p>/gi, '').replace(/\n{3,}/g, '\n\n').replace(/[ \t]+$/gm, '').trim();
      found.msg.mes = cleaned;

      /* 迁移标记必须写在落盘之前：写在 writeMvuLatest 之后等于只改了内存，
         下次读回来还是旧值，于是「已经建过档」的判断一直为假。 */
      statData[MIGRATED_FLAG] = true;
      const ok = await writeMvuLatest(statData);
      if (!ok) return made.length;
      /* 只解掉「这一轮真的建好了」的人：多人卡一次要给四五个角色写档案，
         模型漏写一两个很常见。以前收到任意一条就整体解除挂起，
         剩下的角色就再也不会被提醒了 —— 名单要按剩余的重写，下一轮继续追。 */
      try {
        const st = readBootstrapState();
        const stillMissing = st.names.filter(function (n) {
          const hit = (typeof _findCharKey === 'function') ? _findCharKey(statData.角色, n) : '';
          if (!hit) return true;
          const ch = statData.角色[hit];
          return !ch || isCharSkeleton(ch) || (ch._quota && ch._quota._开局待判定 === true);
        });
        if (stillMissing.length) {
          writeBootstrapState({ pending: true, names: stillMissing, rounds: st.rounds, at: st.at || Date.now() });
        } else {
          clearBootstrapPending();
        }
      } catch (e) { clearBootstrapPending(); }
      try { toast('开局档案已建立：' + made.map(function (n) { return n + ' ' + formatEShow(statData.角色[n].好感度); }).join('、'), 'success'); } catch (e) {}
      try { console.log('[月相] 主 AI 建档：' + made.join('、')); } catch (e) {}
      return made.length;
    } catch (e) { return 0; }
  }

  /* 每轮回复后调一次：收到档案就收尾；没收到就记一轮，够了就回落 */
  async function tickBootstrapAfterReply() {
    let got = 0;
    try { got = await applyBootstrapTagsFromLatest(); } catch (e) { got = 0; }
    if (got > 0) return got;
    const st = readBootstrapState();
    if (!st.pending) return 0;
    writeBootstrapState({ pending: true, names: st.names, rounds: st.rounds + 1, at: st.at || Date.now() });
    try { await bootstrapFallbackIfStuck(); } catch (e) {}
    return 0;
  }

  /* 挂起太久没等到档案：回落到「0 值骨架 + 初见骰（封顶 8）」，别让玩家一直空着 */
  async function bootstrapFallbackIfStuck() {
    const st = readBootstrapState();
    if (!st.pending) return false;
    if (st.rounds < BOOTSTRAP_MAX_ROUNDS) return false;
    const pendingNames = (st.names || []).slice();
    clearBootstrapPending();
    try {
      const data = readMvuLatest();
      const sd = data && data.stat_data;
      if (sd && sd.角色 && pendingNames.length) {
        let touched = false;
        for (let i = 0; i < pendingNames.length; i++) {
          const k = (typeof _findCharKey === 'function') ? (_findCharKey(sd.角色, pendingNames[i]) || pendingNames[i]) : pendingNames[i];
          const ch = sd.角色[k];
          if (ch && ch._quota && ch._quota._开局待判定 === true) {
            ch._quota._开局待判定 = false;
            ch._quota._开局来源 = '超时兜底';
            touched = true;
          }
        }
        if (touched) await writeMvuLatest(sd);
      }
    } catch (e) {}
    try { await autoBootstrapCharacter('fallback'); } catch (e) {}
    return true;
  }

  function buildAutoBootstrapEntry(worldTime) {
    const now = String(worldTime || '2000年01月01日 · 星期六 · 00:00');
    const stage = getRStageFromE(0);
    return {
      语言: '日语', 英文名: '', 签名: '', 性别: '男', user爱称: '', 对玩家称呼: '',
      好感度: 0, 肉体值: 0, 阶段值: stage.r, 嫉妒值: 0,
      情绪: '😐', 心声: '……', 在场: true, 重要度: '主要',
      _invidia: { 重力等级: '', 骰子判定阈值: 0, 每日衰减基数: 0, 欲望每回合回落: 0.1, 嫉妒每回合回落: 0.5, 大失败反噬值: 0, 主动互动阈值: 30 },
      _lastRoll: { 事件类型: '', 方向: '', 主维度: '', 基础值: 0 },
      _quota: {
        好感度周上限已用: 0, 周上限起始: now, R阶段门: false,
        下次暗掷: now, 玩家本周已掷: false, 玩家冷却至: now,
        表白期排除: false, 表白期排除理由: '', 对用户特殊状态: '',
        表白期已通过: false, 表白期冷却至: '',
        自适应开局已完成: false,
        _autoBootstrapped: true, _autoBootstrapAt: now,
        _playerConfession: false, _firstMeetDone: false,
        /* 刚建出来的档还没吃过初见骰。标记挂在这里，建档当场就会结算一次；
           万一那次写入失败或人还没到场，下一轮点名时还能补上，不会永久错过。 */
        _初见待结算: true,
        _eventState: { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 },
        _timelineCompleted: [],
        _debuff: { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' }
      }
    };
  }

  // 世界书/别的插件可能已经塞了半截骨架，保留它有的字段，只补缺的
  function fillSkeletonEntry(target, fresh) {
    for (const k in fresh) {
      if (k === '_quota') {
        if (!target._quota || typeof target._quota !== 'object') target._quota = {};
        for (const qk in fresh._quota) {
          if (target._quota[qk] === undefined) target._quota[qk] = fresh._quota[qk];
        }
        continue;
      }
      if (target[k] === undefined) target[k] = fresh[k];
    }
    return target;
  }

  /* reason: 'first-reply'（对面第一次回复后触发）| 'chat-open'（打开已有聊天时补建） */
  async function autoBootstrapCharacter(reason) {
    try {
      if (isAdaptiveFlowRunning) {
        // 弹窗还开着就别抢；已经被关掉却忘了复位的话，这里顺手复位
        if (mainDoc.getElementById('moon-modal-mask')) return null;
        isAdaptiveFlowRunning = false;
      }
      if (getSettings().autoBootstrap === false) return null;
      /* 开局建档交给 A0d 的三段式：这里让路，避免和它抢同一份空表 */
      if (typeof autoWbBlockingInject === 'function' && autoWbBlockingInject()) return null;
      if (countAiReplies() < AUTO_BOOTSTRAP_MIN_REPLIES) return null;
      try { if (getStorage() && getStorage().getItem(PENDING_MIGRATION_KEY)) return null; } catch (e) {}

      const data = readMvuLatest();
      if (!data || !data.stat_data) return null;
      const statData = data.stat_data;
      /* 老存档里如果已经躺着「角色名称」这种占位键，先改回卡名 ——
         否则状态栏会一直顶着四个占位大字，而且好感度记在一个不存在的人头上。 */
      try {
        const repaired = repairPlaceholderCharKeys(statData);
        if (repaired) {
          await writeMvuLatest(statData);
          try { console.log('[月相] 已把占位角色键改回真名：' + repaired + ' 个'); } catch (e) {}
        }
      } catch (e) {}
      const tableEmpty = isCharsTableEmpty(statData.角色);

      const mode = getCardMode();
      const names = [];
      const cardName = getAutoBootstrapCardName();
      const latestTagMsg = getLatestAiMessage();
      const latestText = latestTagMsg ? String(latestTagMsg.msg.mes || '') : '';
      const recentText = _collectRecentChatTextForBootstrap(latestText, tableEmpty);
      const named = collectNamedCharsFromMessage(latestText);
      /* 反向宽松建档：先扫描本轮被酒馆激活的世界书角色条目（绿灯激活即入场，蓝灯常驻须提及），
         再补扫全部启用世界书候选，确保无论开局还是中途新登场都能自动入档并复用正式建档提示词。 */
      if (mode === 'multi' || !tableEmpty) {
        try {
          const activeNames = extractCharNamesFromActivatedWorldbooks(recentText);
          for (let ai = 0; ai < activeNames.length; ai++) {
            if (named.indexOf(activeNames[ai]) < 0) named.push(activeNames[ai]);
          }
        } catch (e) {}
      }
      if (mode === 'multi' && typeof wbCharacterCandidates === 'function') {
        try {
          const wbCands = wbCharacterCandidates();
          for (let wi = 0; wi < wbCands.length; wi++) {
            const c = wbCands[wi];
            const nm = c && c.name;
            if (!nm) continue;
            const hitName = recentText.indexOf(nm) >= 0;
            const hitKey = !hitName && Array.isArray(c.keys) && c.keys.some(function (k) { return k && k.length >= 2 && recentText.indexOf(k) >= 0; });
            if ((hitName || hitKey) && named.indexOf(nm) < 0) named.push(nm);
          }
        } catch (e) {}
      }
      const pushName = function(n) {
        const v = String(n || '').trim();
        if (!v) return;
        if (isPlaceholderCharName(v)) return;
        /* 玩家勾过「永久不再建档」的人，无论从哪条路进来都不建 */
        try { if (typeof isMoonCharBlocked === 'function' && isMoonCharBlocked(v)) return; } catch (e) {}
        if (names.indexOf(v) < 0) names.push(v);
      };
      if (!tableEmpty) {
        /* 已经有真档案：这一轮只补「新出场的人」。
           以前这里直接 return，换场景/加了新角色也永远进不了档，
           玩家看到的就是「只会更新数值，不会更新角色」。 */
        named.forEach(pushName);
        if (!names.length) return null;
      } else if (mode !== 'multi') {
        if (!cardName) return null;
        pushName(cardName);
      } else {
        /* 多人卡：只认标签 / 后台变量里点过名的；这一轮还没写名字时，
           退一步看对白格式里的说话人。卡名在多人卡上通常是剧本名而不是角色，
           宁可不建，也不往档案里塞一个假人。 */
        named.forEach(pushName);
        if (!names.length) guessSpeakerNames(latestText).slice(0, 3).forEach(pushName);
      }
      if (!names.length) {
        /* 多人卡空表、这一轮谁都没点到名：不能瞎建，但也不能让玩家一直找不到入口。
           每个聊天只提示一次，点面板里的「世界书建档」就能挑人。 */
        if (mode === 'multi' && tableEmpty) {
          try {
            const hintKey = 'moon_multi_bootstrap_hint_v1';
            if (readChatFeatureValue(hintKey, false) !== true) {
              writeChatFeatureValue(hintKey, true);
              toast('多人卡：面板 → 开局适配 → 📖 世界书建档，先挑要建档的角色', 'info');
            }
          } catch (e) {}
        }
        return null;
      }

      let cardFirstMes = '';
      try {
        const ctx = getSTCtx();
        const c = ctx && ctx.characters && ctx.characterId != null ? ctx.characters[ctx.characterId] : null;
        if (c) cardFirstMes = String(c.first_mes || '');
      } catch (e) {}

      const world = statData.世界 || (statData.世界 = {});
      const existingTime = String(world.时间 || '');
      // 世界已经在走（有回合 / 有天数 / 上次推进时间和当前时间不一致）时，不能再用正文去重猜，
      // 否则会把已经正确的时间覆盖掉，还会让当轮时钟被重复推进一次。
      const alreadyRunning = Number(world._回合) > 0 || Number(world._内部流逝天数) > 0
        || (!!existingTime && !!world._上次推进时间 && world._上次推进时间 !== existingTime);
      const hadRealTime = alreadyRunning || (!!existingTime && existingTime.indexOf('2000年01月01日') !== 0);
      const guessed = guessOpeningWorldTime([latestText, cardFirstMes]);
      const now = hadRealTime ? existingTime : (guessed || existingTime || '2000年01月01日 · 星期六 · 00:00');
      if (!hadRealTime) {
        world.时间 = now;
        // 原来的默认时间没意义，用新起点重置；已有真实时间就别动
        world._上次推进时间 = now;
        // 起点是从正文猜到的，说明这一轮的时间已由正文给定，时钟不要再叠加默认步长
        if (guessed) world._时钟已由正文确定 = true;
      }
      if (world._内部流逝天数 === undefined || !isFinite(Number(world._内部流逝天数))) world._内部流逝天数 = 0;
      if (!statData.角色 || typeof statData.角色 !== 'object') statData.角色 = {};

      /* ── 开局建档的口径（v5.21.5 改）─────────────────────────────
         检测到没有档案时，不另开一次模型调用，而是挂起一份「待建档」状态：
         下一轮生成前把建档指令注进当前 prompt，由正在写正文的主 API
         在回复里一并输出 [建档|…]；applyBootstrapTagsFromLatest 收到后建/填档。
         这里只建 0 值骨架（让状态卡有东西显示），并且不掷初见骰 ——
         否则陌生人又会被初见骰顶进「熟人」。 */
      let awaitingBootstrap = false;
      if (tableEmpty) {
        try { awaitingBootstrap = armBootstrapIfNeeded(reason === 'silent' ? 'silent' : reason); } catch (e) {}
      }

      const fresh = buildAutoBootstrapEntry(now);
      const made = [];
      for (let i = 0; i < names.length; i++) {
        const raw = names[i];
        if (!raw) continue;
        if (isPlaceholderCharName(raw)) continue;
        /* 先把 AI 写的名字对回档案里已有的键，别按字面新建一个人。
           档案是按卡名建的（「长谷川 茗」），AI 写的是剧情里的名字（「长谷川」/「长谷川茗」）——
           以前这里直接 statData.角色[n] 取不到就新建一份 0 值档案，于是同一个角色长出两个：
           好感度走模糊匹配记在老档上，心声 / 情绪 / 在场走 _findCharKey 精确优先记在重影上。
           玩家看到的就是「只有好感度在动，心声和阶段一直不动」。 */
        const n = ((typeof _findCharKey === 'function') ? (_findCharKey(statData.角色, raw) || raw) : raw);
        const exist = statData.角色[n];
        if (exist && !isCharSkeleton(exist)) continue;
        let entry;
        if (exist) {
          statData.角色[n] = fillSkeletonEntry(exist, fresh);
          entry = statData.角色[n];
        } else {
          entry = JSON.parse(JSON.stringify(fresh));
          /* 补录进来的新人先按「次要」算，免得抢了主攻略对象的戏；
             卡名本人和第一份档案仍然是「主要」。 */
          if (!tableEmpty && n !== cardName) entry.重要度 = '次要';
          statData.角色[n] = entry;
        }
        /* 开局首建或后期新登场角色：统一挂成「等主 AI 用同一套建档提示词写初始档案」，
           不靠随机初见骰乱定关系起点 —— 初始数值只认主 AI 写的那条 [建档|…]。 */
        if ((tableEmpty && awaitingBootstrap) || !tableEmpty) {
          if (!entry._quota || typeof entry._quota !== 'object') entry._quota = JSON.parse(JSON.stringify(fresh._quota));
          entry._quota._开局待判定 = true;
          entry._quota._初见待结算 = false;
          entry._quota._firstMeetDone = true;
          entry._quota._开局来源 = '待主 AI 建档';
        }
        made.push(n);
      }
      if (!made.length) return null;
      if (!tableEmpty) {
        try { awaitingBootstrap = armBootstrapNewcomers(made); } catch (e) {}
      }
      statData[MIGRATED_FLAG] = true;

      /* 先落盘，再结算初见。
         这里的第一个 await 决定了「自动建档」与后面「后台变量摄入」的先后：
         把结算放在写盘之前，会让出微任务，后台变量的写入先发生、再被这里的
         旧快照盖掉（心声会丢）。所以维持原来的写入时机，写完再补掷。 */
      const ok = await writeMvuLatest(statData);
      if (!ok) return null;

      /* ── 初见骰子：建档那一刻就掷，不等下一轮 AI 的标签 ──────────────
         以前建档只写一份 0 值骨架，把初见完全押给「下一轮 AI 会不会写
         [初见|…]」；模型忘了写、或者写了没过阈值，E 就一直停在 0，
         玩家体感就是「自动建档没启用初见骰子、从头开始一点点加」。
         现在建完档立刻结算：本轮 AI 恰好写了标签就用它的档位，没写就按中性掷，
         失败也有印象底分——建档完成的那一刻，人物就已经有起点。 */
      const firstMeetNotes = [];
      try {
        const after = readMvuLatest();
        const sd = after && after.stat_data;
        if (sd && sd.角色) {
          for (let i = 0; i < made.length; i++) {
            const n = made[i];
            const ch = sd.角色[n];
            if (!ch || !ch._quota || ch._quota._firstMeetDone === true) continue;
            /* 等着主 AI 写档案的那一批不掷：初始值由 [建档|…] 给 */
            if (ch._quota._开局待判定 === true) continue;
            try {
              const inv = await processFirstMeetForChar(n, ch, getCurrentMode(), {
                allowScriptRoll: true,
                force: true,
                worldTime: now,
                /* 开局首建封顶 8：初见骰大成功一次 +30 会把陌生人直接送进「熟人」档。
                   中途入场的新角色不封，照原规则走。 */
                cap: tableEmpty ? 8 : 0,
                source: tableEmpty ? '自动建档' : '新角色入档'
              });
              if (inv) firstMeetNotes.push(n + ' E' + (inv.delta >= 0 ? '+' : '') + inv.delta + '（' + inv.tier + '）');
            } catch (e) {}
          }
          if (firstMeetNotes.length) await writeMvuLatest(sd);
        }
      } catch (e) {}

      try { console.log('[月相] 自动建档：' + made.join('、') + (awaitingBootstrap ? ' / 等主 AI 写初始档案' : '') + (firstMeetNotes.length ? ' / 初见 ' + firstMeetNotes.join('、') : '')); } catch (e) {}
      if (reason !== 'silent') {
        const fmTxt = firstMeetNotes.length ? ' · 初见 ' + firstMeetNotes.join('、') : '';
        const waitTxt = awaitingBootstrap ? ' · 初始关系将由 AI 复用建档提示词在下一轮补齐' : '';
        toast(tableEmpty
          ? '已建好档案骨架' + waitTxt + fmTxt
          : '新登场角色已入档：' + made.join('、') + waitTxt + fmTxt, 'info');
      }
      try { refreshPanel(); } catch (e) {}
      /* 建档完成 → 扫一遍世界书看有没有现成的时间线。只在「这条聊天还一条都没有」
         时弹一次，扫出来的摆给玩家勾选，脚本不替他决定要不要用。 */
      try {
        if (reason !== 'silent' && typeof maybeAutoScanTimeline === 'function') {
          setTimeout(function() { try { maybeAutoScanTimeline(null); } catch (e) {} }, 1600);
        }
      } catch (e) {}
      return made;
    } catch (e) { return null; }
  }

  function showAdaptiveStartDialog(charName) {
    const savedPref = (function() { try { return mainWin.localStorage.getItem(ADAPT_MODEL_PREF_KEY) || ''; } catch (e) { return ''; } })();
    const cardMode = getCardMode(); const isMulti = cardMode === 'multi';
    const tipHtml = isMulti ? '<div style="margin-top:10px;color:#fbbf24;line-height:1.7;">· 这张卡有好几个人，AI 会把出过场的都认出来<br>· 已经聊过的，按聊过的内容算</div>' : '<div style="margin-top:10px;color:#fbbf24;line-height:1.7;">· AI 会读完聊天记录，估一个起始数值<br>· 刚开始的对话，就照开场白和角色卡算</div>';
    const html = '<div>这个对话还没有角色档案，现在给你建一份。</div>' + tipHtml +
      '<div style="margin-top:14px;font-size:11px;color:#94a3b8;margin-bottom:6px;">用哪个 AI 来读？（没填过 API 也没关系，点「开始」会弹出填写框）</div>' +
      '<div style="display:flex;gap:8px;">' +
      '<label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border-radius:4px;border:1px solid #a94d8b;background:#241025;cursor:pointer;"><input type="radio" name="moon-adapt-model" value="custom" ' + ((savedPref === 'custom' || savedPref === 'extra' || (!savedPref && hasValidCustomAIConfig())) ? 'checked' : '') + '><span style="font-size:12px;color:#ffc4e9;">🔑 我自己的 API' + (hasValidCustomAIConfig() ? '（已填好）' : '（要先填）') + '</span></label>' +
      '<label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border-radius:4px;border:1px solid rgba(148,163,184,0.25);cursor:pointer;"><input type="radio" name="moon-adapt-model" value="main" ' + ((savedPref === 'main' || (!savedPref && !hasValidCustomAIConfig())) ? 'checked' : '') + '><span style="font-size:12px;">🎭 就用酒馆现在这个 AI</span></label>' +
      '</div><label style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:11px;color:#94a3b8;cursor:pointer;"><input type="checkbox" id="moon-adapt-remember"> 记住我的选择</label>';
    showModalDialogCancelable('🌅 开始建角色档案', html,
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const sel = mask ? mask.querySelector('input[name="moon-adapt-model"]:checked') : null;
        const provider = sel ? sel.value : 'main';
        const rememberEl = mask ? mask.querySelector('#moon-adapt-remember') : null;
        if (rememberEl && rememberEl.checked) { try { mainWin.localStorage.setItem(ADAPT_MODEL_PREF_KEY, provider); } catch (e) {} }
        try { if (mask) mask.remove(); } catch (e) {}
        runAdaptiveFirstPass(charName, provider); isAdaptiveFlowRunning = false;
      },
      function() {
        if (getCardMode() !== 'multi' && charName && charName !== '(多人卡)') {
          const data = readMvuLatest();
          if (data && data.stat_data && data.stat_data.角色 && data.stat_data.角色[charName]) {
            const q = data.stat_data.角色[charName]._quota || {}; q.自适应开局已完成 = true;
            data.stat_data.角色[charName]._quota = q; writeMvuLatest(data.stat_data);
          }
        }
        toast('这次先不建，随时可以回来点「开局适配」', 'info'); isAdaptiveFlowRunning = false;
      },
      { confirmText: '开始', cancelText: '跳过' });
  }

  async function runAdaptiveFirstPass(charName, provider) {
    if (getCardMode() === 'multi') { await runMultiCardAdaptiveFirstPass(provider, ''); return; }
    const ctxData = collectOpeningContext(charName);
    const tpl = getPromptTemplates().opening;
    const vars = { playerName: ctxData.playerName, playerPersona: ctxData.playerPersona, charName: ctxData.charName, charDesc: ctxData.charDesc, charPersonality: ctxData.charPersonality, charScenario: ctxData.charScenario, charFirstMes: ctxData.charFirstMes, charCreatorNotes: ctxData.charCreatorNotes, chatHistory: ctxData.hasHistory ? ctxData.chatHistory : '(无对话历史)' };
    /* ── 两段式：先梳理人物设定，再判关系数值 ────────────────────────
       以前是一次把角色卡+人设+开场白全塞给模型让它直接给数，它给不出合理量级。
       现在第一段只做抽取（时间/地点/人物/关系要点），第二段才判数值。 */
    showLoadingDialog('正在梳理人物设定…');
    let summaryText = '';
    try {
      const SUM_SYS = '你是剧情资料的整理员。把给你的角色卡、用户人设、开场白拆成结构化摘要。只做抽取和归纳，不评价、不写数值、不编造没写的东西。没有的字段留空字符串。';
      const SUM_USER = '输出 JSON（不要任何别的文字）：\n{\n "时间": "当前剧情时间。用户人设/经历/背景里写了就以它为准；世界书时间线只能补充，不许覆盖",\n "地点": "从开场白里提取的具体地点",\n "人物": [{"名":"","身份":"","与对方关系":"","共处时长":"","依恋表现":"","身体边界":"","表达方式":""}],\n "关系要点": ["三到五条，只写事实"]\n}\n—— 原始资料 ——\n【角色卡】\n' + (ctxData.charDesc || '') + '\n【性格】' + (ctxData.charPersonality || '') + '\n【场景】' + (ctxData.charScenario || '') + '\n【用户人设】\n' + (ctxData.playerPersona || '') + '\n【开场白】\n' + (ctxData.charFirstMes || '');
      const sr = await callOpeningModel(provider, SUM_SYS, SUM_USER);
      summaryText = (typeof sr === 'string') ? sr : ((sr && (sr.content || sr.text)) || String(sr || ''));
    } catch (e) { summaryText = ''; }
      try { if (typeof applyBootstrapSummary === "function") applyBootstrapSummary(summaryText); } catch (e) {}
    if (summaryText) {
      vars.charDesc = '【摘要·请据此判断关系，不要再问别的】\n' + summaryText;
      vars.charFirstMes = '(见摘要)';
      vars.charScenario = '';
    }
    showLoadingDialog(summaryText ? '正在梳理人物关系中…' : (ctxData.hasHistory ? '正在通读对话历史...' : '正在根据开场白推断...'));
    let reply = '';
    try { reply = await callOpeningModel(provider, renderPromptTemplate(tpl.sys, vars), renderPromptTemplate(tpl.user, vars)); }
    catch (e) { closeLoadingDialog(); toast('调用模型失败：' + (e.message || e), 'warning'); return; }
    closeLoadingDialog();
    if (typeof reply !== 'string') reply = (reply && (reply.content || reply.text)) || String(reply);
    const parsed = extractJson(reply);
    if (!parsed) { showModalDialog('❌ 解析失败', '<div>模型未返回合法 JSON。</div>', null, { confirmText: '关闭' }); return; }
    openAdaptiveResultDialog(charName, provider, parsed);
  }

  function openAdaptiveResultDialog(charName, provider, initial) {
    const initE = roundCent(Number(initial.好感度) || 0); const initP = Number(initial.肉体值) || 0;
    const initI = Number(initial.嫉妒值) || 0; const initEmoji = String(initial.情绪 || '😐');
    const initVoice = String(initial.心声 || '……'); const initReason = String(initial.推断理由 || '');
    const initStage = getRStageFromE(initE);
    const html = '<div style="display:flex;flex-direction:column;gap:10px;">' +
      '<div><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">好感度（可改）</div><input id="moon-open-e" type="number" step="0.5" value="' + initE + '" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:13px;"></div>' +
      '<div><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">肉体值（可改）</div><input id="moon-open-p" type="number" step="0.5" value="' + initP + '" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:13px;"></div>' +
      '<div><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">阶段值（自动推导）</div><div id="moon-open-r" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.15);background:#171a22;font-size:12px;color:#a5f3fc;">' + initStage.r + ' · ' + initStage.name + '</div></div>' +
      '<div><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">I / emoji / 心声（只读）</div><div style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.15);background:#171a22;font-size:12px;color:#cbd5e1;">I' + initI + ' · ' + initEmoji + ' · ' + initVoice + '</div></div>' +
      (initReason ? '<div><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">AI 推断理由</div><div style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.15);background:#171a22;font-size:11px;color:#94a3b8;">' + initReason + '</div></div>' : '') + '</div>';
    showModalDialogCancelable('🌅 自适应开局 · 确认', html,
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const finalE = roundCent(Number(mask.querySelector('#moon-open-e').value) || 0); const finalP = Number(mask.querySelector('#moon-open-p').value) || 0;
        const finalStage = getRStageFromE(finalE); try { mask.remove(); } catch (e) {}
        applyAdaptiveOpening(charName, { e: finalE, p: finalP, r: finalStage.r, i: initI, emoji: initEmoji, voice: initVoice });
      },
      function() { toast('已取消', 'info'); },
      { confirmText: '确认并写入', cancelText: '取消',
        onOpen: function(mask) {
          const eInput = mask.querySelector('#moon-open-e'); const rDisplay = mask.querySelector('#moon-open-r');
          eInput.addEventListener('input', function() { const st = getRStageFromE(Number(eInput.value) || 0); rDisplay.textContent = st.r + ' · ' + st.name; });
        }
      });
  }

async function applyAdaptiveOpening(charName, values) {
    const data = readMvuLatest();
    if (!data || !data.stat_data || !data.stat_data.角色 || !data.stat_data.角色[charName]) {
      await forceBootstrapVariables(charName, values);
      return;
    }
    const ch = data.stat_data.角色[charName];
    ch.好感度 = clampAffection(values.e);
    ch.肉体值 = Math.max(0, Math.min(100, Number(values.p) || 0));
    ch.阶段值 = values.r;
    ch.嫉妒值 = Math.max(0, Math.min(100, Number(values.i) || 0));
    ch.情绪 = values.emoji;
    ch.心声 = values.voice;
    if (!ch._quota) ch._quota = {};
    ch._quota.自适应开局已完成 = true;
    /* AI 读完整段聊天后给出的 E，本身就是「初见 + 相处」累计的结果，
       再让初见骰叠一次就是双算。只有它估出来正好是 0（真的还是陌生人）时，
       才把这一笔留给下一次掷骰，避免玩家点完适配还是从零爬。 */
    if ((Number(ch.好感度) || 0) !== 0) {
      ch._quota._firstMeetDone = true;
      try { delete ch._quota._初见待结算; } catch (e) { ch._quota._初见待结算 = false; }
    } else {
      ch._quota._初见待结算 = true;
    }
    if (!ch._quota._eventState) ch._quota._eventState = { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 };
    if (!Array.isArray(ch._quota._timelineCompleted)) ch._quota._timelineCompleted = [];
    const ok = await writeMvuLatest(data.stat_data);
    if (ok) {
      toast('自适应开局完成', 'success');
      try { refreshPanel(); } catch (e) {}
      try {
        if (typeof maybeAutoScanTimeline === 'function') {
          setTimeout(function() { try { maybeAutoScanTimeline(null); } catch (e) {} }, 1600);
        }
      } catch (e) {}
    } else {
      toast('写入失败', 'warning');
    }
  }

  async function forceBootstrapVariables(charName, values) {
    const now = '2000年01月01日 · 星期六 · 00:00';
    let data = readMvuLatest();
    let statData = (data && data.stat_data) ? data.stat_data : null;
    if (!statData) {
      statData = { 世界: { 时间: values.worldTime || now, _内部流逝天数: 0, _上次推进时间: values.worldTime || now }, 角色: {} };
      statData[MIGRATED_FLAG] = true;
    }
    if (!statData.角色 || typeof statData.角色 !== 'object') statData.角色 = {};
    if (!statData.世界) statData.世界 = { 时间: values.worldTime || now, _内部流逝天数: 0, _上次推进时间: values.worldTime || now };
    const name = charName || '主角';
    if (!statData.角色[name]) {
      statData.角色[name] = {
        语言: '日语', 英文名: '', 签名: '', 性别: '男', user爱称: '', 对玩家称呼: '',
        好感度: clampAffection(values.e), 肉体值: Math.max(0, Math.min(100, Number(values.p) || 0)), 阶段值: values.r || 0, 嫉妒值: Math.max(0, Math.min(100, Number(values.i) || 0)),
        情绪: values.emoji || '😐', 心声: values.voice || '……',
        在场: true, 重要度: values.importance || '主要',
        _invidia: { 重力等级: '', 骰子判定阈值: 0, 每日衰减基数: 0, 欲望每回合回落: 0.1, 嫉妒每回合回落: 0.5, 大失败反噬值: 0, 主动互动阈值: 30 },
        _lastRoll: { 事件类型: '', 方向: '', 主维度: '', 基础值: 0 },
        _quota: {
          好感度周上限已用: values.好感度周上限已用 || 0,
          周上限起始: values.worldTime || now, R阶段门: false,
          下次暗掷: values.worldTime || now, 玩家本周已掷: false, 玩家冷却至: values.worldTime || now,
          表白期排除: values.表白期排除 || false, 表白期排除理由: '', 对用户特殊状态: '',
          表白期已通过: values.表白期已通过 || false, 表白期冷却至: '',
          自适应开局已完成: true,
          _playerConfession: false,
          _firstMeetDone: (Number(values.e) || 0) !== 0,
          _初见待结算: (Number(values.e) || 0) === 0,
          _eventState: { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 },
          _timelineCompleted: values.已触发时间线事件名 || [],
          _debuff: { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' }
        }
      };
    } else {
      const ch = statData.角色[name];
      ch.好感度 = clampAffection(values.e);
      ch.肉体值 = Math.max(0, Math.min(100, Number(values.p) || 0));
      ch.阶段值 = values.r || 0;
      ch.嫉妒值 = Math.max(0, Math.min(100, Number(values.i) || 0));
      ch.情绪 = values.emoji || '😐';
      ch.心声 = values.voice || '……';
      if (!ch._quota) ch._quota = {};
      ch._quota.好感度周上限已用 = values.好感度周上限已用 || 0;
      ch._quota.周上限起始 = values.worldTime || now;
      ch._quota.表白期已通过 = values.表白期已通过 || false;
      ch._quota.表白期排除 = values.表白期排除 || false;
      ch._quota.自适应开局已完成 = true;
      if (ch._quota._playerConfession === undefined) ch._quota._playerConfession = false;
      if (ch._quota._firstMeetDone === undefined) ch._quota._firstMeetDone = false;
      if (!ch._quota._eventState) {
        ch._quota._eventState = { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 };
      }
      ch._quota._timelineCompleted = values.已触发时间线事件名 || [];
      if (!ch._quota._debuff) ch._quota._debuff = { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' };
    }
    const ok = await writeMvuLatest(statData);
    if (ok) { toast('变量已从零建立', 'success'); try { refreshPanel(); } catch (e) {} }
    else toast('写入失败：' + (lastWriteError || '未知原因'), 'warning');
    return ok;
  }
  /* ───────────────────────────────────────────────────────── */
  async function runMultiCardAdaptiveFirstPass(provider, manualNames) {
    const ctxData = collectChatHistoryContext(10000);
    const hasHistory = ctxData.chat && ctxData.chat.length >= 30;
    let charInfo = ''; let charFirstMes = ''; let charScenario = '';
    try {
      const ctx = getSTCtx();
      if (ctx && ctx.characters && ctx.characterId != null) {
        const ch = ctx.characters[ctx.characterId];
        if (ch) {
          charInfo = ['角色卡名称：' + (ch.name || '(未命名)'), '简介：' + (ch.description || '(无)').slice(0, 1200), '性格：' + (ch.personality || '(无)').slice(0, 600)].join('\n');
          charScenario = (ch.scenario || '').slice(0, 800);
          charFirstMes = (ch.first_mes || '').slice(0, 2000);
        }
      }
    } catch (e) {}
    if (!charInfo) charInfo = '(无法读取角色卡信息)';
    /* ── 多人卡也走两段式：先梳理人物设定，再用摘要判数值 ───────────── */
    showLoadingDialog('正在梳理人物设定…');
    try {
      const SUM_SYS = '你是剧情资料的整理员。把给你的角色卡、用户人设、开场白（以及对话历史）拆成结构化摘要。只做抽取和归纳，不评价、不写数值、不编造没写的东西。';
      const SUM_USER = '输出 JSON（不要任何别的文字）：\n{\n "时间": "当前剧情时间。用户人设/历史里写了就以它为准；世界书时间线只能补充",\n "地点": "从开场白或最近对话里提取的具体地点",\n "人物": [{"名":"","身份":"","与对方关系":"","共处时长":"","依恋表现":"","身体边界":"","表达方式":""}],\n "关系要点": ["三到五条，只写事实"]\n}\n—— 原始资料 ——\n' + charInfo + '\n【场景】' + (charScenario || '') + '\n【开场白】' + (charFirstMes || '') + '\n【对话历史】' + (hasHistory ? ctxData.chat : '(无对话历史)');
      const sr = await callOpeningModel(provider, SUM_SYS, SUM_USER);
      const st2 = (typeof sr === 'string') ? sr : ((sr && (sr.content || sr.text)) || String(sr || ''));
      if (st2) { charInfo = '【摘要·请据此判断每个角色的关系，不要再问别的】\n' + st2; charFirstMes = '(见摘要)'; charScenario = ''; }
      try { if (typeof applyBootstrapSummary === "function") applyBootstrapSummary(st2); } catch (e) {}
    } catch (e) {}
    showLoadingDialog('正在梳理人物关系中…');
    const sysPrompt = [
      '你是月相多维情感系统的「多人卡批量建档」助手。',
      '【背景】玩家使用多人卡，剧情里会涉及多个角色。你需要通读上下文，识别实际出场并与玩家有互动的角色，为每个角色推断初始四维数值。',
      '【输出】严格 JSON 数组：',
      '[{"名字":"角色正名","重要度":"主要"|"次要"|"NPC","好感度":number,"肉体值":number,"嫉妒值":number,"情绪":"单个emoji","心声":"15~30字第一人称","推断理由":"≤80字"}]',
      '【重要度判定】与玩家存在情感线/性张力、且是玩家主要互动对象的角色 = 主要；有互动但非情感线（同伴、对手、老师等）= 次要；只做背景出场 = NPC。玩家明确点名要攻略的角色必须是主要。',
      '【硬性要求】名字必须是剧情里最常出现、最正式的那个名字；至少识别 1 个，最多 10 个；只输出 JSON 数组。'
    ].join('\n');
    let userPrompt = '【角色卡信息】\n' + charInfo + '\n\n';
    if (charScenario) userPrompt += '【场景】\n' + charScenario + '\n\n';
    if (charFirstMes) userPrompt += '【开场白】\n' + charFirstMes + '\n\n';
    userPrompt += '【玩家设定】\n名字：' + (ctxData.playerName || '(未命名玩家)') + '\n描述：' + (ctxData.playerPersona || '(无)') + '\n\n';
    if (manualNames) userPrompt += '【玩家指定角色】\n' + manualNames + '\n\n';
    if (hasHistory) userPrompt += '【对话历史】\n' + ctxData.chat + '\n\n请分析对话，识别出场角色，输出 JSON 数组。';
    else userPrompt += '【对话历史】\n(无对话历史)\n\n请根据角色卡+开场白+玩家设定，识别出场角色，输出 JSON 数组。';
    showLoadingDialog(hasHistory ? 'AI 正在扫描对话历史...' : 'AI 正在分析开场白...');
    let reply = '';
    try { reply = await callOpeningModel(provider, sysPrompt, userPrompt); }
    catch (e) { closeLoadingDialog(); toast('调用模型失败：' + (e.message || e), 'warning'); return; }
    closeLoadingDialog();
    if (typeof reply !== 'string') reply = (reply && (reply.content || reply.text)) || String(reply);
    reply = String(reply).trim();
    const m = reply.match(/```(?:json)?\s*([\s\S]*?)```/i); if (m) reply = m[1].trim();
    let list = null;
    try { list = JSON.parse(reply); } catch (e) {}
    if (!list) { const m2 = reply.match(/\[[\s\S]*\]/); if (m2) { try { list = JSON.parse(m2[0]); } catch (e) {} } }
    if (!Array.isArray(list) || !list.length) { showModalDialog('❌ 解析失败', '<div>AI 未返回合法数组。</div>', null, { confirmText: '关闭' }); return; }
    const valid = list.filter(function(item) { return item && typeof item === 'object' && typeof item.名字 === 'string' && item.名字.trim(); });
    if (!valid.length) { showModalDialog('❌ 无有效角色', '<div>AI 返回的数组里没有有效角色名。</div>', null, { confirmText: '关闭' }); return; }
    openMultiCardAdaptiveResultDialog(valid);
  }

  function openMultiCardAdaptiveResultDialog(chars) {
    const rows = chars.map(function(c, idx) {
      const e = Number(c.好感度) || 0; const p = Number(c.肉体值) || 0;
      const name = String(c.名字 || '').trim(); const imp = String(c.重要度 || '主要');
      const emoji = String(c.情绪 || '😐'); const voice = String(c.心声 || '……'); const reason = String(c.推断理由 || '');
      const stage = getRStageFromE(e);
      return '<div class="moon-mc-row" data-idx="' + idx + '" style="padding:10px 12px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:9px;margin-bottom:8px;">' +
        '<label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#f8fafc;margin-bottom:8px;cursor:pointer;"><input type="checkbox" class="moon-mc-check" data-idx="' + idx + '" checked><span>' + name + '</span><span style="font-size:10px;color:#94a3b8;font-weight:400;">· ' + imp + ' · ' + emoji + '</span></label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">' +
        '<div><div style="font-size:10px;color:#94a3b8;margin-bottom:3px;">E</div><input type="number" step="0.5" class="moon-mc-e" data-idx="' + idx + '" value="' + e + '" style="width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.3);background:#22262f;color:#e2e8f0;font-size:12px;"></div>' +
        '<div><div style="font-size:10px;color:#94a3b8;margin-bottom:3px;">P</div><input type="number" step="0.5" class="moon-mc-p" data-idx="' + idx + '" value="' + p + '" style="width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.3);background:#22262f;color:#e2e8f0;font-size:12px;"></div>' +
        '<div><div style="font-size:10px;color:#94a3b8;margin-bottom:3px;">R</div><div class="moon-mc-r" data-idx="' + idx + '" style="padding:6px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.15);background:#22262f;color:#a5f3fc;font-size:12px;">' + stage.r + ' · ' + stage.name + '</div></div></div>' +
        '<div style="margin-top:6px;font-size:10px;color:#94a3b8;">' + emoji + ' · ' + voice.replace(/</g, '&lt;') + '</div>' +
        '<div style="margin-top:6px;display:flex;align-items:center;gap:6px;"><span style="font-size:10px;color:#94a3b8;">角色定位</span>' +
        '<select class="moon-mc-imp" data-idx="' + idx + '" style="flex:1;padding:5px 7px;border-radius:6px;border:1px solid rgba(148,163,184,0.3);background:#22262f;color:#e2e8f0;font-size:11px;font-family:inherit;">' +
        ['主要', '次要', 'NPC'].map(function(v) { return '<option value="' + v + '"' + (imp === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
        '</select><span style="font-size:9.5px;color:#64748b;">主要=主攻略对象</span></div>' +
        (reason ? '<div style="margin-top:4px;font-size:10px;color:#64748b;">💡 ' + reason.replace(/</g, '&lt;') + '</div>' : '') + '</div>';
    }).join('');
    const html = '<div style="font-size:11px;color:#cbd5e1;line-height:1.7;margin-bottom:10px;">AI 识别到 <b style="color:#7dd3fc;">' + chars.length + '</b> 个出场角色。</div>' +
      '<div style="max-height:52dvh;overflow-y:auto;padding-right:4px;">' + rows + '</div>' +
      '<div style="margin-top:10px;font-size:10px;color:#64748b;line-height:1.6;">· 未勾选的角色不会写入<br>· 已存在的角色会被覆盖</div>';
    showModalDialogCancelable('🌅 多人卡 · 确认建档', html,
      async function() {
        const mask = mainDoc.getElementById('moon-modal-mask'); if (!mask) return;
        const finalList = [];
        mask.querySelectorAll('.moon-mc-row').forEach(function(row) {
          const idx = Number(row.getAttribute('data-idx')); const ck = row.querySelector('.moon-mc-check');
          if (!ck || !ck.checked) return;
          const c = chars[idx]; const eVal = Number(row.querySelector('.moon-mc-e').value) || 0;
          const pVal = Number(row.querySelector('.moon-mc-p').value) || 0; const stage = getRStageFromE(eVal);
          const impEl = row.querySelector('.moon-mc-imp');
          const impVal = impEl && ['主要', '次要', 'NPC'].indexOf(String(impEl.value)) >= 0 ? String(impEl.value) : (c.重要度 || '主要');
          finalList.push({ 名字: c.名字, 重要度: impVal, 好感度: eVal, 肉体值: pVal, 阶段值: stage.r, 嫉妒值: Number(c.嫉妒值) || 0, 情绪: c.情绪 || '😐', 心声: c.心声 || '……' });
        });
        try { mask.remove(); } catch (e) {}
        if (!finalList.length) { toast('未勾选任何角色', 'info'); return; }
        await applyMultiCardAdaptiveOpening(finalList);
      },
      function() { toast('已取消', 'info'); },
      { confirmText: '确认写入', cancelText: '取消',
        onOpen: function(mask) {
          mask.querySelectorAll('.moon-mc-e').forEach(function(input) {
            input.addEventListener('input', function() {
              const idx = input.getAttribute('data-idx'); const st = getRStageFromE(Number(input.value) || 0);
              const rEl = mask.querySelector('.moon-mc-r[data-idx="' + idx + '"]');
              if (rEl) rEl.textContent = st.r + ' · ' + st.name;
            });
          });
        }
      });
  }

  async function applyMultiCardAdaptiveOpening(list) {
    let data = readMvuLatest();
    let statData = (data && data.stat_data) ? data.stat_data : null;
    const now = '2000年01月01日 · 星期六 · 00:00';
    if (!statData) { statData = { 世界: { 时间: now, _内部流逝天数: 0, _上次推进时间: now }, 角色: {} }; statData[MIGRATED_FLAG] = true; }
    if (!statData.角色 || typeof statData.角色 !== 'object') statData.角色 = {};
    if (!statData.世界) statData.世界 = { 时间: now, _内部流逝天数: 0, _上次推进时间: now };
    list.forEach(function(item) {
      const name = item.名字;
      if (!name) return;
      const existed = statData.角色[name] && !isCharSkeleton(statData.角色[name]);
      if (existed) {
        const ch = statData.角色[name];
        ch.好感度 = clampAffection(item.好感度); ch.肉体值 = Math.max(0, Math.min(100, Number(item.肉体值) || 0)); ch.阶段值 = item.阶段值;
        ch.嫉妒值 = Math.max(0, Math.min(100, Number(item.嫉妒值) || 0)); ch.情绪 = item.情绪; ch.心声 = item.心声;
        ch.重要度 = ['主要', '次要', 'NPC'].indexOf(String(item.重要度)) >= 0 ? item.重要度 : (ch.重要度 || '主要');
        if (!ch._quota) ch._quota = {};
        ch._quota.自适应开局已完成 = true;
        if (ch._quota._playerConfession === undefined) ch._quota._playerConfession = false;
        if (ch._quota._firstMeetDone === undefined) ch._quota._firstMeetDone = false;
        if (!ch._quota._eventState) ch._quota._eventState = { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 };
        if (!Array.isArray(ch._quota._timelineCompleted)) ch._quota._timelineCompleted = [];
        if (!ch._quota._debuff) ch._quota._debuff = { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' };
        /* 重建 / 重新认人时把关系底子一起刷新：先验是「当前这段关系怎么来的」，
           留着上一轮的旧值会让演出比人设还旧。 */
        if (item.已有关系 === true || item.共处时长 || item.关系) {
          ch._关系先验 = {
            关系: String(item.关系 || '').slice(0, 12),
            共处时长: String(item.共处时长 || '').slice(0, 30),
            来源: '建档判定',
            记于: now
          };
        }
      } else {
        statData.角色[name] = {
          语言: '日语', 英文名: '', 签名: '', 性别: '男', user爱称: '', 对玩家称呼: '',
          好感度: clampAffection(item.好感度), 肉体值: Math.max(0, Math.min(100, Number(item.肉体值) || 0)), 阶段值: item.阶段值, 嫉妒值: Math.max(0, Math.min(100, Number(item.嫉妒值) || 0)),
          情绪: item.情绪, 心声: item.心声, 在场: true, 重要度: item.重要度 || '主要',
          _invidia: { 重力等级: '', 骰子判定阈值: 0, 每日衰减基数: 0, 欲望每回合回落: 0.1, 嫉妒每回合回落: 0.5, 大失败反噬值: 0, 主动互动阈值: 30 },
          _lastRoll: { 事件类型: '', 方向: '', 主维度: '', 基础值: 0 },
          _quota: {
            好感度周上限已用: 0, 周上限起始: now, R阶段门: false, 下次暗掷: now, 玩家本周已掷: false, 玩家冷却至: now,
            表白期排除: false, 表白期排除理由: '', 对用户特殊状态: '', 表白期已通过: false, 表白期冷却至: '', 自适应开局已完成: true,
            _playerConfession: false,
            /* 设定里已经写明的关系（亲属 / 青梅 / 相处 N 年）不走初见骰。
               初见是给真·陌生人用的：拿 1d20 决定「十几年兄妹」的起始值没有意义，
               而且同一段关系建两次会给出两个完全不同的数（实测 18 和 75）。
               判定给了 0 分也不补骰 —— 0 分是「这个人对他没感觉」，不是「还没见过」。 */
            _firstMeetDone: item.已有关系 === true || (Number(item.好感度) || 0) !== 0,
            _初见待结算: item.已有关系 !== true && (Number(item.好感度) || 0) === 0,
            _eventState: { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 },
            _timelineCompleted: [],
            _debuff: { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' }
          }
        };
        /* 三段式自动建档的标记：区分手动校准；未打标的老记录由 A0d 的清理逻辑另行识别。 */
        if (item.自动建档来源) {
          statData.角色[name]._quota._自动建档来源 = String(item.自动建档来源);
          statData.角色[name]._quota._autoBootstrapped = true;
        }
        /* 初见骰子不预掷：0 分新人等第一次实际涨好感时再结算。 */
        if (item.初见延后 === true) statData.角色[name]._quota._初见等首次加好感 = true;
        /* 关系底子：建档时从人设/世界书里认定的既有关系。
           之后的注入会带一行「你和他相处三年了」，避免 AI 按 E 的数值
           把老熟人演成刚认识（投喂被嫌弃就是这么来的）。 */
        if (item.已有关系 === true || item.共处时长 || item.关系) {
          statData.角色[name]._关系先验 = {
            关系: String(item.关系 || '').slice(0, 12),
            共处时长: String(item.共处时长 || '').slice(0, 30),
            来源: '建档判定',
            记于: now
          };
        }
      }
    });
    const ok = await writeMvuLatest(statData);
    /* 手动 / 世界书建档已经把档案写好了，别再让注入式建档继续往里塞一遍 */
    if (ok) { try { clearBootstrapPending(); } catch (e) {} }
    if (ok) { toast('建档完成：' + list.length + ' 个角色', 'success'); try { refreshPanel(); } catch (e) {} }
    else toast('写入失败：' + (lastWriteError || '未知原因'), 'warning');
  }

  const PENDING_MIGRATION_KEY = 'moon_phase_pending_migration';

