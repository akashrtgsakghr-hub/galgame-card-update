/* A0d-auto-wb.js —— 开局自动建档：三段式「分类 → 认人 → 建档」

   为什么废掉原来的注入式：
     以前是往正文 prompt 里塞一段建档指令，让正在写剧情的主 API 顺手在末尾
     输出「建档=」行。实测两个死结 ——
       ① 主 API 的主任务是写剧情，建档指令只是尾巴上的一段，经常整段被无视；
       ② 多人卡一回合要输出四五个人的档案，输出到第三个人就被截断。
     玩家看到的现象就是「自动建档一直失败，角色表一直空着」。

   现在改成脚本自己主导，分三次问模型，每次只问一件事：

     第一步 · 分类：把世界书 / 角色卡里认出来的人分成 重要 / 次要 / NPC
     第二步 · 认人：从「重要 + 次要」里挑出「和玩家早就认识、有牵连」的人
     第三步 · 建档：只给这批认识的人打分（分批，一批 4 个）

   三条口径（用户定的）：
     · NPC 不建档；
     · 和玩家不认识的人直接 0 分（建档但 0 值，绝不凭空变成熟人）；
     · 每次开新对话都重判一遍 —— 状态存在 chat 级 KV，换聊天自然清空。

   为什么中间要落盘：三个阶段各自可能要几秒到十几秒，中途失败（模型抽风、
   玩家切聊天）时把已完成的阶段写回 chat 级 KV，下次打开能接着跑，不用从第一步重来。 */

  const AUTO_WB_KEY = 'moon_auto_wb_v2';
  /* 「这条聊天已经交给三段式接管」的标记。
     不加这个标记的话，所有空表聊天都会被新流程截走 —— 包括玩家自己点「开局适配」、
     或者中途新登场角色那些场景，反而把原来能用的路堵死了。
     只在 chat-open 时打标，换聊天重新判断。 */
  const AUTO_WB_ARMED_KEY = 'moon_auto_wb_armed_v1';
  const AUTO_WB_MAX_TRIES = 3;          // 连开三次都没跑通就不再自动重试，免得每次开聊天都卡一下
  const AUTO_WB_MAX_CANDIDATES = 40;    // 世界书几百条时只送前 40 个，先按条目分数排序
  const AUTO_WB_BATCH = 4;              // 和手动建档保持一致：一批 4 个，多了输出会被截断
  const AUTO_WB_AI_TIMEOUT = 90000;     // 单次后台调用上限，卡住就放弃这次（不会永远转圈）

  /* 内存锁：chat-open 和「首条回复后」两处都会触发，不能同时跑两条链 */
  let autoWbRunning = false;

  /* ── 状态（chat 级） ─────────────────────────────────────────────
     stage: '' 未开始 / classify / relation / profile / done
     tried: 失败次数，超过 AUTO_WB_MAX_TRIES 就停手
     names: 第一阶段认出来的全部候选
     keep:  重要 + 次要
     known: 和玩家有牵连的人
     skipped: NPC 名单（只为日志与后续排查，不建档） */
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

  /* 这个聊天还有没有真档案（全是骨架 = 等于空表） */
  function autoWbTableHasReal() {
    try {
      const d = readMvuLatest();
      const chars = (d && d.stat_data && d.stat_data.角色) || {};
      const keys = Object.keys(chars);
      for (let i = 0; i < keys.length; i++) {
        const c = chars[keys[i]];
        if (c && !isCharSkeleton(c)) return true;
      }
    } catch (e) {}
    return false;
  }

  /* 新流程该不该接管：只在「开局、还没建档」时接管。
     已经玩起来的聊天交给原有的增量机制（只补新出场的人），
     否则重跑会把玩家玩了半天的好感度覆盖回开局值。 */
  function autoWbShouldHandle() {
    try {
      if (getSettings().autoBootstrap === false) return false;
      if (autoWbRunning) return false;
      if (!isAutoWbArmed()) return false;
      const st = readAutoWbState();
      if (st.stage === 'done') return false;
      if (st.tried >= AUTO_WB_MAX_TRIES) return false;
      if (autoWbTableHasReal()) return false;
      return true;
    } catch (e) { return false; }
  }

  /* 注入式建档要不要让路：
     新流程正在跑、或者马上就要跑的时候，不能再往正文 prompt 里塞旧的建档指令 ——
     两边同时向模型要档案，主 API 会既写正文又写 建档=，输出比原来更乱。 */
  function autoWbBlockingInject() {
    if (autoWbRunning) return true;
    if (!isAutoWbArmed()) return false;
    return autoWbShouldHandle();
  }

  /* ── 候选名单：世界书认人 + 单人卡卡名 + 开场白里点名的人 ───────── */
  function autoWbCollectCandidates() {
    const out = [];
    const seen = {};
    const push = function (name, keys, source, score) {
      const n = String(name || '').trim();
      if (!n || seen[n]) return;
      if (isPlaceholderCharName(n)) return;
      /* 「旧城区地图」「火影人物」这类标题在 comment 里也长得像 2~6 字的人名，
         但它们进候选只会让第一步的分类白跑一趟。这里先用同一张非人物词表拦一道。 */
      try {
        if (typeof WB_NON_CHAR_TITLE_RE !== 'undefined' && WB_NON_CHAR_TITLE_RE.test(n)) return;
      } catch (e) {}
      try { if (typeof isMoonCharBlocked === 'function' && isMoonCharBlocked(n)) return; } catch (e) {}
      seen[n] = true;
      out.push({ name: n, keys: (keys || []).slice(0, 4), source: source || '' , score: Number(score) || 0 });
    };

    /* ① 世界书候选（A0c 里那套「只读标题和关键词」的认人，已经排过序） */
    try {
      if (typeof wbCharacterCandidates === 'function') {
        const list = wbCharacterCandidates() || [];
        list.forEach(function (c) {
          if (c && c.name) push(c.name, c.keys, (c.books || []).join('/'), c.score);
        });
      }
    } catch (e) {}

    /* ② 单人卡：卡名就是角色名。多人卡的卡名通常是剧本名，不能当人 */
    try {
      if (getCardMode() !== 'multi') {
        const cn = getAutoBootstrapCardName();
        if (cn) push(cn, [cn], '角色卡', 999);
      }
    } catch (e) {}

    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, AUTO_WB_MAX_CANDIDATES);
  }

  /* ── 调主模型（后台静默，不占公屏） ─────────────────────────── */
  function autoWbWithTimeout(promise, ms) {
    return new Promise(function (resolve) {
      let done = false;
      const timer = setTimeout(function () {
        if (done) return;
        done = true;
        resolve('');
      }, ms || AUTO_WB_AI_TIMEOUT);
      Promise.resolve(promise).then(function (v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      }).catch(function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve('');
      });
    });
  }

  async function autoWbAsk(sys, user) {
    let raw = '';
    try {
      const r = await autoWbWithTimeout(callOpeningModel('main', sys, user), AUTO_WB_AI_TIMEOUT);
      raw = (typeof r === 'string') ? r : String((r && (r.content || r.text)) || '');
    } catch (e) { raw = ''; }
    return String(raw || '').trim();
  }

  /* 模型偶尔会在 JSON 前后加一句「好的，以下是…」，这里宽松地抓数组 */
  function autoWbParseArray(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;
    let body = text;
    const fence = body.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) body = fence[1].trim();
    const tryParse = function (s) {
      try { const v = JSON.parse(s); return Array.isArray(v) ? v : (Array.isArray(v && v.list) ? v.list : null); }
      catch (e) { return null; }
    };
    let arr = tryParse(body);
    if (arr) return arr;
    const m = body.match(/\[[\s\S]*\]/);
    if (m) arr = tryParse(m[0]);
    return arr || null;
  }

  /* ── 第一步：重要 / 次要 / NPC ───────────────────────────────
     只给「名字 + 关键词 + 条目来源」，不给全文 —— 分类不需要正文，
     几百条世界书全塞进去反而会让模型开始编。 */
  async function autoWbClassify(cands) {
    const roster = cands.map(function (c, i) {
      const kw = c.keys.length ? '（关键词：' + c.keys.join('、') + '）' : '';
      const src = c.source ? '［' + c.source + '］' : '';
      return (i + 1) + '. ' + c.name + src + kw;
    }).join('\n');

    const SYS = '你是剧本人物分级员。只做分级，不评价、不编造名单外的人。';
    const USER = '下面是一张角色卡 / 已激活世界书里认出来的人物清单：\n\n' + roster
      + '\n\n请把每个人分成三级：\n'
      + '· 重要：剧情核心或感情线主角，会反复出场，和玩家有实质互动；\n'
      + '· 次要：有正式名字、会出场，但戏份有限；\n'
      + '· NPC：路人、群演、只被口头提及、背景板，或者是把组织 / 地点 / 物品误认成了人名。\n\n'
      + '规则：\n'
      + '1) 拿不准的一律放「次要」，不要放「重要」；\n'
      + '2) 名单外的名字不要新增；\n'
      + '3) 名单里每个名字都必须出现一次，不许漏。\n\n'
      + '只输出 JSON 数组，不要任何解释：\n'
      + '[{"名字":"","级别":"重要|次要|NPC"}]';

    const raw = await autoWbAsk(SYS, USER);
    const arr = autoWbParseArray(raw);
    if (!arr) return null;

    const picked = [];
    const skipped = [];
    const byName = {};
    cands.forEach(function (c) { byName[c.name] = c; });
    arr.forEach(function (it) {
      const nm = String((it && (it.名字 || it.name)) || '').trim();
      if (!nm || !byName[nm]) return;
      const lv = String(it.级别 || it.level || '').trim();
      if (/NPC/i.test(lv)) { skipped.push(nm); return; }
      picked.push({ name: nm, keys: byName[nm].keys, tier: /重要/.test(lv) ? '主要' : '次要' });
    });
    /* 模型漏掉的人：按「次要」收下（宁可多建一个，也别让玩家找不到人） */
    cands.forEach(function (c) {
      if (skipped.indexOf(c.name) >= 0) return;
      if (picked.some(function (p) { return p.name === c.name; })) return;
      picked.push({ name: c.name, keys: c.keys, tier: '次要' });
    });
    return { picked: picked, skipped: skipped };
  }

  /* ── 第二步：谁和玩家早就认识 / 有牵连 ─────────────────────────
     这一步是整个流程的关键闸门。以前开局把两个陌生人判成好感 30、阶段 3，
     就是因为没人先问「他们到底认不认识」。这里先问，答「不认识」的一律 0 分。 */
  async function autoWbJudgeKnown(picked) {
    const d = (typeof moonPlayerDossier === 'function') ? moonPlayerDossier() : {};
    const persona = String(d.personaMerged || '').slice(0, 1600);
    const cardBlurb = [d.cardName ? '【角色卡】' + d.cardName : '', String(d.cardDesc || '').slice(0, 600),
      d.scenario ? '【场景】' + String(d.scenario).slice(0, 400) : '',
      d.opening ? '【开场白】' + String(d.opening).slice(0, 600) : ''].filter(Boolean).join('\n');

    const roster = picked.map(function (p, i) {
      const lore = (typeof wbLoreForName === 'function') ? String(wbLoreForName(p.name, p.keys) || '').slice(0, 420) : '';
      return '◆ ' + p.name + '（' + p.tier + '）\n' + (lore ? lore : '（世界书里没有这个人的独立条目）');
    }).join('\n\n');

    const SYS = '你是关系核查员。只判断「玩家在此之前认不认识这个人」，不打分、不评价性格、不写剧情。';
    const USER = '【玩家的人设】（最高优先级，人设里写过的旧情就是事实）\n' + (persona || '(玩家没有填写人设)')
      + '\n\n' + (cardBlurb || '(无角色卡信息)')
      + '\n\n【待核查人物】\n' + roster
      + '\n\n判断标准：\n'
      + '· 算认识：亲属、青梅竹马、恋人夫妻、同学同事、邻居、师徒、旧识、仇敌 —— 或者人设 / 角色卡 / 开场白里明确写过两人有过来往；\n'
      + '· 不算认识：只是同处一个世界、只是听说过对方、只是初次见面、设定里有名分但两人还没真正见过面。\n'
      + '· 宁可判「不认识」，也不要脑补旧交。\n\n'
      + '每个人都要出现在结果里。只输出 JSON 数组：\n'
      + '[{"名字":"","认识":true,"依据":"引用原文一句；没有就留空"}]';

    const raw = await autoWbAsk(SYS, USER);
    const arr = autoWbParseArray(raw);
    const known = [];
    const unknown = [];
    const byName = {};
    (arr || []).forEach(function (it) {
      const nm = String((it && (it.名字 || it.name)) || '').trim();
      if (!nm) return;
      const yes = it.认识 === true || it.认识 === 'true' || it.known === true;
      byName[nm] = { yes: yes, why: String(it.依据 || it.理由 || '').slice(0, 60) };
    });
    picked.forEach(function (p) {
      const hit = byName[p.name];
      if (hit && hit.yes) known.push({ name: p.name, keys: p.keys, tier: p.tier, why: hit.why });
      else unknown.push({ name: p.name, keys: p.keys, tier: p.tier });
    });
    /* 一句 JSON 都没解析出来：这次不算数，交给上层按失败重试 */
    if (!arr) return null;
    return { known: known, unknown: unknown };
  }

  /* ── 第三步：给认识的人建档 ────────────────────────────────────
     复用手动建档那套核验提示词（moonJudgeCharsBatch），把第二步的「认识依据」
     当关系摘要喂进去 —— 这样模型不会又退回「只看开场白」。 */
  async function autoWbProfile(known) {
    const brief = known.map(function (k) { return '· ' + k.name + (k.why ? '：' + k.why : '：玩家此前就认识 Ta'); }).join('\n');
    const map = {};
    for (let i = 0; i < known.length; i += AUTO_WB_BATCH) {
      const batch = known.slice(i, i + AUTO_WB_BATCH);
      let part = {};
      try {
        part = await autoWbWithTimeout(
          moonJudgeCharsBatch(batch.map(function (b) { return { name: b.name, keys: b.keys }; }), brief),
          AUTO_WB_AI_TIMEOUT
        );
      } catch (e) { part = {}; }
      if (part && typeof part === 'object') {
        Object.keys(part).forEach(function (k) { map[k] = part[k]; });
      }
    }
    return map;
  }

  /* ── 主入口 ───────────────────────────────────────────────────
     任何一步失败都只记一次 tried，不清空已完成阶段；
     下次打开聊天会从失败的阶段接着跑。 */
  async function runAutoWorldbookBootstrap(reason) {
    if (autoWbRunning) return false;
    if (getSettings().autoBootstrap === false) return false;
    /* chat-open 是授权入口：打开聊天就把这条聊天交给三段式 */
    if (reason === 'chat-open') armAutoWb();
    if (!isAutoWbArmed()) return false;
    if (autoWbTableHasReal()) return false;

    let st = readAutoWbState();
    if (st.stage === 'done') return false;
    if (st.tried >= AUTO_WB_MAX_TRIES) return false;

    autoWbRunning = true;
    try {
      /* ── 第一步：拉名单 + 分类 ── */
      let picked = [];
      let skipped = [];
      if (st.stage === 'relation' || st.stage === 'profile') {
        /* 上次已经过完分类，直接从落盘的状态续跑 */
        picked = st.keep.map(function (n) { return { name: n, keys: [n], tier: '次要' }; });
        skipped = st.skipped;
      } else {
        const cands = autoWbCollectCandidates();
        if (!cands.length) {
          /* 世界书是异步加载的：chat-open 那一瞬间可能还没就绪。
             这里不能直接判「done」，否则这条聊天就永远不再自动建档了。
             记一次失败，下次（首条回复后）再试；连试三次都不行才算放弃。 */
          const nt = st.tried + 1;
          writeAutoWbState({
            tried: nt,
            note: '没认出人物（世界书可能还没加载完）',
            stage: nt >= AUTO_WB_MAX_TRIES ? 'done' : ''
          });
          try { console.log('[月相] 自动建档：没认出人物，第 ' + nt + ' 次'); } catch (e) {}
          return false;
        }
        try { toast('正在读取世界书人物（' + cands.length + ' 个）…', 'info'); } catch (e) {}
        writeAutoWbState({ stage: 'classify', names: cands.map(function (c) { return c.name; }) });

        const cls = await autoWbClassify(cands);
        if (!cls || !cls.picked.length) {
          writeAutoWbState({ tried: st.tried + 1, note: '分类步骤没有返回可解析的结果' });
          try { console.log('[月相] 自动建档：分类失败，第 ' + (st.tried + 1) + ' 次'); } catch (e) {}
          return false;
        }
        picked = cls.picked;
        skipped = cls.skipped;
        writeAutoWbState({
          stage: 'relation',
          keep: picked.map(function (p) { return p.name; }),
          skipped: skipped
        });
        try { console.log('[月相] 自动建档 · 分类完成：重要/次要 ' + picked.length + ' 人，NPC ' + skipped.length + ' 人'); } catch (e) {}
      }

      if (!picked.length) {
        writeAutoWbState({ stage: 'done', note: '全部是 NPC，不建档' });
        return false;
      }

      /* ── 第二步：谁和玩家认识 ── */
      st = readAutoWbState();
      let known = [];
      let unknown = [];
      if (st.stage === 'profile') {
        known = st.known.map(function (n) { return { name: n, keys: [n], tier: '次要', why: '' }; });
      } else {
        const rel = await autoWbJudgeKnown(picked);
        if (!rel) {
          writeAutoWbState({ tried: st.tried + 1, note: '认人步骤没有返回可解析的结果' });
          try { console.log('[月相] 自动建档：认人失败，第 ' + (st.tried + 1) + ' 次'); } catch (e) {}
          return false;
        }
        known = rel.known;
        unknown = rel.unknown;
        writeAutoWbState({
          stage: 'profile',
          known: known.map(function (k) { return k.name; })
        });
        try { console.log('[月相] 自动建档 · 认人完成：认识 ' + known.length + ' 人，不认识 ' + unknown.length + ' 人'); } catch (e) {}
      }

      /* ── 第三步：建档 ──
         认识的走 AI 判定；不认识的按 0 分建一份（人存在，但不给任何分数），
         这样面板里看得到「这个人我其实不认识」，也不会被后面某轮凭空抬成熟人。 */
      let scores = {};
      if (known.length) {
        try { toast('正在为 ' + known.length + ' 位旧识建档…', 'info'); } catch (e) {}
        scores = await autoWbProfile(known);
      }

      const list = [];
      known.forEach(function (k) {
        const ai = scores[k.name] || null;
        const E = ai ? clampAffection(ai.E) : 0;
        const P = ai ? Math.max(0, Math.min(100, Number(ai.B) || 0)) : 0;
        list.push({
          名字: k.name,
          重要度: k.tier || '次要',
          好感度: E,
          肉体值: P,
          阶段值: getRStageFromE(E).r,
          嫉妒值: 0,
          已有关系: true,
          共处时长: (ai && ai.past) || '',
          关系: (ai && ai.rel) || '',
          情绪: '😐',
          心声: (ai && ai.why) ? String(ai.why).slice(0, 30) : (k.why ? String(k.why).slice(0, 30) : '以前就认识。')
        });
      });
      unknown.forEach(function (u) {
        list.push({
          名字: u.name,
          重要度: u.tier || '次要',
          好感度: 0,
          肉体值: 0,
          阶段值: getRStageFromE(0).r,
          嫉妒值: 0,
          已有关系: false,
          共处时长: '',
          关系: '陌生',
          情绪: '😐',
          心声: '还没打过交道。'
        });
      });

      /* 只写表里还没有的人：已经存在的档案一律不碰（防止重跑覆盖玩家的进度） */
      let chars = {};
      try {
        const d = readMvuLatest();
        chars = (d && d.stat_data && d.stat_data.角色) || {};
      } catch (e) { chars = {}; }
      const fresh = list.filter(function (it) {
        const c = chars[it.名字];
        return !c || isCharSkeleton(c);
      });

      if (fresh.length) {
        await applyMultiCardAdaptiveOpening(fresh);
        /* 落盘可能被拒（权限、并发写、MVU 变量没初始化）。
           没写进去就不能记 done，否则这个聊天再也不会自动重试 —— 玩家看到的就是
           「提示建档完成，但面板里一个角色都没有」。 */
        let after = {};
        try {
          const d2 = readMvuLatest();
          after = (d2 && d2.stat_data && d2.stat_data.角色) || {};
        } catch (e) { after = {}; }
        const written = fresh.filter(function (f) {
          const c = after[f.名字];
          return !!c && !isCharSkeleton(c);
        }).length;
        if (!written) {
          writeAutoWbState({ tried: readAutoWbState().tried + 1, note: '档案写入失败，下次重试' });
          try { console.log('[月相] 自动建档：档案没写进状态，等下次重试'); } catch (e) {}
          return false;
        }
        try { console.log('[月相] 自动建档完成：' + fresh.map(function (f) { return f.名字 + ' ' + f.好感度; }).join('、')); } catch (e) {}
      }

      writeAutoWbState({ stage: 'done', note: '建档完成：' + fresh.length + ' 人，NPC ' + skipped.length + ' 人跳过' });
      try { clearBootstrapPending(); } catch (e) {}
      return fresh.length > 0;
    } catch (e) {
      try { writeAutoWbState({ tried: readAutoWbState().tried + 1, note: String((e && e.message) || e) }); } catch (e2) {}
      try { console.log('[月相] 自动建档异常：', e); } catch (e2) {}
      return false;
    } finally {
      autoWbRunning = false;
    }
  }

  /* 让面板 / 控制台能手动重跑（调试用） */
  function resetAutoWorldbookBootstrap() {
    try { writeChatFeatureValue(AUTO_WB_KEY, { stage: '', tried: 0, names: [], keep: [], known: [], skipped: [], at: Date.now(), note: '' }); } catch (e) {}
    try { clearBootstrapPending(); } catch (e) {}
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
