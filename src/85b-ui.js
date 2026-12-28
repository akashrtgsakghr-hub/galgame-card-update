  /* ══════════════════════════════════════════════════════════════════════════
   * 85b-ui.js —— 掌机 UI v4「纯粹两段式黑粉像素掌机 OS」
   *
   * 设计定调：
   *   · 纯两段式实体掌机：机身外面只有上下两部分——上=唯一模拟屏，下=实体十字键 +
   *     SELECT/START + 哑光蔷薇粉 B/A 圆键 + 斜排扬声器孔。彻底拿掉外置侧边栏与杂乱外置条。
   *   · 单屏统一体验：默认护眼四色阶复古绿屏（屏内设置可切暗樱夜屏），内置纯循环像素月夜
   *     湖景壁纸；有档案直接展示可上下滑动的多人角色档案流；右上角「⚙ 设置」把难度、8 套
   *     状态卡皮肤、屏色、卡组、世界书工坊与全套系统工具收进屏幕内部；顶部三页签完整保留
   *     「系统面板 / 街机小游戏 / 卡带机」。
   *   · 护眼铁律：无纯黑、无纯白、无纯黑阴影、无 700 字重、无刺眼霓虹光晕。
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
    if (el.getAttribute('data-ready') === '6') return;
    el.setAttribute('data-ready', '6');
    el.textContent = `
/* ══════════════════════════════════════════════════════════════════════════
 * 85b-ui.js —— 「纯粹两段式 · 黑粉像素掌机 OS」
 * ══════════════════════════════════════════════════════════════════════════ */
#moon-phase-panel, #moon-modal-mask, .mp-tour-layer, #moon-firstboot-mask {
  --k-ink-0: var(--k-sur-0, #110d14);
  --k-ink-1: var(--k-sur-1, #19141f);
  --k-ink-2: #221b2a;
  --k-ink-3: #2b2134;
  --k-accent: #d483b2;
  --k-accent-2: #ebd0df;
  --k-accent-deep: #914a74;
  --k-accent-rgb: 212, 131, 178;
  --k-border: #6b4c68;
  --k-border-soft: #4c364f;
  --k-line: rgba(212, 131, 178, .20);
  --k-line-2: rgba(212, 131, 178, .48);
  --k-fg: #f3eaf0;
  --k-fg-2: #c7b4c0;
  --k-fg-3: #9a8595;
  --k-shadow-rgb: 9, 6, 12;
  --k-shadow: #0a070d;
  /* 默认：经典护眼复古四色阶绿屏 */
  --k-lcd: #889878;
  --k-lcd-2: #7a8a6b;
  --k-lcd-ink: #18241a;
  --k-lcd-hi: #141e16;
  --k-lcd-muted: rgba(24, 36, 26, .74);
  --k-lcd-line: rgba(24, 36, 26, .36);
  --k-lcd-inv-bg: #1a261c;
  --k-lcd-inv-fg: #9dad8c;
  --k-font-pixel: "MP Fusion Pixel", "Zpix", "Fusion Pixel 10px Monospaced SC", "BoutiqueBitmap9x9", "Consolas", "Courier New", monospace;
  --k-font-body: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, sans-serif;
  --k-ease: cubic-bezier(.16, 1, .3, 1);
  --k-step: steps(2, end);
}

#moon-phase-panel.mp-lcd-pink {
  --k-lcd: #1b1323;
  --k-lcd-2: #24192e;
  --k-lcd-ink: #d98db9;
  --k-lcd-hi: #f1e3ec;
  --k-lcd-muted: rgba(235, 208, 223, .72);
  --k-lcd-line: rgba(212, 131, 178, .30);
  --k-lcd-inv-bg: #c97aa8;
  --k-lcd-inv-fg: #18101c;
}

@keyframes mp-cursor-blink {
  0%, 55% { opacity: 1; }
  56%, 100% { opacity: .35; }
}
@keyframes mp-led-breathe {
  0%, 100% { opacity: .96; transform: scale(1); }
  50% { opacity: .58; transform: scale(.88); }
}

/* ── 遮罩层 ─────────────────────────────────────────────────────────────── */
#moon-phase-mask {
  position: fixed !important;
  inset: 0 !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  max-width: 100vw !important;
  height: 100dvh !important;
  margin: 0 !important;
  transform: none !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
  z-index: 2147483644 !important;
  background: radial-gradient(circle at 50% 24%, rgba(36, 24, 44, .78) 0%, rgba(10, 7, 13, .92) 80%) !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
}

