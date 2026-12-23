  function setupListeners() {
    const trySubscribe = function(eventName, handler) {
      const lower = eventName.toLowerCase(); const upper = eventName.toUpperCase();
      // 酒馆助手的 eventOn 允许自定义事件，订阅拼错的名字也不会报错。
      // CHAT_CHANGED 实际发出的是 chat_id_changed，助手和原生入口都先解析事件表。
      const ctx = getSTCtx();
      const et = mainWin.event_types || window.event_types || (ctx && ctx.eventTypes);
      const helper = typeof tavern_events !== 'undefined' ? tavern_events : window.tavern_events;
      const mappedKey = (helper && helper[upper]) || (et && (et[upper] || et[lower])) ||
        (upper === 'CHAT_CHANGED' ? 'chat_id_changed' : lower);
      try { if (typeof eventOn === 'function') { eventOn(mappedKey, handler); return true; } } catch (e) {}
      try {
        const es = mainWin.eventSource || window.eventSource || (ctx && ctx.eventSource);
        if (es && typeof es.on === 'function') {
          es.on(mappedKey, handler); return true;
        }
      } catch (e) {}
      return false;
    };
    /* 后台静默生成（成就命名、小抄重写、摘要、时间线）也是 GENERATION_STARTED，
       类型是 quiet。它要的是 JSON，不是剧情——把我们那七节规则塞进去只会让它跑偏，
       还白烧 token。所以 quiet 轮把注入全撤掉，正常轮再注回来。 */
    let _quietTurn = false;
    trySubscribe('worldinfo_entries_loaded', function(lores) {
      try {
        if (!Array.isArray(lores)) return lores;
        /* 记录本轮真正被酒馆激活的世界书条目，供新登场角色识别与时间线优先扫描使用 */
        try {
          const snap = [];
          for (let li = 0; li < lores.length; li++) {
            const le = lores[li];
            if (!le || typeof le !== 'object') continue;
            const lTitle = String(le.comment || le.name || le.title || '').trim();
            const lContent = String(le.content || le.value || '');
            let lKeys = [];
            if (Array.isArray(le.key)) lKeys = le.key.map(function(x) { return String(x || '').trim(); }).filter(Boolean);
            else if (Array.isArray(le.keys)) lKeys = le.keys.map(function(x) { return String(x || '').trim(); }).filter(Boolean);
            else if (typeof le.key === 'string') lKeys = le.key.split(/[,，、;；\n]/).map(function(x) { return String(x || '').trim(); }).filter(Boolean);
            const lBook = String(le.world || le.bookName || le.book || '(已激活世界书)');
            if (lTitle || lContent || lKeys.length) {
              snap.push({
                bookName: lBook, title: lTitle, comment: lTitle, content: lContent,
                keys: lKeys, key: lKeys, constant: le.constant === true,
                enabled: true, bookEnabled: true, activated: true
              });
            }
          }
          if (mainWin) mainWin.__moonActivatedWorldEntries = snap;
        } catch (eSnap) {}
        const mode = getCurrentMode();
        const modeCap = mode.charAt(0).toUpperCase() + mode.slice(1);
        const targetPrefix = '[Mode-' + modeCap + ']';
        for (let i = lores.length - 1; i >= 0; i--) {
          const entry = lores[i]; if (!entry) continue;
          const title = String(entry.name || entry.comment || entry.title || '');
          if (title.indexOf('[Mode-') === 0) {
            if (title.indexOf('[Mode-Common]') === 0) continue;
            if (title.indexOf(targetPrefix) !== 0) { lores.splice(i, 1); continue; }
          }
        }
        const _bioCardName = getCurrentCardName();
        if (_bioCardName && _bioCardName !== '(未知卡牌)') {
          const _bioLib = getBioLibrary();
          const _enabledBios = Object.values(_bioLib.bios || {}).filter(function(b) { return b && b.enabled === true && b.cardName === _bioCardName; });
          if (_enabledBios.length > 0) {
            const _coveredNames = _enabledBios.map(function(b) { return String(b.charName || '').trim(); }).filter(function(n) { return n.length >= 1; });
            if (_coveredNames.length > 0) {
              for (let i = lores.length - 1; i >= 0; i--) {
                const entry = lores[i]; if (!entry) continue;
                const title = String(entry.name || entry.comment || entry.title || '');
                if (title.indexOf('[Mode-') === 0) continue;
                if (title.indexOf('[Initvar]') === 0) continue;
                if (title.indexOf('[Timeline]') === 0) continue;
                if (title.indexOf('[WorldTimeline]') === 0) continue;
                const hit = _coveredNames.some(function(n) { return title.indexOf(n) >= 0; });
                if (hit) lores.splice(i, 1);
              }
            }
          }
        }
      } catch (e) {}
      return lores;
    });
    // 普通对话不弹街机：generation_started 是酒馆「每次 AI 生成回复」的事件。
    // 街机只由月相自己发起的长任务打开（见 callOpeningModel / 首次自检）。
    trySubscribe('message_received', function() {
      const scope = captureMoonChat();
      if (!isMoonChatCurrent(scope)) return;
      isWaitingForExtraModel = false;
      _quietTurn = false;
      // 终幕 / 后日谈导演指令只作用于玩家发起结算后的那一轮生成。
      // 旧实现只在成功渲染 [GalgameEnding|...] 时清空，AI 若没输出合规标签，
      // 这条「最高优先级」指令会一直留在后续每轮 prompt 里，导致持续写结局 / 后日谈。
      try {
        callSetPrompt(PROMPT_KEY + '_ending_director', '', 0, 0, false);
        callSetPrompt(PROMPT_KEY + '_epilogue_director', '', 0, 0, false);
      } catch (e) {}
      onGenerationEnd().then(function() {
        if (!isMoonChatCurrent(scope)) return;
        /* 回复处理完（变量已落盘）就立刻把下一轮要用的心声提醒写进去。
           为什么不在 chat_completion_prompt_ready 里只注一次：那个事件在部分酒馆 /
           酒馆助手版本里是「prompt 已经拼好」才触发，这时候改 extension_prompts
           对本次请求已经晚了；提前一轮注入不依赖那个时序。 */
        try { injectVoiceTagReminder(); } catch (e) {}
      }).catch(function(e) { try { console.warn('[Doki] 回复后处理失败：', e); } catch (ignore) {} });
      // Galgame 沉浸层：只记记忆、接收第三方图片、刷新展示，不碰聊天记录
      try { onGalMessageReceived(galLatestAiIndex()); } catch (e) {}
      /* 掌机：这一轮 AI 回完了——响一声，让掌机把这一局存下来。
         只有真的在掌机里跑着卡带时才动（判断在 pocketAfterAiReply 里）。 */
      try { if (typeof pocketAfterAiReply === 'function') pocketAfterAiReply('message_received'); } catch (e) {}
    });
    /* generation_ended 比 message_received 更早一点点到，两个都挂上、内部去抖；
       有些酒馆版本没有这个事件，trySubscribe 订阅失败就只剩上面那一条。 */
    trySubscribe('generation_ended', function() {
      try { if (typeof pocketAfterAiReply === 'function') pocketAfterAiReply('generation_ended'); } catch (e) {}
    });
    trySubscribe('character_message_rendered', function() {
      const scope = captureMoonChat();
      afterMoonChat(scope, function() {
        sanitizeSylveinaRegexTail();
        beautifySylveinaTagsInDom();
      }, 150);
      afterMoonChat(scope, function() { try { onGalDomRendered(); } catch (e) {} }, 260);
    });
    trySubscribe('mag_variable_update_ended', function() {
      isWaitingForExtraModel = false;
    });
    /* ── 注入时序 ────────────────────────────────────────────────────────────
       这一段以前只挂在 chat_completion_prompt_ready 上，而新版酒馆是「prompt 已经拼好」
       才发这个事件——在这里写 extension_prompts，只对下一轮有效，第一轮干脆是空的。
       现在主通道换成 generation_started（酒馆在拼 prompt **之前**发它），
       prompt_ready 只留作兜底 + 把最后一句贴到 chat 末尾。 */
    function runPromptInjectionSequence() {
      if (!getChatStateKey()) { clearMoonPrompts(); _voiceTailNote = ''; return; }
      /* 先清空「本轮注入了什么」的记录，再按顺序注；核心规则和词条放到最后，
         这样它们能读到这一轮别人都往 prompt 里塞了些什么。 */
      try { resetRoundInjectedText(); } catch (e) {}
      injectCardModeNotice();
      injectEventPrompt();
      /* 攻略模式：角色侧那份「只存在于她心里」的提示。玩家侧永远不进 prompt。 */
      try { injectReversePrompt(); } catch (e) {}
      /* 副本：进本后顶掉常规状态段（好感冻结、世界时间冻结在这里说清楚） */
      try { if (typeof injectDungeonPrompt === 'function') injectDungeonPrompt(); } catch (e) {}
      injectFanficEnhanceNotice();
      injectEnabledBios();
      injectUserBio();
      /* 月相自有世界书：酒馆只认识它自己目录里的书，
         存在脚本里这些得自己拼进 prompt，否则玩家编辑半天等于没写。 */
      try { injectMoonWorldbookPrompt(); } catch (e) {}
      if (loadAnchor()) { const anchor = loadAnchor(); if (anchor) injectFateCollapse(anchor); }
      injectCorePrompt();
      injectGlossaryPrompt();
      // 剧情记忆：三模式互斥，非内置时这里只会把旧注入清空
      try { injectGalMemoryPrompt(); } catch (e) {}
      // 放在最后注入，防止旧小抄/旧摘要把当前关系事实覆盖掉。
      try { injectRelationshipFactsPrompt(); } catch (e) {}
      // 掌机金手指转写的那本《后宫王神宠秘籍》：玩家点了金手指才有内容，没点就是空。
      try { injectPocketWorldBook(); } catch (e) {}
      /* 开局建档：表里没有档案时，注一段「在正文之后顺手把档案写出来」的指令。
         放在心声提醒之前 —— 那一句是真正的最后一条，模型更容易记住。 */
      try { if (typeof injectBootstrapPrompt === 'function') injectBootstrapPrompt(); } catch (e) {}
      // 真正的最后一条：心声标签提醒。
      try { injectVoiceTagReminder(); } catch (e) {}
      try { saveInjectReport(); } catch (e) {}
    }
    /* 拼 prompt 之前：这一轮的规则必须在这时候就位。 */
    let _lastInjectAt = 0;
    trySubscribe('generation_started', function(type) {
      if (String(type || '') === 'quiet') {
        _quietTurn = true;
        try { clearMoonPrompts(); } catch (e) {}
        return;
      }
      _quietTurn = false;
      try {
        runPromptInjectionSequence();
        _lastInjectAt = Date.now();
      } catch (e) {}
    });
    /* prompt 已拼好：正常情况下紧接着 generation_started 触发，
       1.5 秒内重复跑一遍整条注入链（二十来个 injector、每个都要读存档拼文本）
       纯属浪费，还会把这个窗口里的值再算一次。只有老版酒馆没发 generation_started 时
       才在这里补注 —— 那种情况下 _lastInjectAt 还是很久以前的值。
       心声那句无论如何都要贴到 chat 末尾。 */
    trySubscribe('chat_completion_prompt_ready', function(chatData) {
      if (_quietTurn) return;
      if (Date.now() - _lastInjectAt > 1500) {
        try { runPromptInjectionSequence(); _lastInjectAt = Date.now(); } catch (e) {}
      }
      try { injectTailIntoFinalChat(chatData, typeof getVoiceTailNote === 'function' ? getVoiceTailNote() : ''); } catch (e) {}
    });
    trySubscribe('message_deleted', onMessageDeletedOrSwiped);
    trySubscribe('message_swiped', onMessageDeletedOrSwiped);
    trySubscribe('chat_changed', function(chatId) {
      // 先让旧任务失效。即使 A → B → A，旧 A 的模型结果也不能写回。
      const epoch = ++moonChatEpoch;
      moonAwaitingId = moonId(chatId);
      _quietTurn = false;
      _lastInjectAt = 0;
      _voiceTailNote = '';
      _endingFlowArmedAt = 0;
      clearMoonPrompts();
      resetRoundInjectedText();
      try { mainWin.__moonActivatedWorldEntries = []; } catch (e) {}
      try { clearWbCandCache(); } catch (e) {}
      try { closeLoadingDialog(); } catch (e) {}
      try { const old = mainDoc.getElementById('moon-modal-mask'); if (old) old.remove(); } catch (e) {}
      try { resetMoonChatUI(); } catch (e) {}
      anchorData = null; pendingCollapseNotice = false; timeJumpCooldown = 0; isWaitingForExtraModel = false;
      lastTriggerState = false; isAdaptiveFlowRunning = false; lastWriteError = '';
      // 部分宿主先通知切换，再把新聊天装入上下文。等待期间显示空面板。
      function activate(attempt) {
        if (epoch !== moonChatEpoch) return;
        const scope = captureMoonChat();
        if (!scope.key) {
          if (attempt < 40) setTimeout(function() { activate(attempt + 1); }, 125);
          else if (mainDoc.getElementById('moon-phase-panel')) refreshPanel();
          return;
        }
        moonAwaitingId = '';
        refreshMoonChatUI();
        scheduleChatOpen(scope);
      }
      activate(0);
    });
    function scheduleChatOpen(scope) {
      const later = function(fn, ms) { afterMoonChat(scope, fn, ms); };
      later(tryInheritAnchor, 800);
      later(checkAndPromptMigrate, 2000);
      later(runAdaptiveOpeningFlow, 2000);
      later(checkPendingMigration, 2600);
      later(checkAndPromptBackfill, 3800);
      later(checkAndPromptBioEnable, 4600);
      later(beautifySylveinaTagsInDom, 1000);
      /* 打开聊天先挂起开局建档：这样玩家发出的第一句就带着建档指令，
         第一条回复里就有档案 —— 不必等一个回合才补。 */
      later(function() {
        try { if (typeof armBootstrapIfNeeded === 'function') armBootstrapIfNeeded('chat-open'); } catch (e) {}
      }, 900);
      /* chat-open 收尾：清理旧版「只有开场白时提前写下的预判档案」，不调用模型、不猜人名。 */
      later(function() {
        try {
          if (typeof runAutoWorldbookBootstrap !== 'function') return;
          Promise.resolve(runAutoWorldbookBootstrap('chat-open')).catch(function(e) {
            try { console.warn('[月相] 开局自动建档清理失败：', e); } catch (ignore) {}
          });
        } catch (e) {}
      }, 1600);
      later(function() {
        try { if (typeof cleanBogusCardTitleChars === 'function') cleanBogusCardTitleChars(); } catch (e) {}
      }, 950);
      later(function() {
        /* 已有真实玩家→回复的聊天才会补建骨架；只有开场白时 countAiReplies<1，直接返回 */
        Promise.resolve(autoBootstrapCharacter('chat-open'))
          .then(function() { if (isMoonChatCurrent(scope)) return applyBackendVariablesFromLatest(); })
          .catch(function(e) { try { console.warn('[Doki] 打开聊天后的状态同步失败：', e); } catch (ignore) {} });
      }, 1100);
      later(function() { refreshMessageSkins(); }, 1400);
      later(function() { try { injectUserBio(); injectGalMemoryPrompt(); injectRelationshipFactsPrompt(); refreshPanel(); } catch (e) {} }, 900);
    }
    setTimeout(function() { beautifySylveinaTagsInDom(); }, 600);
    setTimeout(function() { try { if (typeof cleanBogusCardTitleChars === 'function') cleanBogusCardTitleChars(); } catch (e) {} }, 1500);
    setTimeout(function() { beautifySylveinaTagsInDom(); }, 2200);
    setTimeout(function() { refreshMessageSkins(); }, 2600);
  }

  function sanitizeSylveinaRegexTail() {
    try {
      const found = getLatestAiMessage();
      if (!found || !found.msg || typeof found.msg.mes !== 'string') return false;
      let mes = found.msg.mes;
      /* v5.21.2：老标签废弃后，s 的兜底改看判定标签。
         保留 Sylveina 分支 —— 老存档里的 AI 惯性还会写一两轮，先认出来剥掉再说。 */
      const sylTags = extractAllSylveinaTags(mes);
      const judgeTags = (typeof extractAllJudgeTags === 'function') ? extractAllJudgeTags(mes) : [];
      if (!sylTags.length && !judgeTags.length) return false;
      let changed = false;

      // 将全角〔Sylveina|...〕或【Sylveina|...】等异体统一规范化为半角 [Sylveina|...]
      const normalizedMes = mes.replace(SYLVEINA_TAG_GLOBAL_RE, function(full, body) {
        const parsed = parseSylveinaBody(body, full);
        if (!parsed) return full;
        return parsed.canonicalSimpleTag;
      });
      if (normalizedMes !== mes) {
        mes = normalizedMes;
        changed = true;
      }

      const reNorm = new RegExp(SYLVEINA_TAG_GLOBAL_RE.source, 'gi');
      let m, lastNorm = null;
      while ((m = reNorm.exec(mes)) !== null) {
        lastNorm = { index: m.index, text: m[0], end: reNorm.lastIndex };
      }
      /* 判定标签可能是正文里最后一个标签 —— 取两者中靠后的那个位置补 s */
      let lastJudgeEnd = -1;
      try {
        const jRe = new RegExp(JUDGE_TAG_GLOBAL_RE.source, 'gi');
        let jm;
        while ((jm = jRe.exec(mes)) !== null) lastJudgeEnd = jRe.lastIndex;
      } catch (e) {}
      const tailEnd = Math.max(lastNorm ? lastNorm.end : -1, lastJudgeEnd);
      if (tailEnd >= 0) {
        const suffix = mes.slice(tailEnd);
        const backendPattern = /(?:^|\r?\n)\s*(?:角色\.[^\r\n=]+=[^\r\n]*|世界\.时间=[^\r\n]*|<UpdateVariable>[\s\S]*?<\/UpdateVariable>|<StatusPlaceHolderImpl\s*\/>)/i;
        const alreadyHasPlaceholder = /^\s*\r?\n\s*s\s*$/.test(suffix);
        const isAtEnd = /^\s*$/.test(suffix);
        if (backendPattern.test(suffix) || (isAtEnd && !alreadyHasPlaceholder)) {
          const cleanPrefix = mes.slice(0, tailEnd).replace(/[ \t]+$/, '');
          mes = cleanPrefix + '\ns';
          changed = true;
        }
      }
      if (changed) {
        found.msg.mes = mes.replace(/\n{3,}/g, '\n\n');
      }
      return changed;
    } catch (e) { return false; }
  }

  /* 结算完成之后，把正文里的数值标签整个删掉。

     标签 [Sylveina|角色|L|+|1.5] 是给脚本算账用的中间格式。
     玩家的「最终好感度」在状态栏里已经有了，正文再来一个徽章是重复，
     还会把注意力从剧情上拽走。所以算完就删，正文只留故事。

     按行判断：整行只有标签（或标签 + 那个 s 占位符）→ 连行一起删；
     混在句子中间 → 只抠掉标签本身，句子保留。 */
  /* 正文里所有「给脚本算账用」的标签，算完必须一起删。
     Sylveina 是主维度（好感），肉体和嫉妒是后加的两个分维度标签。
     漏剥哪一个，玩家就会在剧情里看到「[嫉妒|长谷川茗|L|+|2]」这种字样。 */
  const CALC_TAG_LINE_RE = /[\[\u3014\u3010\uff3b]\s*(?:Sylveina|肉体|嫉妒|转折|事件|判定|建档|初见)\s*[|｜\u4e28\u2223]/i;
  const CALC_TAG_STRIP_RE = /[\[\u3014\u3010\uff3b]\s*(?:Sylveina|肉体|嫉妒|转折|事件|判定|建档|初见)\s*[|｜\u4e28\u2223][^\]\u3015\u3011\uff3d]*[\]\u3015\u3011\uff3d]/gi;

  function stripSylveinaTagsFromMessage() {
    try {
      const found = getLatestAiMessage();
      if (!found || !found.msg || typeof found.msg.mes !== 'string') return false;
      let src = found.msg.mes;
      let hit = 0;
      /* 优先整块剥离统一状态块 [MoonPhase]...[/MoonPhase] / <MoonPhase>...</MoonPhase>
         以及外框被剥后残留的孤立 [角色|名字] + 键值行块 */
      if (typeof stripMoonOrphanBlocksFromText === 'function') {
        const cleanedBlock = stripMoonOrphanBlocksFromText(src);
        if (cleanedBlock && cleanedBlock.hit > 0) {
          src = cleanedBlock.text;
          hit += cleanedBlock.hit;
        }
      } else if (typeof MOON_BLOCK_DETECT_RE !== 'undefined' && MOON_BLOCK_DETECT_RE.test(src)) {
        src = src.replace(new RegExp(MOON_BLOCK_RE.source, 'gi'), function() { hit++; return ''; });
      }
      if (!CALC_TAG_LINE_RE.test(src)) {
        if (!hit) return false;
        /* 若仅清了 [MoonPhase] 块且末尾仍残留单独一行的 s 占位符，也一并清理 */
        src = src.replace(/(?:^|\r?\n)[ \t]*s[ \t]*$/i, '');
        found.msg.mes = src.replace(/\n{3,}/g, '\n\n').replace(/^\s+|\s+$/g, '');
        return true;
      }
      const tagRe = new RegExp(CALC_TAG_STRIP_RE.source, 'gi');
      const lines = src.split(/\r?\n/);
      const kept = [];
      let prevWasTag = false;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!CALC_TAG_LINE_RE.test(line)) {
          /* 紧跟在标签行后面那个单独的 s 是占位符，玩家不该看见，一并带走 */
          if (prevWasTag && /^\s*s\s*$/i.test(line)) { prevWasTag = false; continue; }
          kept.push(line);
          prevWasTag = false;
          continue;
        }
        const rest = line.replace(tagRe, function() { hit++; return ''; });
        /* 抠完只剩空白或一个 s → 这一行本来只为标签存在 */
        if (/^\s*s?\s*$/i.test(rest)) { prevWasTag = true; continue; }
        kept.push(rest.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/g, ''));
        prevWasTag = true;
      }
      if (!hit) return false;
      found.msg.mes = kept.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\s+|\s+$/g, '');
      return true;
    } catch (e) { return false; }
  }

  const GALGAME_ENDING_BRACKET_RE = /[\[\u3014\u3010\uff3b]\s*GalgameEnding\s*[|｜:\uff1a]([\s\S]*?)[\]\u3015\u3011\uff3d]/gi;
  const GALGAME_ENDING_XML_RE = /(?:<|&lt;)GalgameEnding(?:\s+[^>&]*)?(?:>|&gt;)([\s\S]*?)(?:<\/|&lt;\/)GalgameEnding(?:>|&gt;)/gi;
  const GALGAME_EPILOGUE_BRACKET_RE = /[\[\u3014\u3010\uff3b]\s*GalgameEpilogue\s*[|｜:\uff1a]([\s\S]*?)[\]\u3015\u3011\uff3d]/gi;
  const GALGAME_EPILOGUE_XML_RE = /(?:<|&lt;)GalgameEpilogue(\s+[^>&]*)?(?:>|&gt;)([\s\S]*?)(?:<\/|&lt;\/)GalgameEpilogue(?:>|&gt;)/gi;

  const ENDING_ROUTE_META = {
    TE: { badge: 'TRUE END · 命定真结局', jp: '― トゥルーエンド · 世界線の収束 ―', accent: '#f472d0', subAccent: '#7dd3fc', border: '#f472d0', bgGlow: 'rgba(244,114,208,0.22)' },
    HE: { badge: 'HAPPY END · 圆满终局', jp: '― ハッピーエンド · 永遠の誓い ―', accent: '#fb7185', subAccent: '#fde047', border: '#fb7185', bgGlow: 'rgba(251,113,133,0.22)' },
    BE: { badge: 'BAD END · 悲恋终局', jp: '― バッドエンド · 散りゆく花 ―', accent: '#38bdf8', subAccent: '#c084fc', border: '#38bdf8', bgGlow: 'rgba(56,189,248,0.20)' },
    CageEnd: { badge: 'CAGE END · 槛中终局', jp: '― ケイジエンド · 閉ざされた楽園 ―', accent: '#e879f9', subAccent: '#f43f5e', border: '#e879f9', bgGlow: 'rgba(232,121,249,0.22)' },
    UserDeathEnd: { badge: 'DEAD END · 陨落终局', jp: '― デッドエンド · 終焉の鐘 ―', accent: '#94a3b8', subAccent: '#f87171', border: '#94a3b8', bgGlow: 'rgba(148,163,184,0.18)' },
    CharDeathEnd: { badge: 'ECLIPSE END · 永诀终局', jp: '― エクリプスエンド · 残響の月 ―', accent: '#a78bfa', subAccent: '#93c5fd', border: '#a78bfa', bgGlow: 'rgba(167,139,250,0.20)' },
    CustomEnd: { badge: 'FINALE END · 终幕之章', jp: '― フィナーレ · 運命の栞 ―', accent: '#f472d0', subAccent: '#fde047', border: '#f472d0', bgGlow: 'rgba(244,114,208,0.22)' }
  };

  function cleanHtmlToPlainForRegex(str) {
    return String(str || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>\s*<p[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .trim();
  }

