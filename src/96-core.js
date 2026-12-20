  /* 96-core.js —— 内置核心规则：把原来世界书里的 7 条 [Mode-Common] 搬进脚本。
     玩家只装脚本就能玩；已经装了旧世界书的会自动让位，不会重复注入。 */

  const CORE_PROMPT_KEY = PROMPT_KEY + '_core_rules';

  /* 与旧世界书 v3.5 的 7 条一一对应（总纲 / 输出规范 / 叙事规则 / 特殊事件 /
     卡组与小抄 / 时间线与事件导演 / 结局报幕），措辞保持一致，只把自我指涉的
     「世界书」改成「本规则」，避免 AI 在删掉世界书后找不到它。 */
  const CORE_RULE_SECTIONS = [

    '[月相多维情感系统 · 总纲]\n' +
    '【系统分工】\n' +
    '· 本套规则由脚本随每轮请求自动注入，与角色卡共同构成演绎约束，不需要另外安装世界书。\n' +
    '· 月相脚本是数值、状态、结算与存档的唯一事实来源。\n' +
    '· 本规则只约束 AI 的角色演绎、叙事风格和脚本要求的输出格式。\n' +
    '· AI 不计算、保存或回写 E/P/R/I 四维当前总值。不得在可见正文中展示后台字段、JSON 或系统说明；所有供脚本读取的状态与判定一律收拢在正文末尾的 [MoonPhase]...[/MoonPhase] 块内。\n' +
    '【四维概念】\n' +
    '· 好感度 E：角色对玩家的情感倾向，脚本按阶段名与定义呈现给 AI，不直接提供具体分值。\n' +
    '· 肉体值 P：欲望（色欲）的强度，与好感独立，上限 100。\n' +
    '· 阶段值 R：关系阶段进度，由脚本按好感度自动维护。\n' +
    '· 嫉妒值 I：角色的嫉妒与占有倾向，上限 100。\n' +
    '本轮所处阶段与可用输出格式，以脚本本轮注入的信息为准；不要凭本规则自行推算或猜测具体数值。\n' +
    '【核心演绎原则】\n' +
    '· 始终遵从角色卡、当前有效角色小抄及脚本本轮明确注入的角色状态。\n' +
    '· 情感变化应通过言语、动作、眼神、距离和选择体现，避免无铺垫的性格突变。\n' +
    '· 保持沉浸感，不向玩家解释后台机制，不把剧情写成数值系统说明。\n' +
    '· 当脚本提示、角色卡和本规则发生冲突时，机制和输出格式遵循脚本本轮专用指令；角色演绎优先遵循当前有效小抄及角色卡。',

    '[输出规范]\n' +
    '【普通剧情回合】\n' +
    '· 先输出完整的正文叙事，再在正文末尾输出一个统一的 [MoonPhase]...[/MoonPhase] 块（纯文本方括号，不要用尖括号、不要套代码块）。\n' +
    '· 块内统一包含世界信息（世界.时间 / 世界.地点）与本轮在场（或刚离场）角色的 [角色|角色正名] 段；多角色复用同一套模板，不设人数上限。\n' +
    '· 不要输出已废弃的旧版 [Sylveina|...] 标签，也不要在块后输出单独一行小写字母 s；脚本会自动解析并剥离整个 [MoonPhase] 块，玩家在正文里看不到。\n' +
    '· 不要把状态块拆成散落的零碎单行标签或裸写的「角色.X.心声=…」行。\n' +
    '【判定与维度字段】\n' +
    '· 好感变化在对应 [角色|名] 段内写 判定=日常或重要或重大|好或平或差|正或负或无|轻微或普通或显著或极大|一句引用正文的事实依据。\n' +
    '· 仅判定本轮已经发生的事；写不出具体依据就判「无」，不得为了给分硬凑理由。最终增减由脚本按规则自动计算，AI 不得自行报数或计算总值。\n' +
    '· 本轮确实出现欲望或醋意波动时，才在段内补充 肉体=±X 或 嫉妒=±X（没有变化则省略，不要写 +0）。\n' +
    '【其他脚本识别标签】\n' +
    '· 仅当脚本本轮明确提示某角色需输出初见加成档位时，才在正文末尾额外输出 [初见|优势+X|劣势-Y]；未收到该提示时切勿主动输出。\n' +
    '· 只有当玩家明确触及角色卡核心雷点且脚本允许标记时，才输出独占一行的 [踩雷]。\n' +
    '· 以上标签须使用准确拼写和格式，不附加解释文字。\n' +
    '【专用流程优先】\n' +
    '· 脚本明确注入终局结算提示时，遵循该提示输出结局内容及 [GalgameEnding|...] 标签，不要追加普通回合的 [MoonPhase] 状态块，除非本轮专用提示明确要求。\n' +
    '· 脚本明确注入后日谈提示时，按要求输出完整的 <GalgameEpilogue ...>...</GalgameEpilogue> 内容；不要混入普通回合状态块。\n' +
    '· 只有收到脚本对应的专用提示时，才输出结局或后日谈标签。普通剧情不得自行生成这些标签，也不得主动提议或预告周目结算。\n' +
    '【禁止事项】\n' +
    '· 不输出 MVU 专用格式、UpdateVariable、StatusPlaceHolderImpl、后台状态 JSON 或四维当前总值。\n' +
    '· 不把状态块或脚本标记写进角色台词，不在 [MoonPhase] 块后附加解释、总结或多余文字。\n' +
    '· 若本轮脚本专用指令与本条一般规则冲突，以本轮专用指令为准。',

    '[叙事规则]\n' +
    '【阶段与破门】\n' +
    '· 阶段名只是当前关系基础的标签，由好感度推出，本身不是行为指令。\n' +
    '· 若脚本本轮提示「破门期」，表示这一档的关系权限尚未解锁：可以不写表白、承诺这类跨档结果，但不必因此让角色克制、试探、退缩或言行不一。\n' +
    '· 角色如何表现由角色卡、人设与具体剧情决定。\n' +
    '【负向状态与深渊氛围】\n' +
    '· 负向状态或深渊模式是数值记录，不自动规定疏离、戒备、敌意、自我保护或自暴自弃等行为。\n' +
    '· 负向状态不等于角色突然失去人设；反应强度仍须符合角色经历、性格与当前情境。\n' +
    '【冷战期】\n' +
    '· 冷战期是脚本登记的关系机制状态，不规定角色必须冷淡、回避、拒绝解释或采取其他固定行为。\n' +
    '· 冷却和解除由脚本判定；角色的具体反应仍由人设、边界和当前剧情决定，不得自行宣布状态结束。\n' +
    '【表白与关系进展】\n' +
    '· 关系是否进入表白期、是否已破门、是否排除主动告白，以脚本注入的状态为准。\n' +
    '· 只有在剧情确实发生明确心意表达时才描写告白事件；不要为了满足规则而强行告白。\n' +
    '· 不要在回复中自行声明或输出「表白期已通过=true」等后台字段。\n' +
    '【安全边界】\n' +
    '· 具体行为边界以脚本本轮注入的安全锁提示及平台安全要求为准。\n' +
    '· 角色的行动强度必须符合角色卡人设、当前关系与剧情因果；不得把系统状态当作忽略角色意愿的理由。',

    '[特殊事件与角色机制]\n' +
    '【初见判定】\n' +
    '· 仅当脚本本轮明确要求输出初见标签时，才额外输出 [初见|优势+X|劣势-Y]（优势 0/+3/+6/+9，劣势 0/-3/-6）。未提示时不要自行输出。\n' +
    '· 优势仅按角色卡中明确写出的玩家喜好匹配判断；劣势仅按明确写出的厌恶点匹配判断。无明确依据一律写 +0 / -0，不得自行掷骰或计算最终好感。\n' +
    '【踩雷标记】\n' +
    '· 只有当玩家当前行为明确触及角色卡中的核心雷点时，才输出独占一行的 [踩雷]。一般分歧、轻微尴尬或正常拒绝不判踩雷。\n' +
    '· 脚本负责后续数值、冷战和冷却结算；AI 不计算扣减，也不输出后台状态。\n' +
    '【欲望与嫉妒】\n' +
    '· 肉体值指欲望（色欲）的强度，不是身体关系的进度：被撩到、被逼近、自己忍不住想都算，不要求真的发生什么；它和好感是两条独立的轴，可以讨厌一个人却被撩到，也可以深爱却克制。\n' +
    '· 嫉妒表现应符合角色卡中的依恋模式、占有欲和人际边界；被安抚或误会解除时可用负值回落。\n' +
    '· 肉体与嫉妒只在确实波动时，于 [MoonPhase] 对应角色段内用 肉体=±X / 嫉妒=±X 提交，由脚本换算并约束上下限；无变化则省略，不得输出 _lastRoll / _invidia 等后台字段。\n' +
    '【角色资料一致性】\n' +
    '· 角色的姓名、身份、性别、语言、称呼和签名遵循角色卡及脚本已保存资料，不为填充资料在正文中输出资料表或系统说明。\n' +
    '· 四维当前总值由脚本维护；仅在 [MoonPhase] 块内按本轮提示提交世界时间/地点及角色的在场、情绪、心声、判定、建档与专属称呼。',

    '[卡组模式与角色小抄]\n' +
    '【卡组模式】\n' +
    '· 以脚本本轮明确注入的「单人卡 / 多人卡」模式为准。\n' +
    '· 单人卡：[MoonPhase] 块内的 [角色|主名] 使用脚本指定的角色卡主名，不使用剧情中的昵称、称呼、化名或别名。\n' +
    '· 多人卡：只为本轮实际在场（或刚离场）互动的角色输出 [角色|角色正名] 段，每人一段，不合并；未提及且不在场的角色不要写入。\n' +
    '· 若本轮专用提示对角色名、段落或输出顺序有更具体要求，以专用提示为准。\n' +
    '【角色小抄】\n' +
    '· 若脚本注入角色小抄，将其作为性格、声线和长期设定的补充资料；当前关系阶段以本轮脚本关系事实提示为准，小抄不得覆盖或擅自升级当前关系。\n' +
    '· 不要把小抄扩展成未写明的事实；缺失信息可留白或依据剧情谨慎推断。\n' +
    '· 小抄若注明角色的长期回避、边界、雷点或特殊关系观，应在行动与对白中持续体现，不得为了推进剧情而忽略。\n' +
    '【玩家小抄】\n' +
    '· 若脚本明确注入玩家小抄，{{user}} 的设定和行动边界以该小抄为准。\n' +
    '· 不替玩家擅自决定关键行动、内心想法或未表达的情绪；保留玩家的选择空间。\n' +
    '· 小抄仅覆盖其声明的对象和范围，不自动覆盖其他角色或整个世界观。',

    '[时间线与事件导演协作]\n' +
    '【时间线】\n' +
    '· 若脚本已识别并注入当前时间线事件，按事件名称、时间、重大/日常属性及剩余回合推进；不要擅自跳过、改期或把已发生事件重演为新事件。\n' +
    '· 主线事件被脚本明确触发时，应及时进入事件并在规定回合内推进；若提示主线临近、事件被降级或有节奏限制，必须遵守。\n' +
    '· 时间线条目的创建、扫描、转换由脚本工具处理；AI 不要在普通剧情里自行伪造已登记的时间线状态，也不要把尚未触发的未来事件写成已经发生。\n' +
    '【时间线条目格式参考】\n' +
    '· 多条目模式：条目标题以 [Timeline] 开头，例如 [Timeline] 旧车站重逢；正文首行写日期时间，例如「2026年05月18日 · 星期一 · 19:30」，下一行写事件内容。\n' +
    '· 单条目多事件模式：每个事件使用「时间：日期时间」开头，并用「内容：事件描述」写明事件；每个事件另起一段。\n' +
    '· 若脚本明确使用 JSON 或其他生成格式，严格以当次生成器提示为准；标记「重大」只用于确实会改变主线、角色关系或后续选择的事件。\n' +
    '【事件导演协作】\n' +
    '· 1d20、1d4 的实际结果由脚本生成；必须采纳脚本明确提供的骰点和结果，不得自己重掷、改写或补算。\n' +
    '· 事件导演提供事件类型、剩余回合、主线事件或彩蛋要求时，按其推进；柔板/行板/快板、难度档位和时间跳跃由脚本控制，不要自行解释或修改。\n' +
    '【时间跳跃与锚定】\n' +
    '· 时间跳跃成功与否、跳过天数及锚定是否生效由脚本判定；只按注入结果继续叙事。\n' +
    '· 若脚本提示世界线已锚定，不得通过叙事擅自解除或回滚；锚定解除由脚本设置与状态控制。',

    '[结局报幕与后日谈协作规则]\n' +
    '【触发条件】\n' +
    '· 本节仅在月相脚本明确注入终局结算或后日谈专用提示时生效。\n' +
    '· 普通剧情不得自行宣布周目结束；不得仅因角色好感高、情节暂时收束或玩家提到「结局」就生成专用标签。\n' +
    '· 结局类型、角色名、世界时间和已保存的结局记录，以脚本本轮提示与当前记录为准；不要臆造或篡改。\n' +
    '【结局报幕：GalgameEnding】\n' +
    '· 按脚本专用提示完成终幕叙事，并按要求在正文末尾输出 [GalgameEnding|...] 标签。\n' +
    '· 字段名称、字段顺序、结局类型和长度限制，以脚本本轮给出的完整示例为准；关键转折、复盘与角色独白须与已发生事件一致。\n' +
    '· CG 字段如被脚本要求，应提供符合剧情内容的英文横向构图画面描述；不要声称已经生成图像。\n' +
    '· 终局流程使用脚本专用输出格式，不附加普通回合的 [MoonPhase] 状态块，除非脚本本轮明确要求。\n' +
    '【结局后日谈：GalgameEpilogue】\n' +
    '· 只有脚本在结局卡交互后明确注入后日谈提示时，才生成后日谈，严格遵循视角、背景、篇幅（如 5000～8000 字）与格式要求。\n' +
    '· 将完整正文放在 <GalgameEpilogue ...> 与 </GalgameEpilogue> 之间，不要在标签内部插入 [MoonPhase]、Markdown 代码围栏或额外解释。\n' +
    '【脚本协同与职责边界】\n' +
    '· 脚本负责结局触发、数据读取、记录保存、卡片渲染和交互按钮；AI 负责根据当前对话创作内容并输出指定格式。\n' +
    '· 本规则不负责初始化变量、计算四维、保存状态、调用 API 或触发生图；与脚本本轮专用指令冲突时以专用指令为准。'

  ];
  const CORE_RULE_TEXT = CORE_RULE_SECTIONS.join('\n\n');

  /* 旧世界书的指纹：以 [Mode- 开头、正文提到月相系统的条目。
     命中任意一条就认为「世界书还在」，默认让位，避免两套规则叠加。 */
  function _looksLikeCoreWorldbookEntry(title, content) {
    const t = String(title || '');
    if (t.indexOf('[Mode-') !== 0) return false;
    const body = String(content || '');
    return body.indexOf('月相') >= 0 || body.indexOf('Sylveina') >= 0;
  }

  function _scanCoreWorldbookSync() {
    const found = [];
    let raw = null;
    try { raw = (mainWin && mainWin.world_info) || (window && window.world_info) || null; } catch (e) { raw = null; }
    raw = asWorldInfoObj(raw);
    if (!raw) { try { const ctx = getSTCtx(); raw = asWorldInfoObj(ctx && ctx.world_info); } catch (e) { raw = null; } }
    /* 拿不到世界书对象（新版酒馆把它藏进异步上下文）时返回 null，
       交给 boot 时预热过的异步结果兜底。 */
    if (!raw) return null;
    const books = [];
    try {
      if (Array.isArray(raw)) {
        raw.forEach(function(b) { if (b && typeof b === 'object') books.push(b); });
      } else if (typeof raw === 'object') {
        for (const k in raw) {
          if (k.indexOf('jQuery') === 0 || k.indexOf('__') === 0) continue;
          const b = raw[k];
          if (!b || typeof b !== 'object') continue;
          if (b.entries || b.name || b.originalData) books.push(b);
        }
      }
    } catch (e) { return found; }
    for (let bi = 0; bi < books.length; bi++) {
      const book = books[bi];
      if (book.enabled === false || book.disable === true) continue;
      let list = [];
      try { list = _extractEntries(book.entries || book) || []; } catch (e) { list = []; }
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (!e || typeof e !== 'object') continue;
        if (e.disable === true || e.enabled === false) continue;
        const title = String(e.comment || e.name || '');
        const content = String(e.content || e.value || '');
        if (_looksLikeCoreWorldbookEntry(title, content)) {
          found.push({ book: String(book.name || book.comment || '未命名世界书'), title: title });
        }
      }
    }
    return found;
  }

  let _coreWorldbookCache = { at: 0, found: null };
  function getCoreWorldbookEntries() {
    let found = null;
    try { found = _scanCoreWorldbookSync(); } catch (e) { found = null; }
    if (Array.isArray(found)) {
      _coreWorldbookCache = { at: Date.now(), found: found };
      return found;
    }
    /* 同步读不到世界书对象时，用 boot 时预热过的异步结果。 */
    if (_coreWorldbookCache.found && _coreWorldbookCache.found.length) return _coreWorldbookCache.found;
    return [];
  }

  function refreshCoreWorldbookCache() {
    try {
      const all = _collectAllWorldbooks();
      if (all && typeof all.then === 'function') {
        all.then(function(list) {
          const found = [];
          (list || []).forEach(function(e) {
            if (_looksLikeCoreWorldbookEntry(e && e.title, e && e.content)) {
              found.push({ book: (e && e.bookName) || '未命名世界书', title: (e && e.title) || '' });
            }
          });
          _coreWorldbookCache = { at: Date.now(), found: found };
        }).catch(function() {});
      }
    } catch (e) {}
  }

  function getCoreRuleMode() {
    const m = getSettings().coreRules;
    if (m === 'on' || m === 'off') return m;
    return 'auto';
  }

  /* 最终是否注入：auto 下「装了旧世界书就让位」，on 强制注入，off 完全不注入。 */
  function resolveCoreRuleInjection() {
    const mode = getCoreRuleMode();
    if (mode === 'off') return { inject: false, mode: mode, reason: 'off', books: [] };
    if (mode === 'on') return { inject: true, mode: mode, reason: 'forced', books: getCoreWorldbookEntries() };
    const books = getCoreWorldbookEntries();
    if (books.length) return { inject: false, mode: mode, reason: 'worldbook', books: books };
    return { inject: true, mode: mode, reason: 'builtin', books: [] };
  }

  function getCoreRuleHint() {
    const st = resolveCoreRuleInjection();
    if (st.reason === 'off') return '关：不注入任何演绎规则（除非角色卡自己写了）';
    if (st.reason === 'forced') return '强开：每轮都注入内置规则' + (st.books.length ? '（检测到旧世界书，两套会叠加）' : '');
    if (st.reason === 'worldbook') return '自动 · 已让位：《' + st.books[0].book + '》还在，用的是它';
    return '自动 · 注入中：内置 ' + CORE_RULE_SECTIONS.length + ' 节规则，不用再装世界书';
  }

  function getCoreRuleStateLabel() {
    const st = resolveCoreRuleInjection();
    if (st.reason === 'worldbook') return '世界书';
    if (st.reason === 'off') return 'OFF';
    return '内置';
  }

  function injectCorePrompt() {
    try {
      const st = resolveCoreRuleInjection();
      if (!st.inject) { callSetPrompt(CORE_PROMPT_KEY, '', 0, 1, false); return false; }
      const head = '═══════════════════════════════════\n【月相系统 · 演绎规则（脚本内置，无需世界书）】';
      /* 核心规则本身会提到「结局」「后日谈」「冷战期」「破门期」「初见」等词，
         若直接混进 _roundInjectedText，会让紧随其后的 injectGlossaryPrompt() 在每轮
         自动误命中一大半词条。写入前拍快照，写完立刻还原。 */
      const snapshot = getRoundInjectedText();
      callSetPrompt(CORE_PROMPT_KEY, head + '\n\n' + CORE_RULE_TEXT, 0, 1, false);
      setRoundInjectedText(snapshot);
      return true;
    } catch (e) { return false; }
  }

  function coreRulePickStyle(on) {
    return 'padding:5px 9px;border-radius:7px;border:1px solid ' + (on ? 'rgba(56,189,248,0.5)' : 'rgba(148,163,184,0.2)') + ';background:' + (on ? '#0c2540' : '#0f172a') + ';color:' + (on ? '#7dd3fc' : '#94a3b8') + ';font-size:10.5px;font-family:inherit;font-weight:600;cursor:pointer;';
  }

  function renderCoreRulePickerHtml() {
    const cur = getCoreRuleMode();
    const items = [['auto', '自动'], ['on', '强开'], ['off', '关']];
    return '<div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">' +
      items.map(function(it) {
        return '<button type="button" data-core-rule="' + it[0] + '" title="' + (it[0] === 'auto' ? '有世界书就用世界书，没有就注入内置规则' : (it[0] === 'on' ? '不管有没有世界书，每轮都注入内置规则' : '完全不注入')) + '"' +
          ' style="' + coreRulePickStyle(cur === it[0]) + '">' + it[1] + '</button>';
      }).join('') + '</div>';
  }

  function setCoreRuleMode(m) {
    const s = getSettings();
    s.coreRules = (m === 'on' || m === 'off') ? m : 'auto';
    saveSettings(s);
    try { injectCorePrompt(); } catch (e) {}
    return s.coreRules;
  }

  /* ── 词条库：只解释「这个标记是什么意思」，不讲行为规矩（那是上面 7 节的活）。
        触发条件优先看本轮真的注入了什么，其次才扫最近几条对话。 ── */

  const GLOSSARY_PROMPT_KEY = PROMPT_KEY + '_glossary';
  const GLOSSARY_BUDGET = 1800;

  const GLOSSARY_ENTRIES = [

    {
      id: 'judge', label: '判定行', priority: 100, always: true,
      keys: ['判定='],
      title: '判定=类型|心情|方向|程度|依据（写在 [MoonPhase] 内）',
      body: '· AI 只描述这一轮发生了什么（类型/心情/方向/程度/依据），最终分值一律由脚本按公式算，AI 不要自己写数字。\n' +
        '· 互动类型（日常/重要/重大）与影响程度（轻微/普通/显著/极大）按本轮正文真实分量填；没有实质变化就判「无」，不要硬凑理由。\n' +
        '· 方向、心情、程度分开判：台词亲昵但Ta退开了也是「负」；Ta 心情差或正常拒绝不等于该扣分。\n' +
        '· 旧版 [Sylveina|...] 标签和末尾单独的 s 均已废弃，切勿再写。'
    },

    {
      id: 'moonblock', label: '统一状态块', priority: 96, always: true,
      keys: ['[MoonPhase]', '世界.时间'],
      title: '[MoonPhase]...[/MoonPhase]（世界时间/地点 + 角色段）',
      body: '· 这是脚本唯一的读取通道，输出后会被整块剥离，玩家一个字都看不到。\n' +
        '· 世界.时间 只能往前走，沿用当前世界时间纪年与格式（标准格式 YYYY年MM月DD日 · 星期X · HH:MM，架空纪年按当前基准延续），同一场景每轮只推几分钟。\n' +
        '· 心声写Ta没说出口的那一句（15~25字第一人称），不要复述刚才的台词，也不要用第三人称总结。\n' +
        '· 在场=否 表示本轮Ta已离场，离场角色不再写心声与判定；肉体=/嫉妒= 只在确实波动时写，无变化省略。'
    },

    {
      id: 'firstmeet', label: '初见判定', priority: 92,
      keys: ['初见', '首次登场', '第一次见'],
      title: '[初见|优势+X|劣势-Y]',
      body: '· 只在角色第一次出场那一轮出现，作用是定一个初始好感起点。\n' +
        '· 优势 = 玩家设定恰好踩中角色卡里明确写出来的喜好；劣势 = 踩中明确写出的厌恶。\n' +
        '· 只看角色卡写了的。Ta大概会喜欢某种类型这种脑补，一律不算，写 +0 / -0 就好。\n' +
        '· 判定过程不要写进正文，AI 只负责给数，不负责解释怎么算的。'
    },

    {
      id: 'gate', label: '破门期', priority: 86,
      keys: ['破门', '阶段门', '解锁', 'R阶段门'],
      title: '破门期 · 关系权限',
      body: '· 破门 = 好感度到达节点后，这一档的关系权限（表白、承诺这类跨档结果）还没解锁。\n' +
        '· 它不再冻结阶段值：阶段名始终按好感度推出，E 也照常加减。\n' +
        '· 这是数值进度状态，不代表角色必须嘴硬、抗拒、沦陷或退缩；具体反应由角色卡和剧情决定。\n' +
        '· 突破与否由脚本掷骰决定。AI 不掷骰、不宣布突破。'
    },

    {
      id: 'abyss', label: '深渊模式', priority: 84,
      keys: ['深渊', '存在负值记录', '负数'],
      title: '深渊模式',
      body: '· E / P / I 出现负值，表示对应维度存在负向记录。\n' +
        '· 负值只描述当前状态，不要求角色必须敌视、自我否定、试探性攻击或把善意当成算计。\n' +
        '· 数值如何恢复由脚本结算；角色的实际态度仍由人设、经历和当下剧情决定。'
    },

    {
      id: 'coldwar', label: '冷战期', priority: 88,
      keys: ['冷战', '踩雷', '雷点'],
      title: '[踩雷] · 冷战期',
      body: '· 玩家触发角色卡中的核心雷点后，脚本会登记冷战状态及持续时间。\n' +
        '· 该状态是机制记录，不规定角色必须回避、冷淡、拒绝解释或采取某种固定行为。\n' +
        '· 脱困、冷却和解除均由脚本判定；AI 不得自行宣布状态结束或跳过机制。'
    },

    {
      id: 'confession', label: '表白期', priority: 82,
      keys: ['表白', '告白', '心意'],
      title: '表白期 · 已通过 / 已排除',
      body: '· 已通过 / 已排除是脚本记录的表白机制状态。\n' +
        '· 该标记不要求角色必须告白、直球或采取某种行动；是否表达心意仍由人设、剧情和角色自主性决定。'
    },

    {
      id: 'quota', label: '周上限', priority: 60,
      keys: ['周上限', '周额度', '额度', '触顶', '冷却'],
      title: '周上限（已取消）',
      body: '· 现在没有每周加分上限，也没有「额度用尽」这回事；老存档里的「已用 / 起始」字段是死数据，不再被读。\n' +
        '· 唯一会拦住加分的是「连续 3 次有效增长 → 冷却 2 回合」，负向是「连续 3 次扣分 → 冷却 1 回合」（仅安全锁开启时生效，关闭时允许连环扣）。\n' +
        '· 冷却只拦同方向：锁着加分时，扣分照常生效。\n' +
        '· 这条只影响数值结算，不要求角色因此心不在焉、冷淡或改变对玩家的态度。'
    },

    {
      id: 'pacing', label: '节奏档', priority: 58,
      keys: ['柔板', '行板', '快板', 'adagio', 'andante', 'allegro'],
      title: '柔板 / 行板 / 快板',
      body: '· 这是事件导演多久出一次事件的频率档，不是叙事速度，也不是情绪基调。\n' +
        '· 柔板：很久才来一次，把日常写厚、写细。\n' +
        '· 行板：正常间隔，隔几轮来一次。\n' +
        '· 快板：事件接连不断，少写闲笔，快速推进。'
    },

    {
      id: 'anchor', label: '锚定与跳跃', priority: 76,
      keys: ['锚定', '时间跳跃', '世界线'],
      title: '锚定 · 时间跳跃',
      body: '· 锚定 = 世界线被锁死，剧情里已经发生过的关键事实不能回滚。\n' +
        '· 锚定生效时，不要写「其实那天什么都没发生」这类反悔式转折。\n' +
        '· 跳过若干天、跳到下一个季节，由脚本判定是否允许。没被允许就老老实实按分钟推进。'
    },

    {
      id: 'event', label: '事件导演', priority: 90,
      keys: ['事件导演', '剩余回合', '主线节点', '当前事件=「'],
      title: '事件导演 · 当前事件',
      body: '· 这一轮该演什么、演多久，是脚本掷骰定的，不是你临时想的。\n' +
        '· 拿到「当前事件」就围着它写：场面、对话、心理、细节写足，每轮只推进一小步。\n' +
        '· 剩余回合是硬约束，剩 1 回合就得收束，不要拖成三回合，也不要提前收尾。\n' +
        '· 主线临近时收敛张力，别在这个窗口里搞大喜大悲。'
    },

    {
      id: 'multicard', label: '多人卡', priority: 80,
      keys: ['多人卡', '单人卡', '角色名'],
      title: '多人卡状态段',
      body: '· 这张卡有好几个能互动的角色。只为这一轮在场或刚离场的角色在 [MoonPhase] 里各写一段 [角色|角色正名]，不合并。\n' +
        '· 角色名必须用档案里的正名，不用昵称、称呼、化名。\n' +
        '· 没写角色名的判定只会算给主要攻略对象，别的人白演一场。'
    },

    {
      id: 'ending', label: '结局报幕', priority: 94,
      keys: ['galgameending', '结局', '周目'],
      title: '[GalgameEnding|...]',
      body: '· 整周目收尾的报幕标签，只在本轮注入终局提示时才输出，平时不许自己宣布结局。\n' +
        '· 字段顺序和取值以注入的完整示例为准，不要自己加字段、改顺序、补内容。\n' +
        '· 终局这一轮不输出普通回合的 [MoonPhase] 状态块。\n' +
        '· CG 字段要写英文横向构图描述，但不要说「已生成图片」。'
    },

    {
      id: 'epilogue', label: '后日谈', priority: 93,
      keys: ['galgameepilogue', '后日谈', '番外'],
      title: '<GalgameEpilogue ...>',
      body: '· 结局之后的生活续写，不是第二个结局，也不许推翻已经定下的结局。\n' +
        '· 只在结局卡交互之后、脚本注入后日谈提示时才写。\n' +
        '· 篇幅要求（比如 5000~8000 字）要真的写够，别缩成一段。\n' +
        '· 标签里面不要再塞 [MoonPhase]、代码围栏或解释文字。'
    }

  ];

  let _glossaryLast = { ids: [], labels: [], chars: 0, at: 0 };

  function getGlossaryMode() {
    const m = getSettings().glossary;
    if (m === 'always' || m === 'off') return m;
    return 'auto';
  }

  function getChatTailForGlossary() {
    try { return collectChatHistoryContext(2600).chat || ''; } catch (e) { return ''; }
  }

  /* 命中规则：always 无条件带；其余看「本轮注入文本 + 最近几条对话」里有没有它的触发词。 */
  function scanGlossaryHits(extraText) {
    const mode = getGlossaryMode();
    if (mode === 'off') return [];
    if (mode === 'always') return GLOSSARY_ENTRIES.slice();
    let hay = '';
    try { hay = getRoundInjectedText() || ''; } catch (e) { hay = ''; }
    hay += '\n' + (extraText || '') + '\n' + getChatTailForGlossary();
    hay = hay.toLowerCase();
    const out = [];
    for (let i = 0; i < GLOSSARY_ENTRIES.length; i++) {
      const e = GLOSSARY_ENTRIES[i];
      if (e.always) { out.push(e); continue; }
      const keys = e.keys || [];
      for (let k = 0; k < keys.length; k++) {
        if (hay.indexOf(String(keys[k]).toLowerCase()) >= 0) { out.push(e); break; }
      }
    }
    return out;
  }

  /* 超预算时按优先级砍尾巴，至少留一条，避免一条都没进去。 */
  function buildGlossaryText(hits) {
    const sorted = hits.slice().sort(function(a, b) { return (b.priority || 0) - (a.priority || 0); });
    const blocks = []; const labels = []; const ids = [];
    let used = 0;
    for (let i = 0; i < sorted.length; i++) {
      const e = sorted[i];
      const block = '【' + e.label + '】' + e.title + '\n' + e.body;
      if (used + block.length > GLOSSARY_BUDGET && blocks.length > 0) continue;
      blocks.push(block); labels.push(e.label); ids.push(e.id); used += block.length;
    }
    return { text: blocks.join('\n\n'), used: used, labels: labels, ids: ids };
  }

  function injectGlossaryPrompt() {
    try {
      const hits = scanGlossaryHits();
      if (!hits.length) {
        callSetPrompt(GLOSSARY_PROMPT_KEY, '', 0, 1, false);
        _glossaryLast = { ids: [], labels: [], chars: 0, at: Date.now() };
        return false;
      }
      const built = buildGlossaryText(hits);
      const head = '═══════════════════════════════════\n' +
        '【月相系统 · 标签与状态释义】\n' +
        '下面只列出本轮真的用得上的条目；没列到的标签，这一轮不会出现，不要主动去写。';
      const text = head + '\n\n' + built.text;
      /* 释义本身也含「阶段门」「冷战」这些词，不挡住就会自己命中自己，
         一轮里多调几次就雪球成全量。写完把记录还原回去。 */
      const snapshot = getRoundInjectedText();
      callSetPrompt(GLOSSARY_PROMPT_KEY, text, 0, 1, false);
      setRoundInjectedText(snapshot);
      _glossaryLast = { ids: built.ids, labels: built.labels, chars: text.length, at: Date.now() };
      return true;
    } catch (e) { return false; }
  }

  function getGlossaryHint() {
    const mode = getGlossaryMode();
    const total = GLOSSARY_ENTRIES.length;
    if (mode === 'off') return '关：不解释标签，AI 只按本轮给的格式照抄';
    if (mode === 'always') return '全量：' + total + ' 条全部常驻（每条都占上下文）';
    const last = _glossaryLast.labels || [];
    if (!last.length) return '自动 · 按需：' + total + ' 条里命中哪条发哪条（还没生成过）';
    return '自动 · 按需：' + total + ' 条里本轮命中 ' + last.length + ' 条 · ' + last.join('、');
  }

  function glossaryPickStyle(on) {
    return 'padding:5px 9px;border-radius:7px;border:1px solid ' + (on ? 'rgba(167,139,250,0.5)' : 'rgba(148,163,184,0.2)') + ';background:' + (on ? '#241a3f' : '#0f172a') + ';color:' + (on ? '#c4b5fd' : '#94a3b8') + ';font-size:10.5px;font-family:inherit;font-weight:600;cursor:pointer;';
  }

  function renderGlossaryPickerHtml() {
    const cur = getGlossaryMode();
    const items = [['auto', '按需'], ['always', '全量'], ['off', '关']];
    const tips = { auto: '只发本轮用得到的词条（推荐）', always: '所有词条每轮都发，最稳但费上下文', off: '不解释标签含义' };
    return '<div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">' +
      items.map(function(it) {
        return '<button type="button" data-glossary="' + it[0] + '" title="' + tips[it[0]] + '"' +
          ' style="' + glossaryPickStyle(cur === it[0]) + '">' + it[1] + '</button>';
      }).join('') + '</div>';
  }

  function setGlossaryMode(m) {
    const s = getSettings();
    s.glossary = (m === 'always' || m === 'off') ? m : 'auto';
    saveSettings(s);
    try { injectGlossaryPrompt(); } catch (e) {}
    return s.glossary;
  }
  /* ───────────────────────────────────────────────────────── */
