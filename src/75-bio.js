  function onMessageDeletedOrSwiped() {
    const scope = captureMoonChat();
    if (!isMoonChatCurrent(scope)) return;
    /* 楼层被删 / 被 swipe：把上一轮已发的分退回去，否则滑两下就能刷满。
       只在「被删的楼层 >= 上次结算楼层」时回滚 —— 删一条很早的楼不该动当前数值。 */
    try {
      const st = readMvuLatest();
      const msg = getLatestAiMessage && getLatestAiMessage();
      const idx = msg ? Number(msg.idx) : -1;
      if (st && st.stat_data && typeof judgeRollbackAll === 'function' && judgeRollbackAll(st.stat_data, idx)) {
        writeMvuLatest(st.stat_data).then(function() { try { refreshPanel(); } catch (e) {} });
      }
    } catch (e) {}
    // swipe/删除后，酒馆可能在同一个楼层索引写入新回复；清掉旧同步楼层标记，让新版本重新摄入。
    try {
      const state = readMvuLatest();
      const chars = state && state.stat_data && state.stat_data.角色;
      let dirty = false;
      if (chars && typeof chars === 'object') Object.keys(chars).forEach(function(name) {
        const ch = chars[name]; const q = ch && ch._quota;
        if (!q || q._心声同步楼层 === undefined) return;
        delete q._心声同步楼层;
        q._心声同步状态 = '等待本轮回复';
        dirty = true;
      });
      if (dirty) writeMvuLatest(state.stat_data).then(function() { try { refreshPanel(); } catch (e) {} });
    } catch (e) {}
    // Galgame 层：清掉越界分页进度并刷新展示（不改聊天记录）
    afterMoonChat(scope, function() { try { onGalMessageMutated(); } catch (e) {} }, 120);
    afterMoonChat(scope, function() {
      // 只看锚点是否存在，不看当前好感度：锁一旦落下就不会因为「刷回正数」而失效
      const anchor = loadAnchor(); if (!anchor) return;
      injectFateCollapse(anchor);
      pendingCollapseNotice = true;
      toast('时空已被锚定，还请接受现实。', 'warning');
    }, 300);
  }

  function getUserBioLibrary() {
    try { const raw = mainWin.localStorage.getItem(USER_BIO_LIBRARY_KEY); if (raw) { const parsed = JSON.parse(raw); if (parsed && parsed.userBios && typeof parsed.userBios === 'object') return parsed; } } catch (e) {}
    return { version: 1, userBios: {} };
  }
  function saveUserBioLibrary(lib) {
    try { mainWin.localStorage.setItem(USER_BIO_LIBRARY_KEY, JSON.stringify(lib)); return true; } catch (e) { return false; }
  }
  function genUserBioId() { return 'ubio_' + Date.now() + '_' + Math.floor(Math.random() * 100000); }
  /* 玩家身份是聊天存档，不是角色卡属性。同一张卡的不同聊天可选择不同玩家小抄与昵称。 */
  const CHAT_PLAYER_IDENTITY_KEY = 'moon_chat_player_identity_v1';
  function getChatPlayerIdentity() {
    const raw = readChatFeatureValue(CHAT_PLAYER_IDENTITY_KEY, null);
    const p = raw && typeof raw === 'object' ? raw : {};
    return { bioId: String(p.bioId || ''), nickname: String(p.nickname || '').trim().slice(0, 32), bioChoiceSet: p.bioChoiceSet === true };
  }
  function saveChatPlayerIdentity(patch) {
    const next = Object.assign({}, getChatPlayerIdentity(), patch || {});
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'bioId')) next.bioChoiceSet = true;
    next.nickname = String(next.nickname || '').trim().slice(0, 32);
    const ok = writeChatFeatureValue(CHAT_PLAYER_IDENTITY_KEY, next);
    if (!ok) toast('当前聊天身份保存失败，请检查酒馆存档/浏览器存储权限', 'warning');
    return ok;
  }
  function getEnabledUserBio() {
    try {
      const lib = getUserBioLibrary();
      const identity = getChatPlayerIdentity();
      if (identity.bioId && lib.userBios[identity.bioId] && lib.userBios[identity.bioId].versions && lib.userBios[identity.bioId].versions.current && lib.userBios[identity.bioId].versions.current.content) return lib.userBios[identity.bioId];
      // 旧版本迁移：只把旧的全局启用项复制为当前聊天的选择，不再继续全局联动。
      const legacy = Object.values(lib.userBios || {}).filter(function(b) { return b && b.enabled === true && b.versions && b.versions.current && b.versions.current.content; });
      legacy.sort(function(a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
      if (!identity.bioChoiceSet && !identity.bioId && legacy.length) { saveChatPlayerIdentity({ bioId: legacy[0].id }); return legacy[0]; }
      return null;
    } catch (e) { return null; }
  }
  // ST 的 personas[头像] 往往只有名字。只读当前身份，绝不枚举别的人设或通用设置框。
  function moonCardFields(ctx) {
    try {
      if (ctx && typeof ctx.getCharacterCardFields === 'function') return ctx.getCharacterCardFields() || {};
    } catch (e) {}
    return {};
  }

  function collectCurrentPlayerPersona(ctx, fields) {
    ctx = ctx || getSTCtx() || {};
    fields = fields || moonCardFields(ctx);
    const name = getChatPlayerIdentity().nickname || ctx.name1 || ctx.name || '(未命名玩家)';
    function description(v) {
      if (v && typeof v === 'object') v = v.description || v.persona || v.value;
      return typeof v === 'string' ? v.trim() : '';
    }
    const sources = [ctx.powerUserSettings, ctx.powerUser, ctx.power_user, mainWin.power_user].filter(Boolean);
    const avatar = ctx.userAvatar || ctx.user_avatar || mainWin.user_avatar;
    const active = avatar && ctx.personas && ctx.personas[avatar];
    let persona = description(fields.persona);
    for (const source of sources) {
      if (!persona) persona = description(source.persona_description);
    }
    for (const source of [ctx, ...sources]) {
      if (!persona && avatar && source.persona_descriptions) persona = description(source.persona_descriptions[avatar]);
    }
    if (!persona && typeof active === 'object') persona = description(active);
    if (!persona) persona = description(ctx.persona);
    for (const source of sources) {
      if (!persona) persona = description(source.persona);
    }
    if (!persona) {
      try { persona = description(mainDoc.getElementById('persona_description')?.value); } catch (e) {}
    }
    // 个别老版助手把描述字符串直接放在当前头像下。排除只有昵称的值。
    if (!persona && typeof active === 'string' && active.trim() !== ctx.name1 && active.trim() !== name) persona = active.trim();
    const position = sources.find(function(source) { return source.persona_description_position != null; });
    return { name: name, persona: persona, disabled: !!position && Number(position.persona_description_position) === 9 };
  }

  function readMoonOpeningProfiles() {
    const ctx = getSTCtx() || {};
    const fields = moonCardFields(ctx);
    const player = collectCurrentPlayerPersona(ctx, fields);
    const ch = (ctx.characters && ctx.characterId != null && ctx.characters[ctx.characterId]) || {};
    const data = ch.data || {};
    const field = function(key, alias) {
      return String(fields[alias || key] || ch[key] || data[key] || '').trim();
    };
    const selected = getEnabledUserBio();
    const bio = String(selected?.versions?.current?.content || '').trim();
    return {
      playerName: player.name, stPersona: player.disabled ? '' : player.persona, bio: bio,
      cardName: field('name') || String(ctx.name2 || ''), cardDesc: field('description'),
      cardPersonality: field('personality'), scenario: field('scenario'),
      opening: field('first_mes', 'firstMessage'), creatorNotes: field('creator_notes', 'creatorNotes')
    };
  }

  // 两份长人设各留自己的额度。关系背景经常写在文末。
  function moonProfileExcerpt(value, limit) {
    const text = String(value || '').trim();
    if (text.length <= limit) return text;
    const head = Math.floor(limit * 0.6);
    return text.slice(0, head) + '…（节选）…' + text.slice(head - limit);
  }

  function moonPlayerText(profile, limit) {
    const p = profile;
    if (!p.bio || !p.stPersona || p.bio === p.stPersona) return moonProfileExcerpt(p.bio || p.stPersona, limit);
    return '本聊天小抄（冲突时优先）\n' + moonProfileExcerpt(p.bio, Math.floor(limit / 2))
      + '\nST Persona\n' + moonProfileExcerpt(p.stPersona, Math.ceil(limit / 2));
  }

  function injectUserBio() {
    try {
      const bio = getEnabledUserBio();
      const identity = getChatPlayerIdentity();
      const content = bio && bio.versions && bio.versions.current ? String(bio.versions.current.content || '').trim() : '';
      if (!content && !identity.nickname) { callSetPrompt(USER_BIO_PROMPT_KEY, '', 0, 0, false); return null; }
      const lines = [];
      lines.push('═══════════════════════════════════');
      lines.push('👤【本聊天玩家身份档案】');
      if (identity.nickname) lines.push('玩家在本聊天使用的昵称：' + identity.nickname + '。称呼玩家时优先使用此名；此昵称仅属于当前聊天，不得带入同角色卡的其他聊天。');
      if (content) {
        lines.push('当前聊天已选中「玩家角色小抄」。{{user}} 的演绎以本聊天选中的小抄为准。');
        lines.push('ST Persona 可补充与小抄不冲突的身份与经历。');
        lines.push('如遇任何冲突，一律以本聊天小抄为准。');
        lines.push('（注：角色卡、世界书、预设等其他设定照常生效。）');
        lines.push(''); lines.push(content);
      } else {
        lines.push('当前聊天未启用玩家小抄；不要凭空补充玩家身份、外貌、经历或性格。');
      }
      lines.push('═══════════════════════════════════');
      callSetPrompt(USER_BIO_PROMPT_KEY, lines.join('\n'), 0, 1, false);
      return bio;
    } catch (e) { console.warn('[Doki] 玩家身份提示注入失败：', e); return null; }
  }

  /* ───────────────────────────────────────────────────────── */
  function hasBioForCurrentCard() {
    try {
      const cardName = getCurrentCardName();
      if (!cardName || cardName === '(未知卡牌)') return [];
      const lib = getBioLibrary();
      return Object.values(lib.bios || {}).filter(function(b) { return b && b.cardName === cardName && b.versions && b.versions.current; });
    } catch (e) { return []; }
  }
  function markBioAskedForCurrentChat() {
    try {
      const info = getCurrentChatInfo();
      const key = (info.chatId || '') + '|' + (info.avatar || '');
      if (!key || key === '|') return;
      const raw = mainWin.localStorage.getItem(BIO_ASKED_CHATS_KEY);
      let list = [];
      try { list = JSON.parse(raw) || []; } catch (e) { list = []; }
      if (!Array.isArray(list)) list = [];
      if (list.indexOf(key) < 0) { list.push(key); if (list.length > 200) list = list.slice(-200); mainWin.localStorage.setItem(BIO_ASKED_CHATS_KEY, JSON.stringify(list)); }
    } catch (e) {}
  }
  function hasBioBeenAskedForCurrentChat() {
    try {
      const info = getCurrentChatInfo();
      const key = (info.chatId || '') + '|' + (info.avatar || '');
      if (!key || key === '|') return true;
      const raw = mainWin.localStorage.getItem(BIO_ASKED_CHATS_KEY);
      if (!raw) return false;
      const list = JSON.parse(raw) || [];
      return Array.isArray(list) && list.indexOf(key) >= 0;
    } catch (e) { return true; }
  }

  function checkAndPromptBioEnable() {
    try {
      if (mainDoc.getElementById('moon-modal-mask')) return;
      if (hasBioBeenAskedForCurrentChat()) return;
      const bios = hasBioForCurrentCard();
      if (bios.length === 0) return;
      const byChar = {};
      bios.forEach(function(b) { const n = b.charName || '(未命名)'; if (!byChar[n]) byChar[n] = []; byChar[n].push(b); });
      const rows = Object.keys(byChar).map(function(charName) {
        const list = byChar[charName];
        list.sort(function(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        const anyEnabled = list.some(function(b) { return b.enabled === true; });
        const preview = list[0].versions && list[0].versions.current ? String(list[0].versions.current.content).substring(0, 50) : '';
        return '<label style="display:block;padding:10px 12px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:8px;margin-bottom:6px;cursor:pointer;">' +
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">' +
          '<input type="checkbox" class="moon-bio-ask-check" data-char="' + charName.replace(/"/g, '&quot;') + '"' + (anyEnabled ? ' checked' : '') + '>' +
          '<span style="font-size:12.5px;font-weight:600;color:#f8fafc;">' + charName.replace(/</g, '&lt;') + '</span>' +
          (list.length > 1 ? '<span style="font-size:10px;color:#94a3b8;">共 ' + list.length + ' 份</span>' : '') +
          (anyEnabled ? '<span style="font-size:10px;color:#6ee7b7;margin-left:auto;">● 启用中</span>' : '<span style="font-size:10px;color:#94a3b8;margin-left:auto;">○ 未启用</span>') +
          '</div><div style="font-size:10.5px;color:#64748b;line-height:1.5;padding-left:22px;">' + preview.replace(/</g, '&lt;') + '……</div></label>';
      }).join('');
      const html = '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.7;margin-bottom:10px;">检测到本卡有角色小抄。勾选表示"启用"，AI 会在剧情里按小抄来演绎这个角色。<br><span style="color:#fbbf24;">启用同角色的新小抄会自动停用旧的。</span></div>' +
        '<div style="max-height:44dvh;overflow-y:auto;padding-right:4px;">' + rows + '</div>';
      showModalDialogCancelable('📖 本卡有角色小抄', html,
        function() {
          const mask = mainDoc.getElementById('moon-modal-mask'); if (!mask) return;
          const lib = getBioLibrary(); const enabledChars = []; const disabledChars = [];
          mask.querySelectorAll('.moon-bio-ask-check').forEach(function(ck) { const charName = ck.getAttribute('data-char'); if (ck.checked) enabledChars.push(charName); else disabledChars.push(charName); });
          enabledChars.forEach(function(charName) {
            const list = byChar[charName]; if (!list || !list.length) return;
            list.forEach(function(b, i) { const target = lib.bios[b.id]; if (!target) return; target.enabled = (i === 0); target.updatedAt = Date.now(); });
          });
          disabledChars.forEach(function(charName) {
            const list = byChar[charName]; if (!list) return;
            list.forEach(function(b) { const target = lib.bios[b.id]; if (target) { target.enabled = false; target.updatedAt = Date.now(); } });
          });
          saveBioLibrary(lib); markBioAskedForCurrentChat();
          try { mask.remove(); } catch (e) {}
          toast('已更新角色小抄启用状态', 'success'); try { refreshPanel(); } catch (e) {}
        },
        function() { markBioAskedForCurrentChat(); toast('稍后可以到「📚 角色小抄库」里手动启用', 'info'); },
        { confirmText: '保存选择', cancelText: '稍后再说' });
    } catch (e) { console.warn('[Doki] 开窗询问失败：', e); }
  }

  function batchSetBioEnabled(ids, enable) {
    if (!Array.isArray(ids) || !ids.length) return;
    const lib = getBioLibrary();
    if (enable) {
      const targets = [];
      ids.forEach(function(id) { const b = lib.bios[id]; if (b) targets.push({ cardName: b.cardName || '', charName: b.charName || '' }); });
      Object.values(lib.bios).forEach(function(b) { if (!b) return; const key = (b.cardName || '') + '|' + (b.charName || ''); if (targets.some(function(t) { return (t.cardName + '|' + t.charName) === key; })) b.enabled = false; });
      ids.forEach(function(id) { const b = lib.bios[id]; if (b) { b.enabled = true; b.updatedAt = Date.now(); } });
    } else {
      ids.forEach(function(id) { const b = lib.bios[id]; if (b) { b.enabled = false; b.updatedAt = Date.now(); } });
    }
    saveBioLibrary(lib);
    toast(enable ? '已启用 ' + ids.length + ' 份' : '已停用 ' + ids.length + ' 份', 'success');
  }

  function injectEnabledBios() {
    try {
      const cardName = getCurrentCardName();
      if (!cardName || cardName === '(未知卡牌)') { callSetPrompt(PROMPT_KEY + '_bio', '', 0, 0, false); return null; }
      const lib = getBioLibrary();
      const enabledBios = Object.values(lib.bios || {}).filter(function(b) { return b && b.enabled === true && b.cardName === cardName && b.versions && b.versions.current && b.versions.current.content; });
      if (enabledBios.length === 0) { callSetPrompt(PROMPT_KEY + '_bio', '', 0, 0, false); return { count: 0, charNames: [] }; }
      const byChar = {};
      enabledBios.forEach(function(b) { const n = String(b.charName || '').trim(); if (!n) return; if (!byChar[n] || (b.updatedAt || 0) > (byChar[n].updatedAt || 0)) byChar[n] = b; });
      const allBioNames = Object.keys(byChar);
      if (allBioNames.length === 0) { callSetPrompt(PROMPT_KEY + '_bio', '', 0, 0, false); return { count: 0, charNames: [] }; }
      /* 角色小抄同样改为绿灯按需触发：只注入最近对话提到或世界书激活的角色小抄 */
      let charNames = allBioNames;
      try {
        if (typeof getGreenLightCharNames === 'function') {
          const mvuChars = (readMvuLatest()?.stat_data?.角色) || {};
          const bioProbe = {};
          allBioNames.forEach(function(n) { bioProbe[n] = mvuChars[n] || { 在场: true }; });
          charNames = getGreenLightCharNames(bioProbe);
        }
      } catch (e) { charNames = allBioNames; }
      if (charNames.length === 0) { callSetPrompt(PROMPT_KEY + '_bio', '', 0, 0, false); return { count: 0, charNames: [] }; }
      const lines = [];
      lines.push('═══════════════════════════════════');
      lines.push('📖【角色小抄 · 绿灯按需触发】');
      lines.push('按名字分别参考各人的性格、口吻、习惯和经历。例句只供体会语气，言行随眼前剧情变化。');
      lines.push('保留人物底色和边界。小抄中对玩家的旧态度只代表当时，当前感情厚度以本轮关系资料为准，双方的关系性质沿用设定与剧情。');
      lines.push('');
      charNames.forEach(function(n) { const content = String(byChar[n].versions.current.content || '').trim(); lines.push('【' + n + '】'); lines.push(content); lines.push(''); });
      lines.push('═══════════════════════════════════');
      callSetPrompt(PROMPT_KEY + '_bio', lines.join('\n'), 0, 1, false);
      return { count: charNames.length, charNames: charNames };
    } catch (e) { console.warn('[Doki] 小抄注入失败：', e); return null; }
  }

  function getCurrentBioStatus() {
    try {
      const cardName = getCurrentCardName();
      if (!cardName || cardName === '(未知卡牌)') return { count: 0, charNames: [] };
      const lib = getBioLibrary();
      const enabled = Object.values(lib.bios || {}).filter(function(b) { return b && b.enabled === true && b.cardName === cardName; });
      const nameSet = {};
      enabled.forEach(function(b) { const n = String(b.charName || '').trim(); if (n) nameSet[n] = true; });
      const charNames = Object.keys(nameSet);
      return { count: charNames.length, charNames: charNames };
    } catch (e) { return { count: 0, charNames: [] }; }
  }

  function openEditBioDialog(id, panel, parentMask) {
    const lib = getBioLibrary();
    const b = lib.bios[id];
    if (!b) { toast('找不到这份小抄', 'warning'); return; }
if (!b.versions) b.versions = {};
if (!b.versions.current) {
  b.versions.current = {
    content: b.versions.original ? b.versions.original.content : '（空白小抄，请在此输入）',
    generatedAt: Date.now(), rValue: null, wordLimit: b.wordLimit || 260
  };
}
    const currentContent = String(b.versions.current.content || '');
    const wordLimit = b.wordLimit || 260;
    const history = (b.versions && Array.isArray(b.versions.history)) ? b.versions.history : [];
    const html = '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">字数：<span id="moon-bio-edit-count" style="color:#7dd3fc;font-weight:600;">' + currentContent.length + '</span> / ' + wordLimit + '</div>' +
      '<textarea id="moon-bio-edit-textarea" style="width:100%;box-sizing:border-box;min-height:220px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + currentContent.replace(/</g, '&lt;') + '</textarea>' +
      (history.length > 0 ? '<div style="margin-top:10px;border-top:1px dashed rgba(148,163,184,0.15);padding-top:8px;"><div style="font-size:10.5px;color:#c084fc;font-weight:600;margin-bottom:6px;">📜 历史版本（' + history.length + ' 个）</div>' +
        history.slice().reverse().map(function(h, i) {
          const idxNum = history.length - i;
          const timeAgo = (function() { const diff = Date.now() - (h.generatedAt || 0); const days = Math.floor(diff / 86400000); if (days >= 1) return days + '天前'; const hours = Math.floor(diff / 3600000); if (hours >= 1) return hours + '小时前'; return '刚刚'; })();
          return '<details style="margin-bottom:4px;"><summary style="cursor:pointer;font-size:10.5px;color:#94a3b8;padding:4px 0;">v' + idxNum + ' · ' + timeAgo + ' · R=' + (h.rValue !== null && h.rValue !== undefined ? h.rValue : '?') + '</summary>' +
            '<textarea readonly style="width:100%;box-sizing:border-box;min-height:80px;padding:8px;margin-top:4px;border-radius:6px;border:1px solid rgba(148,163,184,0.15);background:#22262f;color:#94a3b8;font-size:10.5px;line-height:1.6;font-family:inherit;resize:vertical;">' + String(h.content || '').replace(/</g, '&lt;') + '</textarea></details>';
        }).join('') + '</div>' : '') +
      '<div style="margin-top:8px;font-size:10.5px;color:#64748b;line-height:1.6;">编辑只修改「当前版本」；原始备份不受影响。</div>';
    showModalDialogCancelable('✏️ 编辑角色小抄 · ' + String(b.charName || '未命名').replace(/</g, '&lt;'), html,
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const ta = mask ? mask.querySelector('#moon-bio-edit-textarea') : null;
        if (!ta) return;
        const newContent = String(ta.value || '').trim();
        if (!newContent) { toast('内容不能为空', 'warning'); return false; }
        b.versions.current.content = newContent;
        b.versions.current.generatedAt = Date.now();
        b.updatedAt = Date.now();
        if (!saveBioLibrary(lib)) { toast('小抄保存失败', 'warning'); return false; }
        toast('已保存', 'success');
        openBioLibraryDialog(panel);
      },
      function() { toast('已取消', 'info'); },
      { parentMask: parentMask, confirmText: '保存', cancelText: '取消',
        onOpen: function(mask) {
          const ta = mask.querySelector('#moon-bio-edit-textarea'); const counter = mask.querySelector('#moon-bio-edit-count');
          if (ta && counter) { ta.addEventListener('input', function() { const len = String(ta.value || '').length; counter.textContent = len; counter.style.color = len > wordLimit ? '#fca5a5' : '#7dd3fc'; }); }
        }
      });
  }
  /* ───────────────────────────────────────────────────────── */
  function openBioLibraryDialog(panel) {
    const lib = getBioLibrary();
    const bios = Object.values(lib.bios || {});
    if (bios.length === 0) {
      showModalDialog('📚 角色小抄库',
        '<div style="color:#94a3b8;">角色小抄库为空。</div>' +
        '<div style="margin-top:8px;font-size:11px;color:#64748b;">先到主面板点「🎬 角色试镜」生成一份试试。</div>',
        null, { confirmText: '关闭' });
      return;
    }
    bios.sort(function(a, b) {
      if ((b.enabled ? 1 : 0) !== (a.enabled ? 1 : 0)) return (b.enabled ? 1 : 0) - (a.enabled ? 1 : 0);
      const ca = String(a.charName || '').localeCompare(String(b.charName || ''));
      if (ca !== 0) return ca;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    const rows = bios.map(function(b) {
      const current = b.versions && b.versions.current ? b.versions.current.content : '';
      const original = b.versions && b.versions.original ? b.versions.original.content : '';
      const preview = String(current).substring(0, 80);
      const hasAudition = !!(b.audition && b.audition.latest);
      const wordCount = String(current).length;
      const enabled = b.enabled === true;
      const hasOriginal = !!original && original !== current;
      const history = (b.versions && Array.isArray(b.versions.history)) ? b.versions.history : [];
      const timeAgo = (function() { const diff = Date.now() - (b.updatedAt || b.createdAt || 0); const days = Math.floor(diff / 86400000); if (days >= 1) return days + '天前'; const hours = Math.floor(diff / 3600000); if (hours >= 1) return hours + '小时前'; return '刚刚'; })();
      return '<div class="moon-bio-card" data-id="' + b.id + '" style="margin-bottom:10px;background:#171a22;border:1px solid ' + (enabled ? 'rgba(110,231,183,0.4)' : 'rgba(251,191,36,0.35)') + ';border-radius:10px;overflow:hidden;">' +
        '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,0.08);">' +(!enabled ? '<div style="padding:5px 12px;background:rgba(251,191,36,0.08);color:#fbbf24;font-size:10px;border-bottom:1px solid rgba(251,191,36,0.2);">⚠️ 未启用 · 不影响查看/编辑/删除，点击右上角圆点或「启用所选」才会应用此小抄</div>' : '') +
        '<input type="checkbox" class="moon-bio-lib-check" data-id="' + b.id + '" style="flex-shrink:0;">' +
        '<div style="flex:1;min-width:0;">' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
        '<span style="font-size:12.5px;font-weight:600;color:#f8fafc;">' + String(b.charName || '未命名').replace(/</g, '&lt;') + '</span>' +
        '<span class="moon-bio-toggle" data-id="' + b.id + '" style="font-size:10px;padding:1px 7px;border-radius:10px;cursor:pointer;' + (enabled ? 'color:#6ee7b7;background:rgba(16,185,129,0.15);' : 'color:#94a3b8;background:rgba(148,163,184,0.1);') + '">' + (enabled ? '● 启用' : '○ 未启用') + '</span>' +
        '</div><div style="font-size:10px;color:#64748b;margin-top:2px;">' + String(b.cardName || '(未知卡)').replace(/</g, '&lt;') + ' · ' + wordCount + '字 · ' + timeAgo + (hasAudition ? ' · 🎬 已试镜' : '') + '</div></div>' +
        '<button class="moon-bio-expand" data-id="' + b.id + '" style="flex-shrink:0;background:transparent;border:none;color:#94a3b8;font-size:14px;cursor:pointer;padding:4px 6px;border-radius:6px;" title="展开原始版本">▼</button></div>' +
        '<div style="padding:10px 12px;font-size:11px;color:#cbd5e1;line-height:1.6;">' + preview.replace(/</g, '&lt;') + (current.length > 80 ? '……' : '') + '</div>' +
        '<div style="display:flex;gap:6px;padding:8px 12px;border-top:1px solid rgba(148,163,184,0.08);background:rgba(15,23,42,0.3);">' +
        '<button class="moon-bio-view-btn" data-id="' + b.id + '" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(56,189,248,0.4);background:#0c2540;color:#7dd3fc;font-size:10.5px;cursor:pointer;font-family:inherit;">👁 查看</button>' +
        '<button class="moon-bio-edit-btn" data-id="' + b.id + '" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(168,85,247,0.4);background:#2a1040;color:#c084fc;font-size:10.5px;cursor:pointer;font-family:inherit;">✏️ 编辑</button>' +
        '<button class="moon-bio-del-btn" data-id="' + b.id + '" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(239,68,68,0.4);background:#2a0a10;color:#fca5a5;font-size:10.5px;cursor:pointer;font-family:inherit;">🗑 删除</button></div>' +
        '<div class="moon-bio-original" data-id="' + b.id + '" style="display:none;padding:10px 12px;border-top:1px dashed rgba(148,163,184,0.15);background:rgba(15,23,42,0.5);">' +
        (hasOriginal
          ? '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><div style="font-size:10.5px;color:#fbbf24;font-weight:600;">📌 初始版本（玩家确认的那份）</div>' +
            '<button class="moon-bio-del-original" data-id="' + b.id + '" style="padding:3px 8px;border-radius:6px;border:1px solid rgba(239,68,68,0.4);background:#2a0a10;color:#fca5a5;font-size:9.5px;cursor:pointer;font-family:inherit;">删除原始版本</button></div>' +
            '<textarea readonly style="width:100%;box-sizing:border-box;min-height:100px;padding:8px 10px;border-radius:6px;border:1px solid rgba(148,163,184,0.15);background:#22262f;color:#94a3b8;font-size:10.5px;line-height:1.6;font-family:inherit;resize:vertical;">' + String(original).replace(/</g, '&lt;') + '</textarea>'
          : '<div style="font-size:10.5px;color:#64748b;text-align:center;padding:6px;">（初始版本与当前版本一致）</div>') +
        (history.length > 0
          ? '<div style="margin-top:10px;border-top:1px dashed rgba(148,163,184,0.15);padding-top:8px;"><div style="font-size:10.5px;color:#c084fc;font-weight:600;margin-bottom:6px;">📜 历史版本（' + history.length + ' 个）</div>' +
            history.slice().reverse().map(function(h, i) {
              const idxNum = history.length - i;
              const timeAgo = (function() { const diff = Date.now() - (h.generatedAt || 0); const days = Math.floor(diff / 86400000); if (days >= 1) return days + '天前'; const hours = Math.floor(diff / 3600000); if (hours >= 1) return hours + '小时前'; return '刚刚'; })();
              return '<details style="margin-bottom:4px;"><summary style="cursor:pointer;font-size:10.5px;color:#94a3b8;padding:4px 0;">v' + idxNum + ' · ' + timeAgo + ' · R=' + (h.rValue !== null && h.rValue !== undefined ? h.rValue : '?') + '</summary>' +
                '<textarea readonly style="width:100%;box-sizing:border-box;min-height:80px;padding:8px;margin-top:4px;border-radius:6px;border:1px solid rgba(148,163,184,0.15);background:#22262f;color:#94a3b8;font-size:10.5px;line-height:1.6;font-family:inherit;resize:vertical;">' + String(h.content || '').replace(/</g, '&lt;') + '</textarea></details>';
            }).join('') + '</div>' : '') +
        '</div></div>';
    }).join('');
    const html = '<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">' +
      '<button id="moon-bio-selectall" style="flex:1;min-width:80px;padding:7px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#1e293b;color:#cbd5e1;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">全选 / 全不选</button>' +
      '<button id="moon-bio-batch-enable" style="flex:1;min-width:80px;padding:7px;border-radius:8px;border:1px solid rgba(16,185,129,0.4);background:#052e20;color:#6ee7b7;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">启用所选</button>' +
      '<button id="moon-bio-batch-disable" style="flex:1;min-width:80px;padding:7px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#1e293b;color:#cbd5e1;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">停用所选</button>' +
      '<button id="moon-bio-batch-del" style="flex:1;min-width:80px;padding:7px;border-radius:8px;border:1px solid rgba(239,68,68,0.4);background:#2a0a10;color:#fca5a5;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">删除所选</button></div>' +
      '<div data-moon-scroll style="max-height:52dvh;overflow-y:auto;padding-right:4px;">' + rows + '</div>';
    showModalDialog('📚 角色小抄库', html, null, {
      confirmText: '关闭',
      onOpen: function(mask) {
        function collectCheckedIds() { const ids = []; mask.querySelectorAll('.moon-bio-lib-check').forEach(function(ck) { if (ck.checked) ids.push(ck.getAttribute('data-id')); }); return ids; }
        mask.querySelector('#moon-bio-selectall').addEventListener('click', function() { const all = mask.querySelectorAll('.moon-bio-lib-check'); const allChecked = Array.from(all).every(function(c) { return c.checked; }); all.forEach(function(c) { c.checked = !allChecked; }); });
        mask.querySelector('#moon-bio-batch-enable').addEventListener('click', function() { const ids = collectCheckedIds(); if (!ids.length) { toast('未勾选任何小抄', 'info'); return; } batchSetBioEnabled(ids, true); try { mask.remove(); } catch (e) {} setTimeout(function() { openBioLibraryDialog(panel); }, 300); });
        mask.querySelector('#moon-bio-batch-disable').addEventListener('click', function() { const ids = collectCheckedIds(); if (!ids.length) { toast('未勾选任何小抄', 'info'); return; } batchSetBioEnabled(ids, false); try { mask.remove(); } catch (e) {} setTimeout(function() { openBioLibraryDialog(panel); }, 300); });
        mask.querySelector('#moon-bio-batch-del').addEventListener('click', function() {
          const ids = collectCheckedIds(); if (!ids.length) { toast('未勾选任何小抄', 'info'); return; }
          showModalDialogCancelable('🗑 确认删除', '<div style="font-size:12px;color:#fca5a5;line-height:1.7;">即将删除 <b>' + ids.length + '</b> 份角色小抄（包含各自的原始备份），删除后无法恢复。<br><span style="color:#fbbf24;">确定继续吗？</span></div>',
            function() {
              const latest = getBioLibrary();
              ids.forEach(function(id) { delete latest.bios[id]; });
              if (!saveBioLibrary(latest)) { toast('小抄删除失败', 'warning'); return false; }
              toast('已删除 ' + ids.length + ' 份', 'success');
              openBioLibraryDialog(panel);
            },
            function() { toast('已取消', 'info'); },
            { parentMask: mask, confirmText: '确认删除', cancelText: '取消' });
        });
        mask.querySelectorAll('.moon-bio-toggle').forEach(function(tg) {
          tg.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = tg.getAttribute('data-id'); const b = lib.bios[id]; if (!b) return;
            batchSetBioEnabled([id], b.enabled !== true);
            try { mask.remove(); } catch (e) {}
            setTimeout(function() { openBioLibraryDialog(panel); }, 300);
          });
        });
        mask.querySelectorAll('.moon-bio-expand').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = btn.getAttribute('data-id'); const box = mask.querySelector('.moon-bio-original[data-id="' + id + '"]'); if (!box) return;
            const isOpen = box.style.display !== 'none';
            box.style.display = isOpen ? 'none' : 'block';
            btn.textContent = isOpen ? '▼' : '▲';
          });
        });
mask.querySelectorAll('.moon-bio-view-btn').forEach(function(btn) {
  btn.addEventListener('click', function(e) {
    e.stopPropagation();
    const id = btn.getAttribute('data-id');
    const currentLib = getBioLibrary(); // 实时读取，避免快照
    const b = currentLib.bios[id];
    if (!b) { toast('找不到这份小抄', 'warning'); return; }
    if (!b.versions) b.versions = {};
    const content = (b.versions.current && b.versions.current.content)
      ? b.versions.current.content
      : (b.versions.original && b.versions.original.content)
        ? b.versions.original.content
        : '（暂无内容）';
    const aud = b.audition && b.audition.latest ? b.audition.latest.content : '';
    showModalDialog('👁 ' + String(b.charName || '未命名').replace(/</g, '&lt;'),
      '<div style="font-size:10.5px;color:' + (b.enabled ? '#6ee7b7' : '#fbbf24') + ';margin-bottom:4px;">' +
        (b.enabled ? '● 已启用' : '○ 未启用（仅查看，不影响编辑）') + '</div>' +
      '<textarea readonly style="width:100%;box-sizing:border-box;min-height:180px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + String(content).replace(/</g, '&lt;') + '</textarea>' +
      (aud ? '<div style="font-size:10.5px;color:#94a3b8;margin:10px 0 4px 0;">🎬 最近一次试镜片段</div>' +
        '<textarea readonly style="width:100%;box-sizing:border-box;min-height:100px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + String(aud).replace(/</g, '&lt;') + '</textarea>' : ''),
      null, { parentMask: mask, confirmText: '返回小抄库' });
  });
});
        mask.querySelectorAll('.moon-bio-edit-btn').forEach(function(btn) { btn.addEventListener('click', function(e) { e.stopPropagation(); openEditBioDialog(btn.getAttribute('data-id'), panel, mask); }); });
        mask.querySelectorAll('.moon-bio-del-btn').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = btn.getAttribute('data-id'); const b = lib.bios[id];
            showModalDialogCancelable('🗑 确认删除', '<div style="font-size:12px;color:#fca5a5;line-height:1.7;">即将删除角色小抄：<b>' + String(b.charName || '未命名').replace(/</g, '&lt;') + '</b><br>包含原始备份，删除后无法恢复。<br><span style="color:#fbbf24;">确定继续吗？</span></div>',
              function() {
                const latest = getBioLibrary();
                delete latest.bios[id];
                if (!saveBioLibrary(latest)) { toast('小抄删除失败', 'warning'); return false; }
                toast('已删除', 'success');
                openBioLibraryDialog(panel);
              },
              function() { toast('已取消', 'info'); },
              { parentMask: mask, confirmText: '确认删除', cancelText: '取消' });
          });
        });
        mask.querySelectorAll('.moon-bio-del-original').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = btn.getAttribute('data-id'); const b = lib.bios[id];
            if (!b || !b.versions || !b.versions.original) return;
            showModalDialogCancelable('🗑 删除原始版本', '<div style="font-size:12px;color:#fca5a5;line-height:1.7;">即将删除角色小抄的原始备份。<br>当前版本不受影响，仍然可以正常使用和编辑。<br><span style="color:#fbbf24;">确定继续吗？</span></div>',
              function() {
                const latest = getBioLibrary();
                const target = latest.bios[id];
                if (!target || !target.versions || !target.versions.current) { toast('找不到当前版本，已保留备份', 'warning'); return false; }
                target.versions.original = { content: target.versions.current.content, generatedAt: Date.now(), rValue: null, wordLimit: target.wordLimit || 260 };
                target.updatedAt = Date.now();
                if (!saveBioLibrary(latest)) { toast('原始备份删除失败', 'warning'); return false; }
                toast('已删除原始备份', 'success');
                openBioLibraryDialog(panel);
              },
              function() { toast('已取消', 'info'); },
              { parentMask: mask, confirmText: '确认删除', cancelText: '取消' });
          });
        });
      }
    });
  }
  /* ───────────────────────────────────────────────────────── */
  function openUserBioLibraryDialog(panel) {
    const lib = getUserBioLibrary();
    const userBios = Object.values(lib.userBios || {});
    if (userBios.length === 0) {
      showModalDialog('👤 玩家小抄库',
        '<div style="color:#94a3b8;">玩家小抄库为空。</div>' +
        '<div style="margin-top:8px;font-size:11px;color:#64748b;">先到主面板点「👤 玩家小抄」生成一份试试。</div>',
        null, { confirmText: '关闭' });
      return;
    }
    const activeBio = getEnabledUserBio();
    const activeBioId = activeBio ? activeBio.id : '';
    userBios.sort(function(a, b) {
      if ((b.id === activeBioId ? 1 : 0) !== (a.id === activeBioId ? 1 : 0)) return (b.id === activeBioId ? 1 : 0) - (a.id === activeBioId ? 1 : 0);
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    const rows = userBios.map(function(b) {
      const current = b.versions && b.versions.current ? b.versions.current.content : '';
      const preview = String(current).substring(0, 80);
      const wordCount = String(current).length;
      const enabled = b.id === activeBioId;
      const timeAgo = (function() { const diff = Date.now() - (b.updatedAt || b.createdAt || 0); const days = Math.floor(diff / 86400000); if (days >= 1) return days + '天前'; const hours = Math.floor(diff / 3600000); if (hours >= 1) return hours + '小时前'; return '刚刚'; })();
      return '<div class="moon-ubio-card" data-id="' + b.id + '" style="margin-bottom:10px;background:#171a22;border:1px solid ' + (enabled ? 'rgba(110,231,183,0.4)' : 'rgba(148,163,184,0.15)') + ';border-radius:10px;overflow:hidden;">' +
        '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,0.08);">' +
        '<div style="flex:1;min-width:0;"><div style="display:flex;align-items:center;gap:6px;">' +
        '<span style="font-size:12.5px;font-weight:600;color:#f8fafc;">' + String(b.userName || '未命名玩家').replace(/</g, '&lt;') + '</span>' +
        '<span class="moon-ubio-toggle" data-id="' + b.id + '" style="font-size:10px;padding:1px 7px;border-radius:10px;cursor:pointer;' + (enabled ? 'color:#6ee7b7;background:rgba(16,185,129,0.15);' : 'color:#94a3b8;background:rgba(148,163,184,0.1);') + '">' + (enabled ? '● 启用' : '○ 未启用') + '</span>' +
        '</div><div style="font-size:10px;color:#64748b;margin-top:2px;">' + String(b.cardName || '(未知卡)').replace(/</g, '&lt;') + ' · ' + wordCount + '字 · ' + timeAgo + '</div></div></div>' +
        '<div style="padding:10px 12px;font-size:11px;color:#cbd5e1;line-height:1.6;">' + preview.replace(/</g, '&lt;') + (current.length > 80 ? '……' : '') + '</div>' +
        '<div style="display:flex;gap:6px;padding:8px 12px;border-top:1px solid rgba(148,163,184,0.08);background:rgba(15,23,42,0.3);">' +
        '<button class="moon-ubio-view-btn" data-id="' + b.id + '" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(56,189,248,0.4);background:#0c2540;color:#7dd3fc;font-size:10.5px;cursor:pointer;font-family:inherit;">👁 查看</button>' +
        '<button class="moon-ubio-edit-btn" data-id="' + b.id + '" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(168,85,247,0.4);background:#2a1040;color:#c084fc;font-size:10.5px;cursor:pointer;font-family:inherit;">✏️ 编辑</button>' +
        '<button class="moon-ubio-del-btn" data-id="' + b.id + '" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(239,68,68,0.4);background:#2a0a10;color:#fca5a5;font-size:10.5px;cursor:pointer;font-family:inherit;">🗑 删除</button></div></div>';
    }).join('');
    const html = '<div style="font-size:11px;color:#cbd5e1;line-height:1.7;margin-bottom:10px;">这里选择的是<strong>当前聊天</strong>的玩家身份。切换到同一角色卡的其他聊天，不会改变那边的选择；选择「不使用」即可清除此聊天的小抄。</div>' +
      '<button type="button" class="moon-ubio-clear" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid rgba(244,114,208,.35);background:#21101f;color:#f5c6e8;border-radius:6px;">本聊天不使用玩家小抄</button>' +
      '<div data-moon-scroll style="max-height:56dvh;overflow-y:auto;padding-right:4px;">' + rows + '</div>';
    showModalDialog('👤 玩家小抄库', html, null, {
      confirmText: '关闭',
      onOpen: function(mask) {
        const clearBioBtn = mask.querySelector('.moon-ubio-clear');
        if (clearBioBtn) clearBioBtn.addEventListener('click', function() {
          saveChatPlayerIdentity({ bioId: '' });
          try { injectUserBio(); } catch (e) {}
          toast('已清除当前聊天的玩家小抄选择', 'success');
          try { mask.remove(); } catch (e) {}
          setTimeout(function() { openUserBioLibraryDialog(panel); }, 180);
        });
        mask.querySelectorAll('.moon-ubio-toggle').forEach(function(tg) {
          tg.addEventListener('click', function() {
            const id = tg.getAttribute('data-id'); const lib2 = getUserBioLibrary(); const target = lib2.userBios[id];
            if (!target) return;
            const enable = id !== getChatPlayerIdentity().bioId;
            const saved = saveChatPlayerIdentity({ bioId: enable ? id : '' });
            if (!saved) return;
            try { injectUserBio(); } catch (e) {}
            toast(enable ? '已记住：本聊天使用这份玩家设定' : '本聊天已停用这份玩家设定', 'success');
            try { mask.remove(); } catch (e) {}
            setTimeout(function() { openUserBioLibraryDialog(panel); }, 180);
          });
        });
        mask.querySelectorAll('.moon-ubio-view-btn').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id'); const lib2 = getUserBioLibrary(); const b = lib2.userBios[id];
            if (!b || !b.versions || !b.versions.current) return;
            const content = b.versions.current.content; const aud = b.audition && b.audition.latest ? b.audition.latest.content : '';
            showModalDialog('👁 ' + String(b.userName || '未命名玩家').replace(/</g, '&lt;'),
              '<div style="font-size:10.5px;color:#94a3b8;margin-bottom:4px;">当前小传版本</div>' +
              '<textarea readonly style="width:100%;box-sizing:border-box;min-height:180px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + String(content).replace(/</g, '&lt;') + '</textarea>' +
              (aud ? '<div style="font-size:10.5px;color:#94a3b8;margin:10px 0 4px 0;">🎬 最近一次试镜片段</div>' +
                '<textarea readonly style="width:100%;box-sizing:border-box;min-height:100px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + String(aud).replace(/</g, '&lt;') + '</textarea>' : ''),
              null, { parentMask: mask, confirmText: '返回小抄库' });
          });
        });
        mask.querySelectorAll('.moon-ubio-edit-btn').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id'); const lib2 = getUserBioLibrary(); const b = lib2.userBios[id];
            if (!b || !b.versions || !b.versions.current) return;
            const currentContent = String(b.versions.current.content || '');
            showModalDialogCancelable('✏️ 编辑玩家小抄',
              '<textarea id="moon-ubio-edit-ta" style="width:100%;box-sizing:border-box;min-height:220px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + currentContent.replace(/</g, '&lt;') + '</textarea>',
              function() {
                const m2 = mainDoc.getElementById('moon-modal-mask'); const ta = m2 ? m2.querySelector('#moon-ubio-edit-ta') : null;
                if (!ta) return;
                const v = String(ta.value || '').trim(); if (!v) { toast('内容不能为空', 'warning'); return false; }
                b.versions.current.content = v; b.versions.current.generatedAt = Date.now(); b.updatedAt = Date.now();
                if (!saveUserBioLibrary(lib2)) { toast('小抄保存失败', 'warning'); return false; }
                toast('已保存', 'success');
                openUserBioLibraryDialog(panel);
              },
              function() { toast('已取消', 'info'); },
              { parentMask: mask, confirmText: '保存', cancelText: '取消' });
          });
        });
        mask.querySelectorAll('.moon-ubio-del-btn').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const id = btn.getAttribute('data-id'); const lib2 = getUserBioLibrary(); const b = lib2.userBios[id];
            showModalDialogCancelable('🗑 确认删除', '<div style="font-size:12px;color:#fca5a5;line-height:1.7;">即将删除玩家小抄：<b>' + String(b && b.userName || '未命名').replace(/</g, '&lt;') + '</b><br>删除后无法恢复。<br><span style="color:#fbbf24;">确定继续吗？</span></div>',
              function() {
                const latest = getUserBioLibrary();
                delete latest.userBios[id];
                if (!saveUserBioLibrary(latest)) { toast('小抄删除失败', 'warning'); return false; }
                toast('已删除', 'success');
                openUserBioLibraryDialog(panel);
              },
              function() { toast('已取消', 'info'); },
              { parentMask: mask, confirmText: '确认删除', cancelText: '取消' });
          });
        });
      }
    });
  }

  function _ub_buildBioSys(wordLimit) {
    return ['你是一位剧本顾问。用户在扮演一个角色（玩家角色）。', '请根据用户提供的设定，提炼出一份「玩家角色灵魂小传」。', '输出 4 个板块，按顺序：', '[core personality] / [speech style] / [behavioral triggers] / [background hints]', '硬性要求：', '1. 不改变原设定中的身份、性别、称呼。', '2. 不虚构原设定没有的关键事实（如职业、亲属、重大经历）。', '3. 只做「提炼 + 强化演出感」，不替换设定。', '4. 总字数不超过 ' + wordLimit + ' 字。', '5. 只输出小传内容，不要 markdown、不要前言后记。'].join('\n');
  }
  function _ub_buildAuditionSys(scene, wordLimit) {
    return ['你是一位演员，扮演的是「玩家角色」。', '按灵魂小传演一段单人戏。', '场景：' + scene, '重点：第一人称内心戏 + 微反应 + 说话方式。', '不要替其他角色写动作或对白。', '不要写成读者视角的旁白，要沉浸在玩家角色的视角里。', '总字数不超过 ' + wordLimit + ' 字。'].join('\n');
  }
  function _ub_buildRevisionSys(feedback, wordLimit) {
    return ['用户对上一版玩家角色灵魂小传提出了修改意见：' + feedback, '请根据意见重写玩家角色灵魂小传。', '保留原有 4 板块结构：[core personality] / [speech style] / [behavioral triggers] / [background hints]', '总字数不超过 ' + wordLimit + ' 字。', '只输出修订后的小传内容。'].join('\n');
  }
  async function _ub_genBio(provider, wordLimit, useChat) {
    const personaData = collectCurrentPlayerPersona();
    if (!personaData.persona) throw new Error('当前 Persona 面板为空，请先在右侧填写玩家设定。');
    let chatHistory = '';
    if (useChat) {
      try {
        const ctx = getSTCtx();
        if (ctx && ctx.chat && ctx.chat.length) {
          const lines = []; let total = 0;
          for (let i = ctx.chat.length - 1; i >= 0 && total < 2400; i--) {
            const m = ctx.chat[i]; if (!m) continue;
            const role = m.is_user ? '玩家' : (personaData.name || '角色');
            let text = storyTextForPrompt(m.mes);
            if (!text) continue;
            if (text.length > 800) text = text.slice(0, 800) + '……';
            lines.unshift('【' + role + '】' + text); total += text.length;
          }
          chatHistory = lines.join('\n\n');
        }
      } catch (e) {}
    }
    const sys = _ub_buildBioSys(wordLimit);
    const user = '【玩家名字】' + personaData.name + '\n\n【Persona 设定原文】\n' + personaData.persona + (chatHistory ? '\n\n【最近对话参考（仅供了解玩家说话方式）】\n' + chatHistory : '') + '\n\n请提炼玩家角色的灵魂小传。';
    const reply = await callOpeningModel(provider, sys, user);
    let text = String(reply || '').trim();
    const m = text.match(/```(?:[a-zA-Z]*)?\s*([\s\S]*?)```/); if (m) text = m[1].trim();
    return text;
  }
  async function _ub_genAudition(provider, bio, scene, wordLimit) {
    const sys = _ub_buildAuditionSys(scene, wordLimit);
    const user = '【玩家角色灵魂小传】\n' + bio + '\n\n请开始你的单人演出。';
    const reply = await callOpeningModel(provider, sys, user);
    let text = String(reply || '').trim();
    const m = text.match(/```(?:[a-zA-Z]*)?\s*([\s\S]*?)```/); if (m) text = m[1].trim();
    return text;
  }
  async function _ub_reviseBio(provider, oldBio, feedback, wordLimit) {
    const sys = _ub_buildRevisionSys(feedback, wordLimit);
    const user = '【当前小传】\n' + oldBio + '\n\n请输出修订后的小传。';
    const reply = await callOpeningModel(provider, sys, user);
    let text = String(reply || '').trim();
    const m = text.match(/```(?:[a-zA-Z]*)?\s*([\s\S]*?)```/); if (m) text = m[1].trim();
    return text;
  }

