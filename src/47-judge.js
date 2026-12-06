/* ══════════════════════════════════════════════════════════════════════
   按回复判定（v5.20.0）

   任务书口径：AI 只描述「这一轮发生了什么」，数值一律由脚本算。
   旧版按事件预算摊分，等于用「预测的未来互动量」定价 —— 与 6.2 冲突，已废弃。

   一轮的结算：
     base = 影响程度(0.1 / 0.2 / 0.35 / 0.5)
          × 互动类型(日常 1.0 / 重要 1.5 / 重大 2.0)
          × 难度(1.2 / 1.0 / 0.8 / 0.6)
          × 心情(好 1.1 / 平 1.0 / 差 0.9)      ← 只 ±10%，不单独定价
     单轮封顶 1.5；数值本身封顶 100（灵魂伴侣线）/ 下限 -100（死敌）。

   冷却（两个计数器分开）：
     正向 3 连 → 3 回合不给涨；负向 3 连 → 1 回合不给扣（仅 safetyLock 开）
     冷却只拦同方向，不拦反方向 —— 「锁了加分」不等于「锁了解释」。

   防重复：
     每楼层记 楼层号 + 消息签名，同签名不二次结算；
     结算前拍一份快照，swipe / 删楼时按快照回滚，避免「同一条回复算两遍」。
   ══════════════════════════════════════════════════════════════════════ */

function judgeConfig() {
  return (MOON_FORMULA_PARAMS && MOON_FORMULA_PARAMS.judge) || {};
}

/* 把老存档里可能缺失的字段补齐，统一从这一处读 */
function judgeState(ch) {
  if (!ch._judge || typeof ch._judge !== 'object') {
    ch._judge = {
      v: 1, 正连加: 0, 正冷却: 0, 负连扣: 0, 负冷却: 0,
      事件: { 名: '', 类型: '', 总回合: 0, 已用: 0 },
      最后楼层: -1, 最后签名: '', 快照: null
    };
  }
  const j = ch._judge;
  ['正连加', '正冷却', '负连扣', '负冷却'].forEach(function (k) {
    if (typeof j[k] !== 'number' || !isFinite(j[k])) j[k] = 0;
  });
  if (!j.事件 || typeof j.事件 !== 'object') j.事件 = { 名: '', 类型: '', 总回合: 0, 已用: 0 };
  if (typeof j.最后楼层 !== 'number') j.最后楼层 = -1;
  if (typeof j.最后签名 !== 'string') j.最后签名 = '';
  /* 老版本把「连加」记在 _eventTrack 里，迁过来免得玩家白白重新起算 */
  if (!j.正连加 && ch._quota && ch._quota._eventTrack && Number(ch._quota._eventTrack.连加) > 0) {
    j.正连加 = Math.min(2, Number(ch._quota._eventTrack.连加) || 0);
  }
  return j;
}

/* 一条判定折成数值。challenge 走独立区间，不吃程度表。 */
function judgeValue(tag, mode) {
  const cfg = judgeConfig();
  if (!tag || tag.dir === '无') return 0;
  const sign = (tag.dir === '负') ? -1 : 1;

  if (mode === 'challenge') {
    const c = cfg.challenge || { min: 0.01, max: 0.05 };
    const lo = Number(c.min) || 0.01;
    const hi = Number(c.max) || 0.05;
    return roundCent(sign * (lo + Math.random() * Math.max(0, hi - lo)));
  }

  const base = (cfg.base && cfg.base[tag.degree] !== undefined) ? cfg.base[tag.degree] : 0.2;
  const typeMul = (cfg.typeMul && cfg.typeMul[tag.type] !== undefined) ? cfg.typeMul[tag.type] : 1;
  const moodMul = (cfg.moodMul && cfg.moodMul[tag.mood] !== undefined) ? cfg.moodMul[tag.mood] : 1;
  const diffMul = (cfg.diffMul && cfg.diffMul[mode] !== undefined) ? cfg.diffMul[mode] : 1;
  let v = base * typeMul * moodMul * diffMul;
  /* 兜底值必须跟现役量纲一致：以前写的是 1.5 / 12，属于 v5.21.1 的老口径。
     配置一旦缺字段（老存档覆盖、外部改了参数表），一条「普通」会突然按 1.5 结算，
     是 0.2 的 7.5 倍 —— 玩家看到的就是「同一句话昨天加 0.2、今天加 1.5」。 */
  const cap = Number(cfg.capPerReply) || 1.5;
  if (Math.abs(v) > cap) v = cap;
  return roundCent(sign * v);
}

