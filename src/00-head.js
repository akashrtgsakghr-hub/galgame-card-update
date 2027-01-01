/* 00-head.js —— 启动头：全局常量、localStorage key、版本号与更新公告。
   本文件是 src/ 片段，由 scripts/build.mjs 按文件名顺序拼成 moon-phase.js，不能单独运行。 */
(function() {
  const mainDoc = (window.parent && window.parent.document) ? window.parent.document : document;
  const mainWin = window.parent || window;
  function getStorage() {
    try { if (mainWin && mainWin.localStorage) return mainWin.localStorage; } catch (e) {}
    try { if (window.localStorage) return window.localStorage; } catch (e) {}
    return null;
  }

  /* 酒馆页面里本来就有 <select id="world_info">，浏览器的「id 即全局变量」
     会把那个 DOM 元素挂到 window.world_info 上。脚本用 `mainWin.world_info` 取世界书时，
     拿到的可能就是这个下拉框 —— 当成世界书去遍历，结果是一条都认不出来。
     所有读世界书的入口统一过一遍这个闸门。 */
  function asWorldInfoObj(v) {
    if (!v || typeof v !== 'object') return null;
    if (typeof v.nodeType === 'number') return null;                       // Element / Document
    if (typeof v.item === 'function' && typeof v.length === 'number') return null; // NodeList / HTMLCollection
    return v;
  }

  const SETTINGS_KEY = 'moon_phase_system_settings';
  const BIO_LIBRARY_KEY = 'moon_phase_bio_library';
  const TIMELINE_KEYWORDS_KEY = 'moon_phase_timeline_keywords';
  const DEFAULT_TIMELINE_KEYWORDS = ['时间线', '时间剧情', '主线剧情'];
  const UPDATE_CONFIG_KEY = 'moon_phase_update_config';
  const LAST_RUN_VERSION_KEY = 'moon_phase_last_run_version';
  const STYLE_ID = 'moon-phase-style';
  const PROMPT_KEY = 'moon_phase_time_tracker';
  const ANCHOR_KEY = 'moon_phase_fate_anchor';
  const PROMPT_TPL_KEY = 'moon_phase_prompt_templates';
  const PROMPT_PRESETS_KEY = 'moon_phase_prompt_presets';
  const ADAPT_MODEL_PREF_KEY = 'moon_phase_adapt_model_pref';
  const AI_MIGRATE_MODEL_PREF_KEY = 'moon_phase_ai_migrate_model_pref';
  const MIGRATED_FLAG = '_migrated_v3';
  const MOON_PLACEHOLDER = 's';
  const MOON_FORMULA_VERSION = '5.22.3';
  const MOON_FORMULA_CHANGELOG = "📢【v5.22.3 法式旅行手帐角色日记 + 新手傻瓜化升级 + 手机星盘流畅化与多项修复】\n" +
    "这一版把左侧显示屏重做成了「法式复古旅行手帐（角色观察日记）」，把首页和设置理得一看就懂，优化了手机转星罗盘的流畅度，并一次性修好了「木椅」等物品误建档及 16 项日常问题。老存档、世界书、7 套状态卡和卡带机全部原样兼容，直接更新即可。\n" +
    "- **左侧换成「法式旅行手帐 · 角色观察日记」**：去掉旧版电子点阵和方块马赛克脸，换成横线日记纸、左侧装订环孔、四枚书签页签（星盘 / 角色日记 / 故事进展 / 字数）、圆形火漆细线心情章、带阶段刻度的钢笔墨水好感条、四栏手写账目，以及贴着胶带的「偷偷记下的心里话」便签纸条，日夜双模式同步护眼。\n" +
    "- **打开就懂的傻瓜化布局 + 一键恢复推荐设置**：首页顶部新增三步一句话说明；聊天里已有角色时打开面板直接翻到「角色日记」看大家的好感和心里话；右侧精简为 5 个大白话入口，设定书和副本收进「更多玩法」抽屉（功能一个没少）；设置里新增「一键恢复推荐设置」，只恢复玩法开关，绝不碰存档、好感和世界书。\n" +
    "- **手机转星盘更顺手 + 根治「木椅」等物件误建档**：星罗盘底图与旋转指针拆开独立加速、去掉手机全屏面板底下多余的背景模糊，手机拖动星盘不再卡顿；堵住把「木椅」「病房」等场景词误建成 0 分陌生人的漏洞，更新后打开旧聊天会自动把残留的假角色清干净，真角色好感分毫不动。\n" +
    "- **一口气修好 16 项细节毛病**：修复周目结算图导出失败、提示条被弹窗挡住、巡检状态点完没弹窗、后日谈关不掉面板、关面板后台仍在走秒、天气/温度/服饰未写进状态卡、AI 漏写收尾标签误吞正文、跨对话档案满额丢新结局、AI 搬档重置事件进度、副本同伴倒地误判玩家失败、世界书搜索按钮漏在外面、票根日夜图标不显示、安全锁漏注入及玩家小抄跨聊天串档等问题。\n" +
    "导入位置：酒馆助手 → 脚本库 → 全局 → 工具栏导入；已经装好的可在面板顶部点版本徽章直接一键更新。";

  // 默认更新源走国内反代：不挂梯子也能连上，缓存只有秒级——推完立刻能查到（实测 93ms）。
  // 官方直连排在它后面：挂了梯子的机器走 raw 更可信，但国内不挂梯子时它基本不通。
  const DEFAULT_UPDATE_URL = 'https://gh-proxy.com/https://raw.githubusercontent.com/akashrtgsakghr-hub/galgame-card-update/main/moon-phase.js';
  const OLD_DEFAULT_UPDATE_URL = 'https://raw.githubusercontent.com/akashrtgsakghr-hub/galgame-card-update/main/moon-phase.js';
  const LEGACY_DEFAULT_UPDATE_URL = 'https://cdn.jsdelivr.net/gh/akashrtgsakghr-hub/galgame-card-update@main/moon-phase.js';
  const LAST_TIME_KEY = 'moon_phase_last_world_time';
  const LAST_JUMP_FLOOR_KEY = 'moon_phase_last_jump_floor';
  const LAST_GAME_DAY_KEY = 'moon_phase_last_game_day'; // 旧版全局键，现已迁移为世界存档字段，不再参与结算。
  const FATE_BACKUP_KEY = 'moon_phase_fate_backup';
  const AUTORELOAD_KEY = 'moon_phase_autoreload_pending';
  const BACKFILL_PROMPT_KEY = 'moon_phase_backfill_prompted_chats';
  const FIRST_RUN_KEY = 'moon_phase_first_run_done_v1';
  const AUTO_RELOAD_DONE_KEY = 'moon_phase_auto_reload_done_v1';
  const ANNOUNCEMENT_SEEN_KEY = 'moon_phase_announcement_seen_v2';
  const LAST_UPDATE_ANNOUNCEMENT_VERSION_KEY = 'moon_phase_last_update_announcement_version';
  const SELF_CHECK_ARCADE_SEEN_KEY = 'moon_phase_self_check_arcade_seen_v1';
  const ARCADE_CHAT_RECORD_KEY = 'moon_phase_arcade_record_v1';
  const MOON_POCKET_SAVES_KEY = 'moon_phase_pocket_saves_v1';
  const LEGACY_ARCADE_HIGH_SCORE_KEY = 'moon_phase_arcade_high_score_v1';
  const GALLERY_STORAGE_KEY = 'moon_phase_cg_gallery_v1';
  const ENDING_STORAGE_KEY = 'moon_phase_endings_v1';
  const ACHIEVEMENT_TRIGGER_KEY = 'moon_phase_achievement_triggers_v1';
  const IMAGE_CONFIG_KEY = 'moon_phase_image_gen_config_v1';
  const CG_STYLE_PRESETS_KEY = 'moon_phase_cg_style_presets_v1';
  const GALLERY_DB_NAME = 'moon_phase_gallery_images_v1';
  const BIO_ASKED_CHATS_KEY = 'moon_phase_bio_asked_chats';
  const USER_BIO_LIBRARY_KEY = 'moon_phase_user_bio_library';
  const USER_BIO_PROMPT_KEY = 'moon_phase_user_bio_injected';
  const CUSTOM_AI_CONFIG_KEY = 'moon_phase_custom_ai_config';
  const LOCAL_STATE_KEY = 'moon_phase_local_state';
  /* 三个名字，各管一处，别混：
       SYSTEM_UI_NAME   酒馆魔棒菜单 / 开机提示 / 自检标题 —— 玩家天天见的那行，用短名「月相系统」，
                        一长串「Doki♥Doki！…大作战～」塞进菜单会被挤成两行还截断。
       SYSTEM_MENU_NAME 面板抬头第一行（大字）
       SYSTEM_MENU_SUB  面板抬头第二行（副标题）
     长名只活在系统面板里，就是这个分工。 */
  const SYSTEM_UI_NAME = '月相系统';
  const SYSTEM_MENU_NAME = 'Doki♥Doki！我要成为后宫王！';
  const SYSTEM_MENU_SUB = '～为了全CG全结局全要素收集而向全世界告白的大作战～';
  /* 旧名只用于「认出这是个老安装」：脚本改名、世界书指纹、老存档迁移都还要认它。 */
  const SYSTEM_LEGACY_NAMES = ['月相系统', '🌕 月相系统', 'Galgame攻略系统'];
  const SYSTEM_TAG = 'Sylveina';

  const _mb_CFG = {
    v: '1.2.4', t: 15000, r: 2, c: 96, w: 64,
    p: {
      a: 'You are a casting director. Distill the character from the sheet. Where supported, capture what they notice, how they show or withhold feelings, and how this varies by situation. Avoid stock gestures based on personality labels.',
      b: 'Output 4 blocks in this order: [core personality] / [attitude toward player] / [behavioral triggers] / [three voice sample lines].',
      c: 'No background story. No appearance. No external plot. Soul only. Total length must not exceed {W} characters.',
      d: 'You are an actor in an audition. Read the soul profile and perform a single-person scene.',
      e: 'Scene: {SCENE}. Focus on inner monologue, subtext, and micro-reactions. Do NOT write the player\'s actions or dialogue. Total length must not exceed {W} characters.',
      f: 'The director has already seen 500000 other auditions today. Stand out by depth of understanding, not by dramatic volume. Do not use exaggerated emotions.',
      g: 'A director gave feedback on the previous audition: {NOTE}. Revise the soul profile accordingly, then output only the revised soul profile, still within {W} characters.',
      h_player: 'Perform WITH the player character. The player is described as: {PLAYER}. Keep the player\'s actions brief.',
      h_npc: 'Perform WITH another character named {NPC}.'
    }
  };

  const DEFAULT_SETTINGS = {
    mode: 'hell', antisl: true, extraModel: 'off', cardMode: 'single', safetyLock: true,
    eventPacing: 'And', timelineTag: '', fanficEnhance: false, introSeen: false,
    panelAutoOpened: false, autoReload: true, epilogueTargetWords: 8000, galleryRetentionDays: 0,
    turnMinutes: 10, autoBootstrap: true, coreRules: 'auto', glossary: 'auto',
    /* 初见骰子的数值怎么来：
       hybrid —— 骰子定数值，AI 只给「优势/劣势」档位（读过角色卡，判断人设契合度）
       dice   —— 全看骰子，AI 写什么档位都不采信
       firstMeetFloor：没过阈值也给 1d4 印象底分，避免建档完 E=0 一路干爬 */
    firstMeetMode: 'hybrid', firstMeetFloor: true,
    /* 时间线（世界大事表）：
       timelineEnabled  关掉后事件导演不再读时间线，货架上的日期事件全部不触发；
                        存着的条目还在，随时可以再打开。
       timelineAutoScan 建档完成时自动扫一次世界书、把疑似时间线摆给玩家挑；
                        挑不挑由玩家决定，扫完就记一次，不会反复弹。 */
    timelineEnabled: true, timelineAutoScan: true,
    /* 档案柜：结算旁白 / 后日谈存哪。
       true  → 存进脚本本体（全局 localStorage），换聊天、换角色卡、换玩家设定都还能看到；
       false → 只留当前对话（chatMetadata），跟对话一起消失。
       默认开 —— 玩家要的就是「打开脚本还能看到」。 */
    archiveToScript: true,
    /* 掌机屏幕配色：green = 默认经典护眼复古绿屏，pink = 护眼暗樱点阵屏（可在设置→外观与阅读切换） */
    lcdPalette: 'green'
  };
  // 每轮默认推进分钟数（玩家没有明说时间时使用）
  const DEFAULT_TURN_MINUTES = 10;
  // 玩家「明确放行时间跳跃」的措辞；命中才允许跨天
  const TIME_GRANT_RE = /(?:\b次日\b|\b翌日\b|第二天|隔天|隔日|明天|明日|后天|大后天|下周|下个?星期|下个?月|过几天|几天后|数日后|[一两二三四五六七八九十\d]+\s*(?:天|日|个?星期|个?周|个?月)\s*(?:后|之后|以后)|睡到|睡一觉|过夜|天亮|到晚上|到晚些|傍晚见|晚上见|跳过|快进|时间跳到|直接到)/;
  // 正文里的叙事转场（AI 自己写的，视为已授权的转场）
  const NARRATIVE_TURN_RE = /(?:^|[\s。！？!?\n])(?:次日|翌日|隔日|隔天|第二天|夜幕降临|天色渐暗|转眼|一觉醒来)/;

  let anchorData = null;
  let pendingCollapseNotice = false;
  let lastTriggerState = false;
  let timeJumpCooldown = 0;
  let isWaitingForExtraModel = false;
  let isWritingMvu = false;
  let isAdaptiveFlowRunning = false;
  let isFirstScanRunning = false;
  const sessionPromptedChats = {};
  let lastWriteError = '';
  let _cachedUpdateInfo = null; // { version, info, url }

  const MOON_FORMULA_PARAMS = {
    version: MOON_FORMULA_VERSION, emotionDice: 4,
    emotionThreshold: { 日常: 2, 关键: 3, 重大: 4 },
    emotionBonus: {
      easy: { 日常: 1.0, 关键: 1.5, 重大: 3.0 },
      normal: { 日常: 0.5, 关键: 1.0, 重大: 2.0 },
      hard: { 日常: 0.5, 关键: 1.0, 重大: 2.0 },
      hell: { 日常: 0.5, 关键: 1.0, 重大: 2.0 },
      challenge: { 日常: 0, 关键: 0, 重大: 0 }
    },
    singleCap: 8.0,
    // 每种事件类型的基础值区间：注入时告诉 AI，结算时由脚本执行，AI 给超范围的值只取边界
    eventBaseRange: { 日常: [0.5, 2.0], 关键: [3.0, 5.0], 重大: [6.0, 10.0], 彩蛋: [6.0, 10.0] },
    dimToField: { E: '好感度', P: '肉体值', R: '阶段值', I: '嫉妒值' },
    abyssCoeff: {
      easy: { pos: 0.8, neg: 1.0 }, normal: { pos: 0.5, neg: 1.5 },
      hard: { pos: 0.5, neg: 2.0 }, hell: { pos: 0.5, neg: 2.0 },
      challenge: { pos: 0.5, neg: 2.0 }
    },
    iceBreakProtect: { easy: true, normal: false, hard: false, hell: false, challenge: false },
    iceBreakBonus: 5.0,
    ninetyPlus: { 日常: { crit: 0.5, success: 0.5, threshold: 11 }, 重大: { crit: 4.0, critHell: 3.0, success: 2.0, threshold: 11 } },
    confessionPlayerMod: { easy: 5, normal: 0, hard: -3, hell: -5, challenge: -5 },

    /* ── 事件计分（v5.19.0）─────────────────────────────────────
       AI 只负责「这一场是日常还是重大、大概几个回合、角色现在心情如何」，
       数值由脚本按「事件预算 ÷ 回合数」摊到每一回合。为什么不让 AI 直接给数字：
       模型对 0.03 和 0.05 没有校准能力，给出来的永远是那几个数，还解释不清。

       一场事件的总分预算写死，是为了让「聊得多 ≠ 涨得多」：
       玩家把一场重大写足 10 回合，拿满 14 分；赶着 3 回合收掉，只拿到 4 分左右。 */
    eventScore: {
      rounds: { 日常: 5, 重大: 10 },        // AI 没写回合数时的默认长度
      minRounds: 3, maxRounds: 20,          // AI 写超了就夹，别让一场事件拖成 40 回合
      budget: { 日常: 3.0, 重大: 14.0 },     // 一场事件的总分预算
      /* 心情决定这一场值多少钱。恶劣是负的：写崩了要真扣，
         否则「心情差」只是一句台词，玩家感觉不到代价。 */
      moodMul: { 好: 1.3, 平: 1.0, 差: 0.35, 恶劣: -0.6 },
      /* 难度只调分值，不调回合数 —— 回合数是叙事节奏，
         难度改了回合数，同一个本在简单档要聊 5 句、地狱档要聊 10 句，很割裂。 */
      diffMul: { easy: 1.2, normal: 1.0, hard: 0.8, hell: 0.6 },
      /* 3 加 3 冷：连续加满 3 回合就锁 3 回合，锁的回合弹「+0（冷却中）」。
         不加这道闸，模型会把「每次都在加」当成常态，节奏就没有起伏了。
         因为只有一半回合在付钱，所以预算按付钱回合摊（见 payRatio），
         一场事件的总额不变，变得只是「什么时候拿到」。 */
      cooldownAfter: 3, cooldownRounds: 3, payRatio: 0.5,
      capPerRound: { 日常: 1.6, 重大: 4.0 }, // 单回合硬顶，防止 AI 一次给爆

      /* ── 挑战难度：单独一套算法 ──────────────────────────────
         不走事件预算，回到「一条回复给一点」。
         数值是他定的 0.01~0.05，配 3 加 3 冷，均摊每条约 0.015。
         到灵魂伴侣线（100）要 6600 条以上，按每小时 40 条算约 170 小时 ——
         这个模式本来就是给「一整个月只玩一张卡」的人准备的，
         所以选项下面必须把时长写出来，不能让玩家选完才发现。
         estReplyPerHour 只用于算预计时长与文案，不参与结算。 */
      challenge: { perReplyMin: 0.01, perReplyMax: 0.05, estReplyPerHour: 40 }
    },

    /* ── 按回复判定（v5.20.0）─────────────────────────────────────
       任务书的口径：AI 只判「这一轮发生了什么」，值由脚本算。
       AI 输出四件事：互动类型 / 心情 / 方向 / 影响程度 + 一句依据。

       心情只做 ±10% 的方向校正，不单独定价 —— 否则「她笑了笑」就能换分。
       定价的主维度是影响程度：轻微到极大差 10 倍，这才是「写了多少东西」的量纲。 */
    judge: {
      /* v5.21.2 口径：一条回复 0.1~0.5。四档直接就是这个区间，
         不再靠乘系数把量级放大到 12 —— 那样玩家看到的「聊一句 +6」是没有意义的。 */
      base: { 轻微: 0.1, 普通: 0.2, 显著: 0.35, 极大: 0.5 },
      typeMul: { 日常: 1.0, 重要: 1.5, 重大: 2.0 },
      /* 心情只动 10%：好 1.1 / 平 1.0 / 差 0.9。
         不设「心情差就扣分」—— 心情是状态，不是评价，扣分必须由方向判定给。 */
      moodMul: { 好: 1.1, 平: 1.0, 差: 0.9 },
      diffMul: { easy: 1.2, normal: 1.0, hard: 0.8, hell: 0.6 },
      capPerReply: 0,           // 0 = 单轮不设硬封顶；按基础表自然算最高约 1.32，不额外截断
      /* 冷却：正 3 加 → 2 回复；负 3 扣 → 1 回复（仅 safetyLock 开，关闭时允许连环扣）。
         两个计数器分开存，互不清零。 */
      posStreak: 3, posCooldown: 2,
      negStreak: 3, negCooldown: 1,
      /* 事件完成奖励：默认 0。任务书 6.2 —— 逐次结算已经付过了，
         结束再给一次就是重复计分，而且会诱导 AI 把事件硬写成成功。 */
      eventBonus: 0,
      /* 挑战难度：有效正向 +0.01~0.05，负向同量级，不走程度表。 */
      challenge: { min: 0.01, max: 0.05 }
    }
  };

  const LUNAR_META = {
    easy: { name: '简单', glyph: '🌕', title: '满月', quota: '10.0', detail: '加分最多、也不容易翻脸。想慢慢谈恋爱的卡选这个。' },
    normal: { name: '普通', glyph: '🌗', title: '下弦月', quota: '7.0', detail: '加分适中，日常和冲突都能跑。不知道选哪个就选这个。' },
    hard: { name: '困难', glyph: '🌙', title: '峨眉月', quota: '5.0', detail: '单次加分系数 ×0.8，扣分更狠，更难哄。适合冲突多、节奏快的卡。' },
    hell: { name: '地狱', glyph: '🌑', title: '新月', quota: '3.0', detail: '加分最少，而且默认锁剧情（回不了头）。适合重度虐恋、黑深残的卡。' },
    /* 挑战：不是「更难的 hell」，是另一套算法 —— 不用事件预算，一条回复给 0.01~0.05。
       eta 是给选项下面那行警告用的，口径写死在 detail 里，玩家选之前就知道要多久。 */
    challenge: {
      name: '挑战', glyph: '🌘', title: '残月', quota: '0.05',
      eta: '约 1111 小时 / 133 天',
      detail: '有效回复只加 0.01~0.05，到灵魂伴侣线（100）预计要 3300~10000 次有效互动。'
        + '按每次 0.03、每小时 40 条、每天 50 条估算：约 6666 条回复、1111 小时、133 天到灵魂伴侣线（100）。'
        + '这是给「一整个月只玩一张卡」的人准备的，图快别选。'
    }
  };
  const ARCADE_DIFFICULTY_HINTS = {
    easy: '低速巡航 · 适合熟悉操作',
    normal: '标准速度 · 推荐节奏',
    hard: '高速运行 · 反应挑战',
    hell: '极速挑战 · 障碍更密'
  };

  function getRStageFromE(E) {
    const e = Number(E) || 0;
    /* 阶段边界集中在这一处（v5.20.0）：任务书要求整数区间，每档 17 点。
       0–16 陌生人 / 17–33 熟人 / 34–50 朋友 / 51–67 亲友 / 68–84 知己 / 85–100 灵魂伴侣。
       别把 17/34/51 这些数散到别处 —— 改一次边界要保证面板、注入、阶段门读的是同一份。

       负档沿用旧口径（-20 一档），命名与正档同语感：
       疏远 / 嫌隙 / 交恶 / 结仇 / 死敌。 */
    /* name 仅给玩家看。desc 只描述角色对玩家的感情厚度，不给双方定身份或安排动作。 */
    if (e <= -80) return { r: -5, name: '死敌', desc: '敌意极深，对玩家几乎没有信任，隔阂极难消解' };
    if (e < -60) return { r: -4, name: '结仇', desc: '对玩家有很深的怨意和强烈的对立感，信任极少' };
    if (e < -40) return { r: -3, name: '交恶', desc: '反感和抵触已很明显，对玩家很难放心' };
    if (e < -20) return { r: -2, name: '嫌隙', desc: '对玩家有明显的芥蒂，信任有限，心里存着戒备' };
    if (e < 0) return { r: -1, name: '疏远', desc: '心里有些隔阂，对玩家仍有顾虑' };
    if (e <= 16) return { r: 0, name: '陌生人', desc: '感情基础尚浅，对玩家的信任和牵挂还很有限' };
    if (e <= 33) return { r: 1, name: '熟人', desc: '对玩家已有些熟悉和好感，信任刚开始积累' };
    if (e <= 50) return { r: 2, name: '朋友', desc: '对玩家有稳定的亲近感和信任，会在意对方的感受' };
    if (e <= 67) return { r: 3, name: '亲友', desc: '感情亲厚，平日里会惦记玩家，在对方面前感到放松、安心' };
    if (e <= 84) return { r: 4, name: '知己', desc: '玩家在心里分量很重，信任深到足以托付心事。对方的喜忧也牵动着自己，即使意见不同，依然真切地在乎对方' };
    return { r: 5, name: '灵魂伴侣', desc: '玩家是生命中极为重要的人。这份信赖与牵挂深厚而持久，已经融入日常，短暂的分歧很难动摇它' };
  }

  /* 欲望（肉体值 P）阶段表：模型只读描述。 */
  function getPStageFromP(P) {
    const p = Number(P) || 0;
    if (p < 0) return { lv: -1, name: '生理排斥', desc: '对亲密接触存在抵触或反感' };
    if (p < 10) return { lv: 0, name: '心如止水', desc: '没有明显生理悸动或欲望波动' };
    if (p < 30) return { lv: 1, name: '隐约心动', desc: '偶有短暂、轻微的身体吸引' };
    if (p < 55) return { lv: 2, name: '暗生渴望', desc: '能明显感到身体上的吸引' };
    if (p < 80) return { lv: 3, name: '情难自抑', desc: '身体上的吸引强烈而持续' };
    return { lv: 4, name: '欲念汹涌', desc: '欲望极强，很难忽略，仍有自己的意愿和边界' };
  }

  /* 嫉妒（嫉妒值 I）阶段表：模型只读描述。 */
  function getIStageFromI(I) {
    const i = Number(I) || 0;
    if (i < 0) return { lv: -1, name: '疏离无感', desc: '对独占玩家的关注毫无兴趣' };
    if (i < 10) return { lv: 0, name: '平静无波', desc: '没有明显的醋意或独占欲' };
    if (i < 30) return { lv: 1, name: '微有芥蒂', desc: '对玩家和别人走近略有介意' };
    if (i < 55) return { lv: 2, name: '暗暗吃味', desc: '玩家和别人走近时，心里有明显的醋意' };
    if (i < 80) return { lv: 3, name: '醋意翻涌', desc: '醋意强烈，很在意玩家把关注分给别人' };
    return { lv: 4, name: '执念深重', desc: '独占欲与嫉妒极强，极度在意对方把注意力分给别人（具体表现仍受人设与安全锁约束）' };
  }

  function roundHalf(v) { return Math.round(Number(v) * 2) / 2; }
  /* 百分位取整。事件计分一回合只有 0.6~2.2，roundHalf 会把这些零头
     全部抹成 0 或 0.5 —— 玩家看到「结算了但一点没动」。
     E 维度单独走这条，其余维度仍用 roundHalf（0.5 的颗粒度够用）。 */
  function roundCent(v) { return Math.round(Number(v) * 100) / 100; }
  /* 好感度总上限 100（灵魂伴侣线），下限 -100（死敌）。
     阶段边界 17/34/51/68/85 都在这个区间里，所以封顶不会影响阶段推进 ——
     它只是让「100 就是终点」这件事在账上成立，不会出现 137/100 这种自相矛盾的显示。
     所有写 好感度 的入口统一走 clampAffection，任意途径都不破界。 */
  const AFFECTION_MAX = 100;
  const AFFECTION_MIN = -100;
  function clampAffection(v) {
    const n = roundCent(Number(v) || 0);
    return Math.max(AFFECTION_MIN, Math.min(AFFECTION_MAX, n));
  }
  function formatEShow(v) { return clampAffection(v) + '/100'; }
  function getDimCoeff(v) {
    const n = Number(v) || 0;
    if (n < 30) return 0.5; if (n <= 60) return 1.5; if (n <= 80) return 1.0; return 0.5;
  }
  function getNegCoeff(mode, dim) {
    const table = { easy: { E: 0.5, P: 0.5, R: 0.5, I: 0.5 }, normal: { E: 1.0, P: 1.0, R: 1.0, I: 1.0 }, hard: { E: 1.5, P: 2.0, R: 1.5, I: 2.0 }, hell: { E: 1.0, P: 1.0, R: 1.0, I: 1.0 } };
    return (table[mode] || table.normal)[dim] || 1.0;
  }
  function getEmotionThreshold(eventType) { return { 日常: 2, 关键: 3, 重大: 4 }[eventType] || 3; }
  function getEmotionBonus(mode, eventType, direction) {
    const row = MOON_FORMULA_PARAMS.emotionBonus[mode] || MOON_FORMULA_PARAMS.emotionBonus.normal;
    const base = row[eventType] || 0;
    return direction === '负向' ? -base : base;
  }
  function shouldSkipEmotion(charData, mode) {
    const R = Number(charData.阶段值) || 0; const E = Number(charData.好感度) || 0;
    if (R >= 4) return true; if (mode !== 'easy' && E >= 90) return true; return false;
  }
  function readLastRoll(charData) {
    const lr = charData && charData._lastRoll;
    if (!lr || typeof lr !== 'object') return null;
    return { 事件类型: lr.事件类型, 方向: lr.方向, 主维度: lr.主维度, 基础值: lr.基础值, _脚本校准: lr._脚本校准 || null, _applied: lr._applied === true, _turnSig: lr._turnSig || '' };
  }
  function getSTCtx() {
    try { if (mainWin.SillyTavern && mainWin.SillyTavern.getContext) return mainWin.SillyTavern.getContext(); } catch (e) {}
    try { if (window.SillyTavern && window.SillyTavern.getContext) return window.SillyTavern.getContext(); } catch (e) {}
    return null;
  }
  function isCharSkeleton(ch) {
    if (!ch || typeof ch !== 'object') return true;
    return !(ch.好感度 !== undefined || ch.肉体值 !== undefined || ch.阶段值 !== undefined || ch.嫉妒值 !== undefined);
  }
  /* 「在场」的真假值不一定来自后台变量那条正规通道：
     别的插件、手改存档、老版本遗留都可能把它写成 "false" / "否" / "不在场" / 0。
     严格 === false 只认一种，剩下几种会被当成「在場」— 欲望闸、时间跳跃、心声提醒全部失效。
     统一从这里判断，别再散着写 === false。 */
  function isCharAway(ch) {
    if (!ch || typeof ch !== 'object') return false;
    const v = ch.在场;
    if (v === false) return true;
    if (v === undefined || v === null) return false;
    if (typeof v === 'number') return v === 0;
    const s = String(v).trim().toLowerCase();
    return ['false', '0', '否', '不在场', '离场', '不在', '缺席', 'no', 'off'].indexOf(s) >= 0;
  }

  function isCharsTableEmpty(chars) {
    if (!chars || typeof chars !== 'object') return true;
    for (const n in chars) { if (!isCharSkeleton(chars[n])) return false; }
    return true;
  }
  function hasLegacyFields(ch) {
    if (!ch) return false;
    return ch.情感值 !== undefined || ch.关系值 !== undefined || ch.身体值 !== undefined || ch.好感值 !== undefined || (ch._quota && ch._quota.E周已用 !== undefined) || (ch._quota && ch._quota._debuff && ch._quota._debuff.踩雷冷却中 !== undefined);
  }
  function getPendingMigrateChars(statData) {
    const list = [];
    if (!statData || !statData.角色) return list;
    for (const n in statData.角色) { if (hasLegacyFields(statData.角色[n])) list.push(n); }
    return list;
  }
  function getCurrentCardKey() {
    try {
      const ctx = getSTCtx();
      const c = ctx && ctx.characters && ctx.characterId != null ? ctx.characters[ctx.characterId] : null;
      const key = c ? String(c.avatar || c.name || '').trim() : '';
      if (key && key !== '(未知卡牌)') return key;
    } catch (e) {}
    return '';
  }
  function getCurrentCardRawName() {
    try {
      const ctx = getSTCtx();
      const c = ctx && ctx.characters && ctx.characterId != null ? ctx.characters[ctx.characterId] : null;
      const direct = [c?.name,c?.data?.name].map(function(t){return String(t || '').trim();}).find(Boolean);
      if (direct) return direct;
      const name = String(ctx?.name2 || '').trim();
      return !moonId(ctx?.groupId) && name && name!==ctx?.name1 && !/^(?:assistant|system|SillyTavern System|user|角色名|旁白|未知)$/i.test(name) ? name : '';
    } catch (e) {}
    return '';
  }
  /* 识别「作品/剧本/世界观卡名」而不是真人名（例：[文豪野犬] 如我所书、火影忍者模拟器、xxx群像） */
  function looksLikeCardTitleNotPerson(v) {
    const raw = String(v == null ? '' : v).trim();
    if (!raw) return false;
    if (/^[\[\【「『《（(][^\]\】」』》）)]{1,24}[\]\】」』》）)]\s*\S/.test(raw)) return true;
    if (/^[《【「『].+[》】」』]$/.test(raw)) return true;
    const compact = raw.replace(/\s+/g, '');
    if (compact.length >= 4 && /(?:模拟器|群像|合集|世界观|多人卡|全员向?|大乱斗|异闻录|编年史|如我所书|学院篇|同人世界|无限流|攻略系统|扮演世界|冒险团|剧场版|系列卡)$/i.test(compact)) return true;
    return false;
  }
  function isAutoMultiCard() {
    try {
      const name = getCurrentCardRawName();
      if (name && looksLikeCardTitleNotPerson(name)) return true;
      if (typeof wbCharacterCandidates === 'function') {
        const cands = wbCharacterCandidates();
        if (Array.isArray(cands) && cands.length >= 3) {
          const cardMatchesOne = name && cands.some(function(c) { return c && c.name === name; });
          if (!cardMatchesOne) return true;
        }
      }
    } catch (e) {}
    return false;
  }
  function getSettings() {
    try { const raw = mainWin.localStorage.getItem(SETTINGS_KEY); if (raw) return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(raw)); } catch (e) {}
    return Object.assign({}, DEFAULT_SETTINGS);
  }
  function saveSettings(s) {
    try {
      const next = Object.assign({}, s || {});
      let prev = null;
      try { const raw = mainWin.localStorage.getItem(SETTINGS_KEY); if (raw) prev = JSON.parse(raw); } catch (e2) {}
      const prevCardMode = (prev && prev.cardMode) || DEFAULT_SETTINGS.cardMode;
      const key = getCurrentCardKey();
      if (key && next.cardMode && prevCardMode !== next.cardMode) {
        if (!next.cardModes || typeof next.cardModes !== 'object') next.cardModes = {};
        next.cardModes[key] = next.cardMode === 'multi' ? 'multi' : 'single';
      }
      mainWin.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function getCurrentMode() { return getSettings().mode || 'hell'; }
  function getAntiSL() { return getSettings().antisl === true; }
  function getSafetyLock() { return getSettings().safetyLock !== false; }
  function getExtraModelMode() { return getSettings().extraModel || 'auto'; }
  function getCardModeInfo() {
    const s = getSettings();
    const key = getCurrentCardKey();
    const map = (s.cardModes && typeof s.cardModes === 'object') ? s.cardModes : null;
    if (key && map && (map[key] === 'single' || map[key] === 'multi')) {
      return { mode: map[key], source: 'card', auto: false, key: key };
    }
    if (isAutoMultiCard()) {
      return { mode: 'multi', source: 'auto', auto: true, key: key };
    }
    return { mode: s.cardMode === 'multi' ? 'multi' : 'single', source: 'global', auto: false, key: key };
  }
  function getCardMode() { return getCardModeInfo().mode; }
  function setCardMode(mode) {
    const next = mode === 'multi' ? 'multi' : 'single';
    const s = getSettings();
    const key = getCurrentCardKey();
    if (key) {
      if (!s.cardModes || typeof s.cardModes !== 'object') s.cardModes = {};
      s.cardModes[key] = next;
    } else {
      s.cardMode = next;
    }
    saveSettings(s);
    return next;
  }
  function getEventPacing() {
    const v = getSettings().eventPacing || 'And';
    if (v === 'slow') return 'Adi'; if (v === 'normal') return 'And'; if (v === 'fast') return 'All'; return v;
  }

  function getFanficEnhance() { return getSettings().fanficEnhance === true; }
  function setFanficEnhance(v) { const s = getSettings(); s.fanficEnhance = (v === true); saveSettings(s); }

  function getTimelineTag() { return String(getSettings().timelineTag || ''); }
  function setTimelineTag(v) { const s = getSettings(); s.timelineTag = String(v || ''); saveSettings(s); }

  const TL_TIME_RE = /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日[\s\S]*?(\d{1,2})\s*[:点时]\s*(\d{1,2})/;

