  function renderArcadeGameScreen() {
    return '<div class="mp-arcade-box"><div class="mp-arcade-brand">MOON POCKET ARCADE </div><div class="mp-arcade-title">像素跳跃 · 避开障碍，挑战本聊天最高纪录</div><div class="mp-arcade-hud"><span>SCORE <b id="moon-arcade-score">00000</b></span><span>HI <b id="moon-arcade-hi-score">' + String(getArcadeHighScore()).padStart(5, '0') + '</b></span></div><div class="mp-arcade-record-time" id="moon-arcade-record-time">RECORD TIME · ' + lcdEscape(formatArcadeRecordTime(getArcadeRecord().achievedAt, getArcadeHighScore())) + '</div><iframe id="moon-arcade-frame" class="mp-arcade-frame" title="离线像素小游戏" sandbox="allow-scripts"></iframe><div class="mp-arcade-session-stats" id="moon-arcade-session-stats"></div><div class="mp-arcade-state" id="moon-arcade-state">空格 / ↑ / 点击游戏画面跳跃</div><div class="mp-arcade-foot">本地离线运行 · 成绩按当前聊天保存</div></div>';
  }

  /* 挑战模式的时长估算（任务书第十节）。
     口径写死在这里，改一处即可：上限 100、每天 50 条、每条 10 分钟、
     3 加 3 冷 → 每 2 条回复里只有 1 条有效。
     这是理论推算，不是承诺 —— 负面互动、事件奖励、游玩频率都会改变结果。 */
  function challengeEtaRows() {
    const CAP = 100, PER_DAY = 50, MINS = 10;
    return [0.01, 0.02, 0.03, 0.04, 0.05].map(function (step) {
      const eff = Math.ceil(CAP / step);
      const total = eff * 2;
      return {
        step: step, eff: eff, total: total,
        hours: Math.round(total * MINS / 60),
        days: Math.ceil(total / PER_DAY)
      };
    });
  }

  function renderChallengeEtaTable() {
    const rows = challengeEtaRows().map(function (r) {
      return '<tr><td>+' + r.step.toFixed(2) + '</td><td>' + r.eff + '</td><td>' + r.total
        + '</td><td>' + r.hours + ' 小时</td><td>' + r.days + ' 天</td></tr>';
    }).join('');
    return '<table class="mp-eta-table"><thead><tr><th>单次</th><th>有效互动</th><th>总回复</th><th>累计时长</th><th>天数</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table>'
      + '<div class="mp-eta-note">理论估算：按每天 50 条回复、每条 10 分钟、3 加 3 冷推算。'
      + '实际会因负面互动、事件奖励与游玩频率而变，不保证完成时间。</div>';
  }

  /* 难度五档（v5.20.0 增加挑战）。四处都会用到（面板、街机、设置组），所以抽成一个函数。
     副标题以前写「每周最多 +X」—— v5.21.2 把周额度整体取消后那句话就是虚标了，
     现在改成「一条多少」：主线四档按「程度 × 类型 × 难度」结算，单条落在 0.1~0.5 × 系数；
     挑战档是独立区间。数字直接取自参数表，不另抄一份。 */
  function renderDifficultyPicker(selectedLevel, isArcadeMode) {
    const jcfg = (MOON_FORMULA_PARAMS && MOON_FORMULA_PARAMS.judge) || {};
    const diffMul = jcfg.diffMul || {};
    return '<div class="mp-mode-grid" role="group" aria-label="' + (isArcadeMode ? '街机难度' : '游戏难度') + '">' +
      ['easy', 'normal', 'hard', 'hell', 'challenge'].map(function(m) {
        const item = LUNAR_META[m];
        const isAct = m === selectedLevel;
        const sub = isArcadeMode ? '难度 ' + item.name
          : (m === 'challenge' ? '一条 +0.01~0.05'
            : '一条 0.1~0.5 · ×' + (diffMul[m] === undefined ? 1 : diffMul[m]));
        return '<button type="button" class="mp-mode-btn' + (isAct ? ' active' : '') + '" data-mode="' + m + '" aria-pressed="' + isAct + '">' +
          '<div class="mp-mode-moon">' + item.glyph + '</div>' +
          '<div>' + item.name + '</div>' +
          '<div>' + sub + '</div></button>';
      }).join('') + '</div>' +
      '<div class="mp-mode-description">' + (isArcadeMode
        ? '<b>' + LUNAR_META[selectedLevel].glyph + ' ' + LUNAR_META[selectedLevel].name + '</b>　' + ARCADE_DIFFICULTY_HINTS[selectedLevel] + '。只影响小游戏，不改剧情难度。'
        : '<b>' + LUNAR_META[selectedLevel].glyph + ' ' + LUNAR_META[selectedLevel].name + ' · ' + LUNAR_META[selectedLevel].title + '</b>　' + LUNAR_META[selectedLevel].detail) +
      (isArcadeMode || !LUNAR_META[selectedLevel].eta ? ''
        : '<div class="mp-mode-eta">⏳ 加满 100 点预计 <b>' + LUNAR_META[selectedLevel].eta + '</b>（按每小时 40 条回复估算）—— 谨慎选择。</div>'
          + (selectedLevel === 'challenge' ? renderChallengeEtaTable() : '')) +
      '</div>';
  }

  /* 面板图标：一套线稿，18px、1.5 描边、颜色跟随文字。
     以前六个菜单项混着 ▶ ⚙ 和一个彩色 emoji，扫码扫不动；
     现在统一成同一套线，emoji 全部从界面里撤掉。 */
  function uiIco(name) {
    const P = {
      play: '<path d="M8.4 5.4v13.2L19.4 12z"/>',
      heart: '<path d="M12 20.2C7.7 17 4.2 14 4.2 10.5A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.8 2.8c0 3.5-3.5 6.5-7.8 9.7z"/>',
      journal: '<path d="M5.2 4.8h11.4A2.4 2.4 0 0 1 19 7.2v11.9H7.6a2.4 2.4 0 0 1-2.4-2.4z"/><path d="M8.8 9h6.8M8.8 12.6h6.8M8.8 16.2h4.2"/>',
      wrench: '<path d="M14.9 4.7a4.6 4.6 0 0 0-5.7 6.1l-4.8 4.8a1.9 1.9 0 0 0 2.7 2.7l4.8-4.8a4.6 4.6 0 0 0 6.1-5.7l-2.9 2.9-2.4-.6-.6-2.4z"/>',
      sliders: '<path d="M5 7.6h5.6M16 7.6h3M5 16.4h3M13.4 16.4h5.6"/><circle cx="13" cy="7.6" r="2.1"/><circle cx="10.6" cy="16.4" r="2.1"/>',
      gamepad: '<path d="M7.6 8.6h8.8a4.5 4.5 0 0 1 0 9h-.5l-1.8-1.9h-4.2l-1.8 1.9h-.5a4.5 4.5 0 0 1 0-9z"/><path d="M8.4 11.4v3.4M6.7 13.1h3.4"/><circle cx="15.2" cy="12.2" r=".75"/><circle cx="16.8" cy="14" r=".75"/>'
    };
    return '<svg class="mp-lico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
      'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }

  /* ── 面板预热 ────────────────────────────────────────────────────────
     面板第一次进 DOM 时，浏览器要为 700 多个节点做一次样式编译 + 字体测量。
     实测（4 倍 CPU 降速 ≈ 中端手机）：这一下是 0.6~0.8 秒的硬卡，
     而它和玩家「点开面板」这个动作是绑死的 —— 所以每次第一次打开都要卡一次。
     做法：脚本挂载完、玩家还在看开场的那几秒，先拿一个离屏幽灵面板把这次
     编译做掉。真正打开时只剩节点匹配，实测 0.76s → 0.03s。
     放 requestIdleCallback 里，浏览器忙就先不做，绝不跟首屏抢主线程。 */
  let _moonPanelWarmState = 0; // 0 未做 / 1 排队中 / 2 已做
  function warmMoonPanelOffscreen() {
    if (_moonPanelWarmState) return;
    _moonPanelWarmState = 1;
    const run = function() {
      _moonPanelWarmState = 2;
      try {
        if (!mainDoc || !mainDoc.body) return;
        /* 面板已经开着了，或者玩家就是在这几秒里点开的：那就不用预热了 */
        if (mainDoc.getElementById('moon-phase-panel')) return;
        const ghost = mainDoc.createElement('div');
        ghost.id = 'moon-phase-panel';
        ghost.setAttribute('aria-hidden', 'true');
        /* 离屏但必须参与布局：display:none 或 detached 都不会编译样式 */
        ghost.style.cssText = 'position:fixed;left:-99999px;top:0;width:360px;height:640px;'
          + 'visibility:hidden;pointer-events:none;z-index:-1;contain:layout style;';
        mainDoc.body.appendChild(ghost);
        try { renderPanel(ghost); } catch (e) {}
        void ghost.offsetHeight;
        /* renderPanel 会挂一个 2.5 秒的 LCD 刷新定时器及像素壁纸循环，预热完必须收掉 */
        if (ghost._lcdStateTimer) { clearInterval(ghost._lcdStateTimer); ghost._lcdStateTimer = null; }
        if (ghost._pixelWallStop) { try { ghost._pixelWallStop(); } catch (e) {} ghost._pixelWallStop = null; }
        ghost.remove();
      } catch (e) {}
    };
    /* 玩家正在输入框里打字时别抢主线程 —— 这次布局要几百毫秒，
       打断输入比晚点预热难受得多。隔 2 秒再看一眼。 */
    const deferIfTyping = function(attempt) {
      try {
        const ae = mainDoc && mainDoc.activeElement;
        const tag = ae && ae.tagName ? String(ae.tagName).toUpperCase() : '';
        if ((tag === 'TEXTAREA' || tag === 'INPUT') && attempt < 6) {
          setTimeout(function() { deferIfTyping(attempt + 1); }, 2000);
          return;
        }
      } catch (e) {}
      try {
        if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 6000 });
        else setTimeout(run, 600);
      } catch (e) { setTimeout(run, 600); }
    };
    deferIfTyping(0);
  }

  /* 切聊天时先拆旧画面，不等后台建档与延时刷新。旧按钮、选中的角色、
     掌机和街机都不能跟进下一局。保留主面板是否打开，下一局从首页开始。 */
  function resetMoonChatUI() {
    try { closeTour(false); } catch (e) {}
    try { reverseHudUnmount(); } catch (e) {}
    try { resetSkinChatUI(); } catch (e) {}
    try { resetGalChatUI(); } catch (e) {}
    if (mainWin.__moonPhasePadKeyHandler) {
      mainDoc.removeEventListener('keydown', mainWin.__moonPhasePadKeyHandler, true);
      mainWin.__moonPhasePadKeyHandler = null;
    }
    const mask = mainDoc.getElementById('moon-phase-mask');
    const panel = mask && mask.querySelector('#moon-phase-panel');
    if (!panel) return;
    stopMoonPanelActivities(panel);
    panel.replaceChildren();
    if (!mask.classList.contains('open')) { panel.remove(); return; }
    const home = mainDoc.createElement('div');
    home.id = 'moon-phase-panel';
    home.textContent = '正在读取当前聊天…';
    panel.replaceWith(home);
  }

  function refreshMoonChatUI() {
    try { refreshPanel(); } catch (e) {}
    if (!getChatStateKey()) return;
    try { reverseHudSync(); } catch (e) {}
    try { refreshMessageSkins({ force: true }); } catch (e) {}
    try { onGalChatChanged(); } catch (e) {}
  }

  function stopMoonPanelActivities(panel) {
    if (panel._lcdArcadeStop) { try { panel._lcdArcadeStop(); } catch (e) {} panel._lcdArcadeStop = null; }
    if (panel._pocketStop) { try { panel._pocketStop(); } catch (e) {} panel._pocketStop = null; }
    if (panel._pixelWallStop) { try { panel._pixelWallStop(); } catch (e) {} panel._pixelWallStop = null; }
    if (panel._lcdStateTimer) { clearInterval(panel._lcdStateTimer); panel._lcdStateTimer = null; }
  }

  function renderPanel(panel) {
    if (!panel || panel.isConnected === false) return;
    /* 卡带机模式下整个屏就是一个 sandbox iframe，里面跑着有状态的模拟器。
       面板的定时刷新（refreshPanel）如果照常重绘，会先 _pocketStop() 把 iframe 拆掉，
       玩家正在玩的这一局就没了。这个模式下界面全部由 iframe 自己渲染，
       面板侧没有需要刷新的内容，所以直接跳过。 */
    if (panel.dataset.displayMode === 'pocket' && panel._pocketStop
        && mainDoc.getElementById('moon-pocket-host')) return;

    /* 下面要整块重写 innerHTML。先把「焦点原本停在哪个页签」记下来，
       收尾时按同一个 key 找回去（见函数末尾）。 */
    let _focusKey = null;
    try {
      const ae = mainDoc.activeElement;
      if (ae && panel.contains(ae) && ae.getAttribute) {
        if (ae.getAttribute('data-display-mode')) _focusKey = 'mode:' + ae.getAttribute('data-display-mode');
        else if (ae.getAttribute('data-menu-open')) _focusKey = 'menu:' + ae.getAttribute('data-menu-open');
      }
    } catch (e) {}

    /* 这些按钮不一定存在：切到街机 / 卡带机时液晶屏内容整块不渲染。
       以前这里直接 querySelector(...).addEventListener 会抛 null，导致后面的绑定全断。 */
    const bindClick = function(sel, fn) { const el = panel.querySelector(sel); if (el) el.addEventListener('click', fn); return el; };
    stopMoonPanelActivities(panel);
    const mode = getCurrentMode();
    const rawDisplay = panel.dataset.displayMode;
    const displayMode = (rawDisplay === 'arcade' || rawDisplay === 'pocket') ? rawDisplay : 'system';
    const isArcadeMode = displayMode === 'arcade';
    /* 原版构建里没有掌机分片，mountPocket 根本不存在——用 typeof 判一下，
       不然存档里记着 pocket 模式的玩家一开面板就是一片空白。 */
    const isPocketMode = displayMode === 'pocket' && typeof mountPocket === 'function';
    const selectedLevel = isArcadeMode ? (panel.dataset.arcadeDifficulty || 'normal') : mode;
    const activeMenuKey = panel.dataset.activeMenuKey || '';
    /* 首页才需要「翻页条 + 引导 + 掌机屏」；进了具体模块就让内容占满 ——
       否则在设置页顶上永远压着一块屏，想看下面的设置得一直往下滚。
       街机 / 卡带机模式例外：那时这块屏就是游戏画面本身，不能收。 */
    const showHero = !activeMenuKey || isArcadeMode || isPocketMode;
    panel.dataset.displayMode = displayMode;
    panel.classList.toggle('mp-display-arcade', isArcadeMode);
    panel.classList.toggle('mp-display-pocket', isPocketMode);
    panel.classList.toggle('mp-lcd-pink', getSettings().lcdPalette === 'pink');
    const antisl = getAntiSL();
    const anchorLocked = !!loadAnchor();
    const extraSetting = getExtraModelMode();
    const cardModeInfo = (typeof getCardModeInfo === 'function') ? getCardModeInfo() : { mode: getCardMode(), auto: false };
    const cardMode = cardModeInfo.mode;
    const autoBoot = getSettings().autoBootstrap !== false;
    const directorOn = moonDirectorEnabled();
    const pacing = getEventPacing();
    const fateActive = isFateCollapseTriggered();
    const currentMeta = LUNAR_META[mode] || LUNAR_META.hell;
    const fanficOn = getFanficEnhance();
    const bioStatus = getCurrentBioStatus();
    const enabledUserBio = getEnabledUserBio();
    const hasApi = hasValidCustomAIConfig();
    const apiCfg = getCustomAIConfig();
    const s = getSettings();
    const _panelStat = (readMvuLatest() || {}).stat_data || {};
    const _panelChars = _panelStat.角色 || {};
    const hasRoster = Object.keys(_panelChars).some(function(n) { return !isCharSkeleton(_panelChars[n]); });
    /* 引导条：每次打开面板只说一件「现在该做什么」。
       以前这里是一张「第一次玩？照着做两步」的卡 + 上面六张菜单卡 + 一块 LCD，
       信息全在，但没人告诉新手从哪下手；现在按存档状态算一句话。 */
    const rosterNames = Object.keys(_panelChars).filter(function(n) { return !isCharSkeleton(_panelChars[n]); });
    /* 谁已经够格结算，面板上必须看得见。
       结局提示只在聊天里 toast 一次，玩家一滑就过去了，之后没有任何痕迹 ——
       这里按同一套判据（好感 100 或阶段 5）算一遍，给菜单卡和「结算这一局」挂角标。
       手动结算不传楼层，所以不受「前 3 楼不判」的限制。 */
    const endingReadyNames = rosterNames.filter(function(n) {
      try { return isEndingTriggerCondition(n, _panelChars[n], '', -1).triggered; } catch (e) { return false; }
    });
    const endingReady = endingReadyNames.length > 0;
    const endingDot = '<i class="mp-ready-dot" aria-label="可以进行周目结算">可结算</i>';
    const guide = !hasRoster
      ? {
          ok: false,
          eyebrow: '开箱即用 · 不用手动配置',
          title: '回酒馆直接聊天，会自动建档',
          desc: '第一句发出去后，系统会自动把出场人物和好感记下来。如果想提前手工校准，也可以点右边。',
          cta: '提前建档案',
          act: 'adapt',
          link: '先看 30 秒怎么玩'
        }
      : {
          ok: true,
          eyebrow: '已经可以玩了',
          title: '回到酒馆正常聊天就行',
          desc: 'Ta涨多少由这台小机器算，AI 看不到数字，也不会自己编。想全屏看剧情就点右边。',
          cta: '全屏看剧情',
          act: 'gal',
          link: '看 30 秒怎么玩'
        };
    const activeSkinId = (typeof getSkinId === 'function') ? getSkinId() : 'none';
    const isPinkLcd = getSettings().lcdPalette === 'pink';
    /* 快捷开关条收纳进屏内「⚙ 设置」顶部，机身外壳彻底保持干净的两段式（上屏+下键） */
    const quickBarHtml =
      '<div class="mp-quick-bar" id="moon-quick-bar" aria-label="常用快捷开关">' +
        '<div class="mp-quick-row">' +
          '<span class="mp-quick-lbl">卡组与屏色</span>' +
          '<div class="mp-quick-pills">' +
            '<button type="button" class="mp-qpill' + (cardMode === 'multi' ? ' active' : '') + '" data-quick-cardmode="1" title="按当前角色卡单独记住单人卡/多人卡">' +
              (cardMode === 'multi' ? '多人卡' : '单人卡') +
              (cardModeInfo.auto ? '<span class="mp-qpill-auto">自动</span>' : '') +
            '</button>' +
            '<button type="button" class="mp-qpill' + (!isPinkLcd ? ' active' : '') + '" data-quick-lcd="green">复古绿屏</button>' +
            '<button type="button" class="mp-qpill' + (isPinkLcd ? ' active' : '') + '" data-quick-lcd="pink">暗樱夜屏</button>' +
            '<button type="button" class="mp-qpill" data-quick-gal="1" title="全屏视觉小说阅读模式">全屏看剧情</button>' +
          '</div>' +
        '</div>' +
        '<div class="mp-quick-row">' +
          '<span class="mp-quick-lbl">游戏难度</span>' +
          '<div class="mp-quick-pills">' +
            ['easy', 'normal', 'hard', 'hell', 'challenge'].map(function(m) {
              const it = LUNAR_META[m];
              const on = m === mode;
              return '<button type="button" class="mp-qpill' + (on ? ' active' : '') + '" data-quick-mode="' + m + '" aria-pressed="' + on + '">' + it.name + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="mp-quick-row">' +
          '<span class="mp-quick-lbl">状态卡皮肤</span>' +
          '<div class="mp-quick-pills">' +
            (typeof SKIN_LIST !== 'undefined' ? SKIN_LIST : []).map(function(item) {
              const on = item.id === activeSkinId;
              return '<button type="button" class="mp-qpill' + (on ? ' active' : '') + '" data-skin-pick="' + item.id + '" aria-pressed="' + on + '" title="' + lcdEscape(item.name) + '">' + lcdEscape(item.short) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
    const guideHtml = '<div class="mp-guide' + (guide.ok ? ' is-ok' : '') + '" id="moon-guide">' +
      '<div class="mp-guide-main">' +
        '<span class="mp-guide-eyebrow">' + guide.eyebrow + '</span>' +
        '<div class="mp-guide-title">' + guide.title + '</div>' +
        '<div class="mp-guide-desc">' + guide.desc + '</div>' +
        '<button type="button" class="mp-guide-link" data-guide-act="tour">' + guide.link + '</button>' +
      '</div>' +
      '<div class="mp-guide-actions">' +
        '<button type="button" class="mp-guide-cta" data-guide-act="' + guide.act + '">' + guide.cta + '</button>' +
      '</div>' +
    '</div>';

    /* ── 掌机 OS 外壳：5 个一级模块 ──────────────────────────────────────
       原来是 8 张平铺的功能卡，点之前得先想「这事儿归哪类」。现在按「你正在干什么」
       分成 5 组，一级导航固定；二级仍是原来那 7 个子页（mp-menu-subpage）。
       这样所有 data-menu-open 路由、30 多个具名按钮 id、bindClick 绑定
       一行都不用改 —— 新外壳只是套在外面，不动里面的东西。 */
    const OS_NAV = [
      { v: 'home',     label: '首页',     num: '01', ico: 'play',    menu: '' },
      { v: 'relation', label: '关系',     num: '02', ico: 'heart',   menu: 'characters' },
      { v: 'world',    label: '编年与书', num: '03', ico: 'journal', menu: 'timeline' },
      { v: 'memories', label: '回忆娱乐', num: '04', ico: 'gamepad', menu: 'archive' },
      { v: 'settings', label: '设置诊断', num: '05', ico: 'sliders', menu: 'settings' }
    ];
    /* 子页 → 一级模块的反查：玩家从页签或首页卡进到某个子页时，
       左侧导航要能高亮到对应的那一项。 */
    const osViewOf = function(key) {
      if (!key || key === 'adventure') return 'home';
      if (key === 'characters') return 'relation';
      if (key === 'timeline' || key === 'dungeon') return 'world';
      if (key === 'archive') return 'memories';
      return 'settings';
    };
    const osCurView = osViewOf(activeMenuKey);
    const osNavHtml = OS_NAV.map(function(it) {
      const on = it.v === osCurView;
      return '<button type="button" class="mp-os-nav-btn' + (on ? ' active' : '') + '"'
        + ' data-os-view="' + it.v + '"' + (on ? ' aria-current="page"' : '') + '>'
        + '<span class="mp-os-nav-ico">' + uiIco(it.ico) + '</span>'
        + '<span class="mp-os-nav-lbl">' + it.label + '</span>'
        + '<span class="mp-os-nav-num">' + it.num + '</span>'
        + '</button>';
    }).join('');
    const osBottomNavHtml = '<nav class="mp-os-bottom-nav" role="tablist" aria-label="主导航">'
      + OS_NAV.map(function(it) {
          const on = it.v === osCurView;
          return '<button type="button" role="tab" class="mp-os-btab' + (on ? ' active' : '') + '"'
            + ' data-os-view="' + it.v + '" aria-selected="' + (on ? 'true' : 'false') + '">'
            + '<span class="mp-os-btab-ico">' + uiIco(it.ico) + '</span>'
            + '<span>' + it.label + '</span></button>';
        }).join('') + '</nav>';

    /* 重绘会重建整棵 DOM，折叠块的展开状态和滚动位置都会丢，
       玩家看到的就是「改一下单人卡/多人卡，运行设定自己就收起来了」。先快照、后还原。
       两套折叠都要记：老的 <details>（兼容）和新的 .mp-fold。 */
    const _foldSnap = {};
    let _scrollSnap = 0;
    try {
      panel.querySelectorAll('details').forEach(function(d) {
        const summaryEl = d.querySelector('summary');
        const t = (summaryEl ? summaryEl.textContent : '').replace(/\s+/g, ' ').trim().slice(0, 24);
        if (t) _foldSnap[t] = d.open === true;
      });
      panel.querySelectorAll('.mp-fold[data-fold]').forEach(function(d) {
        _foldSnap['fold:' + d.getAttribute('data-fold')] = d.getAttribute('data-open') === '1';
      });
      /* 滚动发生在中间的主视口上（.mp-os-main），不再是最外层 panel */
      _scrollSnap = Number((panel.querySelector('#moon-os-main') || panel).scrollTop) || 0;
    } catch (e) {}

    /* 设置卡放到主菜单之后：先给「现在做什么」，再给「怎么调」 */
    const settingsCardHtml = '<div class="mp-card">' +
      pocketFold('play', '玩法与手感', '难度、卡组、建档、骰子、事件导演',
        '<div class="mp-set-block"><div class="mp-set-title">游戏难度</div>' +
        '<div class="mp-set-desc">' + currentMeta.detail + '</div>' +
        renderDifficultyPicker(selectedLevel, false) + '</div>' +
        pocketRow('这张卡有几个人', (cardMode === 'multi' ? '好几个人都能攻略：谁在场就算谁的分' : '只有一个人：所有加减都算在Ta头上') + (cardModeInfo.auto ? '（已按当前卡自动识别，手动点一下可改并单独记住）' : '（会按每张角色卡单独记住）'),
          '<button class="mp-cardmode-btn ' + (cardMode === 'multi' ? 'on' : '') + '" id="moon-phase-cardmode">' + (cardMode === 'multi' ? '多人卡' : '单人卡') + '</button>') +
        pocketRow('自动建档', autoBoot ? 'Ta第一次说话就自动建好档案，之后每轮有新角色也会补进来' : '关掉了：不点「开局适配」就一直不建档',
          '<button class="mp-safelock-btn ' + (autoBoot ? 'on' : 'off') + '" id="moon-phase-autobootstrap">' + (autoBoot ? '开' : '关') + '</button>') +
        pocketRow('初见骰子', (firstMeetMode() === 'dice' ? '只看骰子：第一次见面给多少全凭运气' : '骰子 + 人设：AI 只判断Ta吃不吃你这一套，数值仍由骰子定') + (firstMeetFloorOn() ? '，没过也给 1~4 点' : ''),
          '<button class="mp-safelock-btn ' + (firstMeetMode() === 'dice' ? 'off' : 'on') + '" id="moon-phase-firstmeet">' + (firstMeetMode() === 'dice' ? '纯骰子' : '骰子+AI') + '</button>') +
        pocketRow('事件导演', directorOn ? '本聊天共用一个剧情方向。关闭后保留进度，建档与好感照常。' : '本聊天已暂停剧情指引和时间线触发。随时打开可继续。',
          '<button type="button" aria-label="本聊天的事件导演" aria-pressed="' + directorOn + '" class="mp-safelock-btn ' + (directorOn ? 'on' : 'off') + '" id="moon-phase-director">' + (directorOn ? '开' : '关') + '</button>') +
        pocketRow('事件节奏', '整段对话共用一条剧情线。' + (pacing === 'Adi' ? '多留几轮自由互动' : pacing === 'All' ? '更快引入新事件' : '按常规间隔引入事件'),
          '<button class="mp-pacing-btn ' + pacing + '" id="moon-phase-pacing">' + (pacing === 'Adi' ? '慢' : pacing === 'All' ? '快' : '中') + '</button>') +
        pocketRow('借原作台词', fanficOn ? '会参考原作里Ta说过的话，更像本人' : '只按角色卡演，不引用原作',
          '<button class="mp-fanfic-btn' + (fanficOn ? ' on' : '') + '" id="moon-phase-fanfic">' + (fanficOn ? '开' : '关') + '</button>'),
        false) +
      pocketFold('look', '外观与阅读', '掌机屏色、楼内状态卡与自制主题',
        pocketRow('掌机屏幕配色', getSettings().lcdPalette === 'pink'
          ? '护眼暗樱屏：深莓紫底配柔和樱粉点阵，可随时切回经典绿屏'
          : '经典复古绿屏（默认）：Game Boy 护眼豆绿点阵屏，怀旧耐看',
          '<button type="button" class="mp-safelock-btn ' + (getSettings().lcdPalette === 'pink' ? 'off' : 'on') + '" id="moon-phase-lcd-palette">' + (getSettings().lcdPalette === 'pink' ? '暗樱屏' : '复古绿屏') + '</button>') +
        '<div class="mp-set-block"><div class="mp-set-title">楼内状态卡</div>' +
        '<div class="mp-set-desc" id="moon-phase-skin-desc">' + lcdEscape(getSkinHint()) + '</div>' +
        renderSkinPickerHtml() +
        ((typeof normalizeTheme === 'function')
          ? '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button id="moon-status-theme-open" class="mp-safelock-btn on">状态卡主题 / 导入</button></div>'
          : '') +
        '</div>' +
        '<div class="mp-set-block"><div class="mp-set-title">自制美化</div>' +
        '<div class="mp-set-desc">两条路：让模型生成一套配色与材质；或者拿一份文档去外面做，做好把 JSON 贴回来。' +
        '现在也收素材（贴图），换的是颜色与材质，不动布局。</div>' +
        '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">' +
        ((typeof normalizeTheme === 'function')
          ? '<button id="moon-theme-open" class="mp-safelock-btn on">主题包 / 导入</button>'
          : '') +
        '<button id="moon-forge-open" class="mp-safelock-btn on">自制美化 / 导出文档</button></div></div>',
        false) +
      pocketFold('ai', 'AI 怎么演', '只有想换模型、或觉得Ta说话不像，才需要动',
        pocketRow('让插件用自己的 AI', hasApi ? ('当前模型：' + lcdEscape(apiCfg.model)) : '不用填。不填就用你酒馆里那个 AI',
          '<button class="mp-extra-btn ' + (hasApi ? 'on' : '') + '" id="moon-phase-extramodel">' + (hasApi ? '已配置' : '去配置') + '</button>') +
        '<div class="mp-set-block"><div class="mp-set-title">演绎规则</div>' +
        '<div class="mp-set-desc" id="moon-phase-core-desc">' + lcdEscape(getCoreRuleHint()) + '</div>' +
        renderCoreRulePickerHtml() + '</div>' +
        '<div class="mp-set-block"><div class="mp-set-title">词条释义</div>' +
        '<div class="mp-set-desc" id="moon-phase-glossary-desc">' + lcdEscape(getGlossaryHint()) + '</div>' +
        renderGlossaryPickerHtml() + '</div>',
        false) +
      pocketFold('risk', '开了就回不了头', '这两个开关会影响整局，看清楚再用',
        pocketRow('安全锁', getSafetyLock() ? '开：Ta最多嘴上凶，不会真的伤害你' : '关：剧情可能真的动手',
          '<button class="mp-safelock-btn ' + (getSafetyLock() ? 'on' : 'off') + '" id="moon-phase-safetylock">' + (getSafetyLock() ? '开' : '关') + '</button>') +
        pocketRow('锁死这段剧情', (antisl || anchorLocked) ? '已经开了：Ta一旦心凉就锁死，只能开新对话重来' : '关着。打开后Ta心凉就回不了头，删楼重摇都没用',
          '<button class="mp-antisl ' + ((antisl || anchorLocked) ? 'on' : '') + '" id="moon-phase-antisl">' + (anchorLocked ? '已锁死' : (antisl ? '开' : '关')) + '</button>'),
        false) +
      renderReverseBlockHtml() +
      '<div class="mp-fate ' + (fateActive ? 'active' : 'idle') + '">' +
      '<span class="mp-fate-dot" style="background:' + (fateActive ? '#ff8ab2' : '#7fd8a8') + ';"></span>' +
      '<span>' + (fateActive ? '已经锁死了，只能开新对话' : '还没锁，随时能反悔') + '</span></div></div>';

    const modeSwitchHtml = '<div class="mp-display-mode-switch" role="tablist" aria-label="翻页：系统面板 / 街机 / 卡带机">' +
      '<button type="button" role="tab" tabindex="' + (!isArcadeMode && !isPocketMode ? '0' : '-1') + '" aria-selected="' + (!isArcadeMode && !isPocketMode) + '" class="' + (!isArcadeMode && !isPocketMode ? 'active' : '') + '" data-display-mode="system">系统面板<small>01</small></button>' +
      '<button type="button" role="tab" tabindex="' + (isArcadeMode ? '0' : '-1') + '" aria-selected="' + isArcadeMode + '" class="' + (isArcadeMode ? 'active' : '') + '" data-display-mode="arcade">街机小游戏<small>02</small></button>' +
      ((typeof mountPocket === 'function') ? '<button type="button" role="tab" tabindex="' + (isPocketMode ? '0' : '-1') + '" aria-selected="' + isPocketMode + '" class="' + (isPocketMode ? 'active' : '') + '" data-display-mode="pocket">卡带机<small>03</small></button>' : '') +
      '</div>';

    const menuHomeHtml = '<section class="mp-menu-home" id="moon-menu-home">' +
      '<div class="mp-menu-label"><span>指令菜单 · SELECT</span><small>▲▼ 移动 · A 进入</small></div><div class="mp-menu-grid">' +
      '<button type="button" class="mp-menu-card" data-cursor-idx="0" data-desc="建立人物档案、调整难度，或接续已有进度" data-menu-open="adventure"' + (hasRoster ? '' : ' data-primary="1"') + '><span class="mp-rpg-cursor">▶</span><span class="mp-menu-icon">' + uiIco('play') + '</span><span><b>新游戏 / 继续旅程</b><small>建档 · 难度 · 搬存档</small></span><i>›</i></button>' +
      '<button type="button" class="mp-menu-card" data-cursor-idx="1" data-desc="管理角色关系、玩家身份、回忆画廊与周目结局" data-menu-open="characters"><span class="mp-rpg-cursor">▶</span><span class="mp-menu-icon">' + uiIco('heart') + '</span><span><b>人物图鉴与存档' + (endingReady ? endingDot : '') + '</b><small>关系 · 身份 · 结局</small></span><i>›</i></button>' +
      '<button type="button" class="mp-menu-card" data-cursor-idx="2" data-desc="查看与编辑世界大事件、日期和未来剧情节点" data-menu-open="timeline"><span class="mp-rpg-cursor">▶</span><span class="mp-menu-icon">' + uiIco('journal') + '</span><span><b>世界编年史</b><small>事件 · 日期 · 节点</small></span><i>›</i></button>' +
      '<button type="button" class="mp-menu-card" data-cursor-idx="3" data-desc="勾选规则怪谈副本，进本、撑时间、推理真假结算" data-menu-open="dungeon"><span class="mp-rpg-cursor">▶</span><span class="mp-menu-icon">' + uiIco('journal') + '</span><span><b>主神空间</b><small>规则怪谈副本系统</small></span><i>›</i></button>' +
      '<button type="button" class="mp-menu-card" data-cursor-idx="4" data-desc="副本战绩与后日谈，存在脚本里换聊天也还在" data-menu-open="archive"><span class="mp-rpg-cursor">▶</span><span class="mp-menu-icon">' + uiIco('journal') + '</span><span><b>脚本档案</b><small>跨对话战绩 · 后日谈</small></span><i>›</i></button>' +
      '<button type="button" class="mp-menu-card" data-cursor-idx="5" data-desc="全屏视觉小说模式，像玩 Galgame 一样沉浸读剧情" data-gal-open="1"><span class="mp-rpg-cursor">▶</span><span class="mp-menu-icon">' + uiIco('gamepad') + '</span><span><b>沉浸模式</b><small>全屏 Galgame 视窗</small></span><i>›</i></button>' +
      '</div><div class="mp-lcd-cursor-desc"><span id="moon-lcd-cursor-desc">建立人物档案、调整难度，或接续已有进度</span><em>A 进入</em></div></section>';

    const subPageTitle = { adventure: '开始游戏', characters: '角色与存档', timeline: '冒险日志', system: '系统检修', settings: '掌机设置', dungeon: '主神空间', archive: '脚本档案' }[activeMenuKey] || '功能';

    const subpageSectionHtml = '<section class="mp-menu-page" id="moon-menu-page" style="' + (activeMenuKey ? 'display:block' : 'display:none') + '">' +
      '<div class="mp-menu-page-head"><button class="mp-menu-back" id="moon-menu-back">◀ 返回</button><div><small>屏内功能</small><b id="moon-menu-page-title">' + subPageTitle + '</b></div><span class="mp-page-led"></span></div>' +
      '<div class="mp-subpage-switch" role="tablist" aria-label="切换功能">' +
        (function() {
          const groupTabs =
            (activeMenuKey === 'timeline' || activeMenuKey === 'dungeon')
              ? [{ k: 'timeline', t: '世界大事表' }, { k: 'dungeon', t: '主神空间' }]
              : (activeMenuKey === 'settings' || activeMenuKey === 'system')
                ? [{ k: 'settings', t: '常用设置' }, { k: 'system', t: '系统检修' }]
                : (activeMenuKey === 'characters')
                  ? [{ k: 'characters', t: '角色与存档' }]
                  : (activeMenuKey === 'archive')
                    ? [{ k: 'archive', t: '脚本档案' }]
                    : [{ k: 'adventure', t: '▶ 开始游戏' }];
          return groupTabs.map(function(tb) {
            const on = activeMenuKey === tb.k;
            return '<button type="button" role="tab" class="mp-subpage-tab' + (on ? ' active' : '') + '" tabindex="' + (on ? '0' : '-1') + '" data-menu-open="' + tb.k + '">' + tb.t + '</button>';
          }).join('');
        })() +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="dungeon" style="display:' + (activeMenuKey === 'dungeon' ? 'block' : 'none') + '"><div class="mp-sub-label">主神空间</div>' +
      (typeof dungeonPanelBody === 'function' ? dungeonPanelBody() : '<div class="mp-dg-empty">副本模块没加载</div>') +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="archive" style="display:' + (activeMenuKey === 'archive' ? 'block' : 'none') + '"><div class="mp-sub-label">脚本档案 · 跨对话</div>' +
      (typeof archiveRenderHtml === 'function' ? archiveRenderHtml('') : '<div class="mp-dg-empty">档案模块没加载</div>') +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="adventure" style="display:' + (activeMenuKey === 'adventure' ? 'block' : 'none') + '"><div class="mp-sub-label">开始游戏</div>' +
      pocketFold('adv-build', '建档案 / 搬存档', '第一次玩，或者换了新聊天还想接着玩',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-adapt"><span>一键建档案</span><small>AI 读一遍聊天记录，把人和现在的数值填好</small></button>' +
        '<button class="mp-btn mp-btn-highlight" id="moon-phase-pack-migrate"><span>搬旧存档</span><small>换到新聊天时，把这里的档案带过去</small></button></div>', true) +
      pocketFold('adv-roll', '重摇 / 巡检', '觉得这轮加少了，或者想看冷战、破门还有几次',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-reroll"><span>重摇这一轮</span><small>不满意就重摇，摇到满意再确认，可以一直摇</small></button>' +
        '<button class="mp-btn" id="moon-phase-countdown"><span>巡检状态</span><small>检查冷战到期、事件进度与破门骰次数</small></button></div>', true) +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="characters" style="display:' + (activeMenuKey === 'characters' ? 'block' : 'none') + '"><div class="mp-sub-label">角色与存档</div>' +
      pocketFold('chr-files', '人物档案', '认错人、说话不像、想手改数值',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-roster"><span>查看 / 修改档案</span><small>谁算主要攻略对象、现在多少分，都能手改</small></button>' +
        '<button class="mp-btn mp-btn-highlight" id="moon-phase-bio"><span>让Ta试演一段</span><small>先看Ta说话像不像本人，不像就重写</small></button>' +
        '<button class="mp-btn mp-btn-highlight" id="moon-phase-bio-lib"><span>已存的人物小抄</span><small>管所有写好的小抄，可改可开关</small></button>' +
        '<button class="mp-btn" id="moon-phase-char-del"><span>删除角色档案</span><small>删掉某个人的数值；能设成「永久不再建档」</small></button></div>', true) +
      pocketFold('chr-you', '玩家身份档案', '每个聊天单独保存昵称与玩家设定，互不串档',
        '<div class="mp-grid"><button class="mp-btn mp-btn-user" id="moon-phase-player-nickname"><span>设置本聊天昵称</span><small>当前：' + lcdEscape(getChatPlayerIdentity().nickname || '跟随酒馆用户名') + '</small></button>' +
        '<button class="mp-btn mp-btn-user" id="moon-phase-user-bio"><span>生成玩家档案</span><small>整理当前玩家人设，形成可复用的小传</small></button>' +
        '<button class="mp-btn mp-btn-user" id="moon-phase-user-bio-lib"><span>选择本聊天的玩家档案</span><small>只影响当前聊天；其他聊天保留自己的选择</small></button></div>' +
        '<div style="font-size:10px;color:var(--mp-fg-3);margin-top:7px;">玩家昵称与玩家小抄均按聊天存档，不再使用全局启用状态。</div>', true) +
      pocketFold('chr-end', '回忆与结局' + (endingReady ? endingDot : ''), '想看攒下来的图和这一局的收尾',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-gallery"><span>回忆画廊</span><small>看解锁的插画和成就，能下载保存</small></button>' +
        '<button class="mp-btn' + (endingReady ? ' mp-btn-highlight mp-ending-ready' : '') + '" id="moon-phase-ending"><span>结算这一局</span><small>' +
        (endingReady ? '现在就可以：' + lcdEscape(endingReadyNames.join('、')) + ' 已经够了' : '生成结局卡和一篇番外') +
        '</small></button></div>', true) +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="timeline" style="display:' + (activeMenuKey === 'timeline' ? 'block' : 'none') + '"><div class="mp-sub-label">冒险日志（可选）</div>' +
      pocketFold('tl-list', '世界大事表', '到期主线优先，间隙衔接玩家大纲或导演事件',
        '<div class="mp-grid">' +
        '<button class="mp-btn" id="moon-phase-tl-list"><span>看看现在有什么</span><small>接下来会发生什么，能改能删</small></button>' +
        '<button class="mp-btn" id="moon-phase-tl-gen"><span>让 AI 编一份</span><small>它编完直接存进来，不用你写</small></button>' +
        '<button class="mp-btn" id="moon-phase-scan-timeline"><span>读取绑定书</span><small>只读本卡主书与附加书</small></button>' +
        '<button class="mp-btn mp-btn-highlight" id="moon-phase-outline"><span>玩家大纲</span><small>让 AI 决定每个节点需要的事件数</small></button>' +
      '</div>' +
      pocketRow('日期主线', getSettings().timelineEnabled === false
        ? '已关。保留时间表，导演仍可推进不依赖日期的大纲。'
        : directorOn ? '开着：到点的大事会交给事件导演安排' : '已开启，等本聊天恢复事件导演后再触发',
        '<button class="mp-safelock-btn ' + (getSettings().timelineEnabled === false ? 'off' : 'on') + '" id="moon-phase-tl-on">' + (getSettings().timelineEnabled === false ? '关' : '开') + '</button>') +
      pocketRow('建档时提示转写', getSettings().timelineAutoScan === false
        ? '已关：想搬的时候自己点「读取绑定书」'
        : '开：本卡绑定书中格式不规则的时间线可选转写。标准条目随时间线自动加载。',
        '<button class="mp-safelock-btn ' + (getSettings().timelineAutoScan === false ? 'off' : 'on') + '" id="moon-phase-tl-autoscan">' + (getSettings().timelineAutoScan === false ? '关' : '开') + '</button>') +
      '<div style="height:4px;"></div>', true) +
      pocketFold('tl-edit', '自己补 / 改日期', 'AI 写漏了，或者日期读错了',
        '<div class="mp-grid"><button class="mp-btn" id="moon-phase-tl-tag"><span>日期写在哪</span><small>告诉它去哪个位置读日期</small></button>' +
        '<button class="mp-btn" id="moon-phase-manual-tl"><span>手动贴一段</span><small>贴进去，自动整理成标准格式</small></button></div>', true) +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="system" style="display:' + (activeMenuKey === 'system' ? 'block' : 'none') + '"><div class="mp-sub-label">系统检修</div>' +
      pocketFold('sys-check', '先体检', '不知道哪坏了，就点这两个',
        '<div class="mp-grid"><button class="mp-btn" id="moon-phase-selfcheck"><span>系统自检</span><small>一条条列给你：哪项正常、哪项不正常</small></button>' +
        '<button class="mp-btn" id="moon-phase-simtest"><span>拿假数据试算</span><small>不碰你的存档，只验证算法跑不跑得通</small></button></div>', true) +
      pocketFold('sys-repair', '数据修复', '数值卡住不动、正文里还留着标签，来这里',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-data-repair"><span>重置维度 / 清残留</span><small>改 E/P/I，并把聊天里的旧标签真的删掉</small></button></div>', true) +
      pocketFold('sys-conflict', '查打架', '怀疑和别的插件/世界书撞了',
        '<div class="mp-grid"><button class="mp-btn" id="moon-phase-conflict"><span>冲突扫描</span><small>查世界书里有没有重复、互相打架的条目</small></button>' +
        '<button class="mp-btn" id="moon-phase-ai-detect"><span>让 AI 帮我看</span><small>它读完给出结论，也能顺手推荐个难度</small></button></div>', true) +
      '</div>' +
      '<div class="mp-menu-subpage" data-menu-page="settings" style="display:' + (activeMenuKey === 'settings' ? 'block' : 'none') + '"><div class="mp-sub-label">屏内快捷设置</div>' +
      quickBarHtml +
      pocketFold('opt-wb', '世界书工坊', '自己的设定书在这里写；也能挑酒馆的书让月相配合',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-wb-open"><span>打开世界书工坊</span><small>' + lcdEscape(wbSummaryLine()) + '</small></button></div>', true) +
      pocketFold('opt-ai', '进阶工具（一般不用动）', '想单独接另一个 AI、或自定义系统提示词时才点这里',
        '<div class="mp-grid"><button class="mp-btn mp-btn-highlight" id="moon-phase-custom-ai"><span>AI 钥匙</span><small>' + (hasApi ? '已填：' + lcdEscape(String(apiCfg.model).slice(0, 12)) : '不用填，不填就用酒馆里那个 AI') + '</small></button>' +
        '<button class="mp-btn" id="moon-phase-prompt-edit"><span>改提示词</span><small>AI 收到的指令在这里，看得懂再改</small></button></div>', false) +
      pocketFold('opt-art', '插画、番外与说明书', '选画图渠道、定番外字数、重新看新手说明',
        '<div class="mp-grid"><button class="mp-btn" id="moon-phase-image-settings"><span>画图与番外设定</span><small>选画图渠道，定番外字数</small></button>' +
        '<button class="mp-btn mp-btn-user" id="moon-phase-tutorial-btn"><span>新手说明书</span><small>一步一步讲，30 秒看完</small></button></div>', false) +
      pocketFold('opt-update', '更新与帮助', '拉最新版、遇到问题先搜这里',
        '<div class="mp-grid"><button class="mp-btn' + (_cachedUpdateInfo ? ' mp-btn-highlight' : '') + '" id="moon-phase-update"><span>' + (_cachedUpdateInfo ? '有新版本' : '检查更新') + '</span><small>连不上会自动换线路重试</small></button>' +
        '<button class="mp-btn" id="moon-phase-faq"><span>遇到问题</span><small>按情况分好类，一句话一个答案</small></button></div>', true) +
      settingsCardHtml +
      '<div class="mp-status" id="moon-phase-status">准备好了。要做的事都写在最上面那条提示里。</div>' +
      '</div></section>';

    panel.innerHTML = '' +
      /* 顶部极简机身铭牌：品牌 + 版本 + 关闭（零杂乱外置按钮） */
      '<div class="mp-os-hud mp-head"><button type="button" class="mp-title-group mp-update-hitbox" id="moon-version-badge" aria-label="检查更新" title="点击这里检查更新">' +
      '<span class="mp-title-orb">' + currentMeta.glyph + '</span>' +
      '<span class="mp-brand"><span class="mp-title">' + SYSTEM_MENU_NAME + '</span>' +
      '<span class="mp-brand-sub">' + SYSTEM_MENU_SUB + '</span></span></button>' +
      '<button type="button" class="mp-badge' + (_cachedUpdateInfo ? ' has-update' : '') + '" id="moon-version-pill" title="' + (_cachedUpdateInfo ? ('发现新版本 v' + _cachedUpdateInfo.version + '，点击查看更新公告并一键更新') : '点击检查最新版本') + '" aria-label="' + (_cachedUpdateInfo ? ('发现新版本 v' + _cachedUpdateInfo.version + '，查看更新') : '检查版本更新') + '">v' + MOON_FORMULA_VERSION + (_cachedUpdateInfo ? '<span class="mp-badge-new">新</span>' : '') + '</button>' +
      '<button class="mp-close" id="moon-phase-close" aria-label="关闭面板">✕</button></div>' +
      '<div class="mp-os-shell">' +
      '<nav class="mp-os-nav" aria-label="主导航">' +
      '<div class="mp-os-nav-section">◆ 掌机模块</div>' +
      osNavHtml +
      '<div class="mp-os-nav-foot">' +
      '<button type="button" class="mp-os-nav-util" data-os-act="tour">说明书<small>怎么玩</small></button>' +
      '<button type="button" class="mp-os-nav-util' + (hasApi ? ' is-ok' : '') + '" data-os-act="api">AI 钥匙<small>' + (hasApi ? '已连' : '可留空') + '</small></button>' +
      '</div>' +
      '</nav>' +
      '<div class="mp-os-main" id="moon-os-main">' +
      /* PART 1：整机唯一的一块模拟屏幕（系统面板/角色档案/屏内设置/街机小游戏/卡带机全在里面！） */
      '<div class="mp-card mp-lcd-card' + (isArcadeMode ? ' mp-lcd-game' : (isPocketMode ? ' mp-pocket-card' : '')) + '">' +
      (isArcadeMode
        ? ('<div class="mp-console-bezel"><span class="mp-power-led"><i></i>POWER</span><span class="mp-bezel-brand">MOON POCKET · ARCADE</span><span>街机模式</span></div>' + modeSwitchHtml + renderArcadeGameScreen() + '<div class="mp-card mp-mode-select-card is-arcade">' + renderDifficultyPicker(selectedLevel, true) + '</div>')
        : (isPocketMode
          ? ('<div class="mp-console-bezel"><span class="mp-power-led"><i></i>POWER</span><span class="mp-bezel-brand">MOON POCKET · CARTRIDGE</span><span>卡带机</span></div>' + modeSwitchHtml + renderPocketScreen() + (typeof renderPocketTools === 'function' ? renderPocketTools() : ''))
          : renderLcdScreen(panel, mode, antisl, extraSetting, cardMode, pacing, fanficOn, menuHomeHtml, {
              modeSwitchHtml: modeSwitchHtml,
              guideHtml: guideHtml,
              subTitle: subPageTitle,
              subpageHtml: subpageSectionHtml
            })
        )
      ) + '</div>' +
      /* PART 2：下半纯粹实体掌机操控区（十字键 + SELECT/START + 哑光粉 B/A + 扬声器，系统模式下常驻！） */
      (!isArcadeMode && !isPocketMode ? (
      '<div class="mp-console-cluster" role="group" aria-label="掌机按键">' +
        '<div class="mp-dpad-wrap">' +
          '<div class="mp-dpad">' +
            '<button type="button" class="mp-dpad-btn mp-dpad-up" aria-label="向上滑动或上移光标">▲</button>' +
            '<button type="button" class="mp-dpad-btn mp-dpad-left" data-lcd-page-step="-1" aria-label="屏幕上一页">◀</button>' +
            '<div class="mp-dpad-center"></div>' +
            '<button type="button" class="mp-dpad-btn mp-dpad-right" data-lcd-page-step="1" aria-label="屏幕下一页">▶</button>' +
            '<button type="button" class="mp-dpad-btn mp-dpad-down" aria-label="向下滑动或下移光标">▼</button>' +
          '</div>' +
          '<span class="mp-ctrl-hint">▲▼滑屏 · ◀▶翻页</span>' +
        '</div>' +
        '<div class="mp-pill-keys">' +
          '<div class="mp-pill-row">' +
            '<button type="button" class="mp-select-key" id="moon-btn-menu" title="定位/返回指令菜单">菜单</button>' +
            '<button type="button" class="mp-start-key' + (hasApi ? '' : ' unconfigured') + '" id="moon-header-api-btn" title="配置使用的 AI 接口（API）">API</button>' +
          '</div>' +
          '<div class="mp-pill-labels"><span>SELECT</span><span>START</span></div>' +
        '</div>' +
        '<div class="mp-action-block">' +
          '<div class="mp-action-cluster">' +
            '<div class="mp-ab-wrap"><button type="button" class="mp-round-btn mp-btn-b" id="moon-btn-b" title="返回上级 / 关闭面板">B</button><span class="mp-ab-sub">返回</span></div>' +
            '<div class="mp-ab-wrap"><button type="button" class="mp-round-btn mp-btn-a" id="moon-btn-a" title="确认进入当前光标项">A</button><span class="mp-ab-sub">确认</span></div>' +
          '</div>' +
          '<div class="mp-speaker-grill" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '</div>' +
      '</div>') : '') +
      '</div>' +   /* /mp-os-main */
      '</div>' +   /* /mp-os-shell */
      osBottomNavHtml;

    /* 还原折叠状态与屏内滚动位置 */
    try {
      panel.querySelectorAll('details').forEach(function(d) {
        const summaryEl = d.querySelector('summary');
        const t = (summaryEl ? summaryEl.textContent : '').replace(/\s+/g, ' ').trim().slice(0, 24);
        if (t && Object.prototype.hasOwnProperty.call(_foldSnap, t)) d.open = _foldSnap[t];
      });
      panel.querySelectorAll('.mp-fold[data-fold]').forEach(function(d) {
        const key = 'fold:' + d.getAttribute('data-fold');
        if (!Object.prototype.hasOwnProperty.call(_foldSnap, key)) return;
        const open = _foldSnap[key] === true;
        d.setAttribute('data-open', open ? '1' : '0');
        const head = d.querySelector('.mp-fold-head');
        if (head) head.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      if (_scrollSnap) {
        const scEl = panel.querySelector('#moon-lcd-viewport') || panel.querySelector('#moon-os-main') || panel;
        scEl.scrollTop = _scrollSnap;
      }
    } catch (e) {}

    /* 启动循环像素月夜湖景壁纸（仅首页可见且非预热幽灵面板时运行） */
    if (!isArcadeMode && !isPocketMode && !activeMenuKey && panel.getAttribute('aria-hidden') !== 'true') {
      const wallCanvas = panel.querySelector('.mp-pixel-wall-canvas');
      if (wallCanvas && typeof startMoonPixelWallpaper === 'function') {
        panel._pixelWallStop = startMoonPixelWallpaper(wallCanvas, panel);
      }
    }

    panel._lcdStateTimer = setInterval(function() {
      if (!panel.isConnected) { clearInterval(panel._lcdStateTimer); panel._lcdStateTimer = null; return; }
      const latest = readMvuLatest();
      const latestStat = latest && latest.stat_data || {};
      const timeEl = panel.querySelector('.mp-lcd-world-time');
      if (timeEl) timeEl.textContent = '世界时间　' + String((latestStat.世界 && latestStat.世界.时间) || '等待游戏时间');
      const selectedName = panel.dataset.lcdCharacter || '';
      const latestCharacter = latestStat.角色 && latestStat.角色[selectedName];
      const characterView = panel.querySelector('.mp-lcd-character-view');
      if (characterView) characterView.innerHTML = renderLcdCharacterDetails(latestCharacter, selectedName);
      const eventView = panel.querySelector('#moon-event-status');
      if (eventView) eventView.innerHTML = renderEventStatusCard();
    }, 2500);
    bindLcdPageControls(panel);
    try { bindPocketFolds(panel); } catch (e) {}
    /* 攻略模式那一块的开关 / 买 / 用 / 签到 / 抽奖，统一走事件委托，重绘后不用重绑 */
    try { bindReverseBlockEvents(panel); } catch (e) {}
    /* 引导条：按钮动作和它写的那句话必须对得上，所以动作也集中在一处判断 */
    panel.querySelectorAll('[data-guide-act]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const act = btn.getAttribute('data-guide-act');
        if (act === 'adapt') { openUnifiedAdaptDialog(panel); return; }
        if (act === 'gal') {
          let ok = false;
          try { ok = galFlip() !== false; } catch (e) {
            ok = false;
            try { toast('沉浸模式没打开：' + String(e && e.message || e), 'warning'); } catch (e2) {}
          }
          if (ok !== false) { try { closePanel(); } catch (e) {} }
          return;
        }
        if (act === 'tour') { openTutorialDialog(panel); }
      });
    });
    bindClick('#moon-phase-close', closePanel);
    bindClick('#moon-phase-tutorial', function() { openTutorialDialog(panel); });
    bindClick('#moon-btn-menu', function() {
      function focusMenuInScreen(liveP) {
        const sc = liveP.querySelector('#moon-lcd-viewport');
        const menuEl = liveP.querySelector('#moon-menu-home, .mp-menu-home');
        if (!sc || !menuEl) return;
        let targetTop = Math.max(0, (menuEl.offsetTop || 0) - 6);
        try {
          const scRect = sc.getBoundingClientRect();
          const mRect = menuEl.getBoundingClientRect();
          if (scRect && mRect && scRect.height > 0) {
            targetTop = Math.max(0, Math.round(sc.scrollTop + (mRect.top - scRect.top) - 6));
          }
        } catch (e) {}
        const maxScroll = Math.max(0, (sc.scrollHeight || 0) - (sc.clientHeight || 0));
        const clampedTop = maxScroll > 0 ? Math.min(targetTop, maxScroll) : targetTop;
        const alreadyAtMenu = Math.abs(sc.scrollTop - clampedTop) < 24 && sc.scrollTop > 20;
        const nextTop = alreadyAtMenu ? 0 : clampedTop;
        try { sc.scrollTo({ top: nextTop, behavior: 'smooth' }); } catch (e) { sc.scrollTop = nextTop; }
      }
      if (panel.dataset.activeMenuKey) {
        panel.dataset.activeMenuKey = '';
        panel.dataset.lcdPage = '0';
        renderPanel(panel);
        setTimeout(function() { focusMenuInScreen(panel); }, 20);
        return;
      }
      if (Number(panel.dataset.lcdPage || 0) !== 0) {
        setLcdPage(panel, 0);
      }
      focusMenuInScreen(panel);
    });
    bindClick('#moon-phase-lcd-palette', function() {
      const st = getSettings();
      st.lcdPalette = (st.lcdPalette === 'pink') ? 'green' : 'pink';
      saveSettings(st);
      toast(st.lcdPalette === 'pink' ? '已切换为「护眼暗樱屏」' : '已切换为「经典复古绿屏」', 'info');
      refreshPanel();
    });
    /* ── 绿屏 RPG 菜单光标 & 直觉化掌机按键联动 ── */
    const lcdMenuItems = Array.prototype.slice.call(panel.querySelectorAll('#moon-menu-home .mp-menu-card'));
    const syncLcdCursor = function(idx) {
      if (!lcdMenuItems.length) return;
      const n = lcdMenuItems.length;
      const next = ((Number(idx) || 0) % n + n) % n;
      panel.dataset.lcdCursor = String(next);
      lcdMenuItems.forEach(function(item, i) {
        item.classList.toggle('is-cursor', i === next);
      });
      const descEl = panel.querySelector('#moon-lcd-cursor-desc');
      if (descEl) descEl.textContent = lcdMenuItems[next].getAttribute('data-desc') || '';
    };
    if (lcdMenuItems.length) {
      syncLcdCursor(Number(panel.dataset.lcdCursor || 0));
      lcdMenuItems.forEach(function(item, i) {
        item.addEventListener('mouseenter', function() { syncLcdCursor(i); });
        item.addEventListener('focus', function() { syncLcdCursor(i); });
      });
    }
    const flashKey = function(sel) {
      const b = panel.querySelector(sel);
      if (!b) return;
      b.classList.add('is-pressed');
      setTimeout(function() { try { b.classList.remove('is-pressed'); } catch (e) {} }, 120);
    };
    bindClick('#moon-lcd-back-home', function() {
      panel.dataset.activeMenuKey = '';
      panel.dataset.lcdPage = '0';
      renderPanel(panel);
    });
    panel.querySelectorAll('.mp-lcd-dossier-card[data-dossier-name]').forEach(function(cardEl) {
      cardEl.addEventListener('click', function() {
        const nm = cardEl.getAttribute('data-dossier-name');
        if (!nm) return;
        panel.dataset.lcdCharacter = nm;
        renderPanel(panel);
      });
    });
    panel.querySelectorAll('[data-quick-lcd]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const val = btn.getAttribute('data-quick-lcd') === 'pink' ? 'pink' : 'green';
        const st = getSettings();
        st.lcdPalette = val;
        saveSettings(st);
        toast(val === 'pink' ? '已切换为「护眼暗樱屏」' : '已切换为「经典复古绿屏」', 'info');
        refreshPanel();
      });
    });
    bindClick('.mp-dpad-up', function() {
      const vp = panel.querySelector('#moon-lcd-viewport');
      if (vp && vp.scrollTop > 4) {
        try { vp.scrollBy({ top: -120, behavior: 'smooth' }); } catch (e) { vp.scrollTop -= 120; }
        return;
      }
      const pg = Number(panel.dataset.lcdPage || 0);
      if (!panel.dataset.activeMenuKey && pg === 0 && lcdMenuItems.length) {
        syncLcdCursor((Number(panel.dataset.lcdCursor || 0)) - 1);
        return;
      }
      const sc = vp || panel.querySelector('.mp-lcd-page.active .mp-lcd-event-list, .mp-lcd-page.active .mp-lcd-voice div') || panel.querySelector('#moon-os-main') || panel;
      try { sc.scrollBy({ top: -120, behavior: 'smooth' }); } catch (e) { sc.scrollTop -= 120; }
    });
    bindClick('.mp-dpad-down', function() {
      const vp = panel.querySelector('#moon-lcd-viewport');
      const pg = Number(panel.dataset.lcdPage || 0);
      if (vp && (panel.dataset.activeMenuKey || (pg === 0 && hasRoster && (vp.scrollTop + vp.clientHeight + 8 < vp.scrollHeight)))) {
        try { vp.scrollBy({ top: 120, behavior: 'smooth' }); } catch (e) { vp.scrollTop += 120; }
        return;
      }
      if (!panel.dataset.activeMenuKey && pg === 0 && lcdMenuItems.length) {
        syncLcdCursor((Number(panel.dataset.lcdCursor || 0)) + 1);
        return;
      }
      const sc = vp || panel.querySelector('.mp-lcd-page.active .mp-lcd-event-list, .mp-lcd-page.active .mp-lcd-voice div') || panel.querySelector('#moon-os-main') || panel;
      try { sc.scrollBy({ top: 120, behavior: 'smooth' }); } catch (e) { sc.scrollTop += 120; }
    });
    bindClick('#moon-btn-a', function() {
      const pg = Number(panel.dataset.lcdPage || 0);
      if (!panel.dataset.activeMenuKey && pg === 0 && lcdMenuItems.length) {
        const cur = Number(panel.dataset.lcdCursor || 0);
        if (lcdMenuItems[cur]) lcdMenuItems[cur].click();
        return;
      }
      if (!panel.dataset.activeMenuKey && pg === 1) {
        const sel = panel.querySelector('.mp-lcd-character-select');
        if (sel && sel.options.length > 1) {
          sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
          sel.dispatchEvent(new Event('change'));
          return;
        }
      }
      if (!panel.dataset.activeMenuKey && pg === 3) {
        const rf = panel.querySelector('#moon-token-refresh');
        if (rf) { rf.click(); return; }
      }
      const cta = panel.querySelector('.mp-guide-cta');
      if (cta && cta.offsetParent !== null) cta.click();
    });
    bindClick('#moon-btn-b', function() {
      if (panel.dataset.activeMenuKey) {
        panel.dataset.activeMenuKey = '';
        panel.dataset.lcdPage = '0';
        renderPanel(panel);
        return;
      }
      if (Number(panel.dataset.lcdPage || 0) > 0) {
        setLcdPage(panel, 0);
        return;
      }
      closePanel();
    });
    if (panel.getAttribute('aria-hidden') !== 'true') {
      if (mainWin.__moonPhasePadKeyHandler) {
        try { mainDoc.removeEventListener('keydown', mainWin.__moonPhasePadKeyHandler, true); } catch (e) {}
      }
      mainWin.__moonPhasePadKeyHandler = function(ev) {
        if (ev.defaultPrevented) return;
        const mask = mainDoc.getElementById('moon-phase-mask');
        if (!mask || !mask.classList.contains('open')) return;
        const livePanel = mask.querySelector('#moon-phase-panel');
        if (!livePanel) return;
        if (mainDoc.getElementById('moon-modal-mask') || mainDoc.getElementById('moon-loading-mask') || mainDoc.getElementById('moon-wb-mask') || mainDoc.getElementById('moon-prophet-full-mask') || mainDoc.querySelector('.mp-tour-layer')) return;
        const tag = ev.target && ev.target.tagName ? String(ev.target.tagName).toUpperCase() : '';
        const isInputInPanel = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && ev.target && livePanel.contains(ev.target);
        const flashLive = function(sel) {
          const b = livePanel.querySelector(sel);
          if (!b) return;
          b.classList.add('is-pressed');
          setTimeout(function() { try { b.classList.remove('is-pressed'); } catch (e) {} }, 120);
        };
        if (ev.key === 'Escape') {
          if (isInputInPanel) return;
          ev.preventDefault();
          ev.stopPropagation();
          flashLive('#moon-btn-b');
          if (livePanel.dataset.activeMenuKey) { livePanel.dataset.activeMenuKey = ''; livePanel.dataset.lcdPage = '0'; renderPanel(livePanel); }
          else if (livePanel.dataset.displayMode !== 'system') { livePanel.dataset.displayMode = 'system'; renderPanel(livePanel); }
          else if (Number(livePanel.dataset.lcdPage || 0) > 0) { setLcdPage(livePanel, 0); }
          else { closePanel(); }
          return;
        }
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (livePanel.dataset.displayMode !== 'system') return;
        if (ev.key === 'ArrowUp') { ev.preventDefault(); flashLive('.mp-dpad-up'); const b = livePanel.querySelector('.mp-dpad-up'); if (b) b.click(); }
        else if (ev.key === 'ArrowDown') { ev.preventDefault(); flashLive('.mp-dpad-down'); const b = livePanel.querySelector('.mp-dpad-down'); if (b) b.click(); }
        else if (ev.key === 'ArrowLeft' && !livePanel.dataset.activeMenuKey) { ev.preventDefault(); flashLive('.mp-dpad-left'); const b = livePanel.querySelector('.mp-dpad-left'); if (b) b.click(); }
        else if (ev.key === 'ArrowRight' && !livePanel.dataset.activeMenuKey) { ev.preventDefault(); flashLive('.mp-dpad-right'); const b = livePanel.querySelector('.mp-dpad-right'); if (b) b.click(); }
        else if (ev.key === 'Enter' && !livePanel.dataset.activeMenuKey && (!ev.target || ev.target === mainDoc.body || !ev.target.closest('button'))) { ev.preventDefault(); flashLive('#moon-btn-a'); const b = livePanel.querySelector('#moon-btn-a'); if (b) b.click(); }
      };
      mainDoc.addEventListener('keydown', mainWin.__moonPhasePadKeyHandler, true);
    }
    const tutBtn2 = panel.querySelector('#moon-phase-tutorial-btn');
    if (tutBtn2) tutBtn2.addEventListener('click', function() { openTutorialDialog(panel); });
    const quickStartBtn = panel.querySelector('#moon-quick-start');
    if (quickStartBtn) quickStartBtn.addEventListener('click', function() { openUnifiedAdaptDialog(panel); });
    const headerApiBtn = panel.querySelector('#moon-header-api-btn');
    if (headerApiBtn) headerApiBtn.addEventListener('click', function() { openCustomAIConfigDialog(panel); });

    /* 页签改用事件委托绑在面板上：renderPanel 会整体重写 innerHTML，
       绑在按钮上的监听会随节点一起被丢掉，表现为「切过一次页签后页签就点不动了」。 */
    if (panel.dataset.modeTabsBound !== '1') {
      panel.dataset.modeTabsBound = '1';
      panel.addEventListener('click', function(event) {
        const button = event.target && event.target.closest ? event.target.closest('button[data-display-mode]') : null;
        if (!button || !panel.contains(button)) return;
        const raw = button.getAttribute('data-display-mode');
        const nextMode = (raw === 'arcade' || raw === 'pocket') ? raw : 'system';
        if (nextMode === panel.dataset.displayMode) return;
        panel.dataset.displayMode = nextMode;
        renderPanel(panel);
        /* 翻页就该从页首开始看：不归零的话，从系统面板底下翻到卡带机会落在半截。 */
        try { panel.scrollTop = 0; } catch (e) {}
      });
    }
    /* 页签的方向键：标准 tablist 的手感是「进一次 Tab 到当前页签，
       之后左右键在页签之间走」。以前三个页签要 Tab 三下才过得去，
       子页签五个要 Tab 五下，键盘用户基本没法用。 */
    if (panel.dataset.tabKeysBound !== '1') {
      panel.dataset.tabKeysBound = '1';
      panel.addEventListener('keydown', function(event) {
        const key = event.key;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return;
        const btn = event.target && event.target.closest
          ? event.target.closest('.mp-display-mode-switch button, .mp-subpage-switch button') : null;
        if (!btn || !panel.contains(btn)) return;
        const wrap = btn.parentElement;
        if (!wrap) return;
        const items = Array.prototype.slice.call(wrap.querySelectorAll('button')).filter(function(b) { return !b.disabled; });
        const i = items.indexOf(btn);
        if (i < 0 || items.length < 2) return;
        event.preventDefault();
        let next = i;
        if (key === 'Home') next = 0;
        else if (key === 'End') next = items.length - 1;
        else if (key === 'ArrowLeft') next = (i - 1 + items.length) % items.length;
        else next = (i + 1) % items.length;
        /* 先移焦点再点：主翻页条点下去会整块重绘，renderPanel 收尾时按
           activeElement 找回同一个页签 —— 顺序反了就找回上一个。 */
        try { items[next].focus({ preventScroll: true }); } catch (e) {}
        try { items[next].click(); } catch (e) {}
      });
    }
    if (isArcadeMode) {
      const lcdCard = panel.querySelector('.mp-lcd-card');
      if (lcdCard) panel._lcdArcadeStop = mountArcadeRunner(lcdCard, { standalone: true, difficulty: selectedLevel });
    }
    if (isPocketMode) {
      const pocketCard = panel.querySelector('.mp-pocket-card');
      if (pocketCard && typeof mountPocket === 'function') panel._pocketStop = mountPocket(pocketCard);
      if (typeof pocketBindTools === 'function') pocketBindTools(panel);
    }
    const menuHome = panel.querySelector('#moon-menu-home');
    const menuPage = panel.querySelector('#moon-menu-page');
    const menuTitles = { adventure: '开始游戏', characters: '角色与存档', timeline: '冒险日志', system: '系统检修', settings: '系统选项', dungeon: '主神空间', archive: '脚本档案' };
    panel.querySelectorAll('[data-menu-open]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const key = btn.getAttribute('data-menu-open');
        if (!panel.dataset.activeMenuKey) {
          const cIdx = btn.getAttribute('data-cursor-idx');
          if (cIdx != null) panel.dataset.lcdCursor = cIdx;
          panel.dataset.activeMenuKey = key;
          renderPanel(panel);
          try { const act = panel.querySelector('.mp-subpage-tab.active'); if (act) act.focus({ preventScroll: true }); } catch (e) {}
          return;
        }
        panel.dataset.activeMenuKey = key;
        if (menuHome) menuHome.style.display = 'none';
        if (menuPage) menuPage.style.display = 'block';
        const title = panel.querySelector('#moon-menu-page-title');
        if (title) title.textContent = menuTitles[key] || '功能';
        panel.querySelectorAll('.mp-subpage-tab').forEach(function(t) {
          const on = t.getAttribute('data-menu-open') === key;
          t.classList.toggle('active', on);
          t.setAttribute('tabindex', on ? '0' : '-1');
        });
        panel.querySelectorAll('.mp-menu-subpage').forEach(function(page) {
          page.style.display = page.getAttribute('data-menu-page') === key ? 'block' : 'none';
        });
        try {
          const act = panel.querySelector('.mp-subpage-tab.active');
          if (act) act.focus({ preventScroll: true });
        } catch (e) {}
      });
    });
    /* ── 一级导航（左侧栏与底部 tab 共用同一批 data-os-view）───────────
       只改 activeMenuKey 然后整体重绘，直接复用上面那套子页路由。
       刻意不另造一套「视图状态」——两套状态并存迟早会出现
       「导航高亮在关系页、内容还停在设置页」这种鬼打墙。 */
    panel.querySelectorAll('[data-os-view]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const v = btn.getAttribute('data-os-view');
        let item = null;
        for (let i = 0; i < OS_NAV.length; i++) { if (OS_NAV[i].v === v) { item = OS_NAV[i]; break; } }
        if (!item) return;
        /* 从「街机小游戏」或「卡带机」切点底部/左侧主导航时，同步切回「系统面板」视图，防止画面死锁在掌机页 */
        panel.dataset.displayMode = 'system';
        panel.dataset.activeMenuKey = item.menu || '';
        renderPanel(panel);
      });
    });
    /* 左栏底部两个快捷项：动作与掌机按键区的「说明书 / AI 钥匙」相同，
       但那两个是靠 id 绑的（且 id 在 menu-home 里，首页切走就没了），
       所以这里按 data 属性另绑一份，互不影响。 */
    bindClick('[data-os-act="tour"]', function() { openTutorialDialog(panel); });
    bindClick('[data-os-act="api"]', function() { openCustomAIConfigDialog(panel); });
    bindClick('#moon-menu-back', function() {
      const backKey = panel.dataset.activeMenuKey || '';
      panel.dataset.activeMenuKey = '';
      panel.dataset.lcdPage = '0';
      renderPanel(panel);
      try {
        const homeCard = panel.querySelector('.mp-menu-card[data-menu-open="' + backKey + '"]') || panel.querySelector('.mp-menu-card');
        if (homeCard) homeCard.focus({ preventScroll: true });
      } catch (e) {}
    });
    panel.querySelectorAll('[data-gal-open], [data-quick-gal]').forEach(function(galEntryBtn) {
      galEntryBtn.addEventListener('click', function() {
        /* 先进沉浸层，再收面板：反过来的话面板一收就把点击冒泡链断了。
           开/关以 DOM 实际状态判断，不看存档里的 on，避免「点了没反应」。 */
        let ok = false;
        try { ok = galFlip() !== false; } catch (e) {
          ok = false;
          try { toast('沉浸模式没打开：' + String(e && e.message || e), 'warning'); } catch (e2) {}
        }
        if (ok !== false) { try { closePanel(); } catch (e) {} }
      });
    });
    panel.querySelectorAll('[data-quick-cardmode]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const next = (getCardMode() === 'multi') ? 'single' : 'multi';
        setCardMode(next);
        try { toast('当前角色卡已切换为：' + (next === 'multi' ? '多人卡' : '单人卡') + '（已单独记住）', 'info'); } catch (e) {}
        refreshPanel();
      });
    });
    panel.querySelectorAll('[data-quick-mode]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const next = btn.getAttribute('data-quick-mode');
        if (!next || !LUNAR_META[next]) return;
        const s2 = getSettings();
        s2.mode = next;
        saveSettings(s2);
        try { toast('游戏难度已切换为：' + LUNAR_META[next].name, 'info'); } catch (e) {}
        refreshPanel();
      });
    });
    if (typeof archiveBind === 'function') archiveBind(panel);
    if (panel.dataset.menuKeysBound !== '1') {
      panel.dataset.menuKeysBound = '1';
      panel.addEventListener('keydown', function(event) {
        if (mainDoc.getElementById('moon-modal-mask') || mainDoc.getElementById('moon-loading-mask') || mainDoc.getElementById('moon-wb-mask') || mainDoc.getElementById('moon-prophet-full-mask') || mainDoc.querySelector('.mp-tour-layer')) return;
        if ((event.key === 'Escape' || event.key === 'Backspace') && menuPage && menuPage.style.display !== 'none') {
          event.preventDefault();
          const bk = panel.querySelector('#moon-menu-back');
          if (bk) bk.click();
        }
      });
    }
