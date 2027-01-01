  const _mpBootToken = String(Date.now()) + '_' + Math.random().toString(36).slice(2, 7);
  function injectMenuEntry() {
    const tryInject = function() {
      const menu = mainDoc.getElementById('extensionsMenu') ||
                   mainDoc.getElementById('extensions_menu') ||
                   mainDoc.querySelector('.extensionsMenu') ||
                   mainDoc.querySelector('#extension-settings');
      if (!menu) return false;
      const old = mainDoc.getElementById('moon-phase-menu-entry');
      if (old && old.parentNode === menu && old.getAttribute('data-mp-boot') === _mpBootToken) return true;
      if (old) { try { old.remove(); } catch (e) {} }
      const div = mainDoc.createElement('div');
      div.id = 'moon-phase-menu-entry';
      div.className = 'list-group-item flex-container flexGap5 interactable';
      div.setAttribute('data-mp-boot', _mpBootToken);
      div.tabIndex = 0;
      /* 魔棒菜单那一行用短名（SYSTEM_UI_NAME）：长标题留给面板抬头。
         菜单里塞二十多个字会被酒馆的菜单宽度挤成两行再截断，认不出是什么。 */
      div.innerHTML = '<span class="fa-fw extensionsMenuExtensionButton" style="font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;">🌕</span><span>' + SYSTEM_UI_NAME + '</span>';
      div.addEventListener('click', function() {
        try {
          if (mainWin && typeof mainWin.openMoonPhase === 'function') mainWin.openMoonPhase();
          else openPanel();
        } catch (e) { openPanel(); }
      });
      menu.appendChild(div);
      // 监听 #extensionsMenu 子节点变动（非 subtree，开销极低）：若其他扩展/主题重绘菜单把本入口清掉了，立刻补回。
      try {
        if (typeof MutationObserver === 'function' && menu._mpMenuObsTarget !== true) {
          menu._mpMenuObsTarget = true;
          const mo = new MutationObserver(function() {
            try {
              if (!mainDoc.getElementById('moon-phase-menu-entry') && typeof mainWin._mpEnsureMenuEntry === 'function') {
                mainWin._mpEnsureMenuEntry();
              }
            } catch (e) {}
          });
          mo.observe(menu, { childList: true });
        }
      } catch (e) {}
      return true;
    };
    try { mainWin._mpEnsureMenuEntry = tryInject; } catch (e) {}
    if (!tryInject()) {
      const interval = setInterval(function() { if (tryInject()) clearInterval(interval); }, 600);
      setTimeout(function() { clearInterval(interval); }, 90000);
    }
    // 宿主文档级委托（跨热重载只绑一次，但永远调用最新的 mainWin._mpEnsureMenuEntry）：
    // 兼容手机端美化主题自定义魔棒按钮（哪怕改了按钮 ID/类名）或延迟重建 #extensionsMenu，防止更新后入口消失。
    try {
      if (!mainDoc._mpWandDelegationBound) {
        mainDoc._mpWandDelegationBound = true;
        mainDoc.addEventListener('click', function(ev) {
          const ensure = function() { try { if (typeof mainWin._mpEnsureMenuEntry === 'function') mainWin._mpEnsureMenuEntry(); } catch (e) {} };
          const curEntry = mainDoc.getElementById('moon-phase-menu-entry');
          if (!curEntry) {
            ensure();
            setTimeout(ensure, 100);
            return;
          }
          const t = ev && ev.target;
          if (!t || !t.closest) return;
          if (t.closest('#extensionsMenuButton, #extensions_button, .extensionsMenuExtensionButton, #wand_button, [data-i18n="Extensions"], [title*="扩展"], [title*="Extensions"]')) {
            setTimeout(ensure, 80);
            setTimeout(ensure, 320);
          }
        }, true);
      }
    } catch (e) {}
    // 🎮 沉浸模式入口已经收进系统面板主菜单，不再往魔棒菜单里多塞一项
  }

  
  // 全局导出与魔棒快捷入口兼容
  try {
    mainWin.openMoonPhase = openPanel;
    mainWin.openGalgameConsole = openPanel;
    window.openMoonPhase = openPanel;
    window.openGalgameConsole = openPanel;
  } catch(e) {}

  function openPanel(opts) {
    let mask = mainDoc.getElementById('moon-phase-mask');
    if (!mask) {
      mask = mainDoc.createElement('div');
      mask.id = 'moon-phase-mask';
      mask.addEventListener('click', function(e) { if (e.target === mask) closePanel(); });
      mountMoonOverlay(mask);
    }
    let panel = mask.querySelector('#moon-phase-panel');
    if (!panel) { panel = mainDoc.createElement('div'); panel.id = 'moon-phase-panel'; mask.appendChild(panel); }
    /* 只有成功渲染才显示遮罩；失败时撤掉遮罩，避免没有关闭按钮的空面板挡住酒馆。 */
    try {
      renderPanel(panel);
    } catch (e) {
      try { console.warn('[月相] 面板渲染失败：', e); } catch (e2) {}
      try { stopMoonPanelActivities(panel); } catch (e2) {}
      mask.classList.remove('open');
      try { toast('面板渲染出错：' + String(e && e.message || e), 'warning'); } catch (e3) {}
      return;
    }
    // 显式压在 Galgame 沉浸层（2147483000）之上，严格低于各类弹窗（2147483650+）与提示条
    try { mask.style.zIndex = '2147483644'; } catch (e) {}
    mask.classList.add('open');
    /* 第一次从菜单打开时自动走一遍聚光灯引导；看完 / 跳过都写 introSeen，不再打扰 */
    if (opts && opts.autoTour) {
      setTimeout(function() {
        try {
          if (_tourAutoStarted) return;
          if (getSettings().introSeen === true) return;
          _tourAutoStarted = true;
          openTutorialDialog(panel);
        } catch (e) {}
      }, 420);
    }
  }

  function closePanel() {
    const panel = mainDoc.getElementById('moon-phase-panel');
    if (panel && panel._lcdArcadeStop) { try { panel._lcdArcadeStop(); } catch (e) {} panel._lcdArcadeStop = null; }
    /* 关面板必须把掌机与像素壁纸循环一起停掉：占着 rAF 循环留着会白烧 CPU */
    if (panel && panel._pocketStop) { try { panel._pocketStop(); } catch (e) {} panel._pocketStop = null; }
    if (panel && panel._pixelWallStop) { try { panel._pixelWallStop(); } catch (e) {} panel._pixelWallStop = null; }
    const m = mainDoc.getElementById('moon-phase-mask');
    if (m) m.classList.remove('open');
  }

  function refreshPanel() {
    try { const panel = mainDoc.getElementById('moon-phase-panel'); if (panel) renderPanel(panel); } catch (e) {}
  }

  function sleep(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }

  /* ── 一次性刷新闸门 ────────────────────────────────────────
     旧逻辑是「写标记 → 刷新」，标记写在 localStorage 里。只要 localStorage 写不进去
     （隐私模式 / iframe 限制 / 配额满 / 换设备），下一次加载又会重新判断成「需要刷新」，
     玩家看到的就是酒馆反复自己刷。现在统一走这里：只有 sessionStorage 确认标记真的
     写成功了才刷新，写不进去就宁可不刷 —— 停在旧页面，比无限刷新好得多。 */
  let _mpReloading = false;
  function safeReloadOnce(tag) {
    if (_mpReloading) return false;
    const key = 'moon_phase_reload_gate_' + String(tag || 'default');
    let ss = null;
    try { ss = mainWin.sessionStorage || sessionStorage; } catch (e) { ss = null; }
    if (!ss) return false;
    try {
      if (ss.getItem(key) === '1') return false;
      ss.setItem(key, '1');
      if (ss.getItem(key) !== '1') return false;
    } catch (e) { return false; }
    _mpReloading = true;
    const hostTimer = (mainWin && typeof mainWin.setTimeout === 'function')
      ? function(fn, ms) { return mainWin.setTimeout(fn, ms); }
      : setTimeout;
    hostTimer(function() {
      try {
        if (mainWin && mainWin.top && mainWin.top.location && typeof mainWin.top.location.reload === 'function') {
          mainWin.top.location.reload();
          return;
        }
      } catch (e) {}
      try {
        if (mainWin && mainWin.location && typeof mainWin.location.reload === 'function') {
          mainWin.location.reload();
          return;
        }
      } catch (e) {}
      try { location.reload(); } catch (e2) {}
    }, 500);
    return true;
  }


  function showFirstBootDialog() {
    closeFirstBootDialog();
    const mask = mainDoc.createElement('div');
    mask.id = 'moon-firstboot-mask';
    mask.className = 'mp-pixel-modal';
    mask.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;height:100dvh;z-index:2147483648;background:radial-gradient(circle at center,rgba(28,20,32,0.92) 0%,rgba(10,7,12,0.97) 100%);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    mask.innerHTML = '' +
      '<div style="background:linear-gradient(180deg,#201927 0%,#15111a 100%);color:#f2e9ef;border:1px solid rgba(212,131,178,0.32);border-radius:16px;padding:24px;width:100%;max-width:480px;font-family:\'PingFang SC\',\'Microsoft YaHei\',-apple-system,sans-serif;box-shadow:inset 0 1px 0 rgba(242,224,234,0.10),0 24px 64px -16px rgba(9,6,12,0.88);box-sizing:border-box;">' +
      '<div style="font-size:15px;font-weight:600;color:#ebd0df;text-align:center;margin-bottom:6px;letter-spacing:1px;">🌙 ' + SYSTEM_UI_NAME + '</div>' +
      '<div style="font-size:10.5px;color:#cbb7c4;text-align:center;margin-bottom:20px;">首次启动 · 掌机系统开机自检</div>' +
      '<div style="text-align:center;margin-bottom:20px;">' +
      '<div style="display:inline-block;width:54px;height:54px;border-radius:50%;border:3px solid rgba(212,131,178,0.22);border-top-color:#d483b2;border-right-color:#ebd0df;animation:moon-spin 1.1s steps(12,end) infinite;"></div>' +
      '</div>' +
      '<div style="font-size:11px;color:#efe6ec;line-height:1.8;margin-bottom:16px;padding:12px 14px;background:#1b1520;border:2px solid #43303f;border-left:4px solid #d483b2;border-radius:2px;">' +
      '<div style="color:#ebd0df;font-weight:600;margin-bottom:6px;">📢 首次导入公告</div>' +
      '欢迎使用本系统。检测到这是首次导入，系统将自动执行以下初始化检测：<br>' +
      '① 系统自检 · ② 公式测试 · ③ 环境冲突扫描<br>' +
      '每一步完成后会弹出结果窗口，请依次查看并关闭，全部完成后系统会自动刷新一次。' +
      '</div>' +
      '<div id="moon-firstboot-status" style="font-size:11px;color:#cbb7c4;margin-bottom:8px;">⏳ 准备中...</div>' +
      '<div style="height:10px;border:1px solid #69495e;background:#120e14;padding:1px;overflow:hidden;margin-bottom:16px;">' +
      '<div id="moon-firstboot-bar" style="height:100%;width:0%;background:repeating-linear-gradient(90deg,#d483b2 0 8px,transparent 8px 10px);transition:width 0.35s steps(8,end);"></div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:10px;color:#998292;">' +
      '<span id="moon-firstboot-step1">○ 自检</span>' +
      '<span id="moon-firstboot-step2">○ 测试</span>' +
      '<span id="moon-firstboot-step3">○ 冲突扫描</span>' +
      '<span id="moon-firstboot-step4">○ 完成</span>' +
      '</div>' +
      '</div>';
    mountMoonOverlay(mask);
  }

  function updateFirstBootProgress(step, text) {
    const m = mainDoc.getElementById('moon-firstboot-mask');
    if (!m) return;
    const bar = m.querySelector('#moon-firstboot-bar');
    const status = m.querySelector('#moon-firstboot-status');
    if (bar) bar.style.width = Math.min(100, (step / 4) * 100) + '%';
    if (status) status.textContent = text || '';
    const labels = ['自检', '测试', '冲突扫描', '完成'];
    for (let i = 1; i <= 4; i++) {
      const el = m.querySelector('#moon-firstboot-step' + i);
      if (!el) continue;
      const label = labels[i - 1];
      if (i < step || (i === step && step === 4)) {
        el.textContent = '● ' + label;
        el.style.color = '#6ee7b7';
      } else if (i === step) {
        el.textContent = '◐ ' + label;
        el.style.color = '#7dd3fc';
      } else {
        el.textContent = '○ ' + label;
        el.style.color = '#64748b';
      }
    }
  }

  function closeFirstBootDialog() {
    const m = mainDoc.getElementById('moon-firstboot-mask');
    if (m) { try { m.remove(); } catch (e) {} }
  }

  let _firstBootRunning = false;
  const FIRST_BOOT_SESSION_KEY = 'moon_phase_firstboot_session_v1';
  async function runFirstBootSequence() {
    if (_firstBootRunning) return;
    _firstBootRunning = true;
    let hasDone = false;
    try { hasDone = (mainWin.localStorage.getItem(FIRST_RUN_KEY) === '1'); } catch(e) {}
    /* 同一个浏览器会话只跑一次。localStorage 写不进去时靠这个标记兜底，
       否则每次加载都会重播自检 → 刷新 → 再播，表现就是酒馆一直刷。 */
    let alreadyRanThisSession = false;
    try {
      const ss = mainWin.sessionStorage || sessionStorage;
      alreadyRanThisSession = ss.getItem(FIRST_BOOT_SESSION_KEY) === '1';
      if (!alreadyRanThisSession) ss.setItem(FIRST_BOOT_SESSION_KEY, '1');
    } catch (e) { alreadyRanThisSession = hasDone; }
    if (hasDone || alreadyRanThisSession) { _firstBootRunning = false; return; }
    try { mainWin.localStorage.setItem(FIRST_RUN_KEY, '1'); } catch(e) {}

    /* 首次启动改为后台静默健康检查：不再连弹 3 个必点确认窗、也不强行刷新打断玩家聊天。
       仅在真的发现环境异常时轻提示引导去「系统检修」；正常时只给一条温和就绪提示。 */
    let hasIssue = false;
    try {
      const r = await runConflictScan(true);
      if (r && r.hasConflict) hasIssue = true;
    } catch (e) {}
    _firstBootRunning = false;
    try {
      if (hasIssue) {
        toast('🌕 ' + SYSTEM_UI_NAME + ' 已就绪（检测到可能有世界书冲突，可去「设置诊断 → 系统检修」查看）', 'warning');
      } else {
        toast('🌕 ' + SYSTEM_UI_NAME + ' 已就绪，回酒馆直接聊天就行！', 'success');
      }
    } catch (e) {}
  }


