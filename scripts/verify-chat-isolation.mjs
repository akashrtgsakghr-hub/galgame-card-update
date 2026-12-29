// Run from the repository with node scripts/verify-chat-isolation.mjs.
// Exercise both import files in an isolated host without accessing any real chats or models.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const state = n => ({
  世界: { 时间: '2000年01月01日 · 星期六 · 00:00', 地点: '站' + n },
  角色: { 池月: { 好感度: n, 肉体值: n - 4, 阶段值: n > 60 ? 4 : 1, 嫉妒值: n - 8,
    在场: true, 心声: '只给这局' + n, 情绪: '🙂', _quota: { _firstMeetDone: true } } },
});
const turn = () => [{ is_user: false, mes: '完全相同的开场白' }];
const oldKey = id => 'moon_phase_local_state_' + id + '|月.png';

function makeHost(src, byChat = {}, useHelper = false) {
  const events = {}, prompts = {}, saved = [], timers = [], memory = new Map();
  const localStorage = {
    getItem: k => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: k => memory.delete(k),
  };
  const document = {
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {} }),
    head: { appendChild() {} }, body: { appendChild() {} }, addEventListener() {},
  };
  const ctx = {
    name1: '同一玩家', name2: '池月', characterId: 0, characters: [{ name: '池月', avatar: '月.png' }],
    saveMetadata() { saved.push(ctx.chatId); },
    setExtensionPrompt(k, v) { prompts[k] = v; },
    eventSource: { on(k, fn) { events[k] = fn; } },
  };
  const window = { localStorage, document, SillyTavern: { getContext: () => ctx } };
  window.parent = window;
  const sandbox = {
    console: { log() {}, warn() {}, error() {} }, window, document, localStorage,
    setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; },
    clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    URL, TextEncoder, TextDecoder, Blob, atob, btoa,
  };
  if (useHelper) {
    sandbox.tavern_events = { CHAT_CHANGED: 'chat_id_changed' };
    sandbox.eventOn = ctx.eventSource.on;
    delete ctx.eventSource;
  }
  function select(id) {
    ctx.chatId = ctx.characters[0].chat = id;
    ctx.chat = turn();
    ctx.chatMetadata = byChat[id] ??= { integrity: 'file-' + id };
    events.chat_id_changed?.(id);
  }
  select('A');
  const cut = src.lastIndexOf('\ninjectStyle();\nsetupListeners();');
  assert.ok(cut > 0);
  const harness = [
    'setupListeners();',
    'window.api = { getChatStateKey, readMvuLatest, writeMvuLatest, getSkinStatData,',
    '  readChatFeatureValue, writeChatFeatureValue, captureMoonChat, isMoonChatCurrent, afterMoonChat,',
    '  callSetPrompt, saveAnchor, loadAnchor, tryInheritAnchor, runMoonCalculation,',
    '  applyPendingMigration, armEndingFlow, isEndingFlowArmed,',
    '  moonLoadCardTimeline, moonCurrentTimelineBooks,',
    '  deferSettlement(fn) { processDebuffIfTagged = fn; } };',
    '})();',
  ].join('\n');
  vm.runInNewContext(src.slice(0, cut) + harness, sandbox);
  assert.equal(typeof events.chat_id_changed, 'function');
  return { t: window.api, ctx, byChat, memory, select, events, saved, prompts, timers };
}

