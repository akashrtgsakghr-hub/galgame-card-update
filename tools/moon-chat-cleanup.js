/* ============================================================================
 * 月相系统 · 聊天抢救工具（在酒馆的浏览器控制台里跑）
 *
 * 作用：把「插件已经卸载/停用，但那一局还被旧数值和残留标签拖着」的聊天救回来。
 *
 * 用法：
 *   1. 打开出问题的那一局聊天，按 F12 → Console（手机端建议用电脑）
 *   2. 先复制本文件全部内容粘贴进去回车 —— 默认 MODE = 'scan'，只打印不改
 *   3. 看清报告里 欲望（肉体值）现在存在哪儿、有多少条消息带残留
 *   4. 把 MODE 改成 'clean'，确认 RESET 的目标值，再粘一次
 *
 * ⚠️ 会改写聊天消息文本。先做备份：酒馆菜单 → 导出聊天（JSONL），或复制一份 .jsonl
 *
 * 为什么光删正文没用：
 *   · 脚本把状态存在三个地方：localStorage、chatMetadata（会写进聊天文件的头部）、
 *     以及最近一条 AI 消息里的 <UpdateVariable> 块。删正文那一份，另外两份还在，
 *     下一次读取照样是 75。
 *   · 而且「隐藏」不等于「删掉」：正则/CSS 只是挡住你的眼睛，模型读的仍是原始文本，
 *     所以它看到 75 就继续往发情写 —— 这才是「见面就发情」的正反馈。
 * ========================================================================== */
