/* A0d-auto-wb.js —— 自动建档：旧版清理与重置入口

   v5.21.11 曾把开局自动建档改成「脚本扫世界书标题猜人名 → 三次后台模型调用
   分类 / 认人 / 建档」。实际跑下来有两个硬伤：
     ① 靠 comment / 关键词「像人名」的猜法，会把「心绪」「初稿」「旧城区地图」
        这类设定词条当成角色建进档案；
     ② 这套只在开局跑一次，后面新人物登场又退回另一套猜法。

   现在的口径（用户定的）：不替 AI 筛人，也不另开模型调用。
   主 AI 在写正文时自己判断谁是真的有名字的人物角色；有尚未建档的人，
   就在回复末尾输出一段用标签包起来的档案块（[MoonPhase] 或 [建档|…]），
   脚本（applyBootstrapTagsFromLatest）解析入库、并把这段从正文删掉；
   没有新人物就什么都不写、直接跳过。每轮生成前由 injectBootstrapPrompt
   注入同一段指令，所以后面每个新人物登场都会按同样方式输出。

   本文件只保留：
     · 旧版三段式遗留的聊天级状态读取 / 清理；
     · 「只有开场白、玩家还没开口」时被旧版提前写下的自动预判档案清理；
     · 面板 / 调试用的重置入口。
   不再发起任何后台模型调用，也不再猜人名。 */

  const AUTO_WB_KEY = 'moon_auto_wb_v2';
  const AUTO_WB_ARMED_KEY = 'moon_auto_wb_armed_v1';

  function readAutoWbState() {
    let s = null;
    try { s = readChatFeatureValue(AUTO_WB_KEY, null); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    return {
      stage: String(s.stage || ''),
      tried: Number(s.tried) || 0,
      names: Array.isArray(s.names) ? s.names.filter(Boolean) : [],
      keep: Array.isArray(s.keep) ? s.keep.filter(Boolean) : [],
      known: Array.isArray(s.known) ? s.known.filter(Boolean) : [],
      skipped: Array.isArray(s.skipped) ? s.skipped.filter(Boolean) : [],
      at: Number(s.at) || 0,
      note: String(s.note || '')
    };
  }

  function writeAutoWbState(next) {
    const cur = readAutoWbState();
    const s = Object.assign({}, cur, next || {});
    s.at = Date.now();
    try { writeChatFeatureValue(AUTO_WB_KEY, s); } catch (e) {}
    return s;
  }

  function isAutoWbArmed() {
    try { return readChatFeatureValue(AUTO_WB_ARMED_KEY, false) === true; } catch (e) { return false; }
  }
  function armAutoWb() {
    try { writeChatFeatureValue(AUTO_WB_ARMED_KEY, true); } catch (e) {}
    return true;
  }

  /* 已没有「三段式接管」这条岔路：注入式就是唯一入口。保留这两个名字给旧调用方做兼容。 */
  function autoWbBlockingInject() { return false; }
  function autoWbShouldHandle() { return false; }

  /* 旧版在「只有开场白、玩家还没开口」时提前写下的自动档案：
     只清带自动建档标记、或三段式状态写着 done 且由自适应开局写入的旧记录。
     玩家自己建 / 改的档案（没有这些痕迹）一律不碰。 */
  async function autoWbDropPrematureProfiles() {
    try {
      const scope = captureMoonChat();
      if (typeof countAiReplies === 'function' && countAiReplies() >= 1) return false;
      const st = readAutoWbState();
      const hasState = !!(st.stage || st.tried || st.names.length || st.keep.length || st.known.length || st.skipped.length);
      const removed = [];
      let sd = null;
      try { const d = readMvuLatest(); sd = d && d.stat_data ? d.stat_data : null; } catch (e) { sd = null; }
      if (sd && sd.角色 && typeof sd.角色 === 'object') {
        Object.keys(sd.角色).forEach(function (name) {
          const ch = sd.角色[name];
          const q = ch && ch._quota;
          if (!q) return;
          const tagged = q._自动建档来源 === 'A0d';
          const legacy = st.stage === 'done' && q.自适应开局已完成 === true && q._自动建档来源 === undefined;
          if (tagged || legacy) { delete sd.角色[name]; removed.push(name); }
        });
      }
      if (removed.length) {
        const ok = await writeMvuLatest(sd);
        if (!ok || !isMoonChatCurrent(scope)) return false;
      }
      if (hasState) {
        writeAutoWbState({ stage: '', tried: 0, names: [], keep: [], known: [], skipped: [], note: '' });
      }
      if (removed.length || hasState) {
        try { if (typeof clearLastSettle === 'function') clearLastSettle(); } catch (e) {}
        try { if (typeof clearBootstrapPending === 'function') clearBootstrapPending(); } catch (e) {}
      }
      if (removed.length) { try { refreshPanel(); } catch (e) {} }
      return removed.length > 0 || hasState;
    } catch (e) { return false; }
  }

  /* chat-open 入口：只做旧版预判档案清理，不调用模型、不写任何档案。
     正常建档由 main AI 的回复标签完成。 */
  async function runAutoWorldbookBootstrap(reason) {
    try {
      if (reason === 'chat-open') {
        if (typeof countAiReplies === 'function' && countAiReplies() < 1) {
          try { await autoWbDropPrematureProfiles(); } catch (e) {}
        }
      }
    } catch (e) {}
    return false;
  }

  /* 让面板 / 控制台能手动重置（调试用） */
  function resetAutoWorldbookBootstrap() {
    try { writeChatFeatureValue(AUTO_WB_KEY, { stage: '', tried: 0, names: [], keep: [], known: [], skipped: [], at: Date.now(), note: '' }); } catch (e) {}
    try { writeChatFeatureValue(AUTO_WB_ARMED_KEY, false); } catch (e) {}
    try { if (typeof clearBootstrapPending === 'function') clearBootstrapPending(); } catch (e) {}
  }

  try { if (typeof mainWin !== 'undefined' && mainWin) {
    mainWin.runAutoWorldbookBootstrap = runAutoWorldbookBootstrap;
    mainWin.resetAutoWorldbookBootstrap = resetAutoWorldbookBootstrap;
    mainWin.readAutoWbState = readAutoWbState;
  } } catch (e) {}
  try { if (typeof window !== 'undefined') {
    window.runAutoWorldbookBootstrap = runAutoWorldbookBootstrap;
    window.resetAutoWorldbookBootstrap = resetAutoWorldbookBootstrap;
    window.readAutoWbState = readAutoWbState;
  } } catch (e) {}
