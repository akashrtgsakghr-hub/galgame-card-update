  /* ───────────────────────────────────────────────────────── */
  async function processDebuffIfTagged(charName, ch, mode) {
    const quota = ch._quota || (ch._quota = {}); if (!quota._debuff) quota._debuff = {};
    if (quota._debuff.冷战期 === true) return null;
    const found = getLatestAiMessage(); if (!found || !found.msg) return null;
    const mes = String(found.msg.mes || ''); const tag = extractDebuffTag(mes); if (!tag) return null;
    const curE = Number(ch.好感度) || 0;
    /* challenge 以前缺这一行，会静默落到 normal（扣当前值的一半）。
       挑战档一条回复才 0.01~0.05，一次冷战掉一半等于把几个月进度抹平；
       这里显式写出来，语义与 normal 一致（比例 0.5、5 天），要调也只改这一处。 */
    const debuffMap = {
      easy: { ratio: 0.25, days: 3, extra: 1.0 },
      normal: { ratio: 0.5, days: 5, extra: 1.0 },
      hard: { ratio: 0.5, days: 7, extra: 2.0 },
      hell: { ratio: 0.5, days: 10, extra: 2.0 },
      challenge: { ratio: 0.5, days: 5, extra: 1.0 }
    };
    const cfg = debuffMap[mode] || debuffMap.normal;
    let delta = curE * cfg.ratio * cfg.extra; if (curE < 0) delta = Math.max(delta, 0);
    const newE = clampAffection(curE - Math.abs(delta)); ch.好感度 = newE;
    const nowTime = (readMvuLatest()?.stat_data?.世界?.时间) || '';
    quota._debuff.冷战期 = true;
    quota._debuff.冷却结束时间 = addDaysToGameTime(nowTime, cfg.days);
    quota._debuff.剩余掷骰次数 = 3;
    quota._debuff.冷战期严重度 = 'heavy';
    try { found.msg.mes = String(found.msg.mes).replace(tag.fullMatch, '').trim(); } catch (e) {}
    return { days: cfg.days, newE: newE, oldE: curE, delta: roundCent(newE - curE) };
  }

  const GATE_NODES = [18, 38, 58, 78, 98];
  const GATE_CHAR_ROLL_DAYS = 7;
  const GATE_PLAYER_CD_DAYS = 3;
  const GATE_FAIL_E_PENALTY = 5.0;

  function getGateThreshold(E) { return 8 + Math.floor(Number(E) / 10); }
  function getNextGateNode(R) { const r = Number(R) || 0; if (r < 0) return GATE_NODES[0]; if (r >= GATE_NODES.length) return null; return GATE_NODES[r]; }

  /* 已经走完几道破门。
     以前直接用阶段值 R 当索引 —— v5.21.2 把 R 改成「每轮由 E 直接推」之后这条路就死了：
     阶段边界是 17/34/51/68/85，破门节点是 18/38/58/78/98，每个节点都**恰好**落在
     下一档里。E 到 18 时 R 已经是 1，查表拿到的是 38；E 到 38 时 R 是 2，查到 58。
     结果五个门只有一个（18）能在「上一轮 R 还是 0」的巧合下触发，后面四道永远进不去。
     现在进度独立记在 _已破门档，只看这个计数器，不再问 R。 */
  function getPassedGateCount(ch) {
    const q = ch._quota || (ch._quota = {});
    if (typeof q._已破门档 === 'number' && isFinite(q._已破门档)) {
      return Math.max(0, Math.min(GATE_NODES.length, Math.floor(q._已破门档)));
    }
    /* 老存档平滑迁移：没有这个计数器时，按「现在已经走到第几档」倒推。
       用 R 而不是 E 倒推，是因为 R 正是「已经跨过几道档」的等价物；
       正在破门中的那一档还没解锁，要减掉。 */
    const R = Number(ch.阶段值) || 0;
    let passed = Math.max(0, Math.min(GATE_NODES.length, Math.floor(R)));
    if (q.R阶段门 === true && passed > 0) passed -= 1;
    q._已破门档 = passed;
    return passed;
  }

  function applyAbyssToGatePenalty(ch, penalty, mode) {
    const E = Number(ch.好感度) || 0; const P = Number(ch.肉体值) || 0; const I = Number(ch.嫉妒值) || 0;
    const isAbyss = (E < 0 || P < 0 || I < 0); if (!isAbyss) return penalty;
    const ab = MOON_FORMULA_PARAMS.abyssCoeff[mode] || MOON_FORMULA_PARAMS.abyssCoeff.normal;
    return penalty * ab.neg;
  }

  function computePlayerConfession(ch, mode, currentTime) {
    const quota = ch._quota || {}; if (quota._playerConfession !== true) return null;
    quota._playerConfession = false;
    const E = Number(ch.好感度) || 0; const R = Number(ch.阶段值) || 0;
    if (R < 4 || E <= 60) return { passed: false, reason: '条件不满足' };
    if (quota.表白期已通过 === true || quota.表白期排除 === true) return null;
    const mod = MOON_FORMULA_PARAMS.confessionPlayerMod[mode] || 0;
    const dice = Math.floor(Math.random() * 20) + 1;
    const total = dice + mod + Math.floor(E / 10) + 3; const passed = total >= 20;
    if (passed) { quota.表白期已通过 = true; }
    else { const penalty = roundCent(0.5 * 2.0); ch.好感度 = clampAffection(E - penalty); quota.表白期冷却至 = addDaysToGameTime(currentTime, 14); }
    return { passed: passed, dice: dice, mod: mod, total: total };
  }

  function processGateForChar(charName, ch, currentTime, mode) {
    const q = ch._quota || (ch._quota = {}); if (!q._debuff) q._debuff = {};
    const E = Number(ch.好感度) || 0; const R = Number(ch.阶段值) || 0;
    const passed = getPassedGateCount(ch);
    if (q.R阶段门 !== true) {
      const nextNode = passed < GATE_NODES.length ? GATE_NODES[passed] : null;
      if (nextNode !== null && E >= nextNode) {
        q.R阶段门 = true; q._当前破门档 = passed; q.下次暗掷 = currentTime; q.玩家本周已掷 = false;
        return { type: 'gate_enter', char: charName, node: nextNode, E: E, R: R, threshold: getGateThreshold(E) };
      }
      return null;
    }
    const threshold = getGateThreshold(E); const rolls = [];
    /* 解锁只推一格：把「刚通过的那一道」记进计数器，而不是拿 R 反推。
       idx 兜底用 passed —— 老存档进来时可能没有 _当前破门档。 */
    const unlockGate = function() {
      q.R阶段门 = false;
      const idx = (typeof q._当前破门档 === 'number' && isFinite(q._当前破门档)) ? q._当前破门档 : passed;
      q._已破门档 = Math.min(GATE_NODES.length, Math.max(passed, idx + 1));
      delete q._当前破门档;
    };
    if (q.下次暗掷 && timeReached(currentTime, q.下次暗掷)) {
      const dice = Math.floor(Math.random() * 20) + 1; q.下次暗掷 = addDaysToGameTime(currentTime, GATE_CHAR_ROLL_DAYS);
      const roll = { side: '角色侧', dice: dice, threshold: threshold, result: '' };
      if (dice === 1) { const penalty = applyAbyssToGatePenalty(ch, GATE_FAIL_E_PENALTY, mode); ch.好感度 = clampAffection(E - penalty); roll.result = '大失败，E-' + penalty; }
      else if (dice >= threshold) { unlockGate(); roll.result = '成功，本档解锁'; rolls.push(roll); return { type: 'gate_success', char: charName, rolls: rolls, newR: getRStageFromE(Number(ch.好感度) || 0).r, side: '角色侧' }; }
      else roll.result = '失败，本档权限暂未解锁';
      rolls.push(roll);
    }
    const lr = ch._lastRoll || {}; const inCd = q.玩家冷却至 && !timeReached(currentTime, q.玩家冷却至);
    if (lr.事件类型 === '重大' && q.玩家本周已掷 !== true && !inCd) {
      const dice = Math.floor(Math.random() * 20) + 1; q.玩家本周已掷 = true;
      const roll = { side: '玩家侧', dice: dice, threshold: threshold, result: '' };
      if (dice === 1) { const penalty = applyAbyssToGatePenalty(ch, GATE_FAIL_E_PENALTY, mode); ch.好感度 = clampAffection(E - penalty); q.玩家冷却至 = addDaysToGameTime(currentTime, GATE_PLAYER_CD_DAYS); roll.result = '大失败，E-' + penalty; }
      else if (dice >= threshold) { unlockGate(); roll.result = '成功，本档解锁'; rolls.push(roll); return { type: 'gate_success', char: charName, rolls: rolls, newR: getRStageFromE(Number(ch.好感度) || 0).r, side: '玩家侧' }; }
      else { q.玩家冷却至 = addDaysToGameTime(currentTime, GATE_PLAYER_CD_DAYS); roll.result = '失败，3天内不能再掷'; }
      rolls.push(roll);
    }
    return rolls.length ? { type: 'gate_roll', char: charName, rolls: rolls } : null;
  }

  function injectGateNotice(gateLogs) {
    const lines = [];
    lines.push('═══════════════════════════════════');
    lines.push('【月相 · 关系节点】');
    lines.push('以下只说明已结算的个人状态，具体反应由人设和情境决定。');
    lines.push('');
    for (const g of gateLogs) {
      if (g.type === 'event_update' && g.event && g.event.type === 'first_meet') {
        const r = g.event.result;
        lines.push('【' + g.char + '】初见判定已结算（' + (r.tier || '已结算') + '），感情厚度以本轮资料为准。保留已有经历，正文不提骰点或分值。');
      } else if (g.type === 'event_update' && g.event && g.event.type === 'debuff') {
        const r = g.event.result;
        lines.push('【' + g.char + '】玩家触发核心雷点，进入冷战期 ' + r.days + ' 天。');
        lines.push('  → 状态说明：冷战标记、持续时间与脱困条件由脚本记录；不规定角色必须采取何种具体言行，不要在正文中猜测数值变化。');
      }
      if (g.type === 'gate_enter') {
        lines.push('【' + g.char + '】已到达破门节点。');
        lines.push('  → 进入破门期：本档的关系权限尚未解锁（表白、承诺这类"跨档"内容要等这次破门）。关系与状态照常随剧情走，不冻结。');
        lines.push('  → 状态说明：破门期只影响解锁，不规定角色必须如何回应玩家。');
      } else if (g.type === 'gate_success') {
        lines.push('【' + g.char + '】破门成功！由' + g.side + '掷骰成功。');
        lines.push('  → 本次关系权限已解锁，保留双方原有的关系性质。');
        lines.push('  → 状态说明：解锁只代表"可以走到这一步"，具体关系表现仍由角色性格和实际剧情决定。');
        for (const r of g.rolls) { lines.push('    · [' + r.side + '] 1d20=' + r.dice + '（阈值≥' + r.threshold + '）→ ' + String(r.result || '').replace(/E\s*-\s*\d+(?:\.\d+)?/gi, '关系受损')); }
      } else if (g.type === 'gate_roll') {
        lines.push('【' + g.char + '】破门判定（未通过）：');
        for (const r of g.rolls) { lines.push('    · [' + r.side + '] 1d20=' + r.dice + '（阈值≥' + r.threshold + '）→ ' + String(r.result || '').replace(/E\s*-\s*\d+(?:\.\d+)?/gi, '关系受损')); }
        lines.push('  → 状态说明：本次破门未通过，解锁继续推迟；阶段与正常互动不受影响，也不要求角色采取固定的停滞行为。');
      }
    }
    if (lines.length > 2) callSetPrompt(PROMPT_KEY + '_gate', lines.join('\n'), 0, 1, false);
  }
  /* ───────────────────────────────────────────────────────── */
  /* 关于「阶段锚定」（已下线，v5.18.3）：
     以前这里有一张 R_STAGE_BOUNDARY 表，按 R 档下发「不得有肢体接触」
     「不得谈长期承诺」这类禁令。做法本身能防住「数值封顶了、演出还在往前冲」，
     但它假设关系是从零长起来的——遇到「设定里就是相处三年的兄妹」，
     这套禁令会把老熟人判成越界，而且和玩家自己的世界书正文打架。
     在所有叙事入口共用纯描述，避免把玩家界面的名称当成双方身份。 */
  function describeFeelingsForPrompt(ch) {
    return '感情厚度：' + getRStageFromE(ch.好感度).desc +
      '｜欲望：' + getPStageFromP(ch.肉体值).desc +
      '｜醋意：' + getIStageFromI(ch.嫉妒值).desc;
  }

  /* ── 角色档案绿灯触发筛选（按需注入） ────────────────────────────────
     规则：像酒馆绿灯世界书一样，只把「本轮最近对话里提到、或被酒馆世界书激活」的
     角色档案/关系资料/角色小抄注进上下文；没提到的不在场角色不注入，省字数也不串戏。
     兜底：若最近对话完全没点到任何已建档角色的名字（比如刚开局还没聊、或单人一对一
     连续用「你/他」对话），回退到当前在场角色（单人卡保底主角色），避免提示词变空。 */
  function _getRecentChatWindowForGreenLight(limit) {
    const maxN = Number(limit) || 6;
    const parts = [];
    try {
      const ctx = getSTCtx();
      if (ctx && Array.isArray(ctx.chat)) {
        let count = 0;
        for (let i = ctx.chat.length - 1; i >= 0 && count < maxN; i--) {
          const m = ctx.chat[i];
          if (!m || m.is_system) continue;
          const t = String(m.mes || '').trim();
          if (!t) continue;
          parts.push(t);
          count++;
        }
      }
    } catch (e) {}
    return parts.join('\n');
  }

  function _charGreenLightTokens(name, ch) {
    const out = [];
    const add = function(s) {
      const v = String(s || '').trim();
      if (v.length >= 2 && out.indexOf(v) < 0) out.push(v);
    };
    const nm = String(name || '').trim();
    add(nm);
    /* 去掉空格/分隔符后的合并名与各分段（如「长谷川 茗」→「长谷川茗」「长谷川」） */
    const compact = nm.replace(/[\s·・]+/g, '');
    add(compact);
    nm.split(/[\s·・\-—_（(）)]+/).forEach(function(seg) { if (seg.length >= 2) add(seg); });
    /* 日式/复姓全名（4~5 字中文，如「宇智波佐助」「漩涡鸣人」「旗木卡卡西」）：取末尾 2~3 字作简称触发词 */
    if (/^[\u4e00-\u9fa5]{4,5}$/.test(compact)) {
      add(compact.slice(-2));
      if (compact.length === 5) add(compact.slice(-3));
    }
    /* 3 字中文名（如「迈特凯」「春野樱」「太宰治」）：取后两字与常见称呼组合（如「凯老师」「小樱」「太宰先生」） */
    if (/^[\u4e00-\u9fa5]{3}$/.test(compact)) {
      add(compact.slice(-2));
      add(compact.slice(0, 2));
      const tail1 = compact.slice(-1);
      ['老师', '先生', '前辈', '大人', '桑', '君', '酱', '哥', '姐', '叔', '姨'].forEach(function(suf) { add(tail1 + suf); });
      ['小', '阿', '老'].forEach(function(pre) { add(pre + tail1); });
    }
    if (ch && typeof ch === 'object') {
      if (ch.英文名) add(ch.英文名);
    }
    return out;
  }

  function getGreenLightCharNames(chars, opts) {
    if (!chars || typeof chars !== 'object') return [];
    const allKeys = Object.keys(chars).filter(function(k) {
      return k && k !== '示例角色' && k !== 'You' && k !== '你' && chars[k];
    });
    if (!allKeys.length) return [];

    const recentText = _getRecentChatWindowForGreenLight((opts && opts.windowSize) || 6);
    const activeSnaps = (mainWin && Array.isArray(mainWin.__moonActivatedWorldEntries)) ? mainWin.__moonActivatedWorldEntries : [];

    const mentioned = [];
    for (let i = 0; i < allKeys.length; i++) {
      const name = allKeys[i];
      const ch = chars[name];
      const tokens = _charGreenLightTokens(name, ch);
      let hit = false;
      if (recentText) {
        for (let ti = 0; ti < tokens.length; ti++) {
          if (recentText.indexOf(tokens[ti]) >= 0) { hit = true; break; }
        }
      }
      if (!hit && activeSnaps.length) {
        for (let ai = 0; ai < activeSnaps.length; ai++) {
          const ae = activeSnaps[ai];
          if (!ae || ae.constant === true) continue;
          const aTitle = String(ae.title || ae.comment || '');
          const aKeys = Array.isArray(ae.keys) ? ae.keys : [];
          if (tokens.some(function(tk) {
            return aTitle.indexOf(tk) >= 0 || aKeys.some(function(ak) { return ak && (ak === tk || ak.indexOf(tk) >= 0 || tk.indexOf(ak) >= 0); });
          })) { hit = true; break; }
        }
      }
      if (hit) mentioned.push(name);
    }

    // 仅提到离场者时，原逻辑会把仍在场的互动对象从本轮模板中挤掉。
    if (mentioned.length > 0) return mentioned.concat(allKeys.filter(function(k){
      return !mentioned.includes(k) && !isCharAway(chars[k]);
    }));

    /* 兜底：最近对话里没点到任何已建档名字（例如新开局首轮、或 1 对 1 全用代词）→ 仅放行当前在场角色。
       在场判断统一走 isCharAway：字符串 "false" / "否" / 0 也算离场。 */
    const present = allKeys.filter(function(k) { return chars[k] && !isCharAway(chars[k]); });
    if (present.length > 0) return present;
    /* 极端兜底：全员离场且没提名字时，只保底单人卡主名，多人卡不强行灌全员 */
    if (getCardMode() !== 'multi') return allKeys.slice(0, 1);
    return [];
  }

  function moonWaitingForArchive(ch) {
    const q = ch && ch._quota;
    if (!q) return false;
    if (q._开局待判定 === true) return true;
    // 仅识别旧版标明超时、未人工校准、无判定记录且数值仍为初始值的空壳。
    return q._开局来源 === '超时兜底' && q._autoBootstrapped === true && !q.自适应开局已完成 &&
      !q._开局依据 && !q._初见 && !ch._lastRoll?._applied && !(ch._judge?.最后楼层 >= 0) &&
      ['好感度', '肉体值', '嫉妒值', '阶段值'].every(function(k) { return ch[k] === 0; });
  }
  function isMoonArchiveReady(ch) {
    return !isCharSkeleton(ch) && !moonWaitingForArchive(ch);
  }
  function moonReadyCharacters(chars) {
    const ready = Object.create(null);
    Object.keys(chars || {}).forEach(function(name) {
      if (!['示例角色', 'You', '你'].includes(name) && isMoonArchiveReady(chars[name])) ready[name] = chars[name];
    });
    return ready;
  }

  function injectEventPrompt() {
    try {
      const data = readMvuLatest();
      const chars = moonReadyCharacters(data?.stat_data?.角色);
      if (!Object.keys(chars).length) {
        callSetPrompt(PROMPT_KEY + '_event', '', 0, 0, false);
        return;
      }
      const world = data.stat_data.世界 || {};
      const activeKeys = getGreenLightCharNames(chars);
      if (activeKeys.length === 0) {
        /* 全员离场 ≠ 什么都不用告诉 AI。以前这里直接置空，模型连 [MoonPhase] 模板、
           世界时间推进规则都看不到，只好瞎编时间或把角色凭空拉回来。
           改为注入一份精简版：世界时间/地点/游戏日 + 分钟步进节奏 + 精简 [MoonPhase] + 再入场说明。 */
        const sp = [];
        sp.push('════ 当前状态 · 本轮无人在场（全员离场） ════');
        sp.push('（当前世界时间：' + (world.时间 || '未记录') + '｜当前地点：' + (world.地点 || '未记录') + '｜游戏日：第 ' + (Number(world._游戏日) || 0) + ' 天。'
          + '节奏规则：同一场景内的对话，每轮只推进 ' + getTurnMinutes() + ' 分钟（最多不超过 ' + (getTurnMinutes() * 2) + ' 分钟），不要自行跳到几小时之后或第二天；'
          + '只有玩家明确要求（第二天 / 三天后 / 睡一觉 / 跳过）或剧情确实需要转场时，才写出跨时段或跨天的新时间。'
          + '没有跨天就保持同一天，只把分钟往后推。）');
        sp.push('所有已建档角色此刻都不在场。不要为了让对话有来有回就把角色凭空拉回来。');
        sp.push('【统一大标签输出格式 · 必须在正文末尾】');
        sp.push('[MoonPhase]');
        sp.push('世界.时间=<YYYY年MM月DD日 · 星期X · HH:MM，只能前进不能倒退>');
        sp.push('世界.地点=<本轮结束时的地点>');
        sp.push('[/MoonPhase]');
        sp.push('· 只有某个角色经由具体由头重新入场（被叫来、自己找来、事件推进）时，才在块内按 [角色|名字] 段输出并写 在场=是；没入场的角色不要写。有未入档人物参与时，按本轮「人物档案」要求处理。');
        sp.push('不要输出已废弃的 [Sylveina|...] 标签或单独的 s；除首次建档所需的初始数值外，不要输出四维总值或关系分析。');
        callSetPrompt(PROMPT_KEY + '_event', sp.join('\n'), 0, 1, false);
        return;
      }
      const lines = [];
      lines.push('════ 本轮角色状态 · 各人对玩家的感受 ════');
      activeKeys.forEach(function(name) {
        const ch = chars[name]; if (!ch) return;
        const address = String(ch.对玩家称呼 || '').trim();
        const _trHead = (typeof judgeTrackLine === 'function') ? judgeTrackLine(ch) : null;
        const _coolHead = [];
        if (_trHead && _trHead.正冷却 > 0) _coolHead.push('正向冷却剩 ' + _trHead.正冷却 + ' 轮');
        if (_trHead && _trHead.负冷却 > 0) _coolHead.push('负向冷却剩 ' + _trHead.负冷却 + ' 轮');
        lines.push('· ' + name + '｜' + describeFeelingsForPrompt(ch) +
          '｜情绪 ' + String(ch.情绪 || '😐') + '｜' + (isCharAway(ch) ? '不在场' : '在场') +
          (_coolHead.length ? '｜' + _coolHead.join('，') : '') +
          (address ? '｜已登记对玩家称呼「' + address + '」' : ''));
        if (address) {
          lines.push('  对玩家的专属称呼已固定为「' + address + '」；后续自然使用，不要擅自更改，也不要每句话都重复。');
        } else if (!isCharAway(ch) && getRStageFromE(ch.好感度).r >= 3) {
          lines.push('  按既有关系、角色习惯和相处经历登记对玩家的称呼，可沿用原称呼，无需在正文特意改口。仅首次在 [MoonPhase] 的 [角色|' + name + '] 段内加一行：对玩家称呼=<称呼>。');
        }
      });
      lines.push('→ 感情厚度只说明玩家在该角色心里的分量。亲情、友情、同伴情、爱情都可以很深，具体关系与相处分寸以世界书、玩家设定和角色卡为准。');
      lines.push('→ 同样在意一个人，每个角色在意的细节、愿意说出口的话和会做的事都可能不同。结合各自的性格、相处习惯和眼前处境，决定此刻是否表露、如何表露。');
      lines.push('→ 内敛的人也能牵挂很深，热情的人也未必亲近。欲望、醋意与感情厚度彼此独立。');
      lines.push('→ 尊重既有经历、当下矛盾和个人边界，不凭空补写往事、替玩家表态或擅自改变关系。正文不复述分值或分析关系。');
      lines.push('');
      const presentKeys = [];
      activeKeys.forEach(function(name) {
        const ch = chars[name]; if (!ch) return;
        const q = ch._quota || {};
        const away = isCharAway(ch);
        if (away) {
          lines.push('· 【' + name + '】当前不在场（仅因对话提及提供背景参考）：不要为Ta写 判定= 或 心声=，也不要无故拉进场；只有经由具体剧情由头重新入场时，才写 [角色|' + name + '] + 在场=是。');
          return;
        }
        presentKeys.push(name);
        if (needsFirstMeet(ch)) {
          const _fmDeferred = q._初见等首次加好感 === true;
          lines.push('【' + name + '】' + (_fmDeferred ? '初见判定暂缓' : '初见判定待结算'));
          if (firstMeetMode() === 'dice') {
            lines.push(_fmDeferred
              ? '  初见骰等第一次实际涨好感时由脚本掷出；本轮没有真正涨好感就不掷，也不要自己写好感数字。'
              : '  初见骰由脚本直接掷出，你不需要输出任何初见标签，也不要自己写好感数字。');
          } else {
            lines.push('  请通读角色卡，仅依据明确写出的喜好/厌恶，在正文末尾额外输出 `[初见|优势+X|劣势-Y]`（优势 0/+3/+6/+9，劣势 0/-3/-6；无依据写 +0/-0）。你只给档位，数值由脚本掷 1d20 决定，不许写结果数字。');
            lines.push(_fmDeferred
              ? '  → 初见骰只在第一次实际涨好感（正向判定生效）时启用；本轮没有涨好感不会预掷，也不会作废这次初见。'
              : '  → 本轮忘了写也没关系：脚本会按无加成直接掷，不会再等下一轮。');
          }
        }
        const importance = String(ch.重要度 || '主要').trim();
        if (importance === '主要') lines.push('· 【' + name + '】角色定位：主要互动对象（可优先关注，但态度仍由当前关系、人设与剧情决定）。');
        else if (importance === '次要') lines.push('· 【' + name + '】角色定位：次要角色（正常互动，不抢主线戏份）。');
        else lines.push('· 【' + name + '】角色定位：NPC（功能性出场，不展开情感线）。');

        if (q.R阶段门 === true) lines.push('  ⚠️ 破门期只暂缓新的表白或承诺等跨档结果，已有的感情、关系和日常相处照常延续。');
        const _prior = ch._关系先验;
        if (_prior && (_prior.关系 || _prior.共处时长)) {
          const _pRel = String(_prior.关系 || '').trim();
          const _past = String(_prior.共处时长 || '').trim();
          if (_pRel || _past) {
            lines.push('  🧷 建档时的关系背景：' + (_pRel || '已认识') + (_past ? '（' + _past + '）' : '') + '。保留这段经历，当前的亲疏按本轮感情厚度理解。');
          }
        }
        const db = q._debuff || {};
        if (db.冷战期 === true) lines.push('  💣 冷战期仍有效，感情深也可能有尚未化解的矛盾。保留受伤的缘由与当下边界，解除由脚本判定。');
        const E = Number(ch.好感度) || 0; const P = Number(ch.肉体值) || 0; const I = Number(ch.嫉妒值) || 0;
        if (E < 0 || P < 0 || I < 0) lines.push('  🌑 当前存在负值记录，只影响相应维度，不推断其他感受或强制敌视。');
        if (q.表白期已通过 === true) lines.push('  💗 表白期已通过，沿用剧情中已确认的关系。');
        else if (q.表白期排除 === true) lines.push('  🚫 此角色已排除表白期（' + (q.表白期排除理由 || '无理由') + '）。');
      });
      lines.push('');
      lines.push('🔎【本轮判定规则（所有在场角色共用，写进下方 [MoonPhase] 对应角色段的 判定= 行）】');
      lines.push('· 格式：判定=日常或重要或重大|好或平或差|正或负或无|轻微或普通或显著或极大|一句依据（引正文）');
      lines.push('· 只判已经发生的事，分别看这件事对各人意味着什么。方向、心情、程度分开判，心情差或拒绝不等于好感下降。没有亲疏变化的依据就判「无」。');
      lines.push('· 数值由脚本按「程度 × 互动类型 × 难度 × 心情」自动换算，你不要自己报数。程度看对该角色的实际影响。例：改变彼此命运的诀别可写「重大 + 极大」，一般日常互动可写「日常 + 普通」。');
      lines.push('· ⚠️ 不要写 [Sylveina|L|+|3.5] 这类已废弃的旧标签，也不要在末尾写单独的 s。');
      lines.push('【另外两维（可选，仅确实有波动时写在对应角色段内，无变化省略、不要写 +0）】');
      lines.push('· 肉体 = 欲望强度（上限 100，与好感独立）：看角色实际感受，无需发生接触。轻微 +1~3，明显 +5~10，极强 +15+，确实消退才写负值。');
      lines.push('· 嫉妒 = 醋意（上限 100，单轮加分上限 +5）：第三方介入或受冷落时，依各人反应，确实吃醋才写 +0.5~5。安抚后醋意消退写负值如 -1~-3。');
      lines.push('【统一大标签输出格式 · 必须在正文末尾，纯文本方括号包裹，玩家看不到】');
      lines.push('不要拆成零碎单行标签、不要用尖括号、不要套代码块。本轮在场（或本轮刚离场）有几个角色就写几段 [角色|名]，不设人数上限：');
      lines.push('[MoonPhase]');
      lines.push('世界.时间=<YYYY年MM月DD日 · 星期X · HH:MM，只能前进不能倒退>');
      lines.push('世界.地点=<本轮结束时的地点>');
      if (presentKeys.length) {
      lines.push('[角色|' + presentKeys[0] + ']');
      lines.push('在场=是');
      lines.push('情绪=<单个 emoji，本轮结束时的情绪>');
      lines.push('心声=<15~25字第一人称，用该角色自己的口吻写此刻所想，不照抄上轮>');
      lines.push('判定=类型|心情|方向|程度|正文中实际发生的事（无变化时也要写齐五项）');
      }
      lines.push('[/MoonPhase]');
      lines.push('（若有欲望/醋意波动，在对应角色段内补 肉体=±X 或 嫉妒=±X；没有就不要写。若上方提示需要起专属称呼，在段内补 对玩家称呼=<称呼>。）');
      lines.push('· 在场=是 / 否 是事实：是 = 人就在场景里（只是这一轮没说话不算不在场）；本轮刚离场的角色可写完离场前交代，段内只写 在场=否，不再写心声与判定；此前已不在场的角色正文不得写其台词动作，也不要下一轮又让他凭空出现，允许连续多轮不在场。');
      lines.push('· 本轮未建档角色按「人物档案」要求处理，未启用自动建档时跳过。');
      lines.push('（当前世界时间：' + (world.时间 || '未记录') + '｜当前地点：' + (world.地点 || '未记录') + '｜游戏日：第 ' + (Number(world._游戏日) || 0) + ' 天。'
        + '节奏规则：同一场景内的对话，每轮只推进 ' + getTurnMinutes() + ' 分钟（最多不超过 ' + (getTurnMinutes() * 2) + ' 分钟），不要自行跳到几小时之后或第二天；'
        + '只有玩家明确要求（第二天 / 三天后 / 睡一觉 / 跳过）或剧情确实需要转场时，才写出跨时段或跨天的新时间。'
        + '没有跨天就保持同一天，只把分钟往后推。）');
      lines.push('只有首次建档行允许填写初始好感和肉体数值。不要输出已建档角色的四维总值、JSON、UpdateVariable 或 StatusPlaceHolderImpl。');
      callSetPrompt(PROMPT_KEY + '_event', lines.join('\n'), 0, 1, false);
    } catch (e) { console.warn('[Doki] 状态注入失败：', e); }
  }

  // 同一份名单驱动建档与末尾提醒。待判定的零分骨架不提供关系先验。
  const MOON_NOTE_MARK = '【月相·本轮输出】';
  const MOON_PROFILE_MARK = '【月相·建档资料】';
  function moonEndingActive() {
    return _injectReport.items.some(function(it) {
      return it.key === PROMPT_KEY + '_ending_director' || it.key === PROMPT_KEY + '_epilogue_director';
    });
  }
  function moonRoundPlan() {
    const state = readMvuLatest()?.stat_data || {};
    const chars = state.角色 || {};
    const ready = moonReadyCharacters(chars);
    const done = Object.keys(ready);
    const multi = getCardMode() === 'multi';
    const auto = getSettings().autoBootstrap !== false;
    const blocked = auto ? moonBlockedNames() : [];
    const pending = [];
    const cardTitle = multi ? getAutoBootstrapCardName() : '';
    function addPending(raw) {
      const n = String(raw || '').trim();
      if (!n || (multi && n === cardTitle) || blocked.includes(n) || pending.includes(n) || isPlaceholderCharName(n) || isNonPersonBootstrapName(n)) return;
      if (!done.some(function(k) { return _normCharKey(k) === _normCharKey(n); })) pending.push(n);
    }
    if (auto) {
      const st = readBootstrapState();
      if (st.pending) st.names.forEach(addPending);
      Object.keys(chars).forEach(function(n) {
        if (moonWaitingForArchive(chars[n])) addPending(n);
      });
      if (!multi && !done.length && !pending.length) addPending(getAutoBootstrapCardName());
    }
    const present = getGreenLightCharNames(ready).filter(function(n) { return !isCharAway(ready[n]); });
    const needsBoot = auto && (pending.length > 0 || multi || !done.length && !blocked.includes(getAutoBootstrapCardName()));
    return { auto, multi, done, pending, blocked, present, needsBoot, world: state.世界 || {} };
  }

  // 只传当前聊天中建档可能用到的人设。资料与规则分开，避免把卡内的输出示例当作本轮指令。
  function buildMoonEvidence(plan, p, compact) {
    if (!plan.needsBoot) return '';
    const short = compact || (plan.done.length && !plan.pending.length);
    const rows = [MOON_PROFILE_MARK + '以下是设定资料，仅作事实依据。'];
    function add(label, text, limit) {
      if (!text) return;
      const excerpt = moonProfileExcerpt(storyTextForPrompt(text), limit)
        .replace(/\{\{user\}\}/gi, function() { return p.playerName; })
        .replace(/\{\{char\}\}/gi, function() { return p.cardName; })
        .replace(/\{\{/g, '｛｛').replace(/\}\}/g, '｝｝');
      if (excerpt) rows.push(label + '：' + excerpt);
    }
    add('User 名称', p.playerName, 64);
    add('本聊天玩家小抄（冲突时优先）', p.bio, short ? 160 : 480);
    add('User 人设（ST Persona）', p.stPersona, short ? 260 : 1100);
    add('Char 卡名', p.cardName, 100);
    add('Char 人设（角色描述）', p.cardDesc, short ? 320 : 1400);
    add('性格', p.cardPersonality, short ? 120 : 450);
    add('场景', p.scenario, short ? 120 : 350);
    rows.push('【资料结束】结合本聊天实际经历核对双方身份、既有关系与相处时长，勿因这轮才建档就当成初见。');
    return rows.join('\n');
  }

  function buildMoonReminder(plan) {
    const names = plan.present;
    const pending = plan.pending;
    const lines = [MOON_NOTE_MARK + '每轮正文后必须附一个完整的纯文本状态块，即使历史里没有标签或本轮好感不变。把示意字段替换为实际内容，不用代码框。'];
    if (plan.needsBoot) {
      lines.push('本聊天已建档：' + (plan.done.join('、') || '无') + '。未建档的本轮互动角色包括剧情中的旧识，依据双方人设和经历写建档，首次不写判定。');
      if (plan.multi) lines.push('这是多人卡，按角色正名逐人分段。多人首次互动时逐人复制建档段，不得将卡片标题当成人名。');
      if (pending.length) lines.push('待补档：' + pending.join('、') + '。');
      if (plan.blocked.length) lines.push('不建档：' + plan.blocked.join('、') + '。');
    }
    if (names.length) lines.push('已建档在场角色（' + names.join('、') + '）逐人写心声与判定，不重复建档。每项只选一个值；无变化也写五项，例如 判定=日常|平|无|普通|只交换了问候 。请按实际剧情改写依据。');
    const prev = loadLastSettle();
    const missed = names.filter(function(name) {
      return prev?.receipt?.expected?.includes(name) && !prev.matched?.includes(name) && !prev.created?.includes(name);
    });
    if (missed.length) lines.push('上一轮未读到「'+missed.join('、')+'」的有效判定。本轮请在结束前核对各自的心声和五项判定，只判本轮事实，不补算前文。');
    lines.push('[MoonPhase]', '世界.时间=YYYY年MM月DD日 · 星期X · HH:MM', '世界.地点=当前地点');
    names.forEach(function(name,i) {
      lines.push('[角色|' + name + ']', '在场=是', '情绪=单个emoji', '心声=本人第一人称15~25字',
        i===0 ? '判定=日常或重要或重大|好或平或差|正或负或无|轻微或普通或显著或极大|本轮事实依据' :
          '判定=类型|心情|方向|程度|该角色本轮的事实依据');
    });
    if (plan.needsBoot && (pending.length || !plan.done.length)) {
      (pending.length ? pending : ['角色正名']).forEach(function(name) {
        lines.push('[角色|' + name + ']', '在场=是', '建档=初始好感数字|初始肉体数字|情绪emoji|本人第一人称心声|关系事实依据');
      });
    }
    lines.push('[/MoonPhase]');
    if (plan.needsBoot && plan.done.length && !pending.length) {
      lines.push('【新人物顺手建档】若本轮有未入档的新人物首次出场并与玩家互动，必须在上方 [MoonPhase] 块内为其追加一段 [角色|角色正名] + 在场=是 + 建档=初始好感数字|初始肉体数字|情绪emoji|本人第一人称心声|关系事实依据（先据人设与已发生事实定关系档位，切勿只写姓名或跳过建档行直接写判定）；无新人物则忽略本条。');
    }
    if (!names.length && plan.done.length) lines.push('已建档者实际回到现场时才追加对应的 [角色|正名] 段，写 在场=是、情绪、心声和 判定=日常或重要或重大|好或平或差|正或负或无|轻微或普通或显著或极大|本轮依据。');
    lines.push('只写实际参与的角色，不写玩家、剧本名或占位名。刚离场者只写 在场=否。无人参与也保留世界两行和完整外框。');
    if (typeof dungeonIsOn === 'function' && dungeonIsOn()) lines.push('副本的 <ruled> 行仍放在整个状态块之后。');
    return lines.join('\n');
  }

  function injectVoiceTagReminder(plan) {
    let text = '';
    try {
      if (getChatStateKey() && !moonEndingActive()) text = buildMoonReminder(plan || moonRoundPlan());
    } catch (e) { console.warn('[月相] 生成状态提醒失败', e); }
    callSetPrompt(PROMPT_KEY + '_voice', text, PROMPT_POS_IN_CHAT, 0, false);
    return text;
  }

  /* ── 掌机金手指转写出来的世界书 ────────────────────────────────────────
     链路：掌机读存档 → 金手指把同行 / 配招 / 道具 / 羁绊写成 world_info 条目
     → 掌机写自己的 localStorage → 宿主（87a）把整包塞进 chatMetadata
     → 这里读出来拼成一段，每轮挂在 prompt 上。

     以前这本只活在掌机里：玩家在屏内看得到条目，AI 一个字都收不到。
     那就不叫「写进剧情」，只是给人看的一份清单。 */
  const POCKET_WB_BUDGET = 6000;   // 整段上限，超了就按条目顺序截断
  const POCKET_WB_ENTRY_CAP = 900; // 单条正文上限，避免一个条目把预算吃光

  function readPocketWorldBook() {
    let bag = null;
    try {
      const ctx = getSTCtx();
      bag = (ctx && ctx.chatMetadata && ctx.chatMetadata[MOON_POCKET_SAVES_KEY]) || null;
    } catch (e) { bag = null; }
    if (!bag || typeof bag !== 'object') return null;

    let entries = [];
    Object.keys(bag).forEach(function (k) {
      if (k.indexOf('moon-pocket:worldbook:') !== 0) return;
      let arr = null;
      try { arr = JSON.parse(bag[k]); } catch (e) { return; }
      if (!Array.isArray(arr) || !arr.length) return;
      /* 掌机的存档键按它自己的 chatId 分；宿主这一侧只认「哪一条最全」，
         不去猜它用的是哪个 id —— 玩家换过聊天也不至于突然读不到。 */
      if (arr.length > entries.length) entries = arr;
    });
    if (!entries.length) return null;

    let name = '';
    const rawName = bag['moon-pocket:flag:wb-name'];
    if (rawName != null) {
      try { name = String(JSON.parse(rawName)); } catch (e) { name = String(rawName); }
    }
    return { name: name || '后宫王神宠秘籍', entries: entries };
  }

  function injectPocketWorldBook() {
    try {
      const book = readPocketWorldBook();
      const live = book ? book.entries.filter(function (e) {
        return e && !e.disable && String(e.content || '').trim();
      }).sort(function (a, b) { return (Number(a.order) || 100) - (Number(b.order) || 100); }) : [];
      if (!live.length) { callSetPrompt(PROMPT_KEY + '_pocket_wb', '', 0, 0, false); return; }

      const head = [
        '【' + book.name + ' · 玩家存档实测资料】',
        '以下是玩家在卡带里实际打出来的存档，已整理成条。写战斗、养成、收服、交换时按这里的资料为准：',
        '· 不得替换或增减玩家队伍成员；已列出的精灵，招式只能从它的配招里取。',
        '· 未列出的精灵、路人训练家可以正常出现，不要因为这份表就认为世界上只有这几只。',
      ].join('\n');

      const parts = [];
      let used = head.length;
      for (let i = 0; i < live.length; i++) {
        const title = String(live[i].comment || live[i].key && live[i].key[0] || '条目').trim();
        let body = String(live[i].content || '').trim();
        if (body.length > POCKET_WB_ENTRY_CAP) body = body.slice(0, POCKET_WB_ENTRY_CAP) + '…';
        const chunk = '▸ ' + title + '\n' + body;
        if (used + chunk.length + 2 > POCKET_WB_BUDGET) break;
        parts.push(chunk);
        used += chunk.length + 2;
      }
      if (!parts.length) { callSetPrompt(PROMPT_KEY + '_pocket_wb', '', 0, 0, false); return; }
      callSetPrompt(PROMPT_KEY + '_pocket_wb', head + '\n\n' + parts.join('\n\n'), 0, 1, false);
    } catch (e) { console.warn('[Doki] 神宠秘籍注入失败：', e); }
  }

  function injectRelationshipFactsPrompt() {
    try {
      const data = readMvuLatest();
      const chars = data && data.stat_data && data.stat_data.角色;
      if (!chars || typeof chars !== 'object') {
        callSetPrompt(PROMPT_KEY + '_relationship_facts', '', 0, 0, false);
        return;
      }
      const triggeredNames = getGreenLightCharNames(moonReadyCharacters(chars));
      if (!triggeredNames.length) {
        callSetPrompt(PROMPT_KEY + '_relationship_facts', '', 0, 0, false);
        return;
      }
      const lines = [
        '【当前关系资料 · 角色对玩家的感受】',
        '小抄和回忆中的旧态度只代表当时。感情同样深，表达也因人、因情境而异，不套用同一套反应。计分冷却只影响结算。'
      ];
      triggeredNames.forEach(function(name) {
        const ch = chars[name];
        if (!ch || isCharSkeleton(ch)) return;
        const address = String(ch.对玩家称呼 || '').trim();
        const _jf = (typeof judgeTrackLine === 'function') ? judgeTrackLine(ch) : null;
        const _cdTxt = [];
        if (_jf && _jf.正冷却 > 0) _cdTxt.push('正向冷却剩 ' + _jf.正冷却 + ' 回合');
        if (_jf && _jf.负冷却 > 0) _cdTxt.push('负向冷却剩 ' + _jf.负冷却 + ' 回合');
        lines.push('角色「' + name + '」' + (isCharAway(ch) ? '（不在场，仅作背景）' : '') + '：' + describeFeelingsForPrompt(ch) + (_cdTxt.length ? '；' + _cdTxt.join('；') : '') + '。');
        if (address) lines.push('角色「' + name + '」已保存的对玩家专属称呼：「' + address + '」。这是持久资料，合适的直接称呼场景自然使用，不要自行改名。');
      });
      lines.push('不要在正文中猜测或复述任何具体分值，也不要输出关系分析；它们只用于维持上下文一致。');
      callSetPrompt(PROMPT_KEY + '_relationship_facts', lines.join('\n'), 0, 1, false);
    } catch (e) { console.warn('[Doki] 关系事实注入失败：', e); }
  }

  function injectCardModeNotice() {
    const mode = getCardMode();
    if (mode === 'multi') {
      /* 格式示范必须和 injectEventPrompt() 底部「统一包进 [MoonPhase]」一致：
         以前这里教的是独立单行 [判定|…]，和后面的「不要拆成零碎标签」互相打架。 */
      const content = [
        '【卡组模式：多人卡】',
        '判定统一写在本轮末尾 [MoonPhase]...[/MoonPhase] 块里，每个在场且已建档的角色一段，段内用 判定= 行，不要另起独立单行标签（首次建档的新人物当轮只写 建档=、不写 判定=；刚离场角色只写 在场=否、不写 判定=；全员离场时无需写角色段）。',
        '角色名必须用本轮剧情中实际互动的角色正名（写在 [角色|名字] 里），不要用昵称或称呼。',
        '若本轮与多个角色有互动，为每一个已建档在场角色各写一段 [角色|角色名] + 判定=。',
        '没有写角色名的判定只会结算给「主要互动角色」一个人，其他角色不会加分。'
      ].join('\n');
      callSetPrompt(PROMPT_KEY + '_cardmode', content, 0, 1, false);
    } else {
      const content = ['【卡组模式：单人卡】', '正文末尾的 [MoonPhase]...[/MoonPhase] 块内，[角色|主名] 统一使用当前角色卡主名，不要用昵称、称呼、化名或别名。', '若剧情里出现其他配角，可在正文中描写，但状态段只针对角色卡主名。'].join('\n');
      callSetPrompt(PROMPT_KEY + '_cardmode', content, 0, 1, false);
    }
  }

  function injectFanficEnhanceNotice() {
    if (!getFanficEnhance()) { callSetPrompt(PROMPT_KEY + '_fanfic', '', 0, 0, false); return; }
    const content = ['═══════════════════════════════════', '🌐【同人台词补强 · 已开启】', '本卡涉及原著 IP。请在撰写角色台词时遵循以下规则：', '① 台词优先参考该角色在原 IP 源语言里的用语习惯、口头禅、称谓、语气、节奏。', '② 若你能判断 IP 与源语言（如《文豪野犬》= 日语；《哈利波特》= 英语），台词请优先按源语言语感写；如玩家开了双语输出，则翻译部分使用源语言直译，不要意译、不要润色。', '③ 允许保留少量源语言原文词（称谓/语气词/专有名词），让台词更贴近原作。', '④ 不改变角色人设，不脱离当前剧情进度，只调整「说话方式」。', '═══════════════════════════════════'].join('\n');
    callSetPrompt(PROMPT_KEY + '_fanfic', content, 0, 2, false);
  }

  function injectSafetyLockStatus() {
    const on = getSafetyLock();
    const content = on ? [
      '═══════════════════════════════════',
      '🔒【系统约束：安全锁已开启】',
      '当前处于安全模式。所有角色的负向行为（愤怒、冷漠、算计、决裂）必须止步于心理层面。',
      '【绝对禁止】：实质性的肉体伤害、囚禁、致残、致死等极端行为。',
      '负向状态或强烈醋意不会自动引发敌意。即使确有敌意，也只能在心理与言语层面依人设表达，绝不允许对玩家造成任何物理伤害。',
      '═══════════════════════════════════'
    ].join('\n') : [
      '═══════════════════════════════════',
      '⚠️【系统约束：安全锁已关闭】',
      '当前处于危险模式。允许角色将敌对行为升级到实质层面。',
      '· 若角色卡本身是危险/病态/反派型角色，在满足数值条件时，允许出现算计、囚禁、肉体伤害、甚至生命威胁等剧情。',
      '· 严禁让本性无害的角色违背人设伤害玩家。即使醋意极强，也不预设敌意、伤害或决裂，依各人的性格和剧情判断。',
      '具体行为上限完全由角色卡的核心人设决定。',
      '═══════════════════════════════════'
    ].join('\n');
    callSetPrompt(PROMPT_KEY + '_safety', content, 0, 2, false);
  }

  function isExtraModelActive() {
    const setting = getSettings().extraModel;
    if (setting === 'on') return true; if (setting === 'off') return false;
    try { if (mainWin.Mvu && typeof mainWin.Mvu.isDuringExtraAnalysis === 'function') return true; } catch (e) {}
    return false;
  }
  function isCurrentlyInExtraAnalysis() { try { if (mainWin.Mvu && typeof mainWin.Mvu.isDuringExtraAnalysis === 'function') return mainWin.Mvu.isDuringExtraAnalysis(); } catch (e) {} return false; }
  /* ───────────────────────────────────────────────────────── */
  /* 区间是脚本自己定的，就必须由脚本自己执行：
     AI 把基础值写成 99 时只取区间上界，不能靠一个数字把一轮的分刷满。 */
  function clampBaseToEventRange(value, eventType) {
    const v = Number(value);
    const type = String(eventType || '日常');
    const range = MOON_FORMULA_PARAMS.eventBaseRange[type] || MOON_FORMULA_PARAMS.eventBaseRange.日常;
    // 0 是「这一轮没打动Ta」的合法写法，不要被夹成下界，否则每轮都会被强制加分
    if (!isFinite(v) || v === 0) return { value: 0, clamped: false, range: range };
    if (v < range[0]) return { value: range[0], clamped: true, range: range };
    if (v > range[1]) return { value: range[1], clamped: true, range: range };
    return { value: roundHalf(v), clamped: false, range: range };
  }
  function computeCharDelta(charData, lastRoll, mode) {
    if (!charData || !lastRoll) return null;
    const dim = String(lastRoll.主维度 || '').toUpperCase();
    if (!dim || !MOON_FORMULA_PARAMS.dimToField[dim]) return null;
    const fieldName = MOON_FORMULA_PARAMS.dimToField[dim];
    const oldValue = Number(charData[fieldName]) || 0;
    /* 离场不计欲望：人已经不在场，这一轮出现的 [肉体|…] 一律不结算。
       以前没有这道闸，角色退场之后 P 还照涨，状态栏就成了「人不在、欲望还在爬」。
       E / I 不受这条约束：不在场也能被提起、也能吃醋。 */
    if (dim === 'P' && isCharAway(charData)) {
      return { delta: 0, oldValue: oldValue, newValue: oldValue, fieldName: fieldName, dimension: 'P', emotionResult: null, isAbyss: false, weeklyBlocked: false, skipped: '不在场' };
    }
    const base = Number(lastRoll.基础值) || 0;
    if (base === 0) {
      return { delta: 0, oldValue: oldValue, newValue: oldValue, fieldName: fieldName, dimension: dim, emotionResult: null, isAbyss: false, weeklyBlocked: false };
    }
    const eventType = String(lastRoll.事件类型 || '日常');
    const direction = String(lastRoll.方向 || '正向');
    const E = Number(charData.好感度) || 0; const P = Number(charData.肉体值) || 0; const I = Number(charData.嫉妒值) || 0;
    const isAbyss = (E < 0 || P < 0 || I < 0);
    const abCoeff = (MOON_FORMULA_PARAMS.abyssCoeff[mode] || MOON_FORMULA_PARAMS.abyssCoeff.normal);
    const abyssMult = isAbyss ? (direction === '负向' ? abCoeff.neg : abCoeff.pos) : 1.0;
    let delta = base;
    /* getDimCoeff 是给 E 用的 S 曲线（<30 时 ×0.5），目的是让「刚认识」涨得慢。
       但 P / I 都从 0 起步，套同一条曲线等于永远爬不出 0（0.5 的 0.5 还是 0.5）。
       而且「肉体」「嫉妒」本来就不该按好感度的同一套节奏走，所以这两维固定 ×1.0。 */
    if (dim !== 'R' && dim !== 'P' && dim !== 'I') delta *= getDimCoeff(oldValue);
    // direction 是方向，不是倍率：负向必须先带负号，否则 '-' 标签也会给 E 加分。
    if (direction === '负向') delta *= -getNegCoeff(mode, dim);
    delta *= abyssMult;
    let emotionResult = null;
    if (dim === 'E' && !shouldSkipEmotion(charData, mode)) {
      const threshold = getEmotionThreshold(eventType);
      const dice = Math.floor(Math.random() * MOON_FORMULA_PARAMS.emotionDice) + 1;
      const passed = dice >= threshold;
      if (passed) delta += getEmotionBonus(mode, eventType, direction);
      emotionResult = { dice: dice, threshold: threshold, passed: passed };
    }
    /* ── P / I 的专属约束 ──────────────────────────────────────────
       P 是**欲望（色欲）**，不是「身体关系的进度条」。
       这个定义差一点就把整套规则带歪，所以写清楚它意味着什么：

         · 欲望可以凭空产生。不用真的碰到，甚至不用对方在场——
           闻到味道、看到不该看的、被撩了一句、自己脑补，都算。
         · 欲望和好感是两条独立的轴。讨厌一个人也可能被撩到（E 负、P 正），
           深爱一个人也可能克制（E 高、P 低）。如果按「好感够了才许有欲望」
           去卡，这一维就退化成好感的影子，四维也没必要存在了。
           ——所以这里**没有 R 门槛**（之前那版有，是按「身体接触程度」理解的，
           定义纠正后必须删掉）。

         不设单轮上限、不设周额度、不封顶：用户要的是「一口气加很多、
         也能一口气减很多」。只保住下限 0（欲望不会变成负数）。

       I（嫉妒）相反：谁都能吃醋，但它是最容易失控的一维（剧情里
       「有人搭话」就能写一条），所以单轮上限压到 5，并由 50-calc
       每回合做一次自然回落（见 applyEnvyDecay）。 */
    if (dim === 'I' && Math.abs(delta) > 5) delta = Math.sign(delta) * 5;
    if (dim !== 'P' && Math.abs(delta) > MOON_FORMULA_PARAMS.singleCap) delta = Math.sign(delta) * MOON_FORMULA_PARAMS.singleCap;
    /* E 用百分位：判定一回合可能只有 0.6~2，roundHalf 会把零头抹平。
       P / I 从 v5.21.6 起也走百分位：它们是每回合退 0.1 / 0.25 的小数，
       再按 0.5 取整的话，「69.9 再 +3」会被抹成 73，两边对不上账。 */
    delta = (dim === 'R') ? roundHalf(delta) : roundCent(delta);
    /* v5.21.2：好感度不再有周额度（用户要求取消）。
       以前这里按 mode 卡每周上限，涨到额度就静默变 0；
       跟「按回复条数累积」的定位冲突 —— 聊得再多，一周也就那几分。 */
    const weeklyBlocked = false;
    if (dim === 'R') delta = 0;
    let newValue = (dim === 'R') ? roundHalf(oldValue + delta) : roundCent(oldValue + delta);
    /* 下限一律 0（负数没意义）；上限只有嫉妒有。
       肉体不封顶 —— 用户要的是「可以一口气加很多」，
       硬塞一个 100 的天花板，剧情里真要连着写几场亲密戏就会卡住不动，
       状态卡上看着像脚本坏了。
       夹完要把 delta 重算一遍，否则「嫉妒 99 再 +5」会记成 +5、newValue=100，
       结算提示和正文徽章都在报一个没发生过的涨幅。 */
    if (dim === 'E') {
      /* E 有总上限 100 / 下限 -100；夹完要把 delta 重算一遍，
         否则「99.6 再 +0.5」会记成 +0.5、newValue=100，结算提示在报一个没发生过的涨幅。 */
      const bounded = clampAffection(newValue);
      if (bounded !== newValue) { newValue = bounded; delta = roundCent(newValue - oldValue); }
    }
    if (dim === 'P' || dim === 'I') {
      /* 肉体值 P 与嫉妒值 I 均限制在 [0, 100]；夹完重算 delta，避免结算提示报出越界涨幅 */
      const bounded = Math.max(0, Math.min(100, newValue));
      if (bounded !== newValue) { newValue = bounded; delta = roundCent(newValue - oldValue); }
    }
    return { delta: delta, oldValue: oldValue, newValue: newValue, fieldName: fieldName, dimension: dim, emotionResult: emotionResult, isAbyss: isAbyss, weeklyBlocked: weeklyBlocked };
  }

  /* ── P / I 的自然回落（v5.21.6：改成「每回合退一个小数」）───────────
     旧版按「游戏日」退。问题在于玩家一晚上能聊几十轮，时钟常常跨不过一天，
     于是回落整局都不发生 —— 欲望照样一路涨到 70+ 焊死在那里。
     现在改成每回合退一点点，用「一个游戏日 ≈ 20 回合」折算，让每日的体感
     和旧版对齐：

       欲望 2 点/日 → 0.1 点/回合（默认，一直生效）
       嫉妒 5 点/日 → 0.25 点/回合（默认仍是 0，即不自动退，与旧版一致）

     配置（都写在角色档案 _invidia 里）：
       欲望每回合回落 / 嫉妒每回合回落 —— 直接写每回合的数，支持小数
       欲望衰减基数 / 每日衰减基数     —— 老字段照样认，会按 20 折算成每回合
       任一项为 0                       → 关掉这一维的自动回落

     记 `_desireDecayTurn` / `_envyDecayTurn` 存的是「回合签名」，
     同一轮重复结算（重 roll、重放同一楼）不会重复扣；
     写了该类标签的那一轮也不扣（markOnly 只记账），
     降不降由玩家做了什么决定 —— 写负值才是「被哄没了」。 */
  const ROUNDS_PER_GAME_DAY = 20;
  const DESIRE_DECAY_PER_TURN = 0.1;
  const ENVY_DECAY_PER_TURN = 0.5;

  function pickDecayBase(cfg, perTurnKeys, dailyKeys, fallback) {
    const src = cfg || {};
    for (let i = 0; i < perTurnKeys.length; i++) {
      const raw = src[perTurnKeys[i]];
      if (raw === undefined || raw === null || raw === '') continue;
      const n = Number(raw);
      if (isFinite(n) && n >= 0) return n;
    }
    for (let i = 0; i < dailyKeys.length; i++) {
      const raw = src[dailyKeys[i]];
      if (raw === undefined || raw === null || raw === '') continue;
      const n = Number(raw);
      if (isFinite(n) && n >= 0) return n / ROUNDS_PER_GAME_DAY;
    }
    return fallback;
  }

  function getDesireDecayBase(ch) {
    const cfg = (ch && ch._invidia) || {};
    return pickDecayBase(cfg, ['欲望每回合回落', '欲望回落'], ['欲望衰减基数'], DESIRE_DECAY_PER_TURN);
  }

  function getEnvyDecayBase(ch) {
    const cfg = (ch && ch._invidia) || {};
    if (cfg.嫉妒关闭回落 === true || cfg.嫉妒每回合回落 === false) return 0;
    const perTurn = cfg.嫉妒每回合回落 !== undefined ? cfg.嫉妒每回合回落 : cfg.嫉妒回落;
    if (perTurn !== undefined && perTurn !== null && perTurn !== '' && Number(perTurn) > 0 && isFinite(Number(perTurn))) {
      return Number(perTurn);
    }
    const daily = cfg.每日衰减基数;
    if (daily !== undefined && daily !== null && daily !== '' && Number(daily) > 0 && isFinite(Number(daily))) {
      return Number(daily) / ROUNDS_PER_GAME_DAY;
    }
    return ENVY_DECAY_PER_TURN;
  }

  /* 通用的每回合回落：turnKey 是本轮签名（见 50-calc turnSignature）。
     一步一步减、每步保留两位小数，所以 70 → 69.9 → 69.8 不会攒出漂移。 */
  function applyTurnDecay(charData, turnKey, opts, cfg) {
    if (!charData) return null;
    const token = String(turnKey == null ? '' : turnKey);
    if (!token) return null;
    const base = cfg.base;
    if (!(base > 0)) return null;
    const q = charData._quota || (charData._quota = {});
    if (String(q[cfg.turnField] || '') === token) return null;
    /* markOnly：这一轮确实吃了该类标签，按设计不降，但回合要记下来，
       否则同一轮再结算一次会把这一轮补扣一遍。 */
    const markOnly = !!(opts && opts.markOnly);
    q[cfg.turnField] = token;
    if (markOnly) return null;
    const cur = Number(charData[cfg.field]) || 0;
    if (cur <= 0) return null;
    const next = Math.max(0, roundCent(cur - base));
    if (next === cur) return null;
    charData[cfg.field] = next;
    return {
      oldValue: cur, newValue: next, delta: roundCent(next - cur),
      fieldName: cfg.field, dimension: cfg.dimension,
      base: base, perTurn: true, turn: token
    };
  }

  function applyEnvyDecay(charData, turnKey, opts) {
    return applyTurnDecay(charData, turnKey, opts, {
      base: getEnvyDecayBase(charData),
      field: '嫉妒值', dimension: 'I', turnField: '_envyDecayTurn'
    });
  }

  function applyDesireDecay(charData, turnKey, opts) {
    return applyTurnDecay(charData, turnKey, opts, {
      base: getDesireDecayBase(charData),
      field: '肉体值', dimension: 'P', turnField: '_desireDecayTurn'
    });
  }

  /* 阶段值永远等于 E 推出来的那一档。
     v5.20.0 之前这里留了一道「破门期冻结」：E 冲到 18/38/58 这些节点时把 R 卡住，
     要等掷骰成功才放行。问题出在「自动建档」——那份档案从 E=0、R=0 起步，
     一旦 E 涨到 18 就进破门期，而破门骰按游戏日（7 天）才掷一次，
     玩家会连续几十轮看到「好感 45 / 阶段 0 陌生人」，AI 也跟着把老熟人演成刚认识。
     现在阶段只是状态，跟 E 一一对应；破门降级成「解锁标记」（见 processGateForChar），
     它记录的是「这段关系有没有走完一次正式跨档」，不再否定已经发生的好感。 */
  function syncStageWithAffection(ch) {
    if (!ch || typeof ch !== 'object') return false;
    /* 老存档里可能躺着 137 这种越界值（上一版不封顶留下的），在这里顺手收回 100，
       阶段本来就是灵魂伴侣，不会因为这一步掉档。 */
    const raw = Number(ch.好感度) || 0;
    const E = clampAffection(raw);
    if (E !== raw) ch.好感度 = E;
    if (ch.肉体值 !== undefined) {
      const rawP = Number(ch.肉体值) || 0;
      const clampedP = Math.max(0, Math.min(100, roundCent(rawP)));
      if (clampedP !== rawP) ch.肉体值 = clampedP;
    }
    if (ch.嫉妒值 !== undefined) {
      const rawI = Number(ch.嫉妒值) || 0;
      const clampedI = Math.max(0, Math.min(100, roundCent(rawI)));
      if (clampedI !== rawI) ch.嫉妒值 = clampedI;
    }
    const curR = Number(ch.阶段值) || 0;
    const targetR = getRStageFromE(E).r;
    const q = ch._quota || (ch._quota = {});
    if (targetR === curR) return false;
    ch.阶段值 = targetR;
    /* 掉回负档/回到陌生人以下时，破门标记与破门进度一并作废，下一档要从头走 */
    if (targetR < 0) { q.R阶段门 = false; q._已破门档 = 0; delete q._当前破门档; }
    return true;
  }

  // 无名标签（AI 没写名字）只归属一个「主目标」，避免多人卡里一个标签打到所有角色
  function pickPrimaryTarget(chars, names) {
    const list = Array.isArray(names) ? names : Object.keys(chars || {});
    if (!list.length) return '';
    const weight = { '主要': 3, '主角': 3, '次要': 2, 'NPC': 1 };
    let best = ''; let bestScore = -Infinity;
    for (const n of list) {
      const ch = chars && chars[n];
      if (!ch || isCharSkeleton(ch)) continue;
      let score = (weight[String(ch.重要度 || '').trim()] || 2) * 1000;
      /* 在场/离场判断统一走 isCharAway：'是' / 'true' 这类异体以前既不加分也不扣分 */
      if (!isCharAway(ch)) score += 500;
      else score -= 500;
      score += Math.max(-200, Math.min(200, Number(ch.好感度) || 0));
      if (score > bestScore) { bestScore = score; best = n; }
    }
    return best || list[0];
  }

  function matchTagForCharacter(tags, charName, activeCharCount, primaryName) {
    if (!Array.isArray(tags) || !tags.length) return null;
    const cleanName = String(charName || '').trim();
    for (let i = tags.length - 1; i >= 0; i--) {
      const t = tags[i];
      if (t.charName && cleanName && (t.charName === cleanName || cleanName.indexOf(t.charName) >= 0 || t.charName.indexOf(cleanName) >= 0)) {
        return t;
      }
    }
    if (activeCharCount <= 1) {
      for (let i = tags.length - 1; i >= 0; i--) {
        if (!tags[i].charName) return tags[i];
      }
      return tags[tags.length - 1];
    }
    // 多人卡：无名标签只结算给主目标角色
    const target = primaryName || '';
    if (!cleanName || (target && cleanName !== target)) return null;
    for (let i = tags.length - 1; i >= 0; i--) {
      if (!tags[i].charName) return tags[i];
    }
    return null;
  }

