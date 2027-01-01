  function setupListeners() {
    const disposers = [];
    const trySubscribe = function(eventName, handler) {
      const upper = eventName.toUpperCase();
      const ctx = getSTCtx();
      const et = ctx?.eventTypes || mainWin.event_types || window.event_types;
      const helper = typeof tavern_events !== 'undefined' ? tavern_events : window.tavern_events;
      const fallback = upper === 'CHAT_CHANGED' ? 'chat_id_changed' : upper === 'GENERATION_AFTER_COMMANDS' ? upper : eventName;
      const mappedKey = (et && (et[upper] || et[eventName])) || (helper && helper[upper]) || fallback;
      const es = ctx?.eventSource || mainWin.eventSource || window.eventSource;
      // 原生监听可直接修改 ST 本次请求。只订阅一次；脚本被关闭时注销原生监听。
      function nativeSubscribe() {
        if (!es || typeof es.on !== 'function') return false;
        es.on(mappedKey, handler);
        disposers.push(function() {
          if (typeof es.removeListener === 'function') es.removeListener(mappedKey, handler);
          else if (typeof es.off === 'function') es.off(mappedKey, handler);
        });
        return true;
      }
      try {
        if (['chat_completion_prompt_ready','generate_after_data','chat_completion_settings_ready','stream_token_received'].includes(eventName) &&
          (es?.removeListener || es?.off) && nativeSubscribe()) return true;
      } catch (e) {}
      try {
        if (typeof eventOn === 'function') {
          const listener = eventOn(mappedKey, handler);
          if (listener && typeof listener.stop === 'function') disposers.push(function() { listener.stop(); });
          return true;
        }
      } catch (e) {}
      try { return nativeSubscribe(); } catch (e) { return false; }
    };
    let turn = null;
    let sentView = null;
    let pendingSettings = null;
    let lastReceived = null;
    let _quietTurn = false;
    function endMoonTurn() { turn = null; pendingSettings=null; _quietTurn = false; }
    if (typeof window.addEventListener === 'function') window.addEventListener('pagehide', function() {
      moonInvalidateTimeline();
      endMoonTurn();
      disposers.splice(0).forEach(function(stop) { try { stop(); } catch (e) {} });
      clearMoonPrompts();
    }, { once: true });
    trySubscribe('worldinfo_entries_loaded', function(lores) {
      try {
        if (!Array.isArray(lores)) return lores;
        /* 记录本轮真正被酒馆激活的世界书条目，只供新登场角色等功能使用，不能作为时间线来源 */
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
    trySubscribe('message_received', function(index, type) {
      const scope = captureMoonChat();
      if (!isMoonChatCurrent(scope) || _quietTurn || ['quiet', 'impersonate', 'first_message'].includes(type)) return;
      const latest = getLatestAiMessage();
      if (!latest || latest.msg.is_system || (Number.isInteger(index) && index !== latest.idx)) return;
      // 同一条回复可能被重复通知，清洗后的正文也要认作同一条，不能顶掉建档回执。
      const signature = latest.idx + ':' + stableFeatureHash(normalizeClockSigText(latest.msg.mes));
      if (!sentView && lastReceived && isMoonChatCurrent(lastReceived.scope) && lastReceived.signature === signature) return;
      lastReceived = { scope, signature };
      isWaitingForExtraModel = false;
      endMoonTurn();
      // 终幕 / 后日谈导演指令只作用于玩家发起结算后的那一轮生成。
      // 旧实现只在成功渲染 [GalgameEnding|...] 时清空，AI 若没输出合规标签，
      // 这条「最高优先级」指令会一直留在后续每轮 prompt 里，导致持续写结局 / 后日谈。
      try {
        callSetPrompt(PROMPT_KEY + '_ending_director', '', 0, 0, false);
        callSetPrompt(PROMPT_KEY + '_epilogue_director', '', 0, 0, false);
      } catch (e) {}
      const current = sentView && isMoonChatCurrent(sentView.scope) ? sentView : null;
      const view = current ? current.view : undefined;
      const sample = moonCaptureReply(latest,current);
      sentView = null;
      onGenerationEnd(view,sample).then(function() {
        if (!isMoonChatCurrent(scope)) return;
        if (!turn && !_quietTurn) primeMoonChat();
      }).catch(function(e) { try { console.warn('[Doki] 回复后处理失败：', e); } catch (ignore) {} });
      // Galgame 沉浸层：只记记忆、接收第三方图片、刷新展示，不碰聊天记录
      try { onGalMessageReceived(galLatestAiIndex()); } catch (e) {}
      /* 掌机：这一轮 AI 回完了——响一声，让掌机把这一局存下来。
         只有真的在掌机里跑着卡带时才动（判断在 pocketAfterAiReply 里）。 */
      try { if (typeof pocketAfterAiReply === 'function') pocketAfterAiReply('message_received'); } catch (e) {}
    });
    /* generation_ended 比 message_received 更早一点点到，两个都挂上、内部去抖；
       有些酒馆版本没有这个事件，trySubscribe 订阅失败就只剩上面那一条。 */
    trySubscribe('generation_stopped', function() { sentView = null; endMoonTurn(); });
    trySubscribe('generation_ended', function() {
      endMoonTurn();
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
    // 在当前聊天中途启用不会再收到 CHAT_CHANGED。挂载时先预备，真正生成时按最新档案重建。
    function prepareMoonOutput(scope) {
      if (!isMoonChatCurrent(scope)) return null;
      if (moonEndingActive()) {
        callSetPrompt(PROMPT_KEY + '_director', '', 0, 0, false);
        callSetPrompt(PROMPT_KEY + '_bootstrap', '', 0, 0, false);
        callSetPrompt(PROMPT_KEY + '_voice', '', 0, 0, false);
        return null;
      }
      armBootstrapIfNeeded('inject');
      const plan = moonRoundPlan();
      const note = injectVoiceTagReminder(plan);
      let evidence = '', compact = '';
      if (plan.needsBoot) {
        try {
          const profiles = readMoonOpeningProfiles();
          evidence = buildMoonEvidence(plan, profiles, false);
          compact = buildMoonEvidence(plan, profiles, true);
        } catch (e) { console.warn('[月相] 未能读取建档人设', e); }
      }
      injectBootstrapPrompt(plan, evidence);
      let view = null, director = '';
      try {
        view = moonDirectorView(readMvuLatest().stat_data);
        director = moonDirectorPrompt(view);
      } catch (e) { console.warn('[月相] 生成剧情指引失败', e); }
      callSetPrompt(PROMPT_KEY + '_director', director, 0, 0, false);
      return { scope: scope, note: note, evidence: compact, director: director, view: view, expect: plan.present.slice(), boot:plan.needsBoot };
    }
    function warmTimeline() {
      if (!getChatStateKey() || moonDirectorPause() || getSettings().timelineEnabled === false) return;
      const key = moonBookScope();
      moonLoadCardTimeline(false).then(function(data) {
        if(!data || !moonBooksCurrent(key) || turn || sentView || _quietTurn || moonDirectorPause())return;
        callSetPrompt(PROMPT_KEY+'_director',moonDirectorPrompt(moonDirectorView(readMvuLatest().stat_data)),0,0,false);
      }).catch(function(e) {console.warn('[月相] 读取当前卡时间线失败',e);});
    }
    function bindingChanged() {
      moonInvalidateTimeline();
      callSetPrompt(PROMPT_KEY+'_director','',0,0,false);
      warmTimeline();
    }
    ['worldinfo_settings_updated','worldinfo_updated','character_edited'].forEach(function(ev){trySubscribe(ev,bindingChanged);});
    function primeMoonChat() {
      if (turn || _quietTurn || !getChatStateKey()) return;
      try { prepareMoonOutput(captureMoonChat()); warmTimeline(); }
      catch (e) { console.warn('[月相] 预备状态块失败', e); }
    }
    refreshDirectorPrompts = function() {
      if (_quietTurn) return;
      // 即刻撤掉通用规则、词条里的相关引导。已排队的请求不能用补注把导演加回来。
      if (turn) { turn.director = ''; turn.view = null; }
      if (sentView) sentView.view = null;
      if (_injectReport.items.some(function(i) { return i.key === CORE_PROMPT_KEY; })) injectCorePrompt();
      if (_injectReport.items.some(function(i) { return i.key === GLOSSARY_PROMPT_KEY; })) injectGlossaryPrompt();
      if (!turn && moonDirectorEnabled()) primeMoonChat();
      saveInjectReport();
    };
    function runPromptInjectionSequence(scope) {
      resetRoundInjectedText();
      // 某条可选规则异常时不得中断本轮建档与格式提醒。
      function run(fn) {
        try { fn(); } catch (e) { console.warn('[月相] 提示注入失败', fn.name, e); }
      }
      if (!moonEndingActive()) {
        run(injectCardModeNotice);
        run(injectEventPrompt);
      } else {
        callSetPrompt(PROMPT_KEY + '_cardmode', '', 0, 0, false);
        callSetPrompt(PROMPT_KEY + '_event', '', 0, 0, false);
      }
      [injectReversePrompt, injectDungeonPrompt, injectFanficEnhanceNotice, injectSafetyLockStatus,
        injectEnabledBios, injectUserBio, injectMoonWorldbookPrompt].forEach(run);
      run(function restoreAnchor() { const anchor = loadAnchor(); if (anchor) injectFateCollapse(anchor); });
      [injectCorePrompt, injectGlossaryPrompt, injectGalMemoryPrompt,
        injectRelationshipFactsPrompt, injectPocketWorldBook].forEach(run);
      turn = prepareMoonOutput(scope);
      sentView = { scope: scope, view: turn?.view || null, request:turn };
      _injectReport.checked = false;
      _injectReport.repaired = false;
      saveInjectReport();
    }
    function startMoonTurn(type, options, dryRun) {
      if (dryRun || options?.dryRun) return;
      turn = null;
      sentView = null;
      pendingSettings=null;
      _quietTurn = ['quiet', 'impersonate'].includes(String(type || '').toLowerCase());
      const scope = captureMoonChat();
      if (_quietTurn || !scope.key) { clearMoonPrompts(); return; }
      try { runPromptInjectionSequence(scope); }
      catch (e) { console.warn('[月相] 准备本轮提示失败', e); }
    }
    trySubscribe('generation_started', startMoonTurn);
    trySubscribe('generation_after_commands', async function(type, options, dryRun) {
      if (dryRun || options?.dryRun) return;
      // 支持只有后一个事件的宿主，以及命令执行期间被清空的扩展提示。
      const ep = getSTCtx()?.extensionPrompts;
      if (!turn || !isMoonChatCurrent(turn.scope) || (ep && !ep[PROMPT_KEY + '_voice']?.value)) {
        startMoonTurn(type, options, dryRun);
      }
      // 首轮也等待当前卡的定向读取。只有仍在组装的这一个正常请求可以更新提示。
      const active = turn;
      if (!active || moonDirectorPause() || getSettings().timelineEnabled === false) return;
      const revision = moonDirectorRevision;
      try {
        const data = await moonLoadCardTimeline(false);
        if (!data || active!==turn || !isMoonChatCurrent(active.scope) || revision!==moonDirectorRevision || moonDirectorPause()) return;
        if(getCoreRuleMode()==='auto') injectCorePrompt();
        active.view = moonDirectorView(readMvuLatest().stat_data);
        active.director = moonDirectorPrompt(active.view);
        callSetPrompt(PROMPT_KEY+'_director',active.director,0,0,false);
        sentView = {scope:active.scope,view:active.view,request:active};
      } catch(e) {console.warn('[月相] 本轮未能读取绑定书',e);}
    });
    // 现代 ST 的 generateRaw 也发 ready，但只有正常 Generate 会发 after_data。
    // 避免斜杠命令内嵌的独立请求在普通轮开始后误收本聊天的人设。
    function checkPreparedRequest(data,field) {
      if (!turn || !verifyMoonPrompt(turn,data,field))return;
      // ST 发送前会复制 messages 数组，但保留消息对象。只跟踪本次普通生成，避免把人设补进并发的独立请求。
      if (Array.isArray(data[field])) {
        const refs = new WeakSet(data[field].filter(function(m){return m && typeof m==='object';}));
        pendingSettings = {request:turn, refs};
      }
    }
    if (!getSTCtx()?.eventTypes?.GENERATE_AFTER_DATA) {
      trySubscribe('chat_completion_prompt_ready',function(data){
        try { checkPreparedRequest(data,'chat'); } catch(e) { console.warn('[月相] 检查聊天请求失败',e); }
      });
    }
    trySubscribe('generate_after_data',function(data,dryRun){
      if(dryRun || data?.dryRun)return;
      try { checkPreparedRequest(data, data?.prompt!=null?'prompt':Array.isArray(data?.messages)?'messages':'input'); }
      catch(e){console.warn('[月相] 检查组装请求失败',e);}
      turn=null;
    });
    trySubscribe('chat_completion_settings_ready',function(data){
      const match=pendingSettings;
      if(!match || !Array.isArray(data?.messages) || data.dryRun || data.json_schema ||
        ['quiet','impersonate'].includes(String(data.type || '').toLowerCase()) ||
        !data.messages.some(function(m){return m && match.refs.has(m);}))return;
      pendingSettings=null;
      if(!isMoonChatCurrent(match.request.scope) || sentView?.request!==match.request)return;
      try { verifyMoonPrompt(match.request,data,'messages'); }
      catch(e){console.warn('[月相] 检查发送参数失败',e);}
    });
    // ST 的原生事件提供当前已生成的完整字符串，发生在 AI 输出正则之前。仅保留当前轮的尾部。
    trySubscribe('stream_token_received',function(text){
      if (!sentView?.request || typeof text!=='string' || _quietTurn)return;
      sentView.streamTail=text.slice(-24576);
    });
    function resetReceivedMessage() { lastReceived = null; onMessageDeletedOrSwiped(); }
    trySubscribe('message_deleted', resetReceivedMessage);
    trySubscribe('message_swiped', resetReceivedMessage);
    trySubscribe('chat_changed', function(chatId) {
      // 先让旧任务失效。即使 A → B → A，旧 A 的模型结果也不能写回。
      const epoch = ++moonChatEpoch;
      moonAwaitingId = moonId(chatId);
      sentView = null;
      moonInvalidateTimeline();
      endMoonTurn();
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
        // 部分宿主在切换回调结束后才换入实际聊天头。预读过早会把旧版缓存认领到临时文件。
        // 若玩家立即发言，生成事件会同步准备本轮提示。
        afterMoonChat(scope, function() { if (!sentView) primeMoonChat(); }, 0);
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
    primeMoonChat();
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
        const alreadyHasPlaceholder = /^\s*\r?\n\s*s\s*$/.test(suffix);
        const isAtEnd = /^\s*$/.test(suffix);
        if (isAtEnd && !alreadyHasPlaceholder) {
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
  const GALGAME_ENDING_XML_RE = /(?:<|&lt;)GalgameEnding(?:\s+(?:(?!&gt;)[^>])*)?(?:>|&gt;)([\s\S]*?)(?:<\/|&lt;\/)GalgameEnding(?:>|&gt;)/gi;
  const GALGAME_EPILOGUE_BRACKET_RE = /[\[\u3014\u3010\uff3b]\s*GalgameEpilogue\s*[|｜:\uff1a]([\s\S]*?)[\]\u3015\u3011\uff3d]/gi;
  const GALGAME_EPILOGUE_XML_RE = /(?:<|&lt;)GalgameEpilogue(\s+(?:(?!&gt;)[^>])*)?(?:>|&gt;)([\s\S]*?)(?:<\/|&lt;\/)GalgameEpilogue(?:>|&gt;)/gi;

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

