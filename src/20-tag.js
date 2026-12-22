  function parseSylveinaBody(bodyStr, fullMatch) {
    if (!bodyStr) return null;
    const rawParts = String(bodyStr).split(/[|｜]/).map(function(s) { return s.trim(); }).filter(Boolean);
    if (rawParts.length < 2) return null;
    let level = '';
    let sign = '';
    let baseValue = NaN;
    let dimension = 'E';
    let charName = '';
    const levelMap = { L: '日常', M: '关键', H: '重大' };
    for (let i = 0; i < rawParts.length; i++) {
      const p = rawParts[i];
      const upper = p.toUpperCase();
      if (!level && (upper === 'L' || upper === 'M' || upper === 'H')) {
        level = upper;
        continue;
      }
      if (!level && (p === '日常' || p === '关键' || p === '重大' || p === '彩蛋')) {
        level = p === '日常' ? 'L' : (p === '关键' ? 'M' : 'H');
        continue;
      }
      if (!sign && (p === '+' || p === '-' || p === '＋' || p === '－' || p === '−' || p === '—' || p === '正向' || p === '负向')) {
        sign = (p === '-' || p === '－' || p === '−' || p === '—' || p === '负向') ? '-' : '+';
        continue;
      }
      if ((upper === 'E' || upper === 'P' || upper === 'R' || upper === 'I') && isNaN(Number(p))) {
        dimension = upper;
        continue;
      }
      if (p === '好感度' || p === '好感' || p === '肉体值' || p === '肉体' || p === '阶段值' || p === '阶段' || p === '嫉妒值' || p === '嫉妒') {
        dimension = p.indexOf('肉') === 0 ? 'P' : (p.indexOf('阶') === 0 ? 'R' : (p.indexOf('嫉') === 0 ? 'I' : 'E'));
        continue;
      }
      // 注意：短横必须放在字符类末尾或转义。写成 [+-＋－−—] 会被 JS 当成「+ 到 ＋」的
      // Unicode 范围（U+002B–U+FF0B），把数字也吞进去，导致 +99 解析成 +9、+12 解析成 +2。
      const numMatch = p.match(/^([+\-＋－−—])?\s*(\d+(?:\.\d+)?)$/);
      if (numMatch && isNaN(baseValue)) {
        if (!sign && numMatch[1]) {
          sign = (numMatch[1] === '-' || numMatch[1] === '－' || numMatch[1] === '−' || numMatch[1] === '—') ? '-' : '+';
        }
        baseValue = parseFloat(numMatch[2]);
        continue;
      }
      if (!charName) {
        charName = p;
      }
    }
    if (!level) level = 'L';
    if (!sign) sign = '+';
    if (isNaN(baseValue)) return null;
    const eventType = levelMap[level] || '日常';
    const direction = sign === '+' ? '正向' : '负向';
    const canonicalTag = '[Sylveina|' + (charName ? charName + '|' : '') + level + '|' + sign + '|' + baseValue + ']';
    // 规范化时保留角色名，否则多人卡标签在「正则美化」环节会被抹成无名标签，导致一人加分全员加分
    const canonicalSimpleTag = '[Sylveina|' + (charName ? charName + '|' : '') + level + '|' + sign + '|' + baseValue + ']';
    return {
      level: level,
      sign: sign,
      direction: direction,
      eventType: eventType,
      dimension: dimension || 'E',
      baseValue: baseValue,
      charName: charName,
      fullMatch: fullMatch || canonicalTag,
      canonicalTag: canonicalTag,
      canonicalSimpleTag: canonicalSimpleTag
    };
  }

  /* 心声标签：[心声|角色名|一句内心话]
     为什么要单独造一个标签：模型对「角色.X.心声=…」这种后台变量行经常漏写，
     而漏写时脚本没有任何东西可抓（状态卡只能显示「本轮未收到」）。
     这个标签每轮由脚本注入在 prompt 最下面一行强制要求，短、固定、只有一个语义，
     模型照抄的概率明显高于一整块后台变量。
     两种写法都收：谁后到用谁；标签会被从正文里删掉，玩家看不到。

     内容段只排除右方括号类（] 〕 】 ］）和换行，**不排除圆括号**：
     内心话里带括号太常见了（「他居然记得（那次礼堂）的事」），
     把 ）和 ) 也列进排除集的话，标签会被截成半句。
     两端的定界符也只认方括号类：以前把 ） 也算成合法闭合符，
     于是模型漏写 ] 而内容里又刚好有个 ） 时，正则就把半个标签当完整标签吃掉，
     剩下的「后面还有正文」接在括号后面 —— 玩家看到半句标签。现在漏写 ] 就整行留着。 */
  const VOICE_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b]\s*心声\s*[|\uff5c\u4e28\u2223]([^|\uff5c\u4e28\u2223\]\u3015\u3011\uff3d\r\n]+)[|\uff5c\u4e28\u2223]([^\]\u3015\u3011\uff3d\r\n]*)[\]\u3015\u3011\uff3d]/gi;

  /* ── 统一大标签状态块：[MoonPhase]...[/MoonPhase]（兼收旧版 <MoonPhase>...</MoonPhase>） ──
     为什么主格式用方括号 [MoonPhase] 而不用尖括号 <MoonPhase>：
     真实酒馆渲染聊天气泡时会经过 DOMPurify 清洗，未知 HTML 标签 <MoonPhase> / </MoonPhase>
     会被直接剥掉外壳、只剩里面的裸文本留在气泡里，导致 CSS 和 DOM 清洗器都抓不到外框。
     改用纯文本方括号 [MoonPhase]...[/MoonPhase] 不会被 DOMPurify 破坏；同时继续兼容解析和剥离
     旧版 <MoonPhase>...</MoonPhase>，以及外框被剥后残留的孤立 [角色|名字] + 键值行块。 */
  const MOON_BLOCK_RE = /(?:[\[\u3014\u3010\uff3b]\s*(?:MoonPhase|MoonStatus|月相状态)\s*[\]\u3015\u3011\uff3d]([\s\S]*?)(?:[\[\u3014\u3010\uff3b]\s*\/\s*(?:MoonPhase|MoonStatus|月相状态)\s*[\]\u3015\u3011\uff3d]|$)|(?:<|&lt;)\s*(?:MoonPhase|MoonStatus|月相状态)(?:\s[^>&]*)?(?:>|&gt;)([\s\S]*?)(?:(?:<\/|&lt;\/)\s*(?:MoonPhase|MoonStatus|月相状态)\s*(?:>|&gt;)|$))/gi;
  const MOON_BLOCK_DETECT_RE = /(?:[\[\u3014\u3010\uff3b]\s*(?:MoonPhase|MoonStatus|月相状态)\s*[\]\u3015\u3011\uff3d]|(?:<|&lt;)\s*(?:MoonPhase|MoonStatus|月相状态)(?:\s[^>&]*)?(?:>|&gt;))/i;
  const MOON_ORPHAN_HEADER_LINE_RE = /^[\[\u3014\u3010\uff3b]\s*(?:角色|人物)\s*[|｜\u4e28\u2223:：]\s*([^\]\u3015\u3011\uff3d\r\n<]{1,24}?)\s*[\]\u3015\u3011\uff3d]$/;
  const MOON_ORPHAN_FIELD_LINE_RE = /^(?:在场|出场|情绪|神情|心情|服饰|装束|衣着|穿着|心声|内心|内心话|判定|好感判定|肉体|欲望|肉体值|嫉妒|醋意|嫉妒值|建档|初始建档|事件|对玩家称呼|专属称呼|世界\s*[.．]\s*(?:时间|地点|天气|温度))\s*[=＝:：]/;
  const MOON_ORPHAN_DETECT_RE = /[\[\u3014\u3010\uff3b]\s*(?:角色|人物)\s*[|｜\u4e28\u2223:：][^\]\u3015\u3011\uff3d\r\n<]{1,24}[\]\u3015\u3011\uff3d][\s\S]{0,60}?(?:在场|情绪|心声|判定|建档|肉体|嫉妒|对玩家称呼|专属称呼)\s*[=＝:：]/;

  function _parseMoonBlockBody(body, matchIndex, matchEnd, fullMatch, res) {
    const lines = String(body || '').split(/\r?\n/);
    let curChar = null;
    const flushCharBoot = function(ctx) {
      if (!ctx || !ctx.bootRaw) return;
      const parts = ctx.bootRaw.split(/[|｜\u4e28\u2223]/).map(function(x) { return x.trim(); });
      const nums = []; const texts = [];
      for (let i = 0; i < parts.length; i++) {
        const pp = parts[i];
        const nm = pp.replace(/[＋－−—]/g, function(c) { return (c === '＋') ? '+' : '-'; });
        if (nums.length < 2 && /^[+\-]?\d+(?:\.\d+)?$/.test(nm)) { nums.push(parseFloat(nm)); continue; }
        if (pp) texts.push(pp);
      }
      if (nums.length) {
        let emo = '', voi = '', basis = '';
        if (texts.length === 1) {
          basis = texts[0];
        } else if (texts.length === 2) {
          if (texts[0].length <= 8 && !/[，。！？,.!?]/.test(texts[0])) { emo = texts[0]; basis = texts[1]; }
          else { voi = texts[0]; basis = texts[1]; }
        } else if (texts.length >= 3) {
          emo = texts[0]; voi = texts[1]; basis = texts.slice(2).join(' ');
        }
        res.bootstraps.push({
          charName: ctx.name,
          E: nums[0],
          P: nums.length > 1 ? nums[1] : 0,
          emoji: emo || ctx.emoji || '',
          voice: voi || ctx.voice || '',
          basis: basis,
          index: matchIndex,
          end: matchEnd,
          fullMatch: fullMatch
        });
      }
      ctx.bootRaw = '';
    };

    for (let li = 0; li < lines.length; li++) {
      const rawLine = String(lines[li] || '').trim();
      if (!rawLine || /^[-=─═]{3,}$/.test(rawLine)) continue;

      let headerName = '';
      const hm1 = rawLine.match(/^[\[\u3014\u3010\uff3b]\s*(?:角色|人物)\s*[|｜\u4e28\u2223:：]\s*([^\]\u3015\u3011\uff3d]+?)[\]\u3015\u3011\uff3d]$/);
      const hm2 = !hm1 && rawLine.match(/^[\[\u3014\u3010\uff3b]\s*([^|｜\u4e28\u2223\]\u3015\u3011\uff3d:：=＝]{1,24}?)\s*[\]\u3015\u3011\uff3d]$/);
      const hm3 = (!hm1 && !hm2) && rawLine.match(/^#{2,4}\s*(?:角色\s*[:：|｜]\s*)?([^\r\n]{1,24})$/);
      if (hm1) headerName = String(hm1[1] || '').trim();
      else if (hm2 && !/^(?:世界|环境|全局|说明|格式|备注|事件|判定|心声|肉体|嫉妒|建档|转折|Sylveina|MoonPhase|\/MoonPhase|MoonStatus|\/MoonStatus|月相状态|\/月相状态)$/i.test(String(hm2[1] || '').trim())) {
        headerName = String(hm2[1] || '').trim();
      } else if (hm3 && !/^(?:世界|环境|全局|说明|格式|备注)/i.test(String(hm3[1] || '').trim())) {
        headerName = String(hm3[1] || '').trim();
      }
      if (headerName) {
        if (curChar) flushCharBoot(curChar);
        curChar = { name: headerName, emoji: '', voice: '', bootRaw: '' };
        if (res.names.indexOf(headerName) < 0) res.names.push(headerName);
        continue;
      }

      if (/^[\[\u3014\u3010\uff3b]\s*(?:判定|心声|肉体|嫉妒|建档|事件|Sylveina)\s*[|｜\u4e28\u2223]/i.test(rawLine)) {
        continue;
      }
      if (/^(?:世界|角色)\s*[.．]/.test(rawLine)) {
        res.backendLines.push(rawLine);
        continue;
      }

      const kv = rawLine.match(/^([^\s=＝:：]{1,12})\s*[=＝:：]\s*([\s\S]*)$/);
      if (!kv) continue;
      const k = String(kv[1] || '').trim();
      const val = String(kv[2] || '').trim();
      if (!val) continue;

      if (!curChar && /^(?:时间|世界时间|日期)$/.test(k)) { res.world.时间 = val; res.backendLines.push('世界.时间=' + val); continue; }
      if (!curChar && /^(?:地点|位置|场景)$/.test(k)) { res.world.地点 = val; res.backendLines.push('世界.地点=' + val); continue; }
      if (!curChar && /^(?:天气)$/.test(k)) { res.world.天气 = val; res.backendLines.push('世界.天气=' + val); continue; }
      if (!curChar && /^(?:温度|气温)$/.test(k)) { res.world.温度 = val; res.backendLines.push('世界.温度=' + val); continue; }
      if (!curChar && /^(?:事件)$/.test(k)) {
        const evs = _parseEventTagFromString('[事件|' + val + ']', matchIndex, matchEnd);
        evs.forEach(function(e) { res.events.push(e); });
        continue;
      }
      if (!curChar) continue;

      const cn = curChar.name;
      if (/^(?:在场|出场)$/.test(k)) {
        const away = /^(?:否|不在场|离场|不在|缺席|false|0|no|off)$/i.test(val);
        res.backendLines.push('角色.' + cn + '.在场=' + (away ? 'false' : 'true'));
      } else if (/^(?:情绪|神情|心情)$/.test(k)) {
        curChar.emoji = val;
        res.backendLines.push('角色.' + cn + '.情绪=' + val);
      } else if (/^(?:服饰|装束|衣着|穿着)$/.test(k)) {
        res.backendLines.push('角色.' + cn + '.服饰=' + val);
      } else if (/^(?:对玩家称呼|专属称呼)$/.test(k)) {
        res.backendLines.push('角色.' + cn + '.对玩家称呼=' + val);
      } else if (/^(?:心声|内心|内心话)$/.test(k)) {
        curChar.voice = val;
        res.voices.push({ name: cn, text: val, fullMatch: rawLine, index: matchIndex, end: matchEnd });
      } else if (/^(?:判定|好感判定|好感)$/.test(k)) {
        const jList = _parseJudgeTagFromString('[判定|' + cn + '|' + val + ']', matchIndex, matchEnd);
        jList.forEach(function(j) { res.judges.push(j); });
      } else if (/^(?:肉体|欲望|肉体值|亲密)$/.test(k)) {
        const d = _parseMoonDimLine(cn, 'P', '肉体', val);
        if (d) { d.index = matchIndex; d.end = matchEnd; res.dims.push(d); }
      } else if (/^(?:嫉妒|醋意|暗涌|嫉妒值)$/.test(k)) {
        const d = _parseMoonDimLine(cn, 'I', '嫉妒', val);
        if (d) { d.index = matchIndex; d.end = matchEnd; res.dims.push(d); }
      } else if (/^(?:建档|初始建档)$/.test(k)) {
        curChar.bootRaw = val;
      } else if (/^(?:事件)$/.test(k)) {
        const evs = _parseEventTagFromString('[事件|' + val + ']', matchIndex, matchEnd);
        evs.forEach(function(e) { res.events.push(e); });
      }
    }
    if (curChar) flushCharBoot(curChar);
  }

  function stripMoonOrphanBlocksFromText(src) {
    if (!src || typeof src !== 'string') return { text: src || '', hit: 0 };
    let hit = 0;
    let text = src;
    if (MOON_BLOCK_DETECT_RE.test(text)) {
      text = text.replace(new RegExp('(?:' + MOON_BLOCK_RE.source + ')(?:[ \\t]*\\r?\\n[ \\t]*s[ \\t]*(?=\\r?\\n|$))?', 'gi'), function() { hit++; return ''; });
    }
    text = text.replace(/(?:[\[\u3014\u3010\uff3b]\s*\/?\s*(?:MoonPhase|MoonStatus|月相状态)\s*[\]\u3015\u3011\uff3d]|(?:<\/?|&lt;\/?)\s*(?:MoonPhase|MoonStatus|月相状态)\s*(?:>|&gt;))/gi, function() {
      hit++; return '';
    });
    const lines = text.split(/\r?\n/);
    const kept = [];
    for (let i = 0; i < lines.length; i++) {
      const trimmed = String(lines[i] || '').trim();
      if (MOON_ORPHAN_HEADER_LINE_RE.test(trimmed)) {
        let j = i + 1;
        let fieldCount = 0;
        while (j < lines.length) {
          const t2 = String(lines[j] || '').trim();
          if (!t2) { j++; continue; }
          if (MOON_ORPHAN_FIELD_LINE_RE.test(t2) || MOON_ORPHAN_HEADER_LINE_RE.test(t2)) {
            if (MOON_ORPHAN_FIELD_LINE_RE.test(t2)) fieldCount++;
            j++;
            continue;
          }
          break;
        }
        if (fieldCount > 0) {
          if (j < lines.length && /^\s*s\s*$/i.test(String(lines[j] || ''))) j++;
          hit += fieldCount + 1;
          i = j - 1;
          continue;
        }
      }
      if (/^世界\s*[.．]\s*(?:时间|地点|天气|温度)\s*[=＝]/.test(trimmed)) {
        hit++;
        continue;
      }
      kept.push(lines[i]);
    }
    return { text: kept.join('\n'), hit: hit };
  }

  function stripMoonBlocksAndOrphansFromHtml(html) {
    if (!html || typeof html !== 'string') return html || '';
    let out = html;
    if (MOON_BLOCK_DETECT_RE.test(out)) {
      out = out.replace(new RegExp('(?:' + MOON_BLOCK_RE.source + ')(?:\\s*(?:<br\\s*\\/?>|\\r?\\n|<\\/p>\\s*<p[^>]*>)?\\s*s(?=\\s*(?:<\\/p>|<\\/div>|<br\\s*\\/?>|$)))?', 'gi'), '');
    }
    /* 兜底清理 DOMPurify 吃掉 <MoonPhase> 外壳后残留的孤立 [角色|名字] + 键值行块（兼容 <br> / </p><p> / 表情 img） */
    const sep = '(?:\\s*<br\\s*\\/?>\\s*|\\s*<\\/p>\\s*<p[^>]*>\\s*|\\s*<\\/div>\\s*<div[^>]*>\\s*|\\r?\\n)+';
    const valPart = '(?:<(?:img|span|em|strong)\\b[^>]*>(?:<\\/(?:span|em|strong)>)?|[^<\\r\\n])*';
    const fieldPart = '(?:在场|出场|情绪|神情|心情|服饰|装束|衣着|穿着|心声|内心|内心话|判定|好感判定|肉体|欲望|肉体值|嫉妒|醋意|嫉妒值|建档|初始建档|事件|对玩家称呼|专属称呼|世界\\s*[.．]\\s*(?:时间|地点|天气|温度))\\s*[=＝:：]' + valPart;
    const headerPart = '[\\[\\u3014\\u3010\\uff3b]\\s*(?:角色|人物)\\s*[|｜\\u4e28\\u2223:：][^\\]\\u3015\\u3011\\uff3d<\\r\\n]{1,24}[\\]\\u3015\\u3011\\uff3d]';
    const orphanHtmlRe = new RegExp(
      '(?:世界\\s*[.．]\\s*(?:时间|地点|天气|温度)\\s*[=＝]' + valPart + sep + ')*' +
      headerPart + '(?:' + sep + '(?:' + fieldPart + '|' + headerPart + '))+(?:\\s*(?:<br\\s*\\/?>|\\r?\\n|<\\/p>\\s*<p[^>]*>)?\\s*s(?=\\s*(?:<\\/p>|<\\/div>|<br\\s*\\/?>|$)))?',
      'gi'
    );
    out = out.replace(orphanHtmlRe, '');
    out = out.replace(new RegExp('(?:^|<p[^>]*>|<br\\s*\\/?>|\\r?\\n)\\s*世界\\s*[.．]\\s*(?:时间|地点|天气|温度)\\s*[=＝]' + valPart, 'gi'), function(m) {
      return m.charAt(0) === '<' ? (m.match(/^<p[^>]*>/i) ? '<p>' : '') : '';
    });
    out = out.replace(/(?:[\[\u3014\u3010\uff3b]\s*\/?\s*(?:MoonPhase|MoonStatus|月相状态)\s*[\]\u3015\u3011\uff3d]|(?:<\/?|&lt;\/?)\s*(?:MoonPhase|MoonStatus|月相状态)\s*(?:>|&gt;))/gi, '');
    return out;
  }

  function _parseMoonDimLine(charName, dim, label, rawVal) {
    const v = String(rawVal || '').trim();
    if (!v || /^(?:0|\+0|-0|无|不变|无变化|none|-)$/i.test(v)) return null;
    if (/[|｜\u4e28\u2223]/.test(v)) {
      const p = parseSylveinaBody((charName ? charName + '|' : '') + v, '[' + label + '|' + v + ']');
      if (!p) return null;
      p.dimension = dim;
      p.dimLabel = label;
      return p;
    }
    const m = v.match(/^([+\-＋－−—]?)\s*(\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const num = parseFloat(m[2]);
    if (!isFinite(num) || num === 0) return null;
    const isNeg = m[1] === '-' || m[1] === '－' || m[1] === '−' || m[1] === '—';
    return {
      charName: charName || '',
      eventType: '日常',
      level: 'L',
      direction: isNeg ? '负向' : '正向',
      sign: isNeg ? '-' : '+',
      baseValue: num,
      dimension: dim,
      dimLabel: label,
      fullMatch: label + '=' + v
    };
  }

  function parseMoonPhaseBlocks(mes) {
    const res = {
      hasBlock: false,
      world: {},
      names: [],
      voices: [],
      judges: [],
      dims: [],
      bootstraps: [],
      events: [],
      backendLines: []
    };
    if (!mes || typeof mes !== 'string') return res;
    if (MOON_BLOCK_DETECT_RE.test(mes)) {
      const re = new RegExp(MOON_BLOCK_RE.source, 'gi');
      let m;
      while ((m = re.exec(mes)) !== null) {
        res.hasBlock = true;
        const body = m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : '');
        _parseMoonBlockBody(body, m.index, re.lastIndex, m[0], res);
      }
      return res;
    }
    /* 兜底：若模型漏写外框或外框被提前剥离，但正文末尾仍保留了标准 [角色|名字] + 键值行，照样解析 */
    if (MOON_ORPHAN_DETECT_RE.test(mes)) {
      const lines = mes.split(/\r?\n/);
      const collected = [];
      let inOrphan = false;
      for (let i = 0; i < lines.length; i++) {
        const trimmed = String(lines[i] || '').trim();
        if (MOON_ORPHAN_HEADER_LINE_RE.test(trimmed)) {
          inOrphan = true;
          collected.push(trimmed);
          continue;
        }
        if (inOrphan) {
          if (!trimmed) continue;
          if (MOON_ORPHAN_FIELD_LINE_RE.test(trimmed)) {
            collected.push(trimmed);
            continue;
          }
          inOrphan = false;
        }
      }
      if (collected.length >= 2) {
        res.hasBlock = true;
        _parseMoonBlockBody(collected.join('\n'), 0, mes.length, collected.join('\n'), res);
      }
    }
    return res;
  }

  function extractVoiceTags(mes) {
    const out = [];
    if (!mes) return out;
    const text = String(mes);
    const re = new RegExp(VOICE_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const name = String(m[1] || '').trim();
      const value = String(m[2] || '').trim();
      if (!name || !value) continue;
      out.push({ name: name, text: value, fullMatch: m[0], index: m.index, end: re.lastIndex });
    }
    try {
      const blk = parseMoonPhaseBlocks(text);
      if (blk.voices.length) blk.voices.forEach(function(v) { out.push(v); });
    } catch (e) {}
    return out;
  }

  function extractAllSylveinaTags(mes) {
    const out = [];
    if (!mes) return out;
    const text = String(mes);
    const re = new RegExp(SYLVEINA_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const parsed = parseSylveinaBody(m[1], m[0]);
      if (parsed) {
        parsed.index = m.index;
        parsed.end = re.lastIndex;
        out.push(parsed);
      }
    }
    return out;
  }

  function extractSylveinaTag(mes) {
    const all = extractAllSylveinaTags(mes);
    if (!all.length) return null;
    return all[all.length - 1];
  }

  /* 分维度标签：[肉体|角色名|L|+|2] / [嫉妒|M|-|3]

     复用 parseSylveinaBody 解析标签体（角色名 / 等级 / 符号 / 基础值），
     只把维度换成标签名给的那个。这样两条链路的写法完全一致，
     AI 只要把 [Sylveina 换成 [肉体，其余照抄。
     标签名本身不参与 charName 解析（正则在第一组就把它摘走了）。 */
  function extractAllDimTags(mes) {
    const out = [];
    if (!mes) return out;
    const text = String(mes);
    const re = new RegExp(DIM_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const label = String(m[1] || '').trim();
      const dim = DIM_TAG_NAME_MAP[label];
      if (!dim) continue;
      const parsed = parseSylveinaBody(m[2], m[0]);
      if (!parsed) continue;
      parsed.dimension = dim;
      parsed.dimLabel = label;
      parsed.index = m.index;
      parsed.end = re.lastIndex;
      out.push(parsed);
    }
    try {
      const blk = parseMoonPhaseBlocks(text);
      if (blk.dims.length) blk.dims.forEach(function(d) { out.push(d); });
    } catch (e) {}
    return out;
  }

  /* 一个角色可能同时收到 [肉体] 和 [嫉妒]，所以这里返回数组。
     归属规则和 E 完全一致：写名字就只给那个人；没写名字时，
     单角色全给，多角色只给主目标（否则一条无名标签会打到全场）。 */
  function matchDimTagsForCharacter(tags, charName, activeCharCount, primaryName) {
    if (!Array.isArray(tags) || !tags.length) return [];
    const cleanName = String(charName || '').trim();
    const named = [];
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i];
      if (!t.charName) continue;
      if (cleanName && (t.charName === cleanName || cleanName.indexOf(t.charName) >= 0 || t.charName.indexOf(cleanName) >= 0)) named.push(t);
    }
    if (named.length) return named;
    const nameless = tags.filter(function(t) { return !t.charName; });
    if (!nameless.length) return [];
    if (activeCharCount <= 1) return nameless;
    const target = primaryName || '';
    if (!cleanName || cleanName !== target) return [];
    return nameless;
  }

  /* ── 转折标签：把「这一轮算不算重大」的判断权交给 AI ──────────
     背景：脚本原来只认事件导演的档位，AI 标签里的 L/M/H 一律不参与，
     于是玩家真演了一场「记忆恢复」，脚本按日常档结算，只加 3 分。
     但完全放开又不行：模型填一个 H 就能绕过事件导演去触发成就。

     折中方案 —— 单独一族标签，只影响数值，不碰成就：
       [转折|角色名|+18|他想起她跪在雪里]
     · 数值由 AI 按情节给，脚本夹在 ±TURN_TAG_MAX 之内
     · 必须带理由，理由太短或没有就整条丢弃（宁可少给，不能让模型随口填）
     · 不占好感周额度：转折是剧情节点，不该把玩家下周的额度也吃掉
     · 不参与事件导演的成就判定：成就仍然只认事件导演 + [Sylveina|H|…]
     · 同一轮同一角色只认一条，多的丢掉 */
  const TURN_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b(（]\s*转折\s*[|｜]([^\]\u3015\u3011\uff3d)）\r\n]+)[\]\u3015\u3011\uff3d)）]?/gi;
  const TURN_TAG_MAX = 30;
  const TURN_TAG_COOLDOWN = 3;   // 同一角色 3 层内只吃一次转折

  function extractAllTurnTags(mes) {
    const out = [];
    if (!mes) return out;
    const text = String(mes);
    const re = new RegExp(TURN_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const parts = String(m[1] || '').split(/[|｜]/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (parts.length < 2) continue;
      let charName = '';
      let hasValue = false;
      let value = 0;
      let why = '';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!hasValue && /^[+\-＋－−—]?\s*\d+(?:\.\d+)?$/.test(p)) {
          value = parseFloat(p.replace(/[＋－−—]/g, function (c) { return (c === '＋') ? '+' : '-'; }));
          hasValue = true;
          continue;
        }
        if (!hasValue) { if (!charName) charName = p; else if (!why) why = p; }
        else if (!why) why = p;
      }
      if (!hasValue || !isFinite(value) || value === 0) continue;
      why = String(why || '').replace(/\s+/g, ' ').trim();
      if (why.length < 2) continue;                       // 没理由就不给分
      out.push({
        charName: charName, value: value, why: why.slice(0, 40),
        index: m.index, end: re.lastIndex, fullMatch: m[0]
      });
    }
    return out;
  }

  /* ── 事件标签：把「这一场是日常还是重大」交给 AI ─────────────
     格式： [事件|事件名|日常或重大|总回合|心情]
     例：   [事件|雨夜送伞|重大|10|好]

     AI 只声明四件事，数值一律由脚本按预算摊分（见 47-eventscore.js）：
       · 事件名整场不许改，改了就算另一个事件（同名满回合后重开，速率不变）
       · 回合数只是这一场的长度，脚本每轮注入「第 N/M 回合」，
         不让模型自己数——它数不准，还会把「现在是第三回合」写进正文
       · 心情四档 好 / 平 / 差 / 恶劣，决定这一场值多少钱
     没写这条标签就退回原来的 [Sylveina] 路线，老存档和旧卡不受影响。 */
  /* 外层定界符收紧到方括号类，内容不再排除圆括号（v5.21.11）。
     以前内容类里写了「不认 ) ）」，于是 AI 在事件名里写「雨夜送伞（初遇）」时
     正则会在右括号处截断，事件名/依据被截短；判定依据截短到 4 字以下还会整条被静默丢弃。
     VOICE_TAG_GLOBAL_RE 早已按这个口径修过，这里跟它对齐。
     分隔符统一支持 半角| 全角｜ 繁体｜ 数学竖线∣/‖。 */
  const EVENT_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b]\s*事件\s*[|｜\u4e28\u2223]([^\]\u3015\u3011\uff3d\r\n]+)[\]\u3015\u3011\uff3d]?/gi;

  function normalizeEventMood(raw) {
    const s = String(raw || '').trim();
    if (/恶劣|极差|崩溃|糟透|糟糕透顶/.test(s)) return '恶劣';
    if (/差|低落|难过|烦躁|生气|冷淡|失望/.test(s)) return '差';
    if (/好|不错|愉快|开心|愉悦|心动|暧昧/.test(s)) return '好';
    return '平';
  }

  function _parseEventTagFromString(text, overrideIdx, overrideEnd) {
    const out = [];
    const re = new RegExp(EVENT_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const parts = String(m[1] || '').split(/[|｜\u4e28\u2223]/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!parts.length) continue;
      let name = '', type = '', rounds = 0, mood = '';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (/^(日常|重要|重大|关键|彩蛋)$/.test(p)) { type = (p === '重大' || p === '彩蛋') ? '重大' : (p === '重要' ? '重要' : '日常'); continue; }
        if (/^\d{1,2}$/.test(p)) { rounds = parseInt(p, 10) || 0; continue; }
        if (/^(好|平|差|恶劣)$/.test(p)) { mood = p; continue; }
        if (!name) { name = p; continue; }
        if (!mood) mood = normalizeEventMood(p);
      }
      name = String(name || '').replace(/\s+/g, ' ').trim();
      if (!name || name.length > 24) continue;
      out.push({
        name: name,
        type: type || '日常',
        rounds: rounds,
        mood: mood || '平',
        index: overrideIdx != null ? overrideIdx : m.index, end: overrideEnd != null ? overrideEnd : re.lastIndex, fullMatch: m[0]
      });
    }
    return out;
  }

  function extractAllEventTags(mes) {
    if (!mes) return [];
    const text = String(mes);
    const out = _parseEventTagFromString(text);
    try {
      const blk = parseMoonPhaseBlocks(text);
      if (blk.events.length) blk.events.forEach(function(ev) { out.push(ev); });
    } catch (e) {}
    return out;
  }

  /* 同一角色同一轮只认一条事件标签：写两条说明模型在试探，取第一条。
     多人同场时只给主目标 —— 一场事件写两份，两个人的预算各算一遍，
     等于凭空多出一倍的分。 */
  function pickEventTagForCharacter(tags, charName, activeCharCount, primaryName) {
    if (!Array.isArray(tags) || !tags.length) return null;
    const t = tags[0] || null;
    if (!t) return null;
    if (activeCharCount > 1) {
      const clean = String(charName || '').trim();
      const target = String(primaryName || '').trim();
      if (!clean || clean !== target) return null;
    }
    return t;
  }

  /* ── 判定标签（v5.20.0）：AI 只描述发生了什么，值由脚本算 ─────
     格式： [判定|角色名|互动类型|心情|方向|影响程度|依据]
     例：   [判定|长谷川茗|日常|平|正|普通|他把伞塞回她手里，她愣了一下才接]

     · 互动类型 日常 / 重要 / 重大 —— 决定量纲
     · 心情     好 / 平 / 差 —— 只做 ±10% 校正，不单独定价
     · 方向     正 / 负 / 无 —— 无变化必须能写，不能被逼着给分
     · 影响程度 轻微 / 普通 / 显著 / 极大 —— 主维度
     · 依据     必须引正文里真实发生的事；写不出来就判「无」

     放宽与收紧的地方：
       放宽 —— 字段顺序不敏感，可少写角色名（单人场景），「无」只要一个方向词。
       收紧 —— 没有依据（<4 字）整条丢弃；方向和程度互相矛盾（正向 + 轻微缺程度）按缺省补。 */
  /* ── 开局建档标签：让主 API 在写正文时顺手把初始档案写出来 ──────────
       口径（用户反复确认）：检测到没有档案时，不另开一次模型调用，
       而是往当前 prompt 里注一段建档指令，由正在写正文的那个 API 一并输出档案。
       格式（脚本收走后玩家看不到）：
         [建档|角色名|好感度|肉体值|情绪|心声|依据]
       数值只作初始值，之后一律由判定标签推进 —— 这条只负责「开局第一笔」。 */
  /* 定界符同 EVENT：只认方括号类，内容允许圆括号（依据里常有「（嘴上嫌麻烦）」） */
  const BOOTSTRAP_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b]\s*建档\s*[|｜\u4e28\u2223]([^\]\u3015\u3011\uff3d\r\n]+)[\]\u3015\u3011\uff3d]?/gi;

  function parseBootstrapTagBody(body) {
    const parts = String(body || '').split(/[|｜\u4e28\u2223]/).map(function (s) { return String(s).trim(); });
    if (parts.length < 3) return null;
    const name = String(parts[0] || '').replace(/^[\s"'「『【]+|[\s"'」』】]+$/g, '').trim();
    if (!name) return null;
    const nums = [];
    const texts = [];
    for (let i = 1; i < parts.length; i++) {
      const p = parts[i];
      /* 全角符号归一：把「＋」换成「+」，其余的「－ − —」一律换成「-」。
         v5.21.11 之前这里写反了（＋ 和 − — 一起变成 -，－ 反而变成 +），
         全角加号的好感 15 会被读成 −15 —— 和 _parseMoonBlockBody 里的写法对齐。 */
      const num = p.replace(/[＋－−—]/g, function (c) { return (c === '＋') ? '+' : '-'; });
      if (nums.length < 2 && /^[+\-]?\d+(?:\.\d+)?$/.test(num)) { nums.push(parseFloat(num)); continue; }
      texts.push(p);
    }
    /* 至少要有好感度；肉体值缺省按 0 */
    if (!nums.length) return null;
    let emoji = '';
    let voice = '';
    let basis = '';
    const rest = texts.filter(function (t) { return !!t; });
    if (rest.length) {
      /* 情绪位只放一个 emoji / 一两个字；长了说明 AI 没写情绪、直接写心声了 */
      if (rest[0] && rest[0].length <= 8 && !/[，。！？,.!?]/.test(rest[0])) { emoji = rest[0]; rest.shift(); }
      voice = rest[0] || '';
      basis = rest[1] || '';
    }
    return {
      charName: name,
      E: nums[0],
      P: nums.length > 1 ? nums[1] : 0,
      emoji: emoji,
      voice: voice,
      basis: basis
    };
  }

  function extractAllBootstrapTags(mes) {
    const out = [];
    if (!mes) return out;
    const text = String(mes);
    const re = new RegExp(BOOTSTRAP_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const parsed = parseBootstrapTagBody(m[1]);
      if (!parsed) continue;
      parsed.index = m.index;
      parsed.end = re.lastIndex;
      parsed.fullMatch = m[0];
      out.push(parsed);
    }
    try {
      const blk = parseMoonPhaseBlocks(text);
      if (blk.bootstraps.length) blk.bootstraps.forEach(function(b) { out.push(b); });
    } catch (e) {}
    return out;
  }

  /* 定界符同上：允许依据里写圆括号，不再在 ) 处截断 */
  const JUDGE_TAG_GLOBAL_RE = /[\[\u3014\u3010\uff3b]\s*判定\s*[|｜\u4e28\u2223]([^\]\u3015\u3011\uff3d\r\n]+)[\]\u3015\u3011\uff3d]?/gi;
  const JUDGE_DIRS = { 正: '正', 正向: '正', 增加: '正', 升: '正', 负: '负', 负向: '负', 减少: '负', 降: '负', 无: '无', 无变化: '无', 不变: '无', 持平: '无' };
  const JUDGE_DEGREES = { 轻微: '轻微', 普通: '普通', 显著: '显著', 极大: '极大' };

  function normalizeJudgeDir(raw) {
    const s = String(raw || '').trim();
    return JUDGE_DIRS[s] || JUDGE_DIRS[s.replace(/[^正负无向变化增加减少升降不持平均]/g, '')] || '';
  }

  function _parseJudgeTagFromString(text, overrideIdx, overrideEnd) {
    const out = [];
    const re = new RegExp(JUDGE_TAG_GLOBAL_RE.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) {
      const parts = String(m[1] || '').split(/[|｜\u4e28\u2223]/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!parts.length) continue;
      let charName = '', type = '', mood = '', dir = '', degree = '', why = '';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!type && /^(日常|重要|重大)$/.test(p)) { type = p; continue; }
        if (!dir && JUDGE_DIRS[p]) { dir = JUDGE_DIRS[p]; continue; }
        if (!degree && JUDGE_DEGREES[p]) { degree = JUDGE_DEGREES[p]; continue; }
        if (!mood && /^(好|平|差|恶劣)$/.test(p)) { mood = (p === '恶劣') ? '差' : p; continue; }
        if (!charName && (type || dir || degree || mood)) { why = p; continue; }
        if (!charName) { charName = p; continue; }
        why = why ? (why + ' ' + p) : p;
      }
      if (!dir) continue;
      why = String(why || '').replace(/\s+/g, ' ').trim();
      if (dir !== '无' && why.length < 4) continue;
      if (dir === '无') degree = '普通';
      if (!degree) degree = '普通';
      out.push({
        charName: charName, type: type || '日常', mood: mood || '平',
        dir: dir, degree: degree, why: why.slice(0, 60),
        index: overrideIdx != null ? overrideIdx : m.index,
        end: overrideEnd != null ? overrideEnd : re.lastIndex,
        fullMatch: m[0]
      });
    }
    return out;
  }

  function extractAllJudgeTags(mes) {
    if (!mes) return [];
    const text = String(mes);
    const out = _parseJudgeTagFromString(text);
    try {
      const blk = parseMoonPhaseBlocks(text);
      if (blk.judges.length) blk.judges.forEach(function(j) { out.push(j); });
    } catch (e) {}
    return out;
  }

  /* 同一轮同一角色只认第一条：写两条说明它在试探 */
  /* 名字归一：去首尾空白、去内部空白、去「（主要）」「(NPC)」这类括注 */
  function normalizeCharToken(s) {
    return String(s == null ? '' : s).replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '').trim();
  }
  /* 把「标签名 ↔ 角色名」的候选打分列出来，供判定 / 维度两种标签共用 */
  function scoreNameCandidates(tags, pool, norm) {
    const candidates = [];
    tags.forEach(function(t, ti) {
      if (!t.charName) return;
      const tn = norm(t.charName);
      if (!tn) return;
      pool.forEach(function(nm) {
        const nn = norm(nm);
        if (!nn) return;
        let score = -1;
        if (tn === nn) score = 1000 + nn.length;
        else if (nn.indexOf(tn) >= 0) score = 500 + tn.length;
        else if (tn.indexOf(nn) >= 0) score = 400 + nn.length;
        if (score >= 0) candidates.push({ ti: ti, name: nm, score: score, order: ti });
      });
    });
    candidates.sort(function(a, b) { return (b.score - a.score) || (a.order - b.order); });
    return candidates;
  }

  /* 多人卡的一对一分配：一条判定只归一个角色。
     以前每个角色各自做子串匹配 —— 角色「长谷川」和「长谷川茗」同时存在时，
     一条 [判定|长谷川茗|…] 会被两个人各认领一次，一个人涨、另一个人也跟着涨。
     规则顺序：
       ① 名字完全相等（去空白、去括号注）
       ② 标签名是角色名的简称，或反过来带后缀 —— 取「重叠更长」的
       ③ 同名只给第一个，一条标签只消费一次
       ④ 无名标签：单人给唯一角色，多人只给主目标 */
  function assignJudgeTags(tags, names, primaryName) {
    const out = {};
    const list = Array.isArray(tags) ? tags.filter(function(t) { return !!t; }) : [];
    if (!list.length) return out;
    const pool = (Array.isArray(names) ? names : []).filter(Boolean);
    if (!pool.length) return out;
    const candidates = scoreNameCandidates(list, pool, normalizeCharToken);
    const assignedName = {};
    const usedTag = {};
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (assignedName[c.name] !== undefined) continue;
      if (usedTag[c.ti]) continue;
      assignedName[c.name] = c.ti;
      usedTag[c.ti] = true;
    }
    Object.keys(assignedName).forEach(function(n) { out[n] = list[assignedName[n]]; });
    const nameless = [];
    list.forEach(function(t, ti) { if (!t.charName && !usedTag[ti]) nameless.push(t); });
    if (nameless.length) {
      const target = String(primaryName || '').trim();
      const owner = pool.length === 1 ? pool[0] : (target && pool.indexOf(target) >= 0 ? target : '');
      if (owner && out[owner] === undefined) out[owner] = nameless[0];
    }
    return out;
  }

  /* 维度标签同样要一对一：一条 [肉体|长谷川茗|…] 不能同时加到「长谷川」身上。
     和判定的区别是一个人可能同时有好几条（肉体 + 嫉妒），所以不限制每人一条。 */
  function assignDimTags(tags, names, primaryName) {
    const out = {};
    const list = Array.isArray(tags) ? tags.filter(function(t) { return !!t; }) : [];
    if (!list.length) return out;
    const pool = (Array.isArray(names) ? names : []).filter(Boolean);
    if (!pool.length) return out;
    const candidates = scoreNameCandidates(list, pool, normalizeCharToken);
    const usedTag = {};
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (usedTag[c.ti]) continue;
      usedTag[c.ti] = true;
      if (!out[c.name]) out[c.name] = [];
      out[c.name].push(list[c.ti]);
    }
    const target = String(primaryName || '').trim();
    const owner = pool.length === 1 ? pool[0] : (target && pool.indexOf(target) >= 0 ? target : '');
    if (owner) {
      list.forEach(function(t, ti) {
        if (t.charName || usedTag[ti]) return;
        usedTag[ti] = true;
        if (!out[owner]) out[owner] = [];
        out[owner].push(t);
      });
    }
    return out;
  }

  function pickJudgeTagForCharacter(tags, charName, activeCharCount, primaryName) {
    if (!Array.isArray(tags) || !tags.length) return null;
    const clean = String(charName || '').trim();
    let named = null;
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i];
      if (!t.charName) continue;
      if (t.charName === clean || clean.indexOf(t.charName) >= 0 || t.charName.indexOf(clean) >= 0) { named = t; break; }
    }
    if (named) return named;
    const nameless = tags.filter(function (t) { return !t.charName; });
    if (!nameless.length) return null;
    if (activeCharCount <= 1) return nameless[0];
    const target = String(primaryName || '').trim();
    return (clean && clean === target) ? nameless[0] : null;
  }

  /* 转折标签只取一条：同一角色同一轮写两条，后面那条大概率是模型凑数 */
  function pickTurnTagForCharacter(tags, charName, activeCharCount, primaryName) {
    if (!Array.isArray(tags) || !tags.length) return null;
    const cleanName = String(charName || '').trim();
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i];
      if (!t.charName) continue;
      if (cleanName && (t.charName === cleanName || cleanName.indexOf(t.charName) >= 0 || t.charName.indexOf(cleanName) >= 0)) return t;
    }
    const nameless = tags.filter(function (t) { return !t.charName; });
    if (!nameless.length) return null;
    if (activeCharCount <= 1) return nameless[0];
    const target = primaryName || '';
    if (!cleanName || cleanName !== target) return null;
    return nameless[0];
  }

  function extractBaseValueFromLatestAiMessage(eventType) {
    try {
      const found = getLatestAiMessage();
      if (!found || !found.msg || !found.msg.mes) return null;
      const tag = extractSylveinaTag(found.msg.mes);
      if (!tag) return null;
      return { value: tag.baseValue, direction: tag.direction, level: tag.level, eventType: tag.eventType || eventType || '日常', dimension: tag.dimension || 'E', charName: tag.charName || '', fullMatch: tag.fullMatch };
    } catch (e) { return null; }
  }

  function extractFirstMeetTag(mes) {
    if (!mes) return null;
    // 同理，这里的 [+-＋－] 也必须转义短横，否则会把数字当成符号吞掉
    const m = String(mes).match(/[\[\u3014\u3010\uff3b]\s*初见\s*[|｜]\s*优势\s*([+\-＋－]?\d+)\s*[|｜]\s*劣势\s*([+\-＋－]?\d+)\s*[\]\u3015\u3011\uff3d]/);
    if (!m) return null;
    const adv = Number(String(m[1]).replace('＋', '+').replace('－', '-')) || 0;
    const dis = Number(String(m[2]).replace('＋', '+').replace('－', '-')) || 0;
    return { 优势: adv, 劣势: dis, fullMatch: m[0] };
  }

  function extractDebuffTag(mes) {
    if (!mes) return null;
    const m = String(mes).match(/[\[\u3014\u3010\uff3b]\s*踩雷\s*[\]\u3015\u3011\uff3d]/);
    if (!m) return null;
    return { fullMatch: m[0] };
  }

  /* 初见加成只有 0/+3/+6/+9 与 0/-3/-6 这几档，由脚本执行：
     AI 写 +999 或 -999 时只取最近的合法档位，不能靠一个数字直接把开局判定拉满。 */
  const FIRST_MEET_ADV_TIERS = [0, 3, 6, 9];
  const FIRST_MEET_DIS_TIERS = [0, -3, -6];
  function nearestFirstMeetTier(v, tiers) {
    const n = Number(v);
    if (!isFinite(n)) return 0;
    let best = 0; let bestDist = Infinity;
    for (let i = 0; i < tiers.length; i++) {
      const d = Math.abs(tiers[i] - n);
      if (d < bestDist) { bestDist = d; best = tiers[i]; }
    }
    return best;
  }
  function clampFirstMeetAdv(v) { return nearestFirstMeetTier(v, FIRST_MEET_ADV_TIERS); }
  function clampFirstMeetDis(v) { return nearestFirstMeetTier(v, FIRST_MEET_DIS_TIERS); }

  /* 失败时的「印象底分」：至少 1d4。
     初见不是「要么一见钟情要么当没这个人」，没通过也要留下一点印象，
     否则建档完 E=0，后面全靠日常 0.5~2 一点点爬，玩家体感就是「根本没投资」。 */
  const FIRST_MEET_FLOOR_DICE = 4;
  function firstMeetThreshold(mode) { return mode === 'easy' ? 8 : 13; }
  function firstMeetCoeff(mode) { return mode === 'easy' ? 1.5 : (mode === 'normal' ? 1.0 : 0.5); }
  function firstMeetMode() { try { return getSettings().firstMeetMode === 'dice' ? 'dice' : 'hybrid'; } catch (e) { return 'hybrid'; } }
  function firstMeetFloorOn() { try { return getSettings().firstMeetFloor !== false; } catch (e) { return true; } }

  /* 自动提示和自动掷骰必须认同一批新人。旧档可能已有感情记录，却还挂着待结算。
     真正延后的新人即使先扣了分，也可以等到第一次正向判定。面板主动补掷单独处理。 */
  function needsFirstMeet(ch) {
    if (isCharSkeleton(ch)) return false;
    const q = ch._quota || {};
    if (q._firstMeetDone === true || q._初见 || q._开局待判定 === true) return false;
    const prior = ch._关系先验 || {};
    if (prior.已有关系 === true || prior.共处时长 ||
        (prior.关系 && !/^(?:陌生人?|初见|初识|不认识|无|未知)$/.test(String(prior.关系).trim()))) return false;
    const e = Number(ch.好感度) || 0;
    return e === 0 || (e < 0 && q._初见待结算 === true && q._初见等首次加好感 === true);
  }

  /* ── 初见骰子：全系统唯一的掷骰入口 ──────────────────────
     档位（优势/劣势）可以由 AI 给——它读过角色卡，判断「玩家设定踩中了哪些喜好」是它的强项；
     但最终数值一定在这里掷出来，AI 写的任何「好感度=XX」都不进这条链路。
     这样既有人设依据，又保留运气，还能被自检复现（骰点、档位、阈值全留痕）。
     以前只有「AI 必须写标签」一条路：模型忘了写、或写了没过阈值，E 就停在 0，
     于是出现了「自动建档之后初见骰子等于没生效、从零开始加」的问题。 */
  function rollFirstMeetInvestment(mode, advIn, disIn, opts) {
    opts = opts || {};
    const adv = clampFirstMeetAdv(advIn);
    const dis = clampFirstMeetDis(disIn);
    const dice = Math.floor(Math.random() * 20) + 1;
    const threshold = firstMeetThreshold(mode);
    const total = dice + adv + dis;
    let tier = '失败'; let delta = 0; let floor = 0;
    if (dice === 20) { tier = '大成功'; delta = 30; }
    else if (dice === 1) { tier = '大失败'; delta = -10; }
    else if (total >= threshold) { tier = '成功'; delta = roundHalf((total / 2) * firstMeetCoeff(mode)); }
    else if (opts.floor !== false) { floor = Math.floor(Math.random() * FIRST_MEET_FLOOR_DICE) + 1; delta = floor; }
    /* 开局首建要封顶：大成功一次给 30 分，两个陌生人开局直接跨进「熟人」，
       和「阶段只由已发生的事件决定」冲突。中途入场的新角色不受这条约束。 */
    if (opts.cap !== undefined && opts.cap !== null && isFinite(Number(opts.cap)) && Number(opts.cap) > 0 && delta > Number(opts.cap)) {
      delta = roundHalf(Number(opts.cap));
    }
    return { dice: dice, adv: adv, dis: dis, total: total, threshold: threshold, tier: tier, delta: delta, floor: floor };
  }

  /* 初见结算。opts：
       allowScriptRoll —— 没有 AI 标签也照掷（建档、补录新角色时用）
       adv / dis       —— 没有标签时的档位来源（角色卡推断 / 开局适配）
       source          —— 写进 _初见.来源，自检能回溯这笔分是谁给的
       force           —— 忽略「不在场」限制（刚建档还没轮到场次判定时）
       floor           —— 是否给失败保底，默认跟设置走
       noTag           —— 本轮不许碰 [初见|…]：一个标签只能被一个人消费，
                          同一轮里有刚建档的新人时，先紧着他们，别让老角色截胡 */
  async function processFirstMeetForChar(charName, ch, mode, opts) {
    opts = opts || {};
    const quota = ch._quota || (ch._quota = {});
    if (quota._firstMeetDone === true) return null;
    /* 在场判断统一走 isCharAway：字符串 "false" / "否" / 0 也要算离场 */
    if (isCharAway(ch) && opts.force !== true) return null;
    const found = getLatestAiMessage();
    if ((!found || !found.msg) && !opts.allowScriptRoll) return null;
    const mes = String((found && found.msg && found.msg.mes) || '');
    const tag = (firstMeetMode() === 'hybrid' && !opts.noTag) ? extractFirstMeetTag(mes) : null;
    // 严格模式（dice）：只认脚本掷骰，连 AI 标签的档位都不采信
    if (!tag && !opts.allowScriptRoll) return null;
    const adv = tag ? tag.优势 : (opts.adv || 0);
    const dis = tag ? tag.劣势 : (opts.dis || 0);
    const useFloor = (opts.floor === undefined ? firstMeetFloorOn() : opts.floor !== false);
    const inv = rollFirstMeetInvestment(mode, adv, dis, { floor: useFloor, cap: opts.cap });
    const before = Number(ch.好感度) || 0;
    const newE = clampAffection(before + inv.delta);
    ch.好感度 = newE;
    // R 一律由 E 推导：以前成功分支硬写 R=1，会出现「E=3.5 却已经写着熟人」的自相矛盾
    ch.阶段值 = getRStageFromE(newE).r;
    quota._firstMeetDone = true;
    try { delete quota._初见待结算; } catch (e) { quota._初见待结算 = false; }
    try { delete quota._初见等首次加好感; } catch (e) { quota._初见等首次加好感 = false; }
    let worldTime = String(opts.worldTime || '');
    if (!worldTime) {
      try { const d = readMvuLatest(); worldTime = String((d && d.stat_data && d.stat_data.世界 && d.stat_data.世界.时间) || ''); } catch (e) {}
    }
    quota._初见 = {
      骰: inv.dice, 优势: inv.adv, 劣势: inv.dis, 合计: inv.total, 阈值: inv.threshold,
      档: inv.tier, 投入: inv.delta, 底分: inv.floor,
      来源: tag ? 'AI标签' : (opts.source || '脚本兜底'),
      之前: before, 时间: worldTime
    };
    if (tag) { try { found.msg.mes = String(found.msg.mes).replace(tag.fullMatch, '').trim(); } catch (e) {} }
    const diceTxt = '1d20=' + inv.dice + (inv.adv || inv.dis ? '（优势 ' + inv.adv + ' / 劣势 ' + inv.dis + '）' : '');
    let resultText = '';
    /* 文案按「实际生效的增量 + 真实阶段名」写：opts.cap 会把大成功的 30 压到 15/8，
       写死 E+30 / 熟人 会让日志和面板对不上。 */
    const newStage = getRStageFromE(newE);
    if (inv.tier === '大成功') resultText = '大成功 ' + diceTxt + ' → E+' + inv.delta + '，当前阶段：' + newStage.name;
    else if (inv.tier === '大失败') resultText = '大失败 ' + diceTxt + ' → E' + inv.delta + '，当前阶段：' + newStage.name;
    else if (inv.tier === '成功') resultText = '成功 ' + diceTxt + '，合计 ' + inv.total + ' ≥ ' + inv.threshold + ' → E+' + inv.delta;
    else resultText = '失败 ' + diceTxt + '，合计 ' + inv.total + ' < ' + inv.threshold + ' → 只留下 ' + inv.delta + ' 点印象底分';
    return {
      dice: inv.dice, adv: inv.adv, dis: inv.dis, total: inv.total, threshold: inv.threshold, tier: inv.tier,
      delta: inv.delta, newE: newE, newR: ch.阶段值,
      source: quota._初见.来源, char: charName, resultText: resultText
    };
  }

  function getLatestAiMessage() {
    try { const ctx = getSTCtx(); if (!ctx || !ctx.chat || !ctx.chat.length) return null; for (let i = ctx.chat.length - 1; i >= 0; i--) { if (ctx.chat[i] && !ctx.chat[i].is_user) return { msg: ctx.chat[i], idx: i }; } } catch (e) {}
    return null;
  }

  function hasAnyStatDataInRecentMessages(limit) {
    limit = limit || 3;
    try {
      const ctx = getSTCtx();
      if (!ctx || !ctx.chat || !ctx.chat.length) return false;
      let checked = 0;
      for (let i = ctx.chat.length - 1; i >= 0 && checked < limit; i--) {
        const m = ctx.chat[i]; if (!m || m.is_user) continue;
        checked++;
        const vars = m.variables;
        if (vars) {
          if (Array.isArray(vars)) { for (let k = 0; k < vars.length; k++) { if (vars[k] && vars[k].stat_data) return true; } }
          else if (typeof vars === 'object') { if (vars.stat_data) return true; if (vars[0] && vars[0].stat_data) return true; }
        }
        if (m.mvu && (m.mvu.stat_data || (m.mvu.variables && m.mvu.variables[0] && m.mvu.variables[0].stat_data))) return true;
        if (m.extra && m.extra.stat_data) return true;
      }
    } catch (e) {}
    return false;
  }
