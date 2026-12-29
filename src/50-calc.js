  /* 时钟指纹用的文本：把脚本自己会删掉的东西先抠干净。

     为什么要这一步 —— 同一楼层 message_received 可能触发两次（再来一次 / 手滑）。
     以前指纹直接哈希原文，可原文在处理过程中会被清洗（标签、s 占位、
     后台变量行全被删），于是第二次算出来的指纹不同，被当成新楼层，
     时钟又走 10 分钟、回合又 +1。玩家看到的就是「刷新一下时间就变了」。
     只要两次拿到的都是「清洗后等价」的文本，指纹就稳定。 */
  function normalizeClockSigText(text) {
    let t = String(text || '');
    /* v5.21.11：先整块剥掉 [MoonPhase]...[/MoonPhase] / <MoonPhase>… 与孤立 [角色|名] 块。
       以前这里只抠单行标签 —— 而 stripSylveinaTagsFromMessage() 会把整块一起删掉，
       于是「剥离前」和「剥离后」同一楼层算出来的归一化文本不一样、指纹不一样：
       时钟再走 10 分钟、_回合 再 +1，judgeRollbackIfStale 还会把刚加的好感当过期回滚。 */
    try {
      if (typeof stripMoonOrphanBlocksFromText === 'function') {
        const blk = stripMoonOrphanBlocksFromText(t);
        if (blk && typeof blk.text === 'string') t = blk.text;
      }
    } catch (e) {}
    /* 六类「给脚本算账用」的标签全要抠掉：Sylveina / 肉体 / 嫉妒 / 转折 / 事件 / 判定，
       外加 v5.21.5 的 [建档|…]（A0d 建档线自己也会把这行删掉，同样要等价）。 */
    const tagRes = [
      SYLVEINA_TAG_GLOBAL_RE,
      JUDGE_TAG_GLOBAL_RE,
      DIM_TAG_GLOBAL_RE,
      EVENT_TAG_GLOBAL_RE,
      TURN_TAG_GLOBAL_RE,
      VOICE_TAG_GLOBAL_RE,
      /[\[\u3014\u3010\uff3b]\s*初见\s*[|｜\u4e28\u2223][^\]\u3015\u3011\uff3d\r\n]*[\]\u3015\u3011\uff3d]/gi,
      (typeof BOOTSTRAP_TAG_GLOBAL_RE !== 'undefined') ? BOOTSTRAP_TAG_GLOBAL_RE : null
    ];
    for (let i = 0; i < tagRes.length; i++) {
      try { if (tagRes[i]) t = t.replace(tagRes[i], ''); } catch (e) {}
    }
    /* 反向模式的任务板行 */
    t = t.replace(/(?:^|\r?\n)[ \t]*\[板\][^\r\n]*/gi, '');
    /* 后台变量行 / MVU 块 / 状态占位 */
    t = t.replace(/(?:^|\r?\n)\s*(?:角色\.[^\r\n=]+=[^\r\n]*|世界\.时间=[^\r\n]*|<UpdateVariable>[\s\S]*?<\/UpdateVariable>|<StatusPlaceHolderImpl\s*\/>)/gi, '');
    /* 单独一行的 s（sanitize 补的占位，也会被删） */
    t = t.replace(/(?:^|\r?\n)[ \t]*s[ \t]*(?=\r?\n|$)/gi, '');
    return t.replace(/\s+/g, ' ').trim();
  }


  async function runMoonCalculation(created = [], view, sample) {
    try {
      const scope = captureMoonChat();
      if (!isMoonChatCurrent(scope)) return;
      /* 冷冻到点 + 排着一个强制副本 → 直接拽进去，不再问玩家（用户定的）。
         这一轮先返回：手上这份回复是主线写的，不能拿来当副本第一回合。 */
      if (typeof dungeonIsOn === 'function' && !dungeonIsOn()
        && typeof dungeonTryForceStart === 'function') {
        try {
          const forced = dungeonTryForceStart();
          if (forced) {
            try { toast('主神空间把你直接塞进了「' + forced.name + '」，没得选', 'warning'); } catch (e) {}
            return;
          }
        } catch (e) {}
      }
      /* 副本先于一切数据检查处理：副本里可能根本没有主线角色在说话（单人探索、
         或者角色已经阵亡成幽灵），但回合和判定照样要走。放后面会被 stat_data 的早退挡掉。 */
      const inDungeon = (typeof dungeonIsOn === 'function' && dungeonIsOn());
      if (inDungeon) {
        const dgLatest = getLatestAiMessage();
        const dgText = dgLatest && dgLatest.msg ? String(dgLatest.msg.mes || '') : '';
        const dgIdx = dgLatest ? dgLatest.idx : null;
        try { dungeonTick(dgIdx); } catch (e) {}
        try {
          const dg = dungeonApplyRuled(dgText, dgIdx);
          /* 扣血必须当场喊一声：玩家在聊天里，不会没事去开面板 */
          if (dg && dg.hit && dg.hit !== 'none') {
            const label = dg.hit === 'fatal' ? '严重违规' : (dg.hit === 'major' ? '中等违规' : '轻微违规');
            if (dg.exited) {
              toast(label + ' —— 你被拖出了副本，这一局算失败', 'error');
            } else {
              toast(label + '  −' + dg.dmg + (dg.down ? '　同行者倒下了' : ''), 'warning');
            }
          }
        } catch (e) {}
      }

      const data = readMvuLatest();
      if (!data || !data.stat_data || !data.stat_data.角色) return;
      const statData = data.stat_data;
      const chars = statData.角色;
      const world = statData.世界 || (statData.世界 = { 时间: '2000年01月01日 · 星期六 · 00:00', _内部流逝天数: 0, _上次推进时间: '2000年01月01日 · 星期六 · 00:00' });
      const mode = getCurrentMode();
      const latestAi = getLatestAiMessage();
      const latestAiText = sample?.body ?? (latestAi && latestAi.msg ? String(latestAi.msg.mes || '') : '');
      const activeCharNames = Object.keys(chars).filter(function(k) {
        return k !== '示例角色' && k !== 'You' && k !== '你' && chars[k] && !isCharSkeleton(chars[k]);
      });
      // 普通剧情不依赖任何角色档案。开场白已经在 onGenerationEnd 排除。
      if (!latestAi || latestAi.msg.is_system) return;
      if (view === undefined && !inDungeon) view = moonDirectorView(statData);
      {
        ensureWorldClockFields(world);
        const clockSig = latestAi ? 'f' + latestAi.idx + ':' + stableFeatureHash(normalizeClockSigText(latestAiText)) : 't:' + String(world.时间 || '');
        // 同一楼层只推进一次时钟，避免 message_received 与 generation_ended 重复结算
        if (world._lastClockSig !== clockSig && world._lastClockFloor !== latestAi.idx) {
          world._lastClockFloor = latestAi.idx;
          /* _回合 是主线的计数，副本不吃它 —— 副本自己按回合记在 run 里 */
          if (!inDungeon) world._回合 = Math.max(0, Math.floor(Number(world._回合) || 0)) + 1;
          const clockInfo = advanceWorldClock(world, latestAiText);
          world._lastClockSig = clockSig;
          if (clockInfo.ok) {
            statData._最后推进 = { 来源: clockInfo.source, 分钟: clockInfo.minutes, 天数: clockInfo.days, 是否拦截: clockInfo.clamped, 到: clockInfo.to, 被拦下的目标: clockInfo.blockedTo || '' };
            /* 走了多久就往存活倒计时里加多久：AI 写过夜，倒计时直接跳过去 */
            if (inDungeon) {
              try { dungeonAddElapsed(clockInfo.minutes); } catch (e) {}
            }
          }
          /* 夹回必须出声。以前这里是静默的：AI 写「次日清晨」、脚本只推 10 分钟、那行时间还被从正文删了，
             玩家看到的是「时钟几乎不动、AI 说的话少了一句」，像坏了。现在给一句人话。
             副本里不弹：那句话是给主线时间跳越用的，副本里只会打断气氛。 */
          if (clockInfo.clamped && !inDungeon) {
            try {
              toast('时间被脚本挡住了：AI 想推到 ' + (clockInfo.blockedTo || '很后面') + '，这轮只走了 ' + clockInfo.minutes + ' 分钟。要跨天就在你的话里写「第二天」。', 'warning');
            } catch (e) {}
          }
        }
      }
      const currentTime = world.时间 || '';
      // 时钟已经推进，先处理到期周期，再结算本轮好感度，避免跨周后仍吃旧周额度。
      const countdownActions = checkAllCountdowns(statData);

      const changedChars = [];
      const stageChangedChars = [];
      const weeklyBlockedChars = [];
      /* 冷却中那几个角色也记一笔 —— 否则「连加 3 次被锁」这一轮在结算留痕里
         长得和「AI 没写标签」一模一样，玩家会以为脚本没跑。 */
      const cooldownChars = [];
      const gateLogs = [];
      const achievementRequests = [];
      const endingRequests = [];
      /* 指纹和时钟走同一套归一化：两边口径不一致，就会出现「时钟认了、判定不认」
         或者反过来 —— 同一楼层被算两遍。 */
      const turnSignature = latestAi ? String(latestAi.idx) + ':' + stableFeatureHash(normalizeClockSigText(latestAiText)) : stableFeatureHash(String(currentTime));
      /* v5.21.2：老标签 [Sylveina|L|+|3.5] 废弃，逐轮结算只剩判定标签一条通道。
         这里不再解析它的数值；正则仍在 60-listeners 里负责把正文中的残留标签剥掉，
         否则老存档里 AI 惯性写出来的标签会直接显示给玩家。 */
      const parsedTags = [];
      /* 分维度标签单独收一份。以前四维里只有 E 会动，根因就在这里：
         注入只教 AI 写 [Sylveina|…]，解析器又把维度默认成 'E'，
         于是 P / I 永远等不到属于自己的那条标签，状态卡上两个数从建档起就没变过。 */
      const parsedDimTags = (typeof extractAllDimTags === 'function') ? extractAllDimTags(latestAiText) : [];
      /* 判定标签：AI 只描述「这轮发生了什么」（类型 / 心情 / 方向 / 程度 / 依据），
         数值由 47-judge.js 算。这是 v5.20.0 的主通道。 */
      const parsedJudgeTags = (typeof extractAllJudgeTags === 'function') ? extractAllJudgeTags(latestAiText) : [];
      /* 回落不再看游戏日：P / I 都是「每回合退一个小数」，
         记账用的是本轮签名，所以同一轮重复结算不会重复扣。
         游戏日仍然照常推进，只是跟回落脱钩了。 */
      const primaryTarget = pickPrimaryTarget(chars, activeCharNames);
      /* 判定标签先做一对一分配：一条只能归一个角色。
         以前在循环里按角色各自 indexOf 子串匹配，「长谷川」和「长谷川茗」会同时认领同一条，
         同一条回复被算两次。 */
      const judgeAssign = (typeof assignJudgeTags === 'function')
        ? assignJudgeTags(parsedJudgeTags, activeCharNames, primaryTarget)
        : {};
      /* 维度标签同样按条分配：一条 [肉体|长谷川茗|…] 不能同时加到「长谷川」身上 */
      const dimAssign = (typeof assignDimTags === 'function')
        ? assignDimTags(parsedDimTags, activeCharNames, primaryTarget)
        : {};
      /* 一个 [初见|…] 标签只能被消费一次。
         本轮如果有刚建档、还没吃过初见骰的人，就先把标签留给他们中的一个；
         老存档里 _firstMeetDone=false 的角色不许截胡，否则新人只能吃兜底档位。 */
      const firstMeetPending = activeCharNames.filter(function(n) {
        const c = chars[n];
        return c && c._quota && c._quota._初见待结算 === true && needsFirstMeet(c);
      });
      const firstMeetTagOwner = firstMeetPending.length ? firstMeetPending[0] : null;

      if (!inDungeon && view && !view.paused && view.revision === moonDirectorRevision && moonDirectorEnabled() && world._eventState?.最后楼层 !== latestAi.idx) {
        if (!isMoonChatCurrent(scope)) return;
        try {
          const title = parseMoonPhaseBlocks(latestAiText).world.事件;
          const award = view.revision === moonDirectorRevision && moonDirectorEnabled() && (!view.bookKey || moonBooksCurrent(view.bookKey))
            ? processEventSystem(statData, view, latestAi.idx, title, moonDirectorTimeline(), moonDirectorRule()) : null;
          if (award) achievementRequests.push(award);
        } catch (e) { console.warn('[月相] 全局事件推进失败', e); }
      }

      for (const name of activeCharNames) {
        const ch = chars[name];
        // 首次建档的初值已含本轮事实。即使模型多写判定，也不能在同轮再算一次。
        if (!isMoonArchiveReady(ch) || created.includes(name)) continue;
        if (!ch._quota) ch._quota = {};
        const oldRBeforeTurn = Number(ch.阶段值) || 0;
        const oldEBeforeTurn = Number(ch.好感度) || 0;

        /* 三段式自动建档的 0 分新人：初见骰延后到第一次真正生效的正向判定，
           不在开场、建档或普通回合流逝时预掷。已有关系不再重复结算初见。 */
        const firstMeetDue = needsFirstMeet(ch);
        const deferFirstMeet = firstMeetDue && ch._quota._初见等首次加好感 === true && ch._quota._初见待结算 === true;
        if (firstMeetDue && !deferFirstMeet) {
          try {
            /* 初见骰子：建档时会当场掷一次并清掉「待结算」标记。
               这里兜的是另一种情况——建档当时写入失败、或者角色那时还没到场，
               标记还挂着；只要这一轮文本点到了名字，就地补掷，不再无限期等 AI 标签。
               老存档没有这个标记，仍然只认 AI 写的 [初见|…]，不会被二次收费。 */
            const fmPending = ch._quota._初见待结算 === true;
            const fmResult = await processFirstMeetForChar(name, ch, mode, fmPending ? {
              allowScriptRoll: true,
              force: true,
              noTag: firstMeetPending.length > 0 && name !== firstMeetTagOwner,
              source: latestAiText.indexOf(name) >= 0 ? '入场补掷（点名）' : '入场补掷（在场）'
            } : { noTag: firstMeetPending.length > 0 });
            if (!isMoonChatCurrent(scope)) return;
            if (fmResult) gateLogs.push({ type: 'event_update', char: name, event: { type: 'first_meet', result: fmResult } });
          } catch (e) {}
        }
        try {
          const dbResult = await processDebuffIfTagged(name, ch, mode);
          if (!isMoonChatCurrent(scope)) return;
          if (dbResult) gateLogs.push({ type: 'event_update', char: name, event: { type: 'debuff', result: dbResult } });
        } catch (e) {}

        /* 转折标签已废弃（v5.21.2）：它让 AI 直接给 ±30 的数值，与「值由脚本算」冲突。
           「剧情大翻页」现在用判定标签的「重大 + 极大」表达，脚本照样只认它自己的算法。 */
        /* ── 按回复判定（v5.20.0）─────────────────────────────────
           优先级：转折 > 判定 > 普通标签。
           转折是「AI 明确说这是剧情翻页，一次性给大分」，压过逐次判定；
           判定在跑的时候不再认普通标签，否则同一轮算两遍。
           去重靠 applyJudge 内部的「楼层号 + 签名」，不是靠 _quota 上的临时标记 ——
           后者在 swipe / 刷新后会被清掉，导致同一条回复再结算一次。 */
        let judgeApplied = null;
        if (typeof applyJudge === 'function' && typeof pickJudgeTagForCharacter === 'function') {
          const jTag = judgeAssign[name] || null;
          const jFloor = latestAi ? Number(latestAi.idx) : -1;
          if (jTag) {
            judgeApplied = applyJudge(ch, jTag, mode, { floorIdx: jFloor, sig: turnSignature });
            if (judgeApplied && judgeApplied.dup) {
              judgeApplied = null;                       // 已结算过，别再动
            } else if (judgeApplied) {
              if (judgeApplied.cooldown) {
                /* 用户要求的格式：+0（冷却中，还剩 N 回合）
                   后面补当前好感与阶段，一个 toast 说完，不用再去翻状态卡。 */
                cooldownChars.push(name + '（' + judgeApplied.cooldown.kind + '向冷却，剩 ' + judgeApplied.cooldown.left + ' 回合）');
                try {
                  const _st = judgeApplied.stage ? judgeApplied.stage.name : '';
                  toast(name + ' 好感 +0（冷却中，还剩 ' + judgeApplied.cooldown.left + ' 回合）'
                    + ' · 当前 ' + formatEShow(judgeApplied.after) + (_st ? ' · ' + _st : ''), 'info');
                } catch (e) {}
              } else if (judgeApplied.delta !== 0) {
                changedChars.push({
                  name: name, field: '好感度',
                  delta: judgeApplied.delta, newValue: judgeApplied.after,
                  reason: judgeApplied.dir + '向·' + judgeApplied.degree + '（' + judgeApplied.stage.name + '）'
                });
              } else if (judgeApplied.blocked) {
                /* 满 100 / 到底 -100：这一分加不进去。留痕里要说清是「结算规则拦的」，
                   不要让玩家以为 AI 又漏写标签了。 */
                weeklyBlockedChars.push(name + '（' + formatEShow(judgeApplied.after) + '，已' + (judgeApplied.blocked === '已封顶' ? '满' : '触底') + '）');
              }
            }
          }
        }
        /* 初见骰只认第一次真正生效的正向涨分：无变化、负向、冷却、单纯过一轮都不掷。 */
        if (deferFirstMeet && judgeApplied && !judgeApplied.dup && Number(judgeApplied.delta) > 0) {
          try {
            const fmResult = await processFirstMeetForChar(name, ch, mode, {
              allowScriptRoll: true,
              force: true,
              source: '首次涨好感'
            });
            if (!isMoonChatCurrent(scope)) return;
            if (fmResult) {
              gateLogs.push({ type: 'event_update', char: name, event: { type: 'first_meet', result: fmResult } });
              for (let ci = changedChars.length - 1; ci >= 0; ci--) {
                const cc = changedChars[ci];
                if (cc && cc.name === name && cc.field === '好感度') {
                  cc.delta = roundCent(Number(fmResult.newE) - Number(judgeApplied.before));
                  cc.newValue = Number(fmResult.newE);
                  cc.reason = String(cc.reason || '') + '＋初见骰';
                  break;
                }
              }
            }
          } catch (e) {}
        }
        /* v5.21.2：老标签废弃后，_lastRoll 改由判定标签驱动。
           写 _applied: true —— 数值已经由 applyJudge 结算过，
           下面那段 computeCharDelta 只处理「未结算」的 roll，不会重复加。 */
        const latestFloorIdx = latestAi ? Number(latestAi.idx) : -1;
        const floorNotRewound = (ch._quota._lastCalcFloor === undefined) || (latestFloorIdx >= Number(ch._quota._lastCalcFloor));
        if (judgeApplied && ch._quota._lastCalculatedTurnSig !== turnSignature && floorNotRewound) {
          const evType = judgeApplied.type || '日常';
          ch._lastRoll = {
            事件类型: evType,
            方向: judgeApplied.dir === '负' ? '负向' : '正向',
            主维度: 'E',
            基础值: Math.abs(Number(judgeApplied.delta) || 0),
            _applied: true,
            _turnSig: turnSignature,
            _来源: '判定标签'
          };
          if (evType === '重大' || evType === '彩蛋') {
            achievementRequests.push({ charName: name, eventType: '重大事件', reason: '判定为' + evType, key: turnSignature + '::' + name + '::major' });
          }
          ch._quota._lastCalculatedTurnSig = turnSignature;
          if (latestFloorIdx >= 0) ch._quota._lastCalcFloor = latestFloorIdx;
        }

        const lastRoll = readLastRoll(ch);
        if (lastRoll && lastRoll.主维度 && !lastRoll._applied) {
          ch._quota._preRollSnapshot = {
            好感度: Number(ch.好感度) || 0,
            肉体值: Number(ch.肉体值) || 0,
            阶段值: Number(ch.阶段值) || 0,
            嫉妒值: Number(ch.嫉妒值) || 0,
            turnSig: turnSignature
          };
          if (lastRoll.事件类型 === '重大') {
            achievementRequests.push({ charName: name, eventType: '重大事件', reason: String(lastRoll.主维度) + '向剧烈转折', key: turnSignature + '::' + name + '::major' });
          }
          const result = computeCharDelta(ch, lastRoll, mode);
          if (result && result.delta !== 0) {
            ch[result.fieldName] = result.newValue;
            changedChars.push({ name: name, field: result.fieldName, delta: result.delta, newValue: result.newValue });
          }
          // 保留 _lastRoll 供阶段门判定与面板「🎲 属性点重掷」读取，仅标记已结算
          ch._lastRoll = {
            事件类型: lastRoll.事件类型,
            方向: lastRoll.方向,
            主维度: lastRoll.主维度,
            基础值: lastRoll.基础值,
            // 越权留痕要跟着走，否则面板/自检里看不到这一轮 AI 写了什么
            _脚本校准: lastRoll._脚本校准 || null,
            _applied: true,
            _turnSig: turnSignature
          };
          ch._quota._lastCalculatedTurnSig = turnSignature;
          if (latestFloorIdx >= 0) ch._quota._lastCalcFloor = latestFloorIdx;
        }

        /* ── P / I：分维度标签，走和 E 同一条 computeCharDelta ─────────
           复用是为了共享「方向 / 负向系数 / 深渊惩罚 / 舍入」这几条规则，
           但门槛和上限是各维自己的（写在 computeCharDelta 里）：

           肉体 —— 不夹。AI 写多少就结算多少，也没有周上限。
             用户要的是「一口气加很多，也能一口气减很多」，这里再套一个
             单轮上限就把这个手感削平了。
           嫉妒 —— 单轮夹 5。它是唯一一个「剧情里随口一句就能写一条」的维度，
             不夹的话二十轮就顶到 100。

           这里不用 clampBaseToEventRange：那是按「日常 0.5~2.0」给 E 定的，
           套到肉体上会让「一场吻戏」和「递了杯水」拿到一样的增量。 */
        try {
          const dimTags = dimAssign[name] || [];
          if (dimTags.length) {
            if (!ch._quota._dimSig || typeof ch._quota._dimSig !== 'object') ch._quota._dimSig = {};
            for (const dt of dimTags) {
              if (ch._quota._dimSig[dt.dimension] === turnSignature) continue;
              const esTypeD = judgeAssign[name]?.type || dt.eventType || '日常';
              const resolvedD = (esTypeD === '重大' || esTypeD === '彩蛋') ? '重大' : (esTypeD || '日常');
              const rawBase = Math.abs(Number(dt.baseValue) || 0);
              const baseD = dt.dimension === 'I' ? Math.min(rawBase, 5) : rawBase;
              const dimResult = computeCharDelta(ch, {
                主维度: dt.dimension,
                基础值: baseD,
                方向: dt.direction || '正向',
                事件类型: resolvedD
              }, mode);
              if (dimResult && dimResult.delta !== 0) {
                ch[dimResult.fieldName] = dimResult.newValue;
                changedChars.push({ name: name, field: dimResult.fieldName, delta: dimResult.delta, newValue: dimResult.newValue });
              }
              ch._quota._dimSig[dt.dimension] = turnSignature;
            }
          }
          /* 嫉妒自然回落：这一轮没收到 [嫉妒] 就按「每回合回落」往下掉一点点。
             不进 changedChars —— 每回合弹一条「嫉妒 -0.1」比不弹更烦；
             面板在函数末尾统一刷新，玩家打开就能看到。
             有标签的那轮不降，但要把这一轮记下来，否则同轮重结算会补扣一次。 */
          const gotEnvyTag = dimTags.some(function(t) { return t.dimension === 'I'; });
          if (gotEnvyTag) {
            try { applyEnvyDecay(ch, turnSignature, { markOnly: true }); } catch (e) {}
          } else {
            const decay = applyEnvyDecay(ch, turnSignature);
            if (decay) { try { console.log('[Doki] 嫉妒回落：', name, decay.oldValue, '→', decay.newValue, '（每回合 ' + decay.base + '）'); } catch (e) {} }
          }
          /* 欲望同一条口径：这一轮没收到 [肉体] 就退一小口。
             欲望本来就是即时状态，没有回落就等于只会涨；加上它还能「凭空产生」，
             不设下坡的话几十轮之后就焊死在顶上了。 */
          const gotLustTag = dimTags.some(function(t) { return t.dimension === 'P'; });
          if (gotLustTag) {
            try { applyDesireDecay(ch, turnSignature, { markOnly: true }); } catch (e) {}
          } else {
            const lustDecay = applyDesireDecay(ch, turnSignature);
            if (lustDecay) { try { console.log('[Doki] 欲望回落：', name, lustDecay.oldValue, '→', lustDecay.newValue, '（每回合 ' + lustDecay.base + '）'); } catch (e) {} }
          }
        } catch (e) { try { console.warn('[Doki] 分维度结算失败：', e); } catch (e2) {} }

        const gateLog = processGateForChar(name, ch, currentTime, mode);
        if (gateLog) gateLogs.push(gateLog);
        syncStageWithAffection(ch);
        try { computePlayerConfession(ch, mode, currentTime); } catch (e) {}
        /* 兜底捕捉非判定路径的好感变化（如突破失败惩罚、debuff 扣分、初见补掷等），确保增减必弹窗 */
        try {
          const finalEAfterTurn = Number(ch.好感度) || 0;
          const totalEDiff = roundCent(finalEAfterTurn - oldEBeforeTurn);
          const alreadyLoggedE = changedChars.some(function(item) { return item.name === name && item.field === '好感度'; });
          if (totalEDiff !== 0 && !alreadyLoggedE) {
            const stInfo = getRStageFromE(finalEAfterTurn);
            changedChars.push({
              name: name, field: '好感度', delta: totalEDiff, newValue: finalEAfterTurn,
              reason: stInfo ? stInfo.name : ''
            });
          }
        } catch (e) {}

        const newRAfterTurn = Number(ch.阶段值) || 0;
        if (newRAfterTurn !== oldRBeforeTurn) {
          stageChangedChars.push(name);
        }

        try {
          const ending = isEndingTriggerCondition(name, ch, latestAiText, latestAi ? latestAi.idx : -1);
          if (ending.triggered) endingRequests.push({ charName: name, charData: ch, ending: ending });
        } catch (e) {}
      }

      const ok = await writeMvuLatest(statData, { showLoading: stageChangedChars.length > 0 });
      if (!isMoonChatCurrent(scope)) return;
      if (!ok) { try { console.warn('[Doki] 变量写回失败：', lastWriteError); } catch (e) {} return; }
      if (stageChangedChars.length > 0) {
        try { triggerBioRewriteFor(stageChangedChars); } catch (e) {}
      }
      achievementRequests.forEach(function(request) {
        if (markAchievementTrigger(request.key)) triggerAchievementUnlock(request.charName, request.eventType, request.reason, request.key).catch(function(e) { try { console.warn('[Doki] 成就记录失败：', e); } catch (ignore) {} });
      });
      // 结局只能由玩家在面板主动发起「周目结算」。
      // 旧实现在这里无条件弹「终局报幕确认」窗（窗里就写着后日谈按钮），
      // 完全绕过了 armEndingFlow 闸门，开局第 1、2 楼也会弹。现在只给一次不打断的提示。
      endingRequests.forEach(function(request) {
        if (markEndingPrompted(request.charName, request.ending.type)) {
          try { toast('《' + request.charName + '》可以进行周目结算了 —— 系统面板 → 人物图鉴与存档 → 回忆与结局，点「结算这一局」', 'success'); } catch (e) {}
        }
      });
      if (gateLogs.length) {
        try { injectGateNotice(gateLogs); } catch (e) {}
      }
      if (changedChars.length) {
        try {
          const msg = changedChars.map(function(c) {
            const d = Math.round((Number(c.delta) || 0) * 100) / 100;
            const nv = Math.round((Number(c.newValue) || 0) * 100) / 100;
            return c.name + ' ' + c.field + ' ' + (d >= 0 ? '+' : '') + d + ' → ' + nv
              + (c.reason ? '（' + c.reason + '）' : '');
          }).join('；');
          console.log('[Doki] 数值更新：', msg);
          if (typeof toastAffectionChanges === 'function') {
            toastAffectionChanges(changedChars);
          } else {
            toast('数值更新：' + msg, 'info');
          }
        } catch (e) {}
      }
      /* 攻略模式：五条挂点，全部包在 try 里 —— 这一段坏掉不许影响主结算。 */
      try { reverseSyncRolePoints(changedChars); } catch (e) {}
      try { if (stageChangedChars.length) reverseGrantGateTickets(stageChangedChars); } catch (e) {}
      try { reverseMaybeRefreshShelves(false); } catch (e) {}
      try { reverseCheckAchievements(statData); } catch (e) {}
      try { reverseTickTasks(statData, changedChars); } catch (e) {}
      try {
        saveLastSettle({
          at: Date.now(),
          floor: latestAi ? Number(latestAi.idx) : -1,
          turn: Math.max(0, Math.floor(Number(world._回合) || 0)),
          tags: parsedJudgeTags.length,
          matched: Object.keys(judgeAssign),
          receipt: sample?.receipt || null,
          created: created.slice(),
          hasBlock: parseMoonPhaseBlocks(latestAiText).hasBlock,
          changed: changedChars.map(function(c) { return { name: c.name, field: c.field, delta: c.delta, newValue: c.newValue }; }),
          cooldown: cooldownChars.slice(),
          blocked: weeklyBlockedChars.slice(),
          clamp: statData._最后推进 && statData._最后推进.是否拦截 ? String(statData._最后推进.来源 || '') : ''
        });
      } catch (e) {}
      try { refreshPanel(); } catch (e) {}
      /* 把这一轮实际生效的增量交回去：正文里那个数值徽章要按它改写，
         否则玩家看到「▲ +3」、状态卡只涨 1.5，第一反应就是脚本坏了。 */
      return { countdownActions: countdownActions, changedChars: changedChars, weeklyBlockedChars: weeklyBlockedChars };
    } catch (e) { try { console.warn('[Doki] 计算流程异常：', e); } catch (e2) {} return null; }
  }

  /* 事件导演只作用于本聊天世界。生成前只读计划，收到真实回复后才扣回合、标记时间线。 */
  const MOON_DIRECTOR_MARK = '【月相·全局事件导演】';
  const MOON_DIRECTOR_RULES = {
    Adi: { daily: 8, major: 15, cd: 3, interval: 12, majorDays: 5 },
    And: { daily: 5, major: 10, cd: 3, interval: 10, majorDays: 4 },
    All: { daily: 3, major: 5, cd: 3, interval: 8, majorDays: 3 }
  };
  function moonDirectorRule() { return MOON_DIRECTOR_RULES[getEventPacing()] || MOON_DIRECTOR_RULES.And; }

  // 方向只提供叙事机会，不指定角色、行为或结果。具体事件名可从本轮世界段接收。
  const MOON_DIRECTIONS = {
    日常: [
      ['计划有变', '从已有安排中找一处可以自然变化的小细节，让相关的人有机会一起应对。'],
      ['旧事有了回音', '接住前文一件未办完的小事，让它在当前场景里有一点新进展。'],
      ['意外的交集', '让眼前的环境或共同需求给不同立场的人带来一次自然的交集。'],
      ['新的发现', '把场景中一个容易忽略的细节变成有用的信息，给玩家一个可以追问的机会。']
    ],
    重大: [
      ['局势转变', '让已有矛盾或伏笔产生实际影响，呈现两种都说得通的选择和各自的代价。'],
      ['共同难题', '让已经存在的目标遇到现实阻力，给相关各方留下协作、分歧或退出的余地。']
    ],
    彩蛋: [['意外插曲', '用符合世界观的巧合带出反差或轻松的瞬间，保留原有冲突和人物分寸。']]
  };

  // 本局偏好单独保存，避免结算过程中把开关和剧情进度相互覆盖。
  let moonDirectorRevision = 0;
  let refreshDirectorPrompts = null;
  const moonDirectorSession = new Map();
  function moonDirectorEnabled() {
    const key = getChatStateKey();
    if (!key) return false;
    const pref = 'moon_event_director_' + key;
    const meta = getSTCtx()?.chatMetadata;
    if (typeof meta?.[pref] === 'boolean') return meta[pref];
    if (moonDirectorSession.has(key)) return moonDirectorSession.get(key);
    try { return getStorage()?.getItem(pref) !== '0'; } catch (e) { return true; }
  }

  function toggleMoonDirector() {
    const key = getChatStateKey();
    if (!key) { toast('请先打开聊天。', 'info'); return; }
    const enabled = !moonDirectorEnabled();
    const pref = 'moon_event_director_' + key;
    const ctx = getSTCtx();
    moonDirectorSession.set(key, enabled);
    try { getStorage()?.setItem(pref, enabled ? '1' : '0'); } catch (e) {}
    if (ctx?.chatMetadata) {
      ctx.chatMetadata[pref] = enabled;
      if (typeof ctx.saveMetadata === 'function') queueMetadataSave(ctx).catch(function() {
        toast('导演开关已切换，未能同步到聊天文件。', 'warning');
      });
    }
    // 旧请求已经发出时无法撤回，但它的回复不会扣除关停后的回合。
    moonDirectorRevision++;
    callSetPrompt(PROMPT_KEY + '_director', '', 0, 0, false);
    if (refreshDirectorPrompts) refreshDirectorPrompts();
    refreshPanel();
    toast(enabled ? '本聊天已开启事件导演，从下一轮继续。' : '本聊天已关闭事件导演。进度已保留，建档与好感照常。', 'info');
  }

  function moonDirectorPause() {
    if (!moonDirectorEnabled()) return '本聊天已关闭事件导演';
    if (moonEndingActive()) return '结局或后日谈进行中';
    if (typeof dungeonIsOn === 'function' && dungeonIsOn()) return '副本进行中';
    if (isReverseModeOn() && reverseEventPauseState().active) return '攻略任务进行中';
    return '';
  }

  // 同一张卡共享手动保存的时间表。实际触发记录归当前聊天，允许同名事件出现在不同日期。
  function moonTimelineKey(e) { return JSON.stringify([e.name, e.time]); }
  function moonTimelineHistory(stat) {
    const world = stat.世界 || {};
    const names = new Set(Array.isArray(world._timelineCompleted) ? world._timelineCompleted : []);
    if (!world._eventState) {
      Object.values(stat.角色 || {}).forEach(function(ch) {
        const old = ch?._quota?._timelineCompleted;
        if (Array.isArray(old)) old.forEach(function(name) { names.add(name); });
      });
    }
    return names;
  }
  function moonTimelineDone(e, completed) {
    if (completed.has(moonTimelineKey(e)) || completed.has(e.name)) return true;
    // 兼容原版把「【标题】正文（重大）」整体当成节点名的记录。
    if (e.detail && completed.has(moonTimelineKey({name:e.detail.slice(0,80),time:e.time}))) return true;
    return false;
  }

  let moonTimelineCache = null;
  let moonBookRequest = null;
  let moonBookGeneration = 0;
  function moonBookScope() {
    return { chat:captureMoonChat(), card:moonBoundCardKey(), generation:moonBookGeneration };
  }
  function moonBooksCurrent(key) {
    return !!key && key.generation === moonBookGeneration && isMoonChatCurrent(key.chat) && key.card === moonBoundCardKey();
  }
  function moonCurrentTimelineBooks() {
    return moonBooksCurrent(moonTimelineCache?.key) ? moonTimelineCache : null;
  }
  function moonInvalidateTimeline() {
    moonBookGeneration++;
    moonBookRequest = null;
    moonTimelineCache = null;
  }
  async function moonLoadCardTimeline(force) {
    const key = moonBookScope();
    if (!key.chat.key) return null;
    const cached = moonCurrentTimelineBooks();
    if (!force && cached && Date.now() - cached.at < (cached.unavailable ? 5000 : 60000)) return cached;
    if (moonBooksCurrent(moonBookRequest?.key)) return moonBookRequest.task;
    const request = {key};
    moonBookRequest = request;
    request.task = (async function() {
      let data;
      try { data = await moonReadBoundBooks(key.chat, false); }
      catch (e) { data = {names:[],entries:[],unavailable:true}; }
      if (!moonBooksCurrent(key) || moonBookRequest !== request) return null;
      const entries = data.entries.filter(function(e) { return e.enabled !== false && e.bookEnabled !== false && data.names.includes(e.bookName); });
      moonTimelineCache = {key, names:data.names, entries, unavailable:data.unavailable, at:Date.now()};
      return moonTimelineCache;
    })();
    try { return await request.task; }
    finally { if (moonBookRequest === request) moonBookRequest = null; }
  }
  function moonDirectorTimeline() {
    if (getSettings().timelineEnabled === false) return [];
    return timelineActiveEvents(moonCurrentTimelineBooks()?.entries || []);
  }
  function moonTimelineBookLabel(data) {
    if (!data) return '尚未读取当前卡的绑定书';
    if (!data.names.length) return data.unavailable ? '暂时无法读取角色卡绑定信息' : '当前卡没有绑定世界书';
    const n = _parseWorldbookTimelineEvents(data.entries).length;
    return '绑定书「' + data.names.join('、') + '」 · 识别 ' + n + ' 个日期节点' + (data.unavailable ? ' · 部分书未能读取' : '');
  }
  function moonTlIdentity(e) {
    const date = parseGameTime(e.time);
    return JSON.stringify([String(e.name || '').trim(),date ? date.getTime() : e.time]);
  }
  function moonPlotLine(value, max) {
    return String(value || '').replace(/[\r\n\t]+/g,' ').replace(/\{\{/g,'｛｛').replace(/\}\}/g,'｝｝').trim().slice(0,max);
  }

  function moonStartScene(es, source, type, name, direction, total) {
    moonClearScene(es);
    es.来源 = source;
    es.事件类型 = type;
    es.当前事件 = name;
    es.方向 = direction;
    es.总回合 = es.剩余回合 = total;
    es.冷却回合 = 0;
    es.上次投掷回合 = es.导演回合;
    delete es.节点时间;
    delete es.事件骰;
  }

  function moonInitialDirector(stat, completed, rule) {
    const world = stat.世界 || {};
    if (world._eventState) return Object.assign({}, world._eventState);
    // 老版每人一条。只沿用一个未结束事件，优先已触发的时间线，再按级别和最近进度选。
    const previous = Object.values(stat.角色 || {}).map(function(ch) { return ch?._quota?._eventState; }).filter(Boolean);
    const rank = function(e) { return completed.has(e.当前事件) ? 3 : e.事件类型 === '重大' ? 2 : e.事件类型 === '彩蛋' ? 1 : 0; };
    const active = previous.filter(function(e) { return e.当前事件 && Number(e.剩余回合) > 0; })
      .sort(function(a,b) { return rank(b) - rank(a) || (Number(b.上次投掷回合) || 0) - (Number(a.上次投掷回合) || 0); })[0];
    const es = { 导演回合: Number(world._回合) || 0, 冷却回合: 0, 强制日常期: 0, 上次大事件游戏日: 0 };
    if (active) {
      const remain = Number(active.剩余回合);
      moonStartScene(es, 'legacy', active.事件类型 || '日常', String(active.当前事件),
        '承接前文已经发生的事，让同一场面的后果逐步显现。', remain);
      es.强制日常期 = Number(active.强制日常期) || 0;
      es.上次大事件游戏日 = Number(active.上次大事件游戏日) || 0;
    } else {
      moonStartScene(es, 'opening', '日常', '顺着当前局势展开',
        '从玩家刚才的行动或前文悬而未决的事出发，让场面出现一个可回应的变化。保留原有剧情，不重开故事。', rule.daily);
    }
    return es;
  }

  // 方案按聊天保存，世界进度随结算一起落盘。选中方案之前不消耗任何回合。
  const MOON_OUTLINE_KEY = 'moon_director_outlines_v1';
  function moonOutlines() {
    const list = readChatFeatureValue(MOON_OUTLINE_KEY, []);
    return Array.isArray(list) ? list.filter(function(p) {
      return p && typeof p.id === 'string' && Array.isArray(p.events) && p.events.length &&
        p.events.every(function(e) { return e && e.title && e.direction; });
    }) : [];
  }
  function moonOutlineIndex(es, item) {
    return Math.max(0,Math.floor(Number(es?.大纲进度?.[item.id]) || 0));
  }
  function moonClearScene(es) {
    es.来源 = es.当前事件 = es.事件类型 = es.方向 = '';
    es.剩余回合 = es.总回合 = 0;
    for (const k of ['节点时间','绑定书','大纲编号','大纲序号','大纲总数','事件骰']) delete es[k];
  }
  function moonFindSceneRecord(es, events) {
    return events.find(function(e) {
      return e.name === es.当前事件 && e.time === es.节点时间 && (!es.绑定书 || e.bookName === es.绑定书);
    });
  }
  function moonDueScene(es, world, events, completed, rule) {
    if (es.来源 === 'timeline' && es.剩余回合 > 0) return;
    const now = parseGameTime(world.时间);
    if (!now) return;
    const due = events.find(function(e) {
      const date = parseGameTime(e.time);
      return date && date <= now && !moonTimelineDone(e, completed);
    });
    if (!due) return;
    if (es.来源 === 'outline' && es.剩余回合 > 0) {
      es.挂起大纲 = { id:es.大纲编号, step:es.大纲序号, left:es.剩余回合, total:es.总回合 };
    }
    moonStartScene(es, 'timeline', due.isMajor ? '重大' : '日常', due.name,
      '衔接当前场景，引出已到时间的这件事。若正文已写到它，就接着写后续影响。', due.isMajor ? rule.major : rule.daily);
    es.节点时间 = due.time;
    if (due.bookName) es.绑定书 = due.bookName;
    es.强制日常期 = 0;
    if (due.isMajor) es.上次大事件游戏日 = Number(world._游戏日) || 0;
    completed.add(moonTimelineKey(due));
  }
  function moonNextGap(world, events, completed) {
    const now = parseGameTime(world.时间);
    if (!now) return Infinity;
    const e = events.find(function(it) {return parseGameTime(it.time) && !moonTimelineDone(it,completed);});
    return e ? Math.max(0,Math.ceil((parseGameTime(e.time)-now)/(getTurnMinutes()*60000))) : Infinity;
  }
  function moonPlanAvailable(plan, es, completed) {
    return !plan.paused && moonOutlineIndex(es,plan) < plan.events.length &&
      (!plan.after || moonTimelineDone(plan.after, completed));
  }
  function moonScheduleScene(es,world,events,completed,rule) {
    const queue = moonOutlines();
    if (es.来源 === 'timeline' && !moonFindSceneRecord(es,events)) {
      // 解绑或临时关闭时间线时，不能把旧书内容再送给模型。恢复时只按同一来源的节点接续。
      es.暂存主线 = { 当前事件:es.当前事件, 节点时间:es.节点时间, 绑定书:es.绑定书,
        剩余回合:es.剩余回合, 总回合:es.总回合 };
      moonClearScene(es);
    }
    if (es.来源 === 'outline' && !queue.some(function(p){return p.id===es.大纲编号 && !p.paused;})) {
      if (queue.some(function(p) {return p.id===es.大纲编号;})) {
        es.挂起大纲 = { id:es.大纲编号, step:es.大纲序号, left:es.剩余回合, total:es.总回合 };
      }
      moonClearScene(es);
    }
    if (es.暂存主线 && es.来源 !== 'timeline') {
      const held = es.暂存主线, record = moonFindSceneRecord(held,events);
      if (record && held.剩余回合 > 0) {
        if (es.来源 === 'outline') es.挂起大纲 = {id:es.大纲编号,step:es.大纲序号,left:es.剩余回合,total:es.总回合};
        moonStartScene(es,'timeline',record.isMajor?'重大':'日常',record.name,'接续此前进行到一半的主线，结合已有变化推进。',held.总回合);
        Object.assign(es,held);
        delete es.暂存主线;
      }
    }
    moonDueScene(es, world, events, completed, rule);
    if (es.来源 === 'timeline' || es.来源 === 'outline') return;
    const gap = moonNextGap(world,events,completed);
    // 紧邻主线时只过渡，不另起一场来不及演的支线。
    if (gap <= 1 && es.来源 !== 'legacy') {
      moonClearScene(es);
      es.方向 = '主线时间将至。承接玩家的行动，给即将发生的变化留出入口，不另开新事件。';
      return;
    }
    const available = queue.filter(function(p){return moonPlanAvailable(p,es,completed);});
    const held = es.挂起大纲;
    const plan = available.find(function(p){return p.id === held?.id;}) || available[0];
    if (!plan) return;
    const index = moonOutlineIndex(es,plan);
    const step = plan.events[index];
    const resume = held && held.id === plan.id && held.step === index + 1;
    const length = resume ? held.total : Math.min(rule.daily, gap);
    moonStartScene(es,'outline','大纲',step.title,step.direction,length);
    es.大纲编号 = plan.id;
    es.大纲序号 = index+1;
    es.大纲总数 = plan.events.length;
    if (resume) {
      es.剩余回合 = held.left;
      delete es.挂起大纲;
      es.方向 = '接回先前被打断的线索，结合主线造成的变化继续，不重演开场。' + es.方向;
    }
  }

  function moonDirectorView(stat) {
    const world = stat.世界 || {};
    const rule = moonDirectorRule();
    const completed = moonTimelineHistory(stat);
    const es = moonInitialDirector(stat, completed, rule);
    const paused = moonDirectorPause();
    const events = paused ? [] : moonDirectorTimeline();
    if (!paused) moonScheduleScene(es, world, events, completed, rule);
    const live = es.来源 === 'timeline' ? moonFindSceneRecord(es,events) : null;
    const next = events.find(function(e) { return parseGameTime(e.time) && !moonTimelineDone(e, completed); });
    const remaining = Math.max(0, Number(es.剩余回合) || 0);
    const total = Math.max(remaining, Number(es.总回合) || 0);
    const phase = !remaining ? '过渡' : remaining === 1 ? '收束' : remaining === total ? '铺垫' : '展开';
    const cooldown = Math.max(0, Number(es.冷却回合) || 0);
    return {
      state: es, completed, paused, remaining, total, phase, cooldown, revision: moonDirectorRevision,
      bookKey:moonBookScope(), detail:live?.detail || '',
      wait: remaining ? 0 : Math.max(cooldown, rule.interval - (es.导演回合 - es.上次投掷回合)) || 0,
      name: es.当前事件 || '', source: es.来源 || '', type: es.事件类型 || '',
      direction: es.方向 || '让上一段的影响自然延续，留出空间回应玩家，不急着另起冲突。',
      nextName: next?.name || '', nextTime: next?.time || ''
    };
  }

  function moonDirectorPrompt(view) {
    if (!view || view.paused) return '';
    const lines = [MOON_DIRECTOR_MARK + '整场剧情只有一个方向。由你结合世界观、人设和玩家选择创作具体情节、参与者、对白和结果。'];
    if (view.name) {
      lines.push((view.source === 'timeline' ? '时间线节点（' + view.state.节点时间 + '）' : view.type + '方向') +
        '「' + view.name + '」 · ' + view.phase + '，含本轮还剩 ' + view.remaining + ' 回合。');
    }
    if (view.source === 'outline') {
      lines.push('玩家大纲的当前事件（第 ' + view.state.大纲序号 + ' / ' + view.state.大纲总数 + ' 件）。只推进这一件，不擅自完成下一件。收束时让本阶段的局势变化落地，给玩家保留选择。');
    }
    if (view.detail) lines.push('本节点的剧情资料：'+moonPlotLine(view.detail,450));
    lines.push(view.direction);
    if (view.phase === '展开') lines.push('顺着上一轮已经出现的变化往前写，不要再开一次相同的场。');
    if (view.phase === '收束') lines.push('本轮让这段变化有一个阶段性结果，未决选择交给玩家。');
    const now = parseGameTime(readMvuLatest()?.stat_data?.世界?.时间);
    const next = parseGameTime(view.nextTime);
    if (now && next && next > now && next - now <= 9 * 86400000) {
      lines.push('未来节点「' + view.nextName + '」在' + view.nextTime + '，可埋伏笔，不提前触发。');
    }
    lines.push('可以牵动多名角色，也可以只写局势变化。不要给每人另开故事线、强拉离场者或替玩家决定。各人的判定只看实际互动，正文不提导演与回合。');
    if (view.phase === '铺垫' && ['opening', 'random'].includes(view.source)) {
      lines.push('如正文已形成具体事件，可在状态块世界地点下方、所有角色段之前写一次“事件=本场简短标题”。角色段不写事件。');
    }
    return lines.join('\n').replace(/\{\{/g,'｛｛').replace(/\}\}/g,'｝｝');
  }

  // 仅推进一次已演出的场景。开场、预览和重复的生成回调都不消耗进度。
  function processEventSystem(stat, view, floor, title, events, rule) {
    const world = stat.世界;
    if (!view || view.paused || world._eventState?.最后楼层 === floor) return null;
    const es = Object.assign({}, view.state);
    const completed = new Set(view.completed);
    const gameDay = Number(world._游戏日) || Math.floor(Number(world._内部流逝天数) || 0);
    const first = es.剩余回合 > 0 && es.剩余回合 === es.总回合;
    if (first && title && (es.来源 === 'opening' || es.来源 === 'random')) es.当前事件 = title;
    es.最后楼层 = floor;
    es.导演回合 = (Number(es.导演回合) || 0) + 1;
    let award = null;
    if (first && ((es.来源 === 'timeline' && es.事件类型 === '重大') || es.事件骰 === 20 ||
        (es.事件骰 >= 19 && (es.上次成就回合 == null || es.导演回合 - es.上次成就回合 >= 60)))) {
      award = { charName: '全局剧情', eventType: es.事件类型 + '事件', reason: es.当前事件,
        key: 'director::' + es.上次投掷回合 + '::' + floor };
      es.上次成就回合 = es.导演回合;
    }
    if (es.剩余回合 > 0) {
      es.剩余回合--;
      if (!es.剩余回合) {
        if (es.来源 === 'outline' && es.大纲编号) {
          es.大纲进度 = {...es.大纲进度, [es.大纲编号]:es.大纲序号};
        }
        moonClearScene(es);
        es.冷却回合 = rule.cd;
      }
    } else if (es.冷却回合 > 0) es.冷却回合--;
    // 本轮中跨过的日期在下一轮演出。多个到期节点按时间顺序排队，不互相挤掉。
    moonDueScene(es, world, events, completed, rule);
    const gap = moonNextGap(world,events,completed);
    if (!es.剩余回合 && !es.冷却回合 && gap>1 && es.导演回合 - es.上次投掷回合 >= rule.interval &&
        !moonOutlines().some(function(plan){return moonPlanAvailable(plan,es,completed);})) {
      const now = parseGameTime(world.时间);
      const near = now && events.some(function(e) {
        const date = parseGameTime(e.time);
        return date && date > now && date - now <= 30 * 86400000 && !moonTimelineDone(e, completed);
      });
      const dice = es.强制日常期 > 0 ? 0 : Math.floor(Math.random() * 20) + 1;
      const major = dice >= 15 && dice < 20 && !near && gameDay - (es.上次大事件游戏日 || 0) >= rule.majorDays;
      const type = dice === 20 ? '彩蛋' : major ? '重大' : '日常';
      if (es.强制日常期 > 0) es.强制日常期--;
      if (major) { es.上次大事件游戏日 = gameDay; es.强制日常期 = 3; }
      const pool = MOON_DIRECTIONS[type];
      const choice = pool[(Number(es.场次) || 0) % pool.length];
      es.场次 = (Number(es.场次) || 0) + 1;
      moonStartScene(es, 'random', type, choice[0], choice[1], Math.min(gap,major ? rule.major : type === '彩蛋' ? 5 : rule.daily));
      es.事件骰 = dice;
    }
    world._eventState = es;
    world._timelineCompleted = Array.from(completed);
    return award;
  }
