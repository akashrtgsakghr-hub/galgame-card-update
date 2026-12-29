/* 51-settle-log.js —— 「上一轮到底结没结算」留痕 + 面板底部那两行说明

   玩家最常见的困惑是「我回复了，好感没动，是不是脚本没跑」。
   脚本有没有跑只有它自己知道，所以每轮把结论写下来（saveLastSettle），
   面板直接读（renderSettleTraceHtml）：几个标签、谁涨了几分、注入了多少段。
   维护提示：结算结论在 50-calc.js 里写入，这里只负责存与显示。 */

  /* ── 「上一轮到底结没结算」留痕 ────────────────────────────────────────────
     玩家最常见的困惑是「我回复了，好感没动，是不是脚本没跑」。
     脚本有没有跑只有它自己知道，所以每轮把结论写下来，面板直接读：
     几个标签、谁涨了几分。 */
  const LAST_SETTLE_KEY = 'moon_last_settle_v1';
  function saveLastSettle(rec) {
    try {
      const st = getStorage();
      if (!st || !getChatStateKey()) return false;
      st.setItem(LAST_SETTLE_KEY + '_' + getChatStateKey(), JSON.stringify(rec));
      return true;
    } catch (e) { return false; }
  }
  function loadLastSettle() {
    try {
      const st = getStorage();
      const raw = st && getChatStateKey() && st.getItem(LAST_SETTLE_KEY + '_' + getChatStateKey());
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) { return null; }
  }
  function clearLastSettle() {
    try {
      const st = getStorage();
      if (st && getChatStateKey()) st.removeItem(LAST_SETTLE_KEY + '_' + getChatStateKey());
    } catch (e) {}
  }

/* 面板底部那两行说明：上一轮结算 + 本轮注入量。
   数据源是上面两个 key 和 16-inject 的 _injectReport，渲染细节留在这一处。 */
function renderSettleTraceHtml(ch, selectedName) {
  const name = String(selectedName || (ch && (ch.名字 || ch.姓名)) || '').trim();
  /* 玩家还没发过消息、对面也没回过：根本没有「上一轮」，
     不能拿旧记录去指责 AI 漏写判定，也不显示还没发生的注入记录。 */
  if (typeof countAiReplies === 'function' && countAiReplies() < 1) {
    const quiet = 'style="margin-top:6px;font-size:10.5px;line-height:1.5;color:#94a3b8;"';
    return '<div class="mp-lcd-settle" ' + quiet + '>还没开始：你发出第一句话并收到回复后，这里才会记录上一轮结算</div>' +
      '<div class="mp-lcd-inject" style="margin-top:4px;font-size:10px;color:#94a3b8;">注入记录会在你发出第一句话后显示</div>';
  }
  let settleHtml = '';
  try {
    const rec = loadLastSettle();
    let text = '';
    let color = '#94a3b8';
    const floorTxt = '上一轮（' + (rec && rec.floor >= 0 ? rec.floor + ' 楼' : '—') + '）：';
    /* 冷却要按角色挑出来：同一轮里 A 被锁、B 涨了分，状态卡停在 B 上时
       不该让玩家看到「结算了，但 A 没有变化」这种含糊话。 */
    const myCd = (rec && rec.cooldown) ? rec.cooldown.filter(function(s) {
      return !name || String(s).startsWith(name+'（');
    }) : [];
    if (!rec) {
      text = '还没有结算记录：这一局还没跑过一轮完整结算';
    } else if (rec.created && rec.created.includes(name)) {
      text = floorTxt + '已收到建档，初始值已保存。下轮起按判定结算。';
      color = '#6ee7b7';
    } else if (!name && rec.receipt?.needsBoot && !rec.created?.length) {
      text = floorTxt + (rec.hasBlock ? '收到状态块，本轮没有新建档。' : '没读到状态块。') + '下轮会继续提示建档。';
      color = '#fbbf24';
    } else if (moonWaitingForArchive(ch) && getSettings().autoBootstrap !== false) {
      text = floorTxt + (rec.hasBlock ? '已收到状态块，仍缺有效建档。' : '未收到有效建档。') + '下轮继续提醒。';
      color = '#fbbf24';
    } else if (name && Array.isArray(rec.matched) && !rec.matched.includes(name) && !rec.changed?.some(function(c){return c.name===name;})) {
      const r=rec.receipt;
      color='#fbbf24';
      if (isCharAway(ch)) { text=floorTxt+'本轮离场，未结算该角色。';color='#94a3b8'; }
      else if(rec.tags>0) text=floorTxt+'收到判定，但未匹配到「'+name+'」。请核对角色正名。';
      else if(r?.hasJudgeField) text=floorTxt+'收到判定行，但方向或依据无法解析。';
      else if(rec.hasBlock) text=floorTxt+'收到了状态块，缺少判定行。';
      else if(r?.hasHeader) text=floorTxt+'状态块不完整，请检查截断或输出正则。';
      else text=floorTxt+'回复中未读到状态块，无法判定。';
    } else if (myCd.length) {
      /* 冷却和「漏写标签」在面板上必须分得开：都是 +0，但一个是脚本按规则拦，
         一个是 AI 没按格式写。混成一句话，玩家会一直去改自己的写法。 */
      text = floorTxt + myCd.join('、') + '，本轮 +0';
      color = '#7dd3fc';
    } else if (rec.blocked && rec.blocked.length && rec.blocked.some(function(s) { return !name || String(s).startsWith(name+'（'); })) {
      /* 封顶 / 触底 / 规则拦截：数值本身没动，但原因和「漏写标签」完全不同，必须单说 */
      const mineB = rec.blocked.filter(function(s) { return !name || String(s).startsWith(name+'（'); });
      text = floorTxt + mineB.join('、') + '，本轮 +0';
      color = '#fbbf24';
    } else if (rec.changed && rec.changed.length) {
      const mine = rec.changed.filter(function(c) { return !name || c.name === name; });
      if (mine.length) {
        text = floorTxt + mine.map(function(c) {
          return c.field + ' ' + (c.delta >= 0 ? '+' : '') + c.delta + ' → ' + c.newValue;
        }).join('、');
        color = '#6ee7b7';
      } else {
        text = floorTxt + '结算了，但' + (name || '这个角色') + '没有变化';
      }
    } else if (Number(rec.tags) > 0) {
      text = floorTxt + '已收到判定标签，本轮判为「无变化」（+0）';
      color = '#94a3b8';
    } else {
      text = floorTxt + (rec.hasBlock ? '已收到状态块，没有可结算的判定。' : '未检测到有效的 [MoonPhase] 状态块或判定。');
      color = '#fbbf24';
    }
    settleHtml = '<div class="mp-lcd-settle" style="margin-top:6px;font-size:10.5px;line-height:1.5;color:' + color + ';">' + lcdEscape(text) + '</div>';
  } catch (e) {}
  let injectHtml = '';
  try {
    const r = loadLastSettle()?.receipt;
    let msg = '上轮没有请求核验记录';
    if (r) {
      msg = r.checked ? r.stage+'已核对完整格式'+(r.repaired?' · 已补入缺失提示':r.reordered?' · 已移至末尾':'') : '未捕获本轮请求，无法确认提示是否送出';
      if (r.streamRecovered) msg += ' · 已从流式回复恢复状态块';
      if (r.checked && name && r.expected?.includes(name)) msg += ' · 已要求该角色判定';
    }
    injectHtml = '<div class="mp-lcd-inject" style="margin-top:4px;font-size:11px;line-height:1.5;color:inherit;">'+lcdEscape(msg)+'</div>';
  } catch (e) {}
  return settleHtml + injectHtml;
}