/* 事件进度：脚本记，AI 不算。evTag 存在就（重新）开一场。 */
function judgeAdvanceEvent(ch, evTag, mode) {
  const cfg = judgeConfig();
  const j = judgeState(ch);
  if (evTag && evTag.name) {
    const type = evTag.type === '重大' ? '重大' : (evTag.type === '重要' ? '重要' : '日常');
    const def = type === '日常' ? 5 : 10;
    const want = Math.round(Number(evTag.rounds) || def);
    const total = Math.max(3, Math.min(20, want));
    const same = (j.事件.名 === evTag.name && j.事件.类型 === type && j.事件.已用 < j.事件.总回合);
    if (!same) {
      j.事件 = { 名: evTag.name, 类型: type, 总回合: total, 已用: 0 };
    }
  }
  if (j.事件.名) {
    j.事件.已用 = Math.min(j.事件.总回合, (Number(j.事件.已用) || 0) + 1);
    if (j.事件.已用 >= j.事件.总回合) {
      /* 事件完成：按任务书不额外给分（eventBonus 默认 0）。
         这里只记一个「刚结束」的标记，注入里让 AI 收尾。 */
      j.事件.已完成 = true;
    } else {
      j.事件.已完成 = false;
    }
  }
  return j.事件;
}

/* 快照 / 回滚 —— 只保一层，够覆盖 swipe 与删楼 */
function judgeSnapshot(ch) {
  const j = judgeState(ch);
  j.快照 = {
    E: Number(ch.好感度) || 0,
    正连加: j.正连加, 正冷却: j.正冷却,
    负连扣: j.负连扣, 负冷却: j.负冷却,
    事件: { 名: j.事件.名, 类型: j.事件.类型, 总回合: j.事件.总回合, 已用: j.事件.已用 },
    楼层: j.最后楼层, 签名: j.最后签名, 时间: Date.now()
  };
}

/* 回滚到上一次结算之前。返回是否真的回滚了。 */
function judgeRollback(ch) {
  const j = judgeState(ch);
  const s = j.快照;
  if (!s) return false;
  /* 回滚只把数值退回去。快照本身是夹过的，这里再夹一次兜住老存档的越界快照。 */
  ch.好感度 = clampAffection(Number(s.E) || 0);
  j.正连加 = Number(s.正连加) || 0;
  j.正冷却 = Number(s.正冷却) || 0;
  j.负连扣 = Number(s.负连扣) || 0;
  j.负冷却 = Number(s.负冷却) || 0;
  j.事件 = { 名: (s.事件 && s.事件.名) || '', 类型: (s.事件 && s.事件.类型) || '', 总回合: (s.事件 && s.事件.总回合) || 0, 已用: (s.事件 && s.事件.已用) || 0 };
  j.最后楼层 = -1;
  j.最后签名 = '';
  j.快照 = null;
  return true;
}

/* 结算前检查：同一楼层被 swipe、或被删掉，就把上一次的分退回去，再按新版算。
   不做这一步，swipe 一次就白拿一次加分 —— 玩家滑两下就能刷满。
   latestIdx 传当前最后一条 AI 的楼层号；-1 表示拿不到。 */
function judgeRollbackIfStale(ch, latestIdx) {
  const j = ch && ch._judge;
  if (!j || !j.快照) return false;
  const idx = Number(latestIdx);
  if (!isFinite(idx) || idx < 0) return false;
  if (idx <= Number(j.最后楼层)) return judgeRollback(ch);
  return false;
}

/* swipe / 删楼事件里对全体角色做一次回滚检查 */
function judgeRollbackAll(statData, latestIdx) {
  try {
    const chars = statData && statData.角色;
    if (!chars || typeof chars !== 'object') return false;
    let hit = false;
    Object.keys(chars).forEach(function (n) {
      const ch = chars[n];
      if (!ch || !ch._judge) return;
      if (judgeRollbackIfStale(ch, latestIdx)) hit = true;
    });
    return hit;
  } catch (e) { return false; }
}

/* 一轮结算。
   returns {
     ok, dup, dir, degree, delta, before, after, stage,
     cooldown: { kind:'正'|'负', left } | null,
     event: { 名, 类型, 已用, 总回合, 已完成 },
     blocked: '正冷却'|'负冷却'|'' ,
     safetyLock
   } */
