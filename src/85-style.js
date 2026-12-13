  function injectStyle() {
    let el = mainDoc.getElementById(STYLE_ID);
    if (!el) { el = mainDoc.createElement('style'); el.id = STYLE_ID; mainDoc.head.appendChild(el); }
    el.textContent = '#moon-phase-mask{position:fixed;top:0;left:0;width:100vw;height:100vh;height:100dvh;z-index:2147483640;background:radial-gradient(circle at center,rgba(15,23,42,0.85) 0%,rgba(2,6,23,0.92) 100%);backdrop-filter:blur(12px);display:none;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;}' +
      '#moon-phase-mask.open{display:flex;animation:moon-fade 0.28s cubic-bezier(0.16,1,0.3,1);}' +
      '#moon-phase-panel{background:linear-gradient(170deg,rgba(20,24,38,0.95) 0%,rgba(10,12,22,0.98) 100%);color:#e2e8f0;border:1px solid rgba(148,163,184,0.18);border-radius:20px;padding:22px;width:100%;max-width:460px;max-height:88dvh;overflow-y:auto;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 25px 60px rgba(18, 20, 26, 0.75);box-sizing:border-box;}' +
      '#moon-phase-panel .mp-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid rgba(148,163,184,0.12);}' +
      '#moon-phase-panel .mp-title-orb{font-size:20px;}' +
      '#moon-phase-panel .mp-title{font-size:15px;font-weight:600;color:#f8fafc;letter-spacing:1px;}' +
      '#moon-phase-panel .mp-badge{font-size:9px;background:rgba(148,163,184,0.12);padding:2px 7px;border-radius:12px;color:#94a3b8;border:1px solid rgba(148,163,184,0.2);font-weight:600;}' +
      '#moon-phase-panel .mp-close{background:transparent;border:none;color:#64748b;font-size:18px;cursor:pointer;padding:4px;border-radius:8px;}' +
      '.mp-card{background:rgba(15,23,42,0.5);border:1px solid rgba(148,163,184,0.1);border-radius:14px;padding:12px 14px;margin-bottom:12px;}' +
      '.mp-label{font-size:10.5px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;display:flex;align-items:center;gap:6px;}' +
      '.mp-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;}' +
      '.mp-toggle-info{font-size:11.5px;line-height:1.4;}' +
      '.mp-toggle-title{font-weight:600;color:#f1f5f9;display:flex;align-items:center;gap:5px;}' +
      '.mp-toggle-desc{font-size:10px;color:#64748b;margin-top:2px;}' +
      '#moon-phase-panel .mp-antisl,#moon-phase-panel .mp-extra-btn,#moon-phase-panel .mp-cardmode-btn,#moon-phase-panel .mp-fanfic-btn,#moon-phase-panel .mp-safelock-btn,#moon-phase-panel .mp-pacing-btn{padding:6px 12px;border-radius:9px;border:1px solid rgba(148,163,184,0.15);background:#0f172a;color:#94a3b8;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;}' +
      '#moon-phase-panel .mp-antisl.on{border-color:rgba(239,68,68,0.6);background:#991b1b;color:#f4f1ea;}' +
      '#moon-phase-panel .mp-extra-btn.on{border-color:rgba(56,189,248,0.6);background:#0369a1;color:#f4f1ea;}' +
      '#moon-phase-panel .mp-cardmode-btn.on{border-color:rgba(168,85,247,0.6);background:#4c1d95;color:#f4f1ea;}' +
      '#moon-phase-panel .mp-pacing-btn.Adi{border-color:rgba(56,189,248,0.6);background:rgba(56,189,248,0.15);color:#7dd3fc;}' +
      '#moon-phase-panel .mp-pacing-btn.And{border-color:rgba(168,85,247,0.6);background:rgba(168,85,247,0.15);color:var(--k-accent-2, #c084fc);}' +
      '#moon-phase-panel .mp-pacing-btn.All{border-color:rgba(244,63,94,0.6);background:rgba(244,63,94,0.15);color:#fda4af;}' +
      '#moon-phase-panel .mp-safelock-btn.on{border-color:rgba(110,231,183,0.5);background:#064e3b;color:#6ee7b7;}' +
      '#moon-phase-panel .mp-safelock-btn.off{border-color:rgba(251,191,36,0.5);background:#451a03;color:#fcd34d;}' +
      '#moon-phase-panel .mp-fanfic-btn.on{border-color:rgba(56,189,248,0.6);background:#0c4a6e;color:#7dd3fc;}' +
      '#moon-phase-panel .mp-fate{display:flex;align-items:center;gap:9px;margin-top:10px;padding:9px 12px;border-radius:10px;font-size:11px;font-weight:600;}' +
      '#moon-phase-panel .mp-fate.idle{background:rgba(16,185,129,0.08);color:#6ee7b7;border:1px solid rgba(16,185,129,0.22);}' +
      '#moon-phase-panel .mp-fate.active{background:rgba(244,63,94,0.12);color:#fda4af;border:1px solid rgba(244,63,94,0.35);}' +
      '.mp-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin-bottom:12px;}' +
      '#moon-phase-panel .mp-btn{padding:9px 6px;border-radius:10px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;border:1px solid rgba(148,163,184,0.12);background:#0f172a;color:#cbd5e1;text-align:center;display:flex;align-items:center;justify-content:center;gap:4px;}' +
      '#moon-phase-panel .mp-btn:hover{background:#1e293b;color:#f8fafc;}' +
      '#moon-phase-panel .mp-btn-highlight{border-color:rgba(56,189,248,0.3) !important;background:#0c2540 !important;color:#7dd3fc !important;}' +
      '#moon-phase-panel .mp-btn-user{border-color:rgba(244,114,182,0.3) !important;background:var(--k-sur-2, #3b0a2a) !important;color:var(--k-accent-2, #f9a8d4) !important;}' +
      '#moon-phase-panel .mp-status{background:#171a22;border:1px solid rgba(148,163,184,0.1);border-radius:12px;padding:12px 14px;font-size:10.5px;color:#94a3b8;line-height:1.65;max-height:230px;overflow-y:auto;font-family:monospace;}' +
      '.mp-log-subhead{margin-top:8px;margin-bottom:4px;color:#fde047;font-size:11px;font-weight:600;}' +
      '@keyframes moon-fade{from{opacity:0;transform:scale(0.96) translateY(4px);}to{opacity:1;transform:scale(1) translateY(0);}}' +
      '@keyframes moon-progress-slide{0%{left:-40%;}100%{left:105%;}}' +
      '@keyframes moon-spin{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}' +
      '@font-face{font-family:"MP Fusion Pixel";src:url("https://cdn.jsdelivr.net/gh/TakWolf/fusion-pixel-font@2024.11.04/build/woff2/fusion-pixel-12px-monospaced-zh_hans.woff2") format("woff2"),url("https://fontpixel.com/downloads/fusion-pixel-monospaced-zh-Hans-12px-square.woff2") format("woff2");font-style:normal;font-weight:400;font-display:swap;}' +
      '#moon-phase-panel{background:repeating-linear-gradient(0deg,rgba(255,255,255,.012) 0,rgba(255,255,255,.012) 1px,transparent 1px,transparent 4px),linear-gradient(180deg,var(--k-sur-0, #160b18) 0%,#09060d 100%) !important;border:2px solid var(--k-accent, #f472d0) !important;border-radius:4px !important;padding:16px !important;font-family:"Courier New",monospace !important;box-shadow:0 0 0 3px var(--k-sur-1, #2a1029),0 0 28px rgba(var(--k-accent-rgb, 244,114,208),.26) !important;image-rendering:pixelated;}' +
      '#moon-phase-panel .mp-head{border-bottom:2px dashed rgba(var(--k-accent-rgb, 244,114,208),.45) !important;}' +
      '#moon-phase-panel .mp-display-mode-switch{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin:10px 0;padding:4px;background:var(--k-sur-0, #0b080d);border:1px solid var(--k-frame, #59304d);box-shadow:inset 0 0 0 1px rgba(var(--k-accent-rgb, 244,114,208),.04);}' +
      '#moon-phase-panel .mp-display-mode-switch button{min-height:37px;padding:7px 9px;border:1px solid var(--k-sur-3, #42253a);background:var(--k-sur-0, #160e18);color:#b7a2b4;font:600 12px/1.4 "MP Fusion Pixel","Zpix","Fusion Pixel 10px Monospaced SC","PixelMplus12","Courier New",monospace;letter-spacing:.3px;cursor:pointer;}' +
      '#moon-phase-panel .mp-display-mode-switch button.active{border-color:var(--k-accent, #f472d0);background:var(--k-sur-2, #35142e);color:var(--k-accent-2, #ffd3ef);box-shadow:inset 0 0 0 1px rgba(255,190,232,.12),2px 2px 0 var(--k-sur-3, #35152f);}' +
      '#moon-phase-panel.mp-display-arcade .mp-system-content{display:none !important;}' +
      '#moon-phase-panel.mp-display-pocket .mp-system-content,#moon-phase-panel.mp-display-pocket .mp-mode-select-card{display:none !important;}' +
      '#moon-phase-panel .mp-pocket-card{padding:5px !important;background:var(--k-sur-0, #0d0910) !important;border-color:#3a2a36 !important;}' +
      '#moon-phase-panel .mp-pocket-slot{display:block;width:100%;height:min(76vh,620px);background:var(--k-sur-0, #0d0910);' +
        'border:1px solid #3a2a36;overflow:hidden;}' +
      /* 面板自己也有 overflow-y:auto，如果 iframe 又按内容撑到很高，手机上就会「先滚面板再滚掌机」。
         这里把 iframe 高度锁在 76vh，超出部分交给掌机内部滚动（它已关闭整页滚动）。 */
      '#moon-phase-panel .mp-pocket-card{overflow:hidden;}' +
      '#moon-phase-panel .mp-pocket-hint{padding:12px;font-size:11px;line-height:1.7;color:var(--k-fg-2, #c9a3b8);}' +
      '#moon-phase-panel.mp-display-arcade .mp-mode-select-card{margin-bottom:0;}' +
      '#moon-phase-panel .mp-title{color:var(--k-accent-2, #ffb8eb) !important;text-shadow:2px 2px var(--k-frame, #5a164d);letter-spacing:.5px !important;font-size:12px !important;}' +
      '#moon-phase-panel .mp-title-orb{filter:drop-shadow(0 0 5px var(--k-accent, #f472d0));}' +
      '#moon-phase-panel .mp-card{background:var(--k-sur-0, #100a13) !important;border:1px solid rgba(var(--k-accent-rgb, 244,114,208),.32) !important;border-radius:3px !important;box-shadow:inset 0 0 0 1px rgba(var(--k-accent-rgb, 244,114,208),.05);}' +
      '#moon-phase-panel .mp-lcd-card{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(145deg,#26352a 0%,#18251c 48%,#111c15 100%) !important;border:2px solid #71866b !important;box-shadow:inset 0 0 0 2px rgba(190,216,172,.14),inset 0 0 24px rgba(151,186,129,.15),0 0 0 3px #0a120d,0 0 14px rgba(129,176,113,.12) !important;color:#d2e5c8;}' +
      '#moon-phase-panel .mp-lcd-card:before{content:"";position:absolute;inset:4px;z-index:0;pointer-events:none;border:1px solid rgba(206,225,184,.13);background:linear-gradient(115deg,rgba(230,244,207,.08),transparent 28%,transparent 70%,rgba(197,224,174,.035)),repeating-linear-gradient(to bottom,rgba(210,238,190,.065) 0,rgba(210,238,190,.065) 1px,transparent 1px,transparent 3px),repeating-linear-gradient(to right,rgba(190,224,171,.035) 0,rgba(190,224,171,.035) 1px,transparent 1px,transparent 4px);opacity:.82;}' +
      '#moon-phase-panel .mp-lcd-card>*{position:relative;z-index:1;}' +
      '#moon-phase-panel .mp-lcd-card .mp-label{color:#d6ebc7 !important;text-shadow:0 0 5px rgba(184,222,157,.28);}' +
      '#moon-phase-panel .mp-lcd-card .mp-mode-btn{border-radius:2px !important;border-color:#58735b !important;background:rgba(15,30,20,.76) !important;color:#bacdb0 !important;box-shadow:inset 0 0 0 1px rgba(191,222,169,.045),2px 2px 0 rgba(3,11,7,.55) !important;}' +
      '#moon-phase-panel .mp-lcd-card .mp-mode-btn.active{border-color:#a7c78b !important;background:linear-gradient(145deg,#314b34,#263d2c) !important;color:#f0ffdf !important;box-shadow:inset 0 0 0 1px rgba(218,242,187,.16),0 0 9px rgba(171,213,139,.18),2px 2px 0 rgba(3,11,7,.65) !important;}' +
      '#moon-phase-panel .mp-lcd-card .mp-mode-btn div{color:inherit !important;}' +
      '#moon-phase-panel .mp-lcd-card .mp-mode-btn div:last-child{opacity:.9 !important;}' +
      '#moon-phase-panel .mp-lcd-card>div[style*="margin-top:8px"]{color:#b8ccb0 !important;}' +
      '#moon-phase-panel .mp-lcd-card{padding:9px !important;background:#101610 !important;border:3px solid #374a37 !important;box-shadow:inset 0 0 0 2px #080d08,0 0 0 2px #080d08 !important;color:#18271a !important;}' +
      '#moon-phase-panel .mp-lcd-card:before{display:none !important;}' +
      '#moon-phase-panel .mp-lcd-screen{position:relative;overflow:hidden;padding:12px;background:#7d896f;color:#182019;border:3px solid #182019;box-shadow:none;font:14px/1.7 "MP Fusion Pixel","Zpix","Fusion Pixel 10px Monospaced SC","PixelMplus12","Courier New",monospace;letter-spacing:.15px;-webkit-font-smoothing:none;font-smooth:never;image-rendering:pixelated;}' +
      '#moon-phase-panel .mp-lcd-screen>*{position:relative;z-index:1;color:#182019 !important;text-shadow:none !important;}' +
      '#moon-phase-panel .mp-lcd-screen-head,#moon-phase-panel .mp-lcd-character-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:7px;border-bottom:1px solid #182019;font-size:12px;font-weight:bold;letter-spacing:.3px;}' +
      '#moon-phase-panel .mp-lcd-screen-head b{padding:3px 5px;border:1px solid #182019;font-size:10px;}' +
      '#moon-phase-panel .mp-lcd-world-time{padding:9px 0 7px;border-bottom:1px solid #182019;font-weight:bold;font-size:13px;}' +
      '#moon-phase-panel .mp-lcd-selection{padding:8px 0;border-bottom:1px solid #182019;line-height:1.7;}' +
      '#moon-phase-panel .mp-lcd-selection b{display:block;margin-bottom:2px;}' +
      '#moon-phase-panel .mp-lcd-selection span{display:block;font-size:13px;}' +
      '#moon-phase-panel .mp-lcd-character-head{margin-top:9px;padding-bottom:6px;}' +
      '#moon-phase-panel .mp-lcd-character-select{max-width:55%;padding:4px 6px;background:#7d896f;border:1px solid #182019;color:#182019;font:12px "Courier New",monospace;}' +
      '#moon-phase-panel .mp-lcd-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:8px 0 5px;}' +
      '#moon-phase-panel .mp-lcd-stats span{padding:5px 3px;border:1px solid #182019;text-align:center;font-size:12px;}' +
      '#moon-phase-panel .mp-lcd-stats b{display:block;font-size:14px;}' +
      '#moon-phase-panel .mp-lcd-mood-row{display:flex;align-items:center;gap:9px;padding:6px 0;font-size:13px;}' +
      '#moon-phase-panel .mp-lcd-pixel-face{display:grid;grid-template-columns:repeat(5,6px);grid-auto-rows:6px;gap:1px;padding:4px;background:#7d896f;image-rendering:pixelated;}' +
      '#moon-phase-panel .mp-lcd-pixel-face i{display:block;width:6px;height:6px;background:transparent;}' +
      '#moon-phase-panel .mp-lcd-pixel-face i.on{background:#182019;}' +
      '#moon-phase-panel .mp-lcd-voice{padding:6px 0;border-top:1px solid #182019;line-height:1.7;font-size:13px;}' +
      '#moon-phase-panel .mp-lcd-voice small{font-size:11px;font-weight:bold;}' +
      '#moon-phase-panel .mp-lcd-voice div{max-height:72px;overflow:auto;overflow-wrap:anywhere;}' +
      '#moon-phase-panel .mp-lcd-empty{padding:20px 6px;text-align:center;line-height:1.8;font-size:13px;}' +
      '#moon-phase-panel .mp-lcd-screen-foot{padding-top:7px;border-top:1px solid #182019;text-align:right;font-size:10px;letter-spacing:.3px;}' +
      '#moon-phase-panel .mp-lcd-pages{min-height:260px;touch-action:pan-y;}' +
      '#moon-phase-panel .mp-lcd-page{display:none;min-height:260px;animation:moon-fade .12s ease-out;}' +
      '#moon-phase-panel .mp-lcd-page.active{display:block;}' +
      '#moon-phase-panel .mp-lcd-page-title{padding:7px 0;border-bottom:1px solid #182019;font-weight:bold;font-size:13px;}' +
      '#moon-phase-panel .mp-lcd-difficulty{display:flex;align-items:center;gap:8px;padding:10px 0 7px;border-bottom:1px solid #182019;}' +
      '#moon-phase-panel .mp-lcd-difficulty>strong{font-size:14px;}' +
      '#moon-phase-panel .mp-lcd-selection{min-height:94px;}' +
      '#moon-phase-panel .mp-lcd-page-nav{display:grid;grid-template-columns:38px 1fr 38px;align-items:center;gap:8px;margin-top:6px;padding-top:7px;border-top:1px solid #182019;}' +
      '#moon-phase-panel .mp-lcd-page-nav button,#moon-phase-panel .mp-lcd-small-btn{min-height:30px;padding:4px 7px;border:1px solid #182019;background:#707d63;color:#182019;font:600 12px "MP Fusion Pixel","Zpix","Fusion Pixel 10px Monospaced SC","PixelMplus12","Courier New",monospace;cursor:pointer;}' +
      '#moon-phase-panel .mp-lcd-page-nav button:active,#moon-phase-panel .mp-lcd-small-btn:active{transform:translate(1px,1px);}' +
      '#moon-phase-panel .mp-lcd-page-indicator{display:flex;justify-content:center;align-items:center;gap:9px;text-align:center;font-size:11px;}' +
      '#moon-phase-panel .mp-lcd-page-indicator b{font-size:12px;}' +
      '#moon-phase-panel .mp-lcd-character-head{margin-top:7px;}' +
      '#moon-phase-panel .mp-lcd-event-list,#moon-phase-panel #moon-token-box{max-height:220px;overflow:auto;overscroll-behavior:contain;padding:6px 2px;}' +
      '#moon-phase-panel .mp-lcd-event-meta{padding:5px 0;border-bottom:1px dashed #354333;font-size:12px;}' +
      '#moon-phase-panel .mp-lcd-event-entry{padding:7px 8px;margin:6px 0;border:1px solid #495744;background:rgba(225,235,214,.18);font-size:12px;line-height:1.7;overflow-wrap:anywhere;}' +
      '#moon-phase-panel .mp-lcd-event-entry b{display:block;margin-bottom:3px;font-size:13px;}' +
      '#moon-phase-panel #moon-token-box,#moon-phase-panel #moon-token-box *{color:#182019 !important;}' +
      '#moon-phase-panel #moon-token-box{font:12px/1.7 "MP Fusion Pixel","Zpix","Fusion Pixel 10px Monospaced SC","PixelMplus12","Courier New",monospace;}' +
      '#moon-phase-panel #moon-token-box [style*="border-top"]{border-color:#465240 !important;}' +
      '#moon-phase-panel .mp-lcd-token-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #182019;font-size:13px;font-weight:bold;}' +
      '#moon-phase-panel .mp-moon-pixel{display:inline-grid;grid-template-columns:repeat(7,2px);grid-template-rows:repeat(7,2px);gap:1px;width:20px;height:20px;flex:0 0 20px;vertical-align:middle;image-rendering:pixelated;}' +
      '#moon-phase-panel .mp-moon-pixel i{display:block;width:2px;height:2px;background:transparent;}' +
      '#moon-phase-panel .mp-moon-pixel i.lit{background:#eef3e3;}' +
      '#moon-phase-panel .mp-moon-pixel i.shadow{background:#182019;}' +
      '#moon-phase-panel .mp-mode-moon{display:flex;justify-content:center;align-items:center;height:23px;margin-bottom:3px;}' +
      '#moon-phase-panel .mp-mode-select-card .mp-mode-btn .mp-mode-moon{font-size:18px !important;line-height:1 !important;filter:drop-shadow(0 0 5px rgba(var(--k-accent-rgb, 244,114,208),0.45));}' +
      '#moon-phase-panel .mp-difficulty-fold>summary{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;background:var(--k-sur-0, #180d1a);border:1px solid var(--k-frame, #70345f);border-bottom-color:var(--k-accent, #f472d0);color:var(--k-accent-2, #ffc4e9);font-size:13px;font-weight:bold;cursor:pointer;list-style:none;}' +
      '#moon-phase-panel .mp-difficulty-fold>summary::-webkit-details-marker{display:none;}' +
      '#moon-phase-panel .mp-difficulty-fold>summary i{color:var(--k-accent, #f472d0);font-style:normal;transition:transform .12s;}' +
      '#moon-phase-panel .mp-difficulty-fold[open]>summary{border-color:var(--k-accent, #f472d0);background:var(--k-sur-1, #251024);}' +
      '#moon-phase-panel .mp-difficulty-fold[open]>summary i{transform:rotate(180deg);}' +
      '#moon-phase-panel .mp-difficulty-content{padding:8px;}' +
      '#moon-phase-panel .mp-settings-fold>summary{color:var(--k-accent-2, #ffd1f1) !important;}' +
      '#moon-phase-panel .mp-mode-select-card .mp-mode-btn{border-radius:2px !important;border-color:var(--k-frame, #643052) !important;background:var(--k-sur-0, #170d1a) !important;color:var(--k-accent-2, #f8d8ee) !important;box-shadow:2px 2px 0 var(--k-sur-3, #35152f) !important;}' +
      '#moon-phase-panel .mp-mode-select-card .mp-mode-btn.active{background:var(--k-sur-2, #32112b) !important;color:var(--k-accent-2, #ffc4e9) !important;border-color:var(--k-accent, #f472d0) !important;}' +
      '#moon-phase-panel .mp-mode-select-card .mp-mode-btn{min-height:68px;font-size:11.5px !important;white-space:nowrap;}' +
      '#moon-phase-panel .mp-mode-select-card .mp-mode-btn div:first-child{font-size:18px !important;}' +
      '#moon-phase-panel .mp-mode-select-card .mp-mode-btn div:last-child{font-size:10px !important;}' +
      '#moon-phase-panel .mp-mode-select-card>div[style*="margin-top:8px"]{font-size:13px !important;line-height:1.7 !important;}' +
      '#moon-phase-panel .mp-mode-select-card>div[style*="margin-top:8px"] b{font-size:14px !important;}' +
      '#moon-phase-panel .mp-label,#moon-phase-panel .mp-toggle-title{color:var(--k-accent-2, #ffd1f1) !important;}' +
      '#moon-phase-panel .mp-btn,#moon-phase-panel .mp-mode-btn,#moon-phase-panel .mp-antisl,#moon-phase-panel .mp-extra-btn,#moon-phase-panel .mp-cardmode-btn,#moon-phase-panel .mp-fanfic-btn,#moon-phase-panel .mp-safelock-btn,#moon-phase-panel .mp-pacing-btn{border-radius:2px !important;font-family:"Courier New",monospace !important;box-shadow:2px 2px 0 var(--k-sur-3, #35152f);transition:transform .08s,filter .08s;}' +
      '#moon-phase-panel .mp-btn{background:var(--k-sur-0, #170d1a) !important;border-color:var(--k-frame, #643052) !important;color:var(--k-accent-2, #f8d8ee) !important;}' +
      '#moon-phase-panel .mp-btn:hover{background:var(--k-sur-2, #31132b) !important;border-color:var(--k-accent, #f472d0) !important;transform:translate(-1px,-1px);filter:brightness(1.12);}' +
      '#moon-phase-panel .mp-btn-highlight{background:var(--k-sur-2, #32112b) !important;border-color:var(--k-accent, #f472d0) !important;color:var(--k-accent-2, #ffb8eb) !important;}' +
      '#moon-phase-panel .mp-btn-user{background:var(--k-sur-1, #241025) !important;border-color:var(--k-accent-2, #d946a6) !important;color:var(--k-accent-2, #ffc4e9) !important;}' +
      '#moon-phase-panel .mp-status{background:var(--k-sur-0, #08060a) !important;border:1px dashed var(--k-frame, #7a3a68) !important;border-radius:2px !important;color:var(--k-fg-2, #e7b9d8) !important;}' +
      '#moon-phase-panel .mp-badge{border-radius:2px !important;background:var(--k-sur-2, #2a1126) !important;border-color:var(--k-fg-3, #87416e) !important;color:var(--k-accent-2, #ffc4e9) !important;}' +
      '#moon-phase-panel button.mp-badge{appearance:none;-webkit-appearance:none;font-family:inherit;line-height:1.35;cursor:pointer;}' +
      '#moon-phase-panel .mp-fate{border-radius:2px !important;}' +
      '#moon-modal-mask.mp-pixel-modal>div{background:linear-gradient(180deg,var(--k-sur-0, #170b18),#09060d) !important;border:2px solid var(--k-accent, #f472d0) !important;border-radius:4px !important;font-family:"Courier New",monospace !important;box-shadow:0 0 0 3px var(--k-sur-1, #2a1029),0 0 28px rgba(var(--k-accent-rgb, 244,114,208),.24) !important;}' +
      '#moon-modal-mask.mp-pixel-modal>div>div:first-child,#moon-firstboot-mask>div>div:first-child{color:var(--k-accent-2, #ff8cdb) !important;border-color:rgba(var(--k-accent-rgb, 244,114,208),.45) !important;text-shadow:2px 2px var(--k-sur-3, #48153e);}' +
      '#moon-modal-mask.mp-pixel-modal button{border-radius:2px !important;background:var(--k-sur-2, #37102f) !important;border:1px solid var(--k-accent, #f472d0) !important;color:var(--k-accent-2, #ffe1f5) !important;font-family:"Courier New",monospace !important;box-shadow:2px 2px 0 var(--k-sur-3, #42173a);}' +
      '#moon-modal-mask.mp-pixel-modal button:hover{filter:brightness(1.2);}' +
      '#moon-firstboot-mask{font-family:"Courier New",monospace !important;}' +
      '#moon-firstboot-mask>div{border-radius:4px !important;border:2px solid var(--k-accent, #f472d0) !important;background:linear-gradient(180deg,var(--k-sur-0, #170b18),#09060d) !important;box-shadow:0 0 0 3px var(--k-sur-1, #2a1029),0 0 28px rgba(var(--k-accent-rgb, 244,114,208),.25) !important;}' +
      '#moon-firstboot-mask button{border-radius:2px !important;background:var(--k-sur-2, #37102f) !important;border-color:var(--k-accent, #f472d0) !important;}' +
      '.mp-pixel-loading{font-family:"Courier New",monospace !important;}' +
      '.mp-loading-box{padding:20px 28px;border-radius:3px;background:var(--k-sur-0, #100914);border:2px solid var(--k-accent, #f472d0);color:var(--k-accent-2, #ffe1f5);font-size:13px;text-align:center;min-width:260px;max-width:360px;box-sizing:border-box;box-shadow:0 0 0 3px var(--k-sur-1, #2a1029),0 0 26px rgba(var(--k-accent-rgb, 244,114,208),.2);}' +
      '.mp-loading-track{height:5px;border:1px solid var(--k-frame, #74305f);background:var(--k-sur-0, #1a101b);overflow:hidden;position:relative;}' +
      '.mp-loading-bar{position:absolute;top:0;height:100%;width:38%;background:var(--k-accent, #f472d0);animation:moon-progress-slide 1.25s ease-in-out infinite;}' +
      '.mp-arcade-box{width:min(360px,100%);box-sizing:border-box;padding:14px 12px 10px;background:#7d896f;border:3px solid #182019;outline:3px solid #080d08;color:#182019;text-align:center;box-shadow:0 5px 0 #080d08;font-family:"MP Fusion Pixel","Zpix","Fusion Pixel 10px Monospaced SC","PixelMplus12","Courier New",monospace;-webkit-font-smoothing:none;font-smooth:never;image-rendering:pixelated;}' +
      '.mp-arcade-brand{font-size:12px;letter-spacing:1px;color:#18271a;margin-bottom:8px;}' +
      '.mp-arcade-title{font-size:13px;line-height:1.6;color:#18271a;margin:0 auto 8px;max-width:320px;}' +
      '.mp-arcade-hud{display:flex;justify-content:space-between;font-size:12px;color:#18271a;margin:0 auto 5px;max-width:320px;}' +
      '.mp-arcade-hud b{color:#f0ffdb;font-weight:600;margin-left:4px;text-shadow:0 0 5px rgba(200,230,171,.24);}' +
      '.mp-arcade-record-time{margin:-1px auto 5px;color:#18271a;font-size:8px;letter-spacing:.4px;}' +
      '.mp-arcade-session-stats{margin:5px auto 0;color:#263a28;font-size:9px;letter-spacing:.2px;}' +
      '.mp-arcade-frame{display:block;width:min(100%,520px);height:164px;margin:0 auto;border:2px solid #64775e;background:#7d896f;image-rendering:pixelated;touch-action:manipulation;}' +
      '.mp-arcade-state{min-height:18px;margin-top:8px;color:#18271a;font-size:12px;letter-spacing:.5px;}' +
      '.mp-arcade-foot{margin-top:6px;color:#18271a;font-size:12px;line-height:1.5;}' +
      '.mp-arcade-exit{margin-top:8px;padding:5px 10px;background:#27352a;border:1px solid #71866b;color:#dce9cc;font:10px "Courier New",monospace;cursor:pointer;box-shadow:2px 2px 0 #101812;}' +
      '.mp-arcade-brand,.mp-arcade-title,.mp-arcade-hud,.mp-arcade-hud b,.mp-arcade-state,.mp-arcade-foot{color:#18271a !important;text-shadow:none !important;}' +
      '.mp-arcade-frame{border-color:#182019 !important;background:#7d896f !important;box-shadow:none !important;}' +
      '.mp-arcade-exit{background:#7d896f !important;border-color:#182019 !important;color:#182019 !important;}' +
      '.mp-lcd-game{padding:8px !important;}' +
      '.mp-lcd-game .mp-arcade-box{width:100%;padding:9px 7px 8px;border-width:2px;outline:2px solid #101912;}' +
      '.mp-lcd-game .mp-arcade-brand{margin-bottom:5px;font-size:12px;}' +
      '.mp-lcd-game .mp-arcade-hud{font-size:11px;}' +
      '.mp-lcd-game .mp-arcade-foot{font-size:11px;}' +
      '#moon-loading-mask.mp-pixel-loading{font-family:"Courier New",monospace !important;}' +
      '.mp-settings-fold{margin:-2px 0 10px;}' +
      '.mp-settings-fold>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;padding:10px 11px;background:var(--k-sur-0, #180d1a);border:1px solid var(--k-frame, #70345f);color:var(--k-accent-2, #ffc4e9);font:600 11px "Courier New",monospace;cursor:pointer;box-shadow:2px 2px 0 var(--k-sur-3, #35152f);}' +
      '.mp-settings-fold>summary::-webkit-details-marker{display:none;}' +
      '.mp-settings-fold>summary span{color:var(--k-accent, #f472d0);transition:transform .15s;}' +
      '.mp-settings-fold[open]>summary{margin-bottom:11px;border-color:var(--k-accent, #f472d0);background:var(--k-sur-1, #251024);}' +
      '.mp-settings-fold[open]>summary span{transform:rotate(180deg);}' +
      '.mp-menu-label,.mp-sub-label{font:600 9px "Courier New",monospace;color:var(--k-accent, #f472d0);letter-spacing:1.5px;margin:0 0 9px;text-shadow:1px 1px var(--k-sur-3, #45153a);}' +
      '.mp-menu-grid{display:grid;grid-template-columns:1fr;gap:8px;}' +
      '.mp-menu-card{width:100%;min-height:54px;display:flex;align-items:center;gap:10px;padding:8px 10px;text-align:left;background:linear-gradient(180deg,var(--k-sur-1, #1c1020),var(--k-sur-0, #100a13));border:1px solid var(--k-frame, #74355f);color:var(--k-accent-2, #ffe1f5);font-family:"Courier New",monospace;cursor:pointer;box-shadow:3px 3px 0 var(--k-sur-3, #35152f);}' +
      '.mp-menu-card:hover,.mp-menu-card:focus{background:var(--k-sur-2, #2a1226);border-color:var(--k-accent-2, #ff78d6);transform:translate(-1px,-1px);outline:none;}' +
      '.mp-menu-icon{width:30px;height:30px;flex:0 0 30px;display:grid;place-items:center;background:var(--k-sur-2, #32112b);border:1px solid var(--k-fg-3, #a94d8b);color:var(--k-accent-2, #ff8cdb);font-size:16px;text-shadow:1px 1px var(--k-sur-3, #551344);}' +
      '.mp-menu-card>span:nth-child(2){display:flex;flex:1;min-width:0;flex-direction:column;gap:3px;}' +
      '.mp-menu-card b{font-size:11px;color:var(--k-accent-2, #ffe0f4);letter-spacing:.3px;}' +
      '.mp-menu-card small{font:9px "Courier New",monospace;color:var(--k-fg-2, #bc8eaf);line-height:1.35;min-width:0;overflow-wrap:anywhere;}' +
      '.mp-menu-card i{font:20px "Courier New",monospace;color:var(--k-accent, #f472d0);font-style:normal;}' +
      '.mp-menu-controls{display:flex;justify-content:space-between;gap:5px;margin-top:13px;padding-top:9px;border-top:1px dashed var(--k-frame, #502747);color:var(--k-fg-2, #a8819e);font:8px "Courier New",monospace;letter-spacing:.3px;}' +
      '.mp-menu-controls kbd{padding:2px 4px;border:1px solid var(--k-fg-3, #9e4b84);background:var(--k-sur-2, #2a1126);color:var(--k-accent-2, #ffc4e9);font:600 8px "Courier New",monospace;box-shadow:1px 1px var(--k-sur-3, #35152f);}' +
      '.mp-menu-page-head{display:flex;align-items:center;gap:10px;margin-bottom:13px;padding:8px;background:var(--k-sur-0, #100a13);border:1px solid var(--k-frame, #693253);box-shadow:inset 0 0 0 1px rgba(var(--k-accent-rgb, 244,114,208),.05);}' +
      '.mp-menu-back{padding:8px 9px;background:var(--k-sur-1, #291124);border:1px solid var(--k-fg-3, #a94d8b);color:var(--k-accent-2, #ffc4e9);font:600 10px "Courier New",monospace;cursor:pointer;box-shadow:2px 2px 0 var(--k-sur-3, #35152f);}' +
      '.mp-menu-page-head>div{display:flex;flex:1;flex-direction:column;gap:3px;}' +
      '.mp-menu-page-head small{font:8px "Courier New",monospace;color:var(--k-fg-2, #a8819e);letter-spacing:1px;}' +
      '.mp-menu-page-head b{font:600 12px "Courier New",monospace;color:var(--k-accent-2, #ffb8eb);}' +
      '.mp-page-led{width:7px;height:7px;border-radius:50%;background:var(--k-accent-2, #ff5fc8);box-shadow:0 0 7px var(--k-accent-2, #ff5fc8);}' +
      '.mp-menu-subpage .mp-grid{margin-bottom:4px;}' +
      '.mp-action-fold{margin:0 0 9px;border:1px solid var(--k-frame, #74355f);background:linear-gradient(180deg,var(--k-sur-0, #180d1a),var(--k-sur-0, #100a13));box-shadow:2px 2px 0 var(--k-sur-3, #35152f);}' +
      '.mp-action-fold>summary{position:relative;list-style:none;display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-height:38px;padding:9px 34px 9px 11px;cursor:pointer;}' +
      '.mp-action-fold>summary::-webkit-details-marker{display:none;}' +
      '.mp-action-fold>summary>span{font:600 11px "Courier New",monospace;color:var(--k-accent-2, #ffe1f5);}' +
      '.mp-action-fold>summary>small{font:9px "Courier New",monospace;color:var(--k-fg-2, #bc8eaf);}' +
      '.mp-action-fold>summary>i{position:absolute;right:11px;top:50%;transform:translateY(-50%);font:18px "Courier New",monospace;font-style:normal;color:var(--k-accent, #f472d0);transition:transform .12s;}' +
      '.mp-action-fold[open]{border-color:var(--k-fg-3, #bf5a9c);background:var(--k-sur-0, #1b0d1b);}' +
      '.mp-action-fold[open]>summary{border-bottom:1px dashed var(--k-frame, #74355f);}' +
      '.mp-action-fold[open]>summary>i{transform:translateY(-50%) rotate(45deg);}' +
      '.mp-action-fold>.mp-grid{padding:10px 9px 8px;margin:0;}' +
      '#moon-phase-panel .mp-update-hitbox{appearance:none;-webkit-appearance:none;display:flex;flex:1 1 auto;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;max-width:calc(100% - 34px);padding:0;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer;}' +
      '#moon-phase-panel .mp-update-hitbox:hover .mp-title{color:var(--k-accent-2, #fff0fb) !important;text-shadow:0 0 8px rgba(var(--k-accent-rgb, 244,114,208),.55);}' +
      '#moon-phase-panel .mp-update-hitbox:focus-visible{outline:1px dashed var(--k-accent-2, #ff8cdb);outline-offset:4px;}' +
      '#moon-phase-panel .mp-update-hitbox .mp-title-orb{flex:0 0 auto;}' +
      '#moon-phase-panel .mp-update-hitbox .mp-title{display:block;flex:1 1 170px;min-width:0;max-width:none;overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:anywhere;line-height:1.35;}' +
      '#moon-phase-panel .mp-update-hitbox .mp-badge{display:inline-block;flex:0 0 auto;}' +
      '@media(max-width:480px){#moon-phase-panel{max-height:92dvh !important;padding:12px !important;}#moon-phase-panel .mp-update-hitbox{max-width:calc(100% - 30px);gap:6px;}#moon-phase-panel .mp-update-hitbox .mp-title{flex-basis:140px;font-size:11px !important;letter-spacing:0 !important;}#moon-phase-panel .mp-lcd-screen{padding:9px;font-size:13px;line-height:1.65;}#moon-phase-panel .mp-lcd-stats{grid-template-columns:repeat(2,1fr);}.mp-arcade-box{padding:12px 9px;}.mp-menu-controls{font-size:7px;}}' +
      '#moon-phase-panel .mp-console-bezel{display:flex;justify-content:space-between;align-items:center;padding:3px 6px 6px;color:#b8ccb0;font:600 9px "Courier New",monospace;letter-spacing:0.8px;}' +
      '#moon-phase-panel .mp-power-led{display:inline-flex;align-items:center;gap:5px;color:var(--k-accent-2, #ffb8eb);font-size:9px;}' +
      '#moon-phase-panel .mp-power-led i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--k-accent-2, #ff4ecd);box-shadow:0 0 6px var(--k-accent-2, #ff4ecd);}' +
      '#moon-phase-panel .mp-lcd-quick-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid #182019;}' +
      '#moon-phase-panel .mp-lcd-quick-tab{padding:3px 2px;border:1px solid #182019;background:#707d63;color:#182019;font:600 11px "MP Fusion Pixel","Zpix","Courier New",monospace;cursor:pointer;text-align:center;}' +
      '#moon-phase-panel .mp-lcd-quick-tab.active{background:rgba(24,32,25,.18);color:#182019 !important;box-shadow:inset 0 -2px 0 #182019;}' +
      '#moon-phase-panel .mp-console-pillbar{display:flex;justify-content:center;align-items:center;gap:10px;margin:8px 0 11px;padding:4px 6px;}' +
      '#moon-phase-panel .mp-select-start-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border:1px solid var(--k-fg-3, #a94d8b);border-radius:999px;background:linear-gradient(180deg,var(--k-sur-2, #2a1126),var(--k-sur-0, #150916));color:var(--k-accent-2, #ffc4e9);font:600 10.5px "MP Fusion Pixel","Courier New",monospace;cursor:pointer;box-shadow:2px 2px 0 var(--k-sur-3, #35152f);letter-spacing:0.4px;}' +
      '#moon-phase-panel .mp-select-start-btn:hover{border-color:var(--k-accent, #f472d0);background:var(--k-sur-3, #3b1535);color:#f4f1ea;transform:translate(-1px,-1px);}' +
      '#moon-phase-panel .mp-select-start-btn.unconfigured{border-color:#fbbf24;color:#fde047;}' +
      '#moon-phase-panel .mp-subpage-switch{display:grid;grid-template-columns:repeat(auto-fit,minmax(40px,1fr));gap:4px;margin-bottom:10px;}' +
      '#moon-phase-panel .mp-subpage-tab{padding:6px 2px;border:1px solid var(--k-frame, #643052);background:var(--k-sur-0, #140b16);color:var(--k-fg-2, #bc8eaf);font:600 10px "MP Fusion Pixel","Courier New",monospace;cursor:pointer;text-align:center;box-shadow:1px 1px 0 var(--k-sur-3, #35152f);}' +
      '#moon-phase-panel .mp-subpage-tab.active{border-color:var(--k-accent, #f472d0);background:var(--k-sur-2, #32112b);color:var(--k-accent-2, #ffe1f5);}' +
      '#moon-phase-panel .mp-btn{flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px 6px !important;min-height:48px;}' +
      '#moon-phase-panel .mp-btn small{display:block;font-size:9px;color:var(--k-fg-2, #bc8eaf);font-weight:400;line-height:1.25;min-width:0;overflow-wrap:anywhere;}' +
      '#moon-phase-panel .mp-btn-highlight small,#moon-phase-panel .mp-btn-user small{color:var(--k-accent-2, #f5b8df);}' +
      '@media(min-width:700px){#moon-phase-panel .mp-lcd-screen{font-size:15px;}}';

    let extraEl = mainDoc.getElementById('moon-phase-retro-style');
    if (!extraEl) {
      extraEl = mainDoc.createElement('style');
      extraEl.id = 'moon-phase-retro-style';
      mainDoc.head.appendChild(extraEl);
    }
    extraEl.textContent = `
/* ══════════════════════════════════════════════════════════
 * 掌机黑粉复古像素重构样式 (Black & Pink Handheld Console)
 * ══════════════════════════════════════════════════════════ */
#moon-phase-panel {
  background: repeating-linear-gradient(0deg, rgba(var(--k-accent-rgb, 244,114,208),0.015) 0, rgba(var(--k-accent-rgb, 244,114,208),0.015) 1px, transparent 1px, transparent 4px),
              linear-gradient(180deg, var(--k-sur-0, #180c1a) 0%, var(--k-sur-0, #0c060e) 100%) !important;
  color: var(--k-accent-2, #ffe4f7) !important;
  border: 3px solid var(--k-frame, #742d60) !important;
  border-radius: 20px 20px 42px 20px !important;
  padding: 16px 18px 22px !important;
  width: 100% !important;
  max-width: 480px !important;
  max-height: 92dvh !important;
  overflow-y: auto !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif !important;
  box-shadow: inset 1px 1px 0 rgba(255,184,235,0.15), inset -3px -3px 0 rgba(18, 20, 26, 0.8), 0 0 0 3px var(--k-sur-1, #230d22), 0 25px 65px rgba(18, 20, 26, 0.9), 0 0 25px rgba(var(--k-accent-rgb, 244,114,208),0.2) !important;
  box-sizing: border-box !important;
  position: relative !important;
}

/* 顶部机身标识与电源指示灯 (黑底粉字) */
#moon-phase-panel .mp-head {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  margin-bottom: 12px !important;
  padding-bottom: 8px !important;
  border-bottom: 2px dashed rgba(var(--k-accent-rgb, 244,114,208),0.4) !important;
}
#moon-phase-panel .mp-title-group {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  color: inherit !important;
  text-align: left !important;
  cursor: pointer !important;
}
#moon-phase-panel .mp-title-orb {
  font-size: 18px !important;
  filter: drop-shadow(0 0 6px var(--k-accent, #f472d0)) !important;
}
#moon-phase-panel .mp-title {
  font-size: 13px !important;
  font-weight: 600 !important;
  color: var(--k-accent-2, #ffb8eb) !important;
  letter-spacing: 0.8px !important;
  text-transform: uppercase !important;
  font-family: "Courier New", monospace !important;
  text-shadow: 2px 2px 0 var(--k-sur-3, #4a123d) !important;
}
#moon-phase-panel .mp-badge {
  font-size: 9px !important;
  background: var(--k-sur-1, #2b0e25) !important;
  padding: 2px 7px !important;
  border-radius: 4px !important;
  color: var(--k-accent-2, #ffc4e9) !important;
  border: 1px solid var(--k-fg-3, #9e3e7f) !important;
  font-weight: 600 !important;
  font-family: monospace !important;
  box-shadow: 1px 1px 0 var(--k-sur-0, #140512) !important;
}
#moon-phase-panel .mp-close {
  background: var(--k-sur-1, #2b0e25) !important;
  border: 1px solid var(--k-fg-3, #9e3e7f) !important;
  color: var(--k-accent-2, #ffb8eb) !important;
  font-size: 13px !important;
  cursor: pointer !important;
  padding: 3px 8px !important;
  border-radius: 4px !important;
  box-shadow: 1px 1px 0 var(--k-sur-0, #140512) !important;
}
#moon-phase-panel .mp-close:hover {
  background: #ef4444 !important;
  color: #f4f1ea !important;
  border-color: #f87171 !important;
}

/* 掌机屏幕玻璃外框 (Recessed Screen Housing) */
#moon-phase-panel .mp-lcd-card {
  background: var(--k-sur-1, #211024) !important;
  border: 2px solid var(--k-frame, #581d45) !important;
  border-radius: 12px !important;
  padding: 10px 10px 12px !important;
  margin-bottom: 12px !important;
  box-shadow: inset 2px 2px 5px rgba(18, 20, 26, 0.8), inset -1px -1px 0 rgba(var(--k-accent-rgb, 244,114,208),0.12), 0 0 0 1px var(--k-sur-0, #0a040b) !important;
}

/* 玻璃框顶部丝印与粉红电源灯 */
#moon-phase-panel .mp-console-bezel {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  padding: 2px 6px 8px !important;
  color: var(--k-fg-2, #d898c6) !important;
  font: 600 9px "Courier New", monospace !important;
  letter-spacing: 0.6px !important;
  border-bottom: 1px solid rgba(var(--k-accent-rgb, 244,114,208),0.2) !important;
  margin-bottom: 8px !important;
}
#moon-phase-panel .mp-power-led {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  color: var(--k-accent-2, #ff8cdb) !important;
  font-size: 8.5px !important;
  font-weight: 600 !important;
}
#moon-phase-panel .mp-power-led i {
  display: inline-block !important;
  width: 7px !important;
  height: 7px !important;
  border-radius: 50% !important;
  background: var(--k-accent-2, #ff4ecd) !important;
  box-shadow: 0 0 7px var(--k-accent-2, #ff4ecd) !important;
}

/* 复古点阵墨绿 LCD 屏幕 (保持原汁原味点阵掌机屏幕) */
#moon-phase-panel .mp-lcd-screen {
  position: relative !important;
  overflow: hidden !important;
  padding: 12px !important;
  background: #7d896f !important;
  color: #182019 !important;
  border: 2px solid #182019 !important;
  border-radius: 6px !important;
  box-shadow: inset 2px 2px 0 #465037, inset -2px -2px 0 #9caf7f !important;
  font: 13.5px/1.65 "MP Fusion Pixel","Zpix","Courier New",monospace !important;
  letter-spacing: .2px !important;
  -webkit-font-smoothing: none !important;
  font-smooth: never !important;
  image-rendering: pixelated !important;
  /* 点阵背景改由 ::before 画（见 85b-ui.js 末尾「滚动稳定」）：
     直接铺在屏上的话，滚动时背景和文字会抢同一次重绘，视觉上像屏在漂。 */
}
#moon-phase-panel .mp-lcd-screen-head {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  gap: 8px !important;
  padding-bottom: 6px !important;
  border-bottom: 1px solid #182019 !important;
  font-size: 11px !important;
  font-weight: bold !important;
}
#moon-phase-panel .mp-lcd-screen-head b {
  padding: 2px 5px !important;
  border: 1px solid #182019 !important;
  font-size: 9.5px !important;
}

/* LCD 顶部快捷切换页签 [01 状态 ~ 04 内存] */
#moon-phase-panel .mp-lcd-quick-tabs {
  display: grid !important;
  grid-template-columns: repeat(4,1fr) !important;
  gap: 4px !important;
  margin: 6px 0 8px !important;
  padding-bottom: 6px !important;
  border-bottom: 1px solid #182019 !important;
}
#moon-phase-panel .mp-lcd-quick-tab {
  padding: 3px 2px !important;
  border: 1px solid #182019 !important;
  background: #707d63 !important;
  color: #182019 !important;
  font: 600 11px "MP Fusion Pixel","Courier New",monospace !important;
  cursor: pointer !important;
  text-align: center !important;
  box-shadow: inset 1px 1px 0 rgba(255,255,255,0.15) !important;
}
/* 选中态：一格浅墨 + 压重下边线，不再整块反白 */
#moon-phase-panel .mp-lcd-quick-tab.active {
  background: rgba(24, 32, 25, .18) !important;
  color: #182019 !important;
  font-weight: 600 !important;
  box-shadow: inset 0 -2px 0 #182019 !important;
}

/* RPG 四维状态槽 (点阵墨墨黑) */
.mp-rpg-stat-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0;
  font-size: 11.5px;
  line-height: 1.4;
}
.mp-rpg-stat-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: bold;
  flex: 0 0 110px;
}
.mp-rpg-stat-bar {
  flex: 1;
  height: 7px;
  border: 1px solid #182019;
  background: rgba(24,32,25,0.15);
  margin: 0 8px;
  position: relative;
}
.mp-rpg-stat-fill {
  height: 100%;
  background: #182019;
}
.mp-rpg-stat-val {
  font-weight: bold;
  font-family: monospace;
  min-width: 32px;
  text-align: right;
}

/* 掌机实体控制器群 (黑粉配色) */
.mp-console-cluster {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px 10px;
  margin-bottom: 9px;
  background: var(--k-sur-0, #140816);
  border: 2px solid var(--k-frame, #581d45);
  border-radius: 12px;
  box-shadow: inset 1px 1px 0 rgba(var(--k-accent-rgb, 244,114,208),0.1);
}

/* 左侧十字方向键 D-Pad (深黑塑料 + 粉调中心) */
.mp-dpad {
  position: relative;
  width: 72px;
  height: 72px;
}
.mp-dpad-center {
  position: absolute;
  top: 24px;
  left: 24px;
  width: 24px;
  height: 24px;
  background: var(--k-sur-1, #250d27);
  border: 1px solid var(--k-frame, #531c42);
  z-index: 2;
  border-radius: 4px;
}
.mp-dpad-center::after {
  content: '';
  position: absolute;
  top: 7px;
  left: 7px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--k-sur-3, #3d1438);
}
.mp-dpad-btn {
  position: absolute;
  background: var(--k-sur-1, #250d27);
  border: 1px solid var(--k-frame, #531c42);
  color: var(--k-accent-2, #ffb8eb);
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  font-weight: bold;
  transition: color 120ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1)), background-color 120ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1)), border-color 120ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1));
}
.mp-dpad-btn:active {
  background: var(--k-sur-3, #3e123a);
  color: #f4f1ea;
}
.mp-dpad-up { top: 0; left: 24px; width: 24px; height: 26px; border-radius: 4px 4px 0 0; }
.mp-dpad-down { bottom: 0; left: 24px; width: 24px; height: 26px; border-radius: 0 0 4px 4px; }
.mp-dpad-left { top: 24px; left: 0; width: 26px; height: 24px; border-radius: 4px 0 0 4px; }
.mp-dpad-right { top: 24px; right: 0; width: 26px; height: 24px; border-radius: 0 4px 4px 0; }

/* 中间倾斜 SELECT & START 胶键 (黑粉倾斜按键) */
.mp-pill-keys {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin: 0 6px;
}
.mp-pill-row {
  display: flex;
  gap: 10px;
}
.mp-select-key, .mp-start-key {
  transform: rotate(-25deg);
  padding: 4px 10px;
  background: var(--k-sur-2, #2a1126);
  border: 1px solid var(--k-fg-3, #9e3e7f);
  border-radius: 10px;
  color: var(--k-accent-2, #ffc4e9);
  font: 600 10.5px monospace;
  cursor: pointer;
  box-shadow: 1px 2px 0 var(--k-sur-0, #1a0817);
  letter-spacing: 0.5px;
}
.mp-select-key:hover, .mp-start-key:hover {
  background: var(--k-sur-3, #47173e);
  color: #f4f1ea;
}
.mp-select-key:active, .mp-start-key:active {
  transform: rotate(-25deg) translate(1px, 1px);
  box-shadow: none;
}
.mp-pill-labels {
  display: flex;
  gap: 12px;
  font: 600 10px "Courier New", monospace;
  color: var(--k-fg-2, #e2a6d1);
  letter-spacing: 0.6px;
  margin-top: 2px;
}

/* 右侧倾斜 A / B 圆形按键 (经典 Galgame 亮粉圆钮) */
.mp-action-block {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}
.mp-action-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
  transform: rotate(-18deg);
}
.mp-round-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--k-accent-2, #d946a6);
  border: 2px solid var(--k-frame, #83185b);
  color: #f4f1ea;
  font: 600 13px "Courier New", monospace;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 1px 2px 0 var(--k-sur-3, #4a0d33);
  user-select: none;
}
.mp-round-btn:hover {
  background: var(--k-accent, #f472d0);
  box-shadow: 1px 2px 0 var(--k-sur-3, #4a0d33);
}
.mp-round-btn:active {
  transform: translate(1px, 1px);
  box-shadow: none;
}
.mp-speaker-grill {
  display: flex;
  gap: 4px;
  transform: rotate(-30deg);
  margin-right: 4px;
  margin-top: 4px;
}
.mp-speaker-grill i {
  display: block;
  width: 3px;
  height: 12px;
  background: var(--k-sur-0, #09030a);
  border-radius: 2px;
}

/* 紧凑月相难度分段选择器 (黑粉风格) */
.mp-lunar-dial-card {
  background: var(--k-sur-0, #170b1a) !important;
  border: 1px solid var(--k-frame, #6b2857) !important;
  border-radius: 10px !important;
  padding: 8px 10px !important;
  margin-bottom: 12px !important;
  box-shadow: 2px 2px 0 var(--k-sur-0, #20081d) !important;
}
.mp-lunar-dial-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
}
.mp-lunar-dial-btn {
  padding: 6px 4px;
  border-radius: 6px;
  border: 1px solid var(--k-frame, #5a1f49);
  background: var(--k-sur-0, #130715);
  color: var(--k-accent-2, #f3c2e6);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  font-family: inherit;
  transition: color 140ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1)), background-color 140ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1)), border-color 140ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1));
}
.mp-lunar-dial-btn.active {
  border-color: var(--k-accent, #f472d0);
  background: var(--k-sur-2, #37102f);
  color: var(--k-accent-2, #ffc4e9);
  box-shadow: 0 0 8px rgba(var(--k-accent-rgb, 244,114,208),0.35);
}
.mp-lunar-dial-desc {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed rgba(var(--k-accent-rgb, 244,114,208),0.2);
  font-size: 10.5px;
  color: var(--k-fg-2, #e5a4d4);
  line-height: 1.5;
}

/* 卡带插槽式导航主菜单 (黑底 + 霓虹粉插槽) */
.mp-cartridge-grid {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 8px;
}
.mp-cartridge-slot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  background: var(--k-sur-0, #190c1c);
  border: 1px solid var(--k-frame, #5d224d);
  border-left: 4px solid var(--k-accent, #f472d0);
  border-radius: 8px;
  color: var(--k-accent-2, #ffe1f5);
  cursor: pointer;
  font-family: inherit;
  text-align: left;
  transition: color 140ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1)), background-color 140ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1)), border-color 140ms var(--mp-ease, cubic-bezier(.22, 1, .36, 1));
  box-shadow: 2px 2px 0 var(--k-sur-0, #20081d);
}
.mp-cartridge-slot:hover {
  background: var(--k-sur-2, #2b122e);
  border-color: var(--k-accent-2, #ff8cdb);
  border-left-color: var(--k-accent-2, #ff8cdb);
  color: #f4f1ea;
  transform: translateX(2px);
  box-shadow: 3px 3px 0 var(--k-sur-0, #20081d), 0 0 10px rgba(var(--k-accent-rgb, 244,114,208),0.25);
}
.mp-cartridge-slot.slot-adventure { border-left-color: var(--k-accent, #f472d0); }
.mp-cartridge-slot.slot-characters { border-left-color: #fb7185; }
.mp-cartridge-slot.slot-timeline { border-left-color: #fde047; }
.mp-cartridge-slot.slot-system { border-left-color: #6ee7b7; }
.mp-cartridge-slot.slot-settings { border-left-color: var(--k-accent-2, #c084fc); }

.mp-cartridge-slot b {
  font-size: 12.5px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--k-accent-2, #ffb8eb);
}
.mp-cartridge-slot small {
  display: block;
  font-size: 9.5px;
  color: var(--k-fg-2, #bc8eaf);
  margin-top: 2px;
  font-weight: normal;
}
.mp-cartridge-slot:hover small {
  color: var(--k-accent-2, #fcd5ee);
}
.mp-cartridge-grip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  opacity: 0.5;
}
.mp-cartridge-grip span {
  display: block;
  width: 14px;
  height: 2px;
  background: var(--k-accent, #d482b3);
  border-radius: 1px;
}
`;
    try { injectPocketUI(); } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════
   * 护眼基础层（独立 style，injectStyle 每次调用都只覆盖同一个 id）
   *
   * 设计约束：
   *   · 不用纯黑 #17181d / 纯白 #f4f1ea，不用黑色描边；阴影改暖墨 rgba(18,20,26,*)
   *   · 四层背景按 HSL 明度 9 / 11 / 13 / 15%，相邻层差 2%（1-3% 区间内）
   *   · 层级靠「微明度 + 发丝线」区分，不靠黑框
   *   · 暗色界面字重降一档：700 → 600。规范里的「降 40」（700→660）在
   *     静态系统字体上没有可变字重轴，浏览器会按最近可用字重舍回 700，
   *     等于没降；取 600 才是真实生效的最近档位。
   *   · 弹簧曲线由 k/c 解析解采样而来，不依赖动画库：
   *       1200/80 → ζ=1.155 过阻尼，单调收敛、零回弹
   *       380/18  → ζ=0.462 欠阻尼，峰值 1.191（约 19% 微弹）
   * ══════════════════════════════════════════════════════════════════ */
  let eyeEl = mainDoc.getElementById('moon-eyecare-style');
  if (!eyeEl) {
    eyeEl = mainDoc.createElement('style');
    eyeEl.id = 'moon-eyecare-style';
    mainDoc.head.appendChild(eyeEl);
  }
  eyeEl.textContent = `
:root {
  /* 四层：相邻明度差 2%，无纯黑 */
  --mp-l0: hsl(228 16% 9%);
  --mp-l1: hsl(228 15% 11%);
  --mp-l2: hsl(228 14% 13%);
  --mp-l3: hsl(228 13% 15%);
  --mp-fg: #e6e3dc;
  --mp-fg-soft: #b9b6af;
  --mp-ink-shadow: rgba(18, 20, 26, .55);
  --mp-hair: rgba(230, 227, 220, .09);
  --mp-hair-strong: rgba(230, 227, 220, .17);
  --mp-fw-strong: 600;
  --mp-dur-drag: 300ms;
  --mp-dur-like: 550ms;
  /* 1200/80：过阻尼，采样点单调上升，无 overshoot */
  --mp-ease-drag: linear(0, 0.0921, 0.2594, 0.4237, 0.5619, 0.6709, 0.7543, 0.8172, 0.8643, 0.8993, 0.9254, 0.9447, 0.9590, 0.9696, 0.9775, 0.9833, 0.9877, 0.9909, 0.9932, 0.9950, 0.9963, 1);
  /* 380/18：欠阻尼，越过 1 约 19% 后回落 */
  --mp-ease-like: linear(0, 0.1198, 0.3877, 0.6865, 0.9380, 1.1050, 1.1836, 1.1909, 1.1531, 1.0961, 1.0402, 0.9972, 0.9716, 0.9623, 0.9649, 0.9743, 0.9857, 0.9958, 1.0029, 1.0066, 1.0074, 1);
}

/* ── 四层背景分层：遮罩 L0 → 沉浸层 L1 → 卡片 L2 → 输入域 L3 ──
   只覆盖没有专属主题的容器；#moon-phase-panel 保留掌机/街机主题配色，
   避免后注入的 !important 把玩家的选主题洗掉。 */
#moon-phase-mask {
  background: radial-gradient(circle at center, rgba(19, 22, 29, .86) 0%, rgba(15, 17, 23, .90) 100%) !important;
}
.mp-gal-root { background: var(--mp-l1) !important; }
.mp-gal-sheet, .mp-gal-dialog, .mp-card {
  background: var(--mp-l2) !important;
  border: 1px solid var(--mp-hair) !important;
  box-shadow: 0 8px 26px var(--mp-ink-shadow) !important;
}
.mp-gal-sheet-mask { background: rgba(15, 17, 23, .72) !important; }

/* 输入域：四层的第三层；边界是微明度发丝线，不是黑框 */
#moon-phase-panel :is(input, textarea, select),
#moon-phase-mask :is(input, textarea, select),
.mp-gal-root :is(input, textarea, select),
.mp-gal-sheet :is(input, textarea, select) {
  background: var(--mp-l3) !important;
  border: 1px solid var(--mp-hair) !important;
  color: var(--mp-fg) !important;
  font-variant-numeric: tabular-nums;
}
.mp-status, .mp-gal-text { background: var(--mp-l3) !important; }

/* 聚焦：禁描边，改「内亮环 + 外深环 + 内凹加深」双环阴影 */
#moon-phase-panel :is(input, textarea, select, [contenteditable="true"]):focus,
#moon-phase-mask :is(input, textarea, select, [contenteditable="true"]):focus,
.mp-gal-root :is(input, textarea, select, [contenteditable="true"]):focus,
.mp-gal-sheet :is(input, textarea, select, [contenteditable="true"]):focus {
  outline: none !important;
  border-color: var(--mp-hair-strong) !important;
  background: var(--mp-l3) !important;
  box-shadow:
    0 0 0 1px rgba(230, 227, 220, .24),
    0 0 0 5px rgba(18, 20, 26, .62),
    inset 0 2px 7px rgba(18, 20, 26, .48) !important;
}

/* 暗色字重降档：内联写法（font-weight:600 / font:600 …）一并命中 */
#moon-phase-panel :is([style*="font-weight:600"], [style*="font:700"]),
#moon-phase-mask :is([style*="font-weight:600"], [style*="font:700"]),
.mp-gal-root :is([style*="font-weight:600"], [style*="font:700"]),
.mp-gal-sheet :is([style*="font-weight:600"], [style*="font:700"]) {
  font-weight: var(--mp-fw-strong) !important;
}

/* 数字锁等宽、正文 pretty 换行、图标基线 */
#moon-phase-panel, #moon-phase-mask, .mp-gal-root, .mp-gal-sheet,
.mp-skin-prophet, .mp-skin-book, .tkt-container {
  font-variant-numeric: tabular-nums;
}
#moon-phase-panel p, #moon-phase-panel li,
.mp-gal-text, .mp-gal-sheet p, .mp-skin-prophet .mpp-copy p {
  text-wrap: pretty;
}
.mp-ico, .mpp-ico {
  display: inline-block;
  line-height: 1;
  transform: translateY(.125em);
}

/* 弹簧落点：滑动/折叠用 1200/80 零回弹，点选用 380/18 微弹。
   选择器带 .mp-gal-root 前缀提高特异性：沉浸模式样式是打开时才注入的，
   同特异性会被它后发覆盖，前缀保证这条始终生效。 */
.mp-gal-root .mp-gal-toolbar,
.mp-gal-root .mp-gal-dialog {
  transition-timing-function: cubic-bezier(.16, 1, .3, 1);
  transition-timing-function: var(--mp-ease-drag);
  transition-property: transform, opacity;
  transition-duration: var(--mp-dur-drag);
}
.mp-gal-root .mp-gal-choice {
  transition: transform var(--mp-dur-like) var(--mp-ease-like),
              background 160ms ease-out, border-color 160ms ease-out;
}
.mp-gal-root .mp-gal-choice:active { transform: scale(.972); }

/* 复制对勾：2.5s 自隐。项目里没有点赞按钮，380/18 的 19% 微弹
   落在等价的「轻确认反馈」上——对勾入场的 1.19 峰值就是这条弹簧。 */
.mp-ico-tick {
  display: inline-block;
  transform: translateY(.125em);
  animation: mpCopyTick 2.5s linear both;
}
@keyframes mpCopyTick {
  0%   { opacity: 0; transform: translateY(.125em) scale(.82); }
  6%   { opacity: 1; transform: translateY(.125em) scale(1.19); }
  13%  { opacity: 1; transform: translateY(.125em) scale(1); }
  82%  { opacity: 1; transform: translateY(.125em) scale(1); }
  100% { opacity: 0; transform: translateY(.125em) scale(.96); }
}

@media (prefers-reduced-motion: reduce) {
  .mp-gal-root .mp-gal-toolbar, .mp-gal-root .mp-gal-dialog,
  .mp-gal-root .mp-gal-choice, .mp-skin-prophet .mpp-body {
    transition-duration: 0ms !important;
  }
  .mp-ico-tick { animation: none; opacity: 1; }
}

/* ── 副本 · 主神空间 ───────────────────────────────────────── */
.mp-dg-run{background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.28);border-radius:11px;padding:10px 12px;margin-bottom:10px;}
.mp-dg-run.is-cd{background:rgba(148,163,184,.07);border-color:rgba(148,163,184,.2);}
.mp-dg-run b{display:block;font-size:12.5px;color:#e0f2fe;font-weight:600;}
.mp-dg-run.is-cd b{color:#cbd5e1;}
.mp-dg-run small{display:block;font-size:10.5px;color:#94a3b8;margin-top:3px;line-height:1.55;}
.mp-dg-list{margin:2px 0 8px;}
.mp-dg-row{display:flex;align-items:center;gap:8px;padding:9px 10px;border-radius:10px;background:rgba(15,23,42,.45);border:1px solid rgba(148,163,184,.1);margin-bottom:7px;}
.mp-dg-row.is-bad{opacity:.6;}
.mp-dg-check{display:flex;gap:8px;align-items:flex-start;flex:1;min-width:0;cursor:pointer;}
.mp-dg-check input{width:15px;height:15px;margin-top:2px;accent-color:#38bdf8;flex:0 0 auto;}
.mp-dg-check span{min-width:0;}
.mp-dg-check b{display:block;font-size:12px;color:#e2e8f0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mp-dg-check small{display:block;font-size:10px;color:#94a3b8;margin-top:2px;line-height:1.5;}
.mp-dg-why{color:#fbbf24;}
.mp-dg-empty{background:rgba(15,23,42,.4);border:1px dashed rgba(148,163,184,.22);border-radius:11px;padding:12px;}
.mp-dg-empty b{display:block;font-size:12.5px;color:#e2e8f0;}
.mp-dg-empty small{display:block;font-size:10.5px;color:#94a3b8;margin-top:4px;line-height:1.6;}
.mp-dg-code{font-size:10.5px;line-height:1.7;background:rgba(2,6,23,.62);border:1px solid rgba(148,163,184,.14);border-radius:9px;padding:9px 11px;color:#cbd5e1;white-space:pre-wrap;margin:8px 0 10px;font-family:ui-monospace,Consolas,monospace;}
.mp-dg-history{margin-top:10px;}
.mp-dg-hrow{display:flex;justify-content:space-between;gap:10px;font-size:11px;color:#cbd5e1;padding:5px 2px;border-bottom:1px dashed rgba(148,163,184,.12);}
.mp-dg-hrow small{color:#94a3b8;font-size:10px;}
#moon-phase-panel .mp-btn-sm{padding:5px 10px;font-size:11px;min-height:0;margin:0;}

/* 判定块与统一状态块：AI 写在回复末尾，脚本读，玩家不该看见（流式输出阶段立即隐藏） */
ruled, .mp-ruled, moonphase, moonstatus, .mp-moon-block{display:none !important;}

/* ── 副本 · 存活倒计时 ────────────────────────────────────── */
/* 撑满就是通关门槛：走的是游戏时间，不是回合数。所以做得像进度条而不是计时器 —— 
   玩家看的是「还差多少」，不是「还有几轮」。 */
.mp-dg-time{margin-top:7px;height:5px;border-radius:3px;background:rgba(15,23,42,.85);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(148,163,184,.12);}
.mp-dg-time i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#0ea5e9,#67e8f9);transition:width .4s ease;}
.mp-dg-time i.is-near{background:linear-gradient(90deg,#f59e0b,#fcd34d);}
.mp-dg-time i.is-full{background:linear-gradient(90deg,#22c55e,#86efac);}
.mp-dg-time-lab{display:block;font-size:10px;line-height:1.5;color:#7dd3fc;margin-top:4px;}

/* ── 副本 · 血条 / 规则表 ────────────────────────────────── */
.mp-dg-hp{margin-top:8px;display:flex;flex-direction:column;gap:5px;}
.mp-dg-hp-row{display:flex;align-items:center;gap:7px;}
.mp-dg-hp-lab{flex:0 0 48px;font-size:10.5px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mp-dg-hp-bar{flex:1 1 auto;height:7px;border-radius:4px;background:rgba(15,23,42,.85);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(148,163,184,.14);}
.mp-dg-hp-bar i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#22c55e,#4ade80);transition:width .35s ease;}
.mp-dg-hp-bar i.is-low{background:linear-gradient(90deg,#f59e0b,#fbbf24);}
.mp-dg-hp-bar i.is-crit{background:linear-gradient(90deg,#dc2626,#f87171);}
.mp-dg-hp-row b{flex:0 0 auto;font-size:10.5px;color:#e2e8f0;font-variant-numeric:tabular-nums;}
.mp-dg-hp-row b em{font-style:normal;color:#64748b;}
.mp-dg-ghost{flex:1 1 auto;font-size:10.5px;color:#a5b4fc;letter-spacing:.03em;}
.mp-dg-warn{font-size:10.5px;line-height:1.6;color:#fca5a5;background:rgba(220,38,38,.12);border:1px solid rgba(248,113,113,.3);border-radius:9px;padding:7px 10px;margin-top:8px;}
.mp-dg-last{font-size:10.5px;line-height:1.6;color:#fbbf24;background:rgba(251,191,36,.08);border-radius:8px;padding:6px 9px;margin-top:8px;}
.mp-dg-rules{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px;}
.mp-dg-rule{display:flex;align-items:center;gap:8px;background:rgba(15,23,42,.5);border:1px solid rgba(148,163,184,.11);border-radius:9px;padding:7px 9px;}
.mp-dg-rule-n{flex:0 0 16px;font-size:10px;color:#64748b;text-align:right;}
.mp-dg-rule-t{flex:1 1 auto;min-width:0;font-size:11.5px;line-height:1.5;color:#e2e8f0;}
.mp-dg-rule-b{flex:0 0 auto;display:flex;gap:4px;}
.mp-dg-pick{font:inherit;font-size:10.5px;line-height:1;padding:5px 8px;border-radius:6px;cursor:pointer;
  background:rgba(30,41,59,.9);border:1px solid rgba(148,163,184,.2);color:#94a3b8;transition:all .15s;}
.mp-dg-pick:hover{border-color:rgba(148,163,184,.4);color:#cbd5e1;}
.mp-dg-pick.is-on{background:rgba(56,189,248,.18);border-color:#38bdf8;color:#e0f2fe;font-weight:600;}
.mp-dg-count{font-size:10px;color:#64748b;font-weight:400;}
.mp-btn[disabled]{opacity:.45;cursor:not-allowed;}

/* ── 脚本档案柜（跨对话）：副本战绩 / 后日谈 ───────────────── */
.mp-arc{margin-top:14px;padding-top:10px;border-top:1px dashed rgba(148,163,184,.18);}
.mp-arc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;}
.mp-arc-head b{font-size:11.5px;color:#e2e8f0;letter-spacing:.4px;}
.mp-arc-sw{display:flex;align-items:center;gap:5px;font-size:10.5px;color:#94a3b8;cursor:pointer;user-select:none;}
.mp-arc-sw input{width:13px;height:13px;accent-color:#38bdf8;cursor:pointer;}
.mp-arc-tip{display:block;font-size:10px;line-height:1.6;color:#64748b;margin-bottom:7px;}
.mp-arc-empty{font-size:10.5px;line-height:1.7;color:#64748b;background:rgba(15,23,42,.45);border-radius:9px;padding:9px 11px;}
.mp-arc-list{display:flex;flex-direction:column;gap:6px;}
.mp-arc-row{display:flex;align-items:center;gap:8px;background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.11);border-radius:10px;padding:8px 10px;}
.mp-arc-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}
.mp-arc-main b{font-size:11.5px;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mp-arc-main small{font-size:10px;line-height:1.5;color:#94a3b8;}
.mp-arc-main small.mp-arc-from{color:#64748b;}
.mp-arc-ops{flex:0 0 auto;display:flex;gap:4px;}
.mp-arc-ops .mp-btn{padding:4px 8px;min-height:0;}
.mp-arc-foot{margin-top:8px;text-align:right;}
.mp-dg-hrow small .mp-btn{margin-left:4px;padding:2px 7px;font-size:10px;min-height:0;}
`;

  /* 最后一层：掌机 UI v2（墨樱）。放在所有历史样式之后，作为最终权威覆盖，
     避免再去三层历史写法里逐条改 !important。实现在 85b-ui.js。 */
  try { injectPocketUI(); } catch (e) { try { console.warn('[月相] UI 样式注入失败：', e); } catch (e2) {} }
  /* ───────────────────────────────────────────────────────── */