function getUpdateConfig() {
  try {
    const raw = mainWin.localStorage.getItem(UPDATE_CONFIG_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      const savedUrl = String(o.url || '').trim();
      const normalizedSavedUrl = savedUrl.replace(/[?#].*$/, '');
      // 为了绕开 jsDelivr 的 12 小时分支缓存，有人会手动把地址改成写死标签/提交的形式
      // （@v4.8.9、@2f87934…）。那种地址是冻住的，升级完不会自己往前走，
      // 于是永远停在那一版——这里把它认出来，改回默认地址，让更新重新流动起来。
      const pinnedRef = /^https?:\/\/(?:cdn|fastly)\.jsdelivr\.net\/gh\/akashrtgsakghr-hub\/galgame-card-update@(?!main(?:\/|$))[^\/]+\/moon-phase\.js$/i.test(normalizedSavedUrl);
      // 老默认（官方直连）也一起迁到新默认：默认源换成国内反代以后，
      // 存过旧默认的人不该被困在一条国内不通的地址上。
      const oldDefault = normalizedSavedUrl === OLD_DEFAULT_UPDATE_URL || normalizedSavedUrl === LEGACY_DEFAULT_UPDATE_URL;
      const updateUrl = !savedUrl || oldDefault || pinnedRef ? DEFAULT_UPDATE_URL : savedUrl;
      return {
        url: updateUrl,
        autoCheck: o.autoCheck !== false,
        mirrorFallback: o.mirrorFallback !== false
      };
    }
  } catch (e) {}
  return { url: DEFAULT_UPDATE_URL, autoCheck: true, mirrorFallback: true };
}

function saveUpdateConfig(cfg) {
  try { mainWin.localStorage.setItem(UPDATE_CONFIG_KEY, JSON.stringify(cfg)); } catch (e) {}
}

// ─────────────────────────────────────────────────────────────
// 更新线路兜底：先走官方直连，直连不通才换国内镜像；全部失败给明确提示
// ─────────────────────────────────────────────────────────────
const UPDATE_DIRECT_TIMEOUT = 8000;   // 直连等待上限（超时即判定不通）
const UPDATE_MIRROR_TIMEOUT = 15000;  // 镜像等待上限
const UPDATE_TOTAL_BUDGET = 45000;    // 整条链路的总等待上限，超过就不再起新的线路
const UPDATE_LAST_GOOD_KEY = 'moon_phase_update_last_good_source';

function _updEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function _updLastGoodSource() {
  try { return String(mainWin.localStorage.getItem(UPDATE_LAST_GOOD_KEY) || ''); } catch (e) { return ''; }
}

// 把各种 GitHub 直链还原成 owner/repo/branch/path，用于拼镜像地址
function _parseGithubSource(url) {
  const raw = String(url || '').trim().replace(/[?#].*$/, '');
  let m = raw.match(/^https?:\/\/raw\.githubusercontent\.com\/([^\/]+)\/([^\/]+)\/([^\/]+)\/(.+)$/i);
  if (m) return { owner: m[1], repo: m[2], branch: m[3], path: m[4] };
  m = raw.match(/^https?:\/\/cdn\.jsdelivr\.net\/gh\/([^\/]+)\/([^@\/]+)@([^\/]+)\/(.+)$/i);
  if (m) return { owner: m[1], repo: m[2], branch: m[3], path: m[4] };
  m = raw.match(/^https?:\/\/raw\.gitmirror\.com\/([^\/]+)\/([^\/]+)\/([^\/]+)\/(.+)$/i);
  if (m) return { owner: m[1], repo: m[2], branch: m[3], path: m[4] };
  m = raw.match(/^https?:\/\/(?:ghfast\.top|gh-proxy\.com|ghproxy\.net|gh-proxy\.net)\/https?:\/\/raw\.githubusercontent\.com\/([^\/]+)\/([^\/]+)\/([^\/]+)\/(.+)$/i);
  if (m) return { owner: m[1], repo: m[2], branch: m[3], path: m[4] };
  return null;
}

// 线路的显示名与类型，按地址认——默认更新源本身就是反代，不能再假设「第一项 = 官方直连」
function updateSourceLabel(url) {
  const s = String(url || '');
  if (/^https?:\/\/raw\.githubusercontent\.com\//i.test(s)) return '官方直连';
  if (/gh-proxy\.com/i.test(s)) return '国内镜像 · gh-proxy';
  if (/ghproxy\.net/i.test(s)) return '国内镜像 · ghproxy.net';
  if (/jsdelivr\.net/i.test(s)) return '国内镜像 · jsDelivr';
  return '更新源';
}

// 只有「已知的加速镜像」算 mirror；自己填的地址、官方直连都按直连对待（超时更短，也不写进优先线路）
function updateSourceKind(url) {
  const s = String(url || '');
  if (/(?:^|\/\/)(?:gh-proxy\.com|ghproxy\.net|cdn\.jsdelivr\.net|fastly\.jsdelivr\.net)\//i.test(s)) return 'mirror';
  return 'direct';
}

// 生成线路表：最近可用线路 → 官方直连 → 国内镜像（同一地址自动去重）
function buildUpdateSourceChain(primaryUrl, preferUrl) {
  const chain = [];
  const seen = {};
  // 曾经这里给每条地址加过一次 ?mpcb=<时间戳>，想靠查询串穿掉 CDN 缓存。
  // 实测无效：jsDelivr 按路径缓存，查询串不进缓存键，带不带参数返回同一个 age、同一个版本；
  // 反面副作用是「第一项必须是官方直连」这类判断会被参数尾巴搞乱，所以整段撤掉。
  function add(url, label, kind) {
    const u = String(url || '').trim();
    if (!u || seen[u]) return;
    seen[u] = 1;
    chain.push({ url: u, label: label, kind: kind });
  }
  const primary = String(primaryUrl || DEFAULT_UPDATE_URL).trim();
  const prefer = String(preferUrl || '').trim();
  // 「上次可用的线路」如果是 jsDelivr，不再放第一位：
  // 它的 @main 会把上一版压 12 小时，排在最前面时最容易被旧副本骗成「已是最新」。
  if (prefer && prefer !== primary && !/jsdelivr\.net/i.test(prefer)) add(prefer, '上次可用的线路', 'prefer');
  // 默认更新源本身就是国内的 GitHub 反代（见 00-head 里的 DEFAULT_UPDATE_URL），
  // 所以「第一项」不一定是官方直连，标签按地址认，别写死。
  add(primary, updateSourceLabel(primary), updateSourceKind(primary));
  const gh = _parseGithubSource(primary);
  if (gh) {
    const base = gh.owner + '/' + gh.repo;
    const raw = 'https://raw.githubusercontent.com/' + base + '/' + gh.branch + '/' + gh.path;
    // 反代排前面：缓存只有分钟级，推完一两分钟就能拿到新版，不像 jsDelivr 那样压 12 小时。
    add('https://gh-proxy.com/' + raw, '国内镜像 · gh-proxy', 'mirror');
    add('https://ghproxy.net/' + raw, '国内镜像 · ghproxy.net', 'mirror');
    // 官方直连排在反代后面：国内不挂梯子时它基本不通，但挂了梯子它是最快、最可信的一条。
    add(raw, '官方直连', 'direct');
    // jsDelivr 挪到最后兜底：@main 是可变动地址，边缘缓存 12 小时（s-maxage=43200），
    // 作者刚推完，它往往还在发上一个版本的副本。放在前面会让人永远看到「已是最新」。
    add('https://cdn.jsdelivr.net/gh/' + base + '@' + gh.branch + '/' + gh.path, '国内镜像 · jsDelivr', 'mirror');
    add('https://fastly.jsdelivr.net/gh/' + base + '@' + gh.branch + '/' + gh.path, '国内镜像 · jsDelivr Fastly', 'mirror');
  }
  return chain;
}

// 只读文件开头的那一段就收手：版本号和更新公告都写在 00-head.js 里，前 128KB 足够。
// 手机弱网下把 1.2MB 的脚本整包下五遍，光「检查更新」就能等到超时——这正是一些人
// 手机上一直转圈、最后被当成「没有更新」的原因。真正要升级时再整包下载。
const UPDATE_PROBE_BYTES = 131072;

async function readHeadWithLimit(res, limitBytes) {
  const body = res && res.body;
  if (!body || typeof body.getReader !== 'function' || typeof TextDecoder !== 'function') {
    return await res.text();
  }
  const limit = Math.max(4096, limitBytes || UPDATE_PROBE_BYTES);
  const reader = body.getReader();
  const dec = new TextDecoder('utf-8');
  let buf = '', bytes = 0, ended = false;
  try {
    while (!ended) {
      const step = await reader.read();
      if (step.done) break;
      const value = step.value;
      if (value && value.byteLength) {
        bytes += value.byteLength;
        buf += dec.decode(value, { stream: true });
        // 读到版本号 + 完整公告（DEFAULT_UPDATE_URL 紧跟在 MOON_FORMULA_CHANGELOG 之后），或者读够了，就不再往下拉
        if ((/MOON_FORMULA_VERSION\s*=/.test(buf) && (/DEFAULT_UPDATE_URL\s*=/.test(buf) || /MOON_FORMULA_CHANGELOG\s*=\s*"(?:\\.|[^"\\])*"\s*;/.test(buf))) || bytes >= limit) break;
      }
    }
  } finally {
    try { await reader.cancel(); } catch (e) {}
  }
  return buf;
}

// 单次请求：带超时，可选「只要开头一段」（Range）
async function fetchOnceText(url, limit, probeBytes, withRange) {
  const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
  let timer = null;
  if (ctrl) timer = setTimeout(function() { try { ctrl.abort(); } catch (e) {} }, limit);
  try {
    const init = { cache: 'no-store' };
    if (ctrl) init.signal = ctrl.signal;
    // 只取开头时先商量一下 Range：反代支持就直接回一小段（实测 gh-proxy 93ms / 60KB），
    // 不支持也无所谓，下面读流时照样会在看到版本号的地方停手。
    if (withRange && probeBytes) init.headers = { Range: 'bytes=0-' + (Math.max(4096, probeBytes) - 1) };
    const res = await fetch(url, init);
    if (!res) throw new Error('没有收到响应');
    if (!res.ok) throw new Error('HTTP ' + res.status + (res.status === 404 ? '（文件不存在或分支名变了）' : ''));
    const text = probeBytes ? await readHeadWithLimit(res, probeBytes) : await res.text();
    if (!text || !String(text).trim()) throw new Error('返回内容为空');
    return String(text);
  } finally { if (timer) clearTimeout(timer); }
}

// 带超时的单线路下载：卡住不动也能在限定时间内放弃，避免永远转圈
async function fetchTextWithTimeout(url, timeoutMs, note, probeBytes) {
  const limit = Math.max(3000, timeoutMs || UPDATE_DIRECT_TIMEOUT);
  const looksNetwork = function(e) { return /Failed to fetch|NetworkError|Load failed|network/i.test(String((e && e.message) || e)); };
  try {
    return await fetchOnceText(url, limit, probeBytes, true);
  } catch (e) {
    // 有的浏览器会把带 Range 的请求当非简单请求去预检，预检不过就整个失败；
    // 这时去掉 Range 再试一次，宁可多下一点，也别把一条本来能用的线路判死。
    if (probeBytes && looksNetwork(e)) {
      try { return await fetchOnceText(url, limit, probeBytes, false); } catch (e2) { e = e2; }
    }
    if (e && (e.name === 'AbortError' || /aborted/i.test(String(e.message || '')))) {
      throw new Error('连接超时（' + Math.round(limit / 1000) + ' 秒无响应' + (note ? '，' + note : '') + '）');
    }
    const msg = String((e && e.message) || e || '未知错误');
    if (looksNetwork(e)) throw new Error('网络不通（可能被拦截或 DNS 解析失败）');
    throw new Error(msg);
  }
}

// 按线路表依次尝试；返回 {text,url,label,kind,attempts,switched,stale}，全失败时抛错并带 attempts
// o.accept(text) 做「新鲜度校验」：镜像有缓存，拿到旧版本时返回 false 就继续换下一条；
// 若所有线路都只有旧内容，则把第一次拿到的旧内容作为兜底返回（stale:true）。
async function fetchUpdateSource(opts) {
  const o = opts || {};
  const primary = String(o.primaryUrl || DEFAULT_UPDATE_URL).trim();
  const cfg = getUpdateConfig();
  const allowMirror = cfg.mirrorFallback !== false && o.allowMirror !== false;
  const chain = buildUpdateSourceChain(primary, o.preferUrl);
  const attempts = [];
  const budget = typeof o.budgetMs === 'number' ? o.budgetMs : UPDATE_TOTAL_BUDGET;
  const startedAt = Date.now();
  let staleResult = null;
  for (let i = 0; i < chain.length; i++) {
    const item = chain[i];
    if (!allowMirror && item.url !== primary) continue;
    // 已经等太久就不再起新线路，避免加载框一直转；把剩下的记为「已跳过」
    if (attempts.length > 0 && Date.now() - startedAt > budget) {
      attempts.push({ label: item.label, url: item.url, ok: false, skipped: true, error: '已跳过（前面的线路等太久，不想让你一直转圈）' });
      continue;
    }
    if (typeof o.onBeforeAttempt === 'function') { try { o.onBeforeAttempt(item, attempts.length); } catch (e) {} }
    const timeout = item.kind === 'mirror' ? UPDATE_MIRROR_TIMEOUT : UPDATE_DIRECT_TIMEOUT;
    try {
      // 只在「查版本」时用探头模式（读开头一段就够）；.json 源结构不一样，仍旧整包读。
      const probeBytes = (o.probe === true && !/\.json(\?|$)/i.test(item.url)) ? UPDATE_PROBE_BYTES : 0;
      const text = await fetchTextWithTimeout(item.url, timeout, item.kind === 'mirror' ? '' : '直连被墙时属正常现象', probeBytes);
      let fresh = true;
      if (typeof o.accept === 'function') { try { fresh = o.accept(text, item) !== false; } catch (e) { fresh = true; } }
      if (!fresh) {
        attempts.push({ label: item.label, url: item.url, ok: false, stale: true, error: '拿到的是旧缓存，正在找更新的线路' });
        if (!staleResult) staleResult = { text: text, url: item.url, label: item.label, kind: item.kind };
        continue;
      }
      attempts.push({ label: item.label, url: item.url, ok: true });
      // jsDelivr 不记成「下次优先」：它最容易给旧副本，记下来只会让下一次检查先撞一次墙。
      if (item.kind === 'mirror' && !/jsdelivr\.net/i.test(String(item.url || ''))) { try { mainWin.localStorage.setItem(UPDATE_LAST_GOOD_KEY, item.url); } catch (e) {} }
      return { text: text, url: item.url, label: item.label, kind: item.kind, attempts: attempts, switched: attempts.length > 1 };
    } catch (e) {
      attempts.push({ label: item.label, url: item.url, ok: false, error: String((e && e.message) || e) });
    }
  }
  if (staleResult) {
    return { text: staleResult.text, url: staleResult.url, label: staleResult.label, kind: staleResult.kind, attempts: attempts, switched: attempts.length > 1, stale: true };
  }
  const err = new Error('所有更新线路都连不上');
  err.attempts = attempts;
  throw err;
}

function compareVersions(a, b) {
  const pa = String(a).split('.').map(function(x) { return parseInt(x, 10) || 0; });
  const pb = String(b).split('.').map(function(x) { return parseInt(x, 10) || 0; });
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0, vb = pb[i] || 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

async function checkForUpdates(silent) {
  const cfg = getUpdateConfig();
  if (!cfg.url) {
    if (!silent) openUpdateConfigDialog(null);
    return null;
  }
  if (!silent) showLoadingDialog('正在读取最新版本与更新公告…');
  try {
    const got = await fetchUpdateSource({
      primaryUrl: cfg.url,
      preferUrl: _updLastGoodSource(),
      // 查版本只需要文件开头（版本号 + 公告），不用把 1.2MB 整包拉下来；
      // 真确定要升级时，下载那一步再整包下。
      probe: true,
      onBeforeAttempt: function(item, tried) {
        if (silent || !tried) return;
        updateLoadingDialogText('直连没接通，正在换「' + item.label + '」…');
      },
      accept: function(text, item) {
        // 镜像有缓存：拿到比当前更旧的版本就继续换线，别让玩家以为「已是最新」。
        // 版本「相同」也不一定可信——jsDelivr 的 @main 会把上一版压 12 小时，
        // 它返回的「和当前一样」很可能是旧副本，所以只要后面还有别的线路就继续试。
        const t = String(text);
        let m = t.match(/MOON_FORMULA_VERSION\s*=\s*['"]([^'"]+)['"]/);
        if (!m) {
          try { const j = JSON.parse(t); if (j && j.version) m = [null, String(j.version)]; } catch (e) {}
        }
        // 连版本号都读不出来，说明这条线给的可能是被拦页/错误页，直接换下一条；
        // 以前的写法在这一步默认可信，结果整条链路「看起来很成功」，更新检查却静默收场。
        if (!m) return false;
        const cmp = compareVersions(m[1], MOON_FORMULA_VERSION);
        if (cmp !== 0) return cmp > 0;
        const fromJsdelivr = item && /jsdelivr\.net/i.test(String(item.url || ''));
        return !fromJsdelivr;
      }
    });
    if (got.switched && !silent) toast('默认线路没接通，已自动改用「' + got.label + '」', 'info');
    const text = got.text;
    let remoteVersion = '', remoteInfo = '';
    try {
      const json = JSON.parse(text);
      if (json && json.version) {
        remoteVersion = String(json.version);
        remoteInfo = String(json.info || json.changelog || '');
      }
    } catch (e) {}
    if (!remoteVersion) {
      const m = text.match(/MOON_FORMULA_VERSION\s*=\s*['"]([^'"]+)['"]/);
      if (m) remoteVersion = m[1];
    }
    if (!remoteInfo) {
      /* 支持单行与多行 "+" 拼接的 MOON_FORMULA_CHANGELOG，保证拉取完整更新公告而非只截第一行 */
      const blockMatch = text.match(/MOON_FORMULA_CHANGELOG\s*=\s*([\s\S]*?);/);
      if (blockMatch && blockMatch[1]) {
        const parts = [];
        const strRe = /"(?:\\.|[^"\\])*"/g;
        let sm;
        while ((sm = strRe.exec(blockMatch[1])) !== null) {
          try { parts.push(JSON.parse(sm[0])); } catch (e) {}
        }
        if (parts.length) remoteInfo = parts.join('');
      }
    }
    if (!remoteVersion) {
      if (!silent) showModalDialog('版本检查失败', '<div style="line-height:1.8;">更新源能连上，但里面没有版本号。<br>可能这个地址不是脚本源码，请在「⚙️ 更新设置」里换一个直链。</div>', null, { confirmText: '关闭' });
      return null;
    }
    const cmp = compareVersions(remoteVersion, MOON_FORMULA_VERSION);
    if (cmp > 0) {
      _cachedUpdateInfo = { version: remoteVersion, info: remoteInfo, url: cfg.url, resolvedUrl: got.url, sourceLabel: got.label, sourceKind: got.kind, switched: !!got.switched };
      try { refreshPanel(); } catch (e) {}
      if (!silent) showUpdateAvailableDialog(_cachedUpdateInfo);
      return _cachedUpdateInfo;
    }
    _cachedUpdateInfo = null;
    try { refreshPanel(); } catch (e) {}
    if (!silent) {
      if (got.stale) {
        // 「没查到」和「真的是最新」是两件事，别混成一句「已是最新」把人堵死。
        showUpdateStaleDialog(remoteVersion, got);
      } else {
        showModalDialog('版本检查结果', '<div style="line-height:1.8;">当前版本：<b style="color:#f472d0;">v' + MOON_FORMULA_VERSION + '</b><br>最新版本：<b style="color:#f472d0;">v' + remoteVersion + '</b><br><span style="color:#94a3b8;font-size:10.5px;">线路：' + _updEsc(got.label) + '</span><br><br>你现在使用的已经是最新版本。</div>', null, { confirmText: '关闭' });
      }
    }
    return null;
  } catch (e) {
    if (!silent) showUpdateConnectFailedDialog('版本检查失败', '检查新版本需要联网，现在所有线路都没接通。', e.attempts, function() { checkForUpdates(false); });
    return null;
  } finally { if (!silent) closeLoadingDialog(); }
}

// 线路全部失败时的提示：列出试过哪几条线、各自为什么失败，并给「重试 / 换源」
function _updateAttemptsHtml(attempts) {
  if (!attempts || !attempts.length) return '';
  let rows = '';
  attempts.forEach(function(a) {
    const ok = !!a.ok;
    const color = ok ? '#6ee7b7' : (a.skipped ? '#94a3b8' : '#f87171');
    const mark = ok ? '✅ ' : (a.skipped ? '⏭ ' : '⛔ ');
    rows += '<div style="padding:6px 0;border-bottom:1px dashed rgba(148,163,184,0.15);">' +
      '<div style="color:' + color + ';font-weight:600;">' + mark + _updEsc(a.label) + '</div>' +
      (a.error ? '<div style="color:#94a3b8;font-size:10px;margin-top:2px;">' + _updEsc(a.error) + '</div>' : '') +
    '</div>';
  });
  return '<div style="padding:8px 10px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:9px;font-size:10.5px;line-height:1.5;margin:8px 0 10px;">' + rows + '</div>';
}

function showUpdateConnectFailedDialog(title, lead, attempts, onRetry) {
  const html = '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.7;">' + lead + '</div>' +
    _updateAttemptsHtml(attempts) +
    '<div style="font-size:10.5px;color:#94a3b8;line-height:1.7;">' +
      '可以这样救：<br>' +
      '1️⃣ 过一会儿点「🔄 再试一次」；<br>' +
      '2️⃣ 开了加速器 / 梯子的先关掉或换个节点；<br>' +
      '3️⃣ 还是不行就点「⚙️ 换源」，把更新源换成 jsDelivr 镜像地址。' +
    '</div>';
  showModalDialogCancelable(title, html,
    function() { if (typeof onRetry === 'function') { try { onRetry(); } catch (e) {} } },
    function() {},
    { confirmText: '🔄 再试一次', cancelText: '关闭',
      onOpen: function(mask) {
        try {
          const cancelBtn = mask.querySelector('#moon-modal-cancel');
          const row = cancelBtn ? cancelBtn.parentNode : null;
          if (!row) return;
          const btn = mainDoc.createElement('button');
          btn.textContent = '⚙️ 换源';
          btn.style.cssText = 'flex:0 0 auto;padding:10px 12px;border-radius:9px;border:1px solid rgba(148,163,184,0.3);background:#1e293b;color:#cbd5e1;font-size:12px;cursor:pointer;font-family:inherit;font-weight:600;';
          btn.addEventListener('click', function() {
            try { mask.remove(); } catch (e) {}
            setTimeout(function() { openUpdateConfigDialog(null); }, 150);
          });
          row.appendChild(btn);
        } catch (e) {}
      } });
}

// 「线路只给旧副本」时的提示：把「没查到」和「真的是最新」分开说，
// 顺手给出换源入口——很多人就是卡在这一步，以为作者没更新。
function showUpdateStaleDialog(remoteVersion, got) {
  const html =
    '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.8;">' +
      '当前版本：<b style="color:#f472d0;">v' + _updEsc(MOON_FORMULA_VERSION) + '</b><br>' +
      '查到的版本：<b style="color:#fbbf24;">v' + _updEsc(remoteVersion) + '</b>' +
      (got && got.label ? '<br><span style="font-size:10.5px;color:#64748b;">线路：' + _updEsc(got.label) + '</span>' : '') +
    '</div>' +
    '<div style="margin-top:10px;padding:9px 11px;background:#171a22;border:1px solid rgba(251,191,36,0.28);border-radius:9px;font-size:10.5px;color:#cbd5e1;line-height:1.75;">' +
      '这条线路给的是<b style="color:#fbbf24;">缓存副本</b>。jsDelivr 的 @main 会把上一版压 12 小时（实测），' +
      '所以「查不到新版本」不等于作者没更新。<br>' +
      '1️⃣ 过几分钟点「🔄 再查一次」；<br>' +
      '2️⃣ 点「⚙️ 换源」，在更新地址里贴镜像直链（国内更快，也更及时）；<br>' +
      '3️⃣ 或者直接用最新的导入文件重装一次。' +
    '</div>';
  showModalDialogCancelable('📡 这次没查到更新的版本', html,
    function() { try { checkForUpdates(false); } catch (e) {} },
    function() {},
    { confirmText: '🔄 再查一次', cancelText: '关闭',
      onOpen: function(mask) {
        try {
          const cancelBtn = mask.querySelector('#moon-modal-cancel');
          const row = cancelBtn ? cancelBtn.parentNode : null;
          if (!row) return;
          const btn = mainDoc.createElement('button');
          btn.textContent = '⚙️ 换源';
          btn.style.cssText = 'flex:0 0 auto;padding:10px 12px;border-radius:9px;border:1px solid rgba(148,163,184,0.3);background:#1e293b;color:#cbd5e1;font-size:12px;cursor:pointer;font-family:inherit;font-weight:600;';
          btn.addEventListener('click', function() {
            try { mask.remove(); } catch (e) {}
            setTimeout(function() { openUpdateConfigDialog(null); }, 150);
          });
          row.appendChild(btn);
        } catch (e) {}
      } });
}

let _lastAutoUpdateCheckAt = 0;
function maybeAutoCheckUpdates() {
  try {
    if (_cachedUpdateInfo) return;
    const cfg = getUpdateConfig();
    if (!cfg || !cfg.autoCheck || !cfg.url) return;
    const now = Date.now();
    if (now - _lastAutoUpdateCheckAt < 10 * 60 * 1000) return;
    _lastAutoUpdateCheckAt = now;
    checkForUpdates(true);
  } catch (e) {}
}

function showUpdateAvailableDialog(remote) {
  const html =
    '<div style="font-size:12px;color:#cbd5e1;line-height:1.8;margin-bottom:10px;">' +
      '发现新版本：<b style="color:#fde047;">v' + _updEsc(remote.version) + '</b>　<span style="color:#94a3b8;font-size:11px;">（当前 v' + _updEsc(MOON_FORMULA_VERSION) + '）</span>' +
      (remote.sourceLabel ? '<br><span style="font-size:10.5px;color:#64748b;">更新线路：' + _updEsc(remote.sourceLabel) + (remote.switched ? '（默认线路不通，已自动切换）' : '') + '</span>' : '') +
    '</div>' +
    (remote.info
      ? '<div style="font-size:11px;font-weight:600;color:#ebd0df;margin-bottom:5px;">📢 v' + _updEsc(remote.version) + ' 最新更新公告</div>' +
        '<div style="padding:10px 12px;background:#171a22;border:1px solid rgba(148,163,184,0.18);border-radius:9px;font-size:11px;color:#cbd5e1;line-height:1.75;max-height:260px;overflow-y:auto;margin-bottom:10px;white-space:pre-wrap;">' + String(remote.info).replace(/</g, '&lt;') + '</div>'
      : '<div style="padding:9px 11px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:9px;font-size:11px;color:#94a3b8;margin-bottom:10px;">远端暂未附带公告正文，可以直接一键更新体验最新改动。</div>') +
    '<div style="font-size:10.5px;color:#64748b;line-height:1.6;">点「🚀 一键更新」会自动下载新版并覆盖写入，完成后会自动刷新页面生效，无需手动刷新（原有存档与设置不受影响）。</div>';
  showModalDialogCancelable('✨ 发现新版本 v' + remote.version, html,
    function() { doAutoUpdate(remote); },
    function() { toast('已取消更新', 'info'); },
    { confirmText: '🚀 一键更新', cancelText: '稍后再说' });
}

function showUpdateAnnouncementOnce() {
  let firstRunDone = false;
  let lastAnnouncedVersion = '';
  try {
    const ls = mainWin.localStorage || localStorage;
    firstRunDone = ls.getItem(FIRST_RUN_KEY) === '1';
    lastAnnouncedVersion = ls.getItem(LAST_UPDATE_ANNOUNCEMENT_VERSION_KEY) || '';
    // 新安装走首次启动引导，不再重复弹出版本更新公告。
    if (!firstRunDone) {
      ls.setItem(LAST_UPDATE_ANNOUNCEMENT_VERSION_KEY, MOON_FORMULA_VERSION);
      return false;
    }
    if (lastAnnouncedVersion === MOON_FORMULA_VERSION) return false;
    ls.setItem(LAST_UPDATE_ANNOUNCEMENT_VERSION_KEY, MOON_FORMULA_VERSION);
  } catch (e) { return false; }

  const safeVersion = String(MOON_FORMULA_VERSION).replace(/[&<>"']/g, function(ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
  const safeInfo = String(MOON_FORMULA_CHANGELOG || '本次更新已完成。')
    /* 公告在源码里写成 \\n 是为了让远端用 JSON.parse 解析；本地直接读常量时
       拿到的是字面反斜杠+n，这里还原成真换行，否则公告会带着 \n 显示。 */
    .replace(/\\n/g, '\n')
    .replace(/[&<>"']/g, function(ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  const html = '<div style="font-size:12px;color:#cbd5e1;line-height:1.8;margin-bottom:10px;">' +
    '已更新至 <b style="color:#fde047;">v' + safeVersion + '</b></div>' +
    '<div style="padding:10px 12px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:9px;font-size:11.5px;color:#cbd5e1;line-height:1.8;white-space:pre-wrap;">' +
    safeInfo + '</div>';
  showModalDialog('📢 更新公告', html, null, { confirmText: '知道了' });
  return true;
}

async function doAutoUpdate(remote) {
  if (!remote || !remote.url) { toast('无更新源', 'warning'); return; }

  showLoadingDialog('正在下载新版本…');
  let code = '';
  let got = null;
  try {
    got = await fetchUpdateSource({
      primaryUrl: remote.url,
      preferUrl: remote.resolvedUrl || _updLastGoodSource(),
      onBeforeAttempt: function(item, tried) {
        updateLoadingDialogText(tried ? '直连没接通，正在换「' + item.label + '」下载…' : '正在通过「' + item.label + '」下载新版本…');
      },
      accept: function(text) {
        // 必须是脚本本体，且版本不低于公告版本，否则继续换线（镜像缓存旧文件时很有用）
        let body = String(text);
        try {
          const j = JSON.parse(body);
          if (j && typeof j.content === 'string') body = j.content;
          else if (j && typeof j.script === 'string') body = j.script;
          else if (j && typeof j.code === 'string') body = j.code;
        } catch (e) {}
        const m = body.match(/MOON_FORMULA_VERSION\s*=\s*['"]([^'"]+)['"]/);
        if (!m) return false;
        return compareVersions(m[1], remote.version) >= 0;
      }
    });
    code = got.text;
  } catch (e) {
    closeLoadingDialog();
    showUpdateConnectFailedDialog('下载失败',
      '<b style="color:#f87171;">新版本没下载下来。</b><br>下面这些线路都试过了，全部没接通：',
      (e && e.attempts) || [],
      function() { doAutoUpdate(remote); });
    return;
  }
  closeLoadingDialog();

  // 若是 JSON 包装，尝试取出脚本正文
  try {
    const json = JSON.parse(code);
    if (json && typeof json.content === 'string') code = json.content;
    else if (json && typeof json.script === 'string') code = json.script;
    else if (json && typeof json.code === 'string') code = json.code;
  } catch (e) {}

  code = String(code || '').trim();
  if (!code || code.length < 500) {
    showModalDialog('下载内容异常',
      '<div style="line-height:1.8;">从「' + _updEsc(got ? got.label : '更新源') + '」拿到的东西不是脚本本体（长度只有 ' + code.length + ' 字符）。<br>' +
      '一般是更新源地址指错了文件，去「⚙️ 换源」里确认一下链接。</div>',
      null, { confirmText: '关闭' });
    return;
  }
  const verMatch = code.match(/MOON_FORMULA_VERSION\s*=\s*['"]([^'"]+)['"]/);
  if (!verMatch || compareVersions(verMatch[1], remote.version) < 0) {
    showModalDialog('下载内容对不上',
      '<div style="line-height:1.8;">下载到的版本号是 <b>' + _updEsc(verMatch ? verMatch[1] : '未标注') + '</b>，' +
      '但公告说是 <b>v' + _updEsc(remote.version) + '</b>。<br>' +
      '多半是镜像缓存了旧文件，等几分钟再试一次就好。</div>',
      null, { confirmText: '关闭' });
    return;
  }

  showLoadingDialog('正在写入更新…');
  /* 先在宿主 localStorage 记一笔「更新完成待自动刷新」：
     酒馆助手改写脚本树时可能当场销毁当前 iframe，导致 iframe 内的定时器来不及执行；
     新脚本加载后读到这笔标记也能自动补刷一次，确保无需手动刷新。 */
  try {
    const lsPre = (mainWin && mainWin.localStorage) || localStorage;
    if (lsPre) lsPre.setItem(AUTORELOAD_KEY, String(remote.version || '1'));
  } catch (e) {}
  let okTH = false;
  try { okTH = await tryApplyUpdateViaTavernHelper(code); } catch (e) { _autoUpdateScriptWriteDiagnostic = '酒馆助手脚本写入接口报错：' + String(e && e.message || e); try { console.warn('[Moon] TavernHelper 脚本更新接口失败:', e); } catch (e2) {} }
  const okLS = okTH ? false : tryApplyUpdateToStorage(code);
  let okIDB = false;
  if (!okTH) { try { okIDB = await tryApplyUpdateToIndexedDB(code); } catch (e) {} }
  closeLoadingDialog();

  if (okTH || okLS || okIDB) {
    _cachedUpdateInfo = null;
    toast('已更新至 v' + String(remote.version || '') + '，即将自动刷新页面…', 'success');
    /* 关键修复：不要在 reload() 真正执行前就删掉 AUTORELOAD_KEY 或提前锁死新版本的 sessionStorage 闸门！
       酒馆助手覆盖脚本时会立刻销毁旧脚本 iframe，挂在旧 iframe 闭包里的 setTimeout 可能被浏览器静默取消；
       保留 AUTORELOAD_KEY 直到 reload() 真正触发那一刻才清，这样就算旧 iframe 被提前销毁，
       新版本脚本挂载后仍能在 A2-boot.js 里读到标记并稳稳自动补刷一次。 */
    const targetVer = String(remote.version || '');
    const doReloadNow = function() {
      try {
        const lsDone = (mainWin && mainWin.localStorage) || localStorage;
        if (lsDone) lsDone.removeItem(AUTORELOAD_KEY);
        const ssDone = (mainWin && mainWin.sessionStorage) || sessionStorage;
        if (ssDone && targetVer) ssDone.setItem('moon_phase_reload_gate_version_' + targetVer, '1');
      } catch (e) {}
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
    };
    const hostSetTimeout = (mainWin && typeof mainWin.setTimeout === 'function')
      ? function(fn, ms) { return mainWin.setTimeout(fn, ms); }
      : setTimeout;
    hostSetTimeout(doReloadNow, 420);
    return;
  }

  /* 写入失败时撤回待刷标记，避免下一次加载误刷 */
  try {
    const lsFail = (mainWin && mainWin.localStorage) || localStorage;
    if (lsFail) lsFail.removeItem(AUTORELOAD_KEY);
  } catch (e) {}

  // 降级：复制到剪贴板
  let copied = false;
  try {
    if (mainWin.navigator && mainWin.navigator.clipboard) {
      await mainWin.navigator.clipboard.writeText(code);
      copied = true;
    }
  } catch (e) {}
  showModalDialog('⚠️ 自动写入失败',
    '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.7;">' +
      '未能确认新脚本已经写入。' +
      (_autoUpdateScriptWriteDiagnostic ? '<br><span style="color:#fbbf24;">原因：' + String(_autoUpdateScriptWriteDiagnostic).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</span>' : '') +
      (copied ? '<br><b style="color:#6ee7b7;">新脚本已复制到剪贴板。</b>' : '') +
      '<br>请打开「酒馆助手 → 脚本管理」，找到本脚本，把新内容粘贴进去并保存。<br>' +
      '<span style="color:#fbbf24;">保存后本脚本会在下次加载时自动刷新页面。</span></div>',
    null, { confirmText: '知道了' });
}

// 通过酒馆助手公开脚本树接口更新自身，避免依赖酒馆内部 localStorage/IndexedDB 结构。
let _autoUpdateScriptWriteDiagnostic = '';
async function tryApplyUpdateViaTavernHelper(code) {
  const fixedScriptId = 'e22f244b-70e1-448e-b24e-5a9b36c48484';
  const types = ['global', 'preset', 'character'];
  const scopes = [];
  try { scopes.push(window); } catch (e) {}
  try { if (mainWin && scopes.indexOf(mainWin) < 0) scopes.push(mainWin); } catch (e) {}
  try { if (mainWin && mainWin.top && scopes.indexOf(mainWin.top) < 0) scopes.push(mainWin.top); } catch (e) {}
  const apis = [];
  const addApi = function(owner, api) {
    if (!api || typeof api.getScriptTrees !== 'function' || typeof api.updateScriptTreesWith !== 'function') return;
    if (apis.some(function(item) { return item.api === api; })) return;
    apis.push({ owner: owner, api: api });
  };
  scopes.forEach(function(scope) {
    try { addApi(scope, scope); } catch (e) {}
    try { addApi(scope.TavernHelper, scope.TavernHelper); } catch (e) {}
  });
  if (!apis.length) {
    _autoUpdateScriptWriteDiagnostic = '当前页面没有找到酒馆助手公开的脚本树读写接口。';
    return false;
  }

  let runtimeScriptId = '', runtimeScriptName = '';
  scopes.forEach(function(scope) {
    try { if (!runtimeScriptId && typeof scope.getScriptId === 'function') runtimeScriptId = String(scope.getScriptId() || ''); } catch (e) {}
    try { if (!runtimeScriptName && typeof scope.getScriptName === 'function') runtimeScriptName = String(scope.getScriptName() || ''); } catch (e) {}
  });
  const scriptIds = [runtimeScriptId, fixedScriptId].filter(function(id, index, all) { return id && all.indexOf(id) === index; });
  const scriptNames = [runtimeScriptName, SYSTEM_UI_NAME, SYSTEM_MENU_NAME].concat(SYSTEM_LEGACY_NAMES).filter(function(name, index, all) { return name && all.indexOf(name) === index; });
  const listScripts = function(nodes, out) {
    (nodes || []).forEach(function(node) {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'script') out.push(node);
      else if (node.type === 'folder') listScripts(node.scripts, out);
    });
    return out;
  };
  const rewrite = function(nodes, targetId, targetName, state) {
    return (nodes || []).map(function(node) {
      if (!node || typeof node !== 'object') return node;
      if (node.type === 'script' && (node.id === targetId || !targetId && node.name === targetName)) {
        state.count++;
        return Object.assign({}, node, { content: code });
      }
      if (node.type === 'folder' && Array.isArray(node.scripts)) return Object.assign({}, node, { scripts: rewrite(node.scripts, targetId, targetName, state) });
      return Object.assign({}, node);
    });
  };

  let sawReadableTree = false, sawMatchingScript = false, lastError = '';
  for (let a = 0; a < apis.length; a++) {
    const api = apis[a].api;
    for (let i = 0; i < types.length; i++) {
      const type = types[i];
      let trees;
      try { trees = api.getScriptTrees.call(apis[a].owner, { type: type }); sawReadableTree = true; } catch (e) { lastError = String(e && e.message || e); continue; }
      const scripts = listScripts(trees, []);
      let target = scripts.find(function(script) { return scriptIds.indexOf(String(script.id || '')) >= 0; });
      if (!target) {
        const sameName = scripts.filter(function(script) { return scriptNames.indexOf(String(script.name || '')) >= 0; });
        if (sameName.length === 1) target = sameName[0];
      }
      if (!target) continue;
      sawMatchingScript = true;
      const targetId = String(target.id || '');
      const targetName = String(target.name || '');
      const state = { count: 0 };
      try {
        const updated = await api.updateScriptTreesWith.call(apis[a].owner, function(currentTrees) { return rewrite(currentTrees, targetId, targetName, state); }, { type: type });
        if (!state.count) { lastError = '脚本树更新函数没有找到目标脚本。'; continue; }
        const updatedScripts = listScripts(updated, []);
        let verified = updatedScripts.some(function(script) { return String(script.id || '') === targetId && script.content === code; });
        if (!verified) {
          const saved = api.getScriptTrees.call(apis[a].owner, { type: type });
          verified = listScripts(saved, []).some(function(script) { return String(script.id || '') === targetId && script.content === code; });
        }
        if (verified) { _autoUpdateScriptWriteDiagnostic = ''; return true; }
        lastError = '酒馆助手没有返回已写入的新脚本内容。';
      } catch (e) { lastError = String(e && e.message || e); }
    }
  }
  if (sawMatchingScript) _autoUpdateScriptWriteDiagnostic = lastError || '找到了本脚本，但酒馆助手没有确认保存结果。';
  else if (!sawReadableTree) _autoUpdateScriptWriteDiagnostic = lastError || '酒馆助手脚本库读取接口无法访问。';
  else _autoUpdateScriptWriteDiagnostic = '接口正常，但当前全局、预设和角色卡脚本库中都没有匹配到本脚本的 ID 或唯一名称。';
  return false;
}

// 尝试在 localStorage 里找到包含本脚本 id 的管理数据并替换 content
function tryApplyUpdateToStorage(code) {
  const ST_ID = 'e22f244b-70e1-448e-b24e-5a9b36c48484';
  let applied = false;
  try {
    const ls = mainWin.localStorage || localStorage;
    for (let i = 0; i < ls.length; i++) {
      const key = ls.key(i);
      if (!key) continue;
      let raw = null;
      try { raw = ls.getItem(key); } catch (e) { continue; }
      if (!raw || raw.indexOf(ST_ID) < 0) continue;
      try {
        const data = JSON.parse(raw);
        if (_replaceScriptInNode(data, ST_ID, code)) {
          ls.setItem(key, JSON.stringify(data));
          applied = true;
          try { console.log('[Moon] 已更新 localStorage key:', key); } catch (e) {}
        }
      } catch (e) {}
    }
  } catch (e) {}
  return applied;
}

function _replaceScriptInNode(node, id, newContent) {
  if (!node || typeof node !== 'object') return false;
  let changed = false;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      if (_replaceScriptInNode(node[i], id, newContent)) changed = true;
    }
  } else {
    if (node.id === id && typeof node.content === 'string') {
      node.content = newContent;
      changed = true;
    }
    for (const k in node) {
      if (k === 'content') continue;
      if (_replaceScriptInNode(node[k], id, newContent)) changed = true;
    }
  }
  return changed;
}

// 尝试从 IndexedDB 里找脚本管理数据（不同酒馆版本库名不同，尽力而为）
async function tryApplyUpdateToIndexedDB(code) {
  const IDB = mainWin.indexedDB;
  if (!IDB) return false;
  const ST_ID = 'e22f244b-70e1-448e-b24e-5a9b36c48484';
  const CANDIDATES = [
    { db: 'tavern_helper', store: 'scripts' },
    { db: 'tavern_helper', store: 'script' },
    { db: 'SillyTavern', store: 'scripts' },
    { db: 'SillyTavern', store: 'script' },
    { db: 'TavernHelper', store: 'scripts' },
    { db: 'TavernHelper', store: 'script' },
    { db: 'SillyTavern_scripts', store: 'scripts' }
  ];
  for (let i = 0; i < CANDIDATES.length; i++) {
    const c = CANDIDATES[i];
    try {
      const db = await _openIDB(IDB, c.db);
      if (!db) continue;
      if (!db.objectStoreNames.contains(c.store)) { try { db.close(); } catch (e) {} continue; }

      const tx = db.transaction(c.store, 'readwrite');
      const store = tx.objectStore(c.store);
      const all = await new Promise(function(resolve) {
        let done = false;
        const fin = function(v) { if (!done) { done = true; resolve(v); } };
        const r = store.getAll();
        r.onsuccess = function() { fin(r.result || []); };
        r.onerror = function() { fin([]); };
        setTimeout(function() { fin([]); }, 1500);
      });

      let changed = false;
      for (let j = 0; j < all.length; j++) {
        const row = all[j];
        if (!row || typeof row !== 'object') continue;
        if (row.id !== ST_ID) continue;
        if (typeof row.content !== 'string') continue;
        try {
          row.content = code;
          store.put(row);
          changed = true;
        } catch (e) {}
      }
      await new Promise(function(resolve) {
        let done = false;
        const fin = function() { if (!done) { done = true; resolve(); } };
        tx.oncomplete = fin; tx.onerror = fin; tx.onabort = fin;
        setTimeout(fin, 1500);
      });
      try { db.close(); } catch (e) {}
      if (changed) return true;
    } catch (e) {}
  }
  return false;
}

function _openIDB(IDB, name) {
  return new Promise(function(resolve) {
    try {
      const req = IDB.open(name);
      let done = false;
      const finish = function(v) { if (!done) { done = true; resolve(v); } };
      req.onsuccess = function() { finish(req.result); };
      req.onerror = function() { finish(null); };
      req.onblocked = function() { finish(null); };
      setTimeout(function() { finish(null); }, 1500);
    } catch (e) { resolve(null); }
  });
}

function openUpdateConfigDialog(panel) {
  const cfg = getUpdateConfig();
  const html =
    '<div style="font-size:11px;color:#cbd5e1;line-height:1.7;margin-bottom:10px;">' +
      '填脚本源码文件的直链。<b style="color:#cbd5e1;">留空就用内置默认地址</b>（国内反代，不挂梯子也能连、缓存只有秒级），一般不用改。<br>' +
      '<code style="color:#7dd3fc;font-size:10.5px;">https://gh-proxy.com/https://raw.githubusercontent.com/用户名/仓库/main/moon-phase.js</code><br>' +
      '脚本会从中解析 <code style="color:#7dd3fc;font-size:10.5px;">MOON_FORMULA_VERSION</code> 作为版本号。' +
    '</div>' +
    '<div style="margin-bottom:8px;">' +
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">更新源 URL（留空则用内置地址，一般不用改）</div>' +
      '<input id="moon-upd-url" type="text" value="' + String(cfg.url || DEFAULT_UPDATE_URL).replace(/"/g, '&quot;') + '" placeholder="https://raw.githubusercontent.com/..." style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;">' +
    '</div>' +
    '<label style="display:flex;align-items:flex-start;gap:6px;font-size:11px;color:#94a3b8;cursor:pointer;margin-bottom:6px;line-height:1.6;">' +
      '<input type="checkbox" id="moon-upd-mirror" style="margin-top:2px;" ' + (cfg.mirrorFallback !== false ? 'checked' : '') + '> 直连下载不通时，自动换国内镜像（推荐开着）' +
    '</label>' +
    '<label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#94a3b8;cursor:pointer;">' +
      '<input type="checkbox" id="moon-upd-auto" ' + (cfg.autoCheck ? 'checked' : '') + '> 启动时自动检查更新' +
    '</label>';
  showModalDialogCancelable('⚙️ 更新设置', html,
    function() {
      const mask = mainDoc.getElementById('moon-modal-mask');
      const url = mask.querySelector('#moon-upd-url').value.trim();
      const auto = mask.querySelector('#moon-upd-auto').checked;
      const mirrorInput = mask.querySelector('#moon-upd-mirror');
      const mirror = mirrorInput ? mirrorInput.checked : true;
      saveUpdateConfig({ url: url, autoCheck: auto, mirrorFallback: mirror });
      try { mask.remove(); } catch (e) {}
      toast('已保存', 'success');
      if (url) checkForUpdates(true);
    },
    function() { toast('已取消', 'info'); },
    { confirmText: '保存', cancelText: '取消' });
}

  function openUserAuditionMainDialog(panel) {
    const personaData = collectCurrentPlayerPersona();
    const html = '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.7;margin-bottom:10px;">' +
      'AI 将读取你右侧 Persona 面板的设定，提炼成一份「玩家角色灵魂小传」，然后按小传演一段单人戏。' +
      '<br><span style="color:#fbbf24;">生成完毕后你可以先检查小传内容，确认后再进入试镜。</span></div>' +
      '<div style="padding:8px 10px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:8px;margin-bottom:10px;font-size:11px;color:#cbd5e1;line-height:1.6;">' +
      '<div style="color:#7dd3fc;font-weight:600;margin-bottom:4px;">当前 Persona 面板内容</div>' +
      (personaData.persona ? '<div style="white-space:pre-wrap;max-height:120px;overflow-y:auto;">' + personaData.persona.replace(/</g, '&lt;').substring(0, 500) + (personaData.persona.length > 500 ? '……' : '') + '</div>' : '<div style="color:#f87171;">（Persona 面板为空，请先在右侧填写）</div>') + '</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">生成模型（未保存API时点开始会自动弹窗填写）：</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px;">' +
      '<label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border-radius:4px;border:1px solid #a94d8b;background:#241025;cursor:pointer;"><input type="radio" name="moon-ub-provider" value="custom" ' + (hasValidCustomAIConfig() ? 'checked' : '') + '><span style="font-size:12px;color:#ffc4e9;">🔑 我自己的 API' + (hasValidCustomAIConfig() ? '（已填好）' : '（要先填）') + '</span></label>' +
      '<label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border-radius:4px;border:1px solid rgba(148,163,184,0.25);cursor:pointer;"><input type="radio" name="moon-ub-provider" value="main" ' + (!hasValidCustomAIConfig() ? 'checked' : '') + '><span style="font-size:12px;">🎭 就用酒馆现在这个 AI</span></label>' +
      '</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">小传字数：<span id="moon-ub-bio-label" style="color:#7dd3fc;font-weight:600;">260</span> 字</div>' +
      '<input id="moon-ub-bio-slider" type="range" min="150" max="400" step="10" value="260" style="width:100%;margin-bottom:8px;">' +
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">试镜片段字数：<span id="moon-ub-seg-label" style="color:#7dd3fc;font-weight:600;">200</span> 字</div>' +
      '<input id="moon-ub-seg-slider" type="range" min="100" max="400" step="10" value="200" style="width:100%;margin-bottom:10px;">' +
      '<label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#94a3b8;cursor:pointer;"><input type="checkbox" id="moon-ub-use-chat" checked> 生成小传时参考最近对话</label>';
    showModalDialogCancelable('👤 玩家角色试镜', html,
      async function() {
        const mask = mainDoc.getElementById('moon-modal-mask'); if (!mask) return;
        const provider = (mask.querySelector('input[name="moon-ub-provider"]:checked') || {}).value || 'main';
        const bioLimit = Number(mask.querySelector('#moon-ub-bio-slider').value) || 260;
        const segLimit = Number(mask.querySelector('#moon-ub-seg-slider').value) || 200;
        const useChat = mask.querySelector('#moon-ub-use-chat').checked;
        try { mask.remove(); } catch (e) {}
        await _ub_startGenerate(panel, provider, bioLimit, segLimit, useChat);
      },
      function() { toast('已取消', 'info'); },
      { confirmText: '开始生成', cancelText: '取消',
        onOpen: function(mask) {
          const bs = mask.querySelector('#moon-ub-bio-slider'); const bl = mask.querySelector('#moon-ub-bio-label');
          if (bs && bl) bs.addEventListener('input', function() { bl.textContent = bs.value; });
          const ss = mask.querySelector('#moon-ub-seg-slider'); const sl = mask.querySelector('#moon-ub-seg-label');
          if (ss && sl) ss.addEventListener('input', function() { sl.textContent = ss.value; });
        }
      });
  }
  /* ───────────────────────────────────────────────────────── */
  async function _ub_startGenerate(panel, provider, bioLimit, segLimit, useChat) {
    showLoadingDialog('AI 正在提炼玩家小传...');
    let bio = '';
    try { bio = await _ub_genBio(provider, bioLimit, useChat); }
    catch (e) { closeLoadingDialog(); showModalDialog('❌ 生成失败', '<div>' + String(e && e.message || e).replace(/</g, '&lt;') + '</div>', null, { confirmText: '关闭' }); return; }
    closeLoadingDialog();
    if (!bio || !bio.trim()) { showModalDialog('❌ 生成失败', '<div>AI 未返回内容。</div>', null, { confirmText: '关闭' }); return; }
    _ub_openPreviewDialog(panel, provider, bioLimit, segLimit, bio);
  }

  function _ub_openPreviewDialog(panel, provider, bioLimit, segLimit, bio) {
    const safeBio = String(bio).replace(/</g, '&lt;');
    const html = '<div style="font-size:11.5px;color:#cbd5e1;line-height:1.7;margin-bottom:8px;">' +
      '这是 AI 提炼出的<b style="color:#7dd3fc;">玩家角色灵魂小传</b>。请检查内容是否准确。' +
      '<br>如有不满，可以写意见让 AI 重写，或直接编辑文本。</div>' +
      '<div style="font-size:10.5px;color:#94a3b8;margin-bottom:4px;">小传内容（可直接编辑）</div>' +
      '<textarea id="moon-ub-preview-text" style="width:100%;box-sizing:border-box;min-height:220px;padding:10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;font-family:inherit;resize:vertical;">' + safeBio + '</textarea>' +
      '<div style="font-size:10.5px;color:#94a3b8;margin:10px 0 4px 0;">修改意见（可选，AI 会按此重写）</div>' +
      '<textarea id="moon-ub-preview-feedback" placeholder="例如：说话方式应该更简练；去掉不认识的背景细节。" style="width:100%;box-sizing:border-box;min-height:60px;padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;resize:vertical;font-family:inherit;"></textarea>' +
      '<div style="display:flex;gap:6px;margin-top:10px;">' +
      '<button id="moon-ub-rewrite" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(168,85,247,0.5);background:#2a1040;color:#c084fc;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">🔁 让 AI 重写</button>' +
      '<button id="moon-ub-toaud" style="flex:1.4;padding:9px;border-radius:8px;border:1px solid transparent;background:#0369a1;color:#f4f1ea;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">🎬 确认小传，进入试镜</button></div>';
    showModalDialog('👤 玩家角色小传 · 预览', html, null, {
      confirmText: '关闭',
      onOpen: function(mask) {
        mask.querySelector('#moon-ub-rewrite').addEventListener('click', async function() {
          const ta = mask.querySelector('#moon-ub-preview-text');
          const fb = String(mask.querySelector('#moon-ub-preview-feedback').value || '').trim();
          const cur = String(ta.value || '').trim();
          if (!cur) { toast('小传不能为空', 'warning'); return; }
          if (!fb) { toast('请先写下修改意见', 'info'); return; }
          try { mask.remove(); } catch (e) {}
          showLoadingDialog('AI 正在重写小传...');
          try {
            const revised = await _ub_reviseBio(provider, cur, fb, bioLimit);
            closeLoadingDialog();
            if (!revised) { showModalDialog('❌ 重写失败', '<div>AI 未返回内容。</div>', null, { confirmText: '关闭' }); return; }
            _ub_openPreviewDialog(panel, provider, bioLimit, segLimit, revised);
          } catch (e) { closeLoadingDialog(); toast('重写失败：' + (e.message || e), 'warning'); }
        });
        mask.querySelector('#moon-ub-toaud').addEventListener('click', async function() {
          const ta = mask.querySelector('#moon-ub-preview-text');
          const finalBio = String(ta.value || '').trim();
          if (!finalBio) { toast('小传不能为空', 'warning'); return; }
          try { mask.remove(); } catch (e) {}
          await _ub_startAudition(panel, provider, bioLimit, segLimit, finalBio);
        });
      }
    });
  }

  async function _ub_startAudition(panel, provider, bioLimit, segLimit, bio) {
    showLoadingDialog('AI 正在准备试镜...');
    let audition = '';
    try { audition = await _ub_genAudition(provider, bio, '根据小传自选一个能体现玩家角色灵魂的日常场景。', segLimit); }
    catch (e) { closeLoadingDialog(); toast('试镜生成失败：' + (e.message || e), 'warning'); _ub_openPreviewDialog(panel, provider, bioLimit, segLimit, bio); return; }
    closeLoadingDialog();
    if (!audition || !audition.trim()) { toast('试镜片段为空', 'warning'); _ub_openPreviewDialog(panel, provider, bioLimit, segLimit, bio); return; }
    _ub_openAuditionDialog(panel, provider, bioLimit, segLimit, bio, audition);
  }

  function _ub_openAuditionDialog(panel, provider, bioLimit, segLimit, bio, audition) {
    const safeAud = String(audition).replace(/</g, '&lt;');
    const html = '<div style="font-size:10.5px;color:#94a3b8;margin-bottom:4px;">试镜片段</div>' +
      '<div style="padding:12px 14px;background:#171a22;border:1px solid rgba(148,163,184,0.15);border-radius:10px;font-size:12px;line-height:1.8;color:#e2e8f0;white-space:pre-wrap;max-height:38dvh;overflow-y:auto;margin-bottom:12px;">' + safeAud + '</div>' +
      '<div style="font-size:10.5px;color:#94a3b8;margin-bottom:4px;">导演意见（可选）</div>' +
      '<textarea id="moon-ub-aud-feedback" placeholder="例如：这段表现太夸张了。" style="width:100%;box-sizing:border-box;min-height:60px;padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.25);background:#22262f;color:#e2e8f0;font-size:11.5px;line-height:1.7;resize:vertical;font-family:inherit;margin-bottom:10px;"></textarea>' +
      '<div style="display:flex;gap:6px;">' +
      '<button id="moon-ub-aud-retry" style="flex:1.2;padding:9px;border-radius:8px;border:1px solid rgba(168,85,247,0.5);background:#2a1040;color:#c084fc;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">🎭 让 AI 重演</button>' +
      '<button id="moon-ub-aud-save" style="flex:1.4;padding:9px;border-radius:8px;border:1px solid transparent;background:linear-gradient(135deg,#0369a1,#0c4a6e);color:#f4f1ea;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">✅ 确认并保存</button></div>' +
      '<div style="margin-top:8px;font-size:10.5px;color:#64748b;line-height:1.6;">保存后会自动启用这份玩家小抄，同时停用其他玩家小抄。</div>';
    showModalDialog('👤 玩家角色试镜', html, null, {
      confirmText: '关闭',
      onOpen: function(mask) {
        mask.querySelector('#moon-ub-aud-retry').addEventListener('click', async function() {
          const fb = String(mask.querySelector('#moon-ub-aud-feedback').value || '').trim();
          if (!fb) { toast('请先写下意见', 'info'); return; }
          try { mask.remove(); } catch (e) {}
          showLoadingDialog('AI 正在重演...');
          try {
            const newBio = await _ub_reviseBio(provider, bio, fb, bioLimit);
            if (!newBio) throw new Error('AI 未返回内容');
            const newAud = await _ub_genAudition(provider, newBio, '根据小传自选一个能体现玩家角色灵魂的日常场景。', segLimit);
            closeLoadingDialog();
            if (!newAud) throw new Error('试镜片段为空');
            _ub_openAuditionDialog(panel, provider, bioLimit, segLimit, newBio, newAud);
          } catch (e) { closeLoadingDialog(); toast('重演失败：' + (e.message || e), 'warning'); _ub_openAuditionDialog(panel, provider, bioLimit, segLimit, bio, audition); }
        });
        mask.querySelector('#moon-ub-aud-save').addEventListener('click', function() {
          try { mask.remove(); } catch (e) {}
          _ub_saveToLibrary(bio, audition, bioLimit, segLimit);
        });
      }
    });
  }

  function _ub_saveToLibrary(bio, audition, bioLimit, segLimit) {