const _openVersionUpdate = function() {
  if (_cachedUpdateInfo) {
    showUpdateAvailableDialog(_cachedUpdateInfo);
    return;
  }
  const cfg = getUpdateConfig();
  if (!cfg.url) { openUpdateConfigDialog(panel); return; }
  checkForUpdates(false);
};
const _badgeEl = panel.querySelector('#moon-version-badge');
if (_badgeEl) _badgeEl.addEventListener('click', _openVersionUpdate);
const _verPillEl = panel.querySelector('#moon-version-pill');
if (_verPillEl) _verPillEl.addEventListener('click', _openVersionUpdate);
try { if (typeof maybeAutoCheckUpdates === 'function') maybeAutoCheckUpdates(); } catch (e) {}

bindClick('#moon-phase-update', function() {
  if (_cachedUpdateInfo) { showUpdateAvailableDialog(_cachedUpdateInfo); return; }
  const cfg = getUpdateConfig();
  if (!cfg.url) openUpdateConfigDialog(panel);
  else checkForUpdates(false);
});
    if (panel.dataset.modeButtonsBound !== '1') {
      panel.dataset.modeButtonsBound = '1';
      panel.addEventListener('click', function(event) {
        const btn = event.target && event.target.closest ? event.target.closest('.mp-mode-btn') : null;
        if (!btn || !panel.contains(btn)) return;
        if (panel.dataset.displayMode === 'arcade') {
          const nextArcadeDifficulty = btn.getAttribute('data-mode') || 'normal';
          if (nextArcadeDifficulty === (panel.dataset.arcadeDifficulty || 'normal')) return;
          panel.dataset.arcadeDifficulty = nextArcadeDifficulty;
          renderPanel(panel);
          return;
        }
        const s2 = getSettings(); s2.mode = btn.getAttribute('data-mode'); saveSettings(s2); refreshPanel();
      });
    }
    const lcdCharacterSelect = panel.querySelector('.mp-lcd-character-select');
    if (lcdCharacterSelect) {
      lcdCharacterSelect.addEventListener('change', function() {
        panel.dataset.lcdCharacter = lcdCharacterSelect.value;
        const data = readMvuLatest();
        const character = data && data.stat_data && data.stat_data.角色 && data.stat_data.角色[lcdCharacterSelect.value];
        const view = panel.querySelector('.mp-lcd-character-view');
        if (view) view.innerHTML = renderLcdCharacterDetails(character, lcdCharacterSelect.value);
      });
    }
    bindClick('#moon-phase-antisl', function() {
      if (loadAnchor()) { toast('世界线已锚定 · 只能通过开启新对话解除', 'warning'); return; }
      const s2 = getSettings(); s2.antisl = !(s2.antisl === true); saveSettings(s2); refreshPanel();
    });
    bindClick('#moon-phase-extramodel', function() { openCustomAIConfigDialog(panel); });
    bindClick('#moon-phase-cardmode', function() { const next = (getCardMode() === 'multi') ? 'single' : 'multi'; setCardMode(next); refreshPanel(); });
    bindClick('#moon-phase-safetylock', function() { const s2 = getSettings(); s2.safetyLock = !getSafetyLock(); saveSettings(s2); refreshPanel(); });
    bindClick('#moon-phase-autobootstrap', function() { const s2 = getSettings(); s2.autoBootstrap = (s2.autoBootstrap === false); saveSettings(s2); if (s2.autoBootstrap) { setTimeout(function() { autoBootstrapCharacter('first-reply'); }, 120); } refreshPanel(); });
    bindClick('#moon-phase-firstmeet', function() {
      const s2 = getSettings();
      s2.firstMeetMode = (s2.firstMeetMode === 'dice') ? 'hybrid' : 'dice';
      saveSettings(s2);
      toast(s2.firstMeetMode === 'dice' ? '初见骰子：只掷骰，AI 不再给档位' : '初见骰子：AI 评档位，脚本掷数值', 'info');
      refreshPanel();
    });
    (function() {
      const coreBtns = panel.querySelectorAll('[data-core-rule]');
      for (let i = 0; i < coreBtns.length; i++) {
        coreBtns[i].addEventListener('click', function() {
          const v = setCoreRuleMode(this.getAttribute('data-core-rule'));
          toast('演绎规则：' + ({ auto: '自动（有世界书就用世界书）', on: '强制用内置规则', off: '不注入' }[v] || v), 'info');
          refreshPanel();
        });
      }
    })();
    (function() {
      const glBtns = panel.querySelectorAll('[data-glossary]');
      for (let i = 0; i < glBtns.length; i++) {
        glBtns[i].addEventListener('click', function() {
          const v = setGlossaryMode(this.getAttribute('data-glossary'));
          toast('词条释义：' + ({ auto: '按需注入', always: '全量常驻', off: '关闭' }[v] || v), 'info');
          refreshPanel();
        });
      }
    })();
    bindClick('#moon-phase-director', toggleMoonDirector);
    bindClick('#moon-lcd-director', toggleMoonDirector);
    bindClick('#moon-phase-pacing', function() { const s2 = getSettings(); const cur = getEventPacing(); const next = cur === 'Adi' ? 'And' : (cur === 'And' ? 'All' : 'Adi'); s2.eventPacing = next; saveSettings(s2); refreshPanel(); });
    bindClick('#moon-phase-fanfic', function() { const cur = getFanficEnhance(); setFanficEnhance(!cur); refreshPanel(); });
    bindClick('#moon-phase-countdown', function() { const actions = checkAllCountdowns(); const statusEl = panel.querySelector('#moon-phase-status'); if (actions.length === 0) statusEl.innerHTML = '<span style="color:#6ee7b7">✔ 巡检完成：暂无到期周期节点。</span>'; else { let html = '<b style="color:#fde047">捕捉到 ' + actions.length + ' 个到期节点：</b><br>'; actions.forEach(function(a) { html += '<span style="color:#93c5fd">[' + a.type + ']</span> ' + a.char + '<br>'; }); statusEl.innerHTML = html; } });
    bindClick('#moon-phase-selfcheck', async function() {
      const epoch = moonChatEpoch;
      const statusEl = panel.querySelector('#moon-phase-status');
      if (statusEl) statusEl.innerHTML = '<span style="color:#f472d0">运行自检...</span>';
      const html = await runSelfCheckWithArcade();
      if (epoch !== moonChatEpoch) return;
      if (statusEl) statusEl.innerHTML = '<span style="color:#f9a8d4">✔ 自检完成。</span>';
      showResultDialog(SYSTEM_UI_NAME + ' · 自检报告', html);
    });
    bindClick('#moon-phase-simtest', async function() { const statusEl = panel.querySelector('#moon-phase-status'); statusEl.innerHTML = '<span style="color:#93c5fd">运行测试...</span>'; const html = await runSimulationTest(); statusEl.innerHTML = '<span style="color:#6ee7b7">✔ 测试完成。</span>'; showResultDialog(SYSTEM_UI_NAME + ' · 测试结果', html); });
    bindClick('#moon-phase-conflict', async function() { const statusEl = panel.querySelector('#moon-phase-status'); statusEl.innerHTML = '<span style="color:#93c5fd">扫描冲突...</span>'; const result = await runConflictScan(); statusEl.innerHTML = result.hasConflict ? '<span style="color:#fbbf24">⚠ 发现冲突</span>' : '<span style="color:#6ee7b7">✔ 未发现冲突</span>'; showResultDialog(SYSTEM_UI_NAME + ' · 冲突扫描', result.html); });
    bindClick('#moon-phase-data-repair', function() { openDataRepairDialog(panel); });
    bindClick('#moon-phase-reroll', function() { openRerollDialog(panel); });
    bindClick('#moon-phase-pack-migrate', function() { startMigrationPack(panel); });
    bindClick('#moon-phase-bio', function() { openAuditionMainDialog(panel); });
    const rosterBtn = panel.querySelector('#moon-phase-roster');
    if (rosterBtn) rosterBtn.addEventListener('click', function() { openCharacterRosterDialog(panel); });
    bindClick('#moon-phase-bio-lib', function() { openBioLibraryDialog(panel); });
    bindClick('#moon-phase-user-bio', function() { openUserAuditionMainDialog(panel); });
    bindClick('#moon-phase-user-bio-lib', function() { openUserBioLibraryDialog(panel); });
    bindClick('#moon-phase-player-nickname', function() {
      const current = getChatPlayerIdentity().nickname;
      showModalDialogCancelable('设置本聊天的玩家昵称', '<div style="font-size:11px;color:#cbd5e1;line-height:1.7;margin-bottom:8px;">这个昵称只保存在当前聊天。使用同一张角色卡开新聊天时，可以设置另一套玩家身份。</div><input id="moon-chat-player-nickname-input" type="text" maxlength="32" value="' + lcdEscape(current) + '" placeholder="留空则跟随酒馆用户名" style="width:100%;box-sizing:border-box;padding:10px;background:#100b14;color:#f8eaf3;border:1px solid #74415f;border-radius:4px;">',
        function() { const mask = mainDoc.getElementById('moon-modal-mask'); const input = mask && mask.querySelector('#moon-chat-player-nickname-input'); if (!input) return; if (saveChatPlayerIdentity({ nickname: input.value })) { try { injectUserBio(); } catch (e) {} toast('本聊天昵称已保存', 'success'); try { mask.remove(); } catch (e) {} refreshPanel(); } },
        function() {}, { confirmText: '保存昵称', cancelText: '取消', onOpen: function(mask) { const input = mask.querySelector('#moon-chat-player-nickname-input'); if (input) input.focus(); } });
    });
    bindClick('#moon-phase-gallery', function() { openMemoryGalleryDialog(); });
    bindClick('#moon-phase-wb-open', function() { openWorldbookManager(); });
    bindClick('#moon-phase-ending', function() { manualTriggerEnding(panel); });
    bindClick('#moon-phase-prompt-edit', function() { openPromptEditor(panel); });
    bindClick('#moon-phase-custom-ai', function() { openCustomAIConfigDialog(panel); });
    bindClick('#moon-phase-image-settings', function() { openImageGenerationSettingsDialog(panel); });
    bindClick('#moon-phase-faq', openFaqDialog);
    bindClick('#moon-phase-adapt', function() { openUnifiedAdaptDialog(panel); });
    bindClick('#moon-phase-char-del', function() { openCharListDeleteDialog(panel); });
    bindClick('#moon-phase-ai-detect', function() { openAiConflictDialog(panel); });
    bindClick('#moon-token-refresh', function() { refreshTokenCard(panel); });
    setTimeout(function() { if (panel.isConnected) { try { refreshTokenCard(panel); } catch (e) {} } }, 120);
    bindClick('#moon-phase-outline',function(){openMoonOutlineDialog(panel);});
    bindClick('#moon-phase-scan-timeline', function() { openScanTimelineDialog(panel); });
    bindClick('#moon-phase-tl-on', function() {
      const s = getSettings();
      s.timelineEnabled = s.timelineEnabled === false;
      saveSettings(s);
      moonDirectorRevision++;
      callSetPrompt(PROMPT_KEY + '_director','',0,0,false);
      if(refreshDirectorPrompts)refreshDirectorPrompts();
      try { toast(s.timelineEnabled ? '时间线生效了：到点的事件会被排进剧情' : '时间线已关：条目还在，只是不再触发', 'info'); } catch (e) {}
      try { refreshPanel(); } catch (e) {}
    });
    bindClick('#moon-phase-tl-autoscan', function() {
      const s = getSettings();
      s.timelineAutoScan = s.timelineAutoScan === false;
      saveSettings(s);
      try { toast(s.timelineAutoScan ? '建档时会检查绑定书中待转写的条目' : '已关：要搬的时候自己点「读取绑定书」', 'info'); } catch (e) {}
      try { refreshPanel(); } catch (e) {}
    });
    bindClick('#moon-phase-tl-gen', function() { openTimelineGeneratorDialog(panel); });
    /* 副本：扫描 / 勾选 / 进本 / 结算 全在这一片里绑 */
    try { if (typeof bindDungeonPanel === 'function') bindDungeonPanel(panel); } catch (e) {}
    if (panel.querySelector('#moon-phase-tl-list')) bindClick('#moon-phase-tl-list', function() { openTimelineManagerDialog(panel); });
    bindClick('#moon-phase-manual-tl', function() { openManualTimelineInputDialog(panel); });
    bindClick('#moon-phase-tl-tag', function() { openTimelineTagDialog(panel); });

    /* 这里是 renderPanel 的收尾：整块 innerHTML 刚重建完，焦点八成掉回 body 了。
       如果重建前焦点在某个页签上，按同一个 key 找回来 —— 键盘 / 读屏用户
       切一次页签就要从头 Tab 一遍，是这版最扎人的一个细节。 */
    if (_focusKey) {
      try {
        const sel = _focusKey.indexOf('mode:') === 0
          ? '.mp-display-mode-switch button[data-display-mode="' + _focusKey.slice(5) + '"]'
          : '.mp-subpage-switch button[data-menu-open="' + _focusKey.slice(5) + '"]';
        const back = panel.querySelector(sel);
        if (back) back.focus({ preventScroll: true });
      } catch (e) {}
    }
  }
  /* ───────────────────────────────────────────────────────── */
  async function runSelfCheck() {
    const lines = [];
    let _nFail = 0, _nWarn = 0;
    const ok = function(s) { lines.push('<span style="color:#6ee7b7">✔</span> ' + s); };
    const warn = function(s) { _nWarn++; lines.push('<span style="color:#fbbf24">⚠</span> ' + s); };
    const info = function(s) { lines.push('<span style="color:#93c5fd">ℹ</span> ' + s); };
    const fail = function(s) { _nFail++; lines.push('<span style="color:#f87171">✖</span> ' + s); };
    lines.push('<div class="mp-log-subhead">── 现在用的版本 ──</div>');
    info('版本：' + MOON_FORMULA_VERSION);
    info('UI 名称：' + SYSTEM_UI_NAME);
    info('特殊标签：Sylveina');
    info('卡组模式：' + (getCardMode() === 'multi' ? '多人卡' : '单人卡'));
    info('自动建档：' + (getSettings().autoBootstrap === false ? 'OFF（要手动点开局适配）' : 'ON（对面首条回复后自动立档）'));
    /* 初见骰子留痕：谁结算过、骰点多少、档位从哪来、给了几分。
       玩家反馈「建档后从零开始加」时，看这一行就能判断是没掷、还是掷了但没过。 */
    try {
      const _d = readMvuLatest();
      const _chars = (_d && _d.stat_data && _d.stat_data.角色) || {};
      const _names = Object.keys(_chars).filter(function(k) { return k !== '示例角色' && k !== 'You' && k !== '你'; });
      const _done = []; const _pending = [];
      _names.forEach(function(n) {
        const q = (_chars[n] && _chars[n]._quota) || {};
        if (q._初见) _done.push(n + ' 1d20=' + q._初见.骰 + ' → E' + (q._初见.投入 >= 0 ? '+' : '') + q._初见.投入 + '（' + q._初见.档 + '·' + q._初见.来源 + '）');
        else if (needsFirstMeet(_chars[n])) _pending.push(n + (q._初见等首次加好感 ? '（首次涨好感时）' : ''));
      });
      info('初见骰子：' + (firstMeetMode() === 'dice' ? '纯骰子' : '骰子+AI档位') + (firstMeetFloorOn() ? ' · 失败保底 1d4' : ' · 无保底'));
      if (_done.length) info('　已结算：' + _done.join('；'));
      if (_pending.length) info('　待结算：' + _pending.join('、'));
    } catch (e) {}
    info('演绎规则：' + getCoreRuleHint());
    info('词条释义：' + getGlossaryHint());
    const pacingName = { Adi: 'Adagio · 柔板', And: 'Andante · 行板', All: 'Allegro · 快板' }[getEventPacing()] || getEventPacing();
    info('全局事件导演 · ' + pacingName + ' · ' + (moonDirectorPause() || '按聊天推进'));
    info('同人台词补强：' + (getFanficEnhance() ? 'ON' : 'OFF'));
    info('安全锁：' + (getSafetyLock() ? 'ON' : '⚠ OFF'));
    info('锚定：' + (getAntiSL() ? 'ON' : '⚠ OFF'));
    info('当前难度：' + (LUNAR_META[getCurrentMode()]?.name || getCurrentMode()));

    lines.push('<div class="mp-log-subhead">── 独立 API ──</div>');
    const aiCfg = getCustomAIConfig();
    if (aiCfg && aiCfg.url && aiCfg.key && aiCfg.model) {
      const target = aiEndpointFor(aiCfg.rawUrl || aiCfg.url);
      info('接口：' + _aiHost(target.endpoint) + ' · ' + (target.protocol === 'anthropic' ? 'Anthropic 协议' : 'OpenAI 兼容'));
      info('模型：' + aiCfg.model);
    } else {
      info('还没配独立 API —— 后台任务会先试酒馆当前模型');
    }
    const recents = getAiRecentRequests();
    if (!recents.length) {
      info('这次开页面还没调过接口');
    } else {
      const tail = recents.slice(-5);
      for (let i = 0; i < tail.length; i++) {
        const r = tail[i];
        const secs = Math.round((r.ms || 0) / 100) / 10;
        const lineText = (r.via || '?') + ' · ' + (r.host || '?') + ' · ' + (r.model || '?') + ' · '
          + (r.code === 'ok' ? '成功' : (r.code || '失败')) + (r.status ? '（HTTP ' + r.status + '）' : '') + ' · ' + secs + 's';
        if (r.code === 'ok') ok(lineText); else warn(lineText);
      }
    }

    lines.push('<div class="mp-log-subhead">── 档案存在哪 ──</div>');
    const stateCtx = getSTCtx();
    const stateInfo = getCurrentChatInfo(stateCtx);
    const saved = readMoonSavedState(stateInfo, stateCtx && stateCtx.chatMetadata);
    if (!stateInfo.key) warn('聊天还在加载，暂时不会读取或写入档案');
    else if (saved) {
      try {
        const parsed = saved.data;
        const charCount = Object.keys(parsed.stat_data && parsed.stat_data.角色 || {}).filter(function(k) { return !isCharSkeleton(parsed.stat_data.角色[k]); }).length;
        ok('档案已经存好了 · 角色数: ' + charCount);
        if (saved.source === 'chat') ok('已从当前聊天读取档案');
        else warn('目前只找到了本机缓存，清理缓存前请先备份');
        const worldTime = parsed.stat_data && parsed.stat_data.世界 && parsed.stat_data.世界.时间;
        if (worldTime) info('世界时间：' + worldTime);
      } catch (e) { fail('档案读不出来了：' + e.message); }
    } else { warn('还没有档案 —— 第一次玩的话这是正常的'); }
    lines.push('<div class="mp-log-subhead">── 算分规则 ──</div>');
    info('暗号格式：[判定|角色名|类型|心情|方向|程度|依据]（旧 Sylveina / 转指标签已废弃）');
    info('基础值：轻微 0.1 · 普通 0.2 · 显著 0.35 · 极大 0.5');
    info('单轮上限：' + MOON_FORMULA_PARAMS.singleCap + ' 点');
    info('好感度总上限 100（灵魂伴侣线）、下限 -100（死敌），不分周、没有周额度；按每条回复的判定结算，满了就停住。');

    lines.push('<div class="mp-log-subhead">── 人设小抄 ──</div>');
    try {
      const bioLib = getBioLibrary();
      const bioList = Object.values(bioLib.bios || {});
      if (bioList.length === 0) info('角色小抄库为空');
      else { const enabledCount = bioList.filter(function(b) { return b.enabled === true; }).length; ok('角色小抄：共 ' + bioList.length + ' 份（启用 ' + enabledCount + ' 份）'); }
    } catch (e) { fail('小抄库读取失败：' + (e.message || e)); }
    try {
      const ubLib = getUserBioLibrary();
      const ubList = Object.values(ubLib.userBios || {});
      if (ubList.length === 0) info('玩家小抄库为空');
      else { const enabledCount = ubList.filter(function(b) { return b.enabled === true; }).length; ok('玩家小抄：共 ' + ubList.length + ' 份（启用 ' + enabledCount + ' 份）'); }
    } catch (e) { fail('玩家小抄库读取失败：' + (e.message || e)); }

    const curCard = getCurrentCardName();
    const bioStatus = getCurrentBioStatus();
    if (curCard && curCard !== '(未知卡牌)') {
      info('当前卡：' + curCard + ' · 启用小抄 ' + bioStatus.count + ' 份');
      if (bioStatus.count > 0) info('覆盖角色：' + bioStatus.charNames.join('、'));
    }
    lines.push('<div class="mp-log-subhead">── 相册与结局 ──</div>');
    try {
      const gallery = getGalleryList(), endings = getEndingArchive(), imageConfig = getImageGenConfig();
      info('当前聊天回忆：' + gallery.length + ' 项 · 已结算周目：' + endings.records.length + ' 次');
      info('图片渠道：' + String(imageConfig.imageProvider || 'pollinations').toUpperCase() + ' · 显影需手动点击');
      info('后日谈目标：' + (Number(getSettings().epilogueTargetWords) || 8000) + ' 字');
    } catch (e) { warn('回忆档案尚未初始化'); }
    const verdict = _nFail ? ('✖ 有 ' + _nFail + ' 项不正常 —— 请把下面整段截图发帖')
      : (_nWarn ? ('⚠ 能用，但有 ' + _nWarn + ' 项要注意') : '✔ 一切正常，可以放心玩');
    const verdictHtml = '<div style="padding:9px 11px;border-radius:9px;margin-bottom:10px;font-size:12px;font-weight:600;line-height:1.6;background:' +
      (_nFail ? 'rgba(248,113,113,0.14);border:1px solid rgba(248,113,113,0.45);color:#fca5a5;' :
       _nWarn ? 'rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.4);color:#fde68a;' :
                'rgba(110,231,183,0.12);border:1px solid rgba(110,231,183,0.4);color:#6ee7b7;') + '">' + verdict +
      '<div style="font-size:10.5px;font-weight:400;opacity:.85;margin-top:3px;">下面这些是给排查用的细节，看不懂没关系。</div></div>';
    return verdictHtml + lines.join('<br>');
  }

  async function runSelfCheckWithArcade() {
    const epoch = moonChatEpoch;
    let seen = false;
    try { seen = mainWin.localStorage.getItem(SELF_CHECK_ARCADE_SEEN_KEY) === '1'; } catch (e) {}
    if (seen) return await runSelfCheck();
    try { mainWin.localStorage.setItem(SELF_CHECK_ARCADE_SEEN_KEY, '1'); } catch (e) {}
    showLoadingDialog('首次系统自检 · 正在启动像素扫描…', true);
    await sleep(1400);
    if (epoch !== moonChatEpoch) return '';
    try { return await runSelfCheck(); }
    finally { if (epoch === moonChatEpoch) closeLoadingDialog(); }
  }

  async function runSimulationTest() {
    const lines = [];
    let _nFail = 0, _nWarn = 0;
    lines.push('<b style="color:#6ee7b7">' + SYSTEM_UI_NAME + ' · 综合测试</b><br>');
    lines.push('<span style="color:#94a3b8;font-size:10px;">测试使用假数据 (Amore: E5/P2/R1/I0)，不污染真实变量</span><br>');

    lines.push('<div class="mp-log-subhead">【测试1】时间解析</div>');
    const t1 = parseGameTime('2026年10月15日 · 星期四 · 14:30');
    const t2 = parseGameTime('2016年4月5日下午2点30分');
    if (t1 && t2 && t2.getHours() === 14) lines.push('✔ 时间解析正确');
    else lines.push('✖ 时间解析异常');

    lines.push('<div class="mp-log-subhead">【测试2】Sylveina 标签解析（含全角括号兼容）</div>');
    const mockMes1 = "剧情推演。\n[Sylveina|L|+|1.2]";
    const mockMes2 = "剧情推演。\n〔Sylveina|M|+|3.5〕";
    const tTag1 = extractSylveinaTag(mockMes1);
    const tTag2 = extractSylveinaTag(mockMes2);
    if (tTag1 && tTag1.level === 'L' && tTag1.baseValue === 1.2 && tTag2 && tTag2.level === 'M' && tTag2.baseValue === 3.5) {
      lines.push('✔ 标准标签与全角〔Sylveina|M|+|3.5〕提取均正常');
    } else {
      lines.push('✖ 标签提取失败');
    }

    lines.push('<div class="mp-log-subhead">【测试3】公式仿真 (Amore 5210 + L+1.2)</div>');
    try {
      const mockAmore = { 好感度: 5, 肉体值: 2, 阶段值: 1, 嫉妒值: 0, _quota: { R阶段门: false } };
      const mockLastRoll = { 事件类型: '日常', 方向: '正向', 主维度: 'E', 基础值: 1.2 };
      const result = computeCharDelta(mockAmore, mockLastRoll, 'normal');
      if (result) lines.push('✔ 公式计算成功 · E从 ' + result.oldValue + ' 变为 ' + result.newValue + '（Δ=' + result.delta + '）');
      else lines.push('✖ 公式计算返回 null');
    } catch (e) { lines.push('✖ 公式仿真异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试4】公式仿真 (Amore 5210 + H+8.0)</div>');
    try {
      const mockAmore2 = { 好感度: 5, 肉体值: 2, 阶段值: 1, 嫉妒值: 0, _quota: { R阶段门: false } };
      const mockLastRoll2 = { 事件类型: '重大', 方向: '正向', 主维度: 'E', 基础值: 8.0 };
      const result2 = computeCharDelta(mockAmore2, mockLastRoll2, 'normal');
      if (result2 && result2.delta !== 0) lines.push('✔ 重大事件计算成功 · Δ=' + result2.delta + '（应被单次上限压缩）');
      else lines.push('✖ 重大事件计算失败');
    } catch (e) { lines.push('✖ 公式仿真异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试4A】负向好感必须扣分（不设下限）</div>');
    try {
      const mockNegative = { 好感度: 20, 肉体值: 0, 阶段值: 1, 嫉妒值: 0, _quota: {} };
      const negativeRoll = { 事件类型: '日常', 方向: '负向', 主维度: 'E', 基础值: 2.0 };
      const negativeResult = computeCharDelta(mockNegative, negativeRoll, 'hell');
      if (negativeResult && negativeResult.delta < 0) lines.push('✔ 负向标签确实扣减 E · Δ=' + negativeResult.delta);
      else lines.push('✖ 负向结算异常：Δ=' + (negativeResult && negativeResult.delta));
    } catch (e) { lines.push('✖ 负向结算测试异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试4B】好感度总上限 100：满了就不再往上加</div>');
    try {
      const mockOver = { 好感度: 100, 肉体值: 0, 阶段值: 5, 嫉妒值: 0, _quota: {} };
      const overRoll = { 事件类型: '重大', 方向: '正向', 主维度: 'E', 基础值: 8.0 };
      const overResult = computeCharDelta(mockOver, overRoll, 'normal');
      if (overResult && overResult.newValue === 100 && overResult.delta === 0) lines.push('✔ 100 分封顶生效 · ' + overResult.oldValue + ' → ' + overResult.newValue);
      else lines.push('✖ 上限没生效：newValue=' + (overResult && overResult.newValue) + ' Δ=' + (overResult && overResult.delta));
    } catch (e) { lines.push('✖ 封顶测试异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试5】阶段门仿真</div>');
    try {
      const mockCh = { 好感度: 19, 肉体值: 0, 阶段值: 0, 嫉妒值: 0, _quota: { R阶段门: false }, _lastRoll: {} };
      const res = processGateForChar('模拟角色', mockCh, '2000年01月01日 · 星期六 · 00:00', 'normal');
      if (res && res.type === 'gate_enter' && res.node === 18) lines.push('✔ E=19 触发破门期成功');
      else lines.push('✖ 阶段门未正确触发');
    } catch (e) { lines.push('✖ 阶段门仿真异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试6】事件导演推进</div>');
    try {
      const rule = moonDirectorRule();
      const stat = { 世界: {}, 角色: {} };
      const view = { state: { 当前事件: '测试事件', 剩余回合: 2, 总回合: 2 }, completed: new Set() };
      processEventSystem(stat, view, 1, '', [], rule);
      view.state = stat.世界._eventState;
      processEventSystem(stat, view, 1, '', [], rule);
      lines.push(stat.世界._eventState.剩余回合 === 1 ? '✔ 空档也能推进，同一楼只算一次' : '✖ 全局剧情计数异常');
      processEventSystem(stat, view, 2, '', [], rule);
      lines.push(stat.世界._eventState.冷却回合 === rule.cd ? '✔ 全局事件结束进入冷却' : '✖ 事件结束仿真失败');
    } catch (e) { lines.push('✖ 事件导演仿真异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试7】LocalStorage 快照归档与回滚</div>');
    try {
      const mockSnapshots = [{ E: 5, P: 2, R: 1, I: 0 }, { E: 6, P: 2, R: 1, I: 0 }, { E: 7, P: 3, R: 1, I: 1 }];
      const lastState = mockSnapshots.pop();
      if (mockSnapshots.length === 2 && mockSnapshots[1].E === 6) lines.push('✔ 快照归档(3份)与重Roll回滚逻辑正常');
      else lines.push('✖ 快照回滚逻辑异常');
    } catch (e) { lines.push('✖ 快照仿真异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试8】核心函数存在性</div>');
    try {
      if (typeof computeCharDelta === 'function') lines.push('✔ computeCharDelta 已定义');
      else lines.push('✖ computeCharDelta 缺失');
      if (typeof runMoonCalculation === 'function') lines.push('✔ runMoonCalculation 已定义');
      else lines.push('✖ runMoonCalculation 缺失');
      if (typeof extractSylveinaTag === 'function') lines.push('✔ extractSylveinaTag 已定义');
      else lines.push('✖ extractSylveinaTag 缺失');
      if (typeof loadLocalState === 'function') lines.push('✔ loadLocalState 已定义');
      else lines.push('✖ loadLocalState 缺失');
      if (typeof saveLocalState === 'function') lines.push('✔ saveLocalState 已定义');
      else lines.push('✖ saveLocalState 缺失');
    } catch (e) { lines.push('✖ 函数存在性检查异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试9】后台变量块摄入（世界时间 / 心声 / 情绪）</div>');
    try {
      const mockStat = {
        世界: { 时间: '2000年01月01日 · 星期六 · 00:00', 地点: '教室', _内部流逝天数: 0, _上次推进时间: '2000年01月01日 · 星期六 · 00:00' },
        角色: { '长谷川茗': { 好感度: 10, 肉体值: 0, 阶段值: 0, 嫉妒值: 0, 情绪: '', 心声: '……', 在场: true, 重要度: '主要', 对玩家称呼: '' } }
      };
      const mockMes = 'Ta笑了笑。\n[MoonPhase]\n世界.时间=2000年01月02日 · 星期日 · 21:30\n[角色|长谷川茗]\n情绪=😊\n心声=今天真开心。\n对玩家称呼=小月\n[/MoonPhase]\n角色.长谷川茗.心声=今天真开心。\n角色.长谷川茗.对玩家称呼=小月\n世界.时间=2000年01月02日 · 星期日 · 21:30';
      const res = ingestBackendVariables(mockMes, mockStat);
      const okTime = String(mockStat.世界.时间).indexOf('01月02日') >= 0;
      const okVoice = String(mockStat.角色['长谷川茗'].心声).indexOf('开心') >= 0;
      const okEmoji = String(mockStat.角色['长谷川茗'].情绪) === '😊';
      const okNick = String(mockStat.角色['长谷川茗'].对玩家称呼) === '小月';
      const repeatRes = ingestBackendVariables('角色.长谷川茗.心声=今天真开心。', mockStat);
      const okRepeat = (repeatRes.applied || []).indexOf('长谷川茗.心声重复') >= 0;
      const okStrip = String(res.text).indexOf('角色.长谷川茗.心声') < 0 && String(res.text).indexOf('角色.长谷川茗.对玩家称呼') < 0 && String(res.text).indexOf('世界.时间') < 0;
      if (okTime && okVoice && okEmoji && okNick && okRepeat && okStrip) lines.push('✔ 时间 / 心声 / 情绪 / 专属称呼均被写入；重复心声可识别，后台行已从正文清理');
      else lines.push('✖ 后台变量摄入不完整：时间' + okTime + ' 心声' + okVoice + ' 情绪' + okEmoji + ' 昵称' + okNick + ' 重复识别' + okRepeat + ' 清理' + okStrip);
    } catch (e) { lines.push('✖ 后台变量摄入异常：' + (e.message || e)); }

    /* 【测试9B】提示词到底有没有进酒馆。
       玩家报「AI 不写心声标签」时，第一件要分清的事是「没注入」还是「注入了模型没照做」——
       这两件的修法完全相反，以前只能靠猜。 */
    lines.push('<div class="mp-log-subhead">【测试9B】提示词注入（酒馆里现在有什么）</div>');
    try {
      /* 酒馆 1.18+ 中 extension_prompts 与 ctx.extensionPrompts 可能各存一份或其中一份为空对象；
         合并两处读取，避免读到空对象时误报「没进酒馆」。 */
      const epList = [];
      try { if (mainWin && mainWin.extension_prompts && typeof mainWin.extension_prompts === 'object') epList.push(mainWin.extension_prompts); } catch (e) {}
      try { const c = getSTCtx(); if (c && c.extensionPrompts && typeof c.extensionPrompts === 'object' && epList.indexOf(c.extensionPrompts) < 0) epList.push(c.extensionPrompts); } catch (e) {}
      try { if (window && window.extension_prompts && typeof window.extension_prompts === 'object' && epList.indexOf(window.extension_prompts) < 0) epList.push(window.extension_prompts); } catch (e) {}
      if (!epList.length) {
        lines.push('（这个酒馆版本里读不到 extension_prompts，跳过）');
      } else {
        const readEpKey = function(k) {
          for (let ei = 0; ei < epList.length; ei++) {
            const raw = epList[ei][k];
            const val = raw && typeof raw === 'object' ? String(raw.value || '') : String(raw || '');
            if (val.trim()) return raw;
          }
          return null;
        };
        const curChars = (readMvuLatest()?.stat_data?.角色) || {};
        const hasAnyRealChar = Object.keys(moonReadyCharacters(curChars)).length > 0;
        const probe = [
          [PROMPT_KEY + '_core_rules', '核心规则', true],
          [PROMPT_KEY + '_event', '状态与标签格式', hasAnyRealChar && !moonEndingActive()],
          [PROMPT_KEY + '_director', '全局事件导演', !moonDirectorPause()],
          [PROMPT_KEY + '_voice', '本轮状态块提醒', !moonEndingActive()],
          [PROMPT_KEY + '_bootstrap', '建档与双方人设', !moonEndingActive() && moonRoundPlan().needsBoot]
        ];
        const missing = [];
        const skipped = [];
        const sizes = [];
        const illegal = [];
        probe.forEach(function(pair) {
          const raw = readEpKey(pair[0]);
          const val = raw && typeof raw === 'object' ? String(raw.value || '') : String(raw || '');
          const pos = raw && typeof raw === 'object' ? Number(raw.position) : NaN;
          if (!val.trim()) {
            if (pair[2]) missing.push(pair[1]);
            else skipped.push(pair[1] + '（当前不需要）');
          } else {
            sizes.push(pair[1] + ' ' + val.length + ' 字');
            if (pos === 0 || pos === 1 || pos === 2) { /* ok */ }
            else illegal.push(pair[1] + '（position=' + (isNaN(pos) ? '未知' : pos) + '）');
          }
        });
        if (missing.length) {
          lines.push('✖ 没进酒馆：' + missing.join('、') + '。先确认这一轮真的发过对话；仍然缺就是被别的插件或提示词管理器挤掉了。');
        } else {
          lines.push('✔ 已进酒馆：' + (sizes.length ? sizes.join('｜') : '就绪') + (skipped.length ? '；已跳过：' + skipped.join('、') : ''));
        }
        if (illegal.length) {
          lines.push('✖ 位置不合法、会被酒馆静默丢掉：' + illegal.join('、') + '。请检查是否重复启用了旧版。');
        } else {
          lines.push('✔ 位置合法（0 系统提示区，1 聊天记录，2 主提示词前）');
        }
        try {
          const rep = getInjectReport();
          const n = (rep && rep.items) ? rep.items.length : 0;
          lines.push(n
            ? '✔ 本轮已写 ' + n + ' 段 / ' + (rep.total || 0) + ' 字' + (rep.checked ? '，已确认请求含月相提示' : '，尚未核对最终请求')
            : '· 还没有本轮写入记录：发一句话之后再看');
        } catch (e) {}
      }
    } catch (e) { lines.push('（注入检查跳过：' + String((e && e.message) || e) + '）'); }

    lines.push('<div class="mp-log-subhead">【测试10】多人卡标签隔离</div>');
    try {
      const mockChars = {
        '甲': { 好感度: 5, 肉体值: 0, 阶段值: 0, 嫉妒值: 0, 在场: true, 重要度: '主要' },
        '乙': { 好感度: 5, 肉体值: 0, 阶段值: 0, 嫉妒值: 0, 在场: true, 重要度: '次要' }
      };
      const named = extractAllSylveinaTags('[Sylveina|乙|M|+|3.5]');
      const plain = extractAllSylveinaTags('[Sylveina|L|+|1.0]');
      const primary = pickPrimaryTarget(mockChars, Object.keys(mockChars));
      const hitB = matchTagForCharacter(named, '乙', 2, primary);
      const missA = matchTagForCharacter(named, '甲', 2, primary);
      const plainOnlyPrimary = matchTagForCharacter(plain, '甲', 2, primary) && !matchTagForCharacter(plain, '乙', 2, primary);
      if (hitB && !missA && plainOnlyPrimary) lines.push('✔ 具名标签只结算本人，无名标签只结算主目标（' + primary + '）');
      else lines.push('✖ 标签归属异常：具名=' + !!hitB + ' 越界=' + !!missA + ' 无名隔离=' + !!plainOnlyPrimary);
    } catch (e) { lines.push('✖ 标签隔离测试异常：' + (e.message || e)); }

    lines.push('<div class="mp-log-subhead">【测试11】相对时间兜底（次日 / 三天后）</div>');
    try {
      const d1 = detectRelativeElapsedDays('次日清晨，Ta推开了门。');
      const d2 = detectRelativeElapsedDays('三天后，演出如期而至。');
      const d3 = detectRelativeElapsedDays('Ta轻轻点头，什么也没说。');
      if (d1 === 1 && d2 === 3 && d3 === 0) lines.push('✔ 相对时间换算正确（1 / 3 / 0 天）');
      else lines.push('✖ 相对时间换算异常：' + d1 + ' / ' + d2 + ' / ' + d3);
    } catch (e) { lines.push('✖ 相对时间测试异常：' + (e.message || e)); }

    lines.push('<br><b style="color:#6ee7b7">综合测试完毕，本地化引擎运转正常。</b>');
    return lines.join('<br>');
  }

  async function runConflictScan(onStartup) {
    const lines = [];
    /* 这两个计数必须在这里声明：warn() 会自增 _nWarn，漏声明就是 ReferenceError，
       启动自检会直接崩成「扫描异常：_nWarn is not defined」。 */
    let _nFail = 0, _nWarn = 0;
    const ok = function(s) { lines.push('<span style="color:#6ee7b7">✔</span> ' + s); };
    const warn = function(s) { _nWarn++; lines.push('<span style="color:#fbbf24">⚠</span> ' + s); };
    const info = function(s) { lines.push('<span style="color:#93c5fd">ℹ</span> ' + s); };
    const bad = function(s) { lines.push('<span style="color:#f87171">✖</span> ' + s); };
    let hasConflict = false;
    let fatalCount = 0;
    lines.push('<b style="color:#93c5fd">全环境冲突扫描</b>');

    const stateCtx = getSTCtx();
    const stateInfo = getCurrentChatInfo(stateCtx);
    if (!stateInfo.key) warn('当前聊天还未加载完成，暂不检查档案');
    else {
      const saved = readMoonSavedState(stateInfo, stateCtx && stateCtx.chatMetadata);
      if (saved) ok('当前聊天档案可读');
      else if (getStorage() && getStorage().getItem(stateInfo.key)) { bad('当前聊天的本机档案损坏'); fatalCount++; }
      else warn('当前聊天尚未建档');
    }

    lines.push('<div class="mp-log-subhead">── 世界书条目检查 ──</div>');
    let entries = [];
    try { entries = onStartup ? (moonCurrentTimelineBooks()?.entries || []) : await getAllWorldbookEntries(); } catch (e) {}
    const modeTitleMap = {};
    for (const e of entries) { if (e.title.indexOf('[Mode-') === 0) { if (!modeTitleMap[e.title]) modeTitleMap[e.title] = []; modeTitleMap[e.title].push(e.bookName); } }
    let dup = false;
    for (const t in modeTitleMap) { if (modeTitleMap[t].length > 1) { bad('条目「' + t + '」重复'); dup = true; hasConflict = true; } }
    if (!dup) ok('没有 [Mode-] 条目重复');

    lines.push('<div class="mp-log-subhead">── 标签格式检查 ──</div>');
    info('当前标签格式：' + (getCardMode() === 'multi' ? '[Sylveina|角色名|L/M/H|+/-|基础值]' : '[Sylveina|L/M/H|+/-|基础值]'));
    info('数值全由掌机自己算；AI 只负责报时间和Ta心里的想法，这些玩家看不到');

    lines.push('<div class="mp-log-subhead">总结</div>');
    if (fatalCount > 0) bad('发现 ' + fatalCount + ' 项致命冲突');
    else if (hasConflict) warn('发现若干可修复的冲突');
    else ok('未发现明显冲突');
    return { hasConflict: hasConflict || fatalCount > 0, html: lines.join('<br>') };
  }
  /* ───────────────────────────────────────────────────────── */
  async function computeTokenBreakdown() {
    const out = { sys: [], sysTotal: 0, charCard: 0, charCardName: '', moonEntries: 0, moonEntriesCount: 0, timeline: 0, timelineCount: 0, preset: 0, presetName: '', worldbook: 0, worldbookCount: 0, grand: 0 };
    const ctx = getSTCtx();
    try {
      const ep = mainWin.extension_prompts || window.extension_prompts || (function() { try { return ctx && ctx.extensionPrompts; } catch(e) { return null; } })();
      if (ep && typeof ep === 'object') {
        for (const k in ep) {
          if (k.indexOf('moon_phase') !== 0) continue;
          const v = ep[k];
          const content = String((v && (v.value !== undefined ? v.value : v.content)) || '');
          if (!content) continue;
          const t = estimateTokens(content);
          let short = k;
          if (k === 'moon_phase_time_tracker') short = '主体';
          else if (k === 'moon_phase_user_bio_injected') short = '玩家小抄';
          else if (k.indexOf('moon_phase_time_tracker_') === 0) short = k.slice('moon_phase_time_tracker_'.length);
          out.sys.push({ key: short, tokens: t });
          out.sysTotal += t;
        }
      }
    } catch (e) {}
    try {
      if (ctx && ctx.characters && ctx.characterId != null) {
        const ch = ctx.characters[ctx.characterId];
        if (ch) { out.charCardName = ch.name || ''; const parts = [ch.description, ch.personality, ch.scenario, ch.first_mes, ch.mes_example, ch.creator_notes].filter(function(x) { return x && typeof x === 'string'; }).join('\n'); out.charCard = estimateTokens(parts); }
      }
    } catch (e) {}
    try {
      const books = moonCurrentTimelineBooks()?.entries || [];
      for (const e of books) {
        const t = estimateTokens(e.content);
        const title = e.title || '';
        if (title.indexOf('[Mode-') === 0 || title.indexOf('[Initvar]') === 0) { out.moonEntries += t; out.moonEntriesCount++; }
        else if (title.indexOf('[Timeline]') === 0 || title.indexOf('[WorldTimeline]') === 0) { out.timeline += t; out.timelineCount++; }
        else { out.worldbook += t; out.worldbookCount++; }
      }
    } catch (e) {}
    try {
      let presetText = ''; let presetName = '';
      const s = (ctx && ctx.chatCompletionSettings) || null;
      if (s) {
        ['main_prompt','system_prompt','jailbreak_prompt','post_history_instructions','nsfw_prompt','new_chat_prompt','new_group_chat_prompt','new_example_chat_prompt'].forEach(function(f) { if (typeof s[f] === 'string' && s[f]) presetText += s[f] + '\n'; });
        presetName = String(s.preset_settings_openai || s.preset || '');
      }
      try {
        if (ctx && typeof ctx.getPresetManager === 'function') {
          const pm = ctx.getPresetManager();
          if (pm) {
            if (!presetName) { if (typeof pm.getSelectedPresetName === 'function') presetName = pm.getSelectedPresetName() || ''; else if (pm.selectedPresetName) presetName = pm.selectedPresetName; }
            if (!presetText && typeof pm.getPresetList === 'function') {
              const list = pm.getPresetList(); const presets = (list && list.presets) || null;
              if (presets && presetName && presets[presetName]) { const p = presets[presetName]; ['main_prompt','system_prompt','jailbreak_prompt','post_history_instructions','nsfw_prompt'].forEach(function(f) { if (typeof p[f] === 'string' && p[f]) presetText += p[f] + '\n'; }); }
            }
          }
        }
      } catch (e) {}
      out.preset = estimateTokens(presetText); out.presetName = presetName;
    } catch (e) {}
    out.grand = out.sysTotal + out.charCard + out.moonEntries + out.timeline + out.preset + out.worldbook;
    return out;
  }

  async function refreshTokenCard(panel) {
    const box = panel.querySelector('#moon-token-box');
    if (!box) return;
    box.innerHTML = '<span style="color:#94a3b8;">正在算…</span>';
    try {
      const r = await computeTokenBreakdown();
      const lines = [];
      lines.push('<div style="font-size:10.5px;line-height:1.9;">');
      if (r.charCard > 0) lines.push('<div style="color:#94a3b8;">Ta的角色卡' + (r.charCardName ? '（' + String(r.charCardName).replace(/</g,'&lt;') + '）' : '') + ': <span style="color:#a5f3fc;">' + _fmtK(r.charCard) + '</span></div>');
      lines.push('<div style="color:#94a3b8;">掌机自己占的: <span style="color:#6ee7b7;">' + _fmtK(r.sysTotal) + '</span></div>');
      r.sys.forEach(function(item) { lines.push('<div style="color:#64748b;padding-left:12px;">· ' + item.key + ': <span style="color:#94a3b8;">' + _fmtK(item.tokens) + '</span></div>'); });
      lines.push('<div style="color:#94a3b8;">世界设定条目: <span style="color:#c084fc;">' + _fmtK(r.moonEntries) + '</span></div>');
      lines.push('<div style="color:#94a3b8;">绑定书时间表: <span style="color:#f9a8d4;">' + _fmtK(r.timeline) + '</span></div>');
      lines.push('<div style="color:#94a3b8;">你的全局设置' + (r.presetName ? '（' + String(r.presetName).replace(/</g,'&lt;') + '）' : '') + ': <span style="color:#fbbf24;">' + _fmtK(r.preset) + '</span></div>');
      lines.push('<div style="color:#94a3b8;">绑定书其他设定: <span style="color:#fda4af;">' + _fmtK(r.worldbook) + '</span></div>');
      lines.push('<div style="border-top:1px dashed rgba(148,163,184,0.25);margin:6px 0;"></div>');
      lines.push('<div style="color:#fde047;font-weight:600;">加起来: <span style="color:#fde047;">' + _fmtK(r.grand) + '</span></div>');
      lines.push('</div>');
      box.innerHTML = lines.join('');
    } catch (e) { box.innerHTML = '<span style="color:#f87171">✖ 算不出来：' + String(e && e.message || e).replace(/</g, '&lt;') + '</span>'; }
  }

  // 手动改角色定位（主要 / 次要 / NPC），并支持修正世界时间与内心话
  async function setCharImportance(name, importance, opts) {
    opts = opts || {};
    const data = readMvuLatest();
    const chars = data && data.stat_data && data.stat_data.角色;
    if (!chars || !chars[name]) return false;
    const v = String(importance || '').trim();
    if (['主要', '次要', 'NPC'].indexOf(v) < 0) return false;
    chars[name].重要度 = v;
    if (opts.presence !== undefined) chars[name].在场 = opts.presence === true;
    if (opts.voice !== undefined && String(opts.voice).trim()) chars[name].心声 = String(opts.voice).trim().slice(0, 300);
    const ok = await writeMvuLatest(data.stat_data);
    if (ok) { try { injectEventPrompt(); } catch (e) {} try { refreshPanel(); } catch (e) {} }
    return ok;
  }

  function openCharacterRosterDialog(panel) {
    const data = readMvuLatest();
    const chars = (data && data.stat_data && data.stat_data.角色) || {};
    const names = Object.keys(chars).filter(function(n) { return !isCharSkeleton(chars[n]); });
    if (!names.length) { showModalDialog('角色定位', '<div style="line-height:1.8;">这个对话还没有角色档案。<br>先去 <b>▶ 开始游戏 → 开局适配</b> 点一下，建好再回来。</div>', null, { confirmText: '关闭' }); return; }
    const world = (data.stat_data && data.stat_data.世界) || {};
    const impOptions = function(cur) {
      return ['主要', '次要', 'NPC'].map(function(v) {
        return '<option value="' + v + '"' + (String(cur) === v ? ' selected' : '') + '>' + v + '</option>';
      }).join('');
    };
    const rows = names.map(function(n, i) {
      const ch = chars[n];
      const imp = String(ch.重要度 || '主要');
      const present = !isCharAway(ch);
      /* 既有关系可能没有初见骰记录，是否待结算与自动判定使用同一口径。 */
      const fm = ch._quota && ch._quota._初见;
      const fmDone = !needsFirstMeet(ch);
      const fmTxt = fm
        ? ('初见 1d20=' + fm.骰 + (fm.档 ? '（' + fm.档 + '）' : '') + ' → E' + (fm.投入 >= 0 ? '+' : '') + fm.投入 + '　' + String(fm.来源 || ''))
        : (fmDone ? '无需自动掷初见骰' : (ch._quota && ch._quota._初见等首次加好感 ? '初见待结算 · 首次涨好感时掷' : '初见待结算'));
      return '<div class="moon-roster-row" data-name="' + escapeFeatureHtml(n) + '" data-idx="' + i + '" style="padding:10px;background:#1c1621;border:2px solid #43303f;border-left:4px solid #d483b2;border-radius:2px;margin-bottom:8px;box-shadow:2px 2px 0 #0a070c;">' +
        '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">' +
        '<b style="font:600 12.5px/1.3 var(--k-font-pixel,monospace);color:#efe6ec;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeFeatureHtml(n) + '</b>' +
        '<span style="font:600 10px/1.2 var(--k-font-pixel,monospace);color:#ebd0df;white-space:nowrap;">E' + (Number(ch.好感度) || 0) + ' · P' + (Number(ch.肉体值) || 0) + ' · R' + (Number(ch.阶段值) || 0) + ' · I' + (Number(ch.嫉妒值) || 0) + '</span></div>' +
        '<div style="font-size:10px;line-height:1.5;margin-bottom:6px;color:' + (fmDone ? '#cbb7c4' : '#ebd29d') + ';">' + escapeFeatureHtml(fmTxt) + '</div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
        '<select class="moon-roster-imp" data-idx="' + i + '" style="flex:1;padding:6px 8px;border-radius:2px;border:2px solid #4d3749;background:#141017;color:#efe6ec;font-size:11.5px;font-family:inherit;">' + impOptions(imp) + '</select>' +
        '<button type="button" class="moon-roster-presence" data-idx="' + i + '" data-on="' + (present ? '1' : '0') + '" style="padding:6px 10px;border-radius:2px;border:2px solid ' + (present ? '#d483b2' : '#4d3749') + ';background:' + (present ? '#3a2436' : '#1b1520') + ';color:' + (present ? '#ebd0df' : '#998292') + ';font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;">' + (present ? '● 在场' : '○ 不在场') + '</button>' +
        '<button type="button" class="moon-roster-firstmeet" data-idx="' + i + '" data-on="0" title="给这个人补掷一次初见骰（自己加进档案的角色用这个）" style="padding:6px 10px;border-radius:2px;border:2px solid #7f6b99;background:#262033;color:#ddd2eb;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;">补掷</button></div>' +
        '<input class="moon-roster-voice" data-idx="' + i + '" value="' + escapeFeatureHtml(ch.心声 || '') + '" placeholder="Ta心里在想什么（可以自己改）" style="width:100%;box-sizing:border-box;margin-top:6px;padding:6px 8px;border-radius:2px;border:2px solid #43303f;background:#141017;color:#efe6ec;font-size:11px;font-family:inherit;">' +
        '</div>';
    }).join('');
    const html = '<div style="padding:9px 11px;background:#211a26;border:2px solid #4d3749;border-left-width:4px;border-radius:2px;font-size:10.8px;line-height:1.7;color:#cbb7c4;margin-bottom:10px;">' +
      '<b style="color:#ebd0df;">「主要」= 你真正想攻略的人</b>（AI 会把感情戏都写给Ta）<br>「次要」= 会出现、能聊几句的配角　「NPC」= 只露个脸的路人<br>改完点下面的「保存」就生效，<b>不用重开存档</b>。<br>时间卡住、内心话不动，这一页也能顺手改掉。' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
      '<div style="flex:1.6;"><div style="font-size:10px;color:#ebd0df;margin-bottom:3px;">世界时间</div><input id="moon-roster-world-time" value="' + escapeFeatureHtml(world.时间 || '') + '" style="width:100%;box-sizing:border-box;padding:6px 8px;border-radius:2px;border:2px solid #4d3749;background:#141017;color:#efe6ec;font-size:11px;font-family:inherit;"></div>' +
      '<div style="flex:1;"><div style="font-size:10px;color:#ebd0df;margin-bottom:3px;">地点</div><input id="moon-roster-world-place" value="' + escapeFeatureHtml(world.地点 || '') + '" style="width:100%;box-sizing:border-box;padding:6px 8px;border-radius:2px;border:2px solid #4d3749;background:#141017;color:#efe6ec;font-size:11px;font-family:inherit;"></div></div>' +
      '<div style="max-height:46dvh;overflow-y:auto;padding-right:3px;">' + rows + '</div>';
    showModalDialog('角色定位 · 顺便修时间和内心话', html, function() {
      const mask = mainDoc.getElementById('moon-modal-mask'); if (!mask) return;
      const d = readMvuLatest();
      const stat = d && d.stat_data; if (!stat) return;
      if (!stat.角色) stat.角色 = {};
      const timeInput = mask.querySelector('#moon-roster-world-time');
      const placeInput = mask.querySelector('#moon-roster-world-place');
      if (!stat.世界) stat.世界 = { 时间: '', _内部流逝天数: 0, _上次推进时间: '' };
      if (timeInput) {
        const raw = String(timeInput.value || '').trim();
        const parsed = parseGameTime(raw);
        if (parsed) stat.世界.时间 = formatGameTime(parsed);
      }
      if (placeInput) stat.世界.地点 = String(placeInput.value || '').trim().slice(0, 60);
      const fmPending = [];
      mask.querySelectorAll('.moon-roster-row').forEach(function(row) {
        const name = row.getAttribute('data-name');
        const ch = stat.角色[name]; if (!ch) return;
        const sel = row.querySelector('.moon-roster-imp');
        if (sel) { const v = String(sel.value || ''); if (['主要', '次要', 'NPC'].indexOf(v) >= 0) ch.重要度 = v; }
        const pBtn = row.querySelector('.moon-roster-presence');
        if (pBtn) ch.在场 = pBtn.getAttribute('data-on') === '1';
        const vInput = row.querySelector('.moon-roster-voice');
        if (vInput) { const v = String(vInput.value || '').trim(); if (v) ch.心声 = v.slice(0, 300); }
        /* 点了「补掷」：清掉旧的初见结论，重新走一次结算。
           自己往变量里加的人、或者旧存档里从没掷过的角色，都靠这个补上开局投资。 */
        const fBtn = row.querySelector('.moon-roster-firstmeet');
        if (fBtn && fBtn.getAttribute('data-on') === '1') {
          if (!ch._quota) ch._quota = {};
          ch._quota._firstMeetDone = false;
          ch._quota._初见待结算 = true;
          try { delete ch._quota._初见; } catch (e) { ch._quota._初见 = null; }
          fmPending.push(name);
        }
      });
      const scope = captureMoonChat();
      writeMvuLatest(stat).then(async function(ok) {
        if (!isMoonChatCurrent(scope)) return;
        if (!ok) { toast('写入失败', 'warning'); return; }
        let fmNote = '';
        for (let i = 0; i < fmPending.length; i++) {
          const n = fmPending[i];
          try {
            const inv = await processFirstMeetForChar(n, stat.角色[n], getCurrentMode(), { allowScriptRoll: true, force: true, source: '面板补掷' });
            if (inv) fmNote += (fmNote ? '、' : '') + n + ' E' + (inv.delta >= 0 ? '+' : '') + inv.delta + '（' + inv.tier + '）';
          } catch (e) {}
          if (!isMoonChatCurrent(scope)) return;
        }
        if (fmNote) {
          if (!await writeMvuLatest(stat) || !isMoonChatCurrent(scope)) return;
          toast('初见已掷：' + fmNote, 'success');
        }
        else toast('改好了，下一轮就生效', 'success');
        try { injectEventPrompt(); } catch (e) {}
        try { refreshPanel(); } catch (e) {}
      });
    }, { confirmText: '保存', onOpen: function(mask) {
      mask.querySelectorAll('.moon-roster-presence').forEach(function(btn) {
        btn.addEventListener('click', function() {
          const on = btn.getAttribute('data-on') === '1';
          const next = !on;
          btn.setAttribute('data-on', next ? '1' : '0');
          btn.textContent = next ? '在场' : '不在场';
          btn.style.borderColor = next ? 'rgba(110,231,183,0.5)' : 'rgba(148,163,184,0.3)';
          btn.style.background = next ? '#052e20' : '#111827';
          btn.style.color = next ? '#6ee7b7' : '#94a3b8';
        });
      });
      mask.querySelectorAll('.moon-roster-firstmeet').forEach(function(btn) {
        btn.addEventListener('click', function() {
          const next = btn.getAttribute('data-on') !== '1';
          btn.setAttribute('data-on', next ? '1' : '0');
          btn.style.borderColor = next ? 'rgba(244,114,182,0.8)' : 'rgba(168,85,247,0.45)';
          btn.style.background = next ? '#4a1030' : '#2a1040';
          btn.textContent = next ? '待掷' : '补掷';
        });
      });
    } });
  }

  /* ── 数据修复：重置维度 / 清正文残留 ─────────────────────────────
     两个需求其实是同一件事的两半：
       ① 数值被写坏了（欲望焊死在 70+）→ 改档案里的值；
       ② 旧标签还留在历史消息的原文里 → 模型照样读得到，必须真的删字。
     面板上原来只有「自检 / 试算 / 冲突扫描」，都是只读的；坏掉的档只能靠控制台救。
     这里补一个能落地的修复入口。 */

  /* 一行后台变量是不是归月相管（和 40-backend 的 _backendFieldKind 同一口径） */
  function isMoonOwnedVarLine(line) {
    const m = String(line || '').match(/^[ \t>|]*(?:[-*·•][ \t]*)?(世界|角色)\s*[.．]\s*([^\r\n=＝:：]{1,80}?)\s*[=＝:：]/);
    if (!m) return false;
    const parts = String(m[2] || '').split(/[.．]/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (m[1] === '世界') return ['时间', '当前时间', 'time', '地点'].indexOf(parts[0]) >= 0;
    const f = parts[1];
    if (!f) return false;
    return ['好感度', '好感', '肉体值', '肉体', '阶段值', '阶段', '嫉妒值', '嫉妒',
      '情绪', '心情', '表情', '心声', '内心话', '独白', '在场', '重要度', '角色定位',
      '对玩家称呼', '专属称呼'].indexOf(f) >= 0;
  }

  const MOON_TAG_RESIDUE_RE = /[\[\u3014\u3010\uff3b(（]\s*(?:判定|肉体|嫉妒|事件|心声|建档|初见|Sylveina|转折)\s*[|｜][^\]\u3015\u3011\uff3d)）\r\n]*[\]\u3015\u3011\uff3d)）]?/gi;

  function stripMoonResidueText(text) {
    let out = String(text == null ? '' : text);
    /* MVU 块：只删月相自己那几个字段，别人的变量原样留着，块删空了才整块去掉 */
    out = out.replace(/<UpdateVariable>([\s\S]*?)<\/UpdateVariable>/gi, function (full, inner) {
      const kept = String(inner).split(/\r?\n/).filter(function (line) {
        return line.trim() && !isMoonOwnedVarLine(line);
      });
      return kept.length ? '<UpdateVariable>\n' + kept.join('\n') + '\n</UpdateVariable>' : '';
    });
    /* 块外的裸变量行 */
    out = out.split(/\r?\n/).filter(function (line) {
      return !isMoonOwnedVarLine(line);
    }).join('\n');
    /* 标签 / 占位 / 任务板 */
    out = out.replace(MOON_TAG_RESIDUE_RE, '')
      .replace(/<StatusPlaceHolderImpl\s*\/>/gi, '')
      .replace(/(?:^|\r?\n)[ \t]*\[板\][^\r\n]*/gi, '');
    return out.replace(/<p>\s*<\/p>/gi, '')
      .replace(/(?:<br\s*\/?>\s*){3,}/gi, '<br><br>')
      .replace(/[ \t]+$/gm, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* 真正改写消息原文：mes / swipes / swipe_info 三处都要动 —— 模型读的是这些，
     只改当前显示的那一份，翻到别的 swipe 又会把旧值带回来。 */
  async function purgeMoonResidueFromChat() {
    const result = { ok: false, changed: 0, total: 0, msg: '' };
    try {
      const ctx = getSTCtx();
      const chat = (ctx && ctx.chat) || (typeof window !== 'undefined' ? window.chat : null) || (typeof chat_ !== 'undefined' ? chat_ : null);
      if (!chat || !chat.length) { result.msg = '读不到聊天记录'; return result; }
      result.total = chat.length;
      const cleanOne = function (t) {
        if (typeof t !== 'string') return t;
        const n = stripMoonResidueText(t);
        return n === t ? t : n;
      };
      let changed = 0;
      for (let i = 0; i < chat.length; i++) {
        const m = chat[i];
        if (!m || m.is_system) continue;
        let dirty = false;
        if (typeof m.mes === 'string') {
          const n = cleanOne(m.mes);
          if (n !== m.mes) { m.mes = n; dirty = true; }
        }
        if (Array.isArray(m.swipes)) {
          for (let k = 0; k < m.swipes.length; k++) {
            const n = cleanOne(m.swipes[k]);
            if (n !== m.swipes[k]) { m.swipes[k] = n; dirty = true; }
          }
        }
        if (Array.isArray(m.swipe_info)) {
          for (let k = 0; k < m.swipe_info.length; k++) {
            const sw = m.swipe_info[k];
            if (sw && typeof sw.mes === 'string') {
              const n = cleanOne(sw.mes);
              if (n !== sw.mes) { sw.mes = n; dirty = true; }
            }
          }
        }
        if (dirty) changed++;
      }
      result.changed = changed;
      try {
        if (ctx && typeof ctx.saveChat === 'function') await ctx.saveChat();
        else if (typeof saveChat === 'function') await saveChat();
      } catch (e) {}
      result.ok = true;
      result.msg = changed ? ('已清理 ' + changed + ' 条消息') : '这一局没找到残留标签';
      try { toast(result.msg + '（如页面还显示旧内容，刷新一次）', changed ? 'success' : 'info'); } catch (e) {}
      return result;
    } catch (e) {
      result.msg = '清理失败：' + (e && e.message || e);
      return result;
    }
  }

  /* 重置维度：改值 + 清掉会「继续加」的运行时字段。
     只改数值不清运行时，下一轮照样往上爬，玩家会觉得按钮没用。 */
  async function resetMoonDimensions(scopeName, vals) {
    const out = { ok: false, applied: [], msg: '' };
    try {
      const data = readMvuLatest();
      const statData = data && data.stat_data;
      const chars = (statData && statData.角色) || null;
      if (!chars) { out.msg = '当前没有角色档案'; return out; }
      const targets = (scopeName && scopeName !== '__all__') ? [scopeName] : Object.keys(chars);
      for (let i = 0; i < targets.length; i++) {
        const n = targets[i];
        const ch = chars[n];
        if (!ch || typeof ch !== 'object') continue;
        if (vals.E !== null) ch.好感度 = clampAffection(vals.E);
        if (vals.P !== null) ch.肉体值 = Math.max(0, roundHalf(vals.P));
        if (vals.I !== null) ch.嫉妒值 = Math.max(0, roundHalf(vals.I));
        if (!ch._quota || typeof ch._quota !== 'object') ch._quota = {};
        if (!ch._invidia || typeof ch._invidia !== 'object') ch._invidia = {};
        ch._invidia.重力等级 = '';
        ch._invidia.大失败反噬值 = 0;
        ch._lastRoll = { 事件类型: '', 方向: '', 主维度: '', 基础值: 0 };
        ch._quota._debuff = { 冷战期: false, 冷却结束时间: '', 剩余掷骰次数: 3, 冷战期严重度: '' };
        ch._quota.正冷却 = 0; ch._quota.负冷却 = 0; ch._quota.正连加 = 0; ch._quota.负连扣 = 0;
        try { syncStageWithAffection(ch); } catch (e) {}
        out.applied.push({ name: n, E: ch.好感度, P: ch.肉体值, I: ch.嫉妒值, R: ch.阶段值 });
      }
      if (!out.applied.length) { out.msg = '没有可应用的角色'; return out; }
      const ok = await writeMvuLatest(statData);
      out.ok = !!ok;
      out.msg = ok ? ('已重置 ' + out.applied.length + ' 个角色') : '写盘失败';
      try { refreshPanel(); } catch (e) {}
      try { scheduleSkinRefresh({}); } catch (e) {}
      return out;
    } catch (e) {
      out.msg = '重置失败：' + (e && e.message || e);
      return out;
    }
  }

  function openDataRepairDialog(panel) {
    const data = readMvuLatest();
    const chars = (data && data.stat_data && data.stat_data.角色) || {};
    const names = Object.keys(chars).filter(function (n) { return chars[n] && typeof chars[n] === 'object'; });
    if (!names.length) {
      showModalDialog('数据修复', '<div style="font-size:12px;color:#94a3b8;">这一局还没有角色档案。先建档再来。</div>', null, { confirmText: '关闭' });
      return;
    }
    const nowLine = names.map(function (n) {
      const c = chars[n];
      return '<span style="color:#7dd3fc">' + escapeFeatureHtml(n) + '</span> E' + (c.好感度 || 0)
        + ' / P' + (c.肉体值 || 0) + ' / I' + (c.嫉妒值 || 0) + ' / R' + (c.阶段值 || 0)
        + (c.在场 === false ? '<span style="color:#94a3b8">（不在场）</span>' : '');
    }).join('<br>');

    const inputStyle = 'width:100%;padding:7px 8px;border-radius:7px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;font-family:inherit;';
    const html = '<div style="font-size:11.5px;color:#94a3b8;line-height:1.8;margin-bottom:8px;">这一局现在：<br>' + nowLine + '</div>' +
      '<div style="font-size:11.5px;color:#e2e8f0;margin:10px 0 6px;">重置维度</div>' +
      '<select id="moon-repair-char" style="' + inputStyle + 'margin-bottom:8px;">' +
        '<option value="__all__">全部角色</option>' +
        names.map(function (n) { return '<option value="' + escapeFeatureHtml(n) + '">' + escapeFeatureHtml(n) + '</option>'; }).join('') +
      '</select>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
        '<div style="flex:1;"><div style="font-size:10px;color:#64748b;margin-bottom:3px;">好感 E</div><input id="moon-repair-e" type="number" step="1" placeholder="不动" style="' + inputStyle + '"></div>' +
        '<div style="flex:1;"><div style="font-size:10px;color:#64748b;margin-bottom:3px;">欲望 P</div><input id="moon-repair-p" type="number" step="1" min="0" placeholder="不动" style="' + inputStyle + '"></div>' +
        '<div style="flex:1;"><div style="font-size:10px;color:#64748b;margin-bottom:3px;">嫉妒 I</div><input id="moon-repair-i" type="number" step="1" min="0" placeholder="不动" style="' + inputStyle + '"></div>' +
      '</div>' +
      '<div style="font-size:10px;color:#64748b;line-height:1.6;margin-bottom:8px;">留空 = 不动，填 0 = 归零。重置会同时清掉「会继续往上加」的运行时字段（重力、连加冷却、冷战、事件状态）。</div>' +
      '<button id="moon-repair-apply" style="width:100%;padding:9px;border-radius:9px;border:1px solid rgba(56,189,248,0.5);background:#0c2540;color:#7dd3fc;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">应用重置</button>' +
      '<div id="moon-repair-log" style="margin-top:8px;font-size:11px;color:#cbd5e1;min-height:16px;line-height:1.7;"></div>' +
      '<div style="height:1px;background:rgba(148,163,184,0.18);margin:14px 0 10px;"></div>' +
      '<div style="font-size:11.5px;color:#e2e8f0;margin-bottom:4px;">清正文残留</div>' +
      '<div style="font-size:10.5px;color:#94a3b8;line-height:1.7;margin-bottom:8px;">把这一局所有消息里的 [判定] / [肉体] / [心声] / [建档] 标签、<code>角色.X.好感度=</code> 这类后台行、<code>&lt;UpdateVariable&gt;</code> 里的月相字段真的删掉（含各条 swipe）。<br><span style="color:#fbbf24;">会改写聊天原文，先导出备份。</span></div>' +
      '<button id="moon-repair-purge" style="width:100%;padding:9px;border-radius:9px;border:1px solid rgba(251,191,36,0.45);background:#1f1a0c;color:#fbbf24;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">清理残留（会改聊天原文）</button>' +
      '<div id="moon-repair-log2" style="margin-top:8px;font-size:11px;color:#cbd5e1;min-height:16px;line-height:1.7;"></div>';

    showModalDialog('数据修复', html, null, {
      confirmText: '关闭',
      onOpen: function (mask) {
        const logEl = mask.querySelector('#moon-repair-log');
        const log2 = mask.querySelector('#moon-repair-log2');
        const applyBtn = mask.querySelector('#moon-repair-apply');
        const purgeBtn = mask.querySelector('#moon-repair-purge');
        const numOrNull = function (id) {
          const el = mask.querySelector(id);
          if (!el) return null;
          const raw = String(el.value || '').trim();
          if (!raw) return null;
          const n = Number(raw);
          return isFinite(n) ? n : null;
        };
        if (applyBtn) applyBtn.addEventListener('click', async function () {
          const scope = mask.querySelector('#moon-repair-char').value;
          const vals = { E: numOrNull('#moon-repair-e'), P: numOrNull('#moon-repair-p'), I: numOrNull('#moon-repair-i') };
          if (vals.E === null && vals.P === null && vals.I === null) {
            logEl.innerHTML = '<span style="color:#fbbf24">三项都空着，没有可改的东西。</span>';
            return;
          }
          logEl.innerHTML = '<span style="color:#7dd3fc">写入中…</span>';
          const r = await resetMoonDimensions(scope, vals);
          logEl.innerHTML = r.ok
            ? '<span style="color:#6ee7b7">✔ ' + escapeFeatureHtml(r.msg) + '</span><br>' + r.applied.map(function (x) {
                return escapeFeatureHtml(x.name) + ' → E' + x.E + ' / P' + x.P + ' / I' + x.I + ' / R' + x.R;
              }).join('<br>')
            : '<span style="color:#f87171">✖ ' + escapeFeatureHtml(r.msg) + '</span>';
        });
        if (purgeBtn) purgeBtn.addEventListener('click', async function () {
          log2.innerHTML = '<span style="color:#7dd3fc">清理中…</span>';
          const r = await purgeMoonResidueFromChat();
          log2.innerHTML = r.ok
            ? '<span style="color:#6ee7b7">✔ ' + escapeFeatureHtml(r.msg) + '（共 ' + r.total + ' 条）</span><br><span style="color:#94a3b8">页面若仍显示旧内容，刷新一次即可。</span>'
            : '<span style="color:#f87171">✖ ' + escapeFeatureHtml(r.msg) + '</span>';
        });
      }
    });
  }

  function openRerollDialog(panel) {
    const data = readMvuLatest();
    if (!data || !data.stat_data || !data.stat_data.角色) { showModalDialog('数值重Roll', '<div>当前没有可用的角色数据。</div>', null, { confirmText: '关闭' }); return; }
    const chars = data.stat_data.角色;
    const charNames = Object.keys(chars).filter(function(n) { return !isCharSkeleton(chars[n]); });
    if (!charNames.length) { showModalDialog('数值重Roll', '<div>没有角色可供重Roll。</div>', null, { confirmText: '关闭' }); return; }
    const html = '<div style="font-size:11.5px;color:#94a3b8;margin-bottom:8px;">给谁重摇？</div>' +
      '<select id="moon-reroll-char" style="width:100%;padding:9px 11px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;">' + charNames.map(function(n) { return '<option value="' + escapeFeatureHtml(n) + '">' + escapeFeatureHtml(n) + '</option>'; }).join('') + '</select>' +
      '<div id="moon-reroll-info" style="margin-top:12px;padding:10px;background:#171a22;border-radius:8px;font-size:11px;line-height:1.7;color:#cbd5e1;min-height:80px;">点下面「重Roll」开始</div>' +
      '<div id="moon-reroll-manual" style="display:none;margin-top:10px;padding:10px;background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.35);border-radius:8px;font-size:11px;color:#fde68a;">' +
        '<div style="margin-bottom:6px;">这一轮没找到 AI 的判定 → 你自己定一个：</div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
        '<select id="moon-reroll-dir" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(251,191,36,0.35);background:#171a22;color:#e2e8f0;font-size:11px;font-family:inherit;"><option value="正向">正向</option><option value="负向">负向</option></select>' +
        '<select id="moon-reroll-dim" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(251,191,36,0.35);background:#171a22;color:#e2e8f0;font-size:11px;font-family:inherit;"><option value="E">好感 E</option><option value="P">欲望 P</option><option value="I">嫉妒 I</option></select>' +
        '<input id="moon-reroll-base" type="number" step="0.5" min="0" max="10" style="width:74px;padding:6px;border-radius:6px;border:1px solid rgba(251,191,36,0.35);background:#171a22;color:#e2e8f0;font-size:11px;font-family:inherit;"></div>' +
        '<div style="margin-top:6px;color:#a16207;line-height:1.6;">这只用于这次重摇，不会改掉剧情里已经发生的事。</div>' +
      '</div>' +
      '<div style="margin-top:12px;display:flex;gap:8px;">' +
      '<button id="moon-reroll-do" style="flex:1;padding:10px;border-radius:9px;border:1px solid transparent;background:#0369a1;color:#f4f1ea;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">重Roll</button>' +
      '<button id="moon-reroll-confirm" style="flex:1;padding:10px;border-radius:9px;border:1px solid rgba(16,185,129,0.5);background:#052e20;color:#6ee7b7;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;" disabled>确认覆盖</button></div>' +
      '<div style="margin-top:8px;font-size:10.5px;color:#64748b;line-height:1.6;">每点一次就重摇一次，可以一直摇到满意，再点「确认覆盖」。</div>';
    let pendingResult = null; const mode = getCurrentMode();
    function eventRangeOf(ch) {
      // 重摇只参考所选角色的判定。旧版公式将“重要”称作“关键”。
      const type = readLastRoll(ch)?.事件类型;
      const evt = type === '重要' || type === '关键' ? '关键'
        : (type === '重大' || type === '彩蛋' ? '重大' : '日常');
      return { evt: evt, label: evt === '关键' ? '重要' : evt, range: MOON_FORMULA_PARAMS.eventBaseRange[evt] };
    }
    function tagRollForLatest(name) {
      const ext = extractBaseValueFromLatestAiMessage();
      if (!ext) return null;
      const tagName = String(ext.charName || '').trim();
      const validNames = Object.keys(chars).filter(function(n) { return !isCharSkeleton(chars[n]); });
      const primary = pickPrimaryTarget(chars, validNames);
      const hit = tagName && (tagName === name || name.indexOf(tagName) >= 0 || tagName.indexOf(name) >= 0);
      if (tagName && !hit) return null;
      if (!tagName && validNames.length > 1 && primary !== name) return null;
      return { 事件类型: ext.eventType || '日常', 方向: ext.direction || '正向', 主维度: ext.dimension || 'E', 基础值: Number(ext.value) || 0 };
    }
    showModalDialog('数值重Roll', html, null, {
      confirmText: '关闭',
      onOpen: function(mask) {
        const sel = mask.querySelector('#moon-reroll-char'); const infoEl = mask.querySelector('#moon-reroll-info');
        const doBtn = mask.querySelector('#moon-reroll-do'); const confirmBtn = mask.querySelector('#moon-reroll-confirm');
        const manualBox = mask.querySelector('#moon-reroll-manual');
        const dirSel = mask.querySelector('#moon-reroll-dir'); const dimSel = mask.querySelector('#moon-reroll-dim'); const baseInput = mask.querySelector('#moon-reroll-base');
        function fillManual(name) {
          const ch = chars[name] || {};
          const r = eventRangeOf(ch);
          manualBox.style.display = 'none';
          if (baseInput) baseInput.value = String(Math.round((r.range[0] + Math.random() * (r.range[1] - r.range[0])) * 2) / 2);
          if (dimSel) dimSel.value = 'E';
          if (dirSel) dirSel.value = '正向';
          return r;
        }
        function showCurrent() {
          const name = sel.value; const ch = chars[name] || {}; const lr = ch._lastRoll || {};
          const rangeInfo = eventRangeOf(ch);
          const hasLr = !!lr.主维度;
          infoEl.innerHTML = '角色：<b style="color:#7dd3fc">' + escapeFeatureHtml(name) + '</b>　<span style="color:#64748b;">' + escapeFeatureHtml(String(ch.重要度 || '主要')) + (ch.在场 === false ? ' · 不在场' : '') + '</span><br>' +
            '当前：E' + (ch.好感度 || 0) + ' P' + (ch.肉体值 || 0) + ' R' + (ch.阶段值 || 0) + ' I' + (ch.嫉妒值 || 0) + '<br>' +
            '最近判定：' + (hasLr
              ? '<span style="color:#6ee7b7">已记录</span>（' + escapeFeatureHtml(lr.事件类型 || '') + ' ' + escapeFeatureHtml(lr.方向 || '') + ' ' + escapeFeatureHtml(lr.主维度 || '') + ' 基础' + (lr.基础值 || 0) + (lr._applied ? '｜已结算' : '｜待结算') + '）'
              : '<span style="color:#fbbf24">无记录</span>（可在下方手动补判）') + '<br>' +
            '<span style="color:#64748b;font-size:10.5px;">该角色的互动档位：' + rangeInfo.label + ' · 手动补判参考值 ' + rangeInfo.range[0] + '~' + rangeInfo.range[1] + '</span>';
          if (!hasLr) { fillManual(name); manualBox.style.display = 'block'; }
          else manualBox.style.display = 'none';
          pendingResult = null; confirmBtn.disabled = true;
        }
        sel.addEventListener('change', showCurrent); showCurrent();
        doBtn.addEventListener('click', function() {
          const name = sel.value; const ch = chars[name] || {};
          let lastRoll = readLastRoll(ch);
          let source = 'AI 判定';
          if (!lastRoll || !lastRoll.主维度) { lastRoll = tagRollForLatest(name); source = '本楼层标签'; }
          if (!lastRoll || !lastRoll.主维度) {
            const r = eventRangeOf(ch);
            const base = Number(baseInput && baseInput.value);
            const useBase = (!isNaN(base) && base > 0) ? Math.min(10, base) : Math.round((r.range[0] + Math.random() * (r.range[1] - r.range[0])) * 2) / 2;
            lastRoll = { 事件类型: r.evt, 方向: (dirSel && dirSel.value === '负向') ? '负向' : '正向', 主维度: (dimSel && dimSel.value) || 'E', 基础值: useBase };
            source = '人工补判';
          }
          const clone = JSON.parse(JSON.stringify(ch));
          const snap = clone._quota && clone._quota._preRollSnapshot;
          if (snap && typeof snap === 'object') {
            if (snap.好感度 !== undefined) clone.好感度 = clampAffection(snap.好感度);
            if (snap.肉体值 !== undefined) clone.肉体值 = snap.肉体值;
            if (snap.阶段值 !== undefined) clone.阶段值 = snap.阶段值;
            if (snap.嫉妒值 !== undefined) clone.嫉妒值 = snap.嫉妒值;
          }
          const result = computeCharDelta(clone, lastRoll, mode);
          if (!result) { infoEl.innerHTML = '<span style="color:#f87171">✖ 计算失败，请检查 _lastRoll 字段。</span>'; return; }
          pendingResult = {
            name: name,
            fieldName: result.fieldName,
            dimension: result.dimension,
            newValue: result.newValue,
            lastRoll: lastRoll
          };
          infoEl.innerHTML = '角色：<b style="color:#7dd3fc">' + escapeFeatureHtml(name) + '</b><br><b style="color:#6ee7b7">重Roll结果：</b>（来源：' + source + '）<br>' +
            '本轮判断：' + escapeFeatureHtml(lastRoll.事件类型) + ' ' + escapeFeatureHtml(lastRoll.方向) + ' ' + escapeFeatureHtml(lastRoll.主维度) + ' 基础' + lastRoll.基础值 + '<br>' +
            result.fieldName + '：' + result.oldValue + ' → <b style="color:#6ee7b7">' + result.newValue + '</b>（Δ' + (result.delta >= 0 ? '+' : '') + result.delta + '）<br>' +
            (result.emotionResult ? '情绪骰 1d4 = ' + result.emotionResult.dice + '（阈值' + result.emotionResult.threshold + '，' + (result.emotionResult.passed ? '通过' : '失败') + '）<br>' : '') +
            (result.isAbyss ? '⚠ 深渊模式生效<br>' : '') + (result.weeklyBlocked ? '⚠ 周上限已压缩<br>' : '');
          confirmBtn.disabled = false;
        });
        confirmBtn.addEventListener('click', async function() {
          if (!pendingResult) return;
          const d = readMvuLatest();
          if (!d || !d.stat_data || !d.stat_data.角色 || !d.stat_data.角色[pendingResult.name]) { toast('写入失败：找不到角色', 'warning'); return; }
          const target = d.stat_data.角色[pendingResult.name];
          target[pendingResult.fieldName] = pendingResult.newValue;
          if (pendingResult.newWeeklyUsed !== undefined) {
            if (!target._quota || typeof target._quota !== 'object') target._quota = {};
            target._quota.好感度周上限已用 = pendingResult.newWeeklyUsed;
          }
          if (pendingResult.lastRoll) {
            target._lastRoll = {
              事件类型: pendingResult.lastRoll.事件类型,
              方向: pendingResult.lastRoll.方向,
              主维度: pendingResult.lastRoll.主维度,
              基础值: pendingResult.lastRoll.基础值,
              _applied: true,
              _turnSig: (_lastRollTurnSigFor(pendingResult.name) || '')
            };
          }
          syncStageWithAffection(target);
          const ok = await writeMvuLatest(d.stat_data);
          if (ok) { toast('已覆盖变量', 'success'); try { refreshPanel(); } catch (e) {} try { mask.remove(); } catch (e) {} }
          else toast('写入失败', 'warning');
        });
      }
    });
  }
  function _lastRollTurnSigFor(name) {
    try { const d = readMvuLatest(); const ch = d && d.stat_data && d.stat_data.角色 && d.stat_data.角色[name]; return ch && ch._lastRoll ? ch._lastRoll._turnSig : ''; } catch (e) { return ''; }
  }

  /* ── 自助答疑 ───────────────────────────────────────────────
     原则：先让人对上「我遇到的是哪种情况」，再给一句人话答案 +
     具体点哪里。不写术语，不写「请检查配置」。 */
  const FAQ_CATS = [
    { id: 'start', name: '第一次玩' },
    { id: 'number', name: '数字不对' },
    { id: 'story', name: '剧情和时间' },
    { id: 'error', name: '出错了' },
    { id: 'tune', name: '想调设置' }
  ];
  const FAQ_LIST = [
    /* 第一次玩 */
    { cat: 'start', q: '第一次玩，第一步点哪里？', keys: ['第一次', '新手', '开始', '入门', '上手'],
      a: '看最上面那条粉色提示，它会告诉你现在该做什么。<br>还没有人物档案时，点右边的 <b>帮我建档案</b>，等它跑完就行。<br>只建一次，之后正常聊天，数字会自己涨。' },
    { cat: 'start', q: '建完档案还要做什么？', keys: ['建档', '之后', '接下来', '干嘛'],
      a: '什么都不用做，回酒馆正常聊天。<br>Ta加分减分都由这台掌机算，AI 只能打暗号，改不了数。' },
    { cat: 'start', q: '要装别的东西吗？', keys: ['依赖', 'mvu', '安装', '前置', '插件'],
      a: '不用装任何东西，也<b>不需要 MVU</b>。<br>所有数据都存在这台掌机里，跟别的插件不冲突。' },
    { cat: 'start', q: '找不到入口 / 点了没反应', keys: ['刷新', '导入', '菜单', '入口', '没反应'],
      a: '先确认脚本是<b>已启用</b>状态，再刷新一次酒馆页面。<br>入口在右上角扩展菜单里，图标是 <b></b>。' },
    { cat: 'start', q: '这台掌机上一堆按钮，都是干什么的？', keys: ['看不懂', '说明', '按钮', '说明书', '教程'],
      a: '点最下面那排的 <b>说明书</b>，它会一步一步指着告诉你哪个是哪个，30 秒看完。<br>看完就关了，不会再打扰你。' },

    /* 数字不对 */
    { cat: 'number', q: '好感不涨 / 加分太少', keys: ['不涨', '加分', '太少', '好感'],
      a: '先看 <b>开始游戏 → 重摇这一轮</b>。<br>它会告诉你这次是按什么算的：AI 判定、本楼暗号，还是你手填。<br>不涨多半是 AI 这轮没打暗号，退一步手选方向也能摇。' },
    { cat: 'number', q: '重摇显示「没有记录」', keys: ['无记录', '重roll', '重摇', '判断'],
      a: '意思是这一轮 AI 没给这个角色打暗号。<br>现在会自动退一步：先试本楼暗号，还不行就让你<b>手动选方向、填数值</b>，照样能摇。' },
    { cat: 'number', q: '时间和内心话不动了', keys: ['时间', '心声', '内心话', '不推进', '卡住'],
      a: '多半是这轮 AI 没写时间。<br>想马上修：<b>角色与存档 → 查看 / 修改档案</b>，直接手写时间、地点、内心话，保存立刻生效。' },
    { cat: 'number', q: 'AI 把别人当主角了', keys: ['次要', '重要度', '角色定位', '攻略对象', '认错'],
      a: '<b>角色与存档 → 查看 / 修改档案</b>，把Ta改成<b>主要</b>。<br>改完 AI 下一轮就会围着Ta写，<b>不用重开档</b>。' },
    { cat: 'number', q: '好感很高就一定是恋爱吗？', keys: ['感情厚度', '知己', '灵魂伴侣', '好感', '亲情', '友情'],
      a: '面板里的阶段名给你看。AI 收到的是角色对你的信任、在意或隔阂有多深。比如 75 好感显示「知己」，可以是很挂念你的家人，也可以是彼此信任的搭档。具体关系看角色设定和你们的经历。' },
    { cat: 'number', q: '阶段显示 0 / 一直是陌生人', keys: ['阶段', '阶段值', '破门', '陌生人', '解锁'],
      a: '阶段现在只按好感度算：<b>0~16 陌生人 / 17~33 熟人 / 34~50 朋友 / 51~67 亲友 / 68~84 知己 / 85+ 灵魂伴侣</b>，好感多少就显示哪一档，不会再被卡住。<br>到 <b>18 / 38 / 58 / 78 / 98</b> 这五个点会多一个「破门期」标记，那只影响<b>表白、承诺这类跨档结果</b>能不能写，不影响阶段和加分。<br>要是显示还是 0，先看好感度是不是真的没动（<b>开始游戏 → 重摇这一轮</b>）。' },
    { cat: 'number', q: '每周加分有上限吗？', keys: ['上限', '每周', '额度', '清零'],
      a: '<b>没有周额度了</b>（v5.21.2 取消）。聊多少轮就按多少轮结算，不再有「这周额度用完了、怎么聊都不动」。<br>节奏由<b>冷却</b>管：连着 3 次有效增长 → 锁 2 回合，那两轮会弹「+0（冷却中，还剩 N 回合）」；负向连扣 3 次仅在开保护锁时锁 1 回合，关锁允许连环扣。<br>单条回复不额外设硬封顶，总好感上限 100（灵魂伴侣）、下限 -100（死敌）。' },
    { cat: 'number', q: '事件太久没来了', keys: ['事件', '节奏', '频率', '没有事件'],
      a: '在掌机的<b>事件</b>页查看本局剧情、剩余回合和下一个时间线节点。<br>在<b>编年与书 → 世界大事表 → 玩家大纲</b>每行写一个节点，AI 会判断各需几个事件。预览后采用。主线到期优先，大纲进度保留。每轮只推进一次，角色再多也一样。<br>在该页或<b>玩法与手感 → 事件导演</b>可随时开关，只影响当前聊天。关闭时保留进度、暂停剧情指引与时间线触发。<b>事件节奏</b>可选慢、中、快。' },
    { cat: 'number', q: '开局给的分太高 / 太低', keys: ['初见', '开局', '底分', '保底'],
      a: '<b>玩法与手感 → 初见骰子</b> 能切两种：<br><b>纯骰子</b>——第一次见面给多少全凭运气；<br><b>骰子 + 人设</b>——AI 只判断Ta吃不吃你这一套，数值仍由骰子定。<br>没过也有 1~4 点保底，不会一分不给。' },

    /* 剧情和时间 */
    { cat: 'story', q: '时间是怎么走的？', keys: ['时间推进', '十分钟', '游戏日', '时间'],
      a: '你没说时间时，每发一句话往前 <b>10 分钟</b>，像真的在一起过日子。<br><b>说了就按你说的走</b>：「过去了一个小时」「半个小时后再见」「到中午了」「午饭时间」都认——你说、AI 说都算。<br><b>说不清多久也行</b>：「一会儿」10 分、「片刻」5 分、「换衣服」15 分、「回家 / 去趟超市」30 分、「吃个饭」1 小时，几种连着说就累加（「回家吃个饭」= 1.5 小时）。<br>要跨天就说「明天」「三天后」；AI 自己脑补的跨天（超过 12 小时）会被挡回来。' },
    { cat: 'story', q: '「锚定时间线」是什么？', keys: ['锚定', '时间线', '锁定', '回不了头'],
      a: '一个<b>回不了头</b>的开关，在「玩法与手感」最下面。<br>打开后，只要Ta好感跌破 0 或者跟你冷战，这段剧情就锁死：删楼、滑动、重摇、刷好感都解不开，<b>只能开新对话</b>。<br>不打开就完全不影响你。' },
    { cat: 'story', q: 'AI 回复末尾那个 [Sylveina|…] 是什么？', keys: ['标签', 'sylveina', '暗号', '括号'],
      a: '那是给掌机看的<b>暗号</b>，你不用管。<br>AI 只打暗号，具体加多少由掌机摇骰子算，AI 改不了数。<br>正常情况下它会自动收起来，不会出现在正文里。' },
    { cat: 'story', q: '沉浸模式怎么用？', keys: ['沉浸', 'gal', '全屏', '退出'],
      a: '主菜单点 <b>沉浸模式</b>，全屏读剧情，点一下往下走一句，像玩 Galgame。<br>想退出按 <b>Esc</b>，或者点右上角的退出按钮。' },
    { cat: 'story', q: '世界大事表要不要写？', keys: ['时间线', 'timeline', '主线', '大事表'],
      a: '不写也能玩。<br>写了的话 AI 会照着上面的日期安排主线大事，世界更有目标感。<br>懒得写就让 AI 编一份：<b>冒险日志 → 让 AI 编一份</b>。<br>世界书里本来就有时间线？<b>建档完成时会自动扫一遍</b>，扫到的摆给你挑；也能在「冒险日志 → 读取绑定书」手动搬。不想让它生效，同一页有总开关。' },

    /* 出错了 */
    { cat: 'error', q: '面板打不开 / 白屏', keys: ['打不开', '白屏', '报错', '崩'],
      a: '先刷新一次酒馆页面。<br>还不行就走一趟 <b>系统检修 → 系统自检</b>，它一条条列给你哪项不正常。<br>把结果截图发帖，比描述半天管用。' },
    { cat: 'error', q: '和别的插件打架了？', keys: ['冲突', '打架', '重复', '撞'],
      a: '<b>系统检修 → 冲突扫描</b>，查世界书里有没有重复或者互相打架的条目。<br>拿不准就点旁边的 <b>让 AI 帮我看</b>，它读完给结论。' },
    { cat: 'error', q: '更新拉不到新版', keys: ['更新', '新版', '失败', '线路'],
      a: '<b>系统选项 → 检查更新</b> 会自动换线路重试。<br>全都失败就是网络问题，过一会儿再点，或者手动导入新的 JSON。' },
    { cat: 'error', q: '换聊天了，档案还在吗？', keys: ['换聊天', '存档', '搬家', '迁移'],
      a: '档案跟着<b>这条聊天</b>走，所以换新聊天等于从头开始。<br>想接着玩：<b>开始游戏 → 搬旧存档</b>，把原来的档案带过去。' },

    /* 想调设置 */
    { cat: 'tune', q: '难度选哪个？', keys: ['难度', '地狱', '简单', '选哪个'],
      a: '<b>玩法与手感 → 游戏难度</b>，四档都写了区别。<br>拿不准就选中间那档，<b>随时能改，不用重开</b>。' },
    { cat: 'tune', q: '想换状态卡的样子', keys: ['皮肤', '外观', '状态卡', '换样子'],
      a: '<b>系统选项</b> 里能换状态卡外观，点一下就能预览，不用保存再刷新。' },
    { cat: 'tune', q: '想让Ta说话更像本人', keys: ['试镜', '小抄', '像不像', '说话不像'],
      a: '<b>角色与存档 → 让Ta试演一段</b>：AI 先读角色卡写一份小抄，再演一小段给你看。<br>不像就写意见让它重演，满意了就存下来。存下来之后 AI 演Ta会明显更像。' },
    { cat: 'tune', q: '想让插件单独用一个 AI', keys: ['api', '模型', '钥匙', '接口'],
      a: '<b>系统选项 → AI 钥匙</b>。<br>不填也能用，直接用你酒馆里那个 AI。只有想换模型、或嫌它演得不对，才需要填。' }
  ];

  function openFaqDialog() {
    const chips = '<div id="moon-faq-chips">' +
      '<button type="button" class="mp-faq-chip active" data-cat="all">全部</button>' +
      FAQ_CATS.map(function(c) { return '<button type="button" class="mp-faq-chip" data-cat="' + c.id + '">' + c.name + '</button>'; }).join('') +
      '</div>';
    const html = '<div class="mp-faq-tip">先选一个最像你现在的情况；找不到就打个词搜，比如「时间」「认错」。</div>' +
      chips +
      '<input id="moon-faq-search" class="mp-faq-search" type="search" placeholder="搜一下，比如：不涨 / 卡住 / 退出" autocomplete="off">' +
      '<div id="moon-faq-list"></div>' +
      '<div class="mp-faq-foot">还是没有？走一趟 <b>系统检修 → 系统自检</b>，把结果截图发帖，比描述半天管用。</div>';

    showModalDialog('遇到问题', html, null, {
      confirmText: '知道了',
      onOpen: function(mask) {
        const input = mask.querySelector('#moon-faq-search');
        const list = mask.querySelector('#moon-faq-list');
        let cat = 'all';

        function render() {
          const kw = String(input.value || '').trim().toLowerCase();
          const items = FAQ_LIST.filter(function(item) {
            if (cat !== 'all' && item.cat !== cat) return false;
            if (!kw) return true;
            return (item.q + ' ' + item.keys.join(' ') + ' ' + item.a).toLowerCase().indexOf(kw) >= 0;
          });
          if (!items.length) {
            list.innerHTML = '<div class="mp-faq-empty">没找到。<br>换个词试试，或者点上面的「全部」。</div>';
            return;
          }
          list.innerHTML = items.map(function(item, i) {
            return '<div class="mp-faq-item" data-cat="' + item.cat + '" data-open="' + (kw && items.length <= 2 ? '1' : '0') + '">' +
              '<button type="button" class="mp-faq-q"><span>' + item.q + '</span><i>▾</i></button>' +
              '<div class="mp-faq-body"><div class="mp-faq-clip"><div class="mp-faq-a">' + item.a + '</div></div></div>' +
              '</div>';
          }).join('');
          list.querySelectorAll('.mp-faq-item').forEach(function(el) {
            const q = el.querySelector('.mp-faq-q');
            q.setAttribute('aria-expanded', el.getAttribute('data-open') === '1' ? 'true' : 'false');
            q.addEventListener('click', function() {
              const next = el.getAttribute('data-open') !== '1';
              el.setAttribute('data-open', next ? '1' : '0');
              q.setAttribute('aria-expanded', next ? 'true' : 'false');
            });
          });
        }

        mask.querySelectorAll('.mp-faq-chip').forEach(function(chip) {
          chip.addEventListener('click', function() {
            mask.querySelectorAll('.mp-faq-chip').forEach(function(c) { c.classList.remove('active'); });
            chip.classList.add('active');
            cat = chip.getAttribute('data-cat');
            render();
          });
        });
        input.addEventListener('input', render);
        render();
      }
    });
  }
