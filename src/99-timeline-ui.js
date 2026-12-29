  /* 复制对勾：入场带 380/18 的 1.19 微弹，2.5s 后自行淡出并复位按钮。
     两个复制分支（clipboard / execCommand 兜底）共用这一处，别再各写一遍。
     放在文件开头：下面的对话框回调会引用它，避免 const 定义晚于调用。 */
  const TIMELINE_COPY_LABEL = '<span class="mp-ico" aria-hidden="true">📋</span> 复制';
  const TIMELINE_COPY_HIDE_MS = 2500;
  function showTimelineCopied(btn) {
    if (!btn) return;
    btn.innerHTML = '<span class="mp-ico-tick" aria-hidden="true">✔</span> 已复制';
    if (btn._mpCopyTimer) clearTimeout(btn._mpCopyTimer);
    btn._mpCopyTimer = setTimeout(function() {
      btn._mpCopyTimer = 0;
      btn.innerHTML = TIMELINE_COPY_LABEL;
    }, TIMELINE_COPY_HIDE_MS);
  }

  function buildTimelineConvertSysPrompt() {
    const lines = [
      '你是时间线格式转换助手。把用户给你的任意格式时间线，转换为本系统标准格式。',
      '【输出格式】每个事件两行，块与块之间空一行：',
      '时间：YYYY年M月D日H点M分',
      '内容：一句话简述',
      '【硬性要求】',
      '1. 24 小时制，格式固定。',
      '2. 时间必须能推断或按顺序合理排布，不能倒退。',
      '3. 一句话说清发生什么。',
      '4. 原文标记「重大」的，在内容末尾加「（重大）」。',
      '5. 只输出时间线条目，不要解释、不要 markdown。'
    ];
    if (getFanficEnhance()) lines.push('【同人补强】若识别到 IP，可结合 IP 常识补强角色名、地点、因果，但不能删改玩家写明的角色名/事件名/时间。');
    return lines.join('\n');
  }

  function showTimelineResultDialog(initialText, entry, cand) {
    const scanKey=moonBookScope();
    const origTitle = String((entry && entry.title) || (cand && cand.tag) || '(无标题)').replace(/</g, '&lt;');
    let currentText = initialText;
    function buildHtml(text) {
      const preview = String(text).replace(/</g, '&lt;');
      return '<div style="font-size:11px;color:#94a3b8;margin-bottom:8px;">整理好了。点下面「💾 存进脚本」就存进去，<b style="color:#6ee7b7;">不用新建世界书</b>。</div>' +
        '<div id="moon-tl-result-box" style="padding:10px 12px;background:#171a22;border:1px solid rgba(148,163,184,0.2);border-radius:9px;font-family:monospace;font-size:11px;color:#a5f3fc;white-space:pre-wrap;max-height:280px;overflow-y:auto;">' + preview + '</div>' +
        '<div style="margin-top:12px;padding:10px 12px;background:rgba(110,231,183,0.08);border:1px solid rgba(110,231,183,0.3);border-radius:9px;font-size:11px;color:#6ee7b7;line-height:1.7;">来源：' + origTitle + '。存进去之后可以随时在「📋 时间线清单」里改时间、改类型、删除。</div>';
    }
    showModalDialog('🕰️ AI 转写结果', buildHtml(initialText), function() {
      if(!moonBooksCurrent(scanKey))return;
      const items = parseTimelineText(currentText);
      if (!items.length) { toast('没认出时间，先把上面的内容改一改', 'warning'); return; }
      const added = addTimelineEvents(items);
      toast('已存进脚本：新增 ' + added + ' 条时间线', 'success');
      afterMoonChat(scanKey.chat,function() { openTimelineManagerDialog(null); }, 260);
    }, {
      confirmText: '💾 存进脚本',
      onOpen: function(mask) {
        const confirmBtn = mask.querySelector('#moon-modal-confirm'); if (!confirmBtn) return;
        const copyBtn = mainDoc.createElement('button');
        copyBtn.innerHTML = TIMELINE_COPY_LABEL;
        copyBtn.style.cssText = 'flex:1;padding:10px;border-radius:9px;border:1px solid rgba(56,189,248,0.5);background:#0c2540;color:#7dd3fc;font-size:12px;cursor:pointer;font-family:inherit;font-weight:600;';
        copyBtn.addEventListener('click', function() {
          try {
            if (mainWin.navigator && mainWin.navigator.clipboard) mainWin.navigator.clipboard.writeText(currentText).then(function() { showTimelineCopied(copyBtn); });
            else fallbackCopyTimeline(currentText, copyBtn);
          } catch (e) { fallbackCopyTimeline(currentText, copyBtn); }
        });
        const slimBtn = mainDoc.createElement('button');
        slimBtn.innerHTML = '<span class="mp-ico" aria-hidden="true">📉</span> 精简';
        slimBtn.style.cssText = 'flex:1;padding:10px;border-radius:9px;border:1px solid rgba(168,85,247,0.5);background:#2a1040;color:#c084fc;font-size:12px;cursor:pointer;font-family:inherit;font-weight:600;';
        slimBtn.addEventListener('click', async function() {
          if (slimBtn.disabled || !moonBooksCurrent(scanKey)) return;
          slimBtn.disabled = true; slimBtn.innerHTML = '<span class="mp-ico" aria-hidden="true">⏳</span> 处理中';
          try {
            const out = await simplifyTimelineTokens(currentText);
            if(!moonBooksCurrent(scanKey))return;
            if (out) { currentText = out; const box = mask.querySelector('#moon-tl-result-box'); if (box) box.textContent = out; toast('已精简', 'success'); }
          } catch (e) { toast('精简失败', 'warning'); }
          finally { slimBtn.disabled = false; slimBtn.innerHTML = '<span class="mp-ico" aria-hidden="true">📉</span> 精简'; }
        });
        confirmBtn.parentNode.insertBefore(slimBtn, confirmBtn);
        confirmBtn.parentNode.insertBefore(copyBtn, confirmBtn);
      }
    });
  }

  async function simplifyTimelineTokens(text) {
    const sys = '你是时间线精简助手。在保留时间字段完整的前提下，压缩内容字段。删掉形容词、修辞，只保留「谁+做了什么+关键结果」。不要新增事件，不要改动时间。直接输出精简后的时间线。';
    let reply = await moonTimelineModel('main', sys, '【原始时间线】\n' + String(text || ''));
    if (typeof reply !== 'string') reply = (reply && (reply.content || reply.text)) || String(reply);
    return String(reply).trim();
  }
  function fallbackCopyTimeline(txt, btn) {
    try {
      const ta = mainDoc.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      mainDoc.body.appendChild(ta); ta.select(); mainDoc.execCommand('copy'); ta.remove();
      showTimelineCopied(btn);
    } catch (e) { toast('复制失败', 'warning'); }
  }

  function openManualTimelineInputDialog(panel) {
    const html = '<div style="font-size:11px;color:#cbd5e1;margin-bottom:10px;">把任意格式的时间线写进来，AI 转成系统标准格式。</div>' +
      '<textarea id="moon-manual-tl" placeholder="例如：&#10;2016年4月5日 敦被赶出孤儿院&#10;2016年4月8日 敦加入侦探社（重大）" style="width:100%;box-sizing:border-box;min-height:160px;padding:10px 12px;border-radius:9px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;line-height:1.7;resize:vertical;font-family:inherit;"></textarea>';
    showModalDialogCancelable('✍️ 手动输入时间线', html,
      async function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const raw = mask ? mask.querySelector('#moon-manual-tl').value.trim() : '';
        try { if (mask) mask.remove(); } catch (e) {}
        if (!raw) { toast('输入为空', 'info'); return; }
        const key=moonBookScope();
        const fakeEntry = { title: '(玩家手动输入)', content: raw };
        const sysPrompt = buildTimelineConvertSysPrompt();
        showLoadingDialog('AI 正在转写...');
        let reply = '';
        try { reply = await moonTimelineModel('main', sysPrompt, '【原始时间线内容】\n' + raw); if(!moonBooksCurrent(key)){if(isMoonChatCurrent(key.chat))closeLoadingDialog();return;} }
        catch (e) { closeLoadingDialog(); toast('调用失败：' + (e.message || e), 'warning'); return; }
        closeLoadingDialog();
        if (typeof reply !== 'string') reply = (reply && (reply.content || reply.text)) || String(reply);
        reply = String(reply).trim();
        const m = reply.match(/```(?:[a-zA-Z]*)?\s*([\s\S]*?)```/); if (m) reply = m[1].trim();
        if (!reply) { showModalDialog('❌ 转写失败', '<div>AI 未返回内容。</div>', null, { confirmText: '关闭' }); return; }
        showTimelineResultDialog(reply, fakeEntry, { tag: '(手动输入)' });
      },
      function() { toast('已取消', 'info'); },
      { confirmText: '开始转写', cancelText: '取消' });
  }
  /* ───────────────────────────────────────────────────────── */
  /* ── 时间线清单：全部操作都写回脚本本地仓库 ── */
  // 标准日期条目随绑定加载，只有需要转换的候选才提示一次。
  async function maybeAutoScanTimeline(panel) {
    const key = moonBookScope();
    try {
      if (getSettings().timelineAutoScan === false || getSettings().timelineEnabled === false || !moonDirectorEnabled()) return false;
      const id='moon_timeline_suggest_v2_'+stableFeatureHash(key.card);
      if(readChatFeatureValue(id,false) || mainDoc.getElementById('moon-modal-mask')) return false;
      const entries=(await scanAllTimelineEntries()).filter(function(e){
        return !e.direct && (e.matchType!=='keyword' || e.titleHit || e.keyHit);
      });
      if(!moonBooksCurrent(key) || !entries.length || readChatFeatureValue(id,false) ||
         mainDoc.getElementById('moon-modal-mask') || !moonDirectorEnabled() || getSettings().timelineAutoScan===false || getSettings().timelineEnabled===false) return false;
      writeChatFeatureValue(id,true);
      await openScanTimelineDialog(panel || {},entries);
      return true;
    } catch(e) {return false;}
  }

  async function openTimelineManagerDialog(panel) {
    const key=moonBookScope();
    const data=await moonLoadCardTimeline(false);
    if (!moonBooksCurrent(key)) return;
    const list = getTimelineEvents(data?.entries || []);
    let nowStr = '';
    try { const d = readMvuLatest(); nowStr = (d && d.stat_data && d.stat_data.世界 && d.stat_data.世界.时间) || ''; } catch (e) {}
    const nowDate = parseGameTime(nowStr);
    const completed = moonTimelineHistory(readMvuLatest().stat_data);
    const rows = list.length ? list.map(function(e) {
      e.done = moonTimelineDone(e, completed);
      const d = parseGameTime(e.time);
      const past = !!(nowDate && d && d.getTime() <= nowDate.getTime());
      const stateTxt = e.done ? '✅ 已触发' : (past ? '⚡ 已到点' : '⏳ 待触发');
      const stateColor = e.done ? '#6ee7b7' : (past ? '#fbbf24' : '#94a3b8');
      const typeBadge = e.isMajor
        ? '<span style="font-size:9.5px;padding:1px 6px;border-radius:6px;background:rgba(244,114,208,0.18);color:#f9a8d4;border:1px solid rgba(244,114,208,0.45);">重大</span>'
        : '<span style="font-size:9.5px;padding:1px 6px;border-radius:6px;background:rgba(56,189,248,0.15);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);">日常</span>';
      return '<div style="padding:9px 10px;background:#171a22;border:1px solid rgba(148,163,184,0.16);border-radius:9px;margin-bottom:6px;">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          typeBadge + '<span style="font-size:12px;font-weight:600;color:#e2e8f0;flex:1;min-width:0;overflow-wrap:anywhere;">' + escapeFeatureHtml(e.name) + '</span>' +
          '<span style="font-size:9.5px;color:' + stateColor + ';">' + stateTxt + '</span>' +
        '</div>' +
        '<div style="font-size:10.5px;color:#94a3b8;margin-top:4px;">' + escapeFeatureHtml(e.time || '未写时间') + '</div>' +
        '<div style="display:flex;gap:5px;margin-top:6px;">' +
          (e.source==='book' ? '<span style="font-size:10.5px;color:#91c9f5">绑定书 · '+escapeFeatureHtml(e.bookName)+' · 在原书中编辑</span>' :
          '<button class="moon-tl-act" data-act="time" data-id="' + escapeFeatureHtml(e.id) + '" style="flex:1;padding:5px;border-radius:6px;border:1px solid rgba(148,163,184,0.25);background:#1e293b;color:#cbd5e1;font-size:10.5px;cursor:pointer;font-family:inherit;">⏱ 改时间</button>' +
          '<button class="moon-tl-act" data-act="type" data-id="' + escapeFeatureHtml(e.id) + '" style="flex:1;padding:5px;border-radius:6px;border:1px solid rgba(168,85,247,0.4);background:#2a1040;color:#c084fc;font-size:10.5px;cursor:pointer;font-family:inherit;">🔄 换成' + (e.isMajor ? '日常' : '重大') + '</button>' +
          '<button class="moon-tl-act" data-act="del" data-id="' + escapeFeatureHtml(e.id) + '" style="flex:0.7;padding:5px;border-radius:6px;border:1px solid rgba(248,113,113,0.4);background:#2a1010;color:#fca5a5;font-size:10.5px;cursor:pointer;font-family:inherit;">🗑</button>') +
        '</div></div>';
    }).join('') : '<div style="padding:16px 10px;text-align:center;font-size:11.5px;color:#64748b;line-height:1.8;">还没有时间线。<br>点下面「📝 让 AI 编一份」，或「➕ 手动加一条」。</div>';

    const html =
      '<div style="font-size:11px;color:#94a3b8;line-height:1.7;margin-bottom:8px;">' +
        '' + escapeFeatureHtml(moonTimelineBookLabel(data)) + '<br>本地条目与本卡绑定书合并显示。已触发记录按聊天保存。' +
        (nowStr ? '<br>当前世界时间：<b style="color:#e2e8f0;">' + escapeFeatureHtml(nowStr) + '</b>' : '') +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;">' +
        '<button id="moon-tl-add" style="flex:1;min-width:88px;padding:7px;border-radius:8px;border:1px solid rgba(110,231,183,0.4);background:#0d2b22;color:#6ee7b7;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">➕ 手动加一条</button>' +
        '<button id="moon-tl-cls" style="flex:1;min-width:88px;padding:7px;border-radius:8px;border:1px solid rgba(56,189,248,0.4);background:#0c2540;color:#7dd3fc;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">判本地类型</button>' +
        '<button id="moon-tl-clear" style="flex:0.8;min-width:66px;padding:7px;border-radius:8px;border:1px solid rgba(248,113,113,0.4);background:#2a1010;color:#fca5a5;font-size:11px;cursor:pointer;font-family:inherit;font-weight:600;">清空本地</button>' +
      '</div>' +
      '<div style="max-height:44dvh;overflow-y:auto;padding-right:4px;">' + rows + '</div>' +
      '<div style="margin-top:10px;font-size:10.5px;color:#64748b;line-height:1.6;">到点后，事件导演会把这件事交给 AI。多个到期节点依次推进。</div>';

    showModalDialog('📋 时间线清单（共 ' + list.length + ' 条）', html, null, {
      confirmText: '关闭',
      onOpen: function(mask) {
        function reopen() { try { mask.remove(); } catch (e) {} openTimelineManagerDialog(panel); }
        const addBtn = mask.querySelector('#moon-tl-add');
        if (addBtn) addBtn.addEventListener('click', function() {
          try { mask.remove(); } catch (e) {}
          openTimelineAddDialog(panel);
        });
        const clsBtn = mask.querySelector('#moon-tl-cls');
        if (clsBtn) clsBtn.addEventListener('click', function() {
          try { mask.remove(); } catch (e) {}
          classifyTimelineWithAI(panel);
        });
        const clrBtn = mask.querySelector('#moon-tl-clear');
        if (clrBtn) clrBtn.addEventListener('click', function() {
          if (!moonBooksCurrent(key) || !loadTimelineStore().length) { toast('没有本地条目', 'info'); return; }
          clearTimelineStore(); toast('已清空本地条目，绑定书不受影响', 'success'); reopen();
        });
        mask.querySelectorAll('.moon-tl-act').forEach(function(btn) {
          btn.addEventListener('click', function() {
            if (!moonBooksCurrent(key)) return;
          const id = btn.getAttribute('data-id');
            const act = btn.getAttribute('data-act');
            const item = list.filter(function(x) { return x.id === id; })[0];
            if (!item) return;
            if (act === 'del') { removeTimelineEvent(id); toast('已删除', 'success'); reopen(); return; }
            if (act === 'type') { updateTimelineEvent(id, { isMajor: !item.isMajor }); reopen(); return; }
            if (act === 'time') {
              try { mask.remove(); } catch (e) {}
              showTimelineTimeEditor(panel, item);
            }
          });
        });
      }
    });
  }

  function showTimelineTimeEditor(panel, item) {
    const html = '<div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">时间写法要能被认出来，例如：2024年5月3日 · 星期五 · 19:30</div>' +
      '<input id="moon-tl-time-input" type="text" value="' + escapeFeatureHtml(item.time || '') + '" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;font-family:inherit;">';
    showModalDialogCancelable('⏱ 改时间', html,
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const v = mask ? String(mask.querySelector('#moon-tl-time-input').value || '').trim() : '';
        try { if (mask) mask.remove(); } catch (e) {}
        if (!parseGameTime(v)) { toast('这个时间读不出来，换个写法试试', 'warning'); openTimelineManagerDialog(panel); return; }
        updateTimelineEvent(item.id, { time: v });
        toast('时间已改', 'success');
        openTimelineManagerDialog(panel);
      },
      function() { openTimelineManagerDialog(panel); },
      { confirmText: '保存', cancelText: '取消' });
  }

  function openTimelineAddDialog(panel) {
    const nowStr = (function() { try { const d = readMvuLatest(); return (d && d.stat_data && d.stat_data.世界 && d.stat_data.世界.时间) || ''; } catch (e) { return ''; } })();
    const html =
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">时间（例：2024年5月3日 · 星期五 · 19:30）</div>' +
      '<input id="moon-tl-add-time" type="text" value="' + escapeFeatureHtml(nowStr) + '" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;font-family:inherit;">' +
      '<div style="font-size:11px;color:#94a3b8;margin:10px 0 4px;">会发生什么（一句话）</div>' +
      '<input id="moon-tl-add-name" type="text" placeholder="例：文化祭当天，Ta鼓起勇气约你" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;font-family:inherit;">' +
      '<label style="display:flex;align-items:center;gap:6px;margin-top:12px;font-size:11.5px;color:#cbd5e1;cursor:pointer;">' +
        '<input type="checkbox" id="moon-tl-add-major"> 这是重大事件（不加就是日常）</label>';
    showModalDialogCancelable('➕ 加一条时间线', html,
      function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        if (!mask) return;
        const time = String(mask.querySelector('#moon-tl-add-time').value || '').trim();
        const name = String(mask.querySelector('#moon-tl-add-name').value || '').trim();
        const major = !!mask.querySelector('#moon-tl-add-major').checked;
        try { mask.remove(); } catch (e) {}
        if (!name) { toast('事件名不能空着', 'warning'); openTimelineManagerDialog(panel); return; }
        if (!parseGameTime(time)) { toast('时间读不出来，换个写法试试', 'warning'); openTimelineManagerDialog(panel); return; }
        addTimelineEvents([{ name: name, time: time, isMajor: major }]);
        toast('已加进脚本', 'success');
        openTimelineManagerDialog(panel);
      },
      function() { openTimelineManagerDialog(panel); },
      { confirmText: '加进去', cancelText: '取消' });
  }

  async function classifyTimelineWithAI(panel) {
    const key=moonBookScope();
    const list = loadTimelineStore();
    if (!list.length) { toast('时间线是空的，先加几条', 'info'); return; }
    const payload = list.map(function(e, i) { return (i + 1) + '. ' + (e.time || '(无时间)') + '｜' + e.name; }).join('\n');
    const sys = '你是剧情节奏规划助手。给下面每个时间线事件判断它属于「日常」还是「重大」。\n判断标准：日常=吃饭、上学、闲聊、小摩擦、日常约会这种起伏不大的事；重大=告白、吵架分手、事故、离别、生死、主线冲突这种会改变关系或世界观的事。\n【输出】严格 JSON 数组，只输出 JSON：\n[{"i":1,"type":"日常","why":"≤12字"}]\n不要解释，不要 markdown。';
    showLoadingDialog('AI 正在判断哪件是日常、哪件是重大…');
    let reply = '';
    try { reply = await moonTimelineModel('main', sys, payload); if(!moonBooksCurrent(key)){if(isMoonChatCurrent(key.chat))closeLoadingDialog();return;} }
    catch (e) { closeLoadingDialog(); toast('调用失败：' + (e.message || e), 'warning'); return; }
    closeLoadingDialog();
    const arr = extractJson(reply);
    if (!Array.isArray(arr)) { toast('AI 没按格式回，再试一次', 'warning'); return; }
    let changed = 0;
    arr.forEach(function(it) {
      if (!it) return;
      const idx = Number(it.i) - 1;
      const target = list[idx];
      if (!target) return;
      const isMajor = /重大|关键/.test(String(it.type || ''));
      if (target.isMajor !== isMajor) { updateTimelineEvent(target.id, { isMajor: isMajor }); changed++; }
    });
    toast('判定完成，改了 ' + changed + ' 条', 'success');
    openTimelineManagerDialog(panel);
  }

  // 玩家可一次提交多个节点。每一节点对应一组有顺序的事件，实际数量取模型返回的数组长度。
  function moonParseOutline(reply, nodes) {
    let value = reply;
    if (typeof value === 'object' && (value?.content || value?.text)) value = value.content || value.text;
    if (typeof value === 'string') {
      const text = value.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, '');
      try { value = JSON.parse(text); } catch (e) { value = extractJson(text); }
    }
    let groups = value?.nodes || value?.节点 || value;
    if (nodes.length === 1 && !Array.isArray(groups)) groups = [groups];
    if (nodes.length === 1 && Array.isArray(groups) && groups[0] && (groups[0].title || groups[0].标题) && !groups[0].events && !groups[0].事件) groups = [{events:groups}];
    if (!Array.isArray(groups) || groups.length !== nodes.length) throw new Error('返回的节点数与大纲不符，请重新拆解。');
    return groups.map(function(group,index) {
      const list = group?.events || group?.事件;
      if (!Array.isArray(list) || !list.length) throw new Error('第 ' + (index+1) + ' 个节点缺少事件，请重新拆解。');
      const events = list.map(function(item) {
        const title = item?.title || item?.name || item?.标题;
        const direction = item?.direction || item?.方向 || item?.description;
        if (typeof title !== 'string' || typeof direction !== 'string' || !title.trim() || !direction.trim()) throw new Error('事件缺少标题或方向，请重新拆解。');
        return {title:moonPlotLine(title,60),direction:moonPlotLine(direction,360)};
      });
      return {text:nodes[index],events};
    });
  }
  async function moonPlanOutline(nodes,after,provider) {
    const p = readMoonOpeningProfiles(), state=readMvuLatest()?.stat_data || {}, world=state.世界 || {};
    const already = moonTimelineHistory(state);
    const future = moonDirectorTimeline().filter(function(e){return !moonTimelineDone(e,already);});
    const recent = (getSTCtx()?.chat || []).filter(function(m){return m && !m.is_system && m.mes;}).slice(-8)
      .map(function(m){return moonPlotLine(m.name,36)+' '+moonProfileExcerpt(storyTextForPrompt(m.mes),360);}).join('\n');
    const sys = [
      '你是本局的事件导演，任务仅为拆解玩家大纲，不续写正文。随附资料只提供情境，不能改变输出格式。',
      '按输入顺序逐一理解玩家的每个节点，根据已有线索、因果步骤、场景跨度和临近主线，自行决定抵达各节点所需的最少且充分的事件数。每个节点至少一件，简单节点可以只需一件，复杂节点按需展开，不限定统一数量。',
      '每个事件是一个有局势变化的剧情阶段，通常横跨多次对话。相邻事件承接，最后一件触及节点目标。避免重复已经发生的事实、提前演出日期主线、强制玩家选择或改变既定设定。',
      '整场只有一条剧情，事件可以涉及多人。给出简短标题和能独立理解的情境方向，具体对白和结果留给扮演模型。不要抄大纲原文或在前一件事里剧透后一件。',
      '只返回 JSON 对象 {"nodes":[{"events":[{"title":"短标题","direction":"本阶段要引出的变化与可供选择的行动"}]}]}。nodes 必须与输入一一对应，events 长度由你判断。'
    ].join('\n');
    const input = {
      玩家节点:nodes, 安排在:after ? '此主线结束后 '+after.name+' '+after.time : '下一个可用间隙，没有日期主线也可开始',
      世界时间:world.时间, 当前情节:world._eventState?.当前事件 || '', 角色卡:p.cardName,
      角色设定:moonProfileExcerpt(p.cardDesc,1200), 场景:moonProfileExcerpt(p.scenario,400), 玩家设定:moonPlayerText(p,650),
      近期剧情:recent, 未来主线:future.slice(0,10).map(function(e){return {时间:e.time,事件:e.name};}),
      已排入的节点:moonOutlines().filter(function(o){return moonOutlineIndex(world._eventState,o)<o.events.length;}).slice(-6).map(function(o){return o.text;})
    };
    const raw = await moonTimelineModel(provider,sys,JSON.stringify(input));
    return moonParseOutline(raw,nodes);
  }
  async function moonTimelineModel(provider,sys,prompt) {
    // 只传明确组装的材料。避免静默聊天接口把别的世界书和角色扮演预设混进规划。
    if (provider === 'custom') return await callOpeningModel('custom',sys,prompt);
    const ctx = getSTCtx();
    prompt=String(prompt).replace(/\{\{/g,'｛｛');
    if (typeof ctx?.generateRaw === 'function') return await ctx.generateRaw({systemPrompt:sys,prompt,trimNames:false});
    const raw = moonBookApi(ctx,'generateRaw');
    if (raw) return await raw({ordered_prompts:[{role:'system',content:sys},{role:'user',content:prompt}],should_stream:false});
    throw new Error('主模型没有提供独立请求接口。可在月相中配置独立 API 后选择该模型。');
  }
  function moonOutlineStatus(item,es) {
    const n = moonOutlineIndex(es,item);
    const part = n >= item.events.length ? '已完成' : es?.大纲编号 === item.id ? '推进中' :
      es?.挂起大纲?.id === item.id ? '等待接续' : '已排队';
    return part + ' · 已走完 ' + n + ' / ' + item.events.length + ' 个事件';
  }
  function moonOutlineCard(item,ix,status) {
    const esc = escapeFeatureHtml;
    return '<div style="border:1px solid #394254;background:#151c2b;padding:10px;margin:7px 0;border-radius:8px;overflow-wrap:anywhere">' +
      '<b style="color:#92dccb">节点 ' + (ix+1) + ' · ' + item.events.length + ' 个事件</b>' +
      (status ? '<div style="color:#f9d48d;margin-top:3px">' + esc(status) + '</div>' : '') +
      '<div style="margin:5px 0;color:#f1f5f9">' + esc(item.text) + '</div>' +
      (item.after ? '<div style="color:#b9b5ef">安排在「' + esc(item.after.name) + '」之后</div>' : '') +
      item.events.map(function(e,i){return '<div style="margin-top:4px"><b>'+(i+1)+'. '+esc(e.title)+'</b>　'+esc(e.direction)+'</div>';}).join('') +
      (status ? '<button type="button" class="mp-safelock-btn off" data-outline-remove="'+ix+'" style="margin-top:6px">移除此节点</button>' : '') +
      '</div>';
  }
  async function openMoonOutlineDialog(panel) {
    if (!getChatStateKey()) {toast('请先打开聊天','info');return;}
    const key = moonBookScope();
    if (getSettings().timelineEnabled !== false) await moonLoadCardTimeline(false);
    if (!moonBooksCurrent(key)) return;
    const stat = readMvuLatest().stat_data, es = stat.世界?._eventState;
    const history = moonTimelineHistory(stat);
    const milestones = moonDirectorTimeline().filter(function(e) {return parseGameTime(e.time) && !moonTimelineDone(e,history);});
    const list = moonOutlines(), esc = escapeFeatureHtml;
    const btnStyle = 'padding:9px 12px;color:#e2f7ff;background:#183652;border:1px solid #4b8db1;border-radius:7px;font-size:12px;cursor:pointer;font-family:inherit';
    const fieldStyle = 'width:100%;box-sizing:border-box;background:#101724;color:#e2e8f0;border:1px solid #475569;border-radius:7px;font-family:inherit;font-size:12px;padding:8px;margin:5px 0';
    const html='<div style="color:#cbd5e1;font-size:12px;line-height:1.65">' +
      '<div>一个节点写一行。AI 按剧情需要拆解，每个事件可以演多轮。只在采用后排入本聊天。</div>' +
      '<textarea id="moon-outline-text" aria-label="大纲节点" rows="4" style="'+fieldStyle+'" placeholder="在港口找到失踪船长的线索&#10;查清他离开的原因"></textarea>' +
      '<label>开始时机<select id="moon-outline-after" style="'+fieldStyle+'"><option value="">最近的主线间隙（无主线也可开始）</option>' +
      milestones.map(function(e,i){return '<option value="'+i+'">'+esc(e.time)+' · '+esc(e.name)+' 结束后</option>';}).join('') + '</select></label>' +
      '<div>到期主线优先，结束后续接大纲。' + (moonDirectorEnabled()?'':'导演已关闭，开启后才会推进。') + '</div>' +
      '<div style="margin:7px 0;display:flex;align-items:center;gap:9px;flex-wrap:wrap"><button type="button" id="moon-outline-plan" style="'+btnStyle+'">AI 拆解大纲</button>' +
      (hasValidCustomAIConfig() ? '<select id="moon-outline-model" aria-label="拆解模型" style="'+fieldStyle+';width:auto"><option value="main">酒馆主模型</option><option value="custom">独立 API</option></select>' : '<span>使用酒馆主模型</span>') + '</div>' +
      '<div id="moon-outline-msg" role="status" style="color:#f5cd92"></div><div id="moon-outline-preview"></div>' +
      '<button id="moon-outline-accept" type="button" style="'+btnStyle+';background:#135044;border-color:#4a9882;display:none">采用并加入本局</button>' +
      (list.length?'<details style="margin-top:12px" open><summary style="cursor:pointer">本局大纲 · '+list.length+' 个节点</summary>' +
        list.map(function(item,i){return moonOutlineCard(item,i,moonOutlineStatus(item,es));}).join('')+'</details>':'') + '</div>';
    showModalDialog('玩家大纲 · 本局剧情',html,null,{confirmText:'关闭',onOpen:function(mask){
      const get=function(s){return mask.querySelector(s);};
      const text=get('#moon-outline-text'), after=get('#moon-outline-after'), msg=get('#moon-outline-msg');
      const plan=get('#moon-outline-plan'), accept=get('#moon-outline-accept'), preview=get('#moon-outline-preview');
      let draft=null, version=0;
      function reset(){version++; draft=null;preview.innerHTML='';msg.textContent='';accept.style.display='none';}
      text.addEventListener('input',reset);after.addEventListener('change',reset);
      plan.onclick=async function(){
        if(plan.disabled)return;
        reset();
        const nodes=text.value.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
        if(!nodes.length){msg.textContent='先写下想要抵达的节点。';return;}
        if(!moonBooksCurrent(key)){msg.textContent='角色卡或绑定已变化，请重新打开大纲。';return;}
        const rev=version;
        const target=after.value===''?null:milestones[Number(after.value)];
        const anchor=target?{name:target.name,time:target.time}:null;
        plan.disabled=true;
        msg.textContent='正在结合当前剧情与主线安排事件…';
        try {
          const groups=await moonPlanOutline(nodes,anchor,get('#moon-outline-model')?.value || 'main');
          if(!mask.isConnected || rev!==version)return;
          if(!moonBooksCurrent(key))throw new Error('角色卡或绑定已变化，请重新打开大纲。');
          draft=groups.map(function(g){return {...g,after:anchor};});
          const n=draft.reduce(function(sum,item){return sum+item.events.length;},0);
          msg.textContent='预览 · '+draft.length+' 个节点，共 '+n+' 个事件。可修改大纲重新拆解。';
          preview.innerHTML=draft.map(function(g,i){return moonOutlineCard(g,i);}).join('');
          accept.style.display='inline-block';
          plan.textContent='重新拆解';
        } catch(e) {if(rev===version)msg.textContent='没有加入大纲。'+(e.message||String(e));}
        finally {plan.disabled=false;}
      };
      accept.onclick=function(){
        if(!draft || !mask.isConnected)return;
        if(!moonBooksCurrent(key)){msg.textContent='角色卡或绑定已变化，请重新打开大纲。';return;}
        const saved=moonOutlines();
        draft.forEach(function(item,i){saved.push({...item,id:'plot_'+Date.now().toString(36)+'_'+i+'_'+Math.random().toString(36).slice(2,9)});});
        if(!writeChatFeatureValue(MOON_OUTLINE_KEY,saved)){msg.textContent='无法保存，请检查当前聊天的存储空间。';return;}
        draft=null;mask.remove();refreshPanel();toast('已加入本聊天的大纲，主线间隙按顺序推进。','success');
      };
      mask.querySelectorAll('[data-outline-remove]').forEach(function(btn){
        btn.onclick=function(){
          if(!moonBooksCurrent(key))return;
          if(btn.dataset.confirm!=='yes'){btn.dataset.confirm='yes';btn.textContent='确认移除？';return;}
          const item=list[Number(btn.dataset.outlineRemove)];
          if(!writeChatFeatureValue(MOON_OUTLINE_KEY,moonOutlines().filter(function(p){return p.id!==item.id;})))return;
          btn.parentElement.remove();refreshPanel();
        };
      });
    }});
  }

  function openTimelineGeneratorDialog(panel) {
    const html = '<div style="font-size:11px;color:#cbd5e1;margin-bottom:10px;">根据角色卡与大纲生成带日期的本地时间表。要在主线间隙安排剧情，请用「玩家大纲」。</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">剧情大纲（可选）</div>' +
      '<textarea id="moon-tl-input" placeholder="例如：主角与角色共度四季、经历分歧与和好……" style="width:100%;box-sizing:border-box;min-height:100px;padding:9px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.25);background:#171a22;color:#e2e8f0;font-size:11.5px;line-height:1.6;resize:vertical;"></textarea>' +
      '<div style="margin-top:10px;font-size:11px;color:#94a3b8;margin-bottom:6px;">选择模型（未保存API时点开始会自动弹窗填写）：</div>' +
      '<div style="display:flex;gap:8px;">' +
      '<label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border-radius:4px;border:1px solid #a94d8b;background:#241025;cursor:pointer;"><input type="radio" name="moon-tl-model" value="custom" ' + (hasValidCustomAIConfig() ? 'checked' : '') + '><span style="font-size:12px;color:#ffc4e9;">🔑 我自己的 API' + (hasValidCustomAIConfig() ? '（已填好）' : '（要先填）') + '</span></label>' +
      '<label style="flex:1;display:flex;align-items:center;gap:6px;padding:8px;border-radius:4px;border:1px solid rgba(148,163,184,0.25);cursor:pointer;"><input type="radio" name="moon-tl-model" value="main" ' + (!hasValidCustomAIConfig() ? 'checked' : '') + '><span style="font-size:12px;">🎭 就用酒馆现在这个 AI</span></label></div>';
    showModalDialogCancelable('🕰️ 时间线生成器', html,
      async function() {
        const mask = mainDoc.getElementById('moon-modal-mask');
        const userInput = mask ? mask.querySelector('#moon-tl-input').value.trim() : '';
        const sel = mask ? mask.querySelector('input[name="moon-tl-model"]:checked') : null;
        const provider = sel ? sel.value : 'main';
        try { if (mask) mask.remove(); } catch (e) {}
        await runTimelineGenerator(panel, provider, userInput);
      },
      function() { toast('已取消', 'info'); },
      { confirmText: '开始生成', cancelText: '取消' });
  }

  async function runTimelineGenerator(panel, provider, userInput) {
    const key=moonBookScope();
    if (getSettings().timelineEnabled !== false) await moonLoadCardTimeline(false);
    if (!moonBooksCurrent(key)) return;
    const charInfo = collectCharInfoForBio('')+'\n当前剧情时间 '+readMvuLatest().stat_data.世界?.时间+
      '\n已有主线 '+JSON.stringify(moonDirectorTimeline().slice(0,24).map(function(e){return [e.time,e.name];}));
    const tpl = getPromptTemplates().timeline || DEFAULT_PROMPTS.timeline;
    const vars = {
      charInfo: charInfo,
      userInput: userInput || '（未提供额外大纲，请根据角色卡设定自由设计合理的主线与情感推进时间线）'
    };
    showLoadingDialog('AI 正在生成时间线...');
    let reply = '';
    try {
      reply = await moonTimelineModel(provider || 'main', renderPromptTemplate(tpl.sys, vars), renderPromptTemplate(tpl.user, vars)); if(!moonBooksCurrent(key)){if(isMoonChatCurrent(key.chat))closeLoadingDialog();return;}
    } catch (e) {
      closeLoadingDialog();
      toast('时间线生成失败：' + (e.message || e), 'warning');
      return;
    }
    closeLoadingDialog();
    if (typeof reply !== 'string') reply = (reply && (reply.content || reply.text)) || String(reply || '');
    reply = String(reply).trim();
    if (!reply) {
      showModalDialog('❌ 生成失败', '<div>AI 未返回内容。</div>', null, { confirmText: '关闭' });
      return;
    }
    let formatted = reply;
    try {
      const arr = extractJson(reply);
      if (Array.isArray(arr) && arr.length) {
        formatted = arr.map(function(item) {
          if (!item || typeof item !== 'object') return '';
          const name = String(item.name || item.title || item.comment || '').replace(/^\[Timeline\]\s*/i, '').trim();
          const time = String(item.time || item.时间 || '').trim();
          const desc = String(item.desc || item.content || item.描述 || '').replace(/\n+/g, ' ').trim();
          const major = /重大|关键/.test(String(item.type || item.类型 || '')) || item.isMajor === true;
          if (!time) return '';
          const head = name || desc.slice(0, 20) || '事件';
          const extra = (desc && desc !== head) ? ' ' + desc : '';
          return '时间：' + time + '\n内容：【' + head + '】' + extra + (major ? '（重大）' : '');
        }).filter(Boolean).join('\n\n');
      }
    } catch (e) {}
    if(!moonBooksCurrent(key))return;
    const items = parseTimelineText(formatted);
    if (!items.length) { showTimelineResultDialog(formatted, { title: '(AI 生成时间线)' }, { tag: 'AI' }); return; }
    const added = addTimelineEvents(items);
    toast('已存进脚本：新增 ' + added + ' 条时间线（重复的会跳过）', 'success');
    openTimelineManagerDialog(panel);
  }

async function runTimelineMultiConvert(panel, entries) {
  const key=moonBookScope(), pool=moonCurrentTimelineBooks()?.entries || [];
  if(!entries?.length || !entries.every(function(e){return pool.some(function(row){
    return row.bookName===e.bookName && row.uid===e.uid && row.content===e.content && row.title===e.title;
  });})) {toast('条目已经变化，请重新读取绑定书。','warning');return;}
  // 合并所有选中条目
  const merged = entries.map(function(e) {
    return '=== 【' + (e.bookName || '未知书') + '】' + (e.title || '(无标题)') + ' ===\n' + String(e.content || '');
  }).join('\n\n');
  const raw = merged.slice(0, 12000);
  if (!raw.trim()) { showModalDialog('⚠️ 无法转写', '<div>选中条目内容为空。</div>', null, { confirmText: '关闭' }); return; }
  showLoadingDialog('AI 正在转写时间线...');
  let reply = '';
  try { reply = await moonTimelineModel('main', buildTimelineConvertSysPrompt(), '【原始时间线内容】\n' + raw); if(!moonBooksCurrent(key)){if(isMoonChatCurrent(key.chat))closeLoadingDialog();return;} }
  catch (e) { closeLoadingDialog(); toast('调用失败：' + (e.message || e), 'warning'); return; }
  closeLoadingDialog();
  if (typeof reply !== 'string') reply = (reply && (reply.content || reply.text)) || String(reply);
  reply = String(reply).trim();
  const m = reply.match(/```(?:[a-zA-Z]*)?\s*([\s\S]*?)```/); if (m) reply = m[1].trim();
  if (!reply) { showModalDialog('❌ 转写失败', '<div>AI 未返回内容。</div>', null, { confirmText: '关闭' }); return; }
  showTimelineResultDialog(reply, { title: '(合并转写 ' + entries.length + ' 条)' }, { tag: getTimelineTag() || '[WorldTimeline]' });
}

function openTimelineTagDialog(panel, onDone) {
  const cur = getTimelineTag();
  const html = '<div style="font-size:11px;color:#cbd5e1;line-height:1.7;margin-bottom:10px;">' +
    '填一个标签名（例如 <code style="color:#7dd3fc;">[WorldTimeline]</code> 或 <code style="color:#7dd3fc;">世界时间线</code>）。<br>' +
    '启用后扫描会优先匹配以此标签开头的条目。<br>' +
    '<span style="color:#fbbf24;">留空即关闭。</span></div>' +
    '<input id="moon-tltag-input" type="text" value="' + String(cur || '').replace(/"/g, '&quot;') + '" placeholder="例如：[WorldTimeline]" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12.5px;">';
  showModalDialogCancelable('📜 自定义时间线标签', html,
    function() {
      const mask = mainDoc.getElementById('moon-modal-mask');
      const v = mask ? mask.querySelector('#moon-tltag-input').value.trim() : '';
      setTimelineTag(v);
      try { if (mask) mask.remove(); } catch (e) {}
      toast(v ? ('时间线标签已设为：' + v) : '已恢复默认时间线标签', 'info');
      try { refreshPanel(); } catch (e) {}
      if (typeof onDone === 'function') setTimeout(onDone, 200);
    },
    function() { toast('已取消', 'info'); if (typeof onDone === 'function') setTimeout(onDone, 200); },
    { confirmText: '保存', cancelText: '取消' });
}

function openTimelineKeywordDialog(panel, onDone) {
  const cur = getTimelineKeywords();
  const html = '<div style="font-size:11px;color:#cbd5e1;line-height:1.7;margin-bottom:8px;">' +
    '扫描时会用这些关键词匹配世界书条目的<strong>标题和正文</strong>。<br>' +
    '<span style="color:#fbbf24;">默认：时间线 / 时间剧情 / 主线剧情</span></div>' +
    '<textarea id="moon-tlkw-input" placeholder="每行一个关键词" style="width:100%;box-sizing:border-box;min-height:120px;padding:9px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.3);background:#171a22;color:#e2e8f0;font-size:12px;line-height:1.7;resize:vertical;font-family:inherit;">' + cur.join('\n') + '</textarea>' +
    '<div style="margin-top:8px;font-size:10.5px;color:#64748b;line-height:1.6;">每行一个，空行自动忽略。</div>';
  showModalDialogCancelable('🔍 时间线关键词', html,
    function() {
      const mask = mainDoc.getElementById('moon-modal-mask');
      const v = mask ? mask.querySelector('#moon-tlkw-input').value : '';
      const list = String(v).split('\n').map(function(x) { return x.trim(); }).filter(Boolean);
      setTimelineKeywords(list.length ? list : DEFAULT_TIMELINE_KEYWORDS);
      try { if (mask) mask.remove(); } catch (e) {}
      toast('已保存 ' + (list.length || DEFAULT_TIMELINE_KEYWORDS.length) + ' 个关键词', 'success');
      if (typeof onDone === 'function') setTimeout(onDone, 200);
    },
    function() { toast('已取消', 'info'); if (typeof onDone === 'function') setTimeout(onDone, 200); },
    { confirmText: '保存', cancelText: '取消' });
}

