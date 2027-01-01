  /* ══════════════════════════════════════════════════════════════════════════
   * 85b-ui.js —— 「法式复古羊皮纸 · 塔罗星罗仪盘 + 简约复古文字游戏 UI」
   *
   * 设计定调：
   *   · 日夜双护眼主题：
   *     - 日间羊皮纸（默认）：暖米纸面 #f3ece0 + 棕褐墨色 #2b2118 + 古铜金 #7f5a30
   *     - 夜间烛光：暖胡桃暗纸 #1e1813 + 奶油纸墨 #ede3d2 + 暗金黄铜 #d4ad6c
   *   · 主页左栏：平面法式塔罗星罗仪盘（可拖拽/滚轮/拨杆旋转切换 5 档月相难度）+
   *     4 页速览（星盘 / 角色 / 事件 / 字数）+ 紧凑指引条。
   *   · 主页右栏：大白话 7 项功能入口（单色细线稿图标，零彩色 emoji），顶部丝带
   *     完整保留「星盘主页 / 街机小游戏 / 卡带机」。
   *   · 全部二级页、设置项、弹窗与引导卡：统一简约复古文字游戏书页风（细发丝线、
   *     书眉章节标题、扁平活版选项行、日夜自适应护眼对比）。
   *   · 护眼铁律：无纯黑、无纯白、无纯黑阴影、无 700 字重、无刺眼科幻霓虹。
   * ══════════════════════════════════════════════════════════════════════════ */

  function pocketFold(key, title, desc, body, open) {
    return '<section class="mp-fold" data-fold="' + key + '" data-open="' + (open ? '1' : '0') + '">' +
      '<button type="button" class="mp-fold-head" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="mp-fold-info"><span class="mp-fold-title">' + title + '</span>' +
        '<span class="mp-fold-desc">' + desc + '</span></span>' +
        '<span class="mp-fold-chev" aria-hidden="true">▾</span>' +
      '</button>' +
      '<div class="mp-fold-body"><div class="mp-fold-clip"><div class="mp-fold-inner">' + body + '</div></div></div>' +
    '</section>';
  }

  function bindPocketFolds(panel) {
    panel.querySelectorAll('.mp-fold-head').forEach(function(head) {
      head.addEventListener('click', function() {
        const fold = head.parentElement;
        if (!fold) return;
        const next = fold.getAttribute('data-open') !== '1';
        fold.setAttribute('data-open', next ? '1' : '0');
        head.setAttribute('aria-expanded', next ? 'true' : 'false');
      });
    });
  }

  function pocketRow(title, desc, control) {
    return '<div class="mp-set-row"><div class="mp-set-info">' +
      '<div class="mp-set-title">' + title + '</div>' +
      '<div class="mp-set-desc">' + desc + '</div></div>' +
      '<div class="mp-set-ctl">' + control + '</div></div>';
  }

  function injectPocketUI() {
    let el = mainDoc.getElementById('moon-pocket-ui');
    const head = mainDoc.head || mainDoc.documentElement;
    if (!el) {
      el = mainDoc.createElement('style');
      el.id = 'moon-pocket-ui';
    }
    const themePackEl = mainDoc.getElementById('moon-theme-pack-style');
    if (themePackEl && themePackEl.parentNode === head) {
      if (el.nextSibling !== themePackEl) head.insertBefore(el, themePackEl);
    } else if (head.lastChild !== el) {
      head.appendChild(el);
    }
    if (el.getAttribute('data-ready') === '8') return;
    el.setAttribute('data-ready', '8');
    el.textContent = `
/* ══════════════════════════════════════════════════════════════════════════
 * 85b-ui.js —— 「法式复古羊皮纸（日夜双护眼）+ 简约复古文字游戏 UI」
 * ══════════════════════════════════════════════════════════════════════════ */
#moon-phase-panel,
#moon-modal-mask,
.mp-tour-layer,
#moon-firstboot-mask,
#moon-rhud,
#moon-rhud-ball {
  --mp-sur: #f3ece0;
  --mp-sur-low: #ece3d3;
  --mp-sur-mid: #e4d8c3;
  --mp-sur-high: #dbcdb4;
  --mp-ink: #2b2118;
  --mp-ink-2: #5c4b3b;
  --mp-ink-3: #7d6a56;
  --mp-pri: #4b382a;
  --mp-on-pri: #f6efe4;
  --mp-brass: #7f5a30;
  --mp-brass-soft: rgba(127, 90, 48, .12);
  --mp-eclipse: #943d2e;
  --mp-outline: #bfa98e;
  --mp-outline-soft: #d5c5ab;
  --mp-moon-lit: #f7f0e2;
  --mp-moon-disk: #3c2e22;
  --mp-dial-bg: #eee5d4;
  --mp-backdrop: rgba(34, 26, 19, .62);
  --mp-shadow: rgba(34, 25, 17, .24);
  --mp-glow: radial-gradient(circle at 28% 22%, rgba(252, 246, 236, .55), rgba(214, 196, 168, .18) 72%);
  --mp-fg: #2b2118;
  --mp-fg-2: #5c4b3b;
  --mp-fg-3: #7d6a56;
  --k-lcd-hi: #2b2118;
  --k-lcd-ink: #4b382a;
  --k-lcd-muted: #7d6a56;
  --k-lcd-line: #d5c5ab;
  --k-font-serif: "Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --k-font-body: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, sans-serif;
  --k-ease: cubic-bezier(.16, 1, .3, 1);
}

#moon-phase-panel[data-mp-theme="night"],
:root[data-mp-parchment="night"] #moon-phase-panel,
:root[data-mp-parchment="night"] #moon-modal-mask,
:root[data-mp-parchment="night"] .mp-tour-layer,
:root[data-mp-parchment="night"] #moon-firstboot-mask,
:root[data-mp-parchment="night"] #moon-rhud,
:root[data-mp-parchment="night"] #moon-rhud-ball {
  --mp-sur: #1e1813;
  --mp-sur-low: #261e18;
  --mp-sur-mid: #2f261e;
  --mp-sur-high: #3a3026;
  --mp-ink: #ede3d2;
  --mp-ink-2: #c5b59e;
  --mp-ink-3: #968571;
  --mp-pri: #cfa666;
  --mp-on-pri: #1e160e;
  --mp-brass: #d4ad6c;
  --mp-brass-soft: rgba(212, 173, 108, .11);
  --mp-eclipse: #d26d54;
  --mp-outline: #5e4d3b;
  --mp-outline-soft: #43372b;
  --mp-moon-lit: #f2e5cb;
  --mp-moon-disk: #221a14;
  --mp-dial-bg: #231b15;
  --mp-backdrop: rgba(14, 10, 7, .82);
  --mp-shadow: rgba(12, 8, 5, .74);
  --mp-glow: radial-gradient(circle at 28% 24%, rgba(212, 173, 108, .08), rgba(14, 10, 7, .28) 74%);
  --mp-fg: #ede3d2;
  --mp-fg-2: #c5b59e;
  --mp-fg-3: #968571;
  --k-lcd-hi: #ede3d2;
  --k-lcd-ink: #d4ad6c;
  --k-lcd-muted: #968571;
  --k-lcd-line: #43372b;
}

#moon-phase-panel[data-mp-theme="day"] .mp-art-night { display: none; }
#moon-phase-panel[data-mp-theme="night"] .mp-art-day { display: none; }

/* ── 遮罩层 ─────────────────────────────────────────────────────────────── */
#moon-phase-mask {
  position: fixed !important;
  inset: 0 !important;
  top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
  width: 100vw !important; max-width: 100vw !important;
  height: 100dvh !important;
  margin: 0 !important;
  transform: none !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
  z-index: 2147483600 !important;
  background: var(--mp-backdrop, rgba(34, 26, 19, .62)) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
}
:root[data-mp-parchment="night"] #moon-phase-mask {
  background: rgba(14, 10, 7, .82) !important;
}

/* ── 新手聚光灯引导层（同步日夜羊皮纸/烛光书签卡） ─────────────────────── */
.mp-tour-layer {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483630 !important;
  pointer-events: none !important;
}
.mp-tour-spot {
  position: fixed !important;
  border: 2px solid var(--mp-brass, #7f5a30) !important;
  border-radius: 5px !important;
  box-shadow: 0 0 0 9999px rgba(24, 18, 12, .68) !important;
  transition: left 220ms var(--k-ease), top 220ms var(--k-ease), width 220ms var(--k-ease), height 220ms var(--k-ease);
  pointer-events: none !important;
}
.mp-tour-spot.no-anim { transition: none !important; }
.mp-tour-live {
  position: absolute !important;
  width: 1px !important; height: 1px !important;
  margin: -1px !important; padding: 0 !important; border: 0 !important;
  overflow: hidden !important; clip-path: inset(50%) !important;
  white-space: nowrap !important;
}
.mp-tour-card {
  position: fixed !important;
  left: 16px; top: auto; bottom: 16px;
  width: min(356px, calc(100vw - 32px));
  box-sizing: border-box !important;
  max-height: min(58dvh, 440px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 16px 18px 15px;
  font-family: var(--k-font-body) !important;
  border: 1px solid var(--mp-outline) !important;
  border-radius: 5px !important;
  background: var(--mp-sur) !important;
  color: var(--mp-ink) !important;
  box-shadow: inset 0 0 0 3px var(--mp-sur), inset 0 0 0 4px var(--mp-outline-soft), 0 18px 44px -10px var(--mp-shadow) !important;
  pointer-events: auto !important;
}
.mp-tour-step {
  display: flex; align-items: center; gap: 6px;
  font: 600 10.5px/1.2 var(--k-font-serif);
  letter-spacing: .08em; color: var(--mp-brass); margin-bottom: 8px;
}
.mp-tour-dots { display: flex; gap: 4px; margin-left: auto; }
.mp-tour-dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--mp-outline-soft); }
.mp-tour-dots i.on { background: var(--mp-brass); }
.mp-tour-title { font: 600 14px/1.4 var(--k-font-serif); color: var(--mp-ink); margin-bottom: 6px; }
.mp-tour-text { font: 12px/1.65 var(--k-font-body); color: var(--mp-ink-2); text-wrap: pretty; }
.mp-tour-text b { color: var(--mp-ink); font-weight: 600; }
.mp-tour-foot { display: flex; align-items: center; gap: 7px; margin-top: 13px; padding-top: 10px; border-top: 1px solid var(--mp-outline-soft); }
.mp-tour-skip {
  border: 0 !important; background: transparent !important; color: var(--mp-ink-3) !important;
  font: 11px/1.4 var(--k-font-body); text-decoration: underline;
  text-underline-offset: 2px; cursor: pointer; padding: 4px 2px; margin-right: auto;
}
.mp-tour-skip:hover { color: var(--mp-ink) !important; }
.mp-tour-nav {
  min-height: 34px; padding: 5px 13px;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 600 11.5px/1.2 var(--k-font-body);
  cursor: pointer;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
.mp-tour-nav.primary {
  border-color: var(--mp-pri) !important;
  background: var(--mp-pri) !important;
  color: var(--mp-on-pri) !important;
}

/* 防止酒馆全局 CSS 拉伸复选框/单选框 */
#moon-modal-mask input[type="checkbox"],
#moon-modal-mask input[type="radio"],
#moon-phase-panel input[type="checkbox"],
#moon-phase-panel input[type="radio"] {
  width: 16px !important; height: 16px !important;
  min-width: 16px !important; min-height: 16px !important;
  max-width: 16px !important; max-height: 16px !important;
  flex: 0 0 16px !important; margin: 0 !important; padding: 0 !important;
  accent-color: var(--mp-brass) !important; vertical-align: middle !important;
}

/* ══ 主面板外壳：法式羊皮纸精装书页框 ══ */
#moon-phase-mask #moon-phase-panel {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  padding: 0 !important;
  overflow: hidden !important;
  width: min(1080px, 95vw) !important;
  max-width: 1080px !important;
  max-height: 92dvh !important;
  background-color: var(--mp-sur) !important;
  background-image: var(--mp-glow) !important;
  border: 1px solid var(--mp-outline) !important;
  outline: 0 !important;
  border-radius: 5px !important;
  color: var(--mp-ink) !important;
  font-family: var(--k-font-body) !important;
  font-size: 12.5px !important;
  line-height: 1.55 !important;
  text-wrap: pretty;
  box-shadow: 0 24px 64px -16px var(--mp-shadow) !important;
  overscroll-behavior: contain !important;
  -webkit-overflow-scrolling: touch;
}
#moon-phase-mask #moon-phase-panel::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: .14;
  background-image:
    repeating-linear-gradient(0deg, transparent 0 4px, var(--mp-brass-soft) 4px 5px),
    repeating-linear-gradient(90deg, transparent 0 6px, var(--mp-brass-soft) 6px 7px);
}
#moon-phase-panel .mp-inner-rule {
  position: absolute; inset: 8px; pointer-events: none; z-index: 1;
  border: 1px solid var(--mp-outline-soft); border-radius: 2px;
}
#moon-phase-panel .mp-corner {
  position: absolute; width: 20px; height: 20px; pointer-events: none; z-index: 2;
  color: var(--mp-brass); opacity: .82;
}
#moon-phase-panel .mp-corner.tl { top: 5px; left: 5px; }
#moon-phase-panel .mp-corner.tr { top: 5px; right: 5px; transform: scaleX(-1); }
#moon-phase-panel .mp-corner.bl { bottom: 5px; left: 5px; transform: scaleY(-1); }
#moon-phase-panel .mp-corner.br { bottom: 5px; right: 5px; transform: scale(-1); }

#moon-phase-panel :is(button, input, select, textarea) { font-family: inherit; }
#moon-phase-panel :is(button, .mp-menu-card, .mp-fold-head, .mp-lcd-quick-tab):focus-visible {
  outline: 2px solid var(--mp-brass) !important;
  outline-offset: 1px !important;
}

/* ── 顶部书眉 ───────────────────────────────────────────────────────────── */
#moon-phase-mask .mp-os-hud.mp-head {
  position: relative !important;
  z-index: 3;
  flex: 0 0 auto;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 10px !important;
  margin: 0 9px !important;
  padding: 13px 16px 10px !important;
  background: transparent !important;
  border-bottom: 1px solid var(--mp-outline-soft) !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-head::after { display: none !important; }
#moon-phase-panel .mp-head-left {
  display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1 1 auto;
}
#moon-phase-panel .mp-update-hitbox {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 9px !important;
  min-width: 0 !important;
  overflow: hidden !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  flex: 0 1 auto !important;
  max-width: none !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  cursor: pointer;
}
#moon-phase-panel .mp-head-seal {
  width: 30px; height: 30px; flex: 0 0 30px;
  border-radius: 50%;
  border: 1px solid var(--mp-outline);
  background: var(--mp-sur-low);
  display: grid; place-items: center;
  color: var(--mp-brass);
}
#moon-phase-panel .mp-brand {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  justify-content: center !important;
  gap: 1px !important;
  min-width: 0 !important;
  flex: 0 1 auto !important;
  text-align: left !important;
}
#moon-phase-panel .mp-update-hitbox .mp-title,
#moon-phase-panel .mp-head .mp-title {
  display: block !important;
  flex: 0 0 auto !important;
  height: auto !important;
  min-height: 0 !important;
  max-width: 100% !important;
  font: 600 15.5px/1.25 var(--k-font-serif) !important;
  letter-spacing: .04em !important;
  color: var(--mp-ink) !important;
  text-shadow: none !important;
  white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
}
#moon-phase-panel .mp-head .mp-brand-sub {
  display: block !important;
  flex: 0 0 auto !important;
  height: auto !important;
  max-width: 100% !important;
  font: 10.5px/1.25 var(--k-font-body) !important;
  color: var(--mp-ink-3) !important;
  white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
}
#moon-phase-panel .mp-head .mp-badge {
  flex: 0 0 auto;
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 7px !important;
  border-radius: 2px !important;
  border: 1px solid var(--mp-outline-soft) !important;
  background: var(--mp-sur-low) !important;
  color: var(--mp-ink-2) !important;
  font: 600 10.5px/1.2 var(--k-font-body) !important;
  font-variant-numeric: tabular-nums;
  box-shadow: none !important;
  white-space: nowrap; cursor: pointer;
}
#moon-phase-panel .mp-head .mp-badge:hover { border-color: var(--mp-brass) !important; color: var(--mp-ink) !important; }
#moon-phase-panel .mp-head .mp-badge-new {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 1px 4px; border-radius: 2px;
  background: var(--mp-eclipse); color: var(--mp-on-pri);
  font: 600 9px/1.1 var(--k-font-body);
}

#moon-phase-panel .mp-head-tools {
  display: flex; align-items: center; gap: 6px; flex: 0 0 auto; flex-wrap: wrap;
}
#moon-phase-panel .mp-parchment-switch {
  display: inline-flex; padding: 2px; gap: 2px;
  border: 1px solid var(--mp-outline); border-radius: 999px;
  background: var(--mp-sur-low);
}
#moon-phase-panel .mp-ptheme-btn {
  border: 0 !important; background: transparent !important; color: var(--mp-ink-2) !important;
  font: 500 11.5px/1.2 var(--k-font-body) !important;
  padding: 4px 10px !important; border-radius: 999px !important;
  cursor: pointer; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
  transition: background .15s ease, color .15s ease;
}
#moon-phase-panel .mp-ptheme-btn.on {
  background: var(--mp-pri) !important;
  color: var(--mp-on-pri) !important;
  font-weight: 600 !important;
}
#moon-phase-panel .mp-head-btn {
  min-height: 28px; padding: 4px 10px !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 500 11.5px/1.2 var(--k-font-body) !important;
  cursor: pointer; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-head-btn:hover { background: var(--mp-sur-mid) !important; border-color: var(--mp-brass) !important; }
#moon-phase-panel .mp-head-btn.is-ok { border-color: var(--mp-brass) !important; color: var(--mp-brass) !important; font-weight: 600 !important; }
#moon-phase-panel .mp-head .mp-close {
  width: 28px !important; height: 28px !important; flex: 0 0 28px;
  display: grid; place-items: center; padding: 0 !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink-2) !important;
  font: 600 13px/1 var(--k-font-body) !important;
  box-shadow: none !important; cursor: pointer;
}
#moon-phase-panel .mp-head .mp-close:hover {
  background: var(--mp-pri) !important;
  color: var(--mp-on-pri) !important;
  border-color: var(--mp-pri) !important;
}

/* ── 顶部紧凑模式丝带（星盘主页 / 街机小游戏 / 卡带机） ─────────────────── */
#moon-phase-mask #moon-phase-panel .mp-mode-ribbon {
  position: relative; z-index: 3; flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin: 0 9px;
  padding: 6px 16px;
  border-bottom: 1px solid var(--mp-outline-soft);
  background: var(--mp-sur-low);
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch button {
  min-height: 28px !important;
  padding: 4px 12px !important;
  border: 1px solid var(--mp-outline-soft) !important;
  border-radius: 3px !important;
  background: var(--mp-sur) !important;
  color: var(--mp-ink-2) !important;
  font: 500 11.5px/1.2 var(--k-font-body) !important;
  box-shadow: none !important;
  cursor: pointer; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch button:hover {
  border-color: var(--mp-brass) !important; color: var(--mp-ink) !important;
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch button.active {
  background: var(--mp-pri) !important;
  border-color: var(--mp-pri) !important;
  color: var(--mp-on-pri) !important;
  font-weight: 600 !important;
}
#moon-phase-panel .mp-ribbon-meta {
  font: 11px/1.2 var(--k-font-body); color: var(--mp-ink-3);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* ── 主体容器 ───────────────────────────────────────────────────────────── */
#moon-phase-mask .mp-os-shell {
  position: relative; z-index: 3;
  flex: 1 1 auto; min-height: 0;
  display: flex !important; flex-direction: column !important;
  overflow: hidden;
}
#moon-phase-mask .mp-os-main {
  flex: 1 1 auto; min-width: 0; min-height: 0;
  overflow-y: auto; overflow-x: hidden;
  padding: 14px 24px 16px !important;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--mp-outline) transparent;
}
#moon-phase-panel .mp-book-home {
  display: grid;
  grid-template-columns: minmax(410px, 1.08fr) minmax(320px, 1fr);
  gap: 22px;
  align-items: start;
}
#moon-phase-panel .mp-book-home.is-subpage {
  display: block;
  max-width: 820px;
  margin: 0 auto;
}

/* ── 左栏：法式复古旅行手帐本（严守 scroll.test.mjs：contain:paint + isolation + 横线与装订线全写在 ::before） ── */
#moon-phase-mask #moon-phase-panel .mp-lcd-card {
  position: relative !important;
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  box-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
  contain: paint !important;
  isolation: isolate !important;
  padding: 10px 14px 10px 26px !important;
  background: var(--mp-sur) !important;
  border: 1px solid var(--mp-outline) !important;
  border-left: 4px solid var(--mp-brass) !important;
  border-radius: 2px 6px 6px 2px !important;
  color: var(--mp-ink) !important;
  font: 12px/1.55 var(--k-font-body) !important;
  box-shadow: inset 3px 0 0 var(--mp-sur-low), inset 4px 0 0 var(--mp-outline-soft), 2px 3px 0 var(--mp-sur-mid) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image:
    linear-gradient(90deg, transparent 17px, var(--mp-brass-soft) 17px, var(--mp-brass-soft) 18px, transparent 18px),
    repeating-linear-gradient(180deg, transparent 0, transparent 25px, var(--mp-outline-soft) 25px, var(--mp-outline-soft) 26px);
  background-size: 100% 100%, 100% 26px;
  opacity: .46;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen > * { position: relative; z-index: 1; }
#moon-phase-mask #moon-phase-panel .mp-jrnl-spine {
  position: absolute !important;
  left: 5px; top: 48px; bottom: 44px; width: 8px;
  display: flex; flex-direction: column; justify-content: space-between; align-items: center;
  z-index: 2; pointer-events: none;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-spine i {
  display: block; width: 7px; height: 7px; border-radius: 50%;
  border: 1.25px solid var(--mp-brass);
  background: var(--mp-sur-mid);
  box-shadow: inset 0 1px 1px var(--mp-outline-soft);
}

/* 顶部四枚手帐书签索引页签 */
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs {
  display: grid !important;
  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  gap: 4px !important;
  margin: 0 0 10px !important;
  padding: 0 0 0 !important;
  border-bottom: 1px solid var(--mp-outline) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab {
  min-height: 29px; padding: 5px 4px 5px !important;
  border: 1px solid var(--mp-outline-soft) !important;
  border-bottom: 0 !important;
  border-radius: 5px 5px 0 0 !important;
  background: var(--mp-sur-mid) !important;
  color: var(--mp-ink-2) !important;
  font: 500 11.5px/1.2 var(--k-font-serif) !important;
  letter-spacing: .03em;
  cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab:hover {
  border-color: var(--mp-brass) !important; color: var(--mp-ink) !important; background: var(--mp-sur-low) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab.active {
  background: var(--mp-sur) !important;
  color: var(--mp-ink) !important;
  border-color: var(--mp-brass) !important;
  box-shadow: inset 0 2px 0 var(--mp-brass) !important;
  font-weight: 600 !important;
  position: relative;
  margin-bottom: -1px;
  padding-bottom: 6px !important;
}

#moon-phase-mask #moon-phase-panel .mp-lcd-viewport {
  flex: 1 1 auto;
  overflow-y: auto; overflow-x: hidden;
  overscroll-behavior: contain;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-pages,
#moon-phase-mask #moon-phase-panel .mp-lcd-page { min-height: 0 !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-page { display: none; }
#moon-phase-mask #moon-phase-panel .mp-lcd-page.active { display: block; }

/* ── 平面法式塔罗星罗仪盘 SVG & 控件 ────────────────────────────────────── */
#moon-phase-panel .mp-astro-wrap {
  display: flex; flex-direction: column; align-items: center; gap: 5px;
}
#moon-phase-panel .mp-astro-shell {
  position: relative;
  width: min(332px, 40vh, 100%);
  aspect-ratio: 1 / 1;
  contain: layout style;
  user-select: none; -webkit-user-select: none;
  touch-action: none;
  cursor: grab;
}
#moon-phase-panel .mp-astro-shell.dragging { cursor: grabbing; }
#moon-phase-panel .mp-astro-art {
  position: absolute;
  left: -6.087%; top: -6.9565%;
  width: 112.1739%; height: 112.1739%;
  object-fit: contain;
  pointer-events: none;
  user-select: none; -webkit-user-drag: none;
}
#moon-phase-panel .mp-astro-svg { width: 100%; height: 100%; display: block; overflow: visible; }
#moon-phase-panel .mp-astro-layer { position: absolute; inset: 0; }
#moon-phase-panel .mp-astro-rot {
  transform-origin: 50% 53.2609%;
  backface-visibility: hidden; -webkit-backface-visibility: hidden;
}
#moon-phase-panel .mp-lcd-page.active .mp-astro-rot { will-change: transform; }
#moon-phase-panel .mp-astro-pe-none,
#moon-phase-panel #moon-astro-wheel { pointer-events: none; }
#moon-phase-panel #moon-astro-wheel .mp-astro-node { pointer-events: auto; }
#moon-phase-panel .mp-c-stroke { stroke: var(--mp-brass); fill: none; }
#moon-phase-panel .mp-c-stroke-soft { stroke: var(--mp-outline); fill: none; }
#moon-phase-panel .mp-c-stroke-faint { stroke: var(--mp-outline-soft); fill: none; }
#moon-phase-panel .mp-c-ink { fill: var(--mp-ink); }
#moon-phase-panel .mp-c-surface { fill: var(--mp-sur); }
#moon-phase-panel .mp-c-dial-bg { fill: var(--mp-dial-bg); }
#moon-phase-panel .mp-c-brass-fill { fill: var(--mp-brass); }
#moon-phase-panel .mp-c-moon-lit { fill: var(--mp-moon-lit); }
#moon-phase-panel .mp-c-moon-disk { fill: var(--mp-moon-disk); }
#moon-phase-panel .mp-c-eclipse { stroke: var(--mp-eclipse); fill: none; }
#moon-phase-panel .mp-astro-node { cursor: pointer; }
#moon-phase-panel .mp-astro-node:hover .mp-astro-node-ring { stroke: var(--mp-ink); stroke-width: 1.5; }

#moon-phase-panel .mp-astro-hint {
  font: 11px/1.3 var(--k-font-body); color: var(--mp-ink-3); text-align: center;
}
#moon-phase-panel .mp-astro-hint b { color: var(--mp-brass); font-weight: 600; }

#moon-phase-panel .mp-rotary-rail {
  width: min(392px, 100%);
  padding: 7px 10px 8px;
  border: 1px solid var(--mp-outline-soft);
  background: var(--mp-sur);
  border-radius: 4px;
}
#moon-phase-panel .mp-rotary-track {
  position: relative; height: 20px; display: flex; align-items: center;
  contain: layout paint;
  cursor: pointer; touch-action: none;
}
#moon-phase-panel .mp-rotary-line {
  position: absolute; left: 9px; right: 9px; height: 1.5px;
  background: var(--mp-outline);
}
#moon-phase-panel .mp-rotary-line::after {
  content: ""; position: absolute; left: 0; right: 0; top: 3px; height: 1px;
  background: var(--mp-outline-soft);
}
#moon-phase-panel .mp-rotary-stops {
  position: relative; width: 100%; display: flex; justify-content: space-between;
  padding: 0 5px; z-index: 1;
}
#moon-phase-panel .mp-rotary-stop {
  width: 10px; height: 10px; border-radius: 50%;
  border: 1.25px solid var(--mp-brass); background: var(--mp-sur);
  cursor: pointer; padding: 0;
  transition: transform .14s ease, background .14s ease;
}
#moon-phase-panel .mp-rotary-stop.on { background: var(--mp-brass); transform: scale(1.2); }
#moon-phase-panel .mp-rotary-knob {
  position: absolute; top: 50%; width: 16px; height: 16px;
  transform: translate(-50%, -50%) rotate(45deg);
  border: 1.5px solid var(--mp-pri);
  background: var(--mp-sur-high);
  box-shadow: inset 0 0 0 2px var(--mp-brass);
  z-index: 2; pointer-events: none;
  transition: left .18s cubic-bezier(.22, 1, .36, 1);
}
#moon-phase-panel .mp-rotary-knob.dragging { transition: none; }

#moon-phase-panel .mp-astro-pills {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 3px;
  margin-top: 6px;
}
#moon-phase-panel .mp-astro-pill {
  border: 1px solid transparent !important; background: transparent !important; color: var(--mp-ink-2) !important;
  font: 500 10.5px/1.2 var(--k-font-body) !important; padding: 4px 2px !important;
  border-radius: 3px !important; cursor: pointer; text-align: center; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-astro-pill:hover { border-color: var(--mp-outline) !important; color: var(--mp-ink) !important; }
#moon-phase-panel .mp-astro-pill.on {
  background: var(--mp-pri) !important; color: var(--mp-on-pri) !important;
  border-color: var(--mp-pri) !important; font-weight: 600 !important;
}

#moon-phase-panel .mp-astro-readout {
  width: min(392px, 100%); text-align: center;
}
#moon-phase-panel .mp-astro-badge-row {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 2px 11px; border: 1px solid var(--mp-outline);
  background: var(--mp-sur); border-radius: 2px; margin-bottom: 3px;
}
#moon-phase-panel .mp-astro-title { font: 600 13.5px/1.3 var(--k-font-serif); letter-spacing: .05em; color: var(--mp-ink); }
#moon-phase-panel .mp-astro-mul { font: 11px/1.2 var(--k-font-body); color: var(--mp-brass); font-variant-numeric: tabular-nums; }
#moon-phase-panel .mp-astro-desc { font: 11.5px/1.45 var(--k-font-body); color: var(--mp-ink-2); }

#moon-phase-panel .mp-astro-world-strip {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 10px;
  margin-top: 8px; padding: 6px 9px;
  border-top: 1px solid var(--mp-outline-soft);
  border-bottom: 1px solid var(--mp-outline-soft);
  background: var(--mp-sur);
  font: 11px/1.4 var(--k-font-body); color: var(--mp-ink-2);
}
#moon-phase-panel .mp-lcd-world-time { font-weight: 600; color: var(--mp-ink); }
#moon-phase-panel .mp-astro-roster-note { color: var(--mp-ink-3); }

/* 紧凑指引条（兼容 U01 / U06） */
#moon-phase-mask #moon-phase-panel .mp-guide {
  display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important;
  margin: 8px 0 2px !important; padding: 8px 10px !important;
  border: 1px solid var(--mp-outline) !important;
  border-left: 3px solid var(--mp-brass) !important;
  border-radius: 3px !important;
  background: var(--mp-sur) !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-guide-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
#moon-phase-panel .mp-guide-eyebrow {
  display: inline-block; align-self: flex-start;
  padding: 1px 6px; border-radius: 2px;
  background: var(--mp-sur-mid); color: var(--mp-brass) !important;
  font: 600 10px/1.25 var(--k-font-body);
}
#moon-phase-panel .mp-guide-title { font: 600 12.5px/1.35 var(--k-font-serif); color: var(--mp-ink) !important; }
#moon-phase-panel .mp-guide-desc { font: 11px/1.45 var(--k-font-body); color: var(--mp-ink-2) !important; }
#moon-phase-panel .mp-guide-link {
  align-self: flex-start;
  border: 0 !important; background: transparent !important; color: var(--mp-brass) !important;
  font: 11px/1.25 var(--k-font-body); text-decoration: underline; text-underline-offset: 2px;
  cursor: pointer; padding: 0; margin-top: 2px;
}
#moon-phase-panel .mp-guide-cta {
  min-height: 32px; padding: 6px 12px !important;
  border: 1px solid var(--mp-pri) !important; border-radius: 3px !important;
  background: var(--mp-pri) !important; color: var(--mp-on-pri) !important;
  font: 600 11.5px/1.2 var(--k-font-body) !important;
  white-space: nowrap; cursor: pointer;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-guide-cta:hover { opacity: .9; }

/* 左侧 2-4 页（角色观察日记 / 故事进展手记 / 字数记录） */
#moon-phase-mask #moon-phase-panel .mp-lcd-character-head,
#moon-phase-mask #moon-phase-panel .mp-lcd-token-head {
  display: flex; justify-content: space-between; align-items: center; gap: 8px;
  padding-bottom: 7px; margin-bottom: 9px;
  border-bottom: 1px dashed var(--mp-outline) !important;
  font: 600 13px/1.3 var(--k-font-serif); letter-spacing: .04em; color: var(--mp-brass);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-head-title {
  color: var(--mp-brass); font: 600 13px/1.3 var(--k-font-serif);
}
#moon-phase-mask #moon-phase-panel .mp-lcd-character-select {
  min-height: 28px !important; padding: 3px 9px !important;
  border: 1px solid var(--mp-brass) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 600 12px/1.2 var(--k-font-serif) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-page-title {
  font: 600 13px/1.3 var(--k-font-serif); color: var(--mp-ink);
  padding-bottom: 6px; margin-bottom: 7px; border-bottom: 1px solid var(--mp-outline-soft);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-empty {
  padding: 16px 12px; margin: 4px 0 8px;
  border: 1px dashed var(--mp-outline); border-radius: 4px;
  background: var(--mp-sur-low); text-align: center;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-empty-title {
  font: 600 13.5px/1.4 var(--k-font-serif); color: var(--mp-ink); margin-bottom: 4px;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-empty-sub {
  font: 11.5px/1.55 var(--k-font-body); color: var(--mp-ink-2);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-wait {
  margin: 0 0 9px; padding: 8px 10px;
  border: 1px dashed var(--mp-brass); border-radius: 3px;
  background: var(--mp-sur-low); font-size: 11px; line-height: 1.55; color: var(--mp-ink);
}
/* 角色日记抬头：火漆心情章 + 衬线大名 + 印签 */
#moon-phase-mask #moon-phase-panel .mp-jrnl-hero {
  display: flex; align-items: center; gap: 11px;
  padding: 4px 2px 10px; margin-bottom: 4px;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-mood-seal {
  width: 42px; height: 42px; flex: 0 0 42px;
  display: grid; place-items: center; border-radius: 50%;
  border: 1.5px solid var(--mp-brass);
  background: var(--mp-sur-low);
  color: var(--mp-brass);
  box-shadow: inset 0 0 0 2px var(--mp-sur), inset 0 0 0 3px var(--mp-outline-soft);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-mood-seal.is-angry {
  border-color: var(--mp-eclipse); color: var(--mp-eclipse);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-hero-meta {
  flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-name-row {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-name {
  font: 600 16px/1.25 var(--k-font-serif); letter-spacing: .04em; color: var(--mp-ink);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-stage-badge {
  display: inline-flex; align-items: center;
  padding: 1px 7px; border-radius: 2px;
  border: 1px solid var(--mp-brass);
  background: var(--mp-sur-mid); color: var(--mp-ink);
  font: 600 10.5px/1.35 var(--k-font-serif); letter-spacing: .04em;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-tags {
  display: flex; flex-wrap: wrap; gap: 5px;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-tag {
  padding: 1px 6px; border-radius: 2px;
  border: 1px solid var(--mp-outline-soft);
  background: var(--mp-sur-low); color: var(--mp-ink-2);
  font: 10.5px/1.35 var(--k-font-body);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-tag.is-here {
  border-color: var(--mp-brass); color: var(--mp-ink);
}
/* 钢笔墨水好感刻度条 */
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter {
  margin: 2px 0 9px;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 8px;
  margin-bottom: 4px; font: 11px/1.3 var(--k-font-body); color: var(--mp-ink-3);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter-head b {
  font: 600 11.5px/1.3 var(--k-font-serif); color: var(--mp-ink); font-variant-numeric: tabular-nums;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter-track {
  position: relative; height: 7px; border-radius: 2px;
  border: 1px solid var(--mp-outline);
  background: var(--mp-sur-low); overflow: hidden;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter-fill {
  display: block; height: 100%;
  background: var(--mp-brass);
  transition: width 260ms var(--k-ease);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter-fill.is-neg {
  background: var(--mp-eclipse);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-meter-track i {
  position: absolute; top: 0; bottom: 0; width: 1px;
  background: var(--mp-sur); opacity: .75; pointer-events: none;
}
/* 四栏钢笔手写账目表 */
#moon-phase-mask #moon-phase-panel .mp-lcd-stats {
  display: grid !important; grid-template-columns: repeat(4, 1fr) !important; gap: 0 !important;
  padding: 6px 0 !important; margin: 2px 0 8px !important;
  border-top: 1px solid var(--mp-outline) !important;
  border-bottom: 1px solid var(--mp-outline) !important;
  background: transparent !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-stats span {
  padding: 2px 4px !important; border: 0 !important; border-right: 1px dashed var(--mp-outline-soft) !important;
  border-radius: 0 !important; background: transparent !important;
  text-align: center !important; font-size: 10.5px !important; color: var(--mp-ink-3) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-stats span:last-child { border-right: 0 !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats b {
  display: block !important; font: 600 13.5px/1.35 var(--k-font-serif) !important;
  color: var(--mp-ink) !important; font-variant-numeric: tabular-nums;
}
/* 手帐边栏批注（昵称 / 专属称呼 / 今日衣着） */
#moon-phase-mask #moon-phase-panel .mp-jrnl-marginalia {
  display: flex; flex-direction: column; gap: 4px; margin: 0 0 9px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-identity-chip {
  display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
  margin-top: 0; padding: 4px 8px;
  border: 0 !important; border-left: 2px solid var(--mp-brass) !important;
  background: var(--mp-sur-low) !important; font-size: 11px; color: var(--mp-ink-2);
}
#moon-phase-mask #moon-phase-panel .mp-lcd-identity-chip b {
  font: 600 11.5px/1.35 var(--k-font-serif); color: var(--mp-ink);
}
/* 夹页便签纸条「偷偷记下的心里话」 */
#moon-phase-mask #moon-phase-panel .mp-lcd-voice.mp-jrnl-note {
  position: relative;
  padding: 11px 12px 10px !important; margin: 12px 0 8px !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  box-shadow: 1px 2px 0 var(--mp-sur-mid) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-voice.mp-jrnl-note::before {
  content: '';
  position: absolute; top: -5px; left: 50%;
  width: 58px; height: 9px;
  transform: translateX(-50%) rotate(-1.2deg);
  background: var(--mp-brass-soft);
  border: 1px solid var(--mp-outline-soft);
  pointer-events: none;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-note-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 8px;
  margin-bottom: 5px; padding-bottom: 4px;
  border-bottom: 1px dashed var(--mp-outline-soft);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-note-head small {
  font: 600 11.5px/1.2 var(--k-font-serif); color: var(--mp-brass);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-note-head span {
  font: 10px/1.2 var(--k-font-body); color: var(--mp-ink-3);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-note-body {
  font: 12.5px/1.7 var(--k-font-serif); color: var(--mp-ink);
  text-wrap: pretty;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-quote {
  font: 600 16px/1 var(--k-font-serif); color: var(--mp-brass); margin-right: 3px;
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-note-empty {
  font: 11.5px/1.6 var(--k-font-body); color: var(--mp-ink-3);
}
/* 故事进展手记卡片 */
#moon-phase-mask #moon-phase-panel .mp-lcd-event-meta {
  font: 11px/1.5 var(--k-font-serif); color: var(--mp-ink-2);
  padding: 2px 0 5px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-event-entry {
  padding: 9px 11px !important; margin: 6px 0 !important;
  border: 1px solid var(--mp-outline) !important; border-left: 3px solid var(--mp-brass) !important;
  border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  line-height: 1.65 !important; font-size: 12px !important;
}
/* 日记页脚铅笔小批注（柔化旧版亮色内联调试色，日夜都温润可读） */
#moon-phase-mask #moon-phase-panel .mp-jrnl-foot {
  margin-top: 8px; padding-top: 6px;
  border-top: 1px dashed var(--mp-outline-soft);
}
#moon-phase-mask #moon-phase-panel .mp-jrnl-foot .mp-lcd-settle,
#moon-phase-mask #moon-phase-panel .mp-jrnl-foot .mp-lcd-inject {
  margin-top: 2px !important; font-size: 10.5px !important; line-height: 1.5 !important;
  color: var(--mp-ink-3) !important;
}
:root:not([data-mp-parchment="night"]) #moon-phase-mask #moon-phase-panel .mp-jrnl-foot [style*="color:#fbbf24"] {
  color: var(--mp-brass) !important;
}
:root:not([data-mp-parchment="night"]) #moon-phase-mask #moon-phase-panel .mp-jrnl-foot [style*="color:#6ee7b7"] {
  color: #2f6b47 !important;
}
:root:not([data-mp-parchment="night"]) #moon-phase-mask #moon-phase-panel .mp-jrnl-foot [style*="color:#7dd3fc"] {
  color: var(--mp-ink-2) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-pixel-face {
  background: var(--mp-sur) !important; border: 1px solid var(--mp-outline-soft) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-pixel-face i.on { background: var(--mp-brass) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-small-btn {
  padding: 3px 9px !important; min-height: 26px;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 500 11px/1.2 var(--k-font-body) !important; cursor: pointer;
}
#moon-phase-mask #moon-phase-panel #moon-token-box,
#moon-phase-mask #moon-phase-panel #moon-token-box * { color: var(--mp-ink) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav {
  display: grid !important; grid-template-columns: 32px 1fr 32px !important;
  align-items: center !important; gap: 6px !important;
  margin-top: 8px !important; padding-top: 7px !important;
  border-top: 1px solid var(--mp-outline-soft) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav button {
  min-height: 28px !important; min-width: 32px !important;
  display: grid !important; place-items: center !important;
  border: 1px solid var(--mp-outline-soft) !important; border-radius: 3px !important;
  background: var(--mp-sur) !important; color: var(--mp-ink-2) !important; cursor: pointer;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav button:hover { border-color: var(--mp-brass) !important; color: var(--mp-ink) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-page-indicator {
  display: flex; justify-content: center; align-items: baseline; gap: 8px;
  font: 11px/1.2 var(--k-font-body); color: var(--mp-ink-3); font-variant-numeric: tabular-nums;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-page-indicator b { font: 600 12px/1.2 var(--k-font-serif); color: var(--mp-ink); }

/* ── 首页顶部「一句话说明书」条（让零基础玩家 3 秒看懂插件用途） ────────── */
#moon-phase-panel .mp-intro-strip {
  grid-column: 1 / -1;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px;
  border: 1px solid var(--mp-outline-soft);
  border-left: 3px solid var(--mp-brass);
  border-radius: 4px;
  background: var(--mp-sur-low);
  color: var(--mp-ink);
}
#moon-phase-panel .mp-intro-brand {
  display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;
}
#moon-phase-panel .mp-intro-brand b {
  font: 600 13.5px/1.3 var(--k-font-serif); letter-spacing: .04em; color: var(--mp-ink);
}
#moon-phase-panel .mp-intro-brand small {
  font: 11px/1.2 var(--k-font-body); color: var(--mp-brass);
}
#moon-phase-panel .mp-intro-steps {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  font: 500 11.5px/1.3 var(--k-font-body); color: var(--mp-ink-2);
}
#moon-phase-panel .mp-intro-step {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 8px; border-radius: 3px;
  border: 1px solid var(--mp-outline-soft); background: var(--mp-sur);
}
#moon-phase-panel .mp-intro-ico {
  display: inline-flex; align-items: center; color: var(--mp-brass); font-style: normal;
}
#moon-phase-panel .mp-intro-ico svg { width: 13px; height: 13px; }
#moon-phase-panel .mp-intro-sep { color: var(--mp-brass); font-size: 13px; }
#moon-phase-panel .mp-menu-more { margin-top: 10px; }
#moon-phase-panel .mp-menu-more .mp-fold { margin-bottom: 0; }
#moon-phase-panel .mp-menu-more .mp-fold-inner { padding: 8px 9px 9px; }

/* ── 右栏：大白话功能入口列表（简约复古文字游戏目录） ───────────────────── */
#moon-phase-panel .mp-menu-home {
  margin: 0 !important; padding: 0 !important; border: 0 !important;
}
#moon-phase-panel .mp-menu-label {
  display: flex !important; align-items: baseline !important; justify-content: space-between !important;
  padding-bottom: 8px !important; margin: 0 0 10px !important;
  border-bottom: 1px solid var(--mp-outline-soft) !important;
  font: 600 15px/1.3 var(--k-font-serif) !important; letter-spacing: .06em; color: var(--mp-ink) !important;
}
#moon-phase-panel .mp-menu-label::before,
#moon-phase-panel .mp-menu-label::after { display: none !important; }
#moon-phase-panel .mp-menu-label small {
  font: 400 11px/1.2 var(--k-font-body) !important; letter-spacing: 0; color: var(--mp-ink-3) !important;
}
#moon-phase-panel .mp-menu-grid {
  display: flex !important; flex-direction: column !important; gap: 8px !important;
}
#moon-phase-panel .mp-menu-card {
  width: 100% !important;
  min-height: 54px !important;
  display: flex !important; align-items: center !important; gap: 12px !important;
  padding: 10px 13px !important;
  border: 1px solid var(--mp-outline-soft) !important;
  border-radius: 4px !important;
  background: var(--mp-sur-low) !important;
  color: var(--mp-ink) !important;
  text-align: left !important;
  box-shadow: none !important;
  cursor: pointer;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
  transition: background .14s ease, border-color .14s ease, transform .14s ease;
}
#moon-phase-panel .mp-menu-card::before { display: none !important; }
#moon-phase-panel .mp-menu-card:hover {
  background: var(--mp-sur-mid) !important;
  border-color: var(--mp-brass) !important;
  transform: translateX(2px);
}
#moon-phase-panel .mp-menu-card[data-primary="1"] {
  border-color: var(--mp-brass) !important;
  border-left: 3px solid var(--mp-brass) !important;
  background: var(--mp-sur-mid) !important;
}
#moon-phase-panel .mp-menu-icon {
  width: 34px !important; height: 34px !important; flex: 0 0 34px !important;
  border-radius: 3px !important;
  border: 1px solid var(--mp-outline-soft) !important;
  background: var(--mp-sur) !important;
  display: grid !important; place-items: center !important;
  color: var(--mp-brass) !important;
}
#moon-phase-panel .mp-menu-txt {
  display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1;
}
#moon-phase-panel .mp-menu-card b {
  font: 600 13.5px/1.3 var(--k-font-serif) !important;
  letter-spacing: .03em; color: var(--mp-ink) !important;
  display: flex; align-items: center; gap: 6px;
}
#moon-phase-panel .mp-menu-card small {
  font: 11px/1.35 var(--k-font-body) !important; color: var(--mp-ink-3) !important;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#moon-phase-panel .mp-menu-arrow {
  font-style: normal; font-size: 16px; color: var(--mp-outline);
  transition: color .14s ease, transform .14s ease;
}
#moon-phase-panel .mp-menu-card:hover .mp-menu-arrow { color: var(--mp-brass); transform: translateX(2px); }
#moon-phase-panel .mp-ready-dot {
  display: inline-block; padding: 1px 5px; border-radius: 2px;
  background: var(--mp-eclipse); color: var(--mp-on-pri);
  font: 600 9.5px/1.2 var(--k-font-body) !important; font-style: normal;
}

/* ══ 简约复古文字游戏风 · 全部二级子页与系统设置 ══ */
#moon-phase-mask #moon-phase-panel .mp-menu-page {
  padding: 2px 2px 12px !important;
  color: var(--mp-ink) !important;
  font-family: var(--k-font-body) !important;
}
#moon-phase-panel .mp-menu-page-head {
  display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 12px !important;
  padding: 0 0 12px !important; margin-bottom: 12px !important;
  border: 0 !important; border-bottom: 1px solid var(--mp-outline) !important;
  border-radius: 0 !important; background: transparent !important; box-shadow: none !important;
}
#moon-phase-panel .mp-menu-back {
  min-height: 32px; padding: 5px 12px !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 500 12px/1.2 var(--k-font-body) !important; cursor: pointer;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-menu-back:hover { background: var(--mp-sur-mid) !important; border-color: var(--mp-brass) !important; }
#moon-phase-panel .mp-menu-page-meta { text-align: right; }
#moon-phase-panel .mp-menu-page-head small {
  display: block; font: 10px/1.2 var(--k-font-body) !important;
  letter-spacing: .12em; color: var(--mp-brass) !important;
}
#moon-phase-panel .mp-menu-page-head b {
  font: 600 17px/1.3 var(--k-font-serif) !important; letter-spacing: .06em; color: var(--mp-ink) !important;
}

#moon-phase-panel .mp-subpage-switch {
  display: inline-flex; flex-wrap: wrap; gap: 6px !important; margin-bottom: 14px !important;
}
#moon-phase-panel .mp-subpage-tab {
  min-height: 32px; padding: 5px 14px !important;
  border: 1px solid var(--mp-outline-soft) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink-2) !important;
  font: 500 12px/1.2 var(--k-font-body) !important; cursor: pointer;
}
#moon-phase-panel .mp-subpage-tab:hover { border-color: var(--mp-brass) !important; color: var(--mp-ink) !important; }
#moon-phase-panel .mp-subpage-tab.active {
  border-color: var(--mp-pri) !important; background: var(--mp-pri) !important;
  color: var(--mp-on-pri) !important; font-weight: 600 !important;
}
#moon-phase-panel .mp-sub-label {
  display: flex; align-items: center; gap: 10px; margin: 2px 0 12px !important;
  font: 600 13px/1.3 var(--k-font-serif) !important; letter-spacing: .08em; color: var(--mp-brass) !important;
}
#moon-phase-panel .mp-sub-label::before { content: "◆"; font-size: 9px; color: var(--mp-brass); }
#moon-phase-panel .mp-sub-label::after { content: ""; flex: 1; height: 1px; background: var(--mp-outline-soft); }

/* 快捷开关条（设置页顶部：复古文字书页表格式） */
#moon-phase-panel .mp-quick-bar {
  display: flex; flex-direction: column; gap: 9px;
  margin-bottom: 12px; padding: 12px 14px;
  background: var(--mp-sur-low); border: 1px solid var(--mp-outline); border-radius: 4px;
}
#moon-phase-panel .mp-quick-row { display: flex; flex-direction: column; gap: 6px; }
#moon-phase-panel .mp-quick-row + .mp-quick-row { padding-top: 8px; border-top: 1px dashed var(--mp-outline-soft); }
#moon-phase-panel .mp-quick-lbl { font: 600 11.5px/1.2 var(--k-font-serif); letter-spacing: .05em; color: var(--mp-brass); }
#moon-phase-panel .mp-quick-pills { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
#moon-phase-panel .mp-qpill {
  padding: 5px 10px; min-height: 28px;
  border: 1px solid var(--mp-outline-soft); border-radius: 3px;
  background: var(--mp-sur); color: var(--mp-ink-2);
  font: 500 11.5px/1.2 var(--k-font-body); cursor: pointer; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-qpill:hover { border-color: var(--mp-brass); color: var(--mp-ink); }
#moon-phase-panel .mp-qpill.active {
  border-color: var(--mp-pri); background: var(--mp-pri); color: var(--mp-on-pri); font-weight: 600;
}
#moon-phase-panel .mp-qpill-auto {
  margin-left: 4px; padding: 1px 4px; border-radius: 2px;
  background: var(--mp-brass-soft); color: inherit; font-size: 9px;
}

/* 复古书页折叠章节（严守 E10 / U04：Grid 0fr→1fr） */
#moon-phase-panel .mp-card {
  background: var(--mp-sur-low) !important; border: 1px solid var(--mp-outline-soft) !important;
  border-radius: 4px !important; padding: 12px 14px !important; margin-bottom: 10px !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-fold {
  border: 1px solid var(--mp-outline-soft); border-radius: 4px; background: var(--mp-sur);
  margin-bottom: 9px; overflow: hidden;
}
#moon-phase-panel .mp-fold[data-open="1"] { border-color: var(--mp-outline); }
#moon-phase-panel .mp-fold-head {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 9px 13px;
  border: 0; border-bottom: 1px solid transparent; background: var(--mp-sur-low); color: inherit;
  text-align: left; cursor: pointer;
}
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-head {
  border-bottom: 1px solid var(--mp-outline-soft); background: var(--mp-sur-mid);
}
#moon-phase-panel .mp-fold-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
#moon-phase-panel .mp-fold-title { font: 600 13px/1.3 var(--k-font-serif); letter-spacing: .04em; color: var(--mp-ink); }
#moon-phase-panel .mp-fold-desc { font: 11px/1.4 var(--k-font-body); color: var(--mp-ink-3); }
#moon-phase-panel .mp-fold-chev { color: var(--mp-brass); font-size: 12px; transition: transform 180ms var(--k-ease); }
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-chev { transform: rotate(180deg); }
#moon-phase-panel .mp-fold-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 220ms var(--k-ease); }
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-body { grid-template-rows: 1fr; }
#moon-phase-panel .mp-fold-clip { min-height: 0; overflow: hidden; }
#moon-phase-panel .mp-fold-inner { padding: 11px 13px 13px; }

#moon-phase-panel .mp-set-row {
  display: flex !important; align-items: center !important; justify-content: space-between !important;
  gap: 12px !important; padding: 9px 0 !important; margin: 0 !important;
  border-top: 1px dashed var(--mp-outline-soft) !important;
}
#moon-phase-panel .mp-set-row:first-child { border-top: 0 !important; padding-top: 2px !important; }
#moon-phase-panel .mp-set-info { flex: 1 1 auto; min-width: 0; }
#moon-phase-panel .mp-set-title { font: 600 12.5px/1.35 var(--k-font-serif); color: var(--mp-ink); }
#moon-phase-panel .mp-set-desc { font: 11px/1.5 var(--k-font-body); color: var(--mp-ink-2); margin-top: 2px; }
#moon-phase-panel .mp-set-ctl { flex: 0 0 auto; }

/* 开关按钮（严守 U14：min-height: 40px） */
#moon-phase-panel :is(.mp-antisl, .mp-extra-btn, .mp-cardmode-btn, .mp-fanfic-btn, .mp-safelock-btn, .mp-pacing-btn) {
  min-height: 40px !important; min-width: 60px; padding: 6px 13px !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink-2) !important;
  font: 600 11.5px/1.2 var(--k-font-body) !important;
  box-shadow: none !important; cursor: pointer; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel :is(.mp-antisl.on, .mp-extra-btn.on, .mp-cardmode-btn.on, .mp-fanfic-btn.on, .mp-pacing-btn.Adi, .mp-pacing-btn.And, .mp-pacing-btn.All, .mp-safelock-btn.on) {
  border-color: var(--mp-pri) !important; background: var(--mp-pri) !important; color: var(--mp-on-pri) !important;
}

/* 复古文字游戏选项行按钮（双列桌面书页排版） */
#moon-phase-panel .mp-grid {
  display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px !important; margin: 0 !important;
}
#moon-phase-panel .mp-btn {
  display: flex !important; flex-direction: column !important; align-items: flex-start !important;
  justify-content: center !important; gap: 3px !important; min-height: 50px !important; padding: 9px 12px !important;
  border: 1px solid var(--mp-outline-soft) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 600 12.5px/1.3 var(--k-font-serif) !important; text-align: left !important;
  box-shadow: none !important; cursor: pointer;
  transition: background .14s ease, border-color .14s ease;
}
#moon-phase-panel .mp-btn:hover { border-color: var(--mp-brass) !important; background: var(--mp-sur-mid) !important; }
#moon-phase-panel .mp-btn small {
  display: block !important; font: 11px/1.4 var(--k-font-body) !important;
  color: var(--mp-ink-3) !important; font-weight: 400 !important;
}
#moon-phase-panel .mp-btn-highlight {
  border-color: var(--mp-outline) !important; border-left: 3px solid var(--mp-brass) !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
}
#moon-phase-panel .mp-btn-user {
  border-color: var(--mp-outline) !important; background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
}
#moon-phase-panel .mp-btn.mp-ending-ready {
  border-color: var(--mp-eclipse) !important; border-left: 3px solid var(--mp-eclipse) !important;
}

#moon-phase-panel .mp-mode-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin: 8px 0; }
#moon-phase-panel .mp-mode-btn {
  display: block; width: 100%; min-height: 54px !important; padding: 6px 4px !important;
  border: 1px solid var(--mp-outline-soft) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink-2) !important; cursor: pointer;
  font-size: 11px !important;
}
#moon-phase-panel .mp-mode-btn.active {
  border-color: var(--mp-pri) !important; background: var(--mp-pri) !important; color: var(--mp-on-pri) !important;
}
#moon-phase-panel .mp-mode-description { font-size: 11.5px !important; line-height: 1.55 !important; color: var(--mp-ink-2) !important; }
#moon-phase-panel .mp-eta-table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; }
#moon-phase-panel .mp-eta-table th,
#moon-phase-panel .mp-eta-table td { border: 1px solid var(--mp-outline-soft); padding: 4px 6px; text-align: center; color: var(--mp-ink-2); }

/* 设置页内 [data-skin-pick] 皮肤按钮 */
#moon-phase-panel [data-skin-pick] {
  border: 1px solid var(--mp-outline-soft) !important; border-radius: 3px !important;
  background: var(--mp-sur) !important; color: var(--mp-ink-2) !important;
  font-family: var(--k-font-body) !important; font-weight: 500 !important; box-shadow: none !important;
}
#moon-phase-panel [data-skin-pick]:hover { border-color: var(--mp-brass) !important; color: var(--mp-ink) !important; }
#moon-phase-panel [data-skin-pick].active,
#moon-phase-panel [data-skin-pick][aria-pressed="true"],
#moon-phase-panel [data-skin-pick][style*="244,114,208"],
#moon-phase-panel [data-skin-pick][style*="244, 114, 208"],
#moon-phase-panel [data-skin-pick][style*="#a855f7"] {
  border-color: var(--mp-pri) !important; background: var(--mp-pri) !important;
  color: var(--mp-on-pri) !important; font-weight: 600 !important;
}
#moon-phase-panel .mp-set-block { margin-bottom: 10px; }
#moon-phase-panel .mp-set-block > div[style*="justify-content:flex-end"] { justify-content: flex-start !important; margin-top: 6px; }

/* 街机小游戏 & 卡带机（100% 完整保留，套用法式复古边框） */
#moon-phase-mask #moon-phase-panel .mp-arcade-box {
  background: var(--mp-sur-low) !important; border: 1px solid var(--mp-outline) !important;
  border-radius: 4px !important; color: var(--mp-ink) !important; padding: 12px !important; box-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-arcade-frame { border: 1px solid var(--mp-outline) !important; background: var(--mp-sur) !important; }
#moon-phase-mask #moon-phase-panel .mp-pocket-slot { height: min(60dvh, 480px) !important; border: 1px solid var(--mp-outline) !important; border-radius: 4px; }
#moon-phase-panel .mp-card-title {
  display: flex; align-items: center; gap: 8px;
  font: 600 13px/1.35 var(--k-font-serif) !important; color: var(--mp-ink) !important;
  margin-bottom: 5px;
}
#moon-phase-panel .mp-card-title small {
  padding: 1px 6px; border-radius: 2px;
  border: 1px solid var(--mp-outline) !important;
  background: var(--mp-sur) !important;
  color: var(--mp-brass) !important;
  font: 600 9.5px/1.25 var(--k-font-body) !important;
  letter-spacing: .06em;
}

/* 主神空间 & 脚本档案 & 状态条 */
#moon-phase-panel .mp-dg-run,
#moon-phase-panel .mp-dg-row,
#moon-phase-panel .mp-dg-rule,
#moon-phase-panel .mp-arc-row {
  background: var(--mp-sur-low) !important; border: 1px solid var(--mp-outline-soft) !important;
  border-radius: 4px !important; color: var(--mp-ink) !important; box-shadow: none !important;
}
#moon-phase-panel .mp-status {
  margin-top: 8px !important; padding: 8px 11px !important;
  border: 1px solid var(--mp-outline-soft) !important; border-left: 3px solid var(--mp-brass) !important;
  border-radius: 3px !important; background: var(--mp-sur-low) !important; color: var(--mp-ink-2) !important;
  font: 11px/1.55 var(--k-font-body) !important; max-height: 120px;
}
#moon-phase-panel .mp-fate {
  display: flex; align-items: center; gap: 7px; margin-top: 8px; padding: 7px 10px;
  border: 1px solid var(--mp-outline-soft); border-radius: 3px; background: var(--mp-sur);
  color: var(--mp-ink-2); font: 11px/1.4 var(--k-font-body);
}
#moon-phase-panel .mp-fate-dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 8px; }

/* 书页底部压脚 */
#moon-phase-panel .mp-book-foot {
  position: relative; z-index: 3; flex: 0 0 auto;
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  margin: 0 9px;
  padding: 7px 16px 10px;
  border-top: 1px solid var(--mp-outline-soft);
  font: 11px/1.3 var(--k-font-body); color: var(--mp-ink-3);
}

/* ── 输入域与弹窗层级锁（日夜同步法式复古书页弹窗，严守 U13 1px 发丝线） ── */
#moon-phase-panel :is(input, textarea, select),
#moon-modal-mask :is(input, textarea, select) {
  min-height: 36px; padding: 7px 10px;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 12px/1.5 var(--k-font-body) !important; font-variant-numeric: tabular-nums; box-sizing: border-box;
}
#moon-phase-panel :is(input, textarea, select):focus,
#moon-modal-mask :is(input, textarea, select):focus {
  outline: none !important; border-color: var(--mp-brass) !important;
}
#moon-modal-mask { z-index: 2147483610 !important; }
#moon-loading-mask { z-index: 2147483615 !important; }
#moon-wb-mask { z-index: 2147483620 !important; }
#moon-prophet-full-mask { z-index: 2147483625 !important; }
#toast-container { z-index: 2147483640 !important; }

#moon-modal-mask.mp-pixel-modal {
  background: var(--mp-backdrop) !important;
  backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important;
}
#moon-modal-mask.mp-pixel-modal > div {
  position: relative;
  padding: 20px 22px 18px !important;
  border: 1px solid var(--mp-outline) !important;
  outline: 0 !important;
  border-radius: 5px !important;
  background: var(--mp-sur) !important;
  color: var(--mp-ink) !important;
  font-family: var(--k-font-body) !important;
  box-shadow: inset 0 0 0 4px var(--mp-sur), inset 0 0 0 5px var(--mp-outline-soft), 0 24px 64px -16px var(--mp-shadow) !important;
  max-width: 560px !important;
}
#moon-modal-mask.mp-pixel-modal > div > #moon-modal-x {
  top: 14px !important; right: 16px !important;
  width: 28px !important; height: 28px !important; min-height: 28px !important; padding: 0 !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink-2) !important; font-size: 15px !important; box-shadow: none !important;
}
#moon-modal-mask.mp-pixel-modal > div > #moon-modal-x:hover {
  border-color: var(--mp-pri) !important; background: var(--mp-pri) !important; color: var(--mp-on-pri) !important;
}
#moon-modal-mask.mp-pixel-modal > div > div:first-of-type {
  display: flex; align-items: center; gap: 8px;
  margin: 0 0 14px !important; padding: 0 36px 11px 0 !important;
  border-bottom: 1px solid var(--mp-outline-soft) !important;
  color: var(--mp-ink) !important; font: 600 15px/1.4 var(--k-font-serif) !important; text-align: left !important;
}
#moon-modal-mask.mp-pixel-modal button {
  min-height: 36px; padding: 7px 14px !important;
  border: 1px solid var(--mp-outline) !important; border-radius: 3px !important;
  background: var(--mp-sur-low) !important; color: var(--mp-ink) !important;
  font: 600 12px/1.2 var(--k-font-body) !important; cursor: pointer;
}
#moon-modal-mask.mp-pixel-modal button:hover { border-color: var(--mp-brass) !important; background: var(--mp-sur-mid) !important; }
#moon-modal-mask.mp-pixel-modal #moon-modal-confirm,
#moon-modal-mask.mp-pixel-modal #moon-step-next {
  border-color: var(--mp-pri) !important; background: var(--mp-pri) !important; color: var(--mp-on-pri) !important;
}
/* 日间羊皮纸下统一压深历史弹窗里的浅色内联提示字与暗色子卡片，确保日夜高对比护眼 */
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal label {
  color: var(--mp-ink-2) !important;
}
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is([style*="color:#cbd5e1"], [style*="color: #cbd5e1"], [style*="color:#94a3b8"], [style*="color: #94a3b8"], [style*="color:#e2e8f0"], [style*="color: #e2e8f0"], [style*="color:#d4d4d8"], [style*="color:#a1a1aa"], [style*="color:#f8eaf3"], [style*="color:#f3eaf0"], [style*="color:#c7b4c0"]) {
  color: var(--mp-ink-2) !important;
}
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is([style*="color:#f9a8d4"], [style*="color: #f9a8d4"], [style*="color:#f472d0"], [style*="color: #f472d0"], [style*="color:#fde047"], [style*="color:#fbbf24"], [style*="color:#93c5fd"], [style*="color:#c084fc"], [style*="color:#a78bfa"], [style*="color:#ebd0df"]) {
  color: var(--mp-brass) !important;
}
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is([style*="color:#6ee7b7"], [style*="color:#4ade80"], [style*="color:#86efac"]) {
  color: #2f6b47 !important;
}
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is([style*="color:#f87171"], [style*="color:#fca5a5"]) {
  color: var(--mp-eclipse) !important;
}
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background:#1"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background: #1"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background:#0"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background:#2"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background:rgba(1"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background: rgba(1"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background:rgba(2"],
:root:not([data-mp-parchment="night"]) #moon-modal-mask.mp-pixel-modal :is(div, section, article, pre, li)[style*="background:rgba(3"] {
  background: var(--mp-sur-low) !important;
  color: var(--mp-ink) !important;
  border-color: var(--mp-outline-soft) !important;
}

/* 攻略悬浮挂件同步法式羊皮纸 / 夜间烛光 */
#moon-rhud-ball { border: 1px solid var(--mp-outline) !important; background: var(--mp-sur) !important; color: var(--mp-ink) !important; }
#moon-rhud-ball .rhud-ball-pts { background: var(--mp-pri) !important; color: var(--mp-on-pri) !important; }
#moon-rhud { border: 1px solid var(--mp-outline) !important; border-radius: 5px !important; background: var(--mp-sur) !important; color: var(--mp-ink) !important; }

/* ── 桌面居中精装书页（>= 781px） ────────────────────────────────────────── */
@media (min-width: 781px) {
  #moon-phase-mask { padding: 14px !important; }
}

/* ── 手机与窄屏响应式（<= 780px：整页法式书页单列堆叠，零横向溢出） ─────── */
@media (max-width: 780px) {
  #moon-phase-mask {
    padding: 0 !important;
    justify-content: flex-start !important;
    align-items: stretch !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
  #moon-phase-mask #moon-phase-panel {
    position: fixed !important;
    inset: 0 !important; top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
    margin: 0 !important; transform: none !important;
    width: 100vw !important; max-width: 100vw !important; min-width: 0 !important;
    height: 100dvh !important; max-height: 100dvh !important;
    border-radius: 0 !important; border: 0 !important; box-shadow: none !important;
    box-sizing: border-box !important;
  }
  #moon-phase-panel .mp-inner-rule,
  #moon-phase-panel .mp-corner { display: none !important; }
  #moon-phase-mask .mp-os-hud.mp-head {
    flex-wrap: wrap !important;
    margin: 0 !important;
    padding: calc(env(safe-area-inset-top, 0px) + 8px) 12px 8px !important;
    gap: 7px !important;
  }
  #moon-phase-panel .mp-head-left { flex: 1 1 100%; }
  #moon-phase-panel .mp-head-tools { width: 100%; justify-content: space-between; gap: 5px; }
  #moon-phase-panel .mp-ptheme-btn { padding: 4px 8px !important; font-size: 11px !important; }
  #moon-phase-panel .mp-head-btn { padding: 4px 8px !important; font-size: 11px !important; }
  #moon-phase-mask #moon-phase-panel .mp-mode-ribbon {
    margin: 0; padding: 6px 12px; flex-wrap: wrap; gap: 6px;
  }
  #moon-phase-panel .mp-ribbon-meta { display: none; }
  #moon-phase-mask .mp-os-main {
    padding: 10px 12px calc(env(safe-area-inset-bottom, 0px) + 14px) !important;
  }
  #moon-phase-panel .mp-book-home {
    grid-template-columns: 1fr !important;
    gap: 14px !important;
  }
  #moon-phase-panel .mp-intro-strip {
    padding: 8px 10px; gap: 7px; flex-direction: column; align-items: stretch;
  }
  #moon-phase-panel .mp-intro-steps {
    display: grid; grid-template-columns: 1fr; gap: 5px;
  }
  #moon-phase-panel .mp-intro-sep { display: none; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen { padding: 9px 10px 9px 21px !important; }
  #moon-phase-panel .mp-astro-shell { width: min(296px, 84vw); }
  #moon-phase-panel .mp-astro-pills { gap: 2px; }
  #moon-phase-panel .mp-astro-pill { font-size: 9.5px !important; padding: 4px 1px !important; }
  #moon-phase-panel .mp-menu-grid {
    display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 7px !important;
  }
  #moon-phase-panel .mp-menu-card {
    padding: 9px 9px !important; gap: 8px !important; min-height: 52px !important;
  }
  #moon-phase-panel .mp-menu-icon { width: 28px !important; height: 28px !important; flex: 0 0 28px !important; }
  #moon-phase-panel .mp-menu-arrow { display: none !important; }
  #moon-phase-panel .mp-grid { grid-template-columns: 1fr !important; }
  #moon-phase-panel .mp-mode-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  #moon-phase-panel .mp-book-foot { margin: 0; padding: 6px 12px calc(env(safe-area-inset-bottom, 0px) + 8px); font-size: 10px; }
  #moon-modal-mask.mp-pixel-modal > div {
    width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important;
    max-height: 88dvh !important; overflow-y: auto !important; padding: 15px 15px !important;
  }
}

@supports (max-height: 92svh) {
  #moon-phase-panel { max-height: 92svh !important; }
}

@media (prefers-reduced-motion: reduce) {
  #moon-phase-panel *, .mp-tour-spot, .mp-tour-card { animation: none !important; transition: none !important; }
}
`;
  }