function applyJudge(ch, tag, evTag, mode, opts) {
  opts = opts || {};
  const cfg = judgeConfig();
  const j = judgeState(ch);
  const floorIdx = (opts.floorIdx === undefined || opts.floorIdx === null) ? -1 : Number(opts.floorIdx);
  const sig = String(opts.sig || '');

  /* 同一楼层同一签名只结算一次：重新渲染、重复触发、刷新都不能再算 */
  if (floorIdx >= 0 && sig && j.最后楼层 === floorIdx && j.最后签名 === sig) {
    return { ok: true, dup: true, delta: 0, before: Number(ch.好感度) || 0, after: Number(ch.好感度) || 0 };
  }
  /* 楼层被 swipe 掉了（同号不同签名）：先把上一次的分退回去，再按新版算 */
  judgeRollbackIfStale(ch, floorIdx);

  judgeSnapshot(ch);
  const before = Number(ch.好感度) || 0;
  let delta = 0;
  let blocked = '';
  let cooldown = null;

  const dir = tag ? tag.dir : '无';
  if (dir === '正') {
    if (before >= AFFECTION_MAX) {
      /* 已经满 100：这一分加不进去，也不要白白消耗连加计数去触发冷却 ——
         否则玩家在终点线会被「冷却中」反复拦住，却永远涨不了。 */
      delta = 0;
      blocked = '已封顶';
    } else if (Number(j.正冷却) > 0) {
      j.正冷却 = Math.max(0, Number(j.正冷却) - 1);
      blocked = '正冷却';
      cooldown = { kind: '正', left: j.正冷却 };
    } else {
      delta = judgeValue(tag, mode);
      j.正连加 = (Number(j.正连加) || 0) + 1;
      j.负连扣 = 0;
      if (j.正连加 >= (Number(cfg.posStreak) || 3)) {
        j.正连加 = 0;
        j.正冷却 = Number(cfg.posCooldown) || 3;
      }
    }
  } else if (dir === '负') {
    const guard = (typeof getSafetyLock === 'function') ? getSafetyLock() : true;
    if (before <= AFFECTION_MIN) {
      delta = 0;
      blocked = '已封底';
    } else if (guard && Number(j.负冷却) > 0) {
      j.负冷却 = Math.max(0, Number(j.负冷却) - 1);
      blocked = '负冷却';
      cooldown = { kind: '负', left: j.负冷却 };
    } else {
      delta = judgeValue(tag, mode);
      j.正连加 = 0;
      if (guard) {
        j.负连扣 = (Number(j.负连扣) || 0) + 1;
        if (j.负连扣 >= (Number(cfg.negStreak) || 3)) {
          j.负连扣 = 0;
          j.负冷却 = Number(cfg.negCooldown) || 1;
        }
      } else {
        j.负连扣 = 0;      // 安全锁关闭：不启用连续扣分保护
      }
    }
  } else {
    /* 无变化：不涨不跌，但会打断两个「连续」计数（连续的定义就是没被打断） */
    j.正连加 = 0;
    if (typeof getSafetyLock !== 'function' || getSafetyLock()) j.负连扣 = 0;
  }

  /* 统一过 clampAffection：总上限 100（灵魂伴侣），下限 -100（死敌）。 */
  let after = clampAffection(before + delta);
  if (after !== before) ch.好感度 = after;
  const real = roundCent(after - before);

  const ev = judgeAdvanceEvent(ch, evTag, mode);

  if (floorIdx >= 0) { j.最后楼层 = floorIdx; j.最后签名 = sig; }

  const stage = getRStageFromE(after);
  return {
    ok: true, dup: false, dir: dir, degree: tag ? tag.degree : '无',
    /* type 给下游用：阶段门要按「这一轮是不是重大」决定要不要掷骰，
       50-calc 要拿它写 _lastRoll（老标签废弃后，这是唯一来源）。 */
    type: tag ? tag.type : '日常',
    delta: real, before: before, after: after,
    stage: stage, cooldown: cooldown, blocked: blocked,
    event: { 名: ev.名, 类型: ev.类型, 已用: ev.已用, 总回合: ev.总回合, 已完成: !!ev.已完成 },
    safetyLock: (typeof getSafetyLock === 'function') ? getSafetyLock() : true
  };
}

/* 注入用：只给事实，不给行为指导 */
function judgeTrackLine(ch) {
  const j = (ch && ch._judge) || null;
  if (!j) return null;
  const ev = j.事件 || {};
  return {
    正冷却: Number(j.正冷却) || 0,
    负冷却: Number(j.负冷却) || 0,
    事件: ev.名 ? {
      名: String(ev.名), 类型: String(ev.类型 || '日常'),
      已用: Math.min(Number(ev.已用) || 0, Number(ev.总回合) || 0),
      总回合: Number(ev.总回合) || 0, 已完成: !!ev.已完成
    } : null
  };
}