async function verify(js, json) {
  const content = JSON.parse(read(json)).content.replace(/\r\n/g, '\n');
  assert.equal(content === read(js), true, '导入包与脚本不一致');
  // 复现旧版只读 ctx.chatId 时，两局共用 moon_phase_local_state_|月.png 的问题。
  const legacyHost = makeHost(content, { A: {}, B: {} }, true);
  legacyHost.ctx.getCurrentChatId = () => legacyHost.ctx.characters[0].chat;
  delete legacyHost.ctx.chatId;
  assert.equal(await legacyHost.t.writeMvuLatest(state(75)), true);
  legacyHost.select('B');
  delete legacyHost.ctx.chatId;
  assert.equal(legacyHost.t.getSkinStatData().角色.池月, undefined);
  assert.equal(await legacyHost.t.writeMvuLatest(state(21)), true);
  legacyHost.select('A');
  delete legacyHost.ctx.chatId;
  assert.equal(legacyHost.t.getSkinStatData().角色.池月.好感度, 75);
  assert.equal(legacyHost.memory.has(oldKey('')), false);
  const { t, ctx, byChat, memory, select, events, saved, prompts, timers } = makeHost(content);
  const profile = () => t.getSkinStatData().角色.池月;
  const feature = () => t.readChatFeatureValue('moon_reverse_role_v1', null);
  const oldA = state(75);
  const writing = t.writeMvuLatest(oldA);
  t.writeChatFeatureValue('moon_reverse_role_v1', { score: 75 });
  assert.equal(await writing, true);
  assert.deepEqual(saved, ['A'], '同局同时保存应合并');
  const readA = t.readMvuLatest().stat_data;
  readA.角色.池月.好感度 = 98;
  feature().score = 98;
  assert.equal(profile().好感度, 75, '试算不能直接改动存档');
  assert.equal(feature().score, 75);
  t.callSetPrompt('moon_test', '池月 A', 0, 0, false);
  assert.equal(prompts.moon_test, '池月 A');
  t.armEndingFlow();
  assert.equal(t.isEndingFlowArmed(), true);
  t.saveAnchor({ content: ctx.chat[0].mes, floorId: 0 });
  const scope = t.captureMoonChat();
  let stale = 0;
  t.afterMoonChat(scope, () => stale++, 123);
  select('B');
  assert.equal(prompts.moon_test, '');
  assert.equal(t.isEndingFlowArmed(), false);
  assert.equal(profile(), undefined);
  assert.equal(feature(), null);
  t.tryInheritAnchor();
  assert.equal(t.loadAnchor(), null, '开场白相同不能继承锚点');
  assert.equal(await t.writeMvuLatest(readA), false);
  assert.equal(await t.writeMvuLatest(oldA), false);
  assert.equal(await t.writeMvuLatest(state(21)), true);
  t.writeChatFeatureValue('moon_reverse_role_v1', { score: 21 });
  await Promise.resolve();
  select('A');
  timers.find(x => x.ms === 123).fn();
  assert.equal(stale, 0);
  assert.equal(t.isMoonChatCurrent(scope), false, '切回 A 也不能执行旧任务');
  assert.equal(await t.writeMvuLatest(readA), false);
  assert.equal(profile().好感度, 75);
  assert.ok(t.loadAnchor());
  assert.equal(feature().score, 75);
  assert.deepEqual(JSON.parse(JSON.stringify(t.readMvuLatest().stat_data)), state(75));
  const again = makeHost(content, JSON.parse(JSON.stringify(byChat)));
  assert.equal(again.t.getSkinStatData().角色.池月.好感度, 75);
  again.select('B');
  assert.equal(again.t.readChatFeatureValue('moon_reverse_role_v1', null).score, 21);
  assert.deepEqual(JSON.parse(JSON.stringify(again.t.readMvuLatest().stat_data)), state(21));
  byChat.C = structuredClone(byChat.A);
  select('C');
  assert.equal(profile(), undefined, '复制整份聊天头也不能带来 A 的数值');
  assert.equal(feature(), null);
  assert.equal(t.loadAnchor(), null);

  select('A');
  // 结算不再枚举全部世界书。分别挂起角色结算和本卡绑定书的读取，在两者完成前切换聊天。
  let finishSettlement, finishBooks;
  t.deferSettlement(() => new Promise(resolve => { finishSettlement = resolve; }));
  ctx.characters[0].data = { extensions: { world: '当前卡主书' } };
  const reads = [];
  ctx.loadWorldInfo = name => new Promise(resolve => { reads.push(name); finishBooks = resolve; });
  const loading = t.moonLoadCardTimeline(true);
  const settling = t.runMoonCalculation();
  assert.equal(typeof finishSettlement, 'function', '应进入异步结算');
  assert.deepEqual(reads, ['当前卡主书']);
  ctx.loadWorldInfo = async () => [];
  select('B');
  const before = JSON.stringify(byChat.B);
  finishSettlement(null);
  finishBooks([{ comment: '[Timeline] 旧聊天的事件', content: '2026年01月02日 08:30 开市' }]);
  await settling;
  assert.equal(await loading, null, '聊天切换后丢弃旧世界书请求');
  assert.ok(!t.moonCurrentTimelineBooks()?.entries.length, '旧聊天时间线不可写入新聊天');
  delete ctx.characters[0].data;
  delete ctx.loadWorldInfo;
  assert.equal(JSON.stringify(byChat.B), before);
  assert.equal(profile().好感度, 21);

  // 切换通知先到，上下文延迟。过渡期不能按角色头像或全局键读写。
  const old = JSON.stringify({ stat_data: state(99) });
  memory.set('moon_phase_local_state', old);
  memory.set(oldKey(''), old);
  events.chat_id_changed('D');
  assert.equal(t.getChatStateKey(), '');
  assert.equal(profile(), undefined);
  assert.equal(await t.writeMvuLatest(state(90)), false);
  ctx.chatId = '';
  assert.equal(t.getChatStateKey(), '');
  ctx.chatId = 'D';
  ctx.getCurrentChatId = () => 'B';
  assert.equal(t.getChatStateKey(), '');
  ctx.getCurrentChatId = () => 'D';
  ctx.chatMetadata = { integrity: 'new-D' };
  timers.filter(x => x.ms === 125).forEach(x => x.fn());
  assert.ok(t.getChatStateKey());
  assert.equal(profile(), undefined);
  delete ctx.getCurrentChatId;
  select('');
  assert.equal(t.getChatStateKey(), '');
  assert.equal(t.writeChatFeatureValue('flag', true), false);
  assert.equal(memory.get(oldKey('')), old);
  assert.equal(memory.get('moon_phase_local_state'), old);

  // A 的落盘微任务不能对切换后的 B 调用保存，也不能吞掉 B 自己的请求。
  select('A');
  saved.length = 0;
  const pending = t.writeMvuLatest(state(66));
  select('B');
  const concurrent = t.writeMvuLatest(state(22));
  assert.equal(await pending, false);
  assert.equal(await concurrent, true);
  assert.deepEqual(saved, ['B']);
  assert.equal(profile().好感度, 22);

  // 旧聊天的独立存档可用。新建同名文件、群组同名记录不能借用。
  byChat.Old = { integrity: 'old', [oldKey('Old')]: { stat_data: state(42) }, oldFlag: 1 };
  select('Old');
  assert.equal(profile().好感度, 42);
  assert.equal(t.readChatFeatureValue('oldFlag', 0), 1);
  memory.set(oldKey('Local'), JSON.stringify({ stat_data: state(43) }));
  memory.set(oldKey('Local') + '__flag', '3');
  select('Local');
  assert.equal(profile().好感度, 43);
  assert.equal(t.readChatFeatureValue('flag', 0), 3);
  assert.equal(await t.writeMvuLatest(state(44)), true);
  byChat.Local = { integrity: 'new-file' };
  select('Local');
  assert.equal(profile(), undefined);
  assert.equal(t.readChatFeatureValue('flag', 0), 0);
  ctx.groupId = 'g1';
  select('same');
  assert.equal(await t.writeMvuLatest(state(40)), true);
  ctx.groupId = 'g2';
  select('same');
  assert.equal(profile(), undefined);
  delete ctx.groupId;
  delete ctx.chatId;
  ctx.characters[0].chat = 'fallback';
  ctx.chatMetadata = {};
  assert.equal(t.getChatStateKey(), oldKey('fallback'));
  assert.equal(await t.writeMvuLatest(state(55)), true);
  assert.equal(profile().好感度, 55);
  // 玩家自己选择打包导入仍能生效，之后两局的数据相互独立。
  const pack = JSON.parse(JSON.stringify(t.readMvuLatest()));
  select('Imported');
  assert.equal(profile(), undefined);
  await t.applyPendingMigration(pack);
  assert.equal(profile().好感度, 55);
  assert.equal(await t.writeMvuLatest(state(12)), true);
  select('fallback');
  ctx.chatMetadata = {};
  assert.equal(profile().好感度, 55);
  console.log('通过 · ' + json + ' · 分档、重开、旧缓存、界面数据、锚点、延时结算');
}

await verify('moon-phase.js', 'Galgame攻略系统-酒馆助手导入.json');
await verify('moon-phase.base.js', 'DokiDoki-原版-酒馆助手导入.json');
