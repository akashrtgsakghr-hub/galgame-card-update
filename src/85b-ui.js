  /* ══════════════════════════════════════════════════════════════════════════
   * 85b-ui.js —— 掌机 UI v2「墨樱 Ink Sakura」
   *
   * 为什么单独一层：85-style.js 里叠了三套历史样式（深蓝原版 → 黑粉像素 →
   * 补丁式 !important），改一处要翻三处。这一层是最终权威层，只做「覆盖」，
   * 不删除老规则，避免拆坏别处还在用的类名。
   *
   * 设计定调（写死在这里，后续改动请先读这段）：
   *   · 风格：像素掌上游戏机 OS。点阵字只用于标题/数字/标签，正文用系统中文字体，
   *     保证 10~12px 仍然读得清 —— 点阵中文在手机上小于 12px 会糊。
   *   · 配色：墨紫黑四层（明度 5/8/11/14%，相邻差 3%）+ 单一强调色樱粉。
   *     不用纯黑、不用纯白、不用黑色描边。
   *   · 层级：靠 1px 发丝线 + 微明度差，不靠粗边框；实体感靠 2px 位移硬阴影。
   *   · 字重：暗底一律 600 封顶（静态字体没有 660 档，写 660 会被舍回 700）。
   *   · 折叠：Grid 0fr → 1fr，不跳变；尊重 prefers-reduced-motion。
   *   · 点击目标：主要操作 ≥ 44px，次要 ≥ 36px 且带足够内边距。
   * ══════════════════════════════════════════════════════════════════════════ */

  /* 折叠块：全站统一用它。老代码里的 <details> 保留兼容，新结构不再新增。 */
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

  /* 一行设置项：左边说明，右边控件。控件由调用方传 HTML，方便复用老按钮 id。 */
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
    /* 始终位于 #moon-phase-retro-style / #moon-theme-unify 之后，自定义主题包之前 */
    const themePackEl = mainDoc.getElementById('moon-theme-pack-style');
    if (themePackEl && themePackEl.parentNode === head) {
      if (el.nextSibling !== themePackEl) head.insertBefore(el, themePackEl);
    } else if (head.lastChild !== el) {
      head.appendChild(el);
    }
    if (el.getAttribute('data-ready') === '4') return;
    el.setAttribute('data-ready', '4');
    el.textContent = `
/* ══════════════════════════════════════════════════════════════════════════
 * 85b-ui.js —— 「雾樱炭黑 · 护眼像素掌机 OS」
 *
 * 设计定调：
 *   · 护眼优先：低饱和雾面烟熏樱粉 + 暖炭紫黑机身，零刺眼荧光大光晕，久看不累眼。
 *   · 真掌机结构：上方复古护眼绿屏（内置状态速览 + RPG 光标主菜单），下方紧贴实体十字键、
 *     斜向胶键与哑光蔷薇粉 A/B 圆键，像手持 Game Boy 一样直觉操作。
 *   · 双模屏色集成于「设置诊断 → 外观与阅读」（默认经典复古绿屏，可选护眼暗樱屏）。
 * ══════════════════════════════════════════════════════════════════════════ */
#moon-phase-panel, #moon-modal-mask, .mp-tour-layer, #moon-firstboot-mask {
  /* 护眼暖炭紫黑四层底色（明度温和递增，无纯黑死黑） */
  --k-ink-0: var(--k-sur-0, #120e14);
  --k-ink-1: var(--k-sur-1, #19141d);
  --k-ink-2: #221b27;
  --k-ink-3: #2c2332;
  /* 雾面低饱和烟熏樱粉（柔和耐看，不刺眼） */
  --k-accent: #d483b2;
  --k-accent-2: #ebd0df;
  --k-accent-deep: #984e79;
  --k-accent-rgb: 212, 131, 178;
  --k-border: #69495e;
  --k-border-soft: #43303f;
  --k-line: rgba(212, 131, 178, .22);
  --k-line-2: rgba(212, 131, 178, .52);
  --k-fg: #efe6ec;
  --k-fg-2: #cbb7c4;
  --k-fg-3: #998292;
  --k-shadow-rgb: 10, 7, 12;
  --k-shadow: #0a070c;
  /* 默认：经典护眼复古绿屏（温润豆绿底 + 深墨绿点阵字） */
  --k-lcd: #879678;
  --k-lcd-2: #7a896c;
  --k-lcd-ink: #1b251c;
  --k-lcd-hi: #141c15;
  --k-lcd-muted: rgba(27, 37, 28, .72);
  --k-lcd-line: rgba(27, 37, 28, .36);
  --k-lcd-inv-bg: #1c261d;
  --k-lcd-inv-fg: #99a888;
  --k-font-pixel: "MP Fusion Pixel", "Zpix", "Fusion Pixel 10px Monospaced SC", "BoutiqueBitmap9x9", "Consolas", "Courier New", monospace;
  --k-font-body: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, sans-serif;
  --k-ease: cubic-bezier(.16, 1, .3, 1);
  --k-step: steps(2, end);
}

/* 可选：护眼暗樱屏（在 设置 → 外观与阅读 中切换） */
#moon-phase-panel.mp-lcd-pink {
  --k-lcd: #17101b;
  --k-lcd-2: #211727;
  --k-lcd-ink: #d98db9;
  --k-lcd-hi: #f2dfe9;
  --k-lcd-muted: rgba(224, 188, 209, .72);
  --k-lcd-line: rgba(212, 131, 178, .30);
  --k-lcd-inv-bg: #c97aa8;
  --k-lcd-inv-fg: #190e18;
}

@keyframes mp-cursor-blink {
  0%, 55% { opacity: 1; }
  56%, 100% { opacity: .35; }
}

/* ── 遮罩层（柔和暗夜，无高对比眩光） ────────────────────────────────────── */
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
  background: radial-gradient(circle at 50% 30%, rgba(28, 20, 32, .80) 0%, rgba(10, 7, 12, .92) 78%) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
}
.mp-tour-layer {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483655 !important;
  pointer-events: none !important;
}
.mp-tour-spot {
  position: fixed !important;
  border: 2px solid var(--k-accent, #d483b2) !important;
  border-radius: 4px !important;
  box-shadow: 0 0 0 9999px rgba(10, 7, 12, .74) !important;
  transition: left 220ms ease, top 220ms ease, width 220ms ease, height 220ms ease;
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
  left: 12px;
  top: auto;
  bottom: 12px;
  width: min(340px, calc(100vw - 24px));
  box-sizing: border-box !important;
  max-height: min(58dvh, 440px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 13px 14px 12px;
  font-family: var(--k-font-body, "PingFang SC", "Microsoft YaHei", sans-serif);
  border: 2px solid #7d536f !important;
  border-radius: 4px !important;
  background: linear-gradient(180deg, #251c2b, #151019) !important;
  color: #efe6ec !important;
  box-shadow: 4px 4px 0 #09060b !important;
  pointer-events: auto !important;
}
.mp-tour-step {
  display: flex; align-items: center; gap: 6px;
  font: 600 9.5px/1 var(--k-font-pixel, monospace);
  letter-spacing: 1px; color: #ebd0df; margin-bottom: 6px;
}
.mp-tour-dots { display: flex; gap: 4px; margin-left: auto; }
.mp-tour-dots i { width: 6px; height: 6px; border-radius: 0; background: #43303f; }
.mp-tour-dots i.on { background: #d483b2; }
.mp-tour-title { font: 600 13px/1.4 var(--k-font-body, sans-serif); color: #fdf4f9; margin-bottom: 5px; }
.mp-tour-text { font: 11.5px/1.65 var(--k-font-body, sans-serif); color: #cbb7c4; }
.mp-tour-text b { color: #ebd0df; font-weight: 600; }
.mp-tour-foot { display: flex; align-items: center; gap: 6px; margin-top: 10px; }
.mp-tour-skip {
  border: 0 !important; background: transparent !important; color: #998292 !important;
  font: 10.5px/1.4 var(--k-font-body, sans-serif); text-decoration: underline;
  text-underline-offset: 2px; cursor: pointer; padding: 4px 2px; margin-right: auto;
}
.mp-tour-skip:hover { color: #ebd0df !important; }
.mp-tour-nav {
  min-height: 32px; padding: 5px 11px;
  border: 2px solid #593e52 !important; border-radius: 2px !important;
  background: #241c29 !important; color: #efe6ec !important;
  font: 600 10.5px/1.2 var(--k-font-pixel, monospace);
  box-shadow: 2px 2px 0 #09060b; cursor: pointer;
}
.mp-tour-nav.primary {
  border-color: #d483b2 !important;
  background: #984e79 !important;
  color: #fdf2f8 !important;
}

/* 防止 SillyTavern 全局表单 CSS 拉伸月相弹窗与面板内的复选框/单选框 */
#moon-modal-mask input[type="checkbox"],
#moon-modal-mask input[type="radio"],
#moon-phase-panel input[type="checkbox"],
#moon-phase-panel input[type="radio"] {
  width: 16px !important;
  height: 16px !important;
  min-width: 16px !important;
  min-height: 16px !important;
  max-width: 16px !important;
  max-height: 16px !important;
  flex: 0 0 16px !important;
  margin: 0 !important;
  padding: 0 !important;
  accent-color: #d483b2 !important;
  vertical-align: middle !important;
}

/* ── 掌机雾面黑粉实体机身壳 ─────────────────────────────────────────────── */
#moon-phase-mask #moon-phase-panel {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  padding: 0 !important;
  overflow: hidden !important;
  background-color: var(--k-ink-1) !important;
  background-image:
    repeating-linear-gradient(0deg, rgba(255, 255, 255, .016) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(90deg, rgba(255, 255, 255, .012) 0 1px, transparent 1px 4px),
    linear-gradient(180deg, var(--k-ink-2) 0%, var(--k-ink-1) 48%, var(--k-ink-0) 100%) !important;
  border: 3px solid var(--k-border) !important;
  outline: 3px solid #0b080d !important;
  border-radius: 8px 8px 32px 8px !important;
  max-width: 492px !important;
  color: var(--k-fg) !important;
  font-family: var(--k-font-body) !important;
  font-size: 12px !important;
  line-height: 1.6 !important;
  /* 干净的实体塑料倒角 + 利落硬阴影，去掉刺眼的霓虹光晕 */
  box-shadow:
    inset 2px 2px 0 rgba(235, 208, 223, .12),
    inset -3px -3px 0 rgba(8, 5, 10, .82),
    7px 7px 0 rgba(8, 5, 10, .78) !important;
  overscroll-behavior: contain !important;
  -webkit-overflow-scrolling: touch;
}
#moon-phase-panel :is(button, input, select, textarea) { font-family: inherit; }
#moon-phase-panel :is(button, .mp-menu-card, .mp-fold-head, .mp-lcd-quick-tab, .mp-os-nav-btn, .mp-os-btab):focus-visible {
  outline: 2px solid var(--k-accent-2) !important;
  outline-offset: 1px !important;
}

/* ── 顶部掌机上盖铭牌 ───────────────────────────────────────────────────── */
#moon-phase-mask .mp-os-hud.mp-head {
  position: relative !important;
  flex: 0 0 auto;
  display: flex !important;
  align-items: center !important;
  gap: 9px !important;
  margin: 0 !important;
  padding: 9px 14px 10px !important;
  background: linear-gradient(180deg, #271e2c 0%, #1a141f 100%) !important;
  border-bottom: 3px solid var(--k-border-soft) !important;
  box-shadow: inset 0 1px 0 rgba(235, 208, 223, .10) !important;
}
#moon-phase-panel .mp-head::after {
  content: "";
  position: absolute;
  left: 0; right: 0; bottom: -3px;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(var(--k-accent-rgb), .52) 50%, transparent 100%);
  pointer-events: none;
}
#moon-phase-panel .mp-update-hitbox {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 9px !important;
  min-width: 0 !important;
  overflow: hidden !important;
  min-height: 36px;
  flex: 1 1 0% !important;
  max-width: none !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  cursor: pointer;
}
#moon-phase-panel .mp-head .mp-title-orb {
  flex: 0 0 32px !important;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  background: #2b2030;
  border: 2px solid var(--k-border);
  border-radius: 2px;
  box-shadow: 2px 2px 0 var(--k-shadow);
  font-size: 17px !important;
  line-height: 1 !important;
  filter: none !important;
}
#moon-phase-panel .mp-brand { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
#moon-phase-panel .mp-head .mp-title {
  display: block !important;
  flex: 0 0 auto !important;
  width: auto !important;
  font: 600 13px/1.25 var(--k-font-pixel) !important;
  letter-spacing: .6px !important;
  color: var(--k-accent-2) !important;
  text-shadow: 2px 2px 0 #110c14 !important;
  text-transform: none !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  max-width: 100%;
}
#moon-phase-panel .mp-head .mp-brand-sub {
  flex: 0 0 auto !important;
  font: 9.5px/1.35 var(--k-font-body);
  color: var(--k-fg-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
#moon-phase-panel .mp-head .mp-badge {
  align-self: center;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 7px !important;
  border-radius: 2px !important;
  border: 2px solid var(--k-border) !important;
  background: #251c29 !important;
  color: var(--k-accent-2) !important;
  font: 600 9.5px/1.25 var(--k-font-pixel) !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
  white-space: nowrap;
  cursor: pointer;
}
#moon-phase-panel .mp-head .mp-badge:hover {
  border-color: var(--k-accent) !important;
  background: #312336 !important;
}
#moon-phase-panel .mp-head .mp-badge.has-update {
  border-color: var(--k-accent) !important;
  background: #382334 !important;
  color: #f8e8f1 !important;
}
#moon-phase-panel .mp-head .mp-badge-new {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 4px;
  border-radius: 2px;
  background: #d483b2;
  color: #1c131d;
  font: 600 8.5px/1.1 var(--k-font-pixel);
  letter-spacing: 0;
}
#moon-phase-panel .mp-head .mp-close {
  width: 36px !important;
  height: 36px !important;
  flex: 0 0 36px;
  display: grid;
  place-items: center;
  padding: 0 !important;
  border: 2px solid var(--k-border) !important;
  border-radius: 2px !important;
  background: #271e2b !important;
  color: var(--k-fg-2) !important;
  font: 600 13px/1 var(--k-font-pixel) !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
  cursor: pointer;
}
#moon-phase-panel .mp-head .mp-close:hover {
  background: var(--k-accent-deep) !important;
  color: #fff6fa !important;
  border-color: var(--k-accent) !important;
}
#moon-phase-panel .mp-head .mp-close:active { transform: translate(2px, 2px); box-shadow: none !important; }

/* ── 两栏掌机 OS 骨架（桌面左侧模块槽 + 右侧掌机主体） ────────────────────── */
#moon-phase-mask .mp-os-shell {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 178px minmax(0, 1fr);
  overflow: hidden;
}
#moon-phase-mask .mp-os-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 11px 9px 18px;
  border-right: 3px solid var(--k-border-soft);
  background: linear-gradient(180deg, #141017 0%, #100c12 100%);
  overflow-y: auto;
}
#moon-phase-mask .mp-os-nav-section {
  font: 600 9.5px/1.3 var(--k-font-pixel);
  letter-spacing: 1px;
  color: var(--k-fg-3);
  padding: 2px 6px 6px;
  border-bottom: 1px dashed var(--k-line);
  margin-bottom: 2px;
}
#moon-phase-mask .mp-os-nav-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 7px 9px;
  border: 2px solid #302435;
  border-radius: 2px;
  background: #1b1520;
  color: var(--k-fg-2);
  font: 600 11.5px/1.2 var(--k-font-pixel);
  text-align: left;
  cursor: pointer;
  box-shadow: 2px 2px 0 var(--k-shadow);
  transition: transform 80ms var(--k-step), border-color 80ms var(--k-step), background 80ms var(--k-step);
}
#moon-phase-mask .mp-os-nav-btn:hover {
  border-color: var(--k-border);
  background: #261d2b;
  color: var(--k-fg);
}
#moon-phase-mask .mp-os-nav-btn:active { transform: translate(2px, 2px); box-shadow: none; }
#moon-phase-mask .mp-os-nav-btn.active {
  background: linear-gradient(90deg, #3a2436 0%, #261a27 100%);
  border-color: var(--k-accent);
  color: #faf0f5;
  box-shadow: inset 4px 0 0 var(--k-accent), 2px 2px 0 var(--k-shadow);
}
#moon-phase-mask .mp-os-nav-btn.active::before {
  content: "▶";
  font: 600 8.5px/1 var(--k-font-pixel);
  color: var(--k-accent);
  margin-right: -3px;
}
#moon-phase-mask .mp-os-nav-ico { flex: 0 0 17px; display: inline-flex; align-items: center; justify-content: center; color: var(--k-accent); opacity: .9; }
#moon-phase-mask .mp-os-nav-lbl { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#moon-phase-mask .mp-os-nav-num {
  padding: 1px 4px;
  border: 1px solid #443140;
  background: #140f17;
  font: 600 8.5px/1.2 var(--k-font-pixel);
  color: var(--k-fg-3);
}
#moon-phase-mask .mp-os-nav-btn.active .mp-os-nav-num {
  border-color: var(--k-accent);
  background: var(--k-accent);
  color: #1a1119;
}
#moon-phase-mask .mp-os-nav-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 2px dashed #372836;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
#moon-phase-mask .mp-os-nav-util {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 34px;
  padding: 6px 9px;
  border: 2px solid #392938;
  border-radius: 2px;
  background: #1b1520;
  color: var(--k-fg-2);
  font: 600 10.5px/1.2 var(--k-font-pixel);
  cursor: pointer;
  box-shadow: 2px 2px 0 var(--k-shadow);
}
#moon-phase-mask .mp-os-nav-util:hover { border-color: var(--k-accent); color: var(--k-accent-2); }
#moon-phase-mask .mp-os-nav-util small { font: 9px/1 var(--k-font-pixel); color: var(--k-fg-3); }
#moon-phase-mask .mp-os-nav-util.is-ok small { color: #8ad6ad; }

#moon-phase-mask .mp-os-main {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px 14px 14px;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--k-border) #141017;
}
#moon-phase-mask .mp-os-main::-webkit-scrollbar { width: 7px; }
#moon-phase-mask .mp-os-main::-webkit-scrollbar-track { background: #141017; border-left: 1px solid #2e2230; }
#moon-phase-mask .mp-os-main::-webkit-scrollbar-thumb { background: #5a3e52; border: 1px solid var(--k-border); border-radius: 0; }
#moon-phase-mask .mp-os-bottom-nav { display: none; }

/* ── 顶部 3 模式卡带切换条（护眼哑光樱粉，不晃眼） ───────────────────────── */
#moon-phase-panel .mp-display-mode-switch {
  display: flex !important;
  gap: 5px !important;
  margin: 0 0 8px !important;
  padding: 4px !important;
  border: 2px solid var(--k-border-soft) !important;
  border-radius: 2px !important;
  background: var(--k-ink-0) !important;
  box-shadow: inset 2px 2px 0 #09060b !important;
}
#moon-phase-panel .mp-display-mode-switch button {
  flex: 1;
  min-height: 36px !important;
  padding: 5px 8px !important;
  border: 2px solid #302435 !important;
  border-radius: 2px !important;
  background: #1b1520 !important;
  color: var(--k-fg-2) !important;
  font: 600 11px/1.2 var(--k-font-pixel) !important;
  letter-spacing: .4px;
  cursor: pointer;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-display-mode-switch button:hover {
  border-color: var(--k-border) !important;
  color: var(--k-fg) !important;
}
#moon-phase-panel .mp-display-mode-switch button.active {
  border-color: var(--k-accent) !important;
  background: var(--k-accent-deep) !important;
  color: #fdf2f8 !important;
  box-shadow: inset 0 1px 0 rgba(255, 232, 245, .22), 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-display-mode-switch button small {
  display: inline-block;
  margin-left: 5px;
  padding: 1px 4px;
  border: 1px solid currentColor;
  font: 600 8.5px/1.1 var(--k-font-pixel);
  opacity: .8;
  vertical-align: 1px;
}
#moon-phase-panel.mp-display-arcade .mp-guide,
#moon-phase-panel.mp-display-pocket .mp-guide { display: none !important; }

/* ── 紧凑单行指引条（把更多视觉空间留给掌机绿屏与实体键） ─────────────────── */
#moon-phase-panel .mp-guide {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0 0 9px;
  padding: 7px 10px;
  border: 2px solid var(--k-border-soft);
  border-left: 4px solid var(--k-accent);
  border-radius: 2px;
  background: #1b1520;
  box-shadow: 2px 2px 0 var(--k-shadow);
}
#moon-phase-panel .mp-guide.is-ok { border-left-color: #7eb894; }
#moon-phase-panel .mp-guide-main { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; min-width: 0; flex: 1; }
#moon-phase-panel .mp-guide-eyebrow {
  padding: 1px 5px;
  border: 1px solid var(--k-border);
  background: #271d2c;
  font: 600 8.5px/1.3 var(--k-font-pixel);
  color: var(--k-accent-2);
  white-space: nowrap;
}
#moon-phase-panel .mp-guide.is-ok .mp-guide-eyebrow { border-color: #5b8c70; background: #17241e; color: #a7d9bc; }
#moon-phase-panel .mp-guide-title { font: 600 11.5px/1.35 var(--k-font-body); color: var(--k-fg); }
#moon-phase-panel .mp-guide-desc { font: 10px/1.45 var(--k-font-body); color: var(--k-fg-3); flex-basis: 100%; }
#moon-phase-panel .mp-guide-link {
  border: 0; background: transparent; color: var(--k-accent);
  font: 10px/1.3 var(--k-font-pixel); text-decoration: underline; text-underline-offset: 2px;
  cursor: pointer; padding: 0;
}
#moon-phase-panel .mp-guide-actions { display: flex; flex: 0 0 auto; }
#moon-phase-panel .mp-guide-cta {
  min-height: 34px;
  padding: 6px 11px;
  border: 2px solid var(--k-accent) !important;
  border-radius: 2px !important;
  background: var(--k-accent-deep) !important;
  color: #fdf4f9 !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-guide-cta:hover { background: #ad598a !important; }
#moon-phase-panel .mp-guide-cta:active { transform: translate(2px, 2px); box-shadow: none !important; }

/* ── 通用像素卡片 ────────────────────────────────────────────────────────── */
#moon-phase-panel .mp-card {
  background: #1b1520 !important;
  border: 2px solid var(--k-border-soft) !important;
  border-radius: 2px !important;
  padding: 10px 12px !important;
  margin-bottom: 9px !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-card-title {
  display: flex; align-items: center; gap: 6px;
  font: 600 11.5px/1.4 var(--k-font-pixel); color: var(--k-accent-2); margin-bottom: 6px;
}
#moon-phase-panel .mp-card-title small {
  padding: 1px 5px; border: 1px solid var(--k-border-soft); background: #241c29;
  font: 600 8.5px/1.2 var(--k-font-pixel); color: var(--k-fg-3); margin-left: auto;
}

/* ── 掌机上屏幕镜面外框 + 经典护眼复古绿屏（两级 ID 锁死权威） ──────────────── */
#moon-phase-mask #moon-phase-panel .mp-lcd-card {
  position: relative !important;
  background: linear-gradient(180deg, #251d2a 0%, #17121b 100%) !important;
  border: 3px solid var(--k-border) !important;
  border-radius: 6px 6px 24px 6px !important;
  padding: 9px 12px 12px !important;
  margin-bottom: 10px !important;
  box-shadow:
    inset 2px 2px 0 rgba(235, 208, 223, .10),
    inset -2px -2px 0 rgba(8, 5, 10, .82),
    3px 3px 0 var(--k-shadow) !important;
}
#moon-phase-mask #moon-phase-panel .mp-console-bezel {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 0 4px 7px !important;
  margin-bottom: 7px !important;
  border-bottom: 2px solid #362838 !important;
  color: var(--k-fg-3) !important;
  font: 600 9.5px/1.2 var(--k-font-pixel) !important;
  letter-spacing: .8px !important;
}
#moon-phase-panel .mp-bezel-brand {
  color: var(--k-fg-2);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#moon-phase-panel .mp-power-led {
  display: inline-flex !important; align-items: center !important; gap: 5px !important;
  color: var(--k-accent-2) !important; font: 600 9px/1 var(--k-font-pixel) !important;
}
#moon-phase-panel .mp-power-led i {
  display: inline-block !important; width: 7px !important; height: 7px !important;
  border-radius: 50% !important;
  background: var(--k-accent) !important;
  box-shadow: 0 0 5px rgba(var(--k-accent-rgb), .55) !important;
}

/* 复古护眼绿屏本体（默认 green；在 设置→外观与阅读 切换暗樱屏时切 .mp-lcd-pink） */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen {
  position: relative !important;
  overflow: hidden !important;
  contain: paint !important;
  isolation: isolate !important;
  padding: 10px 11px !important;
  background: var(--k-lcd) !important;
  border: 3px solid #19221a !important;
  border-radius: 3px !important;
  color: var(--k-lcd-hi) !important;
  font: 12.5px/1.55 var(--k-font-pixel) !important;
  box-shadow:
    inset 3px 3px 0 rgba(20, 28, 21, .26),
    inset -2px -2px 0 rgba(196, 212, 174, .28) !important;
  -webkit-font-smoothing: none !important;
  image-rendering: pixelated !important;
}
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-lcd-screen {
  border-color: var(--k-border) !important;
  box-shadow: inset 3px 3px 0 rgba(8, 5, 10, .60), inset -1px -1px 0 rgba(212, 131, 178, .15) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image: radial-gradient(rgba(27, 37, 28, .085) 1px, transparent 1px);
  background-size: 3px 3px;
}
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-lcd-screen::before {
  background-image:
    repeating-linear-gradient(0deg, rgba(212, 131, 178, .045) 0 1px, transparent 1px 3px),
    radial-gradient(rgba(212, 131, 178, .06) 1px, transparent 1px);
  background-size: 100% 3px, 4px 4px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen > * {
  position: relative;
  z-index: 1;
  color: var(--k-lcd-hi) !important;
  text-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen :is(div, span, b, nav, section, header, small, strong) {
  border-color: var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen :is(button, select) {
  border: 1px solid var(--k-lcd-line) !important;
  background: var(--k-lcd-2) !important;
  color: var(--k-lcd-hi) !important;
  border-radius: 0 !important;
  font-family: var(--k-font-pixel) !important;
  box-shadow: none !important;
}

/* 绿屏顶部反色标题条 */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-head {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  gap: 8px !important;
  margin: -2px -2px 7px !important;
  padding: 4px 8px !important;
  background: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
  border: 0 !important;
  font: 600 11px/1.2 var(--k-font-pixel) !important;
  letter-spacing: .5px !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-head span,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-head b {
  color: var(--k-lcd-inv-fg) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-head b {
  padding: 1px 5px !important;
  border: 1px solid var(--k-lcd-inv-fg) !important;
  font-size: 9px !important;
}

/* 绿屏 4 页快捷页签（主页 / 角色 / 事件 / 字数） */
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs {
  display: grid !important;
  grid-template-columns: repeat(4, 1fr) !important;
  gap: 4px !important;
  margin: 0 0 7px !important;
  padding-bottom: 7px !important;
  border-bottom: 1px dashed var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab {
  min-height: 28px;
  padding: 3px 2px !important;
  border: 1px solid var(--k-lcd-line) !important;
  background: rgba(27, 37, 28, .06) !important;
  color: var(--k-lcd-hi) !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important;
  cursor: pointer;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-quick-tab.active {
  background: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
  border-color: var(--k-lcd-inv-bg) !important;
}

/* 屏内状态速览条（更紧凑，把黄金区域留给屏内 RPG 主菜单） */
#moon-phase-mask #moon-phase-panel .mp-lcd-top-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 6px 10px;
  padding: 2px 0 6px;
  border-bottom: 1px dashed var(--k-lcd-line) !important;
  font-size: 11.5px;
  font-weight: 600;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-diff-inline {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-summary-box {
  padding: 6px 8px;
  margin-top: 6px;
  border: 1px solid var(--k-lcd-line) !important;
  background: rgba(27, 37, 28, .06);
  font-size: 11px;
  line-height: 1.4;
}
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-lcd-summary-box {
  background: var(--k-lcd-2);
}
#moon-phase-mask #moon-phase-panel .mp-lcd-summary-head {
  font-weight: 600;
  margin-bottom: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed var(--k-lcd-line) !important;
  padding-bottom: 3px;
  color: var(--k-lcd-hi) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-summary-head span:last-child {
  padding: 0 5px;
  background: var(--k-lcd-inv-bg);
  color: var(--k-lcd-inv-fg) !important;
  font-size: 10px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px 12px;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-row {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  margin: 2px 0 !important;
  font-size: 11px !important;
  line-height: 1.3 !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-label {
  flex: 0 0 34px !important;
  font-weight: 600 !important;
  color: var(--k-lcd-ink) !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-bar {
  flex: 1 !important;
  height: 8px !important;
  padding: 1px !important;
  border: 1px solid var(--k-lcd-ink) !important;
  background: rgba(27, 37, 28, .10) !important;
  margin: 0 6px !important;
  box-sizing: border-box !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-fill {
  height: 100% !important;
  background: repeating-linear-gradient(90deg, var(--k-lcd-ink) 0 6px, transparent 6px 8px) !important;
}
#moon-phase-mask #moon-phase-panel .mp-rpg-stat-val {
  font-variant-numeric: tabular-nums;
  min-width: 32px;
  text-align: right;
  color: var(--k-lcd-hi) !important;
  font-weight: 600 !important;
}

/* ── 绿屏内置 RPG 游戏主菜单（光标 ▶ + 反色选中条 + 底部实时说明） ─────────── */
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-home {
  margin-top: 8px !important;
  padding-top: 7px !important;
  border-top: 2px solid var(--k-lcd-ink) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  margin: 0 0 6px !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important;
  letter-spacing: .6px !important;
  color: var(--k-lcd-hi) !important;
  text-shadow: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label::before,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label::after { display: none !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-label small {
  font-size: 9.5px;
  font-weight: 400;
  color: var(--k-lcd-muted) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-grid {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 5px !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card {
  position: relative !important;
  min-height: 44px !important;
  width: 100% !important;
  display: flex !important;
  align-items: center !important;
  gap: 7px !important;
  padding: 6px 8px !important;
  border: 1px solid var(--k-lcd-line) !important;
  border-radius: 0 !important;
  background: rgba(27, 37, 28, .05) !important;
  color: var(--k-lcd-hi) !important;
  box-shadow: none !important;
  text-align: left !important;
  cursor: pointer;
  transition: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card::before { display: none !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card .mp-rpg-cursor {
  flex: 0 0 11px;
  font: 600 11px/1 var(--k-font-pixel);
  color: transparent;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card.is-cursor,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card:hover {
  background: var(--k-lcd-inv-bg) !important;
  border-color: var(--k-lcd-inv-bg) !important;
  color: var(--k-lcd-inv-fg) !important;
  transform: none !important;
  box-shadow: 2px 2px 0 rgba(27, 37, 28, .28) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card.is-cursor .mp-rpg-cursor,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card:hover .mp-rpg-cursor {
  color: var(--k-lcd-inv-fg) !important;
  animation: mp-cursor-blink 1.1s steps(1, end) infinite;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-icon {
  display: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card > span:nth-child(3) {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card b {
  font: 600 11.5px/1.3 var(--k-font-pixel) !important;
  color: inherit !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card small {
  font: 9.5px/1.3 var(--k-font-body) !important;
  color: var(--k-lcd-muted) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card.is-cursor small,
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card:hover small {
  color: var(--k-lcd-inv-fg) !important;
  opacity: .88;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card > i {
  display: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-ready-dot {
  display: inline-block;
  margin-left: 4px;
  padding: 0 4px;
  border: 1px solid currentColor;
  background: transparent !important;
  color: inherit !important;
  font: 600 8.5px/1.3 var(--k-font-pixel) !important;
  font-style: normal;
  box-shadow: none !important;
  animation: none !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-cursor-desc {
  margin-top: 6px;
  padding: 5px 7px;
  border: 1px dashed var(--k-lcd-line) !important;
  background: rgba(27, 37, 28, .07);
  font: 10.5px/1.45 var(--k-font-body);
  color: var(--k-lcd-hi) !important;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-cursor-desc em {
  font-style: normal;
  font-family: var(--k-font-pixel);
  font-size: 9.5px;
  white-space: nowrap;
  padding: 1px 5px;
  background: var(--k-lcd-inv-bg);
  color: var(--k-lcd-inv-fg) !important;
}

/* 像素月相图标 & 像素心情脸 & 角色详情页 */
#moon-phase-mask #moon-phase-panel .mp-moon-pixel i.lit { background: #eef3e3 !important; }
#moon-phase-mask #moon-phase-panel .mp-moon-pixel i.shadow { background: #1b251c !important; }
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-moon-pixel i.lit { background: var(--k-lcd-ink) !important; }
#moon-phase-mask #moon-phase-panel.mp-lcd-pink .mp-moon-pixel i.shadow { background: rgba(212, 131, 178, .22) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-pixel-face { background: var(--k-lcd-2) !important; border: 1px solid var(--k-lcd-line) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-pixel-face i.on { background: var(--k-lcd-ink) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-character-head { margin-top: 2px !important; padding-bottom: 5px !important; border-bottom: 1px dashed var(--k-lcd-line) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats { display: grid !important; grid-template-columns: repeat(4, 1fr) !important; gap: 5px !important; padding: 6px 0 4px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats span { padding: 4px 3px !important; border: 1px solid var(--k-lcd-line) !important; background: rgba(27, 37, 28, .06) !important; text-align: center !important; font-size: 11px !important; color: var(--k-lcd-muted) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-stats b { display: block !important; font-size: 13px !important; color: var(--k-lcd-hi) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-voice { padding: 6px 8px !important; margin-top: 5px !important; border: 1px solid var(--k-lcd-line) !important; background: rgba(27, 37, 28, .05) !important; line-height: 1.6 !important; font-size: 11.5px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-voice small { display: inline-block; color: var(--k-lcd-ink) !important; font-size: 10px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-identity-chip { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 4px; padding: 4px 7px; border: 1px solid var(--k-lcd-line) !important; border-left: 3px solid var(--k-lcd-ink) !important; background: rgba(27, 37, 28, .05) !important; color: var(--k-lcd-muted) !important; font-size: 10.5px; }
#moon-phase-mask #moon-phase-panel .mp-lcd-identity-chip b { color: var(--k-lcd-hi) !important; font-weight: 600; }
#moon-phase-mask #moon-phase-panel .mp-lcd-event-entry { padding: 6px 8px !important; margin: 5px 0 !important; border: 1px solid var(--k-lcd-line) !important; background: rgba(27, 37, 28, .05) !important; font-size: 11.5px !important; }
#moon-phase-mask #moon-phase-panel #moon-token-box,
#moon-phase-mask #moon-phase-panel #moon-token-box * { color: var(--k-lcd-hi) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-settle,
#moon-phase-mask #moon-phase-panel .mp-lcd-inject { color: var(--k-lcd-muted) !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-pages,
#moon-phase-mask #moon-phase-panel .mp-lcd-page { min-height: 220px !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav {
  display: grid !important; grid-template-columns: 40px 1fr 40px !important;
  align-items: center !important; gap: 8px !important;
  margin-top: 6px !important; padding-top: 6px !important;
  border-top: 1px dashed var(--k-lcd-line) !important;
}
#moon-phase-mask #moon-phase-panel .mp-lcd-page-nav button { min-height: 30px !important; min-width: 40px !important; display: grid !important; place-items: center !important; }
#moon-phase-mask #moon-phase-panel .mp-lcd-screen-foot { font-size: 9.5px !important; padding-top: 5px !important; border-top: 1px dashed var(--k-lcd-line) !important; color: var(--k-lcd-muted) !important; }

/* ── 紧贴绿屏下方的实体掌机操控 deck（十字键 + SELECT/START + 哑光粉 A/B 键）── */
#moon-phase-mask #moon-phase-panel .mp-console-cluster {
  display: grid !important;
  grid-template-columns: auto 1fr auto !important;
  align-items: center !important;
  gap: 14px !important;
  max-width: 680px !important;
  margin: 0 auto 10px !important;
  padding: 13px 20px 14px !important;
  border: 2px solid var(--k-border-soft) !important;
  border-radius: 6px 6px 24px 6px !important;
  background: linear-gradient(180deg, #1d1622 0%, #140f17 100%) !important;
  box-shadow:
    inset 2px 2px 0 rgba(235, 208, 223, .08),
    inset -2px -2px 0 rgba(8, 5, 10, .75),
    3px 3px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-dpad-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}
#moon-phase-panel .mp-dpad { position: relative !important; width: 84px !important; height: 84px !important; flex: 0 0 84px; }
#moon-phase-panel .mp-dpad-btn {
  background: linear-gradient(180deg, #33273a 0%, #241b2a 100%) !important;
  border: 2px solid #0d0910 !important;
  color: var(--k-accent-2) !important;
  font: 600 10px/1 var(--k-font-pixel) !important;
  box-shadow: inset 2px 2px 0 rgba(235, 208, 223, .14), 0 3px 0 #0d0910 !important;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
#moon-phase-panel .mp-dpad-btn:hover { background: #3f2f47 !important; color: #f8eef4 !important; }
#moon-phase-panel .mp-dpad-btn:active,
#moon-phase-panel .mp-dpad-btn.is-pressed {
  background: var(--k-accent-deep) !important;
  color: #fff6fa !important;
  transform: translateY(2px) !important;
  box-shadow: inset 2px 2px 0 rgba(8, 5, 10, .45) !important;
}
#moon-phase-panel .mp-dpad-center {
  top: 28px !important; left: 28px !important; width: 28px !important; height: 28px !important;
  border-radius: 0 !important; border: 0 !important; background: #291f30 !important; z-index: 3;
}
#moon-phase-panel .mp-dpad-center::after {
  top: 7px !important; left: 7px !important; width: 14px !important; height: 14px !important;
  border-radius: 50%; background: #19131e !important;
  box-shadow: inset 1px 1px 0 #0a070c, 1px 1px 0 rgba(235, 208, 223, .10);
}
#moon-phase-panel .mp-dpad-up { top: 0 !important; left: 28px !important; width: 28px !important; height: 30px !important; border-radius: 3px 3px 0 0 !important; }
#moon-phase-panel .mp-dpad-down { bottom: 0 !important; left: 28px !important; width: 28px !important; height: 30px !important; border-radius: 0 0 3px 3px !important; }
#moon-phase-panel .mp-dpad-left { left: 0 !important; top: 28px !important; width: 30px !important; height: 28px !important; border-radius: 3px 0 0 3px !important; }
#moon-phase-panel .mp-dpad-right { right: 0 !important; top: 28px !important; width: 30px !important; height: 28px !important; border-radius: 0 3px 3px 0 !important; }
#moon-phase-panel .mp-ctrl-hint {
  font: 600 9px/1.2 var(--k-font-pixel);
  color: var(--k-fg-3);
  letter-spacing: .3px;
}

/* 中间倾斜胶键 SELECT / START */
#moon-phase-panel .mp-pill-keys { display: flex !important; flex-direction: column; align-items: center; gap: 6px; }
#moon-phase-panel .mp-pill-row { display: flex; gap: 14px; }
#moon-phase-panel .mp-select-key,
#moon-phase-panel .mp-start-key {
  min-width: 64px; min-height: 28px; padding: 5px 12px;
  border: 2px solid var(--k-border) !important;
  border-radius: 999px !important;
  background: linear-gradient(180deg, #322435 0%, #201724 100%) !important;
  color: var(--k-accent-2) !important;
  font: 600 9.5px/1.1 var(--k-font-pixel) !important;
  white-space: nowrap;
  transform: rotate(-14deg) !important;
  box-shadow: inset 0 1px 0 rgba(235, 208, 223, .16), 1px 3px 0 var(--k-shadow) !important;
  cursor: pointer;
}
#moon-phase-panel .mp-select-key:hover,
#moon-phase-panel .mp-start-key:hover { border-color: var(--k-accent) !important; background: #412d42 !important; color: #f8eef4 !important; }
#moon-phase-panel .mp-select-key:active,
#moon-phase-panel .mp-start-key:active { transform: rotate(-14deg) translate(1px, 2px) !important; box-shadow: none !important; }
#moon-phase-panel .mp-start-key.unconfigured { border-style: dashed !important; border-color: rgba(var(--k-accent-rgb), .42) !important; }
#moon-phase-panel .mp-pill-labels { display: flex; gap: 14px !important; color: var(--k-fg-3); font: 600 9px/1.2 var(--k-font-pixel); }
#moon-phase-panel .mp-pill-labels span { min-width: 60px; text-align: center; }

/* 右侧哑光蔷薇粉立体 A / B 圆键（护眼柔和不刺眼，但立体手感十足） */
#moon-phase-panel .mp-action-block { display: flex !important; flex-direction: column; align-items: flex-end; gap: 8px; }
#moon-phase-panel .mp-action-cluster { display: flex; gap: 12px; transform: rotate(-14deg); padding-right: 4px; }
#moon-phase-panel .mp-ab-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; }
#moon-phase-panel .mp-ab-sub { font: 600 8.5px/1 var(--k-font-pixel); color: var(--k-fg-3); }
#moon-phase-panel .mp-round-btn {
  width: 38px !important; height: 38px !important; min-width: 38px;
  border-radius: 50% !important;
  border: 2px solid #0d0910 !important;
  background: radial-gradient(circle at 32% 28%, #d698be 0%, #a55686 58%, #77375f 100%) !important;
  color: #fdf2f8 !important;
  font: 600 13px/1 var(--k-font-pixel) !important;
  text-shadow: 1px 1px 0 #451c35;
  box-shadow: inset 0 2px 0 rgba(255, 232, 245, .24), 0 4px 0 #472038, 0 5px 0 #0a070c !important;
  cursor: pointer;
  touch-action: manipulation;
  transition: transform 70ms var(--k-step), box-shadow 70ms var(--k-step);
}
#moon-phase-panel .mp-btn-a {
  background: radial-gradient(circle at 32% 28%, #e8b4d3 0%, #c973a7 56%, #944876 100%) !important;
  color: #1e0f1a !important;
  text-shadow: 0 1px 0 rgba(255, 236, 246, .42);
}
#moon-phase-panel .mp-round-btn:hover { filter: brightness(1.08); }
#moon-phase-panel .mp-round-btn:active,
#moon-phase-panel .mp-round-btn.is-pressed {
  transform: translateY(3px) !important;
  box-shadow: inset 0 2px 0 rgba(10, 7, 12, .35), 0 1px 0 #472038 !important;
}
#moon-phase-panel .mp-speaker-grill {
  display: flex !important; flex-direction: row !important; gap: 5px !important;
  transform: rotate(-28deg); margin-right: 6px; opacity: .85;
}
#moon-phase-panel .mp-speaker-grill i {
  display: block; width: 4px !important; height: 15px !important; border-radius: 0 !important;
  background: #0d0910 !important; box-shadow: 1px 0 0 rgba(212, 131, 178, .18);
}

/* ── 二级页、折叠块、设置行、像素拨片开关、主神空间、脚本档案、弹窗 ────────── */
#moon-phase-panel .mp-sub-label {
  display: flex; align-items: center; gap: 7px; margin: 2px 0 9px !important;
  font: 600 11px/1.2 var(--k-font-pixel) !important; letter-spacing: 1.2px !important;
  color: var(--k-accent-2) !important; text-shadow: none !important;
}
#moon-phase-panel .mp-sub-label::before { content: "▪"; color: var(--k-accent); }
#moon-phase-panel .mp-sub-label::after {
  content: ""; flex: 1; height: 2px;
  background: repeating-linear-gradient(90deg, rgba(var(--k-accent-rgb), .36) 0 6px, transparent 6px 10px);
}
#moon-phase-panel .mp-fold {
  border: 2px solid var(--k-border-soft); border-radius: 2px; background: #19141d;
  margin-bottom: 9px; overflow: hidden; box-shadow: 2px 2px 0 var(--k-shadow);
}
#moon-phase-panel .mp-fold[data-open="1"] { border-color: var(--k-border); }
#moon-phase-panel .mp-fold-head {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 11px;
  border: 0; border-bottom: 1px solid transparent;
  background: linear-gradient(180deg, #241c29 0%, #1b1520 100%);
  color: inherit; text-align: left; cursor: pointer;
}
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-head {
  border-bottom: 2px dashed #4a3444; background: linear-gradient(180deg, #302233 0%, #221926 100%);
}
#moon-phase-panel .mp-fold-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
#moon-phase-panel .mp-fold-title { font: 600 12px/1.35 var(--k-font-pixel); color: var(--k-accent-2); }
#moon-phase-panel .mp-fold-desc { font: 10px/1.5 var(--k-font-body); color: var(--k-fg-3); }
#moon-phase-panel .mp-fold-chev { color: var(--k-accent); font-size: 11px; transition: transform 160ms var(--k-ease); }
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-chev { transform: rotate(180deg); }
#moon-phase-panel .mp-fold-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 220ms var(--k-ease); }
#moon-phase-panel .mp-fold[data-open="1"] .mp-fold-body { grid-template-rows: 1fr; }
#moon-phase-panel .mp-fold-clip { min-height: 0; overflow: hidden; }
#moon-phase-panel .mp-fold-inner { padding: 10px 12px 12px; }

#moon-phase-panel .mp-set-row {
  display: flex !important; align-items: center !important; justify-content: space-between !important;
  gap: 10px !important; padding: 9px 0 !important; margin: 0 !important;
  border-top: 1px dashed #3e2d3c !important;
}
#moon-phase-panel .mp-set-row:first-child { border-top: 0 !important; padding-top: 2px !important; }
#moon-phase-panel .mp-set-info { flex: 1 1 auto; min-width: 0; }
#moon-phase-panel .mp-set-title { font: 600 11.5px/1.4 var(--k-font-pixel); color: var(--k-fg); display: flex; align-items: center; gap: 5px; }
#moon-phase-panel .mp-set-desc { font: 10.5px/1.55 var(--k-font-body); color: var(--k-fg-3); margin-top: 2px; }
#moon-phase-panel .mp-set-ctl { flex: 0 0 auto; }
#moon-phase-panel .mp-set-ctl button,
#moon-phase-panel .mp-set-block button { min-height: 36px !important; min-width: 52px; padding: 6px 11px !important; }

/* 护眼像素拨片开关（保留 ≥40px 手机触控目标） */
#moon-phase-panel :is(.mp-antisl, .mp-extra-btn, .mp-cardmode-btn, .mp-fanfic-btn, .mp-safelock-btn, .mp-pacing-btn) {
  min-height: 40px !important; min-width: 54px; padding: 6px 12px !important;
  border: 2px solid #4d3749 !important; border-radius: 2px !important;
  background: #201825 !important; color: var(--k-fg-2) !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important; cursor: pointer; white-space: nowrap;
}
#moon-phase-panel :is(.mp-antisl, .mp-extra-btn, .mp-cardmode-btn, .mp-fanfic-btn, .mp-safelock-btn, .mp-pacing-btn):active {
  transform: translate(2px, 2px); box-shadow: none !important;
}
#moon-phase-panel :is(.mp-antisl.on, .mp-extra-btn.on, .mp-cardmode-btn.on, .mp-fanfic-btn.on, .mp-pacing-btn.Adi, .mp-pacing-btn.And, .mp-pacing-btn.All, .mp-safelock-btn.on) {
  border-color: var(--k-accent) !important; background: #3b2436 !important; color: var(--k-accent-2) !important;
}
#moon-phase-panel .mp-safelock-btn.on::before { content: "■ "; color: var(--k-accent); }
#moon-phase-panel .mp-safelock-btn.off::before { content: "□ "; color: var(--k-fg-3); }

#moon-phase-panel .mp-grid { display: grid !important; grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; margin: 0 !important; }
#moon-phase-panel .mp-btn {
  display: flex !important; flex-direction: column !important; align-items: flex-start !important;
  justify-content: center !important; gap: 3px !important; min-height: 52px !important; padding: 8px 11px !important;
  border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important;
  background: linear-gradient(180deg, #251d2a 0%, #1b1520 100%) !important; color: var(--k-fg) !important;
  font: 600 11.5px/1.35 var(--k-font-pixel) !important; text-align: left !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important; cursor: pointer;
}
#moon-phase-panel .mp-btn:hover { border-color: var(--k-accent) !important; }
#moon-phase-panel .mp-btn:active { transform: translate(2px, 2px); box-shadow: none !important; }
#moon-phase-panel .mp-btn small { display: block !important; font: 10px/1.45 var(--k-font-body) !important; color: var(--k-fg-3) !important; font-weight: 400 !important; white-space: normal; }
#moon-phase-panel .mp-btn-highlight { border-color: var(--k-border) !important; background: linear-gradient(180deg, #352233 0%, #231825 100%) !important; color: var(--k-accent-2) !important; }
#moon-phase-panel .mp-btn-user { border-color: #7d5b76 !important; background: linear-gradient(180deg, #2d2030 0%, #1e1622 100%) !important; color: #e8cde0 !important; }

#moon-phase-panel .mp-subpage-switch { gap: 4px !important; margin-bottom: 9px !important; }
#moon-phase-panel .mp-subpage-tab {
  min-height: 36px; padding: 5px 3px !important;
  border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important;
  background: #1a141e !important; color: var(--k-fg-2) !important;
  font: 600 10px/1.2 var(--k-font-pixel) !important; box-shadow: 2px 2px 0 var(--k-shadow) !important; cursor: pointer;
}
#moon-phase-panel .mp-subpage-tab.active { border-color: var(--k-accent) !important; background: var(--k-accent-deep) !important; color: #fdf2f8 !important; }
#moon-phase-panel .mp-menu-page-head {
  gap: 10px !important; padding: 8px 10px !important; margin-bottom: 9px !important;
  border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important; background: #1d1622 !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-menu-back {
  min-height: 34px; padding: 5px 10px !important;
  border: 2px solid var(--k-border) !important; border-radius: 2px !important;
  background: #2b2030 !important; color: var(--k-accent-2) !important;
  font: 600 10.5px/1.2 var(--k-font-pixel) !important; box-shadow: 2px 2px 0 var(--k-shadow) !important; cursor: pointer;
}
#moon-phase-panel .mp-menu-back:hover { background: var(--k-accent-deep) !important; color: #f8eef4 !important; border-color: var(--k-accent) !important; }
#moon-phase-panel .mp-menu-page-head small { font: 9px/1.3 var(--k-font-pixel) !important; color: var(--k-accent) !important; }
#moon-phase-panel .mp-menu-page-head b { font: 600 12.5px/1.3 var(--k-font-pixel) !important; color: var(--k-fg) !important; }
#moon-phase-panel .mp-page-led { width: 7px; height: 7px; border-radius: 0 !important; background: var(--k-accent); }

/* 难度选择器 */
#moon-phase-panel .mp-mode-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; margin: 8px 0 8px; }
#moon-phase-panel .mp-mode-btn {
  display: block; width: 100%; min-height: 54px !important; padding: 7px 4px !important;
  border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important;
  background: #1d1622 !important; color: var(--k-fg-2) !important;
  font-family: var(--k-font-pixel) !important; box-shadow: 2px 2px 0 var(--k-shadow) !important;
  white-space: normal !important; cursor: pointer;
}
#moon-phase-panel .mp-mode-btn.active { border-color: var(--k-accent) !important; background: #382235 !important; color: var(--k-accent-2) !important; }
#moon-phase-panel .mp-mode-btn[data-mode="challenge"] { grid-column: 1 / -1; }
#moon-phase-panel .mp-mode-description { font-size: 10.5px !important; line-height: 1.6 !important; color: var(--k-fg-2) !important; }

/* 街机小游戏框（跟随护眼复古绿屏 / 暗樱屏） */
#moon-phase-mask #moon-phase-panel .mp-arcade-box {
  background: var(--k-lcd) !important;
  border: 3px solid #19221a !important;
  outline: 2px solid #0b080d !important;
  color: var(--k-lcd-hi) !important;
  box-shadow: inset 2px 2px 0 rgba(20, 28, 21, .24), 3px 3px 0 var(--k-shadow) !important;
}
#moon-phase-mask #moon-phase-panel .mp-arcade-brand,
#moon-phase-mask #moon-phase-panel .mp-arcade-title,
#moon-phase-mask #moon-phase-panel .mp-arcade-hud,
#moon-phase-mask #moon-phase-panel .mp-arcade-hud b,
#moon-phase-mask #moon-phase-panel .mp-arcade-record-time,
#moon-phase-mask #moon-phase-panel .mp-arcade-session-stats,
#moon-phase-mask #moon-phase-panel .mp-arcade-state,
#moon-phase-mask #moon-phase-panel .mp-arcade-foot { color: var(--k-lcd-hi) !important; }
#moon-phase-mask #moon-phase-panel .mp-arcade-frame { border: 2px solid var(--k-lcd-ink) !important; background: var(--k-lcd-2) !important; }

/* 主神空间 & 脚本档案（护眼雾面黑粉统一） */
#moon-phase-panel .mp-dg-run {
  background: #221927 !important; border: 2px solid var(--k-border) !important; border-radius: 2px !important;
  padding: 11px 12px !important; margin-bottom: 10px !important; box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-dg-run b { font: 600 13px/1.35 var(--k-font-pixel) !important; color: var(--k-accent-2) !important; }
#moon-phase-panel .mp-dg-run small { color: var(--k-fg-2) !important; }
#moon-phase-panel .mp-dg-time { height: 10px !important; border-radius: 0 !important; background: #130e16 !important; border: 1px solid var(--k-border) !important; padding: 1px !important; }
#moon-phase-panel .mp-dg-time i { border-radius: 0 !important; background: repeating-linear-gradient(90deg, var(--k-accent) 0 8px, transparent 8px 10px) !important; }
#moon-phase-panel .mp-dg-time i.is-near { background: repeating-linear-gradient(90deg, #d6a95c 0 8px, transparent 8px 10px) !important; }
#moon-phase-panel .mp-dg-time i.is-full { background: repeating-linear-gradient(90deg, #7eb894 0 8px, transparent 8px 10px) !important; }
#moon-phase-panel .mp-dg-time-lab { color: var(--k-accent-2) !important; font-family: var(--k-font-pixel) !important; }
#moon-phase-panel .mp-dg-hp-lab { color: var(--k-fg-2) !important; font-family: var(--k-font-pixel) !important; flex: 0 0 64px !important; }
#moon-phase-panel .mp-dg-hp-bar { height: 10px !important; border-radius: 0 !important; background: #130e16 !important; border: 1px solid #593e52 !important; padding: 1px !important; }
#moon-phase-panel .mp-dg-hp-bar i { border-radius: 0 !important; background: repeating-linear-gradient(90deg, #cf83b0 0 8px, transparent 8px 10px) !important; }
#moon-phase-panel .mp-dg-hp-bar i.is-low { background: repeating-linear-gradient(90deg, #d6a95c 0 8px, transparent 8px 10px) !important; }
#moon-phase-panel .mp-dg-hp-bar i.is-crit { background: repeating-linear-gradient(90deg, #c95b73 0 8px, transparent 8px 10px) !important; }
#moon-phase-panel .mp-dg-hp-row b { font-family: var(--k-font-pixel) !important; color: var(--k-fg) !important; }
#moon-phase-panel .mp-dg-row,
#moon-phase-panel .mp-dg-rule,
#moon-phase-panel .mp-arc-row {
  background: #1c1621 !important; border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-dg-rule-n { flex: 0 0 22px !important; text-align: center !important; font: 600 10.5px/1.4 var(--k-font-pixel) !important; color: var(--k-accent-2) !important; border: 1px solid var(--k-border-soft); background: #261d2b; }
#moon-phase-panel .mp-dg-rule-t { color: var(--k-fg) !important; font-size: 11.5px !important; }
#moon-phase-panel .mp-dg-pick {
  border-radius: 2px !important; border: 2px solid #4d3749 !important; background: #221a27 !important;
  color: var(--k-fg-2) !important; font: 600 11px/1 var(--k-font-pixel) !important; padding: 6px 10px !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important;
}
#moon-phase-panel .mp-dg-pick.is-on { background: var(--k-accent-deep) !important; border-color: var(--k-accent) !important; color: #fdf2f8 !important; }
#moon-phase-panel .mp-dg-last { border-radius: 2px !important; background: #29201c !important; border: 1px solid #b8914f !important; color: #ebd29d !important; }
#moon-phase-panel .mp-dg-warn { border-radius: 2px !important; background: #2e1921 !important; border: 2px solid #b85870 !important; color: #f0c2ce !important; }
#moon-phase-panel .mp-dg-empty,
#moon-phase-panel .mp-arc-empty { background: #19141d !important; border: 2px dashed var(--k-border-soft) !important; border-radius: 2px !important; color: var(--k-fg-2) !important; }
#moon-phase-panel .mp-dg-code { background: #130e16 !important; border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important; color: var(--k-accent-2) !important; }
#moon-phase-panel .mp-dg-check input,
#moon-phase-panel .mp-arc-sw input { accent-color: var(--k-accent) !important; }
#moon-phase-panel .mp-arc { border-top: 2px dashed var(--k-border-soft) !important; }
#moon-phase-panel .mp-arc-head b { font-family: var(--k-font-pixel) !important; color: var(--k-accent-2) !important; }

/* 状态栏 & 命运条 & 输入域 & 弹窗 */
#moon-phase-panel .mp-status {
  margin-top: 4px !important; padding: 8px 11px !important;
  border: 2px solid var(--k-border-soft) !important; border-left: 4px solid var(--k-accent) !important;
  border-radius: 2px !important; background: #141017 !important; color: var(--k-fg-2) !important;
  font: 10px/1.6 var(--k-font-pixel) !important; max-height: 160px;
}
#moon-phase-panel .mp-status :is(b, strong) { color: var(--k-accent-2) !important; font-weight: 600 !important; }
#moon-phase-panel .mp-fate { display: flex; align-items: center; gap: 7px; margin-top: 4px; padding: 8px 10px; border: 2px solid var(--k-border-soft); border-radius: 2px; background: #141017; color: var(--k-fg-2); font: 10.5px/1.45 var(--k-font-pixel); }
#moon-phase-panel .mp-fate-dot { width: 8px; height: 8px; border-radius: 0; flex: 0 0 8px; }
#moon-phase-panel :is(input, textarea, select),
#moon-modal-mask :is(input, textarea, select) {
  min-height: 36px; padding: 7px 9px;
  border: 2px solid var(--k-border-soft) !important; border-radius: 2px !important;
  background: #141017 !important; color: var(--k-fg) !important;
  font: 11.5px/1.5 var(--k-font-body) !important; font-variant-numeric: tabular-nums; box-sizing: border-box;
}
#moon-phase-panel :is(input, textarea, select):focus,
#moon-modal-mask :is(input, textarea, select):focus {
  outline: none !important; border-color: var(--k-accent) !important;
}
#moon-modal-mask.mp-pixel-modal { background: radial-gradient(circle at 50% 30%, rgba(28, 20, 32, .84) 0%, rgba(10, 7, 12, .94) 100%) !important; }
#moon-modal-mask.mp-pixel-modal > div {
  position: relative; padding: 16px !important;
  border: 1px solid var(--k-border) !important; outline: 1px solid var(--k-border-soft) !important; border-radius: 4px !important;
  background: linear-gradient(180deg, #211a26 0%, #141017 100%) !important;
  color: var(--k-fg) !important; font-family: var(--k-font-body) !important;
  box-shadow: 0 0 0 2px #0b080d, 6px 6px 0 var(--k-shadow) !important; max-width: 540px !important;
}
#moon-modal-mask.mp-pixel-modal > div > div:first-child {
  display: flex; align-items: center; gap: 7px; margin: 0 0 12px !important; padding: 0 0 10px !important;
  border-bottom: 2px dashed var(--k-border-soft) !important; color: var(--k-accent-2) !important;
  font: 600 13px/1.4 var(--k-font-pixel) !important; text-shadow: none !important;
}
#moon-modal-mask.mp-pixel-modal button {
  min-height: 38px; padding: 7px 13px !important; border: 2px solid var(--k-border) !important; border-radius: 2px !important;
  background: #271e2c !important; color: var(--k-fg) !important; font: 600 11px/1.25 var(--k-font-pixel) !important;
  box-shadow: 2px 2px 0 var(--k-shadow) !important; cursor: pointer;
}
#moon-modal-mask.mp-pixel-modal #moon-modal-confirm,
#moon-modal-mask.mp-pixel-modal #moon-step-next {
  border-color: var(--k-accent) !important; background: var(--k-accent-deep) !important; color: #fdf2f8 !important;
}

/* 攻略悬浮挂件同步柔和护眼黑粉 */
#moon-rhud-ball { border-color: var(--k-accent, #d483b2) !important; background: linear-gradient(180deg, #271e2c 0%, #19141d 100%) !important; }
#moon-rhud-ball .rhud-ball-pts { background: #c97aa8 !important; color: #191018 !important; }
#moon-rhud { border-color: #7d536f !important; background: linear-gradient(180deg, #211a26 0%, #151018 100%) !important; }
#moon-rhud .rhud-top { background: #2a2030 !important; border-bottom-color: #4a3545 !important; }
#moon-rhud .rhud-tab.on { background: #984e79 !important; color: #fdf2f8 !important; border-color: #d483b2 !important; }
#moon-rhud .rhud-btn.hot { background: #984e79 !important; border-color: #d483b2 !important; color: #fdf2f8 !important; }
#moon-rhud .rhud-board { background: #19131e !important; border-color: #593e52 !important; }
#moon-rhud .rhud-board-hd { color: #ebd0df !important; border-bottom-color: #43303f !important; }
#moon-rhud .rhud-offer { background: #221a28 !important; border-color: #4d3749 !important; }
#moon-rhud .rhud-foot { background: #17111c !important; border-top-color: #43303f !important; color: #cbb7c4 !important; }

/* 设置内「楼内状态卡」皮肤选择按钮同步护眼黑粉并左对齐 */
#moon-phase-panel [data-skin-pick] {
  border: 2px solid #4d3749 !important;
  border-radius: 2px !important;
  background: #211a26 !important;
  color: #cbb7c4 !important;
  font-family: var(--k-font-pixel) !important;
}
#moon-phase-panel [data-skin-pick]:hover {
  border-color: #b8749d !important;
  color: #efe6ec !important;
}
#moon-phase-panel [data-skin-pick][style*="#a855f7"],
#moon-phase-panel [data-skin-pick][style*="168,85,247"],
#moon-phase-panel [data-skin-pick][style*="168, 85, 247"] {
  border-color: #d483b2 !important;
  background: #3a2436 !important;
  color: #fdf2f8 !important;
}
#moon-phase-panel .mp-set-block > div[style*="justify-content:flex-end"] {
  justify-content: flex-start !important;
  margin-top: 6px;
}

/* ── 宽屏掌机工作台（>= 680px） ──────────────────────────────────────────── */
@media (min-width: 680px) {
  #moon-phase-mask { padding: 16px !important; }
  #moon-phase-mask #moon-phase-panel {
    max-width: min(920px, 94vw) !important;
    max-height: 94dvh !important;
  }
  #moon-phase-mask .mp-lcd-card,
  #moon-phase-mask .mp-pocket-card,
  #moon-phase-mask .mp-console-cluster {
    max-width: 680px !important;
    margin-left: auto !important;
    margin-right: auto !important;
  }
  #moon-phase-mask .mp-subpage-switch { grid-template-columns: repeat(auto-fit, minmax(82px, 1fr)) !important; }
}

/* ── 手机窄屏单手掌机模式（<= 679px） ────────────────────────────────────── */
@media (max-width: 679px) {
  #moon-phase-mask {
    padding: 0 !important;
    justify-content: flex-start !important;
    align-items: stretch !important;
  }
  #moon-phase-mask #moon-phase-panel {
    position: fixed !important;
    inset: 0 !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    margin: 0 !important;
    transform: none !important;
    width: 100vw !important; max-width: 100vw !important; min-width: 0 !important;
    height: 100dvh !important; max-height: 100dvh !important;
    border-radius: 0 !important; border-width: 2px !important; outline: 0 !important; box-shadow: none !important;
    box-sizing: border-box !important;
  }
  #moon-phase-mask .mp-os-hud.mp-head { padding: calc(env(safe-area-inset-top, 0px) + 5px) 10px 6px !important; gap: 6px !important; }
  #moon-phase-mask .mp-os-shell { grid-template-columns: minmax(0, 1fr) !important; width: 100% !important; }
  #moon-phase-mask .mp-os-nav { display: none !important; }
  #moon-phase-mask .mp-os-main { padding: 6px 8px 10px !important; }
  #moon-phase-mask .mp-head .mp-title { font-size: 11px !important; }
  #moon-phase-mask .mp-head .mp-brand-sub { font-size: 8.5px !important; }
  #moon-phase-mask .mp-head .mp-badge { padding: 2px 5px !important; font-size: 8.5px !important; }
  #moon-phase-mask .mp-head .mp-close { width: 30px !important; height: 30px !important; flex: 0 0 30px !important; }

  /* 顶部 3 模式卡带条瘦身 */
  #moon-phase-mask .mp-display-mode-switch { gap: 4px !important; margin: 0 0 6px !important; padding: 3px !important; }
  #moon-phase-mask .mp-display-mode-switch button { min-height: 30px !important; padding: 4px 5px !important; font-size: 10.5px !important; }
  #moon-phase-mask .mp-display-mode-switch button small { display: none !important; }

  /* 顶部提示条瘦身：已就绪时收成单行，不再吃掉 140px 屏幕高度 */
  #moon-phase-mask .mp-guide { flex-direction: column; align-items: stretch; gap: 6px; margin: 0 0 6px !important; padding: 6px 9px !important; }
  #moon-phase-mask .mp-guide-cta { width: 100%; min-height: 32px !important; padding: 5px 10px !important; }
  #moon-phase-mask .mp-guide.is-ok { flex-direction: row !important; align-items: center !important; justify-content: space-between !important; gap: 8px !important; }
  #moon-phase-mask .mp-guide.is-ok .mp-guide-desc { display: none !important; }
  #moon-phase-mask .mp-guide.is-ok .mp-guide-main { gap: 4px 6px !important; }
  #moon-phase-mask .mp-guide.is-ok .mp-guide-title { font-size: 10.5px !important; }
  #moon-phase-mask .mp-guide.is-ok .mp-guide-cta { width: auto !important; min-height: 30px !important; padding: 4px 10px !important; font-size: 10px !important; }

  /* 掌机屏紧凑化：去掉桌面键盘提示，菜单保留双列节省纵向空间 */
  #moon-phase-mask #moon-phase-panel .mp-lcd-card {
    max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;
    padding: 6px 8px 8px !important; margin-bottom: 7px !important; border-radius: 6px 6px 14px 6px !important;
  }
  #moon-phase-mask #moon-phase-panel .mp-console-bezel {
    max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;
    padding: 0 2px 4px !important; margin-bottom: 5px !important; font-size: 8.5px !important;
  }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen {
    max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;
    padding: 7px 8px !important;
  }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen-head { margin-bottom: 5px !important; padding: 3px 6px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs { margin-bottom: 5px !important; padding-bottom: 5px !important; gap: 3px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs button { min-height: 26px !important; padding: 3px 2px !important; font-size: 10px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen-foot,
  #moon-phase-mask #moon-phase-panel .mp-lcd-foot-hint { display: none !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-nav { margin-top: 6px !important; padding-top: 5px !important; }
  #moon-phase-mask .mp-grid { grid-template-columns: 1fr !important; }
  #moon-phase-mask .mp-lcd-screen .mp-menu-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 4px !important; }
  #moon-phase-mask .mp-lcd-screen .mp-menu-card { min-height: 36px !important; padding: 5px 6px !important; }
  #moon-phase-mask .mp-lcd-stat-grid { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)) !important; gap: 4px !important; }

  /* 手机端收起重复占屏的实体十字键与 AB 叠层，改为轻薄一行「说明书 / AI 钥匙」快捷条 */
  #moon-phase-mask .mp-console-cluster {
    display: flex !important; gap: 8px !important; padding: 6px 8px !important; margin-bottom: 7px !important;
    justify-content: center !important; align-items: center !important;
  }
  #moon-phase-mask .mp-dpad-wrap,
  #moon-phase-mask .mp-action-cluster,
  #moon-phase-mask .mp-pill-labels,
  #moon-phase-mask .mp-ctrl-hint,
  #moon-phase-mask .mp-speaker-grill { display: none !important; }
  #moon-phase-mask .mp-center-pills { flex: 1 1 100% !important; width: 100% !important; gap: 0 !important; }
  #moon-phase-mask .mp-pill-row { display: flex !important; width: 100% !important; gap: 8px !important; }
  #moon-phase-mask .mp-select-key,
  #moon-phase-mask .mp-start-key {
    flex: 1 1 0 !important; width: 50% !important; min-width: 0 !important; min-height: 30px !important;
    padding: 4px 10px !important; font-size: 10.5px !important; transform: none !important;
  }

  #moon-phase-mask .mp-os-bottom-nav {
    flex: 0 0 auto; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px; padding: 4px 5px calc(env(safe-area-inset-bottom, 0px) + 4px);
    border-top: 2px solid var(--k-border-soft); background: #141017;
  }
  #moon-phase-mask .mp-os-btab {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    min-height: 42px; padding: 3px 2px; border: 2px solid #302435; border-radius: 2px;
    background: #1b1520; color: var(--k-fg-3); font: 600 9px/1.1 var(--k-font-pixel);
    cursor: pointer; box-shadow: 2px 2px 0 var(--k-shadow); touch-action: manipulation;
  }
  #moon-phase-mask .mp-os-btab.active {
    color: var(--k-accent-2); border-color: var(--k-accent);
    background: linear-gradient(180deg, #3a2436 0%, #241925 100%);
    box-shadow: inset 0 3px 0 var(--k-accent), 2px 2px 0 var(--k-shadow);
  }
  #moon-phase-mask .mp-os-btab-ico { display: inline-flex; color: var(--k-accent); }
  #moon-modal-mask.mp-pixel-modal > div {
    width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important;
    max-height: 88dvh !important; overflow-y: auto !important; box-sizing: border-box !important;
    padding: 12px !important;
  }
}

@media (min-width: 680px) and (max-height: 860px) {
  #moon-phase-mask { padding: 8px !important; }
  #moon-phase-mask #moon-phase-panel { max-height: 97dvh !important; }
  #moon-phase-panel .mp-head { padding: 7px 12px !important; }
  #moon-phase-panel .mp-os-main { padding: 8px 12px 10px !important; }
  #moon-phase-panel .mp-display-mode-switch { margin-bottom: 6px !important; padding: 3px !important; }
  #moon-phase-panel .mp-display-mode-switch button { min-height: 30px !important; padding: 3px 6px !important; }
  #moon-phase-panel .mp-guide { margin-bottom: 6px !important; padding: 5px 9px !important; }
  #moon-phase-panel .mp-guide-cta { min-height: 28px !important; padding: 4px 9px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-card { padding: 6px 10px 8px !important; margin-bottom: 6px !important; }
  #moon-phase-mask #moon-phase-panel .mp-console-bezel { padding-bottom: 4px !important; margin-bottom: 5px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen { padding: 7px 9px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen-head { margin-bottom: 5px !important; padding: 3px 7px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs { margin-bottom: 5px !important; padding-bottom: 5px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-quick-tabs button { min-height: 24px !important; padding: 2px 3px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-home { margin-top: 5px !important; padding-top: 5px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-screen .mp-menu-card { min-height: 34px !important; padding: 4px 7px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-cursor-desc { margin-top: 4px !important; padding: 3px 7px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-nav { margin-top: 5px !important; padding-top: 5px !important; }
  #moon-phase-mask #moon-phase-panel .mp-lcd-foot-hint { display: none !important; }
  #moon-phase-panel .mp-console-cluster { padding: 6px 14px !important; margin-bottom: 5px !important; }
  #moon-phase-panel .mp-dpad { transform: scale(.92); transform-origin: center; }
  #moon-phase-panel .mp-round-btn { width: 42px !important; height: 42px !important; font-size: 13px !important; }
  #moon-phase-panel .mp-status { padding: 5px 9px !important; margin-top: 5px !important; }
}

/* ── 首页快捷控制条（4 个最高频操作一键直达，不用钻多层设置） ── */
#moon-phase-panel .mp-quick-bar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 8px;
  padding: 8px 10px;
  background: var(--k-ink-1);
  border: 2px solid var(--k-border-soft);
  border-radius: 4px;
  box-shadow: 2px 2px 0 var(--k-shadow);
}
#moon-phase-panel .mp-quick-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
#moon-phase-panel .mp-quick-lbl {
  font: 600 10px/1.2 var(--k-font-pixel);
  color: var(--k-fg-3);
  letter-spacing: 0.06em;
  white-space: nowrap;
}
#moon-phase-panel .mp-quick-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}
#moon-phase-panel .mp-qpill {
  padding: 4px 8px;
  min-height: 26px;
  border: 1px solid var(--k-border-soft);
  border-radius: 3px;
  background: var(--k-ink-2);
  color: var(--k-fg-2);
  font: 600 10px/1.2 var(--k-font-body);
  cursor: pointer;
  white-space: nowrap;
  touch-action: manipulation;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}
#moon-phase-panel .mp-qpill:hover {
  border-color: var(--k-accent);
  color: var(--k-accent-2);
}
#moon-phase-panel .mp-qpill.active {
  border-color: var(--k-accent);
  background: #352132;
  color: var(--k-accent-2);
  box-shadow: inset 0 -2px 0 var(--k-accent);
}
#moon-phase-panel .mp-qpill-auto {
  margin-left: 4px;
  padding: 1px 4px;
  border-radius: 2px;
  background: rgba(212, 131, 178, .18);
  color: var(--k-accent-2);
  font-size: 8.5px;
}

@supports (max-height: 92svh) {
  #moon-phase-panel { max-height: 92svh !important; }
}

@media (prefers-reduced-motion: reduce) {
  #moon-phase-panel *, .mp-tour-spot, .mp-tour-card { animation: none !important; transition: none !important; }
}
`;
  }