/* =========================================================
 * 启动
 * ========================================================= */
injectStyle();
setupListeners();
// 无论首次导入、更新后重启还是常规启动，都在 0ms 立刻挂载魔棒菜单入口与重绘守卫，绝不漏挂。
try { injectMenuEntry(); } catch (e) {}
// 🎮 Galgame 沉浸层启动（样式 / 菜单 / 全局入口 / 恢复上次开关状态）
try { galBoot(); } catch (e) {}

// 预热「旧世界书是否还在」的探测结果，供首次生成前决定要不要注入内置规则
if (getChatStateKey() && getCoreRuleMode()==='auto') moonLoadCardTimeline(false).catch(function(){});
try { injectCorePrompt(); } catch (e) {}
try { resetRoundInjectedText(); injectGlossaryPrompt(); } catch (e) {}

// 判断是否需要刷新
let _needAutoReload = false;
let _isFirstBoot = false;
let _fromAutoUpdate = false;
try {
  const ls = mainWin.localStorage || localStorage;
  const lastRunVer = ls.getItem(LAST_RUN_VERSION_KEY) || '';
  const pendingReloadVer = ls.getItem(AUTORELOAD_KEY) || '';
  if (pendingReloadVer) {
    _needAutoReload = true;
    _fromAutoUpdate = true;
    ls.removeItem(AUTORELOAD_KEY);
  }
  // 版本变化 → 自动刷新一次（按目标版本号独立记闸，同一标签页连续多次升级也能正常刷）
  if (lastRunVer && lastRunVer !== MOON_FORMULA_VERSION) _needAutoReload = true;
  ls.setItem(LAST_RUN_VERSION_KEY, MOON_FORMULA_VERSION);
  _isFirstBoot = (ls.getItem(FIRST_RUN_KEY) !== '1');
} catch (e) { _isFirstBoot = true; }

