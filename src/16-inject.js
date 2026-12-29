/* 16-inject.js —— 扩展提示词统一经 callSetPrompt 登记。正文规则走系统提示区，
   短提醒走 ST 的 IN_CHAT 深度 0。请求组装后再核对本轮提醒和建档资料。 */

  /* 本轮实际注入过的全部文本。词条库靠它判断「这一轮 AI 手里到底有没有那个标签」，
     比扫聊天记录准得多——脚本刚注入的 [初见|…] 在对话里还不存在。 */
  let _roundInjectedText = '';
  function resetRoundInjectedText() { _roundInjectedText = ''; }
  function getRoundInjectedText() { return _roundInjectedText; }
  function setRoundInjectedText(t) { _roundInjectedText = String(t || ''); }
  function appendRoundInjectedText(value) {
    if (!value || typeof value !== 'string') return;
    const room = 20000 - _roundInjectedText.length;
    if (room <= 2) return;
    _roundInjectedText += '\n' + (value.length > room ? value.slice(0, room) : value);
  }

  // ST 分别在系统提示词与聊天历史两条路径处理 0/2 和 1。
  const PROMPT_POS_BEFORE = 2;
  const PROMPT_POS_IN_PROMPT = 0;
  const PROMPT_POS_IN_CHAT = 1;
  let _injectReport = { at: 0, items: [], total: 0 };

  function normalizePromptPos(position) {
    // 保留其他功能原有的系统区位置。
    return Number(position) === PROMPT_POS_BEFORE ? PROMPT_POS_BEFORE : PROMPT_POS_IN_PROMPT;
  }

  function noteInjection(key, value, pos, depth) {
    try {
      const len = String(value || '').length;
      const items = _injectReport.items.filter(function(it) { return it.key !== key; });
      if (len > 0) items.push({ key: String(key), chars: len, pos: pos, depth: depth });
      _injectReport = { ..._injectReport, at: Date.now(), items: items, total: items.reduce(function(a, b) { return a + b.chars; }, 0) };
    } catch (e) {}
  }

  function getInjectReport() {
    if (!getChatStateKey()) return { at: 0, items: [], total: 0 };
    if (_injectReport.items.length) return _injectReport;
    /* 刷新页面后内存里是空的，但玩家想看「上一轮到底注没注」——
       所以每轮结束时落一份到本地，重开面板还能读到。 */
    try {
      const st = getStorage();
      const raw = st && st.getItem('moon_inject_report_v1_' + getChatStateKey());
      const saved = raw ? JSON.parse(raw) : null;
      if (saved && saved.items && saved.items.length) return saved;
    } catch (e) {}
    return _injectReport;
  }

  function saveInjectReport() {
    try {
      const st = getStorage();
      if (!st || !getChatStateKey() || !_injectReport.items.length) return false;
      st.setItem('moon_inject_report_v1_' + getChatStateKey(), JSON.stringify(_injectReport));
      return true;
    } catch (e) { return false; }
  }

  function callSetPrompt(key, value, position, depth, scan) {
    const pos = key === PROMPT_KEY + '_voice' && position === PROMPT_POS_IN_CHAT
      ? PROMPT_POS_IN_CHAT : normalizePromptPos(position);
    const dep = Math.max(0, Number(depth) || 0);
    try { if (typeof mainWin.setExtensionPrompt === 'function') { mainWin.setExtensionPrompt(key, value, pos, dep, scan, 0); noteInjection(key, value, pos, dep); appendRoundInjectedText(value); return true; } } catch (e) {}
    try { if (typeof window.setExtensionPrompt === 'function') { window.setExtensionPrompt(key, value, pos, dep, scan, 0); noteInjection(key, value, pos, dep); appendRoundInjectedText(value); return true; } } catch (e) {}
    try { const ctx = getSTCtx(); if (ctx && typeof ctx.setExtensionPrompt === 'function') { ctx.setExtensionPrompt(key, value, pos, dep, scan, 0); noteInjection(key, value, pos, dep); appendRoundInjectedText(value); return true; } } catch (e) {}
    return false;
  }

  /* 把上一轮注入过的键全部清空：后台静默生成（要 JSON 的那些）之前调用，
     免得七节剧情规则去干扰它。正常轮会在 generation_started 重新注满。 */
  function clearMoonPrompts() {
    try {
      const keys = (_injectReport.items || []).map(function(it) { return it.key; });
      keys.forEach(function(k) { try { callSetPrompt(k, '', 0, 0, false); } catch (e) {} });
      _injectReport = { at: Date.now(), items: [], total: 0 };
      return keys.length;
    } catch (e) { return 0; }
  }

  function moonContentText(m) {
    const c = m && m.content;
    if (typeof c === 'string') return c;
    return Array.isArray(c) ? c.map(function(part) { return part?.text || ''; }).join('\n') : '';
  }

  // 扩展提示的登记、组装后的请求和模型回包是三个不同环节。只把检查结果记入回执。
  function verifyMoonPrompt(turn, packet, field) {
    if (!turn?.note || !packet || packet.dryRun || !isMoonChatCurrent(turn.scope)) return false;
    const prompt = packet[field];
    const chat = Array.isArray(prompt);
    if (chat ? !prompt.length || prompt===getSTCtx()?.chat : typeof prompt!=='string' || !prompt.trim()) return false;
    const userOnly = /^(?:openai\/)?o1/i.test(packet.model || '');
    const relevant = function(m) {
      return m && (m.role==='system' || m.role==='developer' || (userOnly && m.role==='user'));
    };
    let index = chat ? prompt.length : 0;
    while(index && prompt[index-1]?.role==='assistant') index--;
    const compact = function(str){return String(str || '').replace(/\s+/g,'');};
    const template = compact(turn.note);
    const includesNote = function(s) {
      return s.includes(MOON_NOTE_MARK) && compact(s).includes(template);
    };
    const check = function(test) {
      return chat ? prompt.some(function(m){return relevant(m) && test(moonContentText(m));}) : test(packet[field]);
    };
    const has = function(mark){return check(function(s){return s.includes(mark);});};
    const missing = [];
    if (turn.director && turn.view?.revision===moonDirectorRevision && moonBooksCurrent(turn.view.bookKey) && moonDirectorEnabled() && !has(MOON_DIRECTOR_MARK)) missing.push(turn.director);
    if (turn.evidence && !has(MOON_PROFILE_MARK)) missing.push(turn.evidence);
    let intact = check(includesNote);
    // 若预设把完整提醒挪到了长历史之前，将独立的提醒移到预填之前；不改玩家原话或前缀。
    if (chat && intact) {
      const old = prompt.findIndex(function(m){return relevant(m) && typeof m.content==='string' && m.content.trim()===turn.note;});
      if(old>=0 && old<index-1) {
        const row = prompt.splice(old,1)[0];
        prompt.splice(index-1,0,row);
        turn.reordered=true;
      } else if(old===-1 && !prompt.slice(Math.max(0,index-2),index).some(function(m){return relevant(m) && includesNote(moonContentText(m));})) {
        // 合并系统段不能整段挪动。只剪出我们自己的原文，保留其它插件的内容和顺序。
        const i=prompt.findIndex(function(m){return m?.role==='system' && typeof m.content==='string' && m.content.includes(turn.note);});
        if(i>=0){
          prompt[i]={...prompt[i],content:prompt[i].content.replace(turn.note,'').trim()};
          turn.reordered=true;
          intact=false;
        }
      }
    }
    if (!intact) missing.push(turn.note);
    if (missing.length) {
      const text = missing.join('\n\n');
      if (chat) {
        // 严格交替角色的模型沿用宿主已转换的 user 角色。
        const position = intact && index>0 && relevant(prompt[index-1]) && includesNote(moonContentText(prompt[index-1])) ? index-1 : index;
        prompt.splice(position,0,{role:userOnly?'user':'system',content:text});
      } else packet[field]=text+'\n\n'+prompt;
      turn.repaired=true;
    }
    turn.checked=check(includesNote);
    turn.stage=field==='messages'?'发送前':chat?'组装后':'文本请求';
    _injectReport.checked=turn.checked;
    _injectReport.repaired=!!turn.repaired;
    saveInjectReport();
    return turn.checked;
  }

  function moonCaptureReply(latest, active) {
    const turn=active?.request;
    const receipt={
      stage:turn?.stage || '', checked:!!turn?.checked, repaired:!!turn?.repaired,
      reordered:!!turn?.reordered, streamRecovered:false,
      expected:turn?.expect || [], needsBoot:!!turn?.boot
    };
    // 回包只在本轮内存中传递。某些输出正则在 MESSAGE_RECEIVED 之前已删掉状态块。
    let body=String(latest.msg.mes || '');
    const stream=active?.streamTail;
    if (stream && !extractAllJudgeTags(body).length && !extractAllBootstrapTags(body).length) {
      const re = new RegExp(MOON_BLOCK_RE.source, 'gi');
      let last=null,m;
      while((m=re.exec(stream))) last=m;
      if(last && !stream.slice(last.index+last[0].length).replace(/<ruled>[\s\S]*?<\/ruled>/gi,'').replace(/^[\s`]*s?[\s`]*$/i,'').trim()) {
        const block=parseMoonPhaseBlocks(last[0]);
        if(block.judges.length || block.bootstraps.length){
          body=stripMoonOrphanBlocksFromText(body).text+'\n'+last[0];
          receipt.streamRecovered=true;
        }
      }
    }
    receipt.hasHeader=MOON_BLOCK_DETECT_RE.test(body);
    receipt.hasJudgeField=/(?:判定|好感判定)[*`_\s]*[=＝:：|｜]/.test(body);
    return {body,receipt};
  }