/* ── 新手聚光灯引导层 ───────────────────────────────────────────────────── */
.mp-tour-layer {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483655 !important;
  pointer-events: none !important;
}
.mp-tour-spot {
  position: fixed !important;
  border: 2px solid var(--k-accent, #d483b2) !important;
  border-radius: 6px !important;
  box-shadow: 0 0 0 9999px rgba(10, 7, 13, .76) !important;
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
  left: 14px;
  top: auto;
  bottom: 14px;
  width: min(348px, calc(100vw - 28px));
  box-sizing: border-box !important;
  max-height: min(58dvh, 440px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 15px 16px 14px;
  font-family: var(--k-font-body, "PingFang SC", "Microsoft YaHei", sans-serif);
  border: 2px solid #6b4c68 !important;
  border-radius: 10px !important;
  background: linear-gradient(180deg, #241b2d 0%, #16111d 100%) !important;
  color: #f3eaf0 !important;
  box-shadow: 5px 5px 0 #0a070d !important;
  pointer-events: auto !important;
}
.mp-tour-step {
  display: flex; align-items: center; gap: 6px;
  font: 600 9.5px/1 var(--k-font-pixel, monospace);
  letter-spacing: 1px; color: #ebd0df; margin-bottom: 7px;
}
.mp-tour-dots { display: flex; gap: 4px; margin-left: auto; }
.mp-tour-dots i { width: 6px; height: 6px; border-radius: 0; background: #4c364f; }
.mp-tour-dots i.on { background: #d483b2; }
.mp-tour-title { font: 600 13px/1.4 var(--k-font-body, sans-serif); color: #f7eef3; margin-bottom: 5px; }
.mp-tour-text { font: 11.5px/1.65 var(--k-font-body, sans-serif); color: #c7b4c0; text-wrap: pretty; }
.mp-tour-text b { color: #ebd0df; font-weight: 600; }
.mp-tour-foot { display: flex; align-items: center; gap: 7px; margin-top: 12px; }
.mp-tour-skip {
  border: 0 !important; background: transparent !important; color: #9a8595 !important;
  font: 10.5px/1.4 var(--k-font-body, sans-serif); text-decoration: underline;
  text-underline-offset: 2px; cursor: pointer; padding: 4px 2px; margin-right: auto;
}
.mp-tour-skip:hover { color: #ebd0df !important; }
.mp-tour-nav {
  min-height: 34px; padding: 5px 12px;
  border: 2px solid #593e58 !important; border-radius: 4px !important;
  background: #231b2b !important; color: #f3eaf0 !important;
  font: 600 10.5px/1.2 var(--k-font-pixel, monospace);
  box-shadow: 2px 2px 0 #0a070d; cursor: pointer;
}
.mp-tour-nav.primary {
  border-color: #d483b2 !important;
  background: #914a74 !important;
  color: #f8edf4 !important;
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
  accent-color: #d483b2 !important; vertical-align: middle !important;
}

/* ══ 机身外壳：纯粹两段式黑粉 Game Boy 实机轮廓 ══ */
#moon-phase-mask #moon-phase-panel {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  padding: 0 !important;
  overflow: hidden !important;
  width: min(504px, 95vw) !important;
  max-width: 504px !important;
  max-height: 94dvh !important;
  background-color: #1e1726 !important;
  background-image: linear-gradient(180deg, #2b2134 0%, #1e1726 56%, #16111d 100%) !important;
  border: 3px solid #6b4c68 !important;
  outline: 3px solid #0b080f !important;
  border-radius: 20px 20px 62px 20px !important;
  color: var(--k-fg) !important;
  font-family: var(--k-font-body) !important;
  font-size: 12px !important;
  line-height: 1.55 !important;
  text-wrap: pretty;
  box-shadow:
    inset 3px 3px 0 rgba(235, 208, 223, .16),
    inset -5px -5px 0 #0d0911,
    0 26px 60px rgba(9, 6, 12, .88) !important;
  overscroll-behavior: contain !important;
  -webkit-overflow-scrolling: touch;
}
#moon-phase-panel :is(button, input, select, textarea) { font-family: inherit; }
#moon-phase-panel :is(button, .mp-menu-card, .mp-fold-head, .mp-lcd-quick-tab):focus-visible {
  outline: 2px solid var(--k-accent-2) !important;
  outline-offset: 1px !important;
}

/* 隐藏旧版外置侧栏与外置底栏，保持 100% 纯两段式掌机 */
#moon-phase-mask .mp-os-nav,
#moon-phase-mask .mp-os-bottom-nav { display: none !important; }
#moon-phase-mask .mp-os-shell {
  flex: 1 1 auto;
  min-height: 0;
  display: grid !important;
  grid-template-columns: minmax(0, 1fr) !important;
  overflow: hidden;
}
#moon-phase-mask .mp-os-main {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 6px 16px 18px !important;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #5b4059 transparent;
}

/* ── 极简机身顶部铭牌 ───────────────────────────────────────────────────── */
#moon-phase-mask .mp-os-hud.mp-head {
  position: relative !important;
  flex: 0 0 auto;
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  margin: 0 !important;
  padding: 10px 16px 6px !important;
  background: transparent !important;
  border-bottom: 0 !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-head::after { display: none !important; }
#moon-phase-panel .mp-update-hitbox {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 7px !important;
  min-width: 0 !important;
  overflow: hidden !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  flex: 1 1 0% !important;
  max-width: none !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  cursor: pointer;
}
#moon-phase-panel .mp-head .mp-title-orb {
  flex: 0 0 24px !important;
  width: 24px; height: 24px;
  display: grid; place-items: center;
  background: transparent; border: 0; box-shadow: none;
  font-size: 16px !important; line-height: 1 !important; filter: none !important;
}
#moon-phase-panel .mp-brand {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  justify-content: center !important;
  gap: 2px !important;
  min-width: 0 !important;
  flex: 1 1 auto !important;
  text-align: left !important;
}
#moon-phase-panel .mp-update-hitbox .mp-title,
#moon-phase-panel .mp-head .mp-title {
  display: block !important;
  flex: 0 0 auto !important;
  height: auto !important;
  min-height: 0 !important;
  max-width: 100% !important;
  font: 600 12px/1.2 var(--k-font-pixel) !important;
  letter-spacing: .4px !important;
  color: var(--k-accent-2) !important;
  text-shadow: 1px 1px 0 #110c14 !important;
  white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
}
#moon-phase-panel .mp-head .mp-brand-sub {
  display: block !important;
  flex: 0 0 auto !important;
  height: auto !important;
  max-width: 100% !important;
  font: 9px/1.25 var(--k-font-body) !important;
  color: var(--k-fg-3) !important;
  white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
}
#moon-phase-panel .mp-head .mp-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 7px !important;
  border-radius: 2px !important;
  border: 1px solid #6b4c68 !important;
  background: #15101c !important;
  color: var(--k-accent-2) !important;
  font: 600 9.5px/1.15 var(--k-font-pixel) !important;
  font-variant-numeric: tabular-nums;
  box-shadow: none !important;
  white-space: nowrap; cursor: pointer;
}
#moon-phase-panel .mp-head .mp-badge:hover { border-color: var(--k-accent) !important; }
#moon-phase-panel .mp-head .mp-badge-new {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 1px 4px; border-radius: 1px;
  background: #d483b2; color: #19101a;
  font: 600 8.5px/1.1 var(--k-font-pixel);
}
#moon-phase-panel .mp-head .mp-close {
  width: 28px !important; height: 28px !important; flex: 0 0 28px;
  display: grid; place-items: center; padding: 0 !important;
  border: 2px solid #593e58 !important; border-radius: 4px !important;
  background: #231a2b !important; color: var(--k-fg-2) !important;
  font: 600 12px/1 var(--k-font-pixel) !important;
  box-shadow: none !important; cursor: pointer;
}
#moon-phase-panel .mp-head .mp-close:hover {
  background: var(--k-accent-deep) !important;
  color: #f8eef4 !important;
  border-color: var(--k-accent) !important;
}

/* ══ PART 1：唯一模拟屏镜面外框 + 四色阶点阵模拟屏 ══ */
#moon-phase-mask #moon-phase-panel .mp-lcd-card {
  position: relative !important;
  background: #130f18 !important;
  border: 3px solid #4c364f !important;
  border-radius: 12px 12px 34px 12px !important;
  padding: 9px 11px 12px !important;
  margin: 0 0 14px !important;
  box-shadow: inset 3px 3px 0 #0a070d !important;
}
#moon-phase-mask #moon-phase-panel .mp-console-bezel {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 0 2px 7px !important;
  margin-bottom: 0 !important;
  border-bottom: 0 !important;
  color: #9c8697 !important;
  font: 600 9px/1 var(--k-font-pixel) !important;
  letter-spacing: .8px !important;
}
#moon-phase-panel .mp-bezel-brand { color: #b59ead; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#moon-phase-panel .mp-power-led {
  display: inline-flex !important; align-items: center !important; gap: 5px !important;
  color: var(--k-accent-2) !important; font: 600 9px/1 var(--k-font-pixel) !important;
}
#moon-phase-panel .mp-power-led i {
  display: inline-block !important; width: 7px !important; height: 7px !important;
  border-radius: 50% !important; background: var(--k-accent) !important;
  box-shadow: 0 0 5px rgba(var(--k-accent-rgb), .55) !important;
  animation: mp-led-breathe 3s ease-in-out infinite;
}