(async () => {
  /* ── 开关 ─────────────────────────────────────────────────────────── */
  const MODE = 'scan';        // 先 'scan'，确认无误后再改 'clean'
  const RESET = {
    肉体值: 0,                // 欲望（LUST）。0 = 彻底归零；也可填 5、10
    嫉妒值: 0,
    好感度: null,             // null = 不动；填数字则整局所有角色改到这个值
    阶段值: null              // null = 按好感度自动换算
  };
  const CLEAR_RUNTIME = true; // 清 _invidia / _lastRoll / 冷战状态等会继续加分的运行时字段
  const STRIP_MESSAGES = true;// 从所有消息（含 swipe）里物理删除残留标签与变量行

  /* ── 环境 ─────────────────────────────────────────────────────────── */
  const ctx = (window.SillyTavern && SillyTavern.getContext)
    ? SillyTavern.getContext()
    : (typeof getContext === 'function' ? getContext() : null);
  const chat = (ctx && ctx.chat) || window.chat;
  const meta = (ctx && ctx.chatMetadata) || window.chat_metadata;
  const chatId = (ctx && ctx.chatId) || window.chatId || '';
  const charsArr = (ctx && ctx.characters) || window.characters || [];
  const charIndex = (ctx && ctx.characterId != null) ? ctx.characterId : window.this_chid;
  const card = charsArr[charIndex] || {};
  const avatar = card.avatar || '';

  const KEY = 'moon_phase_local_state_' + chatId + '|' + avatar;
  /* 阶段边界与脚本一致：0-16/17-33/34-50/51-67/68-84/85+，负档每 20 一档 */
  const stageOf = (e) => {
    if (e <= -80) return -5; if (e < -60) return -4; if (e < -40) return -3;
    if (e < -20) return -2; if (e < 0) return -1;
    if (e <= 16) return 0; if (e <= 33) return 1; if (e <= 50) return 2;
    if (e <= 67) return 3; if (e <= 84) return 4; return 5;
  };
  const log = (...a) => console.log('%c[月相抢救]', 'color:#38bdf8;font-weight:700', ...a);
  const warn = (...a) => console.warn('[月相抢救]', ...a);

  if (!chat || !Array.isArray(chat)) { warn('读不到聊天记录：请先打开那一局聊天再运行'); return; }
  log('聊天 =', chatId, '｜角色卡 =', card.name || '(未知)', '｜消息数 =', chat.length);
  log('状态键 =', KEY);

  /* ── 1. 读状态（三处都看一眼）─────────────────────────────────────── */
  const readJSON = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };
  let fromLS = readJSON(localStorage.getItem(KEY));
  let fromMeta = (meta && meta[KEY]) || null;
  const pickState = fromLS || fromMeta;

  /* 键名对不上时最麻烦：把所有月相状态键列出来，一眼看出 75 存在哪一份 */
  try {
    const allKeys = Object.keys(localStorage).filter((k) => k.indexOf('moon_phase_local_state') === 0);
    if (allKeys.length) {
      log('localStorage 里的月相状态键：');
      allKeys.forEach((k) => {
        const st = readJSON(localStorage.getItem(k));
        const t = (st && st.stat_data && st.stat_data.角色) || {};
        const brief = Object.keys(t).map((n) => n + '(E' + (t[n].好感度 || 0) + '/P' + (t[n].肉体值 || 0) + ')').join('、');
        log('  · ' + k + (k === KEY ? '  ← 当前聊天用这个' : '') + ' → ' + (brief || '(空)'));
      });
    }
  } catch (e) {}

  if (!pickState || !pickState.stat_data) {
    warn('这条消息链里没有找到月相状态（可能已经清过了，或这局本来就没建档）');
  } else {
    const tbl = pickState.stat_data.角色 || {};
    const names = Object.keys(tbl);
    log('档案里的角色：', names.length ? names.join('、') : '(空)');
    names.forEach((n) => {
      const c = tbl[n] || {};
      log('  · ' + n, {
        好感度: c.好感度, 肉体值_欲望: c.肉体值, 嫉妒值: c.嫉妒值, 阶段值: c.阶段值,
        在场: c.在场, 心声: c.心声,
        _invidia: c._invidia, _lastRoll: c._lastRoll,
        冷战: c._quota && c._quota._debuff
      });
    });
    console.log('%c原始状态对象（要手工核对就看这个）', 'color:#94a3b8', pickState.stat_data);
  }

  /* ── 2. 扫残留 ────────────────────────────────────────────────────── */
  const RESIDUE = [
    { name: '判定/肉体/嫉妒/事件/心声/建档 标签', re: /[\[\u3014\u3010\uff3b(（]\s*(?:判定|肉体|嫉妒|事件|心声|建档|初见|Sylveina|转折)\s*[|｜][^\]\u3015\u3011\uff3d)）\r\n]*[\]\u3015\u3011\uff3d)）]?/gi },
    { name: '后台变量行 角色.X=… / 世界.X=…', re: /^[ \t>|]*(?:[-*·•][ \t]*)?(?:世界|角色)\s*[.．][^\r\n=＝:：]{1,60}?[=＝:：].*$/gm },
    { name: 'MVU 变量块 <UpdateVariable>', re: /<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi },
    { name: '状态占位 <StatusPlaceHolderImpl/>', re: /<StatusPlaceHolderImpl\s*\/>/gi },
    { name: '任务板行 [板]…', re: /(?:^|\r?\n)[ \t]*\[板\][^\r\n]*/gi }
  ];

  const hits = {};
  RESIDUE.forEach((r) => { hits[r.name] = 0; });
  const collectTexts = (m) => {
    const list = [];
    if (typeof m.mes === 'string') list.push(m.mes);
    if (Array.isArray(m.swipes)) m.swipes.forEach((s) => { if (typeof s === 'string') list.push(s); });
    if (Array.isArray(m.swipe_info)) m.swipe_info.forEach((s) => { if (s && typeof s.mes === 'string') list.push(s.mes); });
    return list;
  };
  let dirtyMsgs = 0;
  chat.forEach((m) => {
    if (!m || m.is_system) return;
    const texts = collectTexts(m);
    let dirty = false;
    RESIDUE.forEach((r) => {
      texts.forEach((t) => {
        r.re.lastIndex = 0;
        const c = (t.match(r.re) || []).length;
        if (c) { hits[r.name] += c; dirty = true; }
      });
    });
    if (dirty) dirtyMsgs++;
  });
  log('带残留的消息：' + dirtyMsgs + '/' + chat.length);
  Object.keys(hits).forEach((k) => { if (hits[k]) log('  · ' + k + '：' + hits[k] + ' 处'); });

  if (MODE !== 'clean') {
    log('以上只是扫描。确认没问题后，把脚本顶部的 MODE 改成 "clean" 再跑一次。');
    return;
  }

  /* ── 3. 改状态（关键一步）─────────────────────────────────────────── */
  if (pickState && pickState.stat_data && pickState.stat_data.角色) {
    const tbl = pickState.stat_data.角色;
    Object.keys(tbl).forEach((n) => {
      const c = tbl[n];
      if (!c || typeof c !== 'object') return;
      if (Number.isFinite(Number(RESET.肉体值))) c.肉体值 = Number(RESET.肉体值);
      if (Number.isFinite(Number(RESET.嫉妒值))) c.嫉妒值 = Number(RESET.嫉妒值);
      if (RESET.好感度 !== null && Number.isFinite(Number(RESET.好感度))) c.好感度 = Number(RESET.好感度);
      if (RESET.阶段值 !== null && Number.isFinite(Number(RESET.阶段值))) c.阶段值 = Number(RESET.阶段值);
      else if (RESET.好感度 !== null) c.阶段值 = stageOf(Number(c.好感度) || 0);
      if (CLEAR_RUNTIME) {
        /* 这些是「会继续往上加」的运行时字段：不清，下一轮还会照旧爬 */
        c._invidia = { 重力等级: '', 骰子判定阈值: 0, 每日衰减基数: 0, 大失败反噬值: 0, 主动互动阈值: 30 };
        c._lastRoll = { 事件类型: '', 方向: '', 主维度: '', 基础值: 0 };
        if (c._quota) {
          c._quota._debuff = { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' };
          c._quota._eventState = { 当前事件: '', 事件类型: '', 剩余回合: 0, 冷却回合: 0, 强制日常期: 0, 上次投掷内部天数: 0, 上次大事件内部天数: 0, 上次投掷回合: 0, 上次大事件游戏日: 0 };
          c._quota.正冷却 = 0; c._quota.负冷却 = 0; c._quota.正连加 = 0; c._quota.负连扣 = 0;
        }
      }
      log('已重置 ' + n, { 好感度: c.好感度, 肉体值: c.肉体值, 嫉妒值: c.嫉妒值, 阶段值: c.阶段值 });
    });

    /* 三处一起写，否则下次读到的还是旧的那份 */
    try { localStorage.setItem(KEY, JSON.stringify(pickState)); log('localStorage 已写回'); } catch (e) { warn(e); }
    if (meta) {
      meta[KEY] = pickState;
      try { if (ctx && typeof ctx.saveMetadata === 'function') await ctx.saveMetadata(); } catch (e) { warn(e); }
      try { if (!ctx && typeof saveMetadata === 'function') await saveMetadata(); } catch (e) { warn(e); }
      log('chatMetadata 已写回（会随聊天文件一起保存）');
    }
  }

  /* ── 4. 清正文残留（真正删字，不是隐藏）────────────────────────────── */
  if (STRIP_MESSAGES) {
    let changed = 0;
    const cleanOne = (t) => {
      let out = String(t);
      RESIDUE.forEach((r) => {
        r.re.lastIndex = 0;
        out = out.replace(r.re, '');
      });
      return out
        .replace(/<p>\s*<\/p>/gi, '')
        .replace(/(?:<br\s*\/?>\s*){2,}/gi, '<br>')
        .replace(/[ \t]+$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    };
    chat.forEach((m) => {
      if (!m || m.is_system) return;
      let dirty = false;
      if (typeof m.mes === 'string') {
        const n = cleanOne(m.mes);
        if (n !== m.mes) { m.mes = n; dirty = true; }
      }
      if (Array.isArray(m.swipes)) {
        m.swipes = m.swipes.map((s) => {
          if (typeof s !== 'string') return s;
          const n = cleanOne(s);
          if (n !== s) { dirty = true; return n; }
          return s;
        });
      }
      if (Array.isArray(m.swipe_info)) {
        m.swipe_info.forEach((s) => {
          if (s && typeof s.mes === 'string') {
            const n = cleanOne(s.mes);
            if (n !== s.mes) { s.mes = n; dirty = true; }
          }
        });
      }
      if (dirty) changed++;
    });
    log('已清理消息：' + changed + ' 条');
    /* 落盘 + 重渲染 */
    try { if (ctx && typeof ctx.saveChat === 'function') await ctx.saveChat(); } catch (e) { warn(e); }
    try { if (!ctx && typeof saveChat === 'function') await saveChat(); } catch (e) { warn(e); }
    try {
      const list = document.querySelector('#chat');
      if (list) {
        chat.forEach((m, i) => {
          const el = list.querySelector('.mes[mesid="' + i + '"] .mes_text');
          if (el && typeof m.mes === 'string') el.innerHTML = ''; // 让酒馆下次渲染时用新文本
        });
      }
    } catch (e) {}
    log('提示：页面如果还显示旧内容，按 F5 刷新一次（状态已落盘，不会丢）。');
  }

  /* ── 5. 收尾建议 ──────────────────────────────────────────────────── */
  log('完成。接下来这一步很关键：');
  log('  ① 先把最近 3~5 层里「已经按高欲望演过」的描写删掉或改写，否则模型会照抄上文；');
  log('  ② 发一句 OOC 说明真相：`(OOC：欲望值已归零，之前的高涨是插件残留数据，请从当前数值重新演)`；');
  log('  ③ 别再开旧版本的插件；如果要继续用，先确认 P 不会再被写成三位数。');
})();
