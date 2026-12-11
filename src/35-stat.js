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
    lines.push('⚡【系统强制：月轨周期节点与事件导演】');
    lines.push('以下为脚本摇出的真实骰点/事件安排，AI 必须无条件采纳并体现在叙事中：');
    lines.push('');
    for (const g of gateLogs) {
      if (g.type === 'event_update' && g.event && g.event.type === 'first_meet') {
        const r = g.event.result;
        /* 以前这里打的是「1d20=N + 优势 <total>」—— total 是掷骰合计（骰点+优势-劣势），
           不是优势值。优势 2、骰点 11 会被播成「+13」，跟同一个事件里的 resultText 对不上。 */
        lines.push('【' + g.char + '】初见判定完成：1d20=' + r.dice + '（优势 ' + (Number(r.adv) || 0)
          + ' / 劣势 ' + (Number(r.dis) || 0) + '，合计 ' + r.total + '，阈值 ' + r.threshold + '）。');
        lines.push('  → ' + r.resultText);
        lines.push('  → 叙事要求：根据新的关系状态演绎角色对玩家的第一印象。');
      } else if (g.type === 'event_update' && g.event && g.event.type === 'debuff') {
        const r = g.event.result;
        lines.push('【' + g.char + '】玩家触发核心雷点，进入冷战期 ' + r.days + ' 天。');
        lines.push('  → E ' + r.oldE + ' → ' + r.newE + '（Δ' + r.delta + '）');
        lines.push('  → 状态说明：冷战标记、持续时间与脱困条件由脚本记录；不规定角色必须采取何种具体言行。');
      }
      if (g.type === 'gate_enter') {
        lines.push('【' + g.char + '】好感度 E=' + g.E + ' 已到达破门节点 ' + g.node + '。');
        lines.push('  → 进入破门期：本档的关系权限尚未解锁（表白、承诺这类"跨档"内容要等这次破门）。E 与阶段数值照常随剧情走，不冻结。阈值 = ' + g.threshold);
        lines.push('  → 状态说明：破门期只影响解锁，不规定角色必须如何回应玩家。');
      } else if (g.type === 'gate_success') {
        lines.push('【' + g.char + '】破门成功！由' + g.side + '掷骰成功。');
        lines.push('  → 本档关系权限已解锁（当前阶段 R=' + g.newR + '）。');
        lines.push('  → 状态说明：解锁只代表"可以走到这一步"，具体关系表现仍由角色性格和实际剧情决定。');
        for (const r of g.rolls) { lines.push('    · [' + r.side + '] 1d20=' + r.dice + '（阈值≥' + r.threshold + '）→ ' + r.result); }
      } else if (g.type === 'gate_roll') {
        lines.push('【' + g.char + '】破门判定（未通过）：');
        for (const r of g.rolls) { lines.push('    · [' + r.side + '] 1d20=' + r.dice + '（阈值≥' + r.threshold + '）→ ' + r.result); }
        lines.push('  → 状态说明：本次破门未通过，解锁继续推迟；E 与阶段数值不受影响，也不要求角色采取固定的停滞行为。');
      } else if (g.type === 'event_update') {
        const e = g.event;
        if (e.type === 'world_event') {
          lines.push('【' + g.char + '】主线事件触发：【' + e.name + '】。请立即进入主线，剩余 ' + e.rounds + ' 回合，不得拖延。');
        } else if (e.type === 'new_event') {
          if (e.isEgg) {
            lines.push('【' + g.char + '】触发大成功彩蛋事件：【' + e.name + '】。请在 ' + e.rounds + ' 回合内完成。');
            lines.push('  → 风格要求：必须严格按照【日常轻喜剧】风格推进。事件必须极度无厘头、充满巧合和黑色幽默。');
            lines.push('  → 绝对红线：1. 严禁崩坏角色人设；2. 不能太跳脱和超现实；3. 彩蛋只决定接下来事件的氛围，不改变原有世界观。');
            lines.push('  → 数值计算：本次彩蛋事件在判定上【完全等同于重大事件】—— 请在判定标签的「互动类型」位写「重大」，程度按正文实际表现填（轻微/普通/显著/极大）；数值由脚本算，不要自己报数。');
          } else {
            lines.push('【' + g.char + '】新事件开启：【' + e.name + '】(' + (e.isMajor ? '重大' : '日常') + ')。请在 ' + e.rounds + ' 回合内完成。');
            if (e.forbidMajor) {
              lines.push('  → 【主线临近警告】：距离下一次世界线变动不足一个月。本事件被强制降级为日常。请在叙事中收敛张力，为即将到来的主线蓄势。');
            }
          }
        } else if (e.type === 'event_progress') {
          lines.push('【' + g.char + '】当前事件【' + e.name + '】推进中，剩余 ' + e.remaining + ' 回合。');
        }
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
     现在只给数值和阶段名，演到什么程度交给世界书与玩家设定。 */

  function injectEventPrompt() {
    try {
      const data = readMvuLatest();
      if (!data || !data.stat_data || !data.stat_data.角色) return;
      const chars = data.stat_data.角色;
      const world = data.stat_data.世界 || {};
      const activeKeys = Object.keys(chars).filter(function(k) { return k !== '示例角色' && k !== 'You' && k !== '你'; });
      if (activeKeys.length === 0) return;
      const multiCard = getCardMode() === 'multi';
      const lines = [];
      /* ── 当前状态：AI 必须照抄这里的数字，不能自己编 ──────────
         以前这里只给「本轮事件类型 + 标签格式」，E/P/R/I 一个数字都没给，
         AI 就会在正文和草稿里瞎写「好感度 20」，和状态卡上的真实值对不上。
         现在把脚本算完的结果原样报给它，并明确禁止它自己复述数字。 */
      lines.push('════ 当前状态 · 唯一事实来源（脚本已结算，你无权修改） ════');
      activeKeys.forEach(function(name) {
        const ch = chars[name]; if (!ch) return;
        const E = Number(ch.好感度) || 0; const P = Number(ch.肉体值) || 0;
        const I = Number(ch.嫉妒值) || 0; const R = Number(ch.阶段值) || 0;
        const stage = getRStageFromE(E);
        const q = ch._quota || {};
        const address = String(ch.对玩家称呼 || '').trim();
        lines.push('· ' + name + '｜好感 E=' + E + '（关系阶段：' + stage.name + ' / R=' + R + '）｜肉体 P=' + P + '｜嫉妒 I=' + I +
          '｜情绪 ' + String(ch.情绪 || '😐') + '｜' + (ch.在场 === false ? '不在场' : '在场') +
          (address ? '｜已登记对玩家称呼「' + address + '」' : ''));
        /* 周额度只约束老标签那条路，不再往这里播报（v5.20.0 主线改成按回复判定） */
        if (address) {
          lines.push('  对玩家的专属称呼已固定为「' + address + '」；后续自然使用，不要擅自更改，也不要每句话都重复。');
        } else if (E >= 58 || R >= 3) {
          lines.push('  关系已达到可形成专属称呼的阶段。本轮请根据角色性格、语言习惯和真实相处经历，创造一个只属于该角色的对玩家称呼，并在后台变量块追加：角色.' + name + '.对玩家称呼=<称呼>。只生成一次，不用模板化的“亲爱的”。');
        }
      });
      /* 分工：脚本只出「数值 + 阶段」，表现交给世界书。
         玩家手里往往另有感情/关系向的世界书，那边才定义「朋友怎么相处」。
         两边都讲表现就会打架，所以这里把边界说死，并禁止 AI 自己再判一次关系。 */
      lines.push('→ 脚本只负责两件事：好感/亲密的加减结果，以及它落在哪一档关系。它不负责「这一档关系该怎么表现」——朋友怎么相处、暧昧到什么程度、恋人间怎么说话，一律以世界书和玩家设定为准；世界书若对当前关系有定义，以世界书为准，本段不得与它竞争，也不要自己另立一套标准。');
      lines.push('→ 关系判断已经完成，不要再自行评估或改写：不要写「我们算不算朋友」「关系好像进了一步」这类自评，不要用分数反推关系，也不要因为分高就自动加戏、因为分低就刻意冷场。需要提到关系时，直接用给定的阶段名。');
      lines.push('→ 正文与草稿里都不要写「好感度=XX」「当前关系阶段：XX（好感度XX）」这类数字，也不要输出 Phase.xxx、「关系阶段分析」这类段落；数值由状态卡统一展示，你重复只会和卡片打架。');
      lines.push('');
      activeKeys.forEach(function(name) {
        const ch = chars[name]; if (!ch) return;
        const q = ch._quota || {}; const es = q._eventState || {};
        const eventType = es.事件类型 || '日常';
        const _q = ch._quota || {};
        if (ch.在场 === true && _q._firstMeetDone !== true) {
          lines.push('【' + name + '】首次登场！');
          if (firstMeetMode() === 'dice') {
            lines.push('  初见骰由脚本直接掷出，你不需要输出任何初见标签，也不要自己写好感数字。');
          } else {
            lines.push('  请通读角色卡，判断玩家设定触发了哪些喜好/厌恶。');
            lines.push('  在正文末尾额外输出 `[初见|优势+X|劣势-Y]`（优势取值 0/+3/+6/+9，劣势取值 0/-3/-6）。');
            lines.push('  → 这只是「档位」，最终数值由脚本掷 1d20 结算，你不需要也不许写结果数字。');
            lines.push('  → 本轮忘了写也没关系：脚本会按无加成直接掷，不会再等下一轮。');
          }
        }
        const importance = String(ch.重要度 || '主要').trim();
        if (importance === '主要') lines.push('  ★ 角色定位：主要互动对象 —— 本轮叙事可优先关注Ta，但这不代表Ta已经喜欢玩家或必须主动亲近；态度仍由当前关系事实、人设与剧情决定。Ta 不在场时，不要为了「优先关注」把Ta写进场。');
        else if (importance === '次要') lines.push('  · 角色定位：次要角色 —— 可以互动，但不要抢主线攻略对象的戏份。');
        else lines.push('  · 角色定位：NPC —— 只做功能性出场，不展开情感线。');
        const _es = (ch._quota || {})._eventState || {};
        /* 这一个 forEach 是独立作用域：阶段名要在这里重新推一次 */
        const stage = getRStageFromE(Number(ch.好感度) || 0);
        const _tr = (typeof judgeTrackLine === 'function') ? judgeTrackLine(ch) : null;
        /* 事件进度：脚本记，AI 只读。不让模型自己数回合 —— 数不准，
           而且它会把「现在是第三回合」写进正文。 */
        if (_tr && _tr.事件) {
          const ev = _tr.事件;
          lines.push('🎬【事件】「' + ev.名 + '」（' + ev.类型 + '）第 ' + Math.max(1, ev.已用) + '/' + ev.总回合 + ' 回合。');
          if (ev.已完成) lines.push('  → 这一场已经走完，本轮收尾；下一段可以开新事件。');
          else lines.push('  → 把这一场推完再收尾，不要提前跳到结果。');
          lines.push('  → 事件名整场不变；换新事件时输出 [事件|事件名|日常或重要或重大|回合数]。');
        } else {
          if (_es.当前事件 && Number(_es.剩余回合) > 0) {
            lines.push('🎬【事件导演·本轮已定事件】「' + _es.当前事件 + '」（' + (_es.事件类型 || '日常') + '），还剩 ' + _es.剩余回合 + ' 回合。');
          }
          lines.push('🎬【事件】当前没有进行中的事件。');
          lines.push('  → 开新事件时输出一行：[事件|事件名|日常或重要或重大|回合数]（日常 5、重要/重大 10 回合）。');
          lines.push('  → 玩家发起的事同样算：玩家约 Ta、摊牌、做出决定性举动，也按这个标准分类。');
        }
        /* 关系状态 + 唯一硬约束。只给事实和一条底线，不写「该阶段应该怎样表现」。 */
        const _cool = [];
        if (_tr && _tr.正冷却 > 0) _cool.push('正向增长冷却中，还剩 ' + _tr.正冷却 + ' 次回复');
        if (_tr && _tr.负冷却 > 0) _cool.push('负向扣分冷却中，还剩 ' + _tr.负冷却 + ' 次回复');
        lines.push('📊【关系状态】好感 ' + formatEShow(ch.好感度) + ' · ' + stage.name
          + (_cool.length ? ' · ' + _cool.join('，') : ''));
        lines.push('   → 阶段不是行为指令：它只说明「现在有多少关系基础」，不规定 Ta 该冷淡还是该亲近。');
        lines.push('   → 阶段硬约束（唯一一条）：不得在缺乏正文事件支撑的情况下，表现出超出「' + stage.name
          + '」这个阶段所能支撑的关系基础（长期默契、深厚信任、稳定依恋、伴侣式关系）。'
          + '这条只限制「没有依据的关系基础」，不限制吸引、主动、拥抱、救助等具体行为。');
        lines.push('🔎【本轮判定】正文结束后输出一行：');
        lines.push('   [判定|' + name + '|日常或重要或重大|好或平或差|正或负或无|轻微或普通或显著或极大|一句依据（引正文）]');
        lines.push('   → 只判已经发生的事；依据写不出就判「无」，不要为了给分编一个理由。');
        lines.push('   → 方向、心情、程度分开判：Ta 心情差 ≠ 好感下降；Ta 拒绝你 ≠ 该扣分。');
        lines.push('   → 数值不用你给，脚本按「程度 × 类型 × 难度」结算；写超范围也只取边界。');
        const days = Number(es._距离主线天数);
        if (!isNaN(days) && isFinite(days)) {
          if (days <= 0) lines.push('  ⚡ 主线节点已触发：请全力演绎当前剧情，不得回避核心冲突。');
          else if (days <= 3) lines.push('  ⚡ 距主线节点还有 ' + Math.floor(days) + ' 天：剧情应快速升温，为即将到来的大事件做最后铺垫，营造暴风雨前的宁静。');
          else if (days <= 9) lines.push('  ⚠️ 距主线节点还有 ' + Math.floor(days) + ' 天：请开始铺垫、埋伏笔，适时通过NPC或环境暗示危机逼近。');
        }
        if (q.R阶段门 === true) lines.push('  ⚠️ 破门期：这一档的关系权限还没解锁（表白/承诺这类跨档内容要等破门成功）；数值本身照常走，不规定角色必须如何表现。');
        /* 本轮的关系边界。这是「分数锁死了、演出还在涨」的正面解法：
           光报一个 E=71 给它，AI 只会按剧情惯性往上推；把「这一档不许出现什么」列出来，
           它才有东西可以对照。和上面的阶段门提示不重复——那条讲数值，
           这条讲演出，二者一起才封得住。 */
        {
          /* 关系底子：建档时从人设/世界书里认定的既有关系。
             只抬不压 —— 写得出来「十几年兄妹」，演出就不该被数值压成刚认识。 */
          const _prior = ch._关系先验;
          if (_prior && (_prior.关系 || _prior.共处时长)) {
            const _pRel = String(_prior.关系 || '').trim();
            const _past = String(_prior.共处时长 || '').trim();
            if (_pRel || _past) {
              lines.push('  🧷 【' + name + '】关系底子：' + (_pRel || '已认识') + (_past ? '（' + _past + '）' : '')
                + '。这是建档时从人设和设定里认定的既有关系，演出手法要匹配它——'
                + '不要因为当前数值不高，就把老熟人演成刚认识。');
            }
          }
          /* 周额度已经不在主线上了（v5.20.0 改成按回复判定，冷却由 judge 管）。
             这里不再播报额度 —— 播报一个不再生效的上限，只会让 AI 以为「这周加不了分」。
             老标签 [Sylveina] 已在 v5.21.2 整体废弃，不再结算。 */
        }
        const db = q._debuff || {};
        if (db.冷战期 === true) lines.push('  💣 冷战期标记仍有效：持续时间与解除条件由脚本判定；该标记只提供关系背景，不指定角色必须采取的言行。');
        const E = Number(ch.好感度) || 0; const P = Number(ch.肉体值) || 0; const I = Number(ch.嫉妒值) || 0;
        if (E < 0 || P < 0 || I < 0) lines.push('  🌑 当前存在负值记录：它描述关系/状态曾受损，不要求角色必须敌视或自我否定。');
        if (q.表白期已通过 === true) lines.push('  💗 表白期已通过：关系已进入新阶段。');
        else if (q.表白期排除 === true) lines.push('  🚫 此角色已排除表白期（' + (q.表白期排除理由 || '无理由') + '）。');
      });
      lines.push('');
      lines.push('⚠️ 不要写 [Sylveina|L|+|3.5] 这类旧标签：它已经停止结算，写进正文只会被脚本剥掉。本轮的数值只走上面那一行 [判定|…]。');
      /* 分维度标签：肉体 / 嫉妒。
         
         以前只教了这一条 [Sylveina|…]，而它的维度默认是 E，
         所以四维里只有好感度会动，肉体值和嫉妒值从建档起就是死的。
         现在给出另外两条独立标签（格式照抄，只换开头那个词），
         并写清「什么时候才写」—— 不写触发条件，模型只会每轮硬凑一条。 */
      /* 肉体这一维的定义必须写清楚，否则模型会按「身体接触进度条」去填。
         它不是「发生过什么」，是「此刻有多想要」——这个差别决定了两件事：
         一、不用真的碰到也能涨（被撩到、看到、闻到、自己脑补都算）；
         二、它和好感是两条独立的轴（讨厌也可能被撩到，深爱也可能克制）。
         写不清这两点，四维就退化成一维加两个装饰。 */
      lines.push('【另外两维】');
      lines.push('  · 肉体值 = 欲望 / 色欲的强度，不是「身体关系的进度」。不需要真的发生什么，甚至不需要碰到：');
      lines.push('    被撩到、被逼近、闻到对方身上的味道、看到不该看的、脑子里反复想——都算。');
      lines.push('    输出一行：' + (multiCard ? '[肉体|角色名|L/M/H|+|数值]' : '[肉体|L/M/H|+|数值]'));
      lines.push('    涨：轻微心动 1~3，明显被撩到 5~10，几乎撑不住 15 以上。这一维不设上限、也没有周额度。');
      lines.push('    落：被泼冷水、被打断、被拒绝、尴尬到清醒、累到没那个心思 → 写负值，掉多少写多少（最低到 0）。');
      lines.push('    ⚠️ 它和好感是两条独立的轴：可以讨厌一个人却被撩到（E 负、P 正），也可以深爱却克制（E 高、P 低）。');
      lines.push('       不要写成「好感够了才配有的东西」，也不要用好感的高低去推它。');
      lines.push('  · 嫉妒值 = 醋意。出现第三方、玩家和别人亲近、或角色被晾在一边时写：' + (multiCard ? '[嫉妒|角色名|L/M/H|+|数值]' : '[嫉妒|L/M/H|+|数值]'));
      lines.push('    数值 0.5~5.0，按醋意强度给；玩家主动安抚或明确表态之后，写一条负向让它降下来（例：' + (multiCard ? '[嫉妒|角色名|L|-|1]' : '[嫉妒|L|-|1]') + '）。');
      lines.push('  这两行都是可选的：这一轮确实有欲望、有醋意才写，没有就不写，不要硬凑。');
      /* 转折不再是独立标签：它和「重大 + 极大」是同一件事。
         多留一条通道，模型就会二选一写错，而那条通道给的还是 AI 自定的 ±30。 */
      lines.push('【重大转折怎么表达】记忆恢复、生死关头、关系挑明、背叛、诀别——这种翻页的时刻，');
      lines.push('  用判定标签的「重大 + 极大」表达就够（类型写重大、程度写极大），不需要另写标签。');
      lines.push('  日常的你来我往、吃饱了、递杯水，判「日常 + 普通」即可，别每轮都往重大上靠。');
      lines.push('【重要：正则美化触发格式】正文剧情结束后，最后单独输出判定标签（如果这一轮还写了 [肉体] / [嫉妒]，放在它前面），下一行只输出小写字母 s。示例：');
      lines.push(multiCard ? '[判定|角色名|日常|平|正|普通|她把伞递过来，他接了才反应过来]' : '[判定|日常|平|正|普通|她把伞递过来，他接了才反应过来]');
      lines.push('s');
      lines.push('【后台变量块 · 每一轮都必须重写一遍】不是建档写一次就完事；这一轮漏写，脚本就收不到这一轮的情绪与心声，状态卡会停在上一轮。放在 s 之后、正文之外，脚本会自动收走，玩家看不到：');
      lines.push('世界.时间=<本轮结束时的世界时间，格式必须是 YYYY年MM月DD日 · 星期X · HH:MM，只能前进不能倒退>');
      lines.push('世界.地点=<本轮结束时的场景地点>');
      lines.push('接着给本轮出场的每个角色各写三行（角色名照抄档案里的正名，一个字都别改）：');
      lines.push('角色.<角色名>.情绪=<单个 emoji，写Ta这一轮结束时的情绪>');
      lines.push('角色.<角色名>.心声=<15~40字第一人称内心话，写Ta这一轮真正没说出口的那一句>');
      lines.push('角色.<角色名>.在场=true / false　← 这一行是事实，不是名单：');
      lines.push('    true = 人就在这个场景里（看得见、能对话）；false = 不在（走了、被带走、在别处、还没到）。');
      lines.push('    只是「这一轮没说话」不算不在场，仍然写 true。');
      lines.push('    写了 false 的角色，本轮正文里不能有他的台词、动作、心理；也不要下一轮又让他凭空出现——');
      lines.push('    他要回来得有具体由头（被叫来、自己找来、事件推进），并在正文里交代一句。');
      lines.push('    允许一个人连续多轮不在场（独处、分头行动、异地、时间跳跃），不要为了让对话有来有回就把他拉回来。');
      lines.push('只有当该角色 E≥58 或 R≥3，且档案中尚无对玩家专属称呼时，才额外输出一行：角色.<角色名>.对玩家称呼=<根据角色性格创造的独特称呼>。已有称呼时不要再输出或修改。');
      lines.push('→ 心声与情绪是「每轮刷新的即时状态」，不是档案字段：每一轮都要按本轮剧情重写，哪怕和上一轮很像也要换一句新的。直接复制上一轮的心声，等同于这一轮没写。');
      /* 这里再写一遍 [心声|…] 的短格式：后面那条 depth 0 的独立提醒是最显眼的一条，
         但它挂在最末尾，部分酒馆 / 提示词管理器版本会把 depth 0 的注入丢掉或折叠。
         写进这一块（depth 1、和状态同一条）等于留了条备用通道 ——
         两条内容一致，谁到了都能让模型看见。 */
      lines.push('写完正文后，再给每个出场角色单独补一行心声标签（脚本靠它更新状态卡，漏一行算本轮没写完）：[心声|角色名|一句此刻的内心话，20字以内]');
      lines.push('（当前世界时间：' + (world.时间 || '未记录') + '｜当前地点：' + (world.地点 || '未记录') + '｜游戏日：第 ' + (Number(world._游戏日) || 0) + ' 天。'
        + '节奏规则：同一场景内的对话，每轮只推进 ' + getTurnMinutes() + ' 分钟（最多不超过 ' + (getTurnMinutes() * 2) + ' 分钟），不要自行跳到几小时之后或第二天；'
        + '只有玩家明确要求（第二天 / 三天后 / 睡一觉 / 跳过）或剧情确实需要转场时，才写出跨时段或跨天的新时间。'
        + '没有跨天就保持同一天，只把分钟往后推。）');
      lines.push('【分工】剧情事件的种类与节奏由脚本的骰子与导演系统决定，你不需要自己另起大事件；拿到哪件事，就把它写成最好看的那一版。');
      lines.push('禁止在正文与后台变量块里输出 好感度/肉体值/阶段值/嫉妒值 数值，禁止输出 JSON、UpdateVariable、StatusPlaceHolderImpl 或任何解释文字；四维数值全部由本插件按标签在本地计算和保存。');
      callSetPrompt(PROMPT_KEY + '_event', lines.join('\n'), 0, 1, false);
    } catch (e) { console.warn('[Doki] 状态注入失败：', e); }
  }

  /* 每轮一条「心声提醒」，注入位置在 prompt 最下面（position 4 / depth 0）。

     为什么单独一条：上面那一大坨规则里其实已经写了「每轮都要重写心声」，
     但它埋在中间，模型写到后面就疲劳了，经常整轮不写 —— 状态卡只能显示「本轮未收到」。
     把同样的要求压成一行、放到最后，模型照做的概率明显更高（这一行的位置比措辞更管用）。

     只留「角色名 + 格式 + 一个例子」，不重复讲道理：这一段每轮都在最显眼的位置，
     写长了反而把正文挤掉。 */
  /* 这一行的原文同时留一份：除了走 extension_prompts，还要在请求发出前贴到 chat 末尾
     （见 injectTailIntoFinalChat）。两条通道内容一样，位置不同——系统提示区管「在不在」，
     最后一条管「有没有用」。 */
  let _voiceTailNote = '';
  function getVoiceTailNote() { return _voiceTailNote; }

  function injectVoiceTagReminder() {
    try {
      const data = loadLocalState();
      const chars = (data && data.stat_data && data.stat_data.角色) || {};
      /* 只在场的点名写心声 —— 这一段在 prompt 最下面，点名越多越挤正文。
         但离场这件事仍要留一句口子：不加的话，AI 判了 false 之后
         下一轮提醒里就没这个人了，状态卡会一直停在「离场」。 */
      const names = Object.keys(chars).filter(function(n) {
        const ch = chars[n];
        return ch && !isCharSkeleton(ch) && !isCharAway(ch);
      }).slice(0, 3);
      if (!names.length) { _voiceTailNote = ''; callSetPrompt(PROMPT_KEY + '_voice', '', 0, 0, false); return; }
      const lines = [];
      lines.push('【最后一步·正文之后】给 ' + names.join('、') + ' 各写一行心声标签，缺一行算本轮没写完：');
      lines.push('[心声|角色名|一句此刻的内心话（20 字以内）]');
      lines.push('例：[心声|' + names[0] + '|他居然记得礼堂的事。]');
      lines.push('有人离场就补 角色.<名字>.在场=false，不用写心声。');
      lines.push('玩家看不到，别夹在正文中间。');
      /* 分维度标签也放在这一条里提醒一次。
         上面那一大段里其实写清了「什么时候写肉体、什么时候写嫉妒」，
         但和历史遗留的「只输出一个 Sylveina 标签」放在同一屏，模型很容易记住后者、忘掉前者。
         这里只给最少的信息（有就写、没有别写），不重复讲触发条件——讲长了这一段就没人读了。 */
      lines.push('有欲望补 [肉体|角色名|L|+|3]，有醋意补 [嫉妒|角色名|L|+|2]，都没有就不写。');
      lines.push('真翻页就把判定写成「重大 + 极大」，别另开标签。');
      _voiceTailNote = lines.join('\n');
      callSetPrompt(PROMPT_KEY + '_voice', _voiceTailNote, 0, 0, false);
    } catch (e) { console.warn('[Doki] 心声提醒注入失败：', e); }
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
      const lines = [
        '【当前关系资料 · 只声明关系，不规定表现】',
        '以下为脚本保存的当前关系记录。本段只回答「你们现在是什么关系」，不回答「这种关系该怎么演」。',
        '剧本里谁更亲近、谁先低头、能开什么玩笑、要不要告白，按世界书（含玩家自带的感情/关系设定）和角色卡来写；世界书与本节冲突时，世界书优先。',
        '它不要求角色变得倒贴、冷漠、顺从、占有、告白或拒绝；不得仅凭分数推断角色会做出某种具体行为。',
        '关系已由脚本判定完成，你不需要再判断、也不要在正文里讨论「我们算什么关系」。小抄或旧对话中的态度描述不能擅自覆盖这份记录，也不能凭空升级关系。'
      ];
      Object.keys(chars).forEach(function(name) {
        const ch = chars[name];
        if (!ch || isCharSkeleton(ch)) return;
        const E = Number(ch.好感度) || 0;
        const R = Number(ch.阶段值) || 0;
        const P = Number(ch.肉体值) || 0;
        const I = Number(ch.嫉妒值) || 0;
        const stage = getRStageFromE(E);
        const address = String(ch.对玩家称呼 || '').trim();
        const q = ch._quota || {};
        /* 关系事实：只陈述状态，不给行为指导（任务书第八节）。 */
        const _jf = (typeof judgeTrackLine === 'function') ? judgeTrackLine(ch) : null;
        const _eShow = Math.round((Number(E) || 0) * 100) / 100;
        const _evTxt = (_jf && _jf.事件)
          ? ('当前事件=「' + _jf.事件.名 + '」（' + _jf.事件.类型 + '，第 ' + Math.max(1, _jf.事件.已用) + '/' + _jf.事件.总回合 + ' 回合）')
          : '当前事件=无';
        const _cdTxt = [];
        if (_jf && _jf.正冷却 > 0) _cdTxt.push('正向冷却剩 ' + _jf.正冷却 + ' 回合');
        if (_jf && _jf.负冷却 > 0) _cdTxt.push('负向冷却剩 ' + _jf.负冷却 + ' 回合');
        lines.push('角色「' + name + '」：好感=' + formatEShow(_eShow) + '；关系阶段=' + stage.name + '；'
          + _evTxt + (_cdTxt.length ? '；' + _cdTxt.join('；') : '') + '。');
        if (address) lines.push('角色「' + name + '」已保存的对玩家专属称呼：「' + address + '」。这是持久资料，合适的直接称呼场景自然使用，不要自行改名。');
      });
      lines.push('不要在正文中解释这些数值或复述关系分析；它们只用于维持上下文一致。');
      callSetPrompt(PROMPT_KEY + '_relationship_facts', lines.join('\n'), 0, 1, false);
    } catch (e) { console.warn('[Doki] 关系事实注入失败：', e); }
  }

  function injectCardModeNotice() {
    const mode = getCardMode();
    if (mode === 'multi') {
      const content = ['【卡组模式：多人卡】', '判定标签必须带角色名，格式：[判定|角色名|日常或重要或重大|好或平或差|正或负或无|轻微或普通或显著或极大|一句依据]，例：[判定|长谷川茗|日常|平|正|普通|她把伞递过来，他接了]。', '标签里的角色名必须使用本轮剧情中实际互动的角色正名，不要用昵称或称呼。', '若本轮与多个角色有互动，为每一个角色分别输出各自的判定标签。', '没有写角色名的标签只会结算给「主要攻略对象」一个人，其他角色不会加分。'].join('\n');
      callSetPrompt(PROMPT_KEY + '_cardmode', content, 0, 1, false);
    } else {
      const content = ['【卡组模式：单人卡】', '本轮数值标签统一使用角色卡主名（即当前对话的角色名）。', '不要用剧情里的昵称、称呼、化名或别名作为 <名>。', '若剧情里出现其他配角，可以在正文中描写，但数值标签只针对角色卡主名这一条。'].join('\n');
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
      '即使角色处于深渊负数状态、敌对状态，或 I 值爆表，也只能通过言语、眼神、疏远、决裂来表达敌意，绝不允许对玩家造成任何物理伤害。',
      '═══════════════════════════════════'
    ].join('\n') : [
      '═══════════════════════════════════',
      '⚠️【系统约束：安全锁已关闭】',
      '当前处于危险模式。允许角色将敌对行为升级到实质层面。',
      '· 若角色卡本身是危险/病态/反派型角色，在满足数值条件时，允许出现算计、囚禁、肉体伤害、甚至生命威胁等剧情。',
      '· 若角色卡本身无害/柔弱/善良，即使 I=100，敌对表现也必须止步于自我毁灭或激烈决裂，严禁 OOC 强行让无害角色伤害玩家。',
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
      const floor = Math.max(0, newValue);
      const bounded = (dim === 'I') ? Math.min(100, floor) : floor;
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
  const ENVY_DECAY_PER_TURN = 0;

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
    return pickDecayBase(cfg, ['嫉妒每回合回落', '嫉妒回落'], ['每日衰减基数'], ENVY_DECAY_PER_TURN);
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
      if (ch.在场 === true) score += 500;
      else if (isCharAway(ch)) score -= 500;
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