/* 唯一模拟屏本体（严守 scroll.test.mjs：contain:paint + isolation + 仅 ::before 点阵） */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
  contain: paint !important;
  isolation: isolate !important;
  padding: 0 !important;
  background: var(--k-lcd) !important;
  border: 3px solid #18241a !important;
  border-radius: 4px !important;
  color: var(--k-lcd-hi) !important;
  font: 12px/1.5 var(--k-font-pixel) !important;
  box-shadow: inset 3px 3px 0 rgba(20, 30, 22, .25) !important;
  -webkit-font-smoothing: none !important;
  image-rendering: pixelated !important;
}
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-lcd-screen {
  border-color: #6b4c68 !important;
  box-shadow: inset 3px 3px 0 rgba(9, 6, 12, .62) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  background-image: radial-gradient(rgba(24, 36, 26, .085) 1px, transparent 1px);
  background-size: 3px 3px;
}
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-lcd-screen::before {
  background-image: radial-gradient(rgba(212, 131, 178, .055) 1px, transparent 1px);
  background-size: 3px 3px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen > * {
  position: relative;
  z-index: 1;
}

/* 屏内固定顶栏（左上标题，右上「全屏」+「⚙ 设置 / ◀ 返回」） */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-head {
  flex: 0 0 auto;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  gap: 6px !important;
  margin: 0 !important;
  padding: 5px 8px !important;
  background: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
  border: 0 !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-head > span {
  color: var(--k-lcd-inv-fg) !important;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-head-acts {
  display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-head-btn {
  padding: 2px 7px !important;
  min-height: 22px;
  border: 1px solid var(--k-lcd-inv-fg) !important;
  border-radius: 1px !important;
  background: transparent !important;
  color: var(--k-lcd-inv-fg) !important;
  font: 600 10px/1.2 var(--k-font-pixel) !important;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-head-btn:hover,
#moon-phase-mask #moon-phase-panel .mp-lcd-head-btn.on {
  background: var(--k-lcd-inv-fg) !important;
  color: var(--k-lcd-inv-bg) !important;
}

/* 屏内顶部 3 模式切换条（系统面板 / 街机小游戏 / 卡带机 — 完整保留卡带机！） */
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch {
  flex: 0 0 auto;
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 3px !important;
  margin: 0 !important;
  padding: 4px 6px !important;
  border: 0 !important;
  border-bottom: 1.5px solid var(--k-lcd-ink) !important;
  border-radius: 0 !important;
  background: var(--k-lcd-2) !important;
  box-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel.mp-display-arcade .mp-display-mode-switch,
#moon-phase-mask #moon-phase-panel.mp-display-pocket .mp-display-mode-switch {
  background: #1b1423 !important;
  border: 2px solid #4c364f !important;
  border-radius: 4px !important;
  margin-bottom: 8px !important;
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch button {
  min-height: 26px !important;
  padding: 3px 4px !important;
  border: 1px solid var(--k-lcd-line) !important;
  border-radius: 1px !important;
  background: rgba(24, 36, 26, .07) !important;
  color: var(--k-lcd-hi) !important;
  font: 600 10px/1.2 var(--k-font-pixel) !important;
  box-shadow: none !important;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch button.active {
  background: var(--k-lcd-inv-bg) !important;
  border-color: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
}
#moon-phase-mask #moon-phase-panel.mp-display-arcade .mp-display-mode-switch button,
#moon-phase-mask #moon-phase-panel.mp-display-pocket .mp-display-mode-switch button {
  background: #231b2c !important;
  border-color: #4d374e !important;
  color: #c7b4c0 !important;
}
#moon-phase-mask #moon-phase-panel.mp-display-arcade .mp-display-mode-switch button.active,
#moon-phase-mask #moon-phase-panel.mp-display-pocket .mp-display-mode-switch button.active {
  background: var(--k-accent-deep) !important;
  border-color: var(--k-accent-2) !important;
  color: #f8edf4 !important;
}
#moon-phase-mask #moon-phase-panel .mp-display-mode-switch button small { display: none !important; }

/* 屏内可顺滑滚动主视口（放动态壁纸 + 角色档案流 + 菜单 / 屏内设置） */
#moon-phase-mask #moon-phase-panel .mp-lcd-viewport {
  flex: 1 1 auto;
  height: min(392px, 47dvh);
  max-height: min(416px, 51dvh);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--k-lcd-ink) var(--k-lcd-2);
}
#moon-phase-mask #moon-phase-panel .mp-lcd-viewport::-webkit-scrollbar { width: 6px; }
#moon-phase-mask #moon-phase-panel .mp-lcd-viewport::-webkit-scrollbar-track { background: var(--k-lcd-2); }
#moon-phase-mask #moon-phase-panel .mp-lcd-viewport::-webkit-scrollbar-thumb { background: var(--k-lcd-ink); }

#moon-phase-mask #moon-phase-panel .mp-lcd-home-wrap {
  padding: 6px 8px 8px;
  color: var(--k-lcd-hi) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-home-wrap :is(div, span, b, nav, section, header, small, strong) {
  border-color: var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-home-wrap :is(button, select) {
  border: 1px solid var(--k-lcd-line) !important;
  background: var(--k-lcd-2) !important;
  color: var(--k-lcd-hi) !important;
  border-radius: 1px !important;
  font-family: var(--k-font-pixel) !important;
  box-shadow: none !important;
}

/* 屏内 4 页直达页签（档案 / 详情 / 事件 / 字数） */
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs {
  display: grid !important;
  grid-template-columns: repeat(4, 1fr) !important;
  gap: 3px !important;
  margin: 0 0 6px !important;
  padding-bottom: 5px !important;
  border-bottom: 1px dashed var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab {
  min-height: 25px;
  padding: 2px !important;
  border: 1px solid var(--k-lcd-line) !important;
  background: rgba(24, 36, 26, .06) !important;
  color: var(--k-lcd-hi) !important;
  font: 600 10px/1.2 var(--k-font-pixel) !important;
  cursor: pointer;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab.active {
  background: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
  border-color: var(--k-lcd-inv-bg) !important;
}

/* ── 循环像素月夜湖景动态壁纸（无人物小人，百搭全角色卡） ── */
#moon-phase-mask #moon-phase-panel .mp-pixel-wall-wrap {
  position: relative;
  margin: 0 0 6px;
  border: 2px solid var(--k-lcd-ink) !important;
  background: var(--k-lcd-2);
  overflow: hidden;
}
#moon-phase-mask #moon-phase-panel .mp-pixel-wall-canvas {
  display: block;
  width: 100%;
  height: 112px;
  image-rendering: pixelated;
}
#moon-phase-mask #moon-phase-panel .mp-pixel-wall-wrap.is-tall .mp-pixel-wall-canvas {
  height: 176px;
}
#moon-phase-mask #moon-phase-panel .mp-pixel-wall-badges {
  position: absolute;
  top: 5px; left: 6px; right: 6px;
  display: flex; justify-content: space-between; gap: 6px;
  pointer-events: none;
}
#moon-phase-mask #moon-phase-panel .mp-pixel-wall-tag {
  padding: 1px 6px;
  background: var(--k-lcd-inv-bg);
  color: var(--k-lcd-inv-fg) !important;
  font: 600 9.5px/1.25 var(--k-font-pixel);
  max-width: 55%;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* 屏内时间栏 */
#moon-phase-mask #moon-phase-panel .mp-lcd-top-strip {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
  gap: 4px 8px; padding: 2px 0 5px;
  border-bottom: 1px dashed var(--k-lcd-line) !important;
  font-size: 10.5px; font-weight: 600;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-diff-inline { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; }

/* ── 有档案直接弹出：可向下滑动的多人角色档案流 ── */
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-feed {
  display: flex; flex-direction: column; gap: 6px;
  margin: 6px 0;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-cue {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 9.5px; color: var(--k-lcd-muted) !important;
  padding-bottom: 3px; border-bottom: 1px dashed var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-card {
  border: 1.5px solid var(--k-lcd-ink) !important;
  background: rgba(24, 36, 26, .06);
  padding: 7px 8px;
  display: flex; flex-direction: column; gap: 5px;
  cursor: pointer;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-card.is-focus {
  border-width: 2px !important;
  box-shadow: 2px 2px 0 rgba(24, 36, 26, .26);
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-hd {
  display: flex; justify-content: space-between; align-items: center; gap: 6px;
  padding-bottom: 3px; border-bottom: 1px dashed var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-name {
  font-size: 12px; font-weight: 600; color: var(--k-lcd-hi) !important;
  display: inline-flex; align-items: center; gap: 5px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-pres {
  font-style: normal; font-size: 9px; padding: 1px 4px;
  background: var(--k-lcd-inv-bg); color: var(--k-lcd-inv-fg) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-pres.off {
  background: transparent; color: var(--k-lcd-muted) !important;
  border: 1px solid var(--k-lcd-line);
}
#moon-phase-mask #moon-phase-panel .mp-lcd-hearts {
  font-size: 11px; letter-spacing: 1px; color: var(--k-lcd-hi) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-voice {
  padding: 4px 6px; border-left: 3px solid var(--k-lcd-ink) !important;
  background: rgba(24, 36, 26, .06);
  font: 10.5px/1.45 var(--k-font-body); color: var(--k-lcd-hi) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-dossier-ft {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 9.5px; color: var(--k-lcd-muted) !important;
}

#moon-phase-mask #moon-phase-panel .mp-lcd-summary-box {
  padding: 7px 8px; margin: 6px 0;
  border: 1px solid var(--k-lcd-line) !important;
  background: rgba(24, 36, 26, .06);
  font-size: 11px; line-height: 1.45;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-stat-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 10px;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-row {
  display: flex !important; align-items: center !important; justify-content: space-between !important;
  margin: 1px 0 !important; font-size: 10.5px !important; line-height: 1.25 !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-label { flex: 0 0 30px !important; font-weight: 600 !important; color: var(--k-lcd-ink) !important; }
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-bar {
  flex: 1 !important; height: 7px !important; padding: 1px !important;
  border: 1px solid var(--k-lcd-ink) !important; background: rgba(24, 36, 26, .10) !important;
  margin: 0 5px !important; box-sizing: border-box !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-fill {
  height: 100% !important;
  background: repeating-linear-gradient(90deg, var(--k-lcd-ink) 0 5px, transparent 5px 7px) !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-val {
  font-variant-numeric: tabular-nums; min-width: 30px; text-align: right;
  color: var(--k-lcd-hi) !important; font-weight: 600 !important;
}

/* 屏内紧凑指引条（兼容 U01） */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-guide {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin: 6px 0; padding: 6px 7px;
  border: 1px dashed var(--k-lcd-line) !important;
  background: rgba(24, 36, 26, .06) !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-guide-main { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; min-width: 0; flex: 1; }
#moon-phase-panel .mp-guide-eyebrow {
  padding: 1px 4px; background: var(--k-lcd-inv-bg); color: var(--k-lcd-inv-fg) !important;
  font: 600 8.5px/1.2 var(--k-font-pixel); white-space: nowrap;
}
#moon-phase-panel .mp-guide-title { font: 600 10.5px/1.3 var(--k-font-body); color: var(--k-lcd-hi) !important; }
#moon-phase-panel .mp-guide-desc { display: none; }
#moon-phase-panel .mp-guide-link {
  border: 0 !important; background: transparent !important; color: var(--k-lcd-ink) !important;
  font: 9.5px/1.2 var(--k-font-pixel); text-decoration: underline; cursor: pointer; padding: 0;
}
#moon-phase-panel .mp-guide-cta {
  min-height: 28px; padding: 4px 8px !important;
  border: 1.5px solid var(--k-lcd-ink) !important;
  background: var(--k-lcd-inv-bg) !important; color: var(--k-lcd-inv-fg) !important;
  font: 600 10px/1.2 var(--k-font-pixel) !important;
  white-space: nowrap; cursor: pointer;
}

/* 屏内 RPG 指令主菜单 */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-home {
  margin-top: 7px !important; padding-top: 6px !important;
  border-top: 1.5px solid var(--k-lcd-ink) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label {
  display: flex !important; align-items: center !important; justify-content: space-between !important;
  margin: 0 0 5px !important; font: 600 10px/1.2 var(--k-font-pixel) !important; color: var(--k-lcd-hi) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label::before,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label::after { display: none !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label small { font-size: 9px; color: var(--k-lcd-muted) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-grid {
  display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 4px !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card {
  min-height: 40px !important; width: 100% !important;
  display: flex !important; align-items: center !important; gap: 5px !important;
  padding: 5px 6px !important;
  border: 1px solid var(--k-lcd-line) !important; border-radius: 1px !important;
  background: rgba(24, 36, 26, .05) !important; color: var(--k-lcd-hi) !important;
  text-align: left !important; cursor: pointer;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card::before,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-icon,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card > i { display: none !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card .mp-rpg-cursor {
  flex: 0 0 10px; font: 600 10px/1 var(--k-font-pixel); color: transparent;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card.is-cursor,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card:hover {
  background: var(--k-lcd-inv-bg) !important; border-color: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card.is-cursor .mp-rpg-cursor,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card:hover .mp-rpg-cursor {
  color: var(--k-lcd-inv-fg) !important; animation: mp-cursor-blink 1.1s steps(1, end) infinite;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card > span:nth-child(3) {
  display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card b {
  font: 600 10.5px/1.25 var(--k-font-pixel) !important; color: inherit !important;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card small {
  font: 9px/1.25 var(--k-font-body) !important; color: var(--k-lcd-muted) !important;
  white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card.is-cursor small,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card:hover small { color: var(--k-lcd-inv-fg) !important; opacity: .88; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-ready-dot {
  display: inline-block; margin-left: 3px; padding: 0 3px;
  border: 1px solid currentColor; font: 600 8px/1.2 var(--k-font-pixel) !important; font-style: normal;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-cursor-desc {
  margin-top: 5px; padding: 4px 6px;
  border: 1px dashed var(--k-lcd-line) !important; background: rgba(24, 36, 26, .06);
  font: 10px/1.4 var(--k-font-body); display: flex; justify-content: space-between; align-items: center; gap: 6px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-cursor-desc em {
  font-style: normal; font-family: var(--k-font-pixel); font-size: 9px;
  white-space: nowrap; padding: 1px 4px; background: var(--k-lcd-inv-bg); color: var(--k-lcd-inv-fg) !important;
}

/* 像素图标与屏内子页 */
#moon-phase-mask #moon-phase-panel .mp-moon-pixel i.lit { background: #eef3e3 !important; }
#moon-phase-mask #moon-phase-panel .mp-moon-pixel i.shadow { background: #18241a !important; }
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-moon-pixel i.lit { background: var(--k-lcd-ink) !important; }
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-moon-pixel i.shadow { background: rgba(212, 131, 178, .22) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-pixel-face { background: var(--k-lcd-2) !important; border: 1px solid var(--k-lcd-line) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-pixel-face i.on { background: var(--k-lcd-ink) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-character-head { margin-top: 2px !important; padding-bottom: 5px !important; border-bottom: 1px dashed var(--k-lcd-line) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats { display: grid !important; grid-template-columns: repeat(4, 1fr) !important; gap: 4px !important; padding: 5px 0 4px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats span { padding: 4px 2px !important; border: 1px solid var(--k-lcd-line) !important; background: rgba(24, 36, 26, .06) !important; text-align: center !important; font-size: 10.5px !important; color: var(--k-lcd-muted) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats b { display: block !important; font-size: 12.5px !important; color: var(--k-lcd-hi) !important; font-variant-numeric: tabular-nums; }
#moon-phase-mask #moon-phase-panel .mp-lcd-voice { padding: 5px 7px !important; margin-top: 5px !important; border: 1px solid var(--k-lcd-line) !important; background: rgba(24, 36, 26, .05) !important; line-height: 1.55 !important; font-size: 11px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-identity-chip { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 4px; padding: 4px 6px; border: 1px solid var(--k-lcd-line) !important; border-left: 3px solid var(--k-lcd-ink) !important; background: rgba(24, 36, 26, .05) !important; font-size: 10px; }
#moon-phase-mask #moon-phase-panel .mp-lcd-event-entry { padding: 5px 7px !important; margin: 4px 0 !important; border: 1px solid var(--k-lcd-line) !important; background: rgba(24, 36, 26, .05) !important; font-size: 11px !important; }
#moon-phase-mask #moon-phase-panel #moon-token-box,
#moon-phase-mask #moon-phase-panel #moon-token-box * { color: var(--k-lcd-hi) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-pages,
#moon-phase-mask #moon-phase-panel .mp-lcd-page { min-height: 180px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav {
  display: grid !important; grid-template-columns: 36px 1fr 36px !important;
  align-items: center !important; gap: 6px !important;
  margin-top: 6px !important; padding-top: 5px !important;
  border-top: 1px dashed var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav button { min-height: 28px !important; min-width: 36px !important; display: grid !important; place-items: center !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-foot { font-size: 9px !important; padding-top: 4px !important; border-top: 1px dashed var(--k-lcd-line) !important; color: var(--k-lcd-muted) !important; text-align: center !important; }

/* ── 屏内「⚙ 设置 / 全部二级页」（直接渲染在屏幕视口里，保持清晰的黑粉可读卡片） ── */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen.is-subpage {
  background: #17121f !important;
  color: var(--k-fg) !important;
  font-family: var(--k-font-body) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen.is-subpage::before { opacity: .28; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen.is-subpage .mp-display-mode-switch {
  background: #130e19 !important;
  border-bottom-color: #49344b !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen.is-subpage .mp-display-mode-switch button {
  background: #221a2b !important; border-color: #483349 !important; color: #c7b4c0 !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen.is-subpage .mp-display-mode-switch button.active {
  background: var(--k-accent-deep) !important; border-color: var(--k-accent-2) !important; color: #f8edf4 !important;
}
#moon-phase-mask #moon-phase-panel .mp-menu-page {
  padding: 8px 9px 12px !important;
  color: var(--k-fg) !important;
  font-family: var(--k-font-body) !important;
}
#moon-phase-panel .mp-menu-page-head {
  display: flex; align-items: center; gap: 9px !important;
  padding: 7px 9px !important; margin-bottom: 8px !important;
  border: 1px solid #4c364f !important; border-radius: 6px !important;
  background: #21192a !important; box-shadow: none !important;
}
#moon-phase-panel .mp-menu-back {
  min-height: 30px; padding: 4px 10px !important;
  border: 1px solid #6b4c68 !important; border-radius: 4px !important;
  background: #2b2034 !important; color: var(--k-accent-2) !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important; cursor: pointer;
}
#moon-phase-panel .mp-menu-back:hover { background: var(--k-accent-deep) !important; color: #f8edf4 !important; }
#moon-phase-panel .mp-menu-page-head small { display: block; font: 9px/1.2 var(--k-font-pixel) !important; color: var(--k-accent) !important; }
#moon-phase-panel .mp-menu-page-head b { font: 600 12.5px/1.25 var(--k-font-body) !important; color: var(--k-fg) !important; }
#moon-phase-panel .mp-page-led { margin-left: auto; width: 7px; height: 7px; border-radius: 50% !important; background: var(--k-accent); }

#moon-phase-panel .mp-subpage-switch { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 5px !important; margin-bottom: 8px !important; }
#moon-phase-panel .mp-subpage-tab {
  min-height: 32px; padding: 4px 6px !important;
  border: 1px solid #4c364f !important; border-radius: 4px !important;
  background: #21192a !important; color: var(--k-fg-2) !important;
  font: 600 10.5px/1.2 var(--k-font-body) !important; cursor: pointer;
}
#moon-phase-panel .mp-subpage-tab.active {
  border-color: var(--k-accent) !important; background: var(--k-accent-deep) !important; color: #f8edf4 !important;
}
#moon-phase-panel .mp-sub-label {
  display: flex; align-items: center; gap: 6px; margin: 2px 0 8px !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important; color: var(--k-accent-2) !important;
}
#moon-phase-panel .mp-sub-label::before { content: "▪"; color: var(--k-accent); }
#moon-phase-panel .mp-sub-label::after { content: ""; flex: 1; height: 1px; background: rgba(212, 131, 178, .28); }

/* 屏内快捷设置条（难度 / 8套状态卡皮肤 / 绿樱屏色 / 卡组） */
#moon-phase-panel .mp-quick-bar {
  display: flex; flex-direction: column; gap: 7px;
  margin-bottom: 9px; padding: 9px 10px;
  background: #201829; border: 1px solid #533b53; border-radius: 6px;
}
#moon-phase-panel .mp-quick-row { display: flex; flex-direction: column; gap: 5px; }
#moon-phase-panel .mp-quick-row + .mp-quick-row { padding-top: 6px; border-top: 1px dashed rgba(212, 131, 178, .22); }
#moon-phase-panel .mp-quick-lbl { font: 600 10px/1.2 var(--k-font-pixel); color: var(--k-accent-2); }
#moon-phase-panel .mp-quick-pills { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
#moon-phase-panel .mp-qpill {
  padding: 4px 8px; min-height: 26px;
  border: 1px solid #4f3952; border-radius: 3px;
  background: #291f34; color: var(--k-fg-2);
  font: 600 10.5px/1.15 var(--k-font-body); cursor: pointer; white-space: nowrap;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-qpill:hover { border-color: var(--k-accent); color: var(--k-fg); }
#moon-phase-panel .mp-qpill.active {
  border-color: var(--k-accent-2); background: var(--k-accent-deep); color: #f8edf4;
}
#moon-phase-panel .mp-qpill-auto {
  margin-left: 4px; padding: 1px 4px; border-radius: 2px;
  background: rgba(235, 208, 223, .22); color: #f8edf4; font-size: 8.5px;
}

/* 屏内折叠块与按钮 */
#moon-phase-panel .mp-card {
  background: #1f1728 !important; border: 1px solid #4c364f !important;
  border-radius: 6px !important; padding: 9px 10px !important; margin-bottom: 8px !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-fold {
  border: 1px solid #4c364f; border-radius: 6px; background: #1e1627;
  margin-bottom: 8px; overflow: hidden;
}
#moon-phase-panel .mp-fold[data-open="1"] { border-color: #6b4c68; }
#moon-phase-panel .mp-fold-head {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 40px; padding: 7px 10px;
  border: 0; border-bottom: 1px solid transparent; background: #261d31; color: inherit; text-align: left; cursor: pointer;
}
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-head { border-bottom: 1px dashed #4f3952; background: #2f2238; }
#moon-phase-panel .mp-fold-info { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
#moon-phase-panel .mp-fold-title { font: 600 11.5px/1.3 var(--k-font-body); color: var(--k-accent-2); }
#moon-phase-panel .mp-fold-desc { font: 10px/1.4 var(--k-font-body); color: var(--k-fg-3); }
#moon-phase-panel .mp-fold-chev { color: var(--k-accent); font-size: 11px; transition: transform 180ms var(--k-ease); }
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-chev { transform: rotate(180deg); }
#moon-phase-panel .mp-fold-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 220ms var(--k-ease); }
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-body { grid-template-rows: 1fr; }
#moon-phase-panel .mp-fold-clip { min-height: 0; overflow: hidden; }
#moon-phase-panel .mp-fold-inner { padding: 8px 10px 10px; }

#moon-phase-panel .mp-set-row {
  display: flex !important; align-items: center !important; justify-content: space-between !important;
  gap: 8px !important; padding: 8px 0 !important; margin: 0 !important;
  border-top: 1px dashed rgba(212, 131, 178, .20) !important;
}
#moon-phase-panel .mp-set-row:first-child { border-top: 0 !important; padding-top: 2px !important; }
#moon-phase-panel .mp-set-info { flex: 1 1 auto; min-width: 0; }
#moon-phase-panel .mp-set-title { font: 600 11px/1.35 var(--k-font-body); color: var(--k-fg); }
#moon-phase-panel .mp-set-desc { font: 10px/1.45 var(--k-font-body); color: var(--k-fg-3); margin-top: 2px; }
#moon-phase-panel .mp-set-ctl { flex: 0 0 auto; }

/* 开关按钮（严守 U14：min-height: 40px） */
#moon-phase-panel :is(.mp-antisl, .mp-extra-btn, .mp-cardmode-btn, .mp-fanfic-btn, .mp-safelock-btn, .mp-pacing-btn) {
  min-height: 40px !important; min-width: 54px; padding: 6px 11px !important;
  border: 1px solid #593e58 !important; border-radius: 5px !important;
  background: #241b2d !important; color: var(--k-fg-2) !important;
  font: 600 10.5px/1.2 var(--k-font-body) !important;
  box-shadow: none !important; cursor: pointer; white-space: nowrap;
}
#moon-phase-panel :is(.mp-antisl.on, .mp-extra-btn.on, .mp-cardmode-btn.on, .mp-fanfic-btn.on, .mp-pacing-btn.Adi, .mp-pacing-btn.And, .mp-pacing-btn.All, .mp-safelock-btn.on) {
  border-color: var(--k-accent) !important; background: var(--k-accent-deep) !important; color: #f8edf4 !important;
}

#moon-phase-panel .mp-grid { display: grid !important; grid-template-columns: 1fr !important; gap: 6px !important; margin: 0 !important; }
#moon-phase-panel .mp-btn {
  display: flex !important; flex-direction: column !important; align-items: flex-start !important;
  justify-content: center !important; gap: 2px !important; min-height: 44px !important; padding: 7px 10px !important;
  border: 1px solid #4f3952 !important; border-radius: 5px !important;
  background: #261d30 !important; color: var(--k-fg) !important;
  font: 600 11.5px/1.3 var(--k-font-body) !important; text-align: left !important;
  box-shadow: none !important; cursor: pointer;
}
#moon-phase-panel .mp-btn:hover { border-color: var(--k-accent) !important; background: #31243c !important; }
#moon-phase-panel .mp-btn small { display: block !important; font: 10px/1.4 var(--k-font-body) !important; color: var(--k-fg-3) !important; font-weight: 400 !important; }
#moon-phase-panel .mp-btn-highlight { border-color: #7d5376 !important; background: #322136 !important; color: var(--k-accent-2) !important; }
#moon-phase-panel .mp-btn-user { border-color: #705070 !important; background: #2c2033 !important; color: #ebd0df !important; }

#moon-phase-panel .mp-mode-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin: 6px 0; }
#moon-phase-panel .mp-mode-btn {
  display: block; width: 100%; min-height: 48px !important; padding: 6px 4px !important;
  border: 1px solid #4c364f !important; border-radius: 5px !important;
  background: #231b2b !important; color: var(--k-fg-2) !important; cursor: pointer;
}
#moon-phase-panel .mp-mode-btn.active { border-color: var(--k-accent) !important; background: #3b2338 !important; color: #f8edf4 !important; }
#moon-phase-panel .mp-mode-btn[data-mode="challenge"] { grid-column: 1 / -1; }
#moon-phase-panel .mp-mode-description { font-size: 10px !important; line-height: 1.55 !important; color: var(--k-fg-2) !important; }

/* 设置页内 [data-skin-pick] 皮肤按钮 */
#moon-phase-panel [data-skin-pick] {
  border: 1px solid #4f3952 !important; border-radius: 4px !important;
  background: #261d30 !important; color: #c7b4c0 !important;
  font-family: var(--k-font-body) !important; font-weight: 500 !important; box-shadow: none !important;
}
#moon-phase-panel [data-skin-pick]:hover { border-color: var(--k-accent) !important; color: var(--k-fg) !important; }
#moon-phase-panel [data-skin-pick].active,
#moon-phase-panel [data-skin-pick][aria-pressed="true"],
#moon-phase-panel [data-skin-pick][style*="244,114,208"],
#moon-phase-panel [data-skin-pick][style*="244, 114, 208"],
#moon-phase-panel [data-skin-pick][style*="#a855f7"] {
  border-color: var(--k-accent-2) !important; background: var(--k-accent-deep) !important;
  color: #f8edf4 !important; font-weight: 600 !important;
}
#moon-phase-panel .mp-set-block > div[style*="justify-content:flex-end"] { justify-content: flex-start !important; margin-top: 6px; }

/* 街机小游戏 & 卡带机（完整保留并收在唯一屏幕内） */
#moon-phase-mask #moon-phase-panel .mp-arcade-box {
  background: var(--k-lcd) !important; border: 3px solid #18241a !important;
  border-radius: 4px !important; color: var(--k-lcd-hi) !important; box-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-arcade-frame { border: 2px solid var(--k-lcd-ink) !important; background: var(--k-lcd-2) !important; }
#moon-phase-mask #moon-phase-panel .mp-pocket-slot { height: min(56dvh, 430px) !important; border: 2px solid #4c364f !important; border-radius: 4px; }

/* 主神空间 & 脚本档案 & 状态条 */
#moon-phase-panel .mp-dg-run,
#moon-phase-panel .mp-dg-row,
#moon-phase-panel .mp-dg-rule,
#moon-phase-panel .mp-arc-row {
  background: #231b2c !important; border: 1px solid #4c364f !important; border-radius: 5px !important; box-shadow: none !important;
}
#moon-phase-panel .mp-status {
  margin-top: 6px !important; padding: 7px 9px !important;
  border: 1px solid #4c364f !important; border-left: 3px solid var(--k-accent) !important;
  border-radius: 4px !important; background: #140f1a !important; color: var(--k-fg-2) !important;
  font: 10px/1.55 var(--k-font-pixel) !important; max-height: 120px;
}
#moon-phase-panel .mp-fate { display: flex; align-items: center; gap: 7px; margin-top: 6px; padding: 7px 9px; border: 1px solid #4c364f; border-radius: 5px; background: #140f1a; color: var(--k-fg-2); font: 10.5px/1.4 var(--k-font-body); }
#moon-phase-panel .mp-fate-dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 8px; }

/* ══ PART 2：下半纯粹实体掌机操控区（十字键 + SELECT/START + 哑光粉 B/A + 扬声器） ══ */
#moon-phase-mask #moon-phase-panel .mp-console-cluster {
  display: grid !important;
  grid-template-columns: 112px 1fr 122px !important;
  align-items: center !important;
  gap: 8px !important;
  margin: 0 !important;
  padding: 6px 6px 2px !important;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}
#moon-phase-panel .mp-dpad-wrap { display: flex; flex-direction: column; align-items: center; gap: 5px; }
#moon-phase-panel .mp-dpad { position: relative !important; width: 96px !important; height: 96px !important; flex: 0 0 96px; }
#moon-phase-panel .mp-dpad-btn {
  background: linear-gradient(180deg, #3a2d44 0%, #241b2c 100%) !important;
  border: 2px solid #0c0810 !important;
  color: var(--k-accent-2) !important;
  font: 600 10.5px/1 var(--k-font-pixel) !important;
  box-shadow: inset 2px 2px 0 rgba(235, 208, 223, .14), 0 3px 0 #0c0810 !important;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-dpad-btn:hover { background: #463552 !important; color: #f8eef4 !important; }
#moon-phase-panel .mp-dpad-btn:active,
#moon-phase-panel .mp-dpad-btn.is-pressed {
  background: var(--k-accent-deep) !important; color: #f8edf4 !important;
  transform: translateY(2px) !important; box-shadow: none !important;
}
#moon-phase-panel .mp-dpad-center {
  top: 32px !important; left: 32px !important; width: 32px !important; height: 32px !important;
  border: 0 !important; background: #2d2236 !important; z-index: 3;
}
#moon-phase-panel .mp-dpad-center::after {
  top: 8px !important; left: 8px !important; width: 16px !important; height: 16px !important;
  border-radius: 50%; background: #1a1320 !important;
}
#moon-phase-panel .mp-dpad-up { top: 0 !important; left: 32px !important; width: 32px !important; height: 34px !important; border-radius: 5px 5px 0 0 !important; }
#moon-phase-panel .mp-dpad-down { bottom: 0 !important; left: 32px !important; width: 32px !important; height: 34px !important; border-radius: 0 0 5px 5px !important; }
#moon-phase-panel .mp-dpad-left { left: 0 !important; top: 32px !important; width: 34px !important; height: 32px !important; border-radius: 5px 0 0 5px !important; }
#moon-phase-panel .mp-dpad-right { right: 0 !important; top: 32px !important; width: 34px !important; height: 32px !important; border-radius: 0 5px 5px 0 !important; }
#moon-phase-panel .mp-ctrl-hint { font: 600 8.5px/1 var(--k-font-pixel); color: #8c7487; }

#moon-phase-panel .mp-pill-keys { display: flex !important; flex-direction: column; align-items: center; gap: 8px; padding-top: 22px; }
#moon-phase-panel .mp-pill-row { display: flex; gap: 10px; }
#moon-phase-panel .mp-select-key,
#moon-phase-panel .mp-start-key {
  min-width: 58px; min-height: 26px; padding: 4px 10px;
  border: 2px solid #593e58 !important; border-radius: 999px !important;
  background: linear-gradient(180deg, #312438 0%, #1f1726 100%) !important;
  color: var(--k-accent-2) !important; font: 600 9.5px/1.1 var(--k-font-pixel) !important;
  white-space: nowrap; transform: rotate(-16deg) !important;
  box-shadow: 1px 3px 0 #0b080f !important; cursor: pointer;
}
#moon-phase-panel .mp-select-key:hover,
#moon-phase-panel .mp-start-key:hover { border-color: var(--k-accent) !important; color: #f8eef4 !important; }
#moon-phase-panel .mp-select-key:active,
#moon-phase-panel .mp-start-key:active { transform: rotate(-16deg) translateY(2px) !important; box-shadow: none !important; }
#moon-phase-panel .mp-pill-labels { display: flex; gap: 12px !important; color: #8c7487; font: 600 8px/1 var(--k-font-pixel); }
#moon-phase-panel .mp-pill-labels span { min-width: 52px; text-align: center; }

#moon-phase-panel .mp-action-block { display: flex !important; flex-direction: column; align-items: flex-end; gap: 12px; }
#moon-phase-panel .mp-action-cluster { display: flex; gap: 12px; transform: rotate(-16deg); padding-right: 4px; }
#moon-phase-panel .mp-ab-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; }
#moon-phase-panel .mp-ab-sub { font: 600 8.5px/1 var(--k-font-pixel); color: #9c8697; }
#moon-phase-panel .mp-round-btn {
  width: 46px !important; height: 46px !important; min-width: 46px;
  border-radius: 50% !important; border: 2px solid #0c0810 !important;
  background: radial-gradient(circle at 30% 28%, #dfb0cc 0%, #b56595 58%, #7f3d64 100%) !important;
  color: #f8edf4 !important; font: 600 14px/1 var(--k-font-pixel) !important;
  box-shadow: inset 0 2px 0 rgba(255, 235, 246, .30), 0 5px 0 #472038, 0 6px 0 #0c0810 !important;
  cursor: pointer; touch-action: manipulation;
}
#moon-phase-panel .mp-btn-a {
  background: radial-gradient(circle at 30% 28%, #f0d2e4 0%, #d483b2 55%, #984e79 100%) !important;
  color: #1c0f19 !important;
}
#moon-phase-panel .mp-round-btn:active,
#moon-phase-panel .mp-round-btn.is-pressed {
  transform: translateY(3px) !important; box-shadow: 0 2px 0 #472038 !important;
}
#moon-phase-panel .mp-speaker-grill {
  display: flex !important; flex-direction: row !important; gap: 5px !important;
  transform: rotate(-28deg); margin-right: 8px; opacity: .88;
}
#moon-phase-panel .mp-speaker-grill i {
  display: block; width: 4px !important; height: 20px !important; border-radius: 999px !important;
  background: #0d0912 !important; box-shadow: 1px 0 0 rgba(212, 131, 178, .16);
}

/* ── 输入域与弹窗层级锁（确保弹窗永远压在主面板上方，且满足 U13 1px 发丝线） ── */
#moon-phase-panel :is(input, textarea, select),
#moon-modal-mask :is(input, textarea, select) {
  min-height: 36px; padding: 7px 10px;
  border: 1px solid rgba(212, 131, 178, .26) !important; border-radius: 6px !important;
  background: #130e18 !important; color: var(--k-fg) !important;
  font: 12px/1.5 var(--k-font-body) !important; font-variant-numeric: tabular-nums; box-sizing: border-box;
}
#moon-phase-panel :is(input, textarea, select):focus,
#moon-modal-mask :is(input, textarea, select):focus {
  outline: none !important; border-color: var(--k-accent) !important;
}
#moon-modal-mask { z-index: 2147483650 !important; }
#moon-loading-mask { z-index: 2147483651 !important; }
#moon-wb-mask { z-index: 2147483652 !important; }
#moon-prophet-full-mask { z-index: 2147483654 !important; }
#toast-container { z-index: 2147483660 !important; }

#moon-modal-mask.mp-pixel-modal {
  background: radial-gradient(circle at 50% 28%, rgba(30, 22, 36, .84) 0%, rgba(10, 7, 13, .93) 100%) !important;
  backdrop-filter: blur(10px) !important; -webkit-backdrop-filter: blur(10px) !important;
}
#moon-modal-mask.mp-pixel-modal > div {
  position: relative;
  padding: 20px 22px 18px !important;
  border: 1px solid rgba(212, 131, 178, .36) !important;
  outline: 0 !important;
  border-radius: 14px !important;
  background: linear-gradient(180deg, #221a2b 0%, #15111b 100%) !important;
  color: var(--k-fg) !important;
  font-family: var(--k-font-body) !important;
  box-shadow: inset 0 1px 0 rgba(242, 224, 234, .10), 0 24px 64px -16px rgba(9, 6, 12, .90) !important;
  max-width: 540px !important;
}
#moon-modal-mask.mp-pixel-modal > div > #moon-modal-x {
  top: 14px !important; right: 16px !important;
  width: 30px !important; height: 30px !important; min-height: 30px !important; padding: 0 !important;
  border: 1px solid rgba(212, 131, 178, .26) !important; border-radius: 6px !important;
  background: #251d2e !important; color: var(--k-fg-2) !important; font-size: 16px !important; box-shadow: none !important;
}
#moon-modal-mask.mp-pixel-modal > div > #moon-modal-x:hover {
  border-color: var(--k-accent) !important; background: var(--k-accent-deep) !important; color: #f8eef4 !important;
}
#moon-modal-mask.mp-pixel-modal > div > div:first-of-type {
  display: flex; align-items: center; gap: 8px;
  margin: 0 0 14px !important; padding: 0 36px 12px 0 !important;
  border-bottom: 1px dashed rgba(212, 131, 178, .22) !important;
  color: var(--k-accent-2) !important; font: 600 13.5px/1.4 var(--k-font-pixel) !important; text-align: left !important;
}
#moon-modal-mask.mp-pixel-modal button {
  min-height: 38px; padding: 8px 14px !important;
  border: 1px solid rgba(212, 131, 178, .28) !important; border-radius: 6px !important;
  background: #251d2e !important; color: var(--k-fg) !important;
  font: 600 12px/1.2 var(--k-font-body) !important; cursor: pointer;
}
#moon-modal-mask.mp-pixel-modal #moon-modal-confirm,
#moon-modal-mask.mp-pixel-modal #moon-step-next {
  border-color: var(--k-accent) !important; background: var(--k-accent-deep) !important; color: #f8edf4 !important;
}

/* 攻略悬浮挂件同步黑粉 */
#moon-rhud-ball { border: 1px solid rgba(212, 131, 178, .45) !important; background: linear-gradient(180deg, #271f30 0%, #18131f 100%) !important; }
#moon-rhud-ball .rhud-ball-pts { background: #c97aa8 !important; color: #191018 !important; }
#moon-rhud { border: 1px solid rgba(212, 131, 178, .30) !important; border-radius: 12px !important; background: linear-gradient(180deg, #211a28 0%, #15111a 100%) !important; }

/* ── 宽屏居中掌机（>= 680px） ──────────────────────────────────────────── */
@media (min-width: 680px) {
  #moon-phase-mask { padding: 14px !important; }
  #moon-phase-mask #moon-phase-panel {
    width: 504px !important;
    max-width: 504px !important;
    max-height: 94dvh !important;
  }
}

/* ── 手机窄屏全屏两段式掌机（<= 679px：上唯一屏 + 下实体掌机键） ─────────── */
@media (max-width: 679px) {
  #moon-phase-mask {
    padding: 0 !important;
    justify-content: flex-start !important;
    align-items: stretch !important;
  }
  #moon-phase-mask #moon-phase-panel {
    position: fixed !important;
    inset: 0 !important; top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
    margin: 0 !important; transform: none !important;
    width: 100vw !important; max-width: 100vw !important; min-width: 0 !important;
    height: 100dvh !important; max-height: 100dvh !important;
    border-radius: 0 !important; border: 0 !important; outline: 0 !important; box-shadow: none !important;
    box-sizing: border-box !important;
  }
  #moon-phase-mask .mp-os-hud.mp-head { padding: calc(env(safe-area-inset-top, 0px) + 6px) 12px 5px !important; }
  #moon-phase-mask .mp-os-main {
    display: flex !important; flex-direction: column !important; justify-content: space-between !important;
    padding: 4px 10px calc(env(safe-area-inset-bottom, 0px) + 10px) !important;
    overflow: hidden !important;
  }
  #moon-phase-mask #moon-phase-panel .mp-lcd-card {
    flex: 1 1 auto !important; min-height: 0 !important;
    display: flex !important; flex-direction: column !important;
    margin: 0 0 8px !important; padding: 7px 9px 9px !important;
    border-radius: 10px 10px 24px 10px !important;
  }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen { flex: 1 1 auto !important; min-height: 0 !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-viewport { flex: 1 1 auto !important; height: auto !important; max-height: none !important; }
  #moon-phase-mask #moon-phase-panel .mp-console-cluster {
    flex: 0 0 auto !important;
    grid-template-columns: 96px 1fr 104px !important;
    padding: 4px 2px 2px !important;
  }
  #moon-phase-panel .mp-dpad { width: 84px !important; height: 84px !important; flex: 0 0 84px; }
  #moon-phase-panel .mp-dpad-center { top: 28px !important; left: 28px !important; width: 28px !important; height: 28px !important; }
  #moon-phase-panel .mp-dpad-center::after { top: 7px !important; left: 7px !important; width: 14px !important; height: 14px !important; }
  #moon-phase-panel .mp-dpad-up { top: 0 !important; left: 28px !important; width: 28px !important; height: 30px !important; }
  #moon-phase-panel .mp-dpad-down { bottom: 0 !important; left: 28px !important; width: 28px !important; height: 30px !important; }
  #moon-phase-panel .mp-dpad-left { left: 0 !important; top: 28px !important; width: 30px !important; height: 28px !important; }
  #moon-phase-panel .mp-dpad-right { right: 0 !important; top: 28px !important; width: 30px !important; height: 28px !important; }
  #moon-phase-panel .mp-ctrl-hint,
  #moon-phase-panel .mp-speaker-grill { display: none !important; }
  #moon-phase-panel .mp-pill-keys { padding-top: 10px; gap: 5px; }
  #moon-phase-panel .mp-select-key,
  #moon-phase-panel .mp-start-key { min-width: 48px; padding: 4px 7px; font-size: 9px !important; }
  #moon-phase-panel .mp-round-btn { width: 42px !important; height: 42px !important; min-width: 42px; font-size: 13px !important; }
  #moon-phase-panel .mp-action-cluster { gap: 10px; }
  #moon-modal-mask.mp-pixel-modal > div {
    width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important;
    max-height: 88dvh !important; overflow-y: auto !important; padding: 14px 15px !important;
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