let _reloadScheduled = false;
if (_needAutoReload && (_fromAutoUpdate || (!_isFirstBoot && getSettings().autoReload !== false))) {
  // 先立刻把魔棒入口挂上：万一页面被拦截未刷新、或还在刷新倒计时里，入口也不会消失。
  injectMenuEntry();
  const reloadTag = 'version_' + MOON_FORMULA_VERSION;
  let alreadyReloaded = false;
  try {
    const ssCheck = mainWin.sessionStorage || sessionStorage;
    alreadyReloaded = !!(ssCheck && ssCheck.getItem('moon_phase_reload_gate_' + reloadTag) === '1');
  } catch (e) {}
  if (!alreadyReloaded) {
    _reloadScheduled = true;
    try { toast('已更新至 v' + MOON_FORMULA_VERSION + '，正在自动刷新页面…', 'success'); } catch (e) {}
    setTimeout(function() { safeReloadOnce(reloadTag); }, 420);
  }
}
if (!_reloadScheduled && _isFirstBoot) {
  // 首次导入检测流程：同样先挂载魔棒菜单，避免初始化中断后按钮彻底丢失
  setTimeout(injectMenuEntry, 300);
  setTimeout(function() { try { reverseHudSync(); } catch (e) {} }, 1600);
  /* 道具池补齐：只跑一次、只补缺，老存档才会有新加的联动道具（咒术 / 忍者那 14 件）。 */
  setTimeout(function() { try { reverseMigrateItemLibraryV2(); } catch (e) {} }, 2000);
  setTimeout(function() { runFirstBootSequence(); }, 1200);
  setTimeout(function() { try { warmMoonPanelOffscreen(); } catch (e) {} }, 3400);
} else if (!_reloadScheduled) {
  // 常规启动（含更新后已完成刷新或跳过自动刷新）：确保魔棒菜单、挂件与更新公告全部到位。
  setTimeout(function() { checkAndPromptMigrate(); }, 2500);
  setTimeout(function() { checkAndPromptBackfill(); }, 4200);
  setTimeout(function() { checkAndPromptBioEnable(); }, 5200);

  setTimeout(function() {
    injectMenuEntry();
    toast(SYSTEM_UI_NAME + ' 已加载', 'success');
  }, 800);
  /* 攻略模式挂件：开着就把那个球挂上（这是酒馆页面里的一个 fixed 小挂件，
     不开就不存在；关掉开关会连球带浮层一起从 DOM 删掉）。 */
  setTimeout(function() { try { reverseHudSync(); } catch (e) {} }, 1600);
  /* 道具池补齐：只跑一次、只补缺，老存档才会有新加的联动道具（咒术 / 忍者那 14 件）。 */
  setTimeout(function() { try { reverseMigrateItemLibraryV2(); } catch (e) {} }, 2000);
  /* 面板预热：等菜单挂好、开场提示出来之后再排队，玩家这会儿通常在读开场，
     不会因为一次后台布局而觉得卡。 */
  setTimeout(function() { try { warmMoonPanelOffscreen(); } catch (e) {} }, 2600);
  setTimeout(function() { showUpdateAnnouncementOnce(); }, 1500);
  setTimeout(injectMenuEntry, 3000);
  setTimeout(injectMenuEntry, 8000);
  setTimeout(function() { runAdaptiveOpeningFlow(); }, 5500);
  setTimeout(function() { checkPendingMigration(); }, 6500);
}

// 不管走哪条分支，都排一次静默检查更新。
// 以前只有「常规启动」才查：「首次导入」的人（本地还没写过任何状态）和版本变化后要刷新的
// 那一轮都拿不到新版本提示，看起来就像「怎么重启都不更新」。
if (!_reloadScheduled) {
  setTimeout(function() {
    try {
      const cfg = getUpdateConfig();
      if (cfg.autoCheck && cfg.url) checkForUpdates(true);
    } catch (e) {}
  }, 9000);
}
})();
